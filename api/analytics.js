import { enforceRateLimit, isFirebaseConfigured, requireAdmin, verifyFirebaseToken } from "../lib/auth.js";
import {
  appendAnalyticsEvent,
  getAnalyticsEvents,
  getItems,
  getLiveVisitors,
  getOrders,
  upsertLiveVisitor
} from "../lib/store.js";

const CITY_COORDS = {
  chennai: [13.0827, 80.2707, "Tamil Nadu"],
  bengaluru: [12.9716, 77.5946, "Karnataka"],
  bangalore: [12.9716, 77.5946, "Karnataka"],
  mumbai: [19.076, 72.8777, "Maharashtra"],
  delhi: [28.6139, 77.209, "Delhi"],
  "new delhi": [28.6139, 77.209, "Delhi"],
  hyderabad: [17.385, 78.4867, "Telangana"],
  pune: [18.5204, 73.8567, "Maharashtra"],
  kolkata: [22.5726, 88.3639, "West Bengal"],
  ahmedabad: [23.0225, 72.5714, "Gujarat"],
  jaipur: [26.9124, 75.7873, "Rajasthan"],
  kochi: [9.9312, 76.2673, "Kerala"],
  coimbatore: [11.0168, 76.9558, "Tamil Nadu"],
  madurai: [9.9252, 78.1198, "Tamil Nadu"],
  surat: [21.1702, 72.8311, "Gujarat"],
  lucknow: [26.8467, 80.9462, "Uttar Pradesh"],
  chandigarh: [30.7333, 76.7794, "Chandigarh"],
  indore: [22.7196, 75.8577, "Madhya Pradesh"],
  india: [20.5937, 78.9629, "India"]
};

function parseUA(ua = "") {
  const s = ua.toLowerCase();
  const device = /ipad|tablet/.test(s) ? "Tablet" : /mobi|android|iphone/.test(s) ? "Mobile" : "Desktop";
  const browser = /edg\//.test(s) ? "Edge" : /chrome|crios/.test(s) ? "Chrome" : /safari/.test(s) && !/chrome/.test(s) ? "Safari" : /firefox|fxios/.test(s) ? "Firefox" : "Other";
  return { device, browser };
}

function geoFromHeaders(request) {
  const rawCity = request.headers.get("x-vercel-ip-city") || "";
  const city = rawCity ? decodeURIComponent(rawCity) : "Chennai";
  const region = request.headers.get("x-vercel-ip-country-region") || CITY_COORDS[city.toLowerCase()]?.[2] || "IN";
  const country = request.headers.get("x-vercel-ip-country") || "IN";
  const lat = Number(request.headers.get("x-vercel-ip-latitude")) || CITY_COORDS[city.toLowerCase()]?.[0] || 20.5937;
  const lon = Number(request.headers.get("x-vercel-ip-longitude")) || CITY_COORDS[city.toLowerCase()]?.[1] || 78.9629;
  return { city, region, country, lat, lon };
}

function sourceLabel(ref = "", utm = "") {
  if (utm) return String(utm).slice(0, 40);
  if (!ref) return "Direct";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (!host || host.includes("zinabar-store")) return "Direct";
    if (host.includes("google.")) return "Google Search";
    if (host.includes("instagram.")) return "Instagram";
    if (host.includes("facebook.")) return "Facebook";
    if (host.includes("youtube.")) return "YouTube";
    return host.slice(0, 40);
  } catch { return "Direct"; }
}

const VALID_TYPES = new Set([
  "heartbeat", "page_view", "product_view", "add_to_cart", "remove_from_cart", "wishlist", "begin_checkout", "purchase"
]);

