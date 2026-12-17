import { enforceRateLimit, requireCustomer } from "../lib/auth.js";
import {
  SHIP,
  appendAnalyticsEvent,
  getCoupons,
  getItems,
  getOrders,
  getSettings,
  saveCoupons,
  saveItems,
  saveOrders
} from "../lib/store.js";
import { computeCouponDiscount } from "./config.js";

function geoFromReq(request) {
  const rawCity = request.headers.get("x-vercel-ip-city") || "";
  const city = rawCity ? decodeURIComponent(rawCity) : "";
  const region = request.headers.get("x-vercel-ip-country-region") || "";
  return { city, region };
}

export async function GET(request) {
  const rl = enforceRateLimit(request, "orders-read", 60, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;
  const orders = await getOrders();
  const mine = orders.filter(
    o => o.uid === auth.user.uid || (auth.user.email && o.userEmail && o.userEmail.toLowerCase() === auth.user.email.toLowerCase())
  );
  return Response.json({ orders: mine }, { headers: { "Cache-Control": "no-store" } });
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
  if (!Number.isInteger(shipIdx) || shipIdx < 0 || shipIdx >= SHIP.length) {
    return Response.json({ error: "Select a valid delivery method." }, { status: 400 });
  }
  if (shipIdx !== 3 && (address.length < 8 || !/\b\d{6}\b/.test(address))) {
    return Response.json({ error: "Enter a full delivery address with a 6-digit PIN code." }, { status: 400 });
  }
  if (pay.toLowerCase().includes("cash on delivery") && settings.codEnabled === false) {
    return Response.json({ error: "Cash on delivery is currently disabled." }, { status: 400 });
  }
  if (!reqLines.length) return Response.json({ error: "Your bag is empty." }, { status: 400 });

  const items = await getItems();
  let subtotal = 0;
  const orderLines = [];

  for (const line of reqLines) {
    const prod = items.find(p => p.id == line.id);
    const sz = String(line.s || "");
    const color = String(line.c || "").trim();
    const qty = Number(line.n);
    if (!prod || !Number.isInteger(qty) || qty < 1) {
      return Response.json({ error: "Invalid bag item." }, { status: 400 });
    }
    const avail = Number(prod.sizes?.[sz] || 0);
    if (avail < qty) {
      return Response.json({ error: `Insufficient stock for ${prod.name} (${sz}).` }, { status: 409 });
    }
    prod.sizes[sz] = avail - qty;
    subtotal += prod.price * qty;
    orderLines.push({
      id: prod.id,
      name: prod.name,
      cat: prod.cat,
      subcat: prod.subcat || "",
      s: sz,
      c: color,
      n: qty,
      price: prod.price
    });
  }

  let discountAmount = 0;
  let appliedCoupon = "";
  const coupons = await getCoupons();
  if (couponCode) {
    const c = coupons.find(x => String(x.code || "").toUpperCase() === couponCode);
    const check = computeCouponDiscount(c, subtotal);
    if (!check.valid) return Response.json({ error: check.message }, { status: 400 });
    discountAmount = check.discount;
    appliedCoupon = c.code;
    c.usedCount = Number(c.usedCount || 0) + 1;
  }

  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const freeMin = Number(settings.freeShipMin ?? 1999);
  const deliveryFee = shipIdx === 0 && netSubtotal >= freeMin ? 0 : SHIP[shipIdx][1];
  const total = netSubtotal + deliveryFee;
  const geo = geoFromReq(request);
  const nowIso = new Date().toISOString();

  const order = {
    no: Date.now(),
    uid: auth.user.uid,
    userEmail: auth.user.email || email,
    name,
    phone,
    email,
    address: shipIdx === 3 ? "Store pickup" : address,
    city: String(body.city || geo.city || "").trim().slice(0, 60),
    state: String(body.state || geo.region || "").trim().slice(0, 60),
    ship: SHIP[shipIdx][0],
    pay: pay || "Cash on delivery or pickup",
    subtotal,
    discountAmount,
    couponCode: appliedCoupon,
    deliveryFee,
    total,
    status: "Placed",
    trackingNumber: "",
    carrier: "",
    timeline: [{ status: "Placed", ts: nowIso, note: "Order placed by customer" }],
    lines: orderLines,
    createdAt: nowIso
  };

  const orders = await getOrders();
  orders.unshift(order);
  await saveItems(items);
  await saveOrders(orders);
  if (appliedCoupon) await saveCoupons(coupons);

  if (body.analyticsConsent === true) {
    await appendAnalyticsEvent({
      id: Date.now(),
      ts: Date.now(),
      sid: String(body.sid || auth.user.uid).slice(0, 48),
      type: "purchase",
      page: "/checkout",
      value: total,
      city: order.city || geo.city || "India",
      region: order.state || geo.region || "",
      country: "IN",
      actorType: "Customer",
      actorName: auth.user.name || name
    });
  }

  return Response.json({ order, items }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request) {
  const rl = enforceRateLimit(request, "orders-patch", 20, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const orders = await getOrders();
  const order = orders.find(o =>
    String(o.no) === String(body.no) &&
    (o.uid === auth.user.uid || (auth.user.email && o.userEmail?.toLowerCase() === auth.user.email.toLowerCase()))
  );
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });

  const action = String(body.action || "").trim();
  const reason = String(body.reason || "").trim().slice(0, 240);
  const nowIso = new Date().toISOString();

  if (action === "cancel") {
    if (!["New", "Placed", "Packed"].includes(order.status)) {
      return Response.json({ error: "Only orders before dispatch can be cancelled." }, { status: 400 });
    }
    const items = await getItems();
    for (const l of order.lines || []) {
      const p = items.find(x => x.id == l.id);
      if (p && l.s in (p.sizes || {})) p.sizes[l.s] = Math.max(0, Number(p.sizes[l.s] || 0) + Number(l.n || 0));
    }
    order.status = "Cancelled";
    order.timeline = [...(order.timeline || []), { status: "Cancelled", ts: nowIso, note: reason || "Cancelled by customer" }];
    await saveItems(items);
    await saveOrders(orders);
    return Response.json({ order, items }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "return" || action === "exchange") {
    if (order.status !== "Delivered") {
      return Response.json({ error: "Return or exchange is only available after delivery." }, { status: 400 });
    }
    if (reason.length < 5) {
      return Response.json({ error: "Please share a short reason (at least 5 characters)." }, { status: 400 });
    }
    const nextStatus = action === "return" ? "Return Requested" : "Exchange Requested";
    order.status = nextStatus;
    order.returnRequest = {
      type: action === "return" ? "Return" : "Exchange",
      reason,
      status: "Requested",
      requestedAt: nowIso
    };
    order.timeline = [...(order.timeline || []), { status: nextStatus, ts: nowIso, note: reason }];
    await saveOrders(orders);
    return Response.json({ order }, { headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ error: "Invalid order action." }, { status: 400 });
}
