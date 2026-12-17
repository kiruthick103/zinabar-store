import { clearCookieHeader, isAuthConfigured, isAdminAuthenticated, isAdminEmailConfigured, isFirebaseConfigured, isPasswordConfigured } from "../../lib/auth.js";
import { storageKind } from "../../lib/store.js";

export async function GET(request) {
  return Response.json(
    {
      configured: isAuthConfigured(),
      authenticated: isAdminAuthenticated(request),
      googleAdminEnabled: isFirebaseConfigured() && isAdminEmailConfigured(),
      passwordEnabled: isPasswordConfigured(),
      storage: storageKind()
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request) {
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Set-Cookie": clearCookieHeader(request),
        "Cache-Control": "no-store"
      }
    }
  );
}