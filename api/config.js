import { enforceRateLimit, isAdminEmailConfigured, isFirebaseConfigured, isPasswordConfigured } from "../lib/auth.js";
import { sendContactInquiryEmail } from "../lib/email.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../lib/http.js";
import { addSubscriber, createContactMessage, getBanners, getCategories, getCoupons, getItems, getSettings, shipOptionsFromSettings } from "../lib/store.js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "../lib/supabase.js";
import { computeCouponDiscount, isValidEmail } from "../shared/validation.js";

export { computeCouponDiscount };

let sbGoogleCache = { val: false, ts: 0 };
async function checkSupabaseGoogleEnabled() {
  if (!isSupabaseConfigured()) return false;
  if (Date.now() - sbGoogleCache.ts < 30000) return sbGoogleCache.val;
  try {
    const r = await fetch(`${supabaseUrl()}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey() } });
    if (r.ok) {
      const d = await r.json();
      sbGoogleCache = { val: Boolean(d?.external?.google), ts: Date.now() };
      return sbGoogleCache.val;
    }
  } catch {}
  return sbGoogleCache.val;
}

export const GET = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "config-read", 120, 60);
  if (rl) return rl;

  const supabase = isSupabaseConfigured()
    ? { url: supabaseUrl(), anonKey: supabaseAnonKey() }
    : null;
  const firebase = isFirebaseConfigured()
    ? {
        apiKey: (process.env.FIREBASE_API_KEY || "").trim(),
        authDomain: (process.env.FIREBASE_AUTH_DOMAIN || `${process.env.FIREBASE_PROJECT_ID}.firebaseapp.com`).trim(),
        projectId: (process.env.FIREBASE_PROJECT_ID || "").trim(),
        appId: (process.env.FIREBASE_APP_ID || "").trim()
      }
    : null;
  const [settings, banners, categories, supabaseGoogleEnabled] = await Promise.all([
    getSettings(),
    getBanners(),
    getCategories(),
    checkSupabaseGoogleEnabled()
  ]);
  return jsonOk({
    supabase,
    firebase,
    supabaseGoogleEnabled,
    razorpayKeyId: (process.env.RAZORPAY_KEY_ID || "").trim(),
    paymentMode: ((process.env.RAZORPAY_KEY_ID || "").trim().startsWith("rzp_live_") && Boolean((process.env.RAZORPAY_KEY_SECRET || "").trim())) ? "live" : "test",
    onlinePaymentConfigured: Boolean((process.env.RAZORPAY_KEY_ID || "").trim() && !(process.env.RAZORPAY_KEY_ID || "").includes("XXXX")),
    shipRates: shipOptionsFromSettings(settings),
    adminGoogleEnabled: Boolean((supabaseGoogleEnabled || firebase) && isAdminEmailConfigured()),
    adminPasswordEnabled: isPasswordConfigured(),
    settings,
    banners: banners.filter(b => b.active !== false),
    cats: categories.cats,
    subcats: categories.subcats
  });
});

export const POST = withApiHandler(async request => {
  const sp = new URL(request.url).searchParams;
  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  if (sp.get("action") === "contact") {
    const crl = await enforceRateLimit(request, "contact-post", 6, 300);
    if (crl) return crl;
    // Honeypot spam trap: bots filling hidden "website" / "company" get silent success without saving/emailing
    if (String(body.website || body.company || "").trim()) {
      return jsonOk({ ok: true, message: "Thank you. Your message has been received." });
    }
    const name = String(body.name || "").trim().slice(0, 80);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 120);
    const phone = String(body.phone || "").replace(/[^0-9+\-\s]/g, "").trim().slice(0, 20);
    const message = String(body.message || "").trim().slice(0, 2000);
    if (name.length < 2) return jsonError("Enter your full name.", 400);
    if (!isValidEmail(email)) return jsonError("Enter a valid email address.", 400);
    if (message.length < 5) return jsonError("Write a short message (at least 5 characters).", 400);

    const [inquiry, settings] = await Promise.all([
      createContactMessage({ name, email, phone, message }),
      getSettings()
    ]);
    await sendContactInquiryEmail({ inquiry, settings }).catch(() => {});
    return jsonOk({ ok: true, message: "Inquiry sent! We saved your message and notified our support team." }, 201);
  }

  const rl = await enforceRateLimit(request, "public-post", 30, 60);
  if (rl) return rl;

  if (sp.get("action") === "coupon" || body.couponCode !== undefined) {
    const code = String(body.couponCode || "").trim().toUpperCase();
    if (!code) return jsonOk({ valid: false, discount: 0, message: "Enter a coupon code." }, 400);

    // Prefer computing subtotal from server product prices when lines are provided
    let subtotal = Math.max(0, Number(body.subtotal || 0));
    if (Array.isArray(body.lines) && body.lines.length) {
      const items = await getItems({ publishedOnly: true, publicView: true });
      subtotal = 0;
      for (const l of body.lines) {
        const p = items.find(x => x.id == l.id);
        const qty = Math.max(0, Number(l.n) || 0);
        if (p && Number.isInteger(qty) && qty > 0) subtotal += Number(p.price) * qty;
      }
    }

    const coupons = await getCoupons();
    const coupon = coupons.find(c => String(c.code || "").toUpperCase() === code);
    const result = computeCouponDiscount(coupon, subtotal);
    return jsonOk(result, result.valid ? 200 : 400);
  }

  const email = String(body.email || "").trim().toLowerCase();
  if (!isValidEmail(email)) return jsonError("Enter a valid email address.", 400);
  await addSubscriber(email);
  return jsonOk({ ok: true, message: "Subscribed for upcoming ZINABAR surplus drops." });
});
