import { enforceRateLimit, isAdminEmailConfigured, isFirebaseConfigured, isPasswordConfigured, requireAdmin } from "../lib/auth.js";
import { createNewsletterToken, sendContactInquiryEmail, sendDropConfirmEmail, verifyNewsletterToken } from "../lib/email.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../lib/http.js";
import { addSubscriber, createContactMessage, getBanners, getCategories, getCoupons, getItems, getSettings, getUiMode, removeSubscriber, saveUiMode, shipOptionsFromSettings } from "../lib/store.js";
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
  const sp = new URL(request.url).searchParams;
  if (sp.get("ui_mode") === "1") {
    const mode = await getUiMode();
    return new Response(JSON.stringify({ mode }), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60"
      }
    });
  }
  if (sp.get("newsletter") === "1" && (sp.get("confirm") || sp.get("unsubscribe"))) {
    const htmlPage = (title, msg) => new Response(
      `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | ZINABAR</title></head><body style="font-family:system-ui,sans-serif;background:#F4EEE1;color:#14110F;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px"><main style="max-width:460px;background:#fff;border:1px solid #E6E2DC;padding:32px;text-align:center"><img src="/brand/zinabar-logo.png" height="88" alt="ZINABAR" style="height:88px;width:auto;margin:0 auto 14px;display:block"><h1 style="margin:0 0 10px;font-size:24px">${title}</h1><p style="color:#5C554C;line-height:1.5">${msg}</p><a href="/shop" style="display:inline-block;margin-top:16px;background:#14110F;color:#fff;padding:12px 22px;text-decoration:none;font-weight:600">Go to shop</a></main></body></html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
    );
    if (sp.get("confirm")) {
      const em = verifyNewsletterToken(sp.get("confirm"), "confirm");
      if (!em) return htmlPage("Link invalid", "This confirmation link is invalid or expired.");
      await addSubscriber(em);
      return htmlPage("Subscription confirmed", "You're confirmed for ZINABAR drop alerts. Every email includes a one-click unsubscribe link.");
    }
    const unsubEm = verifyNewsletterToken(sp.get("unsubscribe"), "unsubscribe");
    if (!unsubEm) return htmlPage("Link invalid", "This unsubscribe link is invalid.");
    await removeSubscriber(unsubEm);
    return htmlPage("Unsubscribed", "You've been removed from ZINABAR drop alerts.");
  }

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
  if (sp.get("ui_mode") === "1") {
    const denied = requireAdmin(request);
    if (denied) return denied;
    const rl = await enforceRateLimit(request, "ui-mode-write", 20, 60);
    if (rl) return rl;
    const { data: body, errorResponse } = await readJson(request);
    if (errorResponse) return errorResponse;
    const mode = body?.mode;
    if (!["classic", "modern"].includes(mode)) return jsonError("Invalid mode", 400);
    const saved = await saveUiMode(mode);
    return new Response(JSON.stringify({ mode: saved }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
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
  const resendConfigured = Boolean((process.env.RESEND_API_KEY || "").trim());
  if (body.doubleOptIn && resendConfigured) {
    const origin = new URL(request.url).origin;
    const confirmTok = createNewsletterToken(email, "confirm");
    const unsubTok = createNewsletterToken(email, "unsubscribe");
    const settings = await getSettings();
    const sent = await sendDropConfirmEmail({
      email,
      confirmUrl: `${origin}/api/newsletter?confirm=${encodeURIComponent(confirmTok)}`,
      unsubscribeUrl: `${origin}/api/newsletter?unsubscribe=${encodeURIComponent(unsubTok)}`,
      settings
    });
    if (sent.sent) {
      return jsonOk({ ok: true, doubleOptIn: true, message: "Check your inbox to confirm your drop alert signup." });
    }
  }
  await addSubscriber(email);
  return jsonOk({
    ok: true,
    doubleOptIn: false,
    message: resendConfigured
      ? "Subscribed for upcoming ZINABAR surplus drops."
      : "Subscribed for drop alerts. Confirmation emails will activate once RESEND_API_KEY is added."
  });
});
