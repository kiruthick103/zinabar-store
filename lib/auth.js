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

export function enforceRateLimit(request, bucket, maxReq = 60, windowSec = 60) {
  const key = `${bucket}:${getClientIpHash(request)}`;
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
  if (entry.count > maxReq) {
    const retryAfter = Math.max(1, Math.ceil((entry.reset - now) / 1000));
    return Response.json(
      { error: `Too many requests. Try again in ${retryAfter}s.` },
      { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
    );
  }
  return null;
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
  return isSbCfg();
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
  return isPasswordConfigured() || (isSupabaseAuthConfigured() && isAdminEmailConfigured());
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

export async function verifySupabaseToken(accessToken) {
  if (!isSbCfg()) throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are not configured");
  if (!accessToken || typeof accessToken !== "string") throw new Error("Missing access token");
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
      { id: u.id, email, name, photo: picture, role },
      { onConflict: "id" }
    );
  }

  return { uid: u.id, email, emailVerified, name, picture, accessToken };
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
  if (!isSbCfg()) {
    return {
      error: Response.json(
        { error: "Supabase Auth is not configured on the server (set SUPABASE_URL and SUPABASE_ANON_KEY)." },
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
