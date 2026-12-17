import { enforceRateLimit, isAdminEmailConfigured, isFirebaseConfigured, isPasswordConfigured } from "../lib/auth.js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "../lib/supabase.js";
import { sendContactInquiryEmail } from "../lib/email.js";
import { addSubscriber, createContactMessage, getBanners, getCategories, getCoupons, getSettings, shipOptionsFromSettings } from "../lib/store.js";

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

export function computeCouponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.active) return { valid: false, discount: 0, message: "Invalid or inactive coupon code." };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discount: 0, message: "This coupon code has expired." };
  }
  const minOrder = Number(coupon.minOrder || 0);
  if (subtotal < minOrder) {
    return { valid: false, discount: 0, message: `Minimum order of Rs ${minOrder} required for ${coupon.code}.` };
  }
  let discount = coupon.type === "percent"
    ? Math.round((subtotal * Number(coupon.value || 0)) / 100)
    : Math.round(Number(coupon.value || 0));
  const maxD = Number(coupon.maxDiscount || 0);
  if (coupon.type === "percent" && maxD > 0) discount = Math.min(discount, maxD);
  discount = Math.max(0, Math.min(discount, subtotal));
  return { valid: true, discount, coupon, message: `Applied ${coupon.code}: -Rs ${discount}` };
}

export async function GET() {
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
  return Response.json(
    {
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
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request) {
  const sp = new URL(request.url).searchParams;
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }

  if (sp.get("action") === "contact") {
    const crl = await enforceRateLimit(request, "contact-post", 6, 300);
    if (crl) return crl;
    // Honeypot spam trap: bots filling hidden "website" / "company" get silent success without saving/emailing
    if (String(body?.website || body?.company || "").trim()) {
      return Response.json({ ok: true, message: "Thank you. Your message has been received." }, { headers: { "Cache-Control": "no-store" } });
    }
    const name = String(body?.name || "").trim().slice(0, 80);
    const email = String(body?.email || "").trim().toLowerCase().slice(0, 120);
    const phone = String(body?.phone || "").replace(/[^0-9+\-\s]/g, "").trim().slice(0, 20);
    const message = String(body?.message || "").trim().slice(0, 2000);
    if (name.length < 2) return Response.json({ error: "Enter your full name." }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    if (message.length < 5) return Response.json({ error: "Write a short message (at least 5 characters)." }, { status: 400 });

    const [inquiry, settings] = await Promise.all([
      createContactMessage({ name, email, phone, message }),
      getSettings()
    ]);
    await sendContactInquiryEmail({ inquiry, settings }).catch(() => {});
    return Response.json({ ok: true, message: "Inquiry sent! We saved your message and notified our support team." }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }

  const rl = await enforceRateLimit(request, "public-post", 30, 60);
  if (rl) return rl;

  if (sp.get("action") === "coupon" || body?.couponCode !== undefined) {
    const code = String(body.couponCode || "").trim().toUpperCase();
    const subtotal = Math.max(0, Number(body.subtotal || 0));
    if (!code) return Response.json({ valid: false, discount: 0, message: "Enter a coupon code." }, { status: 400 });
    const coupons = await getCoupons();
    const coupon = coupons.find(c => String(c.code || "").toUpperCase() === code);
    const result = computeCouponDiscount(coupon, subtotal);
    return Response.json(result, { status: result.valid ? 200 : 400, headers: { "Cache-Control": "no-store" } });
  }

  const email = String(body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  await addSubscriber(email);
  return Response.json(
    { ok: true, message: "Subscribed for upcoming ZINABAR surplus drops." },
    { headers: { "Cache-Control": "no-store" } }
  );
}
