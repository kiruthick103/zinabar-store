import { isAuthConfigured, isAdminAuthenticated } from "../../lib/auth.js";
import { storageKind } from "../../lib/store.js";

export async function GET(request) {
  return Response.json(
    {
      configured: isAuthConfigured(),
      authenticated: isAdminAuthenticated(request),
      storage: storageKind()
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}