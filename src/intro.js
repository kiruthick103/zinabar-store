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

const EDITORIAL_SPREADS = [
  {
    page: "01",
    eyebrow: "ZINABAR ARCHIVE · OUTERWEAR",
    tag: "outerwear",
    heroSrc: "/collections/lb-08-avenue-overshirt.jpg",
    heroAlt: "Avenue overshirt and dark denim editorial",
    heroCaption: "Relaxed utility layers built for city streets and Indian evenings.",
    link: "/shop/shirts",
    items: [
      { id: "sp1-a", title: "Avenue Overshirt", subtitle: "Structured Cotton · Unisex", description: "Mid-weight surplus weave with a clean boxy drape.", swatches: ["#C8BEAE", "#4A5240", "#1C1917"], cutoutSrc: "/collections/lb-02-suede-overshirt.jpg", link: "/shop/shirts", pin: { x: 50, y: 40, label: "Inspect Avenue Overshirt" } },
      { id: "sp1-b", title: "Plaza Workwear Duo", subtitle: "Heavy Canvas · Surplus", description: "Vintage-cut outerwear paired with lived-in denim.", swatches: ["#8F6843", "#1E293B", "#52524E"], cutoutSrc: "/collections/lb-05-plaza-duo.jpg", link: "/shop/jackets", pin: { x: 50, y: 66, label: "Inspect Workwear Denim" } }
    ]
  },
  {
    page: "02",
    eyebrow: "ZINABAR ARCHIVE · TECH & UTILITY",
    tag: "tech",
    heroSrc: "/collections/lb-06-brutalist-parka.jpg",
    heroAlt: "Brutalist tech parka and dark cargos editorial",
    heroCaption: "Weather-ready silhouettes stripped down to minimal surplus form.",
    link: "/shop/cargos",
    items: [
      { id: "sp2-a", title: "Brutalist Tech Parka", subtitle: "Matte Shell · Relaxed", description: "High-collar utility shell finished in charcoal surplus nylon.", swatches: ["#1F2224", "#4A5240"], cutoutSrc: "/collections/lookbook-1.jpg", link: "/shop/jackets", pin: { x: 46, y: 42, label: "Inspect Brutalist Parka" } },
      { id: "sp2-b", title: "Rooftop Utility Cargos", subtitle: "Ripstop Cotton · Wide", description: "Deep bellows pockets and articulated knee seams.", swatches: ["#BFB6A6", "#4B5343", "#14110F"], cutoutSrc: "/collections/lb-03-rooftop-utility.jpg", link: "/shop/cargos", pin: { x: 48, y: 72, label: "Inspect Utility Cargos" } }
    ]
  },
  {
    page: "03",
    eyebrow: "ZINABAR ARCHIVE · TAILORED COATS",
    tag: "outerwear",
    heroSrc: "/collections/lb-01-cobblestone-trench.jpg",
    heroAlt: "Cobblestone trench coat editorial",
    heroCaption: "Long-line surplus coats layered over everyday indigo denim.",
    link: "/shop/jackets",
    items: [
      { id: "sp3-a", title: "Cobblestone Trench", subtitle: "Distressed Finish · Long", description: "Statement full-length drape designed for effortless layering.", swatches: ["#3B332E", "#14110F"], cutoutSrc: "/collections/lb-10-rain-wool-coat.jpg", link: "/shop/jackets", pin: { x: 48, y: 38, label: "Inspect Trench Coat" } },
      { id: "sp3-b", title: "Barn Jacket", subtitle: "Brushed Twill · Boxy", description: "Contrast corduroy collar with heritage utility pockets.", swatches: ["#8D643D", "#3F473A"], cutoutSrc: "/collections/lb-07-barn-jacket.jpg", link: "/shop/jackets", pin: { x: 46, y: 66, label: "Inspect Denim & Layering" } }
    ]
  },
  {
    page: "04",
    eyebrow: "ZINABAR ARCHIVE · DENIM & FLEECE",
    tag: "denim",
    heroSrc: "/collections/lb-04-slate-hoodie.jpg",
    heroAlt: "Slate hoodie and denim editorial",
    heroCaption: "Heavyweight brushed fleece matched with raw-hem relaxed jeans.",
    link: "/shop/hoodies",
    items: [
      { id: "sp4-a", title: "Slate Heavy Hoodie", subtitle: "420 GSM Fleece · Drop Shoulder", description: "Garment-washed tonal grey hoodie for year-round wear.", swatches: ["#5B6066", "#1C1C1C", "#EDE8DC"], cutoutSrc: "/collections/lb-09-warehouse-zip.jpg", link: "/shop/hoodies", pin: { x: 49, y: 36, label: "Inspect Slate Hoodie" } },
      { id: "sp4-b", title: "Vintage Denim & Layers", subtitle: "Wide Cut · Indigo Wash", description: "Relaxed straight-to-baggy silhouette with subtle fading.", swatches: ["#2B4162", "#14110F", "#7E8C9A"], cutoutSrc: "/collections/lookbook-2.jpg", link: "/shop/baggy-jeans", pin: { x: 47, y: 64, label: "Inspect Vintage Denim" } }
    ]
  },
  {
    page: "05",
    eyebrow: "ZINABAR ARCHIVE · EVERYDAY CORE",
    tag: "outerwear",
    heroSrc: "/collections/lookbook-4.jpg",
    heroAlt: "Workwear jackets and everyday denim editorial",
    heroCaption: "Archive staples pulled straight from India's finest surplus batches.",
    link: "/shop",
    items: [
      { id: "sp5-a", title: "Overshirt & Denim", subtitle: "Washed Olive · Core Fit", description: "Clean utility shirt layered over heavyweight basics.", swatches: ["#555B4B", "#14110F"], cutoutSrc: "/collections/lookbook-3.jpg", link: "/shop/shirts", pin: { x: 50, y: 36, label: "Inspect Overshirt" } },
      { id: "sp5-b", title: "Heavyweight Hoodie", subtitle: "Washed Charcoal · Boxy", description: "Soft loopback interior with reinforced ribbing.", swatches: ["#2B2C2E", "#EAE4D7"], cutoutSrc: "/collections/lookbook-5.jpg", link: "/shop/hoodies", pin: { x: 50, y: 68, label: "Inspect Core Denim" } }
    ]
  }
];

