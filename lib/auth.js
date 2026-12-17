import crypto from "node:crypto";
import { getSupabaseAdmin, getSupabaseAnon, isSupabaseConfigured as isSbCfg } from "./supabase.js";

const COOKIE_NAME = "zinabar_admin";
const SESSION_TTL_SEC = 60 * 60 * 12;

function getRateMap() {
  if (!globalThis.__zinabarRate) globalThis.__zinabarRate = new Map();
  return globalThis.__zinabarRate;
}

export function getClientIpHash(request) {
  const fwd = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip") || fwd || "local";
  return crypto.createHash("sha256").update(`rl:${realIp}`).digest("hex").slice(0, 16);
}

async function upstashRateCheck(key, maxReq, windowSec) {
  const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url || !token) return null;
  try {
    const r = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", `rl:${key}`], ["TTL", `rl:${key}`]])
    });
    if (!r.ok) return null;
    const res = await r.json();
    const count = Number(res?.[0]?.result || 1);
    let ttl = Number(res?.[1]?.result ?? -1);
    if (count === 1 || ttl < 0) {
      await fetch(`${url}/expire/${encodeURIComponent("rl:" + key)}/${windowSec}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
      ttl = windowSec;
    }
    return { allowed: count <= maxReq, retryAfter: Math.max(1, ttl) };
  } catch {
    return null;
  }
}

export async function enforceRateLimit(request, bucket, maxReq = 60, windowSec = 60) {
  const key = `${bucket}:${getClientIpHash(request)}`;
  const deny = retryAfter => Response.json(
    { error: `Too many requests. Try again in ${retryAfter}s.` },
    { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
  );

  // 1. Upstash Redis if configured
  const redisRes = await upstashRateCheck(key, maxReq, windowSec);
  if (redisRes) return redisRes.allowed ? null : deny(redisRes.retryAfter);

  // 2. Distributed Supabase Postgres rate limiter (works across all Vercel instances with zero extra keys)
  const adminDb = getSupabaseAdmin();
  if (adminDb) {
    try {
      const { data, error } = await adminDb.rpc("check_rate_limit", {
        p_key: key,
        p_max: maxReq,
        p_window_sec: windowSec
      });
      if (!error && Array.isArray(data) && data[0]) {
        return data[0].allowed ? null : deny(Number(data[0].retry_after || windowSec));
      }
    } catch {}
  }

  // 3. In-memory fallback for offline tests
  const now = Date.now();
  const winMs = windowSec * 1000;
  const map = getRateMap();
  if (map.size > 4000) {
    for (const [k, v] of map.entries()) if (v.reset <= now) map.delete(k);
  }
  let entry = map.get(key);
  if (!entry || entry.reset <= now) {
    entry = { count: 0, reset: now + winMs };
    map.set(key, entry);
  }
  entry.count += 1;
  return entry.count > maxReq ? deny(Math.max(1, Math.ceil((entry.reset - now) / 1000))) : null;
}

function getSecret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_URL || "";
  if (!s) return null;
  return crypto.createHash("sha256").update(`zinabar-session:${s}`).digest();
}

export function isPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 6);
}

export function isSupabaseAuthConfigured() {
  return isSbCfg();
}

export function isFirebaseConfigured() {
  return Boolean(
    (process.env.FIREBASE_PROJECT_ID || "").trim() &&
    (process.env.FIREBASE_API_KEY || "").trim()
  );
}

function adminEmailList() {
  return (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map(s => s.trim().toLowerCase())
    .filter(s => s.includes("@"));
}

export function isAdminEmailConfigured() {
  return adminEmailList().length > 0;
}

export function isAuthConfigured() {
  return isPasswordConfigured() || ((isSupabaseAuthConfigured() || isFirebaseConfigured()) && isAdminEmailConfigured());
}

export function isAdminEmail(email) {
  if (typeof email !== "string") return false;
  return adminEmailList().includes(email.trim().toLowerCase());
}

export function verifyPassword(input) {
  const expected = process.env.ADMIN_PASSWORD || "";
  if (!expected || typeof input !== "string") return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

const FIREBASE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
let fbCertCache = { certs: null, expiresAt: 0 };
const fbUuidMap = new Map();

async function getFirebaseCerts() {
  const now = Date.now();
  if (fbCertCache.certs && fbCertCache.expiresAt > now) return fbCertCache.certs;
  const r = await fetch(FIREBASE_CERTS_URL);
  if (!r.ok) throw new Error("Failed to fetch Google verification certificates");
  const cc = r.headers.get("cache-control") || "";
  const m = cc.match(/max-age=(\d+)/);
  const maxAgeMs = m ? Number(m[1]) * 1000 : 300000;
  const certs = await r.json();
  fbCertCache = { certs, expiresAt: now + Math.max(60000, maxAgeMs) };
  return certs;
}

function b64UrlJson(seg) {
  return JSON.parse(Buffer.from(seg, "base64url").toString("utf8"));
}

async function resolveSupabaseUidForEmail(adminDb, email, name, picture) {
  const key = email.trim().toLowerCase();
  if (fbUuidMap.has(key)) return fbUuidMap.get(key);
  const { data: prof } = await adminDb.from("profiles").select("id").ilike("email", key).limit(1).maybeSingle();
  if (prof?.id) { fbUuidMap.set(key, prof.id); return prof.id; }
  const { data: created, error } = await adminDb.auth.admin.createUser({
    email: key,
    email_confirm: true,
    user_metadata: { full_name: name, avatar_url: picture }
  });
  if (!error && created?.user?.id) {
    fbUuidMap.set(key, created.user.id);
    return created.user.id;
  }
  const { data: listData } = await adminDb.auth.admin.listUsers({ page: 1, perPage: 200 });
  const match = (listData?.users || []).find(u => (u.email || "").toLowerCase() === key);
  if (match?.id) { fbUuidMap.set(key, match.id); return match.id; }
  return "";
}

export async function verifyFirebaseIdToken(idToken) {
  const projectId = (process.env.FIREBASE_PROJECT_ID || "").trim();
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID is not configured");
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) throw new Error("Malformed token");
  const [hdrB64, payB64, sigB64] = parts;
  const hdr = b64UrlJson(hdrB64);
  const pay = b64UrlJson(payB64);
  if (hdr.alg !== "RS256" || !hdr.kid) throw new Error("Invalid token algorithm");
  const certs = await getFirebaseCerts();
  const cert = certs[hdr.kid];
  if (!cert) throw new Error("Signing certificate not found");
  const ok = crypto.createVerify("RSA-SHA256").update(`${hdrB64}.${payB64}`).verify(cert, Buffer.from(sigB64, "base64url"));
  if (!ok) throw new Error("Invalid token signature");
  const now = Math.floor(Date.now() / 1000);
  if (pay.exp <= now) throw new Error("Token expired");
  if (pay.aud !== projectId) throw new Error("Token audience mismatch");
  if (pay.iss !== `https://securetoken.google.com/${projectId}`) throw new Error("Token issuer mismatch");
  if (!pay.sub) throw new Error("Token missing subject");

  const email = pay.email || "";
  const emailVerified = Boolean(pay.email_verified);
  const name = pay.name || (email ? email.split("@")[0] : "ZINABAR Customer");
  const picture = pay.picture || "";
  let uid = pay.sub;

  const adminDb = getSupabaseAdmin();
  if (adminDb && email) {
    const sbUid = await resolveSupabaseUidForEmail(adminDb, email, name, picture);
    if (sbUid) {
      uid = sbUid;
      const role = isAdminEmail(email) && emailVerified ? "admin" : "customer";
      await adminDb.from("profiles").upsert({ id: sbUid, email, name, photo: picture, role, updated_at: new Date().toISOString() }, { onConflict: "id" });
    }
  }
  return { uid, email, emailVerified, name, picture, provider: "firebase", accessToken: "" };
}

export async function verifySupabaseToken(accessToken) {
  if (!accessToken || typeof accessToken !== "string") throw new Error("Missing access token");
  let isFb = false;
  const parts = accessToken.split(".");
  if (parts.length === 3) {
    try {
      const pay = b64UrlJson(parts[1]);
      isFb = typeof pay.iss === "string" && pay.iss.startsWith("https://securetoken.google.com/");
    } catch {}
  }
  if (isFb) return await verifyFirebaseIdToken(accessToken);

  if (!isSbCfg()) throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are not configured");
  const sb = getSupabaseAdmin() || getSupabaseAnon(accessToken);
  const { data, error } = await sb.auth.getUser(accessToken);
  if (error || !data?.user) throw new Error(error?.message || "Invalid session");
  const u = data.user;
  const meta = u.user_metadata || {};
  const email = u.email || "";
  const emailVerified = Boolean(u.email_confirmed_at || meta.email_verified || u.confirmed_at);
  const name = meta.full_name || meta.name || email.split("@")[0] || "ZINABAR Customer";
  const picture = meta.avatar_url || meta.picture || "";

  // Ensure profile row exists and promote/sync admin role strictly via server ADMIN_EMAIL
  const adminDb = getSupabaseAdmin();
  if (adminDb && email) {
    const role = isAdminEmail(email) && emailVerified ? "admin" : "customer";
    await adminDb.from("profiles").upsert(
      { id: u.id, email, name, photo: picture, role, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );
  }

  return { uid: u.id, email, emailVerified, name, picture, provider: "supabase", accessToken };
}

export const verifyFirebaseToken = verifySupabaseToken;

export function createSessionToken(email = "admin") {
  const key = getSecret();
  if (!key) throw new Error("Server authentication is not configured");
  const payload = Buffer.from(JSON.stringify({
    role: "admin",
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    nonce: crypto.randomBytes(12).toString("hex")
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function parseCookies(request) {
  const raw = request.headers.get("cookie") || "";
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getAdminIdentity(request) {
  if (!isAuthConfigured()) return null;
  const key = getSecret();
  if (!key) return null;
  const token = parseCookies(request)[COOKIE_NAME];
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.role !== "admin" || typeof data.exp !== "number" || data.exp <= Math.floor(Date.now() / 1000)) return null;
    if (data.email && data.email !== "password-admin" && isAdminEmailConfigured() && !isAdminEmail(data.email)) {
      return null;
    }
    return { email: data.email || "admin", role: "admin" };
  } catch {
    return null;
  }
}

export function isAdminAuthenticated(request) {
  return Boolean(getAdminIdentity(request));
}

export function sessionCookieHeader(request, token, maxAge = SESSION_TTL_SEC) {
  const proto = request.headers.get("x-forwarded-proto") || (request.url.startsWith("https") ? "https" : "http");
  const secure = proto === "https" ? "; Secure" : "";
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function clearCookieHeader(request) {
  return sessionCookieHeader(request, "", 0);
}

export function requireAdmin(request) {
  if (!isAuthConfigured()) {
    return Response.json(
      { error: "Admin authentication is not configured. Set ADMIN_EMAIL + SUPABASE_* in Vercel." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  return null;
}

export async function requireCustomer(request) {
  if (!isSbCfg() && !isFirebaseConfigured()) {
    return {
      error: Response.json(
        { error: "Authentication is not configured on the server." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      )
    };
  }
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) {
    return {
      error: Response.json({ error: "Please sign in with Google to continue." }, { status: 401, headers: { "Cache-Control": "no-store" } })
    };
  }
  try {
    const user = await verifySupabaseToken(token);
    return { user };
  } catch (err) {
    return {
      error: Response.json({ error: `Invalid or expired session: ${err.message}` }, { status: 401, headers: { "Cache-Control": "no-store" } })
    };
  }
}
