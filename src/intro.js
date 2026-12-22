/**
 * ZINABAR editorial intro page controller.
 * - Lookbook renders ONLY when >= 3 real photos exist (hidden otherwise).
 * - Shop by mood hides tiles with 0 published products.
 * - Trust strip, footer contact & social icons come strictly from admin settings.
 * - Drop signup supports double opt-in & clear error/success messages.
 * - Analytics fires ONLY after cookie consent is accepted.
 */
import { DEFAULT_INTRO } from "/shared/catalog-meta.js";
import { asset, esc, rs } from "/shared/format.js";
import { isValidEmail } from "/shared/validation.js";

const $ = id => document.getElementById(id);

const SOCIAL_ICONS = {
  instagram: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>`,
  x: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/></svg>`
};

function getConsent() {
  try { return localStorage.getItem("zn_consent") || ""; } catch { return ""; }
}

function setConsent(val) {
  try { localStorage.setItem("zn_consent", val); } catch {}
  const bar = $("introConsent");
  if (bar) bar.hidden = true;
  if (val === "accepted") trackIntro("intro_view");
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

function trackIntro(type, extra = {}) {
  if (getConsent() !== "accepted") return;
  try {
    const payload = JSON.stringify({
      type,
      sid: getSid(),
      page: "/",
      consent: true,
      ...extra
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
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

function bindConsentUi() {
  const bar = $("introConsent");
  const prefBtn = $("cookiePrefBtn");
  if (prefBtn && bar) {
    prefBtn.addEventListener("click", () => { bar.hidden = false; });
  }
  $("consentAccept")?.addEventListener("click", () => setConsent("accepted"));
  $("consentEssential")?.addEventListener("click", () => setConsent("essential"));
  if (!getConsent() && bar) bar.hidden = false;
}

function bindActionTracking() {
  ["introEnterTop", "introEnterBottom"].forEach(id => {
    $(id)?.addEventListener("click", () => trackIntro("intro_enter"));
  });
  $("introSkip")?.addEventListener("click", () => trackIntro("intro_skip"));
}

function renderTrustStrip(settings = {}) {
  const sec = $("trustStrip");
  const host = $("trustItems");
  if (!sec || !host) return;
  const items = [];
  if (Number.isFinite(Number(settings.freeShipMin)) && Number(settings.freeShipMin) > 0) {
    items.push(`Free delivery above ${rs(Number(settings.freeShipMin))}`);
  }
  if (Number.isFinite(Number(settings.returnWindowDays)) && Number(settings.returnWindowDays) > 0) {
    items.push(`${Math.round(Number(settings.returnWindowDays))}-day easy returns`);
  }
  if (settings.codEnabled === true) {
    items.push("Cash on Delivery available");
  } else if (settings.codEnabled === false) {
    items.push("Prepaid online checkout");
  }
  if (!items.length) {
    sec.hidden = true;
    return;
  }
  sec.hidden = false;
  host.innerHTML = items.map(txt =>
    `<span class="trust-item"><span class="trust-dot" aria-hidden="true">✦</span><span>${esc(txt)}</span></span>`
  ).join("");
}

function renderFooterMeta(settings = {}) {
  const cRow = $("ftContactRow");
  if (cRow) {
    const parts = [];
    if (settings.supportPhone?.trim()) {
      const ph = settings.supportPhone.trim();
      parts.push(`<a href="tel:${esc(ph.replace(/\s+/g, ""))}">${esc(ph)}</a>`);
    }
    if (settings.supportEmail?.trim()) {
      const em = settings.supportEmail.trim();
      parts.push(`<a href="mailto:${esc(em)}">${esc(em)}</a>`);
    }
    cRow.hidden = parts.length === 0;
    cRow.innerHTML = parts.join("");
  }

  const sRow = $("ftSocialRow");
  if (sRow) {
    const links = [
      ["Instagram", settings.instagramUrl, SOCIAL_ICONS.instagram],
      ["X / Twitter", settings.xUrl, SOCIAL_ICONS.x],
      ["YouTube", settings.youtubeUrl, SOCIAL_ICONS.youtube]
    ].filter(([, url]) => Boolean(url && String(url).trim()));
    sRow.hidden = links.length === 0;
    sRow.innerHTML = links.map(([label, url, svg]) =>
      `<a href="${esc(String(url).trim())}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}">${svg}</a>`
    ).join("");
  }
}

let baseLookbook5 = [];
let lookbookItems = [];
let lookbookProducts = [];
let activeLbFilter = "all";

const EXTRA_LOOKBOOK = [
  { image: "/collections/lb-08-avenue-overshirt.jpg", caption: "Avenue overshirt", link: "/shop/shirts", row: "lead", span: "span-5", tag: "outerwear" },
  { image: "/collections/lb-05-plaza-duo.jpg", caption: "Plaza workwear duo", link: "/shop/jackets", row: "lead", span: "span-4", tag: "outerwear" },
  { image: "/collections/lb-06-brutalist-parka.jpg", caption: "Brutalist tech parka", link: "/shop/cargos", row: "lead", span: "span-3", tag: "tech" },
  { image: "/collections/lb-01-cobblestone-trench.jpg", caption: "Cobblestone trench", link: "/shop/jackets", row: "bottom", tag: "outerwear" },
  { image: "/collections/lb-02-suede-overshirt.jpg", caption: "Suede overshirt", link: "/shop/shirts", row: "bottom", tag: "outerwear" },
  { image: "/collections/lb-03-rooftop-utility.jpg", caption: "Rooftop utility", link: "/shop/cargos", row: "bottom", tag: "tech" },
  { image: "/collections/lb-07-barn-jacket.jpg", caption: "Barn jacket", link: "/shop/jackets", row: "bottom", tag: "outerwear" },
  { image: "/collections/lb-10-rain-wool-coat.jpg", caption: "Rain wool coat", link: "/shop/jackets", row: "bottom", tag: "outerwear" },
  { image: "/collections/lb-04-slate-hoodie.jpg", caption: "Slate hoodie & denim", link: "/shop/hoodies", row: "archive", tag: "denim" },
  { image: "/collections/lb-09-warehouse-zip.jpg", caption: "Warehouse zip hoodie", link: "/shop/hoodies", row: "archive", tag: "outerwear" }
];

function tagForLookbook(item) {
  if (item?.tag) return item.tag;
  const txt = `${item?.caption || ""} ${item?.link || ""}`.toLowerCase();
  if (/cargo|tech|utility|parka/.test(txt)) return "tech";
  if (/denim|jean|bootcut|baggy/.test(txt)) return "denim";
  if (/jacket|hoodie|shirt|outer|layer|sweat|coat|trench/.test(txt)) return "outerwear";
  return "all";
}

function closeLookSheet() {
  const sheet = $("lbSheet");
  const back = $("lbBackdrop");
  if (sheet) sheet.hidden = true;
  if (back) back.hidden = true;
}

function openLookSheet(item, idx, total) {
  const sheet = $("lbSheet");
  const back = $("lbBackdrop");
  const body = $("lbSheetBody");
  if (!sheet || !back || !body) return;
  const link = String(item.link || "/shop").trim() || "/shop";
  const safeLink = link.startsWith("/") || /^https?:\/\//i.test(link) ? link : "/shop";
  const caption = String(item.caption || "Explore drop").trim();
  const img = String(item.image).trim();
  const safeImg = img.startsWith("http") || img.startsWith("/") ? img : asset(img);

  const catSlug = (safeLink.match(/^\/shop\/([^/?#]+)/)?.[1] || "").toLowerCase();
  const matches = lookbookProducts.filter(p => {
    const pSlug = String(p.cat || "").toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return catSlug && pSlug === catSlug;
  });
  const showProds = matches.length ? matches.slice(0, 4) : lookbookProducts.slice(0, 4);

  if ($("lbSheetIdx")) $("lbSheetIdx").textContent = `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  if ($("lbSheetTitle")) $("lbSheetTitle").textContent = caption;

  body.innerHTML = `
    <img class="lb-sheet-photo" src="${esc(safeImg)}" alt="${esc(caption)}" width="396" height="528" decoding="async">
    <p class="lb-eyebrow">${matches.length ? "In this look" : "Featured in store"}</p>
    <div class="lb-prod-list">
      ${showProds.length ? showProds.map(p => {
        const pImg = p.imgs?.[0] ? (p.imgs[0].startsWith("http") || p.imgs[0].startsWith("/") ? p.imgs[0] : asset(p.imgs[0])) : "/brand/zinabar-icon.png";
        const sz = Object.entries(p.sizes || {}).filter(([, n]) => n > 0).map(([k]) => k).join(" · ");
        return `<a class="lb-prod-item" href="/product/${p.id}">
          <img src="${esc(pImg)}" alt="${esc(p.name)}" width="56" height="74" loading="lazy">
          <div class="lb-prod-meta">
            <b>${esc(p.name)}</b>
            <span>${rs(p.price)}${sz ? " · " + esc(sz) : ""}</span>
          </div>
        </a>`;
      }).join("") : `<p class="lb-prod-meta">No published pieces in this collection yet. Explore all drops below.</p>`}
    </div>
    <a class="btn-enter" style="width:100%" href="${esc(safeLink)}">Shop this collection →</a>
  `;

  back.hidden = false;
  sheet.hidden = false;
  $("lbSheetClose")?.focus();
}

function lbCardHtml(item, globalIdx, total, delayIdx, extraClass = "") {
  const caption = String(item.caption || "Explore drop").trim();
  const img = String(item.image).trim();
  const safeImg = img.startsWith("http") || img.startsWith("/") ? img : asset(img);
  const numLabel = `${String(globalIdx + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`;
  return `<button type="button" class="arch-card reveal ${extraClass}" data-lb-idx="${globalIdx}" style="transition-delay:${Math.min(delayIdx, 5) * 45}ms" aria-label="Shop look: ${esc(caption)}">
    <div class="arch-frame">
      <img src="${esc(safeImg)}" alt="${esc(caption)}" width="600" height="800" loading="lazy" decoding="async">
      <span class="lb-badge">${esc(numLabel)}</span>
      <img class="lb-mark" src="/brand/zinabar-icon.png" width="24" height="24" alt="" aria-hidden="true" loading="lazy">
    </div>
    <div class="lb-meta">
      <h3 class="arch-caption" title="${esc(caption)}">${esc(caption)}</h3>
      <span class="arch-cta">Explore →</span>
    </div>
  </button>`;
}

function renderLookbook(list) {
  const sec = $("lookbook");
  const grid = $("lookbookGrid");
  if (!sec || !grid) return;
  const base5 = (Array.isArray(list) ? list : [])
    .filter(item => item && String(item.image || "").trim().length > 0)
    .slice(0, 5);
  baseLookbook5 = base5;

  if (base5.length < 3) {
    sec.hidden = true;
    grid.innerHTML = "";
    return;
  }

  const rowLead = EXTRA_LOOKBOOK.filter(x => x.row === "lead");
  const rowBottom = EXTRA_LOOKBOOK.filter(x => x.row === "bottom");
  const rowArchive = EXTRA_LOOKBOOK.filter(x => x.row === "archive");
  lookbookItems = [...rowLead, ...base5, ...rowBottom, ...rowArchive];
  const total = lookbookItems.length;
  sec.hidden = false;

  if (activeLbFilter === "all") {
    grid.className = "lookbook-rows";
    const leadHtml = rowLead.map((it, i) => lbCardHtml(it, lookbookItems.indexOf(it), total, i, it.span || "")).join("");
    const midHtml = base5.map((it, i) => lbCardHtml(it, lookbookItems.indexOf(it), total, i)).join("");
    const botHtml = rowBottom.map((it, i) => lbCardHtml(it, lookbookItems.indexOf(it), total, i)).join("");
    grid.innerHTML = `<div class="lb-row-lead">${leadHtml}</div><div class="lb-row-5">${midHtml}</div><div class="lb-row-5">${botHtml}</div>`;
  } else {
    grid.className = "lookbook-grid is-filtered";
    const filtered = lookbookItems.filter(it => tagForLookbook(it) === activeLbFilter);
    const shown = filtered.length ? filtered : lookbookItems;
    grid.innerHTML = shown.map((it, i) => lbCardHtml(it, lookbookItems.indexOf(it), total, i)).join("");
  }

  grid.querySelectorAll("[data-lb-idx]").forEach(btn => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.lbIdx);
      if (lookbookItems[i]) openLookSheet(lookbookItems[i], i, total);
    });
  });
}

function bindLookbookControls() {
  document.querySelectorAll("[data-lb-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeLbFilter = btn.dataset.lbFilter || "all";
      document.querySelectorAll("[data-lb-filter]").forEach(b => b.classList.toggle("is-active", b === btn));
      renderLookbook(baseLookbook5);
      initReveals();
    });
  });
  $("lbSheetClose")?.addEventListener("click", closeLookSheet);
  $("lbBackdrop")?.addEventListener("click", closeLookSheet);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeLookSheet();
  });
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
    <a class="mood-tile reveal" href="${esc(m.href)}" data-mood="${esc(m.label)}">
      <div class="mood-arch">
        ${m.img
          ? `<img src="${esc(m.img)}" alt="${esc(m.label)} surplus collection" width="148" height="184" loading="lazy" decoding="async">`
          : `<img src="/brand/zinabar-icon.png" width="48" height="48" alt="" loading="lazy" style="width:48px;height:48px;opacity:0.25">`
        }
      </div>
      <span class="mood-label">${esc(m.label)}</span>
      <span class="mood-count">${m.count} ${m.count === 1 ? "piece" : "pieces"}</span>
    </a>
  `).join("");

  grid.querySelectorAll("[data-mood]").forEach(tile => {
    tile.addEventListener("click", () => {
      trackIntro("intro_mood_click", { cat: tile.dataset.mood || "" });
    });
  });
}

function applyIntroSettings(intro) {
  const cfg = { ...DEFAULT_INTRO, ...(intro || {}) };
  if ($("introHeadline") && cfg.headline) $("introHeadline").textContent = cfg.headline;
  if ($("introSubline") && cfg.subline) $("introSubline").textContent = cfg.subline;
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

function bindDropForm() {
  const form = $("dropForm");
  if (!form) return;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("dropMsg");
    const btn = $("dropSubmitBtn");
    const email = ($("dropEmail")?.value || "").trim();
    if (!isValidEmail(email)) {
      if (msg) {
        msg.classList.remove("ok");
        msg.textContent = "Please enter a valid email address.";
      }
      return;
    }
    if (btn) btn.disabled = true;
    if (msg) {
      msg.classList.remove("ok");
      msg.textContent = "Sending confirmation…";
    }
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, doubleOptIn: true })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        trackIntro("intro_drop_signup");
        if (msg) {
          msg.classList.add("ok");
          msg.textContent = data.message || "Check your inbox to confirm your drop alert signup.";
        }
        form.reset();
        return;
      }
      if (msg) {
        msg.classList.remove("ok");
        msg.textContent = data.error || "Could not subscribe right now.";
      }
    } catch {
      if (msg) {
        msg.classList.remove("ok");
        msg.textContent = "Network error. Please try again.";
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

async function boot() {
  bindConsentUi();
  bindActionTracking();
  bindDropForm();
  bindLookbookControls();
  initReveals();
  initScrollMotion();
  trackIntro("intro_view");

  // Hydrate immediately from session cache (60s SWR) before refreshing
  try {
    const raw = sessionStorage.getItem("zn_catalog_cache");
    if (raw) {
      const cached = JSON.parse(raw);
      if (cached?.data && Date.now() - Number(cached.ts || 0) < 60000) {
        const s = cached.data.settings || {};
        lookbookProducts = Array.isArray(cached.data.items) ? cached.data.items : [];
        applyIntroSettings(s.intro);
        renderTrustStrip(s);
        renderFooterMeta(s);
        renderMoods(lookbookProducts);
        initReveals();
      }
    }
  } catch {}

  try {
    const res = await fetch("/api/products");
    if (!res.ok) return;
    const data = await res.json();
    try { sessionStorage.setItem("zn_catalog_cache", JSON.stringify({ ts: Date.now(), data })); } catch {}
    const settings = data?.settings || {};
    lookbookProducts = Array.isArray(data.items) ? data.items : [];
    applyIntroSettings(settings.intro);
    renderTrustStrip(settings);
    renderFooterMeta(settings);
    renderMoods(lookbookProducts);
    initReveals();
  } catch {}
}

boot();
