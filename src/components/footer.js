/**
 * Classic dark compact footer with ZINABAR collage logo, drop alerts, real page URLs,
 * and conditional social/shop links.
 */
import { esc, rs } from "/shared/format.js";
import { isValidEmail } from "/shared/validation.js";
import { $, offPct, state } from "../lib/state.js";
import { logoSvg } from "./logo.js";

const matchAud = (p, a) => !a || p.audience === a || (a !== "Kids" && p.audience === "Unisex");

export function renderFooterShell() {
  return `<footer>
  <div class="ft-inner">
    <div class="ft-top">
      <div>
        <span id="ftBrand" style="display:inline-flex;align-items:center;gap:8px" aria-label="ZINABAR">${logoSvg()}</span>
        <p id="ftTagline" style="color:var(--footer-muted);margin:8px 0 0;font-size:14px">Last season’s best. At surplus prices.</p>
        <div id="ftContact" style="color:var(--footer-base);font-size:13px;margin-top:8px;line-height:1.5"></div>
      </div>
      <div>
        <label for="nlEmail" style="font-size:14px;font-weight:600;display:block">Drop alerts</label>
        <form class="nl-form" onsubmit="sendNewsletter(event)" novalidate>
          <input id="nlEmail" type="email" required placeholder="Email for weekly drops" aria-label="Email address for drop alerts">
          <button type="submit" class="cta">Notify me</button>
        </form>
        <p id="nlMsg" style="margin:6px 0 0;font-size:13px;color:var(--consent-muted);min-height:1em" role="status"></p>
      </div>
    </div>

    <div class="ft-cols">
      <details class="ft-acc" id="ftShopAcc">
        <summary>Shop</summary>
        <div class="ft-links" id="ftShopLinks">
          <button type="button" onclick="browse({})">All styles</button>
        </div>
      </details>

      <details class="ft-acc">
        <summary>Support</summary>
        <div class="ft-links">
          <a href="/about" onclick="openPage('about',event)">About</a>
          <a href="/contact" onclick="openPage('contact',event)">Contact</a>
          <a href="/faq" onclick="openPage('faq',event)">FAQ</a>
          <a href="/track-order" onclick="openPage('track-order',event)">Track order</a>
          <a href="/shipping" onclick="openPage('shipping',event)">Shipping</a>
          <a href="/returns" onclick="openPage('returns',event)">Returns</a>
        </div>
      </details>

      <details class="ft-acc">
        <summary>Legal</summary>
        <div class="ft-links">
          <a href="/privacy" onclick="openPage('privacy',event)">Privacy policy</a>
          <a href="/terms" onclick="openPage('terms',event)">Terms of service</a>
          <button type="button" onclick="showConsentBanner()">Cookie preferences</button>
        </div>
      </details>

      <details class="ft-acc" id="ftSocialAcc" hidden>
        <summary>Social</summary>
        <div class="ft-links" id="ftSocialLinks"></div>
      </details>
    </div>

    <div class="ft-base">
      <span>© <span id="ftCopyName">ZINABAR</span> India. Prices in ₹.</span>
      <span>Free standard delivery above <span id="ftFreeMin">₹1,999</span></span>
    </div>
  </div>
</footer>`;
}

