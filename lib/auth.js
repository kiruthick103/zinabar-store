import crypto from "node:crypto";

const COOKIE_NAME = "zinabar_admin";
const SESSION_TTL_SEC = 60 * 60 * 12;
const JWK_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

let jwkCache = { keys: null, exp: 0 };

function getSecret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.FIREBASE_PROJECT_ID || "";
  if (!s) return null;
  return crypto.createHash("sha256").update(`zinabar-session:${s}`).digest();
}

export function isPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 6);
}

export function isFirebaseConfigured() {
  return Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_API_KEY);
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
  return isPasswordConfigured() || (isFirebaseConfigured() && isAdminEmailConfigured());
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

async function getGoogleJwks() {
  const now = Date.now();
  if (jwkCache.keys && jwkCache.exp > now) return jwkCache.keys;
  const res = await fetch(JWK_URL);
  if (!res.ok) throw new Error("Failed to fetch Google JWKs");
  const cc = res.headers.get("cache-control") || "";
  const match = cc.match(/max-age=(\d+)/i);
  const maxAgeMs = (match ? Number(match[1]) : 3600) * 1000;
  const data = await res.json();
  jwkCache = { keys: data.keys || [], exp: now + maxAgeMs };
  return jwkCache.keys;
}

export async function verifyFirebaseToken(idToken) {
  const projectId = (process.env.FIREBASE_PROJECT_ID || "").trim();
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID is not configured");
  if (!idToken || typeof idToken !== "string") throw new Error("Missing ID token");
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Malformed token");
  const [hdrB64, payB64, sigB64] = parts;
  const header = JSON.parse(Buffer.from(hdrB64, "base64url").toString("utf8"));
  const payload = JSON.parse(Buffer.from(payB64, "base64url").toString("utf8"));
  if (header.alg !== "RS256" || !header.kid) throw new Error("Unsupported token algorithm");

  const keys = await getGoogleJwks();
  const jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) throw new Error("Unknown token signing key");

  const pubKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
  const ok = crypto.verify(
    "RSA-SHA256",
    Buffer.from(`${hdrB64}.${payB64}`),
    pubKey,
    Buffer.from(sigB64, "base64url")
  );
  if (!ok) throw new Error("Invalid token signature");

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) throw new Error("Token audience mismatch");
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error("Token issuer mismatch");
  if (typeof payload.exp !== "number" || payload.exp <= now) throw new Error("Token expired");
  if (typeof payload.iat !== "number" || payload.iat > now + 300) throw new Error("Token issued in future");
  if (!payload.sub || typeof payload.sub !== "string") throw new Error("Missing subject");

  return {
    uid: payload.sub,
    email: payload.email || "",
    emailVerified: Boolean(payload.email_verified),
    name: payload.name || payload.email || "ZINABAR Customer",
    picture: payload.picture || ""
  };
}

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

export function isAdminAuthenticated(request) {
  if (!isAuthConfigured()) return false;
  const key = getSecret();
  if (!key) return false;
  const token = parseCookies(request)[COOKIE_NAME];
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expectedSig = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.role === "admin" && typeof data.exp === "number" && data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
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
      { error: "Admin authentication is not configured. Set ADMIN_EMAIL + FIREBASE_* or ADMIN_PASSWORD in Vercel." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }
  return null;
}

export async function requireCustomer(request) {
  if (!isFirebaseConfigured()) {
    return {
      error: Response.json(
        { error: "Google login is not configured on the server (set FIREBASE_PROJECT_ID and FIREBASE_API_KEY)." },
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
    const user = await verifyFirebaseToken(token);
    return { user };
  } catch (err) {
    return {
      error: Response.json({ error: `Invalid or expired Google session: ${err.message}` }, { status: 401, headers: { "Cache-Control": "no-store" } })
    };
  }
}