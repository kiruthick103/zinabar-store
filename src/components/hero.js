/**
 * Full-bleed editorial hero, round category circles (hiding empty categories),
 * brand marquee strip, and conditional editorial sections (split banner, New drops,
 * Under ₹999 strip, Limited drop banner — each hidden when no real products match).
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc, rs } from "/shared/format.js";
import { $, state, totalStock } from "../lib/state.js";
import { productCard } from "./product-card.js";

const CAT_SHORT = { "Oversized Tees": "Tees" };
let slideIdx = 0;

export function buildHero(browseFn) {
  const slides = [
    {
      img: "/collections/hero.jpg",
      title: "Last season’s best.<br>At surplus prices.",
      sub: "Curated streetwear surplus in India. Real inventory updated directly as drops arrive.",
      cta: "Shop now",
      action: () => browseFn({})
    }
  ];
  const heroSlides = $("heroSlides");
  const heroDots = $("heroDots");
  if (!heroSlides || !heroDots) return;
  heroSlides.innerHTML = slides.map((s, i) =>
    `<div class="slide ${i === 0 ? "active" : ""}" style="background-image:url('${s.img}')"><div class="slide-inner"><div class="slide-body"><h1>${s.title}</h1><p>${s.sub}</p><button type="button" class="cta" data-slide-cta="${i}">${s.cta}</button></div></div></div>`
  ).join("");
  heroDots.innerHTML = slides.length > 1
    ? slides.map((_, i) => `<button type="button" class="dot" aria-label="Slide ${i + 1}" aria-current="${i === 0}" onclick="setSlide(${i})"></button>`).join("")
    : "";
  heroSlides.querySelectorAll("[data-slide-cta]").forEach(btn => {
    btn.onclick = () => slides[+btn.dataset.slideCta]?.action();
  });
  document.querySelectorAll(".hero-arrow").forEach(a => { a.hidden = slides.length <= 1; });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && slides.length > 1) {
    setInterval(() => stepSlide(1), 6500);
  }
}

export function setSlide(i) {
  const slidesEl = $("heroSlides");
  const dotsEl = $("heroDots");
  if (!slidesEl || !dotsEl) return;
  const total = slidesEl.querySelectorAll(".slide").length || 1;
  slideIdx = (i + total) % total;
  slidesEl.querySelectorAll(".slide").forEach((el, idx) => el.classList.toggle("active", idx === slideIdx));
  dotsEl.querySelectorAll(".dot").forEach((el, idx) => el.setAttribute("aria-current", String(idx === slideIdx)));
}

export function stepSlide(d) {
  setSlide(slideIdx + d);
}

export function scrollCats(d) {
  $("catCircles")?.scrollBy({ left: d * 280, behavior: "smooth" });
}

export function renderCatTiles() {
  const nonEmptyCats = state.CATS.filter(
    c => !state.HIDDEN_CATS.includes(c) && state.items.some(p => p.cat === c)
  );
  const sec = $("categories-section");
  const el = $("catCircles");
  if (el) {
    if (sec) sec.hidden = nonEmptyCats.length === 0;
    const activeCat = $("fc")?.value || "";
    el.innerHTML = nonEmptyCats.map(c => {
      const label = CAT_SHORT[c] || c;
      const active = activeCat === c;
      const realProdImg = state.items.find(p => p.cat === c && p.imgs?.[0])?.imgs?.[0];
      const imgSrc = asset(realProdImg || CAT_IMG[c] || "collections/hero.jpg");
      return `<button type="button" class="cat-circle-btn" aria-pressed="${active}" data-cat="${esc(c)}" onclick="browse({cat:this.dataset.cat})">
        <div class="cat-circle-img">
          <img loading="lazy" decoding="async" width="192" height="192" src="${esc(imgSrc)}" alt="${esc(c)}">
        </div>
        <span>${esc(label)}</span>
      </button>`;
    }).join("");
  }
  renderMarquee();
}

export function renderMarquee() {
  const mq = $("marqueeStrip");
  if (!mq) return;
  const tagline = state.SETTINGS.tagline || "Last season’s best. At surplus prices.";
  const storeName = state.SETTINGS.storeName || "Zinabar";
  const phrases = [
    tagline,
    `${storeName} India`,
    state.SETTINGS.freeShipMin > 0 ? `Free standard delivery above ${rs(state.SETTINGS.freeShipMin)}` : "Curated streetwear surplus"
  ];
  const chunk = phrases.map(t => `<span>${esc(t)}</span><span class="marquee-sep" aria-hidden="true">✦</span>`).join("");
  mq.innerHTML = `<div class="marquee-track">${chunk}${chunk}<span aria-hidden="true" style="display:inline-flex;gap:48px;align-items:center">${chunk}${chunk}</span></div>`;
}

export function renderEditorialSections(newest = []) {
  const root = $("editorialSections");
  if (!root) return;
  const all = Array.isArray(newest) && newest.length ? newest : state.items;
  if (!all.length) {
    root.innerHTML = "";
    return;
  }

  const parts = [];

  // 1. Split banner (image + text) anchored to real catalog inventory
  const featProd = all.find(p => p.trend && p.imgs?.[0]) || all.find(p => p.imgs?.[0]) || all[0];
  if (featProd) {
    const img = asset(featProd.imgs?.[0] || CAT_IMG[featProd.cat] || "collections/hero.jpg");
    parts.push(`<section class="home-sec reveal" aria-label="Editorial feature">
      <div class="split-banner">
        <div class="split-banner-media">
          <img loading="lazy" decoding="async" width="900" height="700" src="${esc(img)}" alt="${esc(featProd.name)}">
        </div>
        <div class="split-banner-body">
          <h2>End-of-line curation</h2>
          <p>${esc(featProd.desc || "Every piece in our archive is real surplus stock, inspected and ready to ship across India.")}</p>
          <a class="cta" style="text-decoration:none;display:inline-flex;align-items:center" href="/product/${featProd.id}" onclick="openProduct(${featProd.id},event)">Explore piece</a>
        </div>
      </div>
    </section>`);
  }

  // 2. New drops row (large cards) — only shown when real drop products exist
  const newDrops = all.filter(p => p.drop).slice(0, 6);
  if (newDrops.length) {
    parts.push(`<section class="home-sec reveal" aria-label="New drops">
      <div class="sec-head">
        <h2>New drops</h2>
        <button type="button" class="link-btn" onclick="browse({drop:true,sort:'new'})">View all drops</button>
      </div>
      <div class="grid large-grid">${newDrops.map(productCard).join("")}</div>
    </section>`);
  }

  // 3. Under ₹999 strip — only shown when matching products exist
  const u999 = all.filter(p => Number(p.price) < 999).slice(0, 4);
  if (u999.length) {
    parts.push(`<section class="u999-strip reveal" aria-label="Under ₹999">
      <div class="container">
        <div class="sec-head">
          <h2>Under ₹999</h2>
          <button type="button" class="link-btn" onclick="browse({max:999})">Shop under ₹999</button>
        </div>
        <div class="grid">${u999.map(productCard).join("")}</div>
      </div>
    </section>`);
  }

  // 4. Full-width Limited drop banner — only shown for real low-stock or badged limited items
  const limited = all.find(p => {
    const t = totalStock(p);
    const lim = Number.isFinite(Number(p.lowStockThreshold)) ? Number(p.lowStockThreshold) : 3;
    const hasBadge = (p.badge || "").toLowerCase().includes("limited");
    return t > 0 && (hasBadge || t <= lim);
  });
  if (limited) {
    const bg = asset(limited.imgs?.[0] || CAT_IMG[limited.cat] || "collections/hero.jpg");
    parts.push(`<section class="limited-banner reveal" style="background-image:url('${esc(bg)}')" aria-label="Limited drop">
      <div class="limited-banner-inner">
        <div class="limited-banner-body">
          <h2>Limited drop</h2>
          <p>Only ${totalStock(limited)} left in stock for ${esc(limited.name)}. Once sold out, this batch will not restock.</p>
          <a class="cta" style="text-decoration:none;display:inline-flex;align-items:center" href="/product/${limited.id}" onclick="openProduct(${limited.id},event)">View item</a>
        </div>
      </div>
    </section>`);
  }

  root.innerHTML = parts.join("");
}