export async function POST(request) {
  const rl = enforceRateLimit(request, "track", 120, 60);
  if (rl) return rl;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (body?.consent !== true) {
    return Response.json({ tracked: false, reason: "consent_required" }, { status: 202, headers: { "Cache-Control": "no-store" } });
  }

  const sid = String(body.sid || "").trim().slice(0, 48);
  const type = VALID_TYPES.has(body.type) ? body.type : "heartbeat";
  if (sid.length < 6) return Response.json({ error: "Invalid session" }, { status: 400 });

  let actorType = "Guest";
  let actorName = "Guest";
  const authHdr = request.headers.get("authorization") || "";
  const token = authHdr.startsWith("Bearer ") ? authHdr.slice(7).trim() : "";
  if (token && isFirebaseConfigured()) {
    try {
      const u = await verifyFirebaseToken(token);
      actorType = "Customer";
      actorName = u.name || "Customer";
    } catch {}
  }

  const { device, browser } = parseUA(request.headers.get("user-agent") || "");
  const geo = geoFromHeaders(request);
  const source = sourceLabel(body.referrer, body.utmSource);
  const page = String(body.page || "/").slice(0, 120);
  const cart = Array.isArray(body.cart)
    ? body.cart.slice(0, 25).map(c => ({
        id: Number(c.id),
        name: String(c.name || "").slice(0, 80),
        s: String(c.s || "").slice(0, 20),
        n: Math.max(1, Number(c.n) || 1),
        price: Math.max(0, Number(c.price) || 0)
      }))
    : undefined;
  const cartValue = cart ? cart.reduce((a, c) => a + c.price * c.n, 0) : undefined;

  const visitorUpdate = {
    page,
    productId: body.productId ? Number(body.productId) : undefined,
    productName: body.productName ? String(body.productName).slice(0, 80) : undefined,
    device,
    browser,
    city: geo.city,
    region: geo.region,
    country: geo.country,
    lat: geo.lat,
    lon: geo.lon,
    actorType,
    actorName,
    source
  };
  if (cart !== undefined) {
    visitorUpdate.cart = cart;
    visitorUpdate.cartValue = cartValue;
  }
  await upsertLiveVisitor(sid, visitorUpdate);

  if (type !== "heartbeat") {
    await appendAnalyticsEvent({
      id: Date.now() + Math.floor(Math.random() * 1000),
      ts: Date.now(),
      sid,
      type,
      page,
      productId: body.productId ? Number(body.productId) : undefined,
      productName: body.productName ? String(body.productName).slice(0, 80) : undefined,
      cat: body.cat ? String(body.cat).slice(0, 40) : undefined,
      subcat: body.subcat ? String(body.subcat).slice(0, 40) : undefined,
      qty: body.qty ? Number(body.qty) : undefined,
      value: body.value ? Number(body.value) : undefined,
      source,
      device,
      browser,
      city: geo.city,
      region: geo.region,
      country: geo.country,
      lat: geo.lat,
      lon: geo.lon,
      actorType,
      actorName
    });
  }

  return Response.json({ tracked: true }, { headers: { "Cache-Control": "no-store" } });
}

