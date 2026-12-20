import {
  clearCookieHeader,
  createSessionToken,
  enforceRateLimit,
  getAdminIdentity,
  isAdminEmail,
  isAdminEmailConfigured,
  isAuthConfigured,
  isFirebaseConfigured,
  isPasswordConfigured,
  isSupabaseAuthConfigured,
  sessionCookieHeader,
  verifyPassword,
  verifySupabaseToken
} from "../../lib/auth.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../../lib/http.js";
import { appendAudit, storageKind } from "../../lib/store.js";

export const GET = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "admin-session", 60, 60);
  if (rl) return rl;
  const identity = getAdminIdentity(request);
  return jsonOk({
    configured: isAuthConfigured(),
    authenticated: Boolean(identity),
    adminEmail: identity?.email || "",
    role: identity?.role || "guest",
    googleAdminEnabled: (isSupabaseAuthConfigured() || isFirebaseConfigured()) && isAdminEmailConfigured(),
    passwordEnabled: isPasswordConfigured(),
    storage: storageKind()
  });
});

export const POST = withApiHandler(async request => {
  const sp = new URL(request.url).searchParams;
  if (sp.get("logout") === "1") {
    const identity = getAdminIdentity(request);
    if (identity) await appendAudit(identity.email, "admin_logout", "", "Signed out of Admin Portal");
    return jsonOk({ ok: true }, 200, { "Set-Cookie": clearCookieHeader(request) });
  }

  const rl = await enforceRateLimit(request, "admin-login", 15, 60);
  if (rl) return rl;
  if (!isAuthConfigured()) return jsonError("Admin authentication is not configured on the server.", 503);

  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  let adminId = "";
  const token = body.accessToken || body.idToken;
  if (token) {
    if ((!isSupabaseAuthConfigured() && !isFirebaseConfigured()) || !isAdminEmailConfigured()) {
      return jsonError("Google admin login is not configured.", 503);
    }
    try {
      const user = await verifySupabaseToken(token);
      if (!user.emailVerified || !isAdminEmail(user.email)) {
        return jsonError("This Google account is not authorized for ZINABAR Admin.", 403);
      }
      adminId = user.email;
    } catch (err) {
      return jsonError(`Google verification failed: ${err.message}`, 401);
    }
  } else if (typeof body.password === "string") {
    if (!isPasswordConfigured()) return jsonError("Password login is disabled.", 403);
    if (!verifyPassword(body.password)) return jsonError("Invalid admin password.", 401);
    adminId = "password-admin";
  } else {
    return jsonError("Provide Google credentials or admin password.", 400);
  }

  const sessionToken = createSessionToken(adminId);
  await appendAudit(adminId, "admin_login", "", "Authenticated to Admin Portal");
  return jsonOk(
    { ok: true, admin: adminId, role: "admin", redirect: "/admin/analytics" },
    200,
    { "Set-Cookie": sessionCookieHeader(request, sessionToken) }
  );
});
