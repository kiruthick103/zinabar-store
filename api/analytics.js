import { enforceRateLimit, isFirebaseConfigured, isSupabaseAuthConfigured, requireAdmin, verifySupabaseToken } from "../lib/auth.js";
import { geoFromRequest, jsonError, jsonOk, parseDevice, readJson, withApiHandler } from "../lib/http.js";
import { getSimpleAnalytics, recordEvent } from "../lib/store.js";

const VALID_TYPES = new Set([
  "heartbeat", "intro_view", "intro_enter", "intro_skip", "intro_mood_click", "intro_drop_signup",
  "page_view", "product_view", "add_to_cart", "remove_from_cart", "wishlist", "begin_checkout", "purchase", "login", "logout"
]);

export const POST = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "track", 120, 60);
  if (rl) return rl;

  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  if (body.consent !== true) {
    return jsonOk({ tracked: false, reason: "consent_required" }, 202);
  }

  const sessionId = String(body.sid || body.session_id || "").trim().slice(0, 48);
  const type = VALID_TYPES.has(body.type) ? body.type : "heartbeat";
  if (sessionId.length < 4) return jsonError("Invalid session_id", 400);

  let userId = null;
  let userName = "Guest";
  const authHdr = request.headers.get("authorization") || "";
  const token = authHdr.startsWith("Bearer ") ? authHdr.slice(7).trim() : "";
  if (token && (isSupabaseAuthConfigured() || isFirebaseConfigured())) {
    try {
      const u = await verifySupabaseToken(token);
      userId = u.uid;
      userName = u.email ? `${u.name || "Customer"} (${u.email})` : (u.name || "Customer");
    } catch {}
  }

  const { city, state } = geoFromRequest(request);
  const device = parseDevice(request.headers.get("user-agent") || "");
  const cart = Array.isArray(body.cart)
    ? body.cart.slice(0, 25).map(c => ({
        id: Number(c.id),
        name: String(c.name || "").slice(0, 80),
        s: String(c.s || "").slice(0, 20),
        n: Math.max(1, Number(c.n) || 1),
        price: Math.max(0, Number(c.price) || 0)
      }))
    : [];

  await recordEvent({
    type,
    session_id: sessionId,
    user_id: userId,
    user_name: userName,
    product_id: body.productId ? Number(body.productId) : null,
    product_name: body.productName ? String(body.productName).slice(0, 80) : "",
    cat: body.cat ? String(body.cat).slice(0, 40) : "",
    subcat: body.subcat ? String(body.subcat).slice(0, 40) : "",
    page: String(body.page || "/").slice(0, 120),
    value: body.value ? Math.max(0, Math.round(Number(body.value) || 0)) : 0,
    qty: body.qty ? Math.max(1, Math.round(Number(body.qty) || 1)) : 1,
    city,
    state,
    device,
    cart
  });

  return jsonOk({ tracked: true });
});

export const GET = withApiHandler(async request => {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-analytics", 60, 60);
  if (rl) return rl;

  const sp = new URL(request.url).searchParams;
  const range = ["today", "7d", "30d"].includes(sp.get("range")) ? sp.get("range") : "7d";
  const data = await getSimpleAnalytics(range);

  if (sp.get("format") === "csv") {
    const header = "timestamp,type,user,product,page,value,city,state,device\n";
    const rows = (data.csvEvents || []).map(e => [
      e.created_at, e.type, e.user_name || "Guest", e.product_name || "", e.page || "",
      e.value || 0, e.city || "", e.state || "", e.device || ""
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    return new Response(header + rows, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="zinabar-analytics.csv"',
        "Cache-Control": "no-store"
      }
    });
  }

  return jsonOk(data);
});