export function applySettingsToUi() {
  const s = state.SETTINGS;
  const nm = s.storeName || "ZINABAR";
  if ($("ftBrand")) {
    if (nm.toUpperCase() !== "ZINABAR") $("ftBrand").textContent = nm;
    else $("ftBrand").setAttribute("aria-label", nm);
  }
  if ($("ftCopyName")) $("ftCopyName").textContent = nm;
  if ($("ftTagline")) $("ftTagline").textContent = s.tagline || "Last season’s best. At surplus prices.";
  if ($("ftFreeMin")) $("ftFreeMin").textContent = rs(s.freeShipMin ?? 1999);

  if ($("ftContact")) {
    const bits = [
      s.supportEmail ? `<a href="mailto:${esc(s.supportEmail)}" style="color:inherit">${esc(s.supportEmail)}</a>` : "",
      s.supportPhone ? `<a href="tel:${esc(String(s.supportPhone).replace(/\s+/g, ""))}" style="color:inherit">${esc(s.supportPhone)}</a>` : "",
      s.gstin ? `GSTIN: ${esc(s.gstin)}` : ""
    ].filter(Boolean);
    $("ftContact").innerHTML = bits.join(" · ");
  }

  const anns = Array.isArray(s.announcements) && s.announcements.length
    ? s.announcements
    : (Number(s.freeShipMin) > 0 ? [`Free standard delivery above ${rs(s.freeShipMin)} across India.`] : []);
  if ($("annBar")) $("annBar").hidden = anns.length === 0;
  if ($("annText") && anns.length) $("annText").textContent = anns[0];

  const socials = [
    ["Instagram", s.instagramUrl],
    ["X / Twitter", s.xUrl],
    ["YouTube", s.youtubeUrl]
  ].filter(([, url]) => Boolean(String(url || "").trim()));
  if ($("ftSocialAcc")) $("ftSocialAcc").hidden = socials.length === 0;
  if ($("ftSocialLinks")) {
    $("ftSocialLinks").innerHTML = socials.map(([label, url]) =>
      `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
    ).join("");
  }

  const hasNew = state.items.length > 0;
  const hasDeals = state.items.some(p => offPct(p) > 0);
  const hasU999 = state.items.some(p => p.price < 999);
  const audLinks = ["Men", "Women", "Kids"].filter(av => state.items.some(p => matchAud(p, av)));
  if ($("ftShopLinks")) {
    $("ftShopLinks").innerHTML = [
      hasNew ? '<a href="#quick-collections" onclick="event.preventDefault();toggleQuick(\'new\');scrollToEl(\'quick-collections\')">New arrivals</a>' : "",
      hasDeals ? '<a href="#quick-collections" onclick="event.preventDefault();toggleQuick(\'deals\');scrollToEl(\'quick-collections\')">Deals</a>' : "",
      hasU999 ? '<button type="button" onclick="browse({max:999})">Under ₹999</button>' : "",
      ...audLinks.map(av => `<button type="button" onclick="browse({aud:'${av}'})">${av}</button>`),
      '<button type="button" onclick="browse({})">All styles</button>'
    ].filter(Boolean).join("");
  }
}

export async function sendNewsletter(e) {
  e.preventDefault();
  const em = $("nlEmail").value.trim();
  if (!isValidEmail(em)) { $("nlMsg").textContent = "Enter a valid email address."; return; }
  $("nlMsg").textContent = "Submitting...";
  try {
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: em })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) { $("nlMsg").textContent = d.message || "Subscribed for drop alerts."; e.target.reset(); return; }
    $("nlMsg").textContent = d.error || "Could not subscribe right now.";
  } catch {
    $("nlMsg").textContent = "Network error.";
  }
}

export async function sendInlineDropAlert(e) {
  e.preventDefault();
  const em = e.target.elements.email.value.trim();
  const m = $("emptyNlMsg");
  if (!isValidEmail(em)) { if (m) m.textContent = "Enter a valid email address."; return; }
  if (m) m.textContent = "Submitting...";
  try {
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: em })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) { if (m) m.textContent = d.message || "Subscribed for drop alerts."; e.target.reset(); return; }
    if (m) m.textContent = d.error || "Could not subscribe.";
  } catch {
    if (m) m.textContent = "Network error.";
  }
}

export function initFooterAccordions() {
  const ftMq = matchMedia("(min-width:768px)");
  const sync = () => document.querySelectorAll(".ft-acc").forEach(d => { d.open = ftMq.matches; });
  sync();
  ftMq.addEventListener?.("change", sync);
}
