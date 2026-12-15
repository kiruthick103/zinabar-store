import crypto from "node:crypto";

const COOKIE_NAME = "zinabar_admin";
const SESSION_TTL_SEC = 60 * 60 * 12; // 12 hours

function getSecret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "";
  if (!s) return null;
  return crypto.createHash("sha256").update(`zinabar-session:${s}`).digest();
}

export function isAuthConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 6);
}

export function verifyPassword(input) {
  const expected = process.env.ADMIN_PASSWORD || "";
  if (!expected || typeof input !== "string") return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken() {
  const key = getSecret();
  if (!key) throw new Error("Server authentication is not configured");
  const payload = Buffer.from(JSON.stringify({
    role: "admin",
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
      { error: "Admin authentication is not configured. Set ADMIN_PASSWORD in Vercel environment variables." },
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