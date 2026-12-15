import { isAuthConfigured, verifyPassword, createSessionToken, sessionCookieHeader } from "../../lib/auth.js";

export async function POST(request) {
  if (!isAuthConfigured()) {
    return Response.json(
      { error: "ADMIN_PASSWORD is not configured on the server." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!verifyPassword(body?.password)) {
    return Response.json(
      { error: "Invalid admin password." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }
  const token = createSessionToken();
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Set-Cookie": sessionCookieHeader(request, token),
        "Cache-Control": "no-store"
      }
    }
  );
}