import { CATS, SUBCATS, DEFAULT_ITEMS } from "../data/catalog.js";

export { CATS, SUBCATS, DEFAULT_ITEMS };

export const SHIP = [
  ["Standard delivery, 4 to 6 days", 79],
  ["Express delivery, 1 to 2 days", 149],
  ["Same-day local, selected PIN codes", 199],
  ["Store pickup", 0]
];

const DEFAULT_SETTINGS = {
  storeName: "ZINABAR",
  tagline: "Last season's best. At surplus prices.",
  freeShipMin: 1999,
  codEnabled: true,
  supportEmail: "hello@zinabar.in",
  supportPhone: "+91 80000 00000",
  announcements: [
    "FREE DELIVERY ABOVE Rs 1,999 ACROSS INDIA",
    "NEW EXPORT SURPLUS DROPS ADDED WEEKLY",
    "100% AUTHENTIC OVERRUNS — LIMITED SIZES PER DROP"
  ]
};

const DEFAULT_BANNERS = [
  { id: 1, slot: "promo", title: "Under Rs 999 Surplus Edit", subtitle: "Heavyweight tees, shirts & accessories", link: "#pmax-999", cta: "Shop Under 999", active: true },
  { id: 2, slot: "promo", title: "Limited Export Overruns", subtitle: "Small-batch drops — once sold out, never restocked", link: "#drops", cta: "Explore Drops", active: true }
];

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

export function storageKind() {
  return redisConfig() ? "upstash" : "memory";
}

function getMem() {
  if (!globalThis.__zinabarStore) {
    globalThis.__zinabarStore = {
      items: structuredClone(DEFAULT_ITEMS),
      categories: { cats: [...CATS], subcats: structuredClone(SUBCATS), hidden: [] },
      orders: [],
      subscribers: [],
      reviews: [],
      profiles: {},
      coupons: [],
      banners: structuredClone(DEFAULT_BANNERS),
      settings: structuredClone(DEFAULT_SETTINGS),
      audit: [],
      analyticsEvents: [],
      analyticsVisitors: {}
    };
  }
  return globalThis.__zinabarStore;
}

