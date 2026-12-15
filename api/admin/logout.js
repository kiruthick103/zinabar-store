import { clearCookieHeader } from "../../lib/auth.js";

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