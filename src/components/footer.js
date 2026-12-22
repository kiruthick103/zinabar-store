/**
 * Footer component, drop-alert newsletter forms, and settings UI synchronization.
 */
import { esc, rs } from "/shared/format.js";
import { isValidEmail } from "/shared/validation.js";
import { $, offPct, state } from "../lib/state.js";
import { logoSvg } from "./logo.js";

const matchAud = (p, a) => !a || p.audience === a || (a !== "Kids" && p.audience === "Unisex");

export function renderFooterShell() {
  return `<footer data-c="footer">
  <div class="ft-inner">
    <div class="ft-top">
      <div>
        <span id="ftBrand" style="display:inline-flex;align-items:center;gap:8px;font-weight:900;font-stretch:125%;font-size:24px;letter-spacing:.02em;color:var(--footer-ink)"><img src="/brand/zinabar-icon.png" width="28" height="28" alt="ZINABAR" style="border-radius:6px;display:block" loading="lazy">ZINABAR</span>
        <p id="ftTagline" style="color:var(--footer-muted);margin:6px 0 0;font-size:14px">Premium fashion, priced as surplus.</p>
      </div>
      <div>
        <label for="nlEmail" style="font-size:14px;font-weight:600;display:block">Drop alerts</label>
        <form class="nl-form" onsubmit="sendNewsletter(event)" novalidate>
          <input id="nlEmail" data-c="input" type="email" required placeholder="Email for weekly drops" aria-label="Email address for drop alerts">
          <button type="submit" class="cta" data-c="btn">Notify me</button>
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
          <a href="/?intro=1">Brand intro</a>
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
      <span>© ZINABAR India. Prices in ₹.</span>
      <span>Free delivery above <span id="ftFreeMin">₹1,999</span></span>
    </div>
  </div>
</footer>`;
}

export function applySettingsToUi(renderPromoBannersFn) {
  const s = state.SETTINGS;
  if ($("ftBrand")) {
    const nm = s.storeName || "ZINABAR";
    if (nm.toUpperCase() !== "ZINABAR") $("ftBrand").textContent = nm;
    else $("ftBrand").setAttribute("aria-label", nm);
  }
  if ($("ftTagline")) $("ftTagline").textContent = s.tagline || "Last season’s best. At surplus prices.";
  if ($("ftFreeMin")) $("ftFreeMin").textContent = rs(s.freeShipMin ?? 1999);

  const anns = Array.isArray(s.announcements) && s.announcements.length
    ? s.announcements
    : (Number(s.freeShipMin) > 0 ? [`Free standard delivery above ${rs(s.freeShipMin)} across India.`] : []);
  if ($("annBar")) $("annBar").hidden = anns.length === 0;
  if ($("annText") && anns.length) $("annText").textContent = anns[0];
  renderPromoBannersFn?.();

  const socials = [
    ["Instagram", s.instagramUrl],
    ["X / Twitter", s.xUrl],
    ["YouTube", s.youtubeUrl]
  ].filter(([, url]) => Boolean(url));
  if ($("ftSocialAcc")) $("ftSocialAcc").hidden = socials.length === 0;
  if ($("ftSocialLinks")) {
    $("ftSocialLinks").innerHTML = socials.map(([label, url]) =>
      `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
    ).join("");
  }

  const hasNew = state.items.some(p => p.drop || state.items.length > 0);
  const hasDeals = state.items.some(p => offPct(p) > 0);
  const hasU999 = state.items.some(p => p.price < 999);
  const audLinks = ["Men", "Women", "Kids"].filter(av => state.items.some(p => matchAud(p, av)));
  if ($("ftShopLinks")) {
    $("ftShopLinks").innerHTML = [
      hasNew ? '<a href="/#quick-collections" onclick="event.preventDefault();toggleQuick(\'new\');scrollToEl(\'quick-collections\')">New arrivals</a>' : "",
      hasDeals ? '<a href="/#quick-collections" onclick="event.preventDefault();toggleQuick(\'deals\');scrollToEl(\'quick-collections\')">Deals</a>' : "",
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