async function redisCmd(command) {
  const cfg = redisConfig();
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });
  if (!res.ok) throw new Error(`Storage error ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function readJsonKey(key, fallback) {
  if (!redisConfig()) return fallback();
  const raw = await redisCmd(["GET", key]);
  return raw ? JSON.parse(raw) : fallback();
}

async function writeJsonKey(key, val) {
  if (!redisConfig()) return;
  await redisCmd(["SET", key, JSON.stringify(val)]);
}

const DEFAULT_BY_ID = new Map(DEFAULT_ITEMS.map(d => [d.id, d]));

function normalizeItem(p) {
  if (!p) return p;
  if (!p.subcat) {
    const def = DEFAULT_BY_ID.get(Number(p.id));
    p.subcat = def?.subcat || (SUBCATS[p.cat] && SUBCATS[p.cat][0]) || "";
  }
  return p;
}

export async function getItems() {
  if (!redisConfig()) return getMem().items.map(normalizeItem);
  const raw = await redisCmd(["GET", "zinabar:items_v2"]);
  if (!raw) {
    const seed = structuredClone(DEFAULT_ITEMS);
    await redisCmd(["SET", "zinabar:items_v2", JSON.stringify(seed)]);
    return seed;
  }
  return JSON.parse(raw).map(normalizeItem);
}

export async function saveItems(items) {
  const clean = items.map(normalizeItem);
  if (!redisConfig()) { getMem().items = clean; return; }
  await writeJsonKey("zinabar:items_v2", clean);
}

export async function getCategories() {
  const base = { cats: [...CATS], subcats: structuredClone(SUBCATS), hidden: [] };
  if (!redisConfig()) return getMem().categories || base;
  return await readJsonKey("zinabar:categories", () => base);
}

export async function saveCategories(catData) {
  if (!redisConfig()) { getMem().categories = catData; return; }
  await writeJsonKey("zinabar:categories", catData);
}

export async function getOrders() {
  if (!redisConfig()) return getMem().orders;
  return await readJsonKey("zinabar:orders", () => []);
}

export async function saveOrders(orders) {
  if (!redisConfig()) { getMem().orders = orders; return; }
  await writeJsonKey("zinabar:orders", orders);
}

export async function getSubscribers() {
  if (!redisConfig()) return getMem().subscribers;
  return await readJsonKey("zinabar:subscribers", () => []);
}

export async function saveSubscribers(subs) {
  if (!redisConfig()) { getMem().subscribers = subs; return; }
  await writeJsonKey("zinabar:subscribers", subs);
}

export async function getReviews() {
  if (!redisConfig()) return getMem().reviews;
  return await readJsonKey("zinabar:reviews", () => []);
}

export async function saveReviews(reviews) {
  if (!redisConfig()) { getMem().reviews = reviews; return; }
  await writeJsonKey("zinabar:reviews", reviews);
}

export async function getProfiles() {
  if (!redisConfig()) return getMem().profiles;
  return await readJsonKey("zinabar:profiles", () => ({}));
}

export async function saveProfiles(profiles) {
  if (!redisConfig()) { getMem().profiles = profiles; return; }
  await writeJsonKey("zinabar:profiles", profiles);
}

export async function getProfile(uid) {
  const all = await getProfiles();
  return all[uid] || null;
}

export async function upsertProfile(uid, updater) {
  const all = await getProfiles();
  const prev = all[uid] || {
    uid,
    email: "",
    name: "",
    phone: "",
    photo: "",
    addresses: [],
    wishlist: [],
    savedBag: [],
    prefs: { dropAlerts: true, orderUpdates: true, promoEmails: false },
    createdAt: new Date().toISOString()
  };
  const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
  next.uid = uid;
  next.updatedAt = new Date().toISOString();
  all[uid] = next;
  await saveProfiles(all);
  return next;
}

export async function deleteCustomerData(uid, email) {
  const profiles = await getProfiles();
  delete profiles[uid];
  await saveProfiles(profiles);

  if (email) {
    const subs = (await getSubscribers()).filter(e => e.toLowerCase() !== email.toLowerCase());
    await saveSubscribers(subs);
  }

  const orders = await getOrders();
  let orderChanged = false;
  for (const o of orders) {
    if (o.uid === uid || (email && o.userEmail && o.userEmail.toLowerCase() === email.toLowerCase())) {
      o.uid = "deleted";
      o.userEmail = "";
      o.name = "Deleted Customer";
      o.phone = "";
      o.email = "";
      o.address = "Removed on user request";
      orderChanged = true;
    }
  }
  if (orderChanged) await saveOrders(orders);

  const reviews = await getReviews();
  let revChanged = false;
  for (const r of reviews) {
    if (r.uid === uid) {
      r.uid = undefined;
      r.authorName = "Former Customer";
      revChanged = true;
    }
  }
  if (revChanged) await saveReviews(reviews);
}

export async function getCoupons() {
  if (!redisConfig()) return getMem().coupons;
  return await readJsonKey("zinabar:coupons", () => []);
}

export async function saveCoupons(coupons) {
  if (!redisConfig()) { getMem().coupons = coupons; return; }
  await writeJsonKey("zinabar:coupons", coupons);
}

export async function getBanners() {
  if (!redisConfig()) return getMem().banners;
  return await readJsonKey("zinabar:banners", () => structuredClone(DEFAULT_BANNERS));
}

export async function saveBanners(banners) {
  if (!redisConfig()) { getMem().banners = banners; return; }
  await writeJsonKey("zinabar:banners", banners);
}

export async function getSettings() {
  if (!redisConfig()) return getMem().settings;
  const saved = await readJsonKey("zinabar:settings", () => ({}));
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  if (!redisConfig()) { getMem().settings = merged; return; }
  await writeJsonKey("zinabar:settings", merged);
}

export async function getAuditLogs() {
  if (!redisConfig()) return getMem().audit;
  return await readJsonKey("zinabar:audit", () => []);
}

export async function appendAudit(actor, action, target = "", summary = "") {
  const entry = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    ts: new Date().toISOString(),
    actor: String(actor || "admin"),
    action: String(action || ""),
    target: String(target || ""),
    summary: String(summary || "").slice(0, 240)
  };
  const list = await getAuditLogs();
  list.unshift(entry);
  if (list.length > 500) list.length = 500;
  if (!redisConfig()) { getMem().audit = list; return entry; }
  await writeJsonKey("zinabar:audit", list);
  return entry;
}

export async function getAnalyticsEvents() {
  if (!redisConfig()) return getMem().analyticsEvents;
  return await readJsonKey("zinabar:analytics_events", () => []);
}

export async function appendAnalyticsEvent(ev) {
  const list = await getAnalyticsEvents();
  list.unshift(ev);
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const trimmed = list.filter(e => e && Number(e.ts) >= cutoff).slice(0, 5000);
  if (!redisConfig()) { getMem().analyticsEvents = trimmed; return; }
  await writeJsonKey("zinabar:analytics_events", trimmed);
}

export async function getLiveVisitors() {
  const raw = redisConfig()
    ? await readJsonKey("zinabar:analytics_visitors", () => ({}))
    : getMem().analyticsVisitors;
  const now = Date.now();
  const cutoff = now - 30 * 60 * 1000;
  const active = {};
  for (const [sid, v] of Object.entries(raw || {})) {
    if (v && Number(v.lastSeen) >= cutoff) active[sid] = v;
  }
  return active;
}

export async function upsertLiveVisitor(sid, data) {
  const all = await getLiveVisitors();
  all[sid] = { ...(all[sid] || {}), ...data, sid, lastSeen: Date.now() };
  if (!redisConfig()) { getMem().analyticsVisitors = all; return all[sid]; }
  await writeJsonKey("zinabar:analytics_visitors", all);
  return all[sid];
}