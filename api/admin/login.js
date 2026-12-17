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
  sessionCookieHeader,
  verifyFirebaseToken,
  verifyPassword
} from "../../lib/auth.js";
import { appendAudit, storageKind } from "../../lib/store.js";

export async function GET(request) {
  const identity = getAdminIdentity(request);
  return Response.json(
    {
      configured: isAuthConfigured(),
      authenticated: Boolean(identity),
      adminEmail: identity?.email || "",
      role: identity?.role || "guest",
      googleAdminEnabled: isFirebaseConfigured() && isAdminEmailConfigured(),
      passwordEnabled: isPasswordConfigured(),
      storage: storageKind()
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request) {
  const sp = new URL(request.url).searchParams;
  if (sp.get("logout") === "1") {
    const identity = getAdminIdentity(request);
    if (identity) await appendAudit(identity.email, "admin_logout", "", "Signed out of Admin Portal");
    return Response.json(
      { ok: true },
      { status: 200, headers: { "Set-Cookie": clearCookieHeader(request), "Cache-Control": "no-store" } }
    );
  }

  const rl = enforceRateLimit(request, "admin-login", 15, 60);
  if (rl) return rl;

  if (!isAuthConfigured()) {
    return Response.json(
      { error: "Admin authentication is not configured on the server." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  let adminId = "";
  if (body?.idToken) {
    if (!isFirebaseConfigured() || !isAdminEmailConfigured()) {
      return Response.json({ error: "Google admin login is not configured." }, { status: 503 });
    }
    try {
      const user = await verifyFirebaseToken(body.idToken);
      if (!user.emailVerified || !isAdminEmail(user.email)) {
        return Response.json({ error: "This Google account is not authorized for ZINABAR Admin." }, { status: 403 });
      }
      adminId = user.email;
    } catch (err) {
      return Response.json({ error: `Google verification failed: ${err.message}` }, { status: 401 });
    }
  } else if (typeof body?.password === "string") {
    if (!isPasswordConfigured()) {
      return Response.json({ error: "Password login is disabled; sign in with your admin Google account." }, { status: 403 });
    }
    if (!verifyPassword(body.password)) {
      return Response.json({ error: "Invalid admin password." }, { status: 401 });
    }
    adminId = "password-admin";
  } else {
    return Response.json({ error: "Provide Google credentials or admin password." }, { status: 400 });
  }

  const token = createSessionToken(adminId);
  await appendAudit(adminId, "admin_login", "", "Authenticated to Admin Portal");
  return Response.json(
    { ok: true, admin: adminId, role: "admin", redirect: "/admin/analytics" },
    {
      status: 200,
      headers: {
        "Set-Cookie": sessionCookieHeader(request, token),
        "Cache-Control": "no-store"
      }
    }
  );
}
