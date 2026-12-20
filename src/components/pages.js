/**
 * Static, support, and legal pages + contact form and guest order tracking lookup.
 */
import { esc, rs } from "/shared/format.js";
import { isValidEmail } from "/shared/validation.js";
import { $, state } from "../lib/state.js";
import { orderCardHtml } from "./profile.js";

export function getPageDef(key) {
  const s = state.SETTINGS;
  const name = s.storeName || "ZINABAR";
  const retDays = Number(s.returnWindowDays || 7);
  const freeMin = Number(s.freeShipMin ?? 1999);

  if (key === "contact") {
    const info = [
      s.supportEmail ? `<li><b>Email:</b> ${esc(s.supportEmail)}</li>` : "",
      s.supportPhone ? `<li><b>Phone:</b> ${esc(s.supportPhone)}</li>` : "",
      s.businessAddress ? `<li><b>Address:</b> ${esc(s.businessAddress)}</li>` : "",
      s.gstin ? `<li><b>GSTIN:</b> ${esc(s.gstin)}</li>` : ""
    ].filter(Boolean).join("");
    return {
      title: "Contact Us",
      body: `<p>Need sizing help or order support? Reach out to ${esc(name)}.</p>
      ${info ? `<ul>${info}</ul>` : ""}
      <h3>Send a message</h3>
      <form onsubmit="sendContact(event)" novalidate>
        <div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true"><label for="ct-hp">Leave empty</label><input id="ct-hp" name="website" type="text" tabindex="-1" autocomplete="off"></div>
        <div class="field"><label for="ct-nm">Name</label><input id="ct-nm" name="nm" required placeholder="Your name"></div>
        <div class="field"><label for="ct-em">Email</label><input id="ct-em" name="em" type="email" required placeholder="you@example.com"></div>
        <div class="field"><label for="ct-ph">Phone (optional)</label><input id="ct-ph" name="ph" type="tel" placeholder="10-digit mobile"></div>
        <div class="field"><label for="ct-ms">Message</label><textarea id="ct-ms" name="ms" rows="3" required placeholder="Order #, product name, or question"></textarea></div>
        <button type="submit" class="cta">Send inquiry</button>
        <p id="ctMsg" class="red" role="status"></p>
      </form>`
    };
  }
  if (key === "faq") {
    return {
      title: "Frequently Asked Questions",
      body: `<h3>How do returns and exchanges work?</h3><p>Signed-in customers can request a return or exchange from their Order History within ${retDays} days of delivery.</p>
      <h3>When is delivery free?</h3><p>Standard delivery across India is free on orders above ${rs(freeMin)}.</p>`
    };
  }
  if (key === "track") {
    return {
      title: "Track Your Order",
      body: `<p>Enter your order number below to check status on this device or your signed-in account.</p>
      <form onsubmit="trackOrderLookup(event)" class="nl-form" novalidate>
        <input id="trkNo" type="text" placeholder="Enter Order # (e.g. 17657...)" aria-label="Order number">
        <button type="submit" class="cta">Track order</button>
      </form>
      <div id="trkRes" style="margin-top:16px"></div>`
    };
  }
  if (key === "shipping") {
    return {
      title: "Shipping Policy",
      body: `<p>${esc(name)} ships across India. Standard delivery is <b>free on orders above ${rs(freeMin)}</b>.</p>
      <ul>${state.SHIP.map(x => `<li><b>${esc(x[0])}:</b> ${x[1] ? rs(x[1]) : "Free"}</li>`).join("")}</ul>`
    };
  }
  if (key === "returns") {
    return {
      title: "Return & Exchange Policy",
      body: `<ul>
        <li><b>Window:</b> ${retDays} days from delivery for unused items with original tags intact.</li>
        <li><b>How to request:</b> Open <a href="/account/orders" onclick="event.preventDefault();openAccountTab('orders')">Account → Orders</a> on delivered orders.</li>
        <li><b>Refunds:</b> Processed within 5–7 business days after inspection.</li>
        ${s.supportEmail ? `<li><b>Support:</b> ${esc(s.supportEmail)}</li>` : ""}
      </ul>`
    };
  }
  if (key === "privacy") {
    return {
      title: "Privacy Policy",
      body: `<h3>What ${esc(name)} collects &amp; why</h3>
      <ul>
        <li><b>Account &amp; checkout data:</b> Name, email, 10-digit mobile number, saved addresses, and orders are used strictly to fulfill deliveries, tax invoices, and support.</li>
        <li><b>Payments:</b> Online payments run through Razorpay; ${esc(name)} never stores card numbers, CVVs, or UPI PINs.</li>
        <li><b>Optional Analytics (Consent Required):</b> Only if you choose <i>Accept analytics</i>, we record page views, product views, cart actions, device/browser type, and approximate city/state from network headers.</li>
        <li><b>Retention:</b> Analytics events are kept up to 90 days.</li>
        <li><b>Deletion Rights:</b> Signed-in customers can permanently delete their profile, addresses, saved bag, and anonymize personal records from <a href="/account/delete" onclick="event.preventDefault();openAccountTab('delete')">Account → Delete Account</a>.</li>
        ${s.supportEmail || s.businessAddress ? `<li><b>Contact:</b> ${[s.supportEmail, s.businessAddress].filter(Boolean).map(esc).join(" · ")}</li>` : ""}
      </ul>
      <div class="row"><button type="button" class="cta" onclick="showConsentBanner()">Manage Cookie Preferences</button></div>`
    };
  }
  if (key === "terms") {
    return {
      title: "Terms of Service",
      body: `<ul>
        <li><b>Merchant:</b> ${esc(name)}${s.businessAddress ? ", " + esc(s.businessAddress) : ""}${s.gstin ? " (GSTIN: " + esc(s.gstin) + ")" : ""}.</li>
        <li><b>Pricing:</b> Listed in ₹. All product prices, coupons, and stock counts are verified on the server at checkout.</li>
        <li><b>Returns:</b> Subject to our ${retDays}-day return &amp; exchange policy.</li>
      </ul>`
    };
  }
  return null;
}

export async function sendContact(e) {
  e.preventDefault();
  const f = e.target.elements;
  const name = f.nm.value.trim();
  const email = f.em.value.trim();
  const phone = (f.ph?.value || "").trim();
  const message = f.ms.value.trim();
  const website = f.website?.value || "";
  if (name.length < 2 || !isValidEmail(email) || message.length < 5) {
    $("ctMsg").textContent = "Enter your name, a valid email, and a message.";
    return;
  }
  $("ctMsg").textContent = "Sending...";
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, message, website })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { $("ctMsg").textContent = d.error || "Could not send message."; return; }
    $("ctMsg").textContent = d.message || "Inquiry sent!";
    e.target.reset();
  } catch {
    $("ctMsg").textContent = "Network error sending inquiry.";
  }
}

export function trackOrderLookup(e) {
  e.preventDefault();
  const no = $("trkNo").value.trim().replace(/^#/, "");
  const ord = state.orders.find(o => String(o.no) === no);
  $("trkRes").innerHTML = ord
    ? orderCardHtml(ord, false)
    : `<p class="card-meta">No order matching #${esc(no)} found in your current history.${state.fbUser ? "" : ' <button type="button" class="link-btn" onclick="signInGoogle()">Sign in with Google</button> to load account orders.'}</p>`;
}
