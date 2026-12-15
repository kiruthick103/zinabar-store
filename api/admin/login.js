import {
  isAuthConfigured,
  isFirebaseConfigured,
  isAdminEmailConfigured,
  isAdminEmail,
  isPasswordConfigured,
  verifyFirebaseToken,
  verifyPassword,
  createSessionToken,
  sessionCookieHeader
} from "../../lib/auth.js";

export async function POST(request) {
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
  return Response.json(
    { ok: true, admin: adminId },
    {
      status: 200,
      headers: {
        "Set-Cookie": sessionCookieHeader(request, token),
        "Cache-Control": "no-store"
      }
    }
  );
}