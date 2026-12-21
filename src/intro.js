/**
 * ZINABAR editorial intro page controller.
 * Loads admin-editable intro settings & live published products from /api/products,
 * hides empty mood tiles, wires drop alert newsletter, and tracks consent-gated events.
 */
import { DEFAULT_INTRO } from "/shared/catalog-meta.js";
import { asset, esc } from "/shared/format.js";
import { isValidEmail } from "/shared/validation.js";

const $ = id => document.getElementById(id);

function getConsent() {
  try { return localStorage.getItem("zn_consent") || ""; } catch { return ""; }
}

function getSid() {
  try {
    let s = sessionStorage.getItem("zn_sid");
    if (!s) {
      s = "s" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem("zn_sid", s);
    }
    return s;
  } catch {
    return "s" + Date.now().toString(36);
  }
}

function trackIntro(type) {
  if (getConsent() !== "accepted") return;
  try {
    const payload = JSON.stringify({
      type,
      sid: getSid(),
      page: "/",
      consent: true
    });
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
    } else {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true
      }).catch(() => {});
    }
  } catch {}
}

function markIntroSeen() {
  if (getConsent() === "declined") return;
  try {
    localStorage.setItem("zn_intro_seen", "1");
    document.cookie = "zn_intro_seen=1; path=/; max-age=2592000; SameSite=Lax";
  } catch {}
}

function bindEnterLinks() {
  ["introEnterTop", "introEnterBottom", "introSkip"].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("click", () => {
      markIntroSeen();
      if (id !== "introSkip") trackIntro("intro_enter");
    });
  });
}

function renderLookbook(list) {
  const grid = $("lookbookGrid");
  if (!grid) return;
  const items = Array.isArray(list) && list.length ? list.slice(0, 5) : DEFAULT_INTRO.lookbook;
  grid.innerHTML = items.map((item, idx) => {
    const link = String(item?.link || "/shop").trim() || "/shop";
    const safeLink = link.startsWith("/") || /^https?:\/\//i.test(link) ? link : "/shop";
    const caption = String(item?.caption || "Explore drop").trim();
    const img = String(item?.image || "").trim();
    const safeImg = img ? (img.startsWith("http") || img.startsWith("/") ? img : asset(img)) : "";
    return `<a class="arch-card reveal" style="transition-delay:${Math.min(idx, 4) * 70}ms" href="${esc(safeLink)}">
      <div class="arch-frame">
        ${safeImg
          ? `<img src="${esc(safeImg)}" alt="${esc(caption)}" loading="lazy" decoding="async">`
          : `<div class="arch-placeholder">
              <img src="/brand/zinabar-icon.png" width="44" height="44" alt="" loading="lazy">
              <span>Editorial photo</span>
            </div>`
        }
      </div>
      <h3 class="arch-caption">${esc(caption)}</h3>
      <span class="arch-cta">Explore →</span>
    </a>`;
  }).join("");
}

function renderMoods(products) {
  const sec = $("moodSection");
  const grid = $("moodGrid");
  if (!sec || !grid) return;

  const moods = [
    { key: "Men", label: "Men", href: "/shop?aud=Men", match: p => p.audience === "Men" },
    { key: "Women", label: "Women", href: "/shop?aud=Women", match: p => p.audience === "Women" },
    { key: "Unisex", label: "Unisex", href: "/shop?aud=Unisex", match: p => p.audience === "Unisex" },
    { key: "Kids", label: "Kids", href: "/shop?aud=Kids", match: p => p.audience === "Kids" },
    { key: "Accessories", label: "Accessories", href: "/shop/accessories", match: p => p.cat === "Accessories" }
  ];

  const active = moods
    .map(m => {
      const hits = (products || []).filter(m.match);
      const firstImg = hits[0]?.imgs?.[0] || "";
      return {
        ...m,
        count: hits.length,
        img: firstImg ? (firstImg.startsWith("http") || firstImg.startsWith("/") ? firstImg : asset(firstImg)) : ""
      };
    })
    .filter(m => m.count > 0);

  if (!active.length) {
    sec.hidden = true;
    return;
  }

  sec.hidden = false;
  grid.innerHTML = active.map(m => `
    <a class="mood-tile reveal" href="${esc(m.href)}">
      <div class="mood-arch">
        ${m.img
          ? `<img src="${esc(m.img)}" alt="${esc(m.label)} surplus collection" loading="lazy" decoding="async">`
          : `<img src="/brand/zinabar-icon.png" width="48" height="48" alt="" loading="lazy" style="width:48px;height:48px;opacity:0.25">`
        }
      </div>
      <span class="mood-label">${esc(m.label)}</span>
      <span class="mood-count">${m.count} ${m.count === 1 ? "piece" : "pieces"}</span>
    </a>
  `).join("");
}

function applyIntroSettings(intro) {
  const cfg = { ...DEFAULT_INTRO, ...(intro || {}) };
  if ($("introHeadline") && cfg.headline) $("introHeadline").textContent = cfg.headline;
  if ($("introSubline") && cfg.subline) $("introSubline").textContent = cfg.subline;
  if ($("introEnterTop") && cfg.ctaLabel) $("introEnterTop").textContent = cfg.ctaLabel;
  if ($("introEnterBottom") && cfg.ctaLabel) $("introEnterBottom").textContent = cfg.ctaLabel;
  if ($("introSkip") && cfg.skipLabel) $("introSkip").textContent = cfg.skipLabel;
  if ($("introManifesto1") && cfg.manifesto1) $("introManifesto1").textContent = cfg.manifesto1;
  if ($("introManifesto2") && cfg.manifesto2) $("introManifesto2").textContent = cfg.manifesto2;
  if ($("dropHeading") && cfg.dropTitle) $("dropHeading").textContent = cfg.dropTitle;
  if ($("dropCopy") && cfg.dropCopy) $("dropCopy").textContent = cfg.dropCopy;
  renderLookbook(cfg.lookbook);
}

function initReveals() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach(el => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (en.isIntersecting) {
        en.target.classList.add("is-visible");
        io.unobserve(en.target);
      }
    }
  }, { threshold: 0.12 });
  els.forEach(el => io.observe(el));
}

function bindDropForm() {
  const form = $("dropForm");
  if (!form) return;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("dropMsg");
    const email = ($("dropEmail")?.value || "").trim();
    if (!isValidEmail(email)) {
      if (msg) msg.textContent = "Please enter a valid email address.";
      return;
    }
    if (msg) msg.textContent = "Submitting…";
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (msg) msg.textContent = data.message || "You're on the list for drop alerts.";
        form.reset();
        return;
      }
      if (msg) msg.textContent = data.error || "Could not subscribe right now.";
    } catch {
      if (msg) msg.textContent = "Network error. Please try again.";
    }
  });
}

function initScrollMotion() {
  const bar = $("introScrollProg");
  if (!bar || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ticking = false;
  const update = () => {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / max));
    bar.style.transform = `scaleX(${ratio})`;
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

async function boot() {
  bindEnterLinks();
  bindDropForm();
  renderLookbook(DEFAULT_INTRO.lookbook);
  initReveals();
  initScrollMotion();
  trackIntro("intro_view");

  try {
    const res = await fetch("/api/products");
    if (!res.ok) return;
    const data = await res.json();
    const intro = data?.settings?.intro;
    const sp = new URLSearchParams(location.search);
    if (intro && intro.enabled === false && sp.get("intro") !== "1") {
      location.replace("/shop");
      return;
    }
    applyIntroSettings(intro);
    renderMoods(Array.isArray(data.items) ? data.items : []);
    initReveals();
  } catch {}
}

boot();
