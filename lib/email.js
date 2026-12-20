// Transactional order lifecycle & contact emails via Resend API when RESEND_API_KEY is set.
// White editorial layout with gothic wordmark header and clean readable Inter/sans body.
import { esc } from "../shared/format.js";

function emailShell({ storeName, heading, bodyHtml, footerHtml = "" }) {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:28px 16px;background:#FFFFFF;color:#111111;font-family:Inter,system-ui,-apple-system,sans-serif;line-height:1.6">
  <div style="max-width:600px;margin:0 auto;border:1px solid #E6E2DC;background:#FFFFFF;padding:32px 28px">
    <div style="border-bottom:1px solid #B8975A;padding-bottom:16px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:baseline">
      <span style="font-family:Georgia,'Times New Roman',serif;font-size:30px;letter-spacing:0.06em;color:#111111">${esc(storeName)}</span>
    </div>
    ${heading ? `<h2 style="font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:22px;margin:0 0 14px;color:#111111">${heading}</h2>` : ""}
    <div style="font-size:15px;color:#111111">${bodyHtml}</div>
    ${footerHtml ? `<div style="border-top:1px solid #E6E2DC;margin-top:28px;padding-top:16px;font-size:12px;color:#6B6660">${footerHtml}</div>` : ""}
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
  const storeName = settings?.storeName || "Zinabar";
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
      <td style="padding:10px 8px;border-bottom:1px solid #E6E2DC">${esc(l.name)}${l.c ? ` <span style="color:#6B6660">(${esc(l.c)})</span>` : ""}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #E6E2DC">${esc(l.s)}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #E6E2DC">${Number(l.n)}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #E6E2DC;text-align:right">₹${Number(l.price) * Number(l.n)}</td>
    </tr>`)
    .join("");
  const trackHtml = order.trackingNumber
    ? `<p style="background:#F7F5F2;border:1px solid #E6E2DC;padding:12px 14px;font-size:14px"><b>Tracking:</b> ${esc(order.carrier ? order.carrier + " — " : "")}${esc(order.trackingNumber)}</p>`
    : "";
  const supportParts = [
    settings?.supportEmail ? `Email: ${esc(settings.supportEmail)}` : "",
    settings?.supportPhone ? `Phone: ${esc(settings.supportPhone)}` : "",
    settings?.businessAddress ? esc(settings.businessAddress) : ""
  ].filter(Boolean);

  const bodyHtml = `
    <p style="margin:0 0 12px">Hi ${esc(order.name)},</p>
    <p style="margin:0 0 16px">Your order <b>#${esc(order.no)}</b> is now <span style="color:#8E1B1B;font-weight:600">${esc(order.status)}</span>.</p>
    ${trackHtml}
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0">
      <thead>
        <tr style="background:#F7F5F2;color:#6B6660;text-align:left">
          <th style="padding:8px;border-bottom:1px solid #E6E2DC;font-weight:600">Item</th>
          <th style="padding:8px;border-bottom:1px solid #E6E2DC;font-weight:600">Size</th>
          <th style="padding:8px;border-bottom:1px solid #E6E2DC;font-weight:600">Qty</th>
          <th style="padding:8px;border-bottom:1px solid #E6E2DC;font-weight:600;text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>${linesHtml}</tbody>
    </table>
    <p style="margin:16px 0 0"><b>Total:</b> ₹${Number(order.total || 0)} (${esc(order.pay)})<br><b>Delivery:</b> ${esc(order.ship)}</p>
  `;

  const html = emailShell({
    storeName,
    heading: `Order #${esc(order.no)}`,
    bodyHtml,
    footerHtml: supportParts.join(" · ")
  });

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
  const storeName = settings?.storeName || "Zinabar";
  const from = (process.env.RESEND_FROM || "").trim() || `${storeName} <onboarding@resend.dev>`;
  const subject = `New Contact Inquiry from ${inquiry.name} — ${storeName}`;

  const bodyHtml = `
    <p style="margin:0 0 14px"><b>Name:</b> ${esc(inquiry.name)}<br>
    <b>Email:</b> ${esc(inquiry.email)}<br>
    ${inquiry.phone ? `<b>Phone:</b> ${esc(inquiry.phone)}<br>` : ""}</p>
    <p style="background:#F7F5F2;border:1px solid #E6E2DC;padding:14px 16px;margin:0;white-space:pre-wrap">${esc(inquiry.message)}</p>
  `;

  const html = emailShell({
    storeName,
    heading: "Contact Inquiry",
    bodyHtml
  });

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
