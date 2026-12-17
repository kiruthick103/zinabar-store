// Transactional order lifecycle emails via Resend API when RESEND_API_KEY is set.

function esc(s) {
  return String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
}

function wrapEmailHtml(storeName, subtitle, bodyHtml, footerParts = []) {
  return `<!DOCTYPE html><html><body style="margin:0;padding:16px;background-color:#F3EFE4;font-family:Inter,system-ui,-apple-system,sans-serif;color:#1B1714;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#FAF7F0;border:1px solid #B8975A;border-radius:8px;overflow:hidden;">
      <tr>
        <td style="background-color:#12100E;background-image:linear-gradient(90deg,#12100E 0%,#1B1714 50%,#360D0D 100%);padding:20px 24px;border-bottom:2px solid #B8975A;text-align:center;">
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:700;letter-spacing:1px;line-height:1.1;">
            <span style="color:#F3EDC8;">Zin</span><span style="color:#C82828;">abar</span>
          </div>
          <div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#B8975A;margin-top:4px;">&#10022; ${esc(subtitle || storeName)} &#10022;</div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;color:#1B1714;line-height:1.6;font-size:15px;">
          ${bodyHtml}
          ${footerParts.length ? `<hr style="border:0;border-top:1px solid #D8CFAF;margin:20px 0 12px;"><p style="margin:0;font-size:12px;color:#5C5346;">${footerParts.join(" · ")}</p>` : ""}
        </td>
      </tr>
    </table>
  </body></html>`;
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
    .map(l => `<li style="margin-bottom:4px;"><b>${esc(l.name)}</b> (${esc(l.s)}${l.c ? " · " + esc(l.c) : ""}) × ${l.n} — ₹${Number(l.price) * Number(l.n)}</li>`)
    .join("");
  const trackHtml = order.trackingNumber
    ? `<p style="background:#F0EAD8;padding:10px 12px;border-left:3px solid #8E1B1B;border-radius:4px;"><b>Tracking:</b> ${esc(order.carrier ? order.carrier + " — " : "")}${esc(order.trackingNumber)}</p>`
    : "";
  const supportParts = [
    settings?.supportEmail ? `Email: ${esc(settings.supportEmail)}` : "",
    settings?.supportPhone ? `Phone: ${esc(settings.supportPhone)}` : "",
    settings?.businessAddress ? esc(settings.businessAddress) : ""
  ].filter(Boolean);

  const html = wrapEmailHtml(storeName, "STORE", `
    <p style="margin-top:0;">Hi ${esc(order.name)},</p>
    <p>Your order <b>#${esc(order.no)}</b> is now <b style="color:#8E1B1B;">${esc(order.status)}</b>.</p>
    ${trackHtml}
    <ul style="padding-left:18px;margin:12px 0;">${linesHtml}</ul>
    <p style="margin-bottom:0;"><b>Total:</b> ₹${Number(order.total || 0)} (${esc(order.pay)})<br><b>Delivery:</b> ${esc(order.ship)}</p>
  `, supportParts);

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
  const html = wrapEmailHtml(storeName, "INBOX", `
    <p style="margin-top:0;"><b>Name:</b> ${esc(inquiry.name)}<br>
    <b>Email:</b> ${esc(inquiry.email)}<br>
    ${inquiry.phone ? `<b>Phone:</b> ${esc(inquiry.phone)}<br>` : ""}</p>
    <p style="background:#F0EAD8;padding:12px 14px;border-left:3px solid #8E1B1B;border-radius:4px;margin-bottom:0;">${esc(inquiry.message)}</p>
  `);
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