let activePinId = null;

function setActivePin(id) {
  activePinId = id;
  document.querySelectorAll(".lb-item-card").forEach(el => {
    el.classList.toggle("is-active", el.dataset.itemId === id);
  });
  document.querySelectorAll(".lb-pin").forEach(el => {
    el.classList.toggle("is-active", el.dataset.itemId === id);
  });
}

function closeLookSheet() {
  const sheet = $("lbSheet");
  const back = $("lbBackdrop");
  if (sheet) sheet.hidden = true;
  if (back) back.hidden = true;
}

function openSpreadSheet(spread) {
  const sheet = $("lbSheet");
  const back = $("lbBackdrop");
  const body = $("lbSheetBody");
  if (!sheet || !back || !body || !spread) return;
  if ($("lbSheetIdx")) $("lbSheetIdx").textContent = `Shop Look · Page ${spread.page}`;
  if ($("lbSheetTitle")) $("lbSheetTitle").textContent = spread.eyebrow.replace("ZINABAR ARCHIVE · ", "");

  const itemsHtml = spread.items.map(it => `
    <a class="lb-prod-item" href="${esc(it.link)}">
      <img src="${esc(it.cutoutSrc)}" alt="${esc(it.title)}" width="56" height="74" loading="lazy">
      <div class="lb-prod-meta">
        <b>${esc(it.title)}</b>
        <span>${esc(it.subtitle)}</span>
      </div>
    </a>
  `).join("");

  const liveMatch = lookbookProducts.slice(0, 3).map(p => {
    const pImg = p.imgs?.[0] ? (p.imgs[0].startsWith("http") || p.imgs[0].startsWith("/") ? p.imgs[0] : asset(p.imgs[0])) : "/brand/zinabar-icon.png";
    const sz = Object.entries(p.sizes || {}).filter(([, n]) => n > 0).map(([k]) => k).join(" · ");
    return `<a class="lb-prod-item" href="/product/${p.id}">
      <img src="${esc(pImg)}" alt="${esc(p.name)}" width="56" height="74" loading="lazy">
      <div class="lb-prod-meta">
        <b>${esc(p.name)}</b>
        <span>${rs(p.price)}${sz ? " · " + esc(sz) : ""}</span>
      </div>
    </a>`;
  }).join("");

  body.innerHTML = `
    <img class="lb-sheet-photo" src="${esc(spread.heroSrc)}" alt="${esc(spread.heroAlt)}" width="396" height="528" decoding="async">
    <p class="lb-eyebrow">Featured in this spread</p>
    <div class="lb-prod-list">${itemsHtml}</div>
    ${liveMatch ? `<p class="lb-eyebrow">Live in store now</p><div class="lb-prod-list">${liveMatch}</div>` : ""}
    <a class="btn-enter" style="width:100%" href="${esc(spread.link)}">Shop this collection →</a>
  `;

  back.hidden = false;
  sheet.hidden = false;
  $("lbSheetClose")?.focus();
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

  sec.hidden = false;
  const shown = activeLbFilter === "all"
    ? EDITORIAL_SPREADS
    : EDITORIAL_SPREADS.filter(sp => sp.tag === activeLbFilter);
  const renderList = shown.length ? shown : EDITORIAL_SPREADS;
  grid.className = "lb-spreads";

  grid.innerHTML = renderList.map((sp, sIdx) => `
    <article class="lb-spread reveal">
      <div class="lb-left">
        <div>
          <p class="lb-eyebrow">${esc(sp.eyebrow)}</p>
          <div class="lb-left-items">
            ${sp.items.map(it => `
              <div class="lb-item-card" data-item-id="${esc(it.id)}">
                <img class="lb-cutout" src="${esc(it.cutoutSrc)}" alt="${esc(it.title)}" width="78" height="98" loading="lazy">
                <div class="lb-item-body">
                  <h3 class="lb-item-title">${esc(it.title)}</h3>
                  <p class="lb-item-sub">${esc(it.subtitle)}</p>
                  <p class="lb-item-desc">${esc(it.description)}</p>
                  <div class="lb-item-actions">
                    <button type="button" class="lb-shop-pill" data-open-spread="${sIdx}">Shop this item</button>
                    <div class="lb-swatches" role="group" aria-label="Colour options for ${esc(it.title)}">
                      ${it.swatches.map((hex, wi) => `<button type="button" class="lb-swatch ${wi === 0 ? "is-selected" : ""}" style="background:${esc(hex)}" aria-label="Swatch ${esc(hex)}"></button>`).join("")}
                    </div>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
        <div class="lb-left-foot">
          <span>ZINABAR ARCHIVE</span>
          <span>page ${esc(sp.page)}</span>
        </div>
      </div>
      <div class="lb-right">
        <img class="lb-hero-img" src="${esc(sp.heroSrc)}" alt="${esc(sp.heroAlt)}" width="840" height="1050" loading="lazy" decoding="async">
        ${sp.items.map(it => `
          <button type="button" class="lb-pin" data-item-id="${esc(it.id)}" data-open-spread="${sIdx}" style="left:${it.pin.x}%;top:${it.pin.y}%" aria-label="${esc(it.pin.label)}">
            <span></span>
          </button>
        `).join("")}
        <div class="lb-right-scrim">
          <p class="lb-right-cap">${esc(sp.heroCaption)}</p>
          <span class="lb-right-mark">Z · 3</span>
        </div>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".lb-item-card, .lb-pin").forEach(el => {
    const id = el.dataset.itemId;
    el.addEventListener("mouseenter", () => setActivePin(id));
    el.addEventListener("mouseleave", () => setActivePin(null));
    el.addEventListener("focusin", () => setActivePin(id));
    el.addEventListener("focusout", () => setActivePin(null));
  });
  grid.querySelectorAll("[data-open-spread]").forEach(btn => {
    btn.addEventListener("click", () => {
      const sp = renderList[Number(btn.dataset.openSpread)];
      if (sp) openSpreadSheet(sp);
    });
  });
  grid.querySelectorAll(".lb-swatches").forEach(group => {
    group.querySelectorAll(".lb-swatch").forEach(sw => {
      sw.addEventListener("click", () => {
        group.querySelectorAll(".lb-swatch").forEach(x => x.classList.remove("is-selected"));
        sw.classList.add("is-selected");
      });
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
