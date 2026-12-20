/**
 * Exact classic hero block ("LAST SEASON'S BEST. AT SURPLUS PRICES." on #F6F5F3 with red bottom border),
 * COLLECTIONS circular Korean model photos, promo banners, and quick collection buttons.
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc } from "/shared/format.js";
import { $, offPct, state } from "../lib/state.js";
import { productCard } from "./product-card.js";

let slideIdx = 0;

export function buildHero(browseFn) {
  const slides = [
    {
      title: "Last season’s best.<br>At surplus prices.",
      sub: "Premium fashion, priced as surplus.",
      cta: "Shop now",
      action: () => browseFn({})
    }
  ];
  const heroSlides = $("heroSlides");
  if (!heroSlides) return;
  heroSlides.innerHTML = slides.map((s, i) =>
    `<div class="slide ${i === 0 ? "active" : ""}"><div class="slide-body"><h1>${s.title}</h1><p>${s.sub}</p><button type="button" class="cta" data-slide-cta="${i}">${s.cta}</button></div></div>`
  ).join("");
  heroSlides.querySelectorAll("[data-slide-cta]").forEach(btn => {
    btn.onclick = () => slides[+btn.dataset.slideCta]?.action();
  });
}

export function setSlide(i) {
  const slidesEl = $("heroSlides");
  if (!slidesEl) return;
  const total = slidesEl.querySelectorAll(".slide").length || 1;
  slideIdx = (i + total) % total;
  slidesEl.querySelectorAll(".slide").forEach((el, idx) => el.classList.toggle("active", idx === slideIdx));
}

export function stepSlide(d) {
  setSlide(slideIdx + d);
}

export function scrollCats(d) {
  $("catCircles")?.scrollBy({ left: d * 260, behavior: "smooth" });
}

export function renderCatTiles() {
  const cats = state.CATS.filter(c => !state.HIDDEN_CATS.includes(c));
  const el = $("catCircles");
  if (el) {
    const activeCat = $("fc")?.value || "";
    el.innerHTML = cats.map(c => {
      const count = state.items.filter(p => p.cat === c).length;
      const isEmpty = count === 0;
      const active = activeCat === c;
      const imgSrc = asset(CAT_IMG[c] || "collections/hero.jpg");
      return `<button type="button" class="cat-circle-btn ${isEmpty ? "is-empty" : ""}" aria-pressed="${active}" data-cat="${esc(c)}" onclick="browse({cat:this.dataset.cat})">
        <div class="cat-circle-img">
          <img loading="lazy" decoding="async" width="176" height="176" src="${esc(imgSrc)}" alt="${esc(c)}">
        </div>
        <span>${esc(c)}</span>
      </button>`;
    }).join("");
  }
  const nav = $("catNav");
  if (nav) {
    nav.innerHTML = cats.map(c => `<a href="#shop" data-cat="${esc(c)}" onclick="event.preventDefault();browse({cat:this.dataset.cat})">${esc(c)}</a>`).join("");
  }
}

export function renderPromoBanners() {
  const sec = $("promoBannersSec");
  if (!sec) return;
  const active = (state.BANNERS || []).filter(b => b.active !== false && b.slot === "promo");
  sec.hidden = active.length === 0;
  sec.innerHTML = active.map(b =>
    `<div class="notice"><b>${esc(b.title)}</b>${b.subtitle ? ` — ${esc(b.subtitle)}` : ""}</div>`
  ).join("");
}

export function renderQuickCollections(newest = [], browseFn) {
  const sec = $("quick-collections");
  const btns = $("quickBtns");
  const panel = $("quickPanel");
  if (!sec || !btns || !panel) return;
  const all = newest.length ? newest : state.items;
  const dealList = [...all].filter(p => offPct(p) > 0).sort((a, b) => offPct(b) - offPct(a)).slice(0, 4);
  const newList = all.slice(0, 4);

  const railBlocks = [
    newList.length ? `<div style="margin-bottom:40px"><div class="sec-head"><h2>New arrivals</h2></div><div class="grid">${newList.map(productCard).join("")}</div></div>` : "",
    dealList.length ? `<div style="margin-bottom:16px"><div class="sec-head"><h2>Biggest discounts</h2></div><div class="grid">${dealList.map(productCard).join("")}</div></div>` : ""
  ].filter(Boolean);

  sec.hidden = railBlocks.length === 0;
  btns.innerHTML = railBlocks.length ? `<div style="width:100%">${railBlocks.join("")}</div>` : "";
  panel.hidden = true;
  if (browseFn) {
    window.browse = browseFn;
  }
}
