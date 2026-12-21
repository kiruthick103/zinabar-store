// Transactional order lifecycle & drop-alert emails via Resend API when RESEND_API_KEY is set.
import crypto from "node:crypto";
import { esc } from "../shared/format.js";

function newsletterSecret() {
  return (process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.SUPABASE_SERVICE_ROLE_KEY || "zinabar-nl-dev-secret").trim();
}

export function createNewsletterToken(email, action = "confirm") {
  const payload = `${action}:${String(email || "").trim().toLowerCase()}`;
  const b64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", newsletterSecret()).update(b64).digest("base64url");
  return `${b64}.${sig}`;
}

export function verifyNewsletterToken(token, expectedAction = "confirm") {
  try {
    const [b64, sig] = String(token || "").split(".");
    if (!b64 || !sig) return null;
    const expectedSig = crypto.createHmac("sha256", newsletterSecret()).update(b64).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = Buffer.from(b64, "base64url").toString("utf8");
    const sep = decoded.indexOf(":");
    if (sep === -1) return null;
    const action = decoded.slice(0, sep);
    const email = decoded.slice(sep + 1).trim().toLowerCase();
    if (action !== expectedAction || !email.includes("@")) return null;
    return email;
  } catch {
    return null;
  }
}

export async function sendDropConfirmEmail({ email, confirmUrl, unsubscribeUrl, settings }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const to = String(email || "").trim().toLowerCase();
  if (!apiKey || !to || !to.includes("@")) {
    return { sent: false, reason: !apiKey ? "RESEND_API_KEY not configured" : "Invalid email" };
  }
  const storeName = settings?.storeName || "ZINABAR";
  const from = (process.env.RESEND_FROM || "").trim() || `${storeName} <onboarding@resend.dev>`;
  const subject = `Confirm your drop alerts — ${storeName}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#14110F;line-height:1.55">
    <div style="margin:0 0 18px"><img src="https://zinabar-store.vercel.app/brand/zinabar-logo.png" height="84" alt="ZINABAR — Surplus · Streetwear · India" style="height:84px;width:auto;display:block"></div>
    <h2 style="margin:0 0 10px">Confirm your drop alerts</h2>
    <p>Click the button below to confirm you want occasional email alerts when new surplus streetwear drops arrive at ${esc(storeName)}.</p>
    <p style="margin:22px 0"><a href="${esc(confirmUrl)}" style="display:inline-block;background:#8E1B1B;color:#FFFFFF;text-decoration:none;padding:12px 24px;font-weight:700">Confirm subscription</a></p>
    <p style="font-size:13px;color:#5C554C">If you didn't request this, you can safely ignore this email or <a href="${esc(unsubscribeUrl)}" style="color:#14110F">unsubscribe here</a>.</p>
  </div>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { sent: false, reason: d?.message || `HTTP ${r.status}` };
    return { sent: true, id: d.id || "" };
  } catch (err) {
    return { sent: false, reason: err?.message || "Network error" };
  }
}

export async function sendOrderLifecycleEmail({ kind, order, settings }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const to = String(order?.email || "").trim();
  if (!apiKey || !to || !to.includes("@")) {
    return { sent: false, reason: !apiKey ? "RESEND_API_KEY not configured" : "Invalid recipient email" };
  }
  const storeName = settings?.storeName || "ZINABAR";
  const from = (process.env.RESEND_FROM || "").trim() || `${storeName} <onboarding@resend.dev>`;

  const titles = {
    placed: `Order #${order.no} confirmed — ${storeName}`,
    shipped: `Order #${order.no} shipped — ${storeName}`,
    out_for_delivery: `Order #${order.no} is out for delivery — ${storeName}`,
    delivered: `Order #${order.no} delivered — ${storeName}`
  };
  const subject = titles[kind] || `Order #${order.no} update (${order.status}) — ${storeName}`;
  const linesHtml = (order.lines || [])
    .map(l => `<li><b>${esc(l.name)}</b> (${esc(l.s)}${l.c ? " · " + esc(l.c) : ""}) × ${l.n} — ₹${Number(l.price) * Number(l.n)}</li>`)
    .join("");
  const trackHtml = order.trackingNumber
    ? `<p><b>Tracking:</b> ${esc(order.carrier ? order.carrier + " — " : "")}${esc(order.trackingNumber)}</p>`
    : "";
  const supportParts = [
    settings?.supportEmail ? `Email: ${esc(settings.supportEmail)}` : "",
    settings?.supportPhone ? `Phone: ${esc(settings.supportPhone)}` : "",
    settings?.businessAddress ? esc(settings.businessAddress) : ""
  ].filter(Boolean);

  const html = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;color:#141414;line-height:1.5">
    <div style="margin:0 0 14px"><img src="https://zinabar-store.vercel.app/brand/zinabar-logo.png" height="84" alt="ZINABAR — Surplus · Streetwear · India" style="height:84px;width:auto;display:block"></div>
    <p>Hi ${esc(order.name)},</p>
    <p>Your order <b>#${esc(order.no)}</b> is now <b>${esc(order.status)}</b>.</p>
    ${trackHtml}
    <ul>${linesHtml}</ul>
    <p><b>Total:</b> ₹${Number(order.total || 0)} (${esc(order.pay)})<br><b>Delivery:</b> ${esc(order.ship)}</p>
    ${supportParts.length ? `<hr style="border:0;border-top:1px solid #e5e5e5;margin:18px 0"><p style="font-size:12px;color:#595959">${supportParts.join(" · ")}</p>` : ""}
  </div>`;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { sent: false, reason: d?.message || `HTTP ${r.status}` };
    return { sent: true, id: d.id || "" };
  } catch (err) {
    return { sent: false, reason: err?.message || "Network error" };
  }
}

export async function sendContactInquiryEmail({ inquiry, settings }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const to = String(settings?.supportEmail || "").trim();
  if (!apiKey || !to || !to.includes("@")) {
    return { sent: false, reason: !apiKey ? "RESEND_API_KEY not configured" : "Support email not configured in Settings" };
  }
  const storeName = settings?.storeName || "ZINABAR";
  const from = (process.env.RESEND_FROM || "").trim() || `${storeName} <onboarding@resend.dev>`;
  const subject = `New Contact Inquiry from ${inquiry.name} — ${storeName}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;color:#141414;line-height:1.5">
    <div style="margin:0 0 14px"><img src="https://zinabar-store.vercel.app/brand/zinabar-logo.png" height="76" alt="ZINABAR — Surplus · Streetwear · India" style="height:76px;width:auto;display:block"></div>
    <h2 style="margin:0 0 12px">${esc(storeName)} — Contact Inquiry</h2>
    <p><b>Name:</b> ${esc(inquiry.name)}<br>
    <b>Email:</b> ${esc(inquiry.email)}<br>
    ${inquiry.phone ? `<b>Phone:</b> ${esc(inquiry.phone)}<br>` : ""}</p>
    <p style="background:#f6f5f3;padding:12px;border-radius:6px">${esc(inquiry.message)}</p>
  </div>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: inquiry.email, subject, html })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { sent: false, reason: d?.message || `HTTP ${r.status}` };
    return { sent: true, id: d.id || "" };
  } catch (err) {
    return { sent: false, reason: err?.message || "Network error" };
  }
}
