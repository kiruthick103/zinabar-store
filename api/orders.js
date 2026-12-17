import { enforceRateLimit, requireCustomer } from "../lib/auth.js";
import { SHIP, getItems, getOrders, getSettings, placeOrderInDb, recordEvent, updateOrderInDb } from "../lib/store.js";

function geoFromReq(request) {
  const rawCity = request.headers.get("x-vercel-ip-city") || "";
  const city = rawCity ? decodeURIComponent(rawCity) : "";
  const state = request.headers.get("x-vercel-ip-country-region") || "";
  return { city, state };
}

export async function GET(request) {
  const rl = enforceRateLimit(request, "orders-read", 60, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;
  const orders = await getOrders(auth.user.uid, auth.user.email, auth.user.accessToken);
  return Response.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const rl = enforceRateLimit(request, "orders-create", 20, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body" }, { status: 400 }); }

  const settings = await getSettings();
  const name = String(body.name || auth.user.name || "").trim();
  const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
  const email = String(body.email || auth.user.email || "").trim();
  const shipIdx = Number(body.shipIndex);
  const address = String(body.address || "").trim();
  const pay = String(body.pay || "").trim();
  const reqLines = Array.isArray(body.lines) ? body.lines : [];
  const couponCode = String(body.couponCode || "").trim().toUpperCase();

  if (name.length < 2) return Response.json({ error: "Enter a valid full name." }, { status: 400 });
  if (!/^\d{10}$/.test(phone)) return Response.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!Number.isInteger(shipIdx) || shipIdx < 0 || shipIdx >= SHIP.length) return Response.json({ error: "Select a valid delivery method." }, { status: 400 });
  if (shipIdx !== 3 && (address.length < 8 || !/\b\d{6}\b/.test(address))) {
    return Response.json({ error: "Enter a full delivery address with a 6-digit PIN code." }, { status: 400 });
  }
  if (pay.toLowerCase().includes("cash on delivery") && settings.codEnabled === false) {
    return Response.json({ error: "Cash on delivery is currently disabled." }, { status: 400 });
  }
  if (!reqLines.length) return Response.json({ error: "Your bag is empty." }, { status: 400 });

  const geo = geoFromReq(request);
  const res = await placeOrderInDb({
    uid: auth.user.uid,
    userEmail: auth.user.email || email,
    name,
    phone,
    email,
    address,
    city: String(body.city || geo.city || "").trim().slice(0, 60),
    state: String(body.state || geo.state || "").trim().slice(0, 60),
    shipIdx,
    pay: pay || "Cash on delivery or pickup",
    reqLines,
    couponCode
  });

  if (res.error) return Response.json({ error: res.error }, { status: res.status || 400 });

  if (body.analyticsConsent === true) {
    await recordEvent({
      type: "purchase",
      session_id: String(body.sid || auth.user.uid).slice(0, 48),
      user_id: auth.user.uid,
      user_name: auth.user.name || name,
      page: "/checkout",
      value: res.order.total,
      city: res.order.city || geo.city || "",
      state: res.order.state || geo.state || "",
      device: "Checkout",
      cart: []
    }).catch(() => {});
  }

  return Response.json({ order: res.order, items: res.items }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request) {
  const rl = enforceRateLimit(request, "orders-patch", 20, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const mine = await getOrders(auth.user.uid, auth.user.email, auth.user.accessToken);
  const order = mine.find(o => String(o.no) === String(body.no));
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });

  const action = String(body.action || "").trim();
  const reason = String(body.reason || "").trim().slice(0, 240);
  const nowIso = new Date().toISOString();

  if (action === "cancel") {
    if (!["New", "Placed", "Packed"].includes(order.status)) {
      return Response.json({ error: "Only orders before dispatch can be cancelled." }, { status: 400 });
    }
    const upd = await updateOrderInDb(order.no, { status: "Cancelled", note: reason || "Cancelled by customer" });
    const items = await getItems();
    return Response.json({ order: upd?.order || order, items }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "return" || action === "exchange") {
    if (order.status !== "Delivered") return Response.json({ error: "Return or exchange is only available after delivery." }, { status: 400 });
    if (reason.length < 5) return Response.json({ error: "Please share a short reason (at least 5 characters)." }, { status: 400 });
    const nextStatus = action === "return" ? "Return Requested" : "Exchange Requested";
    const upd = await updateOrderInDb(order.no, {
      status: nextStatus,
      note: reason,
      returnRequest: { type: action === "return" ? "Return" : "Exchange", reason, status: "Requested", requestedAt: nowIso }
    });
    return Response.json({ order: upd?.order || order }, { headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ error: "Invalid order action." }, { status: 400 });
}
