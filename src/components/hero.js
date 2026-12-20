/**
 * Brand-matched hero with faint rose-window watermark (<6% opacity) & lancet emblem,
 * COLLECTIONS circular photos, promo banners, and compact New arrivals / Deals / Under ₹999 buttons.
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
      sub: "Curated streetwear surplus in India. Real inventory updated directly as drops arrive.",
      cta: "Shop now",
      action: () => browseFn({})
    }
  ];
  const heroSlides = $("heroSlides");
  if (!heroSlides) return;
  heroSlides.innerHTML = slides.map((s, i) =>
    `<div class="slide ${i === 0 ? "active" : ""}">
      <div class="slide-body">
        <span class="hero-eyebrow">Surplus · Streetwear · India</span>
        <h1>${s.title}</h1>
        <p>${s.sub}</p>
        <div class="row">
          <button type="button" class="cta" data-slide-cta="${i}">${s.cta}</button>
          <a class="btn-outline" style="text-decoration:none;display:inline-flex;align-items:center" href="/about" onclick="openPage('about',event)">Our story</a>
        </div>
      </div>
      <div class="hero-emblem" aria-hidden="true">
        <img src="/brand/zinabar-icon.png" width="148" height="148" alt="ZINABAR rose-window emblem" decoding="async">
        <div class="hero-emblem-word">Zinabar</div>
        <div class="hero-emblem-tag">Surplus · Streetwear · India</div>
      </div>
    </div>`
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
  const newList = all.slice(0, 8);
  const dealList = [...all].filter(p => offPct(p) > 0).sort((a, b) => offPct(b) - offPct(a)).slice(0, 8);
  const u999List = all.filter(p => Number(p.price) < 999).slice(0, 8);
  const doBrowse = browseFn || window.browse;

  const defs = [
    newList.length ? { key: "new", label: "New arrivals", count: newList.length, list: newList, viewAction: () => { state.activeQuick = ""; doBrowse?.({ sort: "new" }); } } : null,
    dealList.length ? { key: "deals", label: "Deals", count: dealList.length, list: dealList, viewAction: () => { state.activeQuick = ""; doBrowse?.({ sort: "off" }); } } : null,
    u999List.length ? { key: "u999", label: "Under ₹999", count: u999List.length, list: u999List, viewAction: () => { state.activeQuick = ""; doBrowse?.({ max: 999 }); } } : null
  ].filter(Boolean);

  sec.hidden = defs.length === 0;
  btns.innerHTML = defs.map(d =>
    `<button type="button" class="quick-btn" aria-expanded="${state.activeQuick === d.key}" onclick="toggleQuick('${d.key}')"><span>${esc(d.label)}</span><span class="quick-cnt">(${d.count})</span></button>`
  ).join("");

  const activeDef = defs.find(d => d.key === state.activeQuick);
  panel.hidden = !activeDef;
  if (activeDef) {
    $("quickPanelTitle").textContent = activeDef.label;
    $("quickPanelGrid").innerHTML = activeDef.list.map(productCard).join("");
    $("quickViewAllBtn").onclick = activeDef.viewAction;
  }
}
