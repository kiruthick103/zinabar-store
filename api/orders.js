import crypto from "node:crypto";
import { enforceRateLimit, requireCustomer } from "../lib/auth.js";
import { sendOrderLifecycleEmail } from "../lib/email.js";
import { geoFromRequest, jsonError, jsonOk, readJson, withApiHandler } from "../lib/http.js";
import { getItems, getOrders, getSettings, placeOrderInDb, quoteOrderTotals, recordEvent, shipOptionsFromSettings, updateOrderInDb } from "../lib/store.js";
import { cleanPhone, isValidEmail, isValidPhone } from "../shared/validation.js";

function rzpAuthHeader(keyId, keySec) {
  return "Basic " + Buffer.from(`${keyId}:${keySec}`).toString("base64");
}

function safeHexEqual(aHex, bHex) {
  const a = Buffer.from(String(aHex || "").toLowerCase(), "utf8");
  const b = Buffer.from(String(bHex || "").toLowerCase(), "utf8");
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const GET = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "orders-read", 60, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;
  const orders = await getOrders(auth.user.uid, auth.user.emailVerified ? auth.user.email : "", auth.user.accessToken);
  return jsonOk({ orders });
});

export const POST = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "orders-create", 20, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  const settings = await getSettings();
  const shipList = shipOptionsFromSettings(settings);

  if (new URL(request.url).searchParams.get("action") === "rzp-order") {
    const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
    const keySec = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    if (!keyId || !keySec || keyId.includes("XXXX")) {
      return jsonError("Online payment gateway is not configured.", 400);
    }
    const quoted = await quoteOrderTotals({
      reqLines: Array.isArray(body.lines) ? body.lines : [],
      shipIdx: Number(body.shipIndex ?? 0),
      couponCode: String(body.couponCode || "").trim().toUpperCase()
    });
    if (quoted.error) return jsonError(quoted.error, quoted.status || 400);
    const amt = Math.max(100, Math.round(quoted.total * 100));
    const r = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: rzpAuthHeader(keyId, keySec),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ amount: amt, currency: "INR", receipt: "znb_" + Date.now(), notes: { uid: String(auth.user.uid) } })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return jsonError(d?.error?.description || "Payment order creation failed", 502);
    return jsonOk({ orderId: d.id, amount: d.amount, currency: d.currency });
  }

  const name = String(body.name || auth.user.name || "").trim();
  const phone = cleanPhone(body.phone);
  const email = String(body.email || auth.user.email || "").trim();
  const shipIdx = Number(body.shipIndex);
  const address = String(body.address || "").trim();
  const rawPay = String(body.pay || "").trim();
  const reqLines = Array.isArray(body.lines) ? body.lines : [];
  const couponCode = String(body.couponCode || "").trim().toUpperCase();

  const isCod = rawPay === "cod" || rawPay === "Cash on delivery or pickup";
  const isOnline = rawPay === "online" || rawPay === "Razorpay Online" || rawPay === "Razorpay (Test)";

  if (name.length < 2) return jsonError("Enter a valid full name.", 400);
  if (!isValidPhone(phone)) return jsonError("Enter a valid 10-digit mobile number.", 400);
  if (!isValidEmail(email)) return jsonError("Enter a valid email address.", 400);
  if (!Number.isInteger(shipIdx) || shipIdx < 0 || shipIdx >= shipList.length) return jsonError("Select a valid delivery method.", 400);
  if (shipIdx !== 3 && (address.length < 8 || !/\b\d{6}\b/.test(address))) {
    return jsonError("Enter a full delivery address with a 6-digit PIN code.", 400);
  }
  if (!isCod && !isOnline) return jsonError("Select a valid payment method.", 400);
  if (isCod && settings.codEnabled === false) return jsonError("Cash on delivery is currently disabled.", 400);
  if (!reqLines.length) return jsonError("Your bag is empty.", 400);

  const paymentId = String(body.razorpayPaymentId || "").trim();
  const rzpOrderId = String(body.razorpayOrderId || "").trim();
  const rzpSig = String(body.razorpaySignature || "").trim();
  const rzpKeyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const rzpSecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  let normalizedPay = "Cash on delivery or pickup";

  if (isOnline) {
    if (!rzpKeyId || !rzpSecret || rzpKeyId.includes("XXXX")) {
      return jsonError("Online payment gateway is not configured.", 400);
    }
    if (!rzpOrderId || !paymentId || !rzpSig) {
      return jsonError("Missing payment verification details.", 400);
    }
    const expected = crypto.createHmac("sha256", rzpSecret).update(`${rzpOrderId}|${paymentId}`).digest("hex");
    if (!safeHexEqual(expected, rzpSig)) {
      return jsonError("Payment signature verification failed.", 400);
    }
    const quoted = await quoteOrderTotals({ reqLines, shipIdx, couponCode });
    if (quoted.error) return jsonError(quoted.error, quoted.status || 400);
    const expectedPaise = Math.round(quoted.total * 100);

    const authHdr = rzpAuthHeader(rzpKeyId, rzpSecret);
    const [ordRes, payRes] = await Promise.all([
      fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(rzpOrderId)}`, { headers: { Authorization: authHdr } }),
      fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: authHdr } })
    ]);
    const [ordData, payData] = await Promise.all([ordRes.json().catch(() => ({})), payRes.json().catch(() => ({}))]);
    if (!ordRes.ok || !payRes.ok) {
      return jsonError("Could not verify payment with Razorpay.", 502);
    }
    if (
      Number(ordData.amount) !== expectedPaise ||
      ordData.currency !== "INR" ||
      payData.order_id !== rzpOrderId ||
      Number(payData.amount) !== expectedPaise ||
      payData.currency !== "INR" ||
      !["captured", "authorized"].includes(payData.status)
    ) {
      return jsonError("Payment amount or status did not match order total.", 400);
    }
    normalizedPay = rzpKeyId.startsWith("rzp_live_") ? "Razorpay Online" : "Razorpay (Test)";
  }

  const geo = geoFromRequest(request);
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
    pay: normalizedPay,
    reqLines,
    couponCode,
    paymentId: isOnline ? paymentId : "",
    razorpayOrderId: isOnline ? rzpOrderId : ""
  });

  if (res.error) return jsonError(res.error, res.status || 400);
  await sendOrderLifecycleEmail({ kind: "placed", order: res.order, settings }).catch(() => {});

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

  return jsonOk({ order: res.order, items: res.items }, 201);
});

export const PATCH = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "orders-patch", 20, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  const mine = await getOrders(auth.user.uid, auth.user.emailVerified ? auth.user.email : "", auth.user.accessToken);
  const order = mine.find(o => String(o.no) === String(body.no));
  if (!order) return jsonError("Order not found.", 404);

  const action = String(body.action || "").trim();
  const reason = String(body.reason || "").trim().slice(0, 240);
  const nowIso = new Date().toISOString();

  if (action === "cancel") {
    if (!["New", "Placed", "Packed"].includes(order.status)) {
      return jsonError("Only orders before dispatch can be cancelled.", 400);
    }
    const patch = { status: "Cancelled", note: reason || "Cancelled by customer" };
    if (String(order.pay || "").toLowerCase().includes("razorpay") && order.refund?.status !== "Processed") {
      patch.refund = {
        status: "Pending",
        amount: Number(order.total || 0),
        note: "Customer cancelled prepaid order — refund pending",
        updatedAt: nowIso
      };
    }
    const upd = await updateOrderInDb(order.no, patch);
    const items = await getItems({ publishedOnly: true, publicView: true });
    return jsonOk({ order: upd?.order || order, items });
  }

  if (action === "return" || action === "exchange") {
    if (order.status !== "Delivered") return jsonError("Return or exchange is only available after delivery.", 400);
    if (reason.length < 5) return jsonError("Please share a short reason (at least 5 characters).", 400);
    const nextStatus = action === "return" ? "Return Requested" : "Exchange Requested";
    const upd = await updateOrderInDb(order.no, {
      status: nextStatus,
      note: reason,
      returnRequest: { type: action === "return" ? "Return" : "Exchange", reason, status: "Requested", requestedAt: nowIso }
    });
    return jsonOk({ order: upd?.order || order });
  }

  return jsonError("Invalid order action.", 400);
});
