/**
 * Standardized HTTP response, JSON parsing, request geo/device, and error-boundary helpers for Vercel API routes.
 */

export function jsonOk(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...extraHeaders }
  });
}

export function jsonError(message, status = 400, extraHeaders = {}) {
  return Response.json(
    { error: String(message || "Request failed") },
    { status, headers: { "Cache-Control": "no-store", ...extraHeaders } }
  );
}

export async function readJson(request) {
  try {
    const data = await request.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { errorResponse: jsonError("Expected JSON object body", 400) };
    }
    return { data };
  } catch {
    return { errorResponse: jsonError("Invalid JSON body", 400) };
  }
}

export function geoFromRequest(request) {
  const rawCity = request.headers.get("x-vercel-ip-city") || "";
  let city = "";
  if (rawCity) {
    try { city = decodeURIComponent(rawCity); } catch { city = rawCity; }
  }
  const state = request.headers.get("x-vercel-ip-country-region") || "";
  return { city, state };
}

export function parseDevice(ua = "") {
  const s = String(ua || "").toLowerCase();
  if (/ipad|tablet/.test(s)) return "Tablet";
  if (/mobi|android|iphone/.test(s)) return "Mobile";
  return "Desktop";
}

export function withApiHandler(handler) {
  return async function apiWrapper(request, ...rest) {
    try {
      return await handler(request, ...rest);
    } catch (err) {
      const msg = err?.message && !/sql|postgres|stack|supabase_service/i.test(err.message)
        ? err.message
        : "Internal server error";
      return jsonError(msg, 500);
    }
  };
}