function resolveRange(sp) {
  const range = sp.get("range") || "7d";
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  let start = now - 7 * dayMs;
  let end = now;
  if (range === "today") {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    start = d.getTime();
  } else if (range === "30d") {
    start = now - 30 * dayMs;
  } else if (range === "custom") {
    const f = Date.parse(sp.get("from") || "");
    const t = Date.parse(sp.get("to") || "");
    if (Number.isFinite(f)) start = f;
    if (Number.isFinite(t)) end = t + dayMs - 1;
  }
  return { range, start, end };
}

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  const sp = new URL(request.url).searchParams;
  const { range, start, end } = resolveRange(sp);
  const [visitorsMap, allEvents, allOrders, items] = await Promise.all([
    getLiveVisitors(),
    getAnalyticsEvents(),
    getOrders(),
    getItems()
  ]);

  const now = Date.now();
  const allVisitors = Object.values(visitorsMap);
  const liveNow = allVisitors.filter(v => now - Number(v.lastSeen || 0) <= 60 * 1000)
    .sort((a, b) => b.lastSeen - a.lastSeen);
  const activeCarts = allVisitors.filter(v => Array.isArray(v.cart) && v.cart.length > 0)
    .sort((a, b) => (b.cartValue || 0) - (a.cartValue || 0));
  const abandonedCarts = activeCarts.filter(v => now - Number(v.lastSeen || 0) > 5 * 60 * 1000);

  const events = allEvents.filter(e => {
    const ts = Number(e.ts || 0);
    return ts >= start && ts <= end;
  });

  const orders = allOrders.filter(o => {
    const ts = Number(o.no || (o.createdAt ? Date.parse(o.createdAt) : 0));
    return o.status !== "Cancelled" && ts >= start && ts <= end;
  });

  const revenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const ordersCount = orders.length;
  const aov = ordersCount ? Math.round(revenue / ordersCount) : 0;

  const visitSessions = new Set(events.filter(e => e.type === "page_view").map(e => e.sid));
  const prodSessions = new Set(events.filter(e => e.type === "product_view").map(e => e.sid));
  const cartSessions = new Set(events.filter(e => e.type === "add_to_cart").map(e => e.sid));
  const chkSessions = new Set(events.filter(e => e.type === "begin_checkout").map(e => e.sid));
  const purchSessions = new Set([...events.filter(e => e.type === "purchase").map(e => e.sid), ...orders.map(o => String(o.no))]);
  const baseVisits = Math.max(visitSessions.size, liveNow.length);
  const conversionRate = baseVisits ? Math.round((ordersCount / baseVisits) * 1000) / 10 : 0;

  const dayBuckets = {};
  for (const o of orders) {
    const d = new Date(Number(o.no || Date.parse(o.createdAt))).toISOString().slice(0, 10);
    dayBuckets[d] ||= { date: d, revenue: 0, orders: 0 };
    dayBuckets[d].revenue += Number(o.total || 0);
    dayBuckets[d].orders += 1;
  }
  const salesOverTime = Object.values(dayBuckets).sort((a, b) => a.date.localeCompare(b.date));

  const prodAgg = {};
  const catAgg = {};
  const subAgg = {};
  for (const o of orders) {
    for (const l of o.lines || []) {
      const k = l.name || `#${l.id}`;
      prodAgg[k] = (prodAgg[k] || 0) + (Number(l.price || 0) * Number(l.n || 1));
      if (l.cat) catAgg[l.cat] = (catAgg[l.cat] || 0) + (Number(l.price || 0) * Number(l.n || 1));
      if (l.subcat) subAgg[`${l.cat} / ${l.subcat}`] = (subAgg[`${l.cat} / ${l.subcat}`] || 0) + (Number(l.price || 0) * Number(l.n || 1));
    }
  }
  if (!orders.length) {
    for (const e of events) {
      if (e.type === "product_view" && e.productName) prodAgg[e.productName] = (prodAgg[e.productName] || 0) + 1;
      if (e.cat) catAgg[e.cat] = (catAgg[e.cat] || 0) + 1;
      if (e.subcat) subAgg[`${e.cat || ""} / ${e.subcat}`] = (subAgg[`${e.cat || ""} / ${e.subcat}`] || 0) + 1;
    }
  }
  const topN = obj => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }));

  const srcAgg = {};
  for (const e of events.filter(x => x.type === "page_view")) {
    const s = e.source || "Direct";
    srcAgg[s] = (srcAgg[s] || 0) + 1;
  }

  const lowStock = [];
  for (const p of items) {
    const total = Object.values(p.sizes || {}).reduce((a, b) => a + Number(b || 0), 0);
    if (total <= 5) lowStock.push({ id: p.id, name: p.name, cat: p.cat, subcat: p.subcat || "", stock: total, demo: Boolean(p.demo) });
  }
  lowStock.sort((a, b) => a.stock - b.stock);

  const geoAgg = {};
  const addGeo = (city, region, lat, lon, kind) => {
    const c = city || "Unknown";
    const key = `${c}|${region || ""}`.toLowerCase();
    const fallback = CITY_COORDS[c.toLowerCase()] || CITY_COORDS.india;
    geoAgg[key] ||= {
      city: c,
      region: region || fallback[2] || "",
      lat: Number(lat) || fallback[0],
      lon: Number(lon) || fallback[1],
      visitors: 0,
      orders: 0
    };
    geoAgg[key][kind] += 1;
  };
  for (const v of allVisitors) addGeo(v.city, v.region, v.lat, v.lon, "visitors");
  for (const o of orders) addGeo(o.city, o.state, null, null, "orders");

  if (sp.get("format") === "csv") {
    const header = "timestamp,type,actor,page,product,category,subcategory,value,city,region,device,browser,source\n";
    const rows = events.slice(0, 1000).map(e => [
      new Date(e.ts).toISOString(),
      e.type,
      e.actorName || "Guest",
      e.page || "",
      e.productName || "",
      e.cat || "",
      e.subcat || "",
      e.value || 0,
      e.city || "",
      e.region || "",
      e.device || "",
      e.browser || "",
      e.source || "Direct"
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

  return Response.json(
    {
      range,
      kpis: {
        liveVisitorsCount: liveNow.length,
        revenue,
        ordersCount,
        conversionRate,
        aov,
        abandonedCarts: abandonedCarts.length
      },
      liveNow: liveNow.slice(0, 50),
      activeCarts: activeCarts.slice(0, 30),
      activityFeed: events.slice(0, 60),
      charts: {
        salesOverTime,
        topProducts: topN(prodAgg),
        topCategories: topN(catAgg),
        topSubcategories: topN(subAgg),
        trafficSources: topN(srcAgg),
        funnel: [
          { stage: "Visit", count: baseVisits },
          { stage: "Product", count: prodSessions.size },
          { stage: "Cart", count: cartSessions.size },
          { stage: "Checkout", count: chkSessions.size },
          { stage: "Purchase", count: Math.max(ordersCount, purchSessions.size) }
        ],
        lowStock: lowStock.slice(0, 20)
      },
      geoPoints: Object.values(geoAgg)
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
