// Transactional order lifecycle & contact emails via Resend API when RESEND_API_KEY is set.
import { esc } from "../shared/format.js";

function emailShell({ storeName, heading, bodyHtml, footerHtml = "" }) {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px 16px;background:#FAF9F6;color:#141414;font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;line-height:1.55">
  <div style="max-width:600px;margin:0 auto;border:1px solid #E6E4DF;border-top:4px solid #C41C26;background:#FFFFFF;padding:28px 24px">
    <div style="border-bottom:1px solid #E6E4DF;padding-bottom:12px;margin-bottom:20px">
      <span style="font-size:22px;font-weight:800;letter-spacing:0.06em;color:#141414">${esc(storeName)}</span>
    </div>
    ${heading ? `<h2 style="font-size:18px;font-weight:700;margin:0 0 12px;color:#141414">${heading}</h2>` : ""}
    <div style="font-size:14px;color:#141414">${bodyHtml}</div>
    ${footerHtml ? `<div style="border-top:1px solid #E6E4DF;margin-top:24px;padding-top:12px;font-size:12px;color:#5E5D59">${footerHtml}</div>` : ""}
  </div>
</body>
</html>`;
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
    .map(l => `<tr>
      <td style="padding:8px;border-bottom:1px solid #E6E4DF">${esc(l.name)}${l.c ? ` <span style="color:#5E5D59">(${esc(l.c)})</span>` : ""}</td>
      <td style="padding:8px;border-bottom:1px solid #E6E4DF">${esc(l.s)}</td>
      <td style="padding:8px;border-bottom:1px solid #E6E4DF">${Number(l.n)}</td>
      <td style="padding:8px;border-bottom:1px solid #E6E4DF;text-align:right">₹${Number(l.price) * Number(l.n)}</td>
    </tr>`)
    .join("");
  const trackHtml = order.trackingNumber
    ? `<p style="background:#F1EFEA;padding:10px 12px;border-radius:6px;font-size:13px"><b>Tracking:</b> ${esc(order.carrier ? order.carrier + " — " : "")}${esc(order.trackingNumber)}</p>`
    : "";
  const supportParts = [
    settings?.supportEmail ? `Email: ${esc(settings.supportEmail)}` : "",
    settings?.supportPhone ? `Phone: ${esc(settings.supportPhone)}` : "",
    settings?.businessAddress ? esc(settings.businessAddress) : ""
  ].filter(Boolean);

  const bodyHtml = `
    <p style="margin:0 0 10px">Hi ${esc(order.name)},</p>
    <p style="margin:0 0 14px">Your order <b>#${esc(order.no)}</b> is now <b style="color:#C41C26">${esc(order.status)}</b>.</p>
    ${trackHtml}
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin:14px 0">
      <thead>
        <tr style="background:#F1EFEA;color:#5E5D59;text-align:left">
          <th style="padding:8px;border-bottom:1px solid #E6E4DF">Item</th>
          <th style="padding:8px;border-bottom:1px solid #E6E4DF">Size</th>
          <th style="padding:8px;border-bottom:1px solid #E6E4DF">Qty</th>
          <th style="padding:8px;border-bottom:1px solid #E6E4DF;text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>${linesHtml}</tbody>
    </table>
    <p style="margin:14px 0 0"><b>Total:</b> ₹${Number(order.total || 0)} (${esc(order.pay)})<br><b>Delivery:</b> ${esc(order.ship)}</p>
  `;

  const html = emailShell({ storeName, heading: `Order #${esc(order.no)}`, bodyHtml, footerHtml: supportParts.join(" · ") });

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

  const bodyHtml = `
    <p style="margin:0 0 12px"><b>Name:</b> ${esc(inquiry.name)}<br>
    <b>Email:</b> ${esc(inquiry.email)}<br>
    ${inquiry.phone ? `<b>Phone:</b> ${esc(inquiry.phone)}<br>` : ""}</p>
    <p style="background:#F1EFEA;padding:12px 14px;border-radius:6px;margin:0;white-space:pre-wrap">${esc(inquiry.message)}</p>
  `;

  const html = emailShell({ storeName, heading: "Contact Inquiry", bodyHtml });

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
