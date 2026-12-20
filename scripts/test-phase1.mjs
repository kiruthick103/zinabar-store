import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const mod = rel => import(pathToFileURL(path.resolve(rel)).href);

// 1. Admin session secret must never fall back to public SUPABASE_URL
process.env.SUPABASE_URL = "https://example.supabase.co";
delete process.env.SESSION_SECRET;
delete process.env.ADMIN_PASSWORD;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
const authMod = await mod("lib/auth.js");
assert.throws(() => authMod.createSessionToken("admin@zinabar.test"), /not configured/i);

// 2. Public catalog strips costPrice and hides draft products
const storeMod = await mod("lib/store.js");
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

const pubItems = await storeMod.getItems({ publishedOnly: true, publicView: true });
assert.equal(pubItems.length, 1);
assert.equal(pubItems[0].id, 101);
assert.equal("costPrice" in pubItems[0], false);

const productsMod = await mod("api/products.js");
const pRes = await productsMod.GET(new Request("https://zinabar-store.vercel.app/api/products"));
assert.equal(pRes.status, 200);
const pJson = await pRes.json();
assert.equal(pJson.items.length, 1);
assert.equal("costPrice" in pJson.items[0], false);

// 3. Sitemap generation
const smRes = await productsMod.GET(new Request("https://zinabar-store.vercel.app/api/products?sitemap=1"));
assert.equal(smRes.status, 200);
const smXml = await smRes.text();
assert.ok(smXml.includes("<urlset") && smXml.includes("/product/101"));

// 4. Server-side pricing, shipping & coupon calculation rejects drafts
const qDraft = await storeMod.quoteOrderTotals({ reqLines: [{ id: 102, s: "L", n: 1 }], shipIdx: 0 });
assert.equal(qDraft.status, 400);

const qOk = await storeMod.quoteOrderTotals({ reqLines: [{ id: 101, s: "M", n: 2 }], shipIdx: 0 });
assert.equal(qOk.subtotal, 1598);
assert.equal(qOk.deliveryFee, 79);
assert.equal(qOk.total, 1677);

const qFree = await storeMod.quoteOrderTotals({ reqLines: [{ id: 101, s: "M", n: 3 }], shipIdx: 0 });
assert.equal(qFree.subtotal, 2397);
assert.equal(qFree.deliveryFee, 0);
assert.equal(qFree.total, 2397);

// 5. Auth & admin route enforcement
const ordersMod = await mod("api/orders.js");
delete process.env.SUPABASE_ANON_KEY;
delete process.env.FIREBASE_PROJECT_ID;
delete process.env.FIREBASE_API_KEY;
const uncfgRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ lines: [{ id: 101, s: "M", n: 1 }] })
}));
assert.equal(uncfgRes.status, 503);

process.env.SUPABASE_ANON_KEY = "test-anon-key";
const unauthRes = await ordersMod.POST(new Request("https://zinabar-store.vercel.app/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ lines: [{ id: 101, s: "M", n: 1 }] })
}));
assert.equal(unauthRes.status, 401);

for (const adminPath of ["api/admin/orders.js", "api/admin/products.js", "api/admin/subscribers.js"]) {
  const adm = await mod(adminPath);
  const res = await adm.GET(new Request("https://zinabar-store.vercel.app/" + adminPath));
  assert.ok([401, 503].includes(res.status), `${adminPath} must reject unauthenticated GET`);
}

// 6. Contact form honeypot & validation
const cfgMod = await mod("api/config.js");
const hpRes = await cfgMod.POST(new Request("https://zinabar-store.vercel.app/api/config?action=contact", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ website: "http://spam.example", name: "Bot", email: "bot@example.com", message: "Buy now" })
}));
assert.equal(hpRes.status, 200);

// 7. Cron endpoint requires secret or admin auth
const cronMod = await mod("api/cron/prune-events.js");
process.env.CRON_SECRET = "cron-test-secret";
const cronUnauth = await cronMod.GET(new Request("https://zinabar-store.vercel.app/api/cron/prune-events"));
assert.equal(cronUnauth.status, 401);
const cronAuth = await cronMod.GET(new Request("https://zinabar-store.vercel.app/api/cron/prune-events", {
  headers: { Authorization: "Bearer cron-test-secret" }
}));
assert.equal(cronAuth.status, 200);

process.stdout.write("Phase 1 functional tests passed.\n");
