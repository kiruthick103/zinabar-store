import assert from "node:assert/strict";
import crypto from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

const mod = rel => import(pathToFileURL(path.resolve(rel)).href);

// Configure test env (never real secrets)
process.env.SUPABASE_URL = "https://example.supabase.co";
delete process.env.SESSION_SECRET;
delete process.env.ADMIN_PASSWORD;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

const authMod = await mod("lib/auth.js");
const storeMod = await mod("lib/store.js");
const emailMod = await mod("lib/email.js");
const ordersMod = await mod("api/orders.js");
const adminOrdersMod = await mod("api/admin/orders.js");
const adminLoginMod = await mod("api/admin/login.js");
const productsMod = await mod("api/products.js");
const cfgMod = await mod("api/config.js");
const cronMod = await mod("api/cron/prune-events.js");

// 1. Admin session secret must never fall back to public SUPABASE_URL
assert.throws(() => authMod.createSessionToken("admin@zinabar.test"), /not configured/i);

// 2. Admin password login & access control
process.env.SESSION_SECRET = "test-only-session-secret-value";
process.env.ADMIN_PASSWORD = "test-admin-password-123";
process.env.ADMIN_EMAIL = "owner@zinabar.test";

const badLoginRes = await adminLoginMod.POST(new Request("https://zinabar-store.vercel.app/api/admin/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password: "wrong-password" })
}));
assert.equal(badLoginRes.status, 401);

const okLoginRes = await adminLoginMod.POST(new Request("https://zinabar-store.vercel.app/api/admin/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password: process.env.ADMIN_PASSWORD })
}));
assert.equal(okLoginRes.status, 200);
const cookieHdr = okLoginRes.headers.get("set-cookie") || "";
assert.ok(cookieHdr.includes("zinabar_admin="));
const adminCookie = cookieHdr.split(";")[0];

// Every admin route rejects unauthenticated access
for (const adminPath of ["api/admin/orders.js", "api/admin/products.js", "api/admin/subscribers.js", "api/analytics.js"]) {
  const adm = await mod(adminPath);
  const res = await adm.GET(new Request("https://zinabar-store.vercel.app/" + adminPath));
  assert.equal(res.status, 401, `${adminPath} must reject unauthenticated GET`);
}

// Authenticated admin can read orders
const admGetRes = await adminOrdersMod.GET(new Request("https://zinabar-store.vercel.app/api/admin/orders", {
  headers: { Cookie: adminCookie }
}));
assert.equal(admGetRes.status, 200);

// 3. Public catalog strips costPrice and hides draft products; sitemap includes real page URLs
await storeMod.upsertProductInDb({
  id: 101,
  name: "Test Oversized Tee",
  cat: "Oversized Tees",
  subcat: "Plain",
  price: 799,
  mrp: 1499,
  costPrice: 320,
  status: "published",
  sizes: { M: 5, L: 2 }
});
await storeMod.upsertProductInDb({
  id: 102,
  name: "Secret Draft Jacket",
  cat: "Jackets",
  subcat: "Bomber",
  price: 2499,
  mrp: 4999,
  costPrice: 900,
  status: "draft",
  sizes: { L: 3 }
});

const pRes = await productsMod.GET(new Request("https://zinabar-store.vercel.app/api/products"));
assert.equal(pRes.status, 200);
const pJson = await pRes.json();
assert.equal(pJson.items.length, 1);
assert.equal("costPrice" in pJson.items[0], false);

const smRes = await productsMod.GET(new Request("https://zinabar-store.vercel.app/api/products?sitemap=1"));
const smXml = await smRes.text();
for (const expectedUrl of ["/about", "/contact", "/faq", "/track-order", "/shipping", "/returns", "/privacy", "/terms", "/product/101"]) {
  assert.ok(smXml.includes(expectedUrl), `Sitemap missing ${expectedUrl}`);
}

// 4. Server-side pricing, coupon & stock calculation
await storeMod.createCouponInDb({ id: 1, code: "ZNB100", type: "flat", value: 100, minOrder: 500, active: true });
const qDraft = await storeMod.quoteOrderTotals({ reqLines: [{ id: 102, s: "L", n: 1 }], shipIdx: 0 });
assert.equal(qDraft.status, 400);

const qOk = await storeMod.quoteOrderTotals({ reqLines: [{ id: 101, s: "M", n: 2 }], shipIdx: 0, couponCode: "ZNB100" });
assert.equal(qOk.subtotal, 1598);
assert.equal(qOk.discountAmount, 100);
assert.equal(qOk.deliveryFee, 79);
assert.equal(qOk.total, 1577);

// 5. Customer auth enforcement + COD checkout + Admin status update + Cancellation & stock restoration
delete process.env.SUPABASE_ANON_KEY;
delete process.env.FIREBASE_PROJECT_ID;
delete process.env.FIREBASE_API_KEY;
const uncfgRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ lines: [{ id: 101, s: "M", n: 1 }] })
}));
assert.equal(uncfgRes.status, 503);

// Configure mock Firebase JWT verification for end-to-end order lifecycle test in memory mode
const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const certPem = publicKey.export({ type: "spki", format: "pem" });
process.env.FIREBASE_PROJECT_ID = "zinabar-test";
process.env.FIREBASE_API_KEY = "test-fb-key";
process.env.RAZORPAY_KEY_ID = "rzp_test_1234567890";
process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret_key";
delete process.env.RESEND_API_KEY;

function makeFbJwt({ sub = "cust_1", email = "buyer@zinabar.test", emailVerified = true, name = "Test Buyer" } = {}) {
  const hdr = Buffer.from(JSON.stringify({ alg: "RS256", kid: "test-kid" })).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const pay = Buffer.from(JSON.stringify({
    iss: "https://securetoken.google.com/zinabar-test",
    aud: "zinabar-test",
    sub,
    email,
    email_verified: emailVerified,
    name,
    exp: now + 3600
  })).toString("base64url");
  const sig = crypto.sign("RSA-SHA256", Buffer.from(`${hdr}.${pay}`), privateKey).toString("base64url");
  return `${hdr}.${pay}.${sig}`;
}

const origFetch = globalThis.fetch;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes("securetoken@system.gserviceaccount.com")) {
    return new Response(JSON.stringify({ "test-kid": certPem }), { status: 200, headers: { "cache-control": "max-age=300" } });
  }
  if (u === "https://api.razorpay.com/v1/orders" && opts.method === "POST") {
    const reqBody = JSON.parse(opts.body);
    return new Response(JSON.stringify({ id: "order_test_99", amount: reqBody.amount, currency: "INR" }), { status: 200 });
  }
  if (u === "https://api.razorpay.com/v1/orders/order_test_99") {
    return new Response(JSON.stringify({ id: "order_test_99", amount: 799 + 79 > 0 ? 87800 : 0, currency: "INR" }), { status: 200 });
  }
  if (u === "https://api.razorpay.com/v1/payments/pay_test_99") {
    return new Response(JSON.stringify({ id: "pay_test_99", order_id: "order_test_99", amount: 87800, currency: "INR", status: "captured" }), { status: 200 });
  }
  throw new Error("Unexpected external fetch in test: " + u);
};

try {
  const custJwt = makeFbJwt();

  // COD order placement
  const codRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${custJwt}` },
    body: JSON.stringify({
      name: "Test Buyer", phone: "9876543210", email: "buyer@zinabar.test",
      shipIndex: 0, address: "12 MG Road, Bengaluru 560001", pay: "cod",
      lines: [{ id: 101, s: "M", c: "Black", n: 1 }]
    })
  }));
  assert.equal(codRes.status, 201);
  const codData = await codRes.json();
  assert.equal(codData.order.total, 878);
  assert.equal(codData.order.status, "Placed");

  // Stock decremented from 5 -> 4
  let curItems = await storeMod.getItems();
  assert.equal(curItems.find(p => p.id === 101).sizes.M, 4);

  // Razorpay test-mode order creation ignores client amount & calculates server total
  const rzpOrdRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders?action=rzp-order", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${custJwt}` },
    body: JSON.stringify({ amountInr: 1, shipIndex: 0, lines: [{ id: 101, s: "M", n: 1 }] })
  }));
  assert.equal(rzpOrdRes.status, 200);
  const rzpOrdJson = await rzpOrdRes.json();
  assert.equal(rzpOrdJson.amount, 87800);

  // Missing signature must be rejected
  const rzpBypassRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${custJwt}` },
    body: JSON.stringify({
      name: "Test Buyer", phone: "9876543210", email: "buyer@zinabar.test",
      shipIndex: 0, address: "12 MG Road, Bengaluru 560001", pay: "Razorpay Online",
      lines: [{ id: 101, s: "M", c: "Black", n: 1 }]
    })
  }));
  assert.equal(rzpBypassRes.status, 400);

  // Valid Razorpay test-mode checkout succeeds
  const validSig = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update("order_test_99|pay_test_99").digest("hex");
  const rzpOkRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${custJwt}` },
    body: JSON.stringify({
      name: "Test Buyer", phone: "9876543210", email: "buyer@zinabar.test",
      shipIndex: 0, address: "12 MG Road, Bengaluru 560001", pay: "online",
      razorpayOrderId: "order_test_99", razorpayPaymentId: "pay_test_99", razorpaySignature: validSig,
      lines: [{ id: 101, s: "M", c: "Black", n: 1 }]
    })
  }));
  assert.equal(rzpOkRes.status, 201);
  const rzpOkData = await rzpOkRes.json();
  assert.equal(rzpOkData.order.pay, "Razorpay (Test)");

  // Customer cancels prepaid order -> sets Pending refund
  const cancelRes = await ordersMod.PATCH(new Request("https://zinabar-store.vercel.app/api/orders", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${custJwt}` },
    body: JSON.stringify({ no: rzpOkData.order.no, action: "cancel", reason: "Ordered wrong size" })
  }));
  assert.equal(cancelRes.status, 200);
  const cancelJson = await cancelRes.json();
  assert.equal(cancelJson.order.status, "Cancelled");
  assert.equal(cancelJson.order.refund.status, "Pending");
  assert.equal(cancelJson.order.refund.amount, 878);

  // Admin updates COD order status to Shipped + processes refund on cancelled prepaid order
  const shipRes = await adminOrdersMod.PATCH(new Request("https://zinabar-store.vercel.app/api/admin/orders", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({ no: codData.order.no, status: "Shipped", carrier: "Delhivery", trackingNumber: "DLV123" })
  }));
  assert.equal(shipRes.status, 200);

  const refRes = await adminOrdersMod.PATCH(new Request("https://zinabar-store.vercel.app/api/admin/orders", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({ no: rzpOkData.order.no, refund: { status: "Processed", amount: 878 } })
  }));
  assert.equal(refRes.status, 200);
  const refJson = await refRes.json();
  assert.equal(refJson.order.refund.status, "Processed");

  // Email helper reports missing RESEND_API_KEY cleanly without throwing
  const emCheck = await emailMod.sendOrderLifecycleEmail({ kind: "shipped", order: codData.order, settings: { storeName: "ZINABAR" } });
  assert.equal(emCheck.sent, false);
} finally {
  globalThis.fetch = origFetch;
}

// 6. Contact form honeypot & Cron auth
const hpRes = await cfgMod.POST(new Request("https://zinabar-store.vercel.app/api/config?action=contact", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ website: "http://spam.example", name: "Bot", email: "bot@example.com", message: "Buy now" })
}));
assert.equal(hpRes.status, 200);

process.env.CRON_SECRET = "cron-test-secret";
const cronUnauth = await cronMod.GET(new Request("https://zinabar-store.vercel.app/api/cron/prune-events"));
assert.equal(cronUnauth.status, 401);
const cronAuth = await cronMod.GET(new Request("https://zinabar-store.vercel.app/api/cron/prune-events", {
  headers: { Authorization: "Bearer cron-test-secret" }
}));
assert.equal(cronAuth.status, 200);

process.stdout.write("All end-to-end production-pass tests passed.\n");
