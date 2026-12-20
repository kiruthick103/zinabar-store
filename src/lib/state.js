/**
 * Shared client-side reactive store, persistence, routing helpers, and analytics tracker.
 */
import { CATS as DEF_CATS, SUBCATS as DEF_SUBCATS, DEFAULT_SETTINGS } from "/shared/catalog-meta.js";

export const $ = id => document.getElementById(id);

export function load(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
}

export function store(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

export const state = {
  CATS: [...DEF_CATS],
  SUBCATS: structuredClone(DEF_SUBCATS),
  HIDDEN_CATS: [],
  SETTINGS: structuredClone(DEFAULT_SETTINGS),
  BANNERS: [],
  SHIP: [
    ["Standard delivery, 4 to 6 days", 79],
    ["Express delivery, 1 to 2 days", 149],
    ["Same-day local, selected PIN codes", 199],
    ["Store pickup", 0]
  ],
  RAZORPAY_KEY_ID: "",
  PAYMENT_MODE: "test",
  ONLINE_PAY_ENABLED: false,

  items: [],
  catalogLoaded: false,
  bag: load("bag", {}),
  wish: load("wish", []),
  orders: load("orders", []),

  wishOnly: false,
  dropOnly: false,
  activeQuick: "",

  pCurId: null,
  pImgIdx: 0,
  pSize: "",
  pColor: "",
  revRating: 5,
  productReviewsCache: {},

  profileData: null,
  accTab: "details",
  editAddrId: "",
  appliedCoupon: null,
  bagDraft: { ship: "0", nm: "", ph: "", em: "", ad: "", pay: "cod" },

  sbClient: null,
  fbUser: null,
  isAdminUser: false,
  ordRtChannel: null,
  fbAuthMod: null,
  fbAuthObj: null,
  fbNativeUser: null,
  sbSessionUser: null,
  useSupabaseGoogle: false,

  sid: (() => {
    let s = "";
    try { s = localStorage.getItem("zinabar_sid") || ""; } catch {}
    if (!s) {
      s = "s_" + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
      try { localStorage.setItem("zinabar_sid", s); } catch {}
    }
    return s;
  })()
};

try { localStorage.removeItem("items_v2"); } catch {}

export const productHref = id => (location.protocol === "file:" ? `#p-${id}` : `/product/${id}`);
export const totalStock = p => Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);
export const offPct = p => Math.max(0, Math.round((1 - p.price / p.mrp) * 100));
export const findProduct = id => state.items.find(p => p.id == id);
export const firstSize = p => Object.keys(p.sizes || {}).find(s => p.sizes[s] > 0) || "";
export const firstColor = p => (p.colors && p.colors[0]?.name) || "";

export function migrateLegacyBagKeys() {
  let changed = false;
  for (const k of Object.keys(state.bag)) {
    const parts = k.split("|");
    if (parts.length === 1) {
      const p = findProduct(parts[0]);
      if (p && firstSize(p)) {
        state.bag[`${p.id}|${firstSize(p)}|${firstColor(p)}`] = state.bag[k];
        delete state.bag[k];
        changed = true;
      }
    } else if (parts.length === 2) {
      const p = findProduct(parts[0]);
      if (p) {
        state.bag[`${parts[0]}|${parts[1]}|${firstColor(p)}`] = state.bag[k];
        delete state.bag[k];
        changed = true;
      }
    }
  }
  if (changed) saveState();
}

export function bagLines() {
  return Object.entries(state.bag).map(([k, n]) => {
    const [id, s, c = ""] = k.split("|");
    const p = findProduct(id);
    return p && p.sizes?.[s] > 0 ? { k, p, s, c, n: Math.min(n, p.sizes[s]) } : null;
  }).filter(Boolean);
}

export function bagSubtotal() {
  return bagLines().reduce((a, l) => a + l.p.price * l.n, 0);
}

export function saveState() {
  return [store("bag", state.bag), store("wish", state.wish), store("orders", state.orders)].every(Boolean);
}

export function getConsent() {
  try { return localStorage.getItem("zinabar_consent") || ""; } catch { return ""; }
}

export function showConsentBanner() {
  const el = $("consentBar");
  if (el) el.hidden = false;
}

export function setConsent(val) {
  try { localStorage.setItem("zinabar_consent", val); } catch {}
  const el = $("consentBar");
  if (el) el.hidden = true;
  if (val === "accepted") trackEvent("page_view", { page: location.pathname + location.hash });
}

export async function trackEvent(type, extra = {}) {
  if (getConsent() !== "accepted" || location.protocol === "file:") return;
  try {
    const headers = { "Content-Type": "application/json" };
    if (state.fbUser) {
      try { headers.Authorization = `Bearer ${await state.fbUser.getIdToken()}`; } catch {}
    }
    const cart = bagLines().map(x => ({ id: x.p.id, name: x.p.name, s: x.s, n: x.n, price: x.p.price }));
    const sp = new URLSearchParams(location.search);
    await fetch("/api/track", {
      method: "POST",
      keepalive: true,
      headers,
      body: JSON.stringify({
        consent: true,
        sid: state.sid,
        type,
        page: extra.page || (location.pathname + location.hash),
        referrer: document.referrer || "",
        utmSource: sp.get("utm_source") || "",
        cart,
        ...extra
      })
    });
  } catch {}
}

let syncTimer = null;
export function scheduleProfileSync() {
  if (!state.fbUser) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const idToken = await state.fbUser.getIdToken();
      const savedBag = Object.entries(state.bag).map(([k, n]) => {
        const [id, s, c = ""] = k.split("|");
        return { id: Number(id), s, c, n };
      });
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ wishlist: state.wish, savedBag })
      });
    } catch {}
  }, 600);
}
