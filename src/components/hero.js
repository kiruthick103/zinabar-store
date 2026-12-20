/**
 * Rounded hero slider, round category circles (with "Coming soon" for empty categories),
 * and compact quick-collection pill buttons (New arrivals, Deals, Under ₹999).
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc } from "/shared/format.js";
import { $, offPct, state } from "../lib/state.js";
import { productCard } from "./product-card.js";

const CAT_SHORT = { "Oversized Tees": "Tees" };
let slideIdx = 0;
let activeQuick = "";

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
    `<div class="slide ${i === 0 ? "active" : ""}" style="background-image:url('${s.img}')"><div class="slide-body"><h1>${s.title}</h1><p>${s.sub}</p><button type="button" class="cta" data-slide-cta="${i}">${s.cta}</button></div></div>`
  ).join("");
  heroDots.innerHTML = slides.map((_, i) =>
    `<button type="button" class="dot" aria-label="Slide ${i + 1}" aria-current="${i === 0}" onclick="setSlide(${i})"></button>`
  ).join("");
  heroSlides.querySelectorAll("[data-slide-cta]").forEach(btn => {
    btn.onclick = () => slides[+btn.dataset.slideCta]?.action();
  });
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
  const cats = state.CATS.filter(c => !state.HIDDEN_CATS.includes(c));
  const el = $("catCircles");
  if (!el) return;
  const activeCat = $("fc")?.value || "";
  el.innerHTML = cats.map(c => {
    const count = state.items.filter(p => p.cat === c).length;
    const isEmpty = count === 0;
    const label = CAT_SHORT[c] || c;
    const active = activeCat === c;
    const imgSrc = asset(CAT_IMG[c] || "collections/hero.jpg");
    return `<button type="button" class="cat-circle-btn ${isEmpty ? "is-empty" : ""}" aria-pressed="${active}" data-cat="${esc(c)}" onclick="browse({cat:this.dataset.cat})">
      <div class="cat-circle-img">
        <img loading="lazy" decoding="async" width="160" height="160" src="${esc(imgSrc)}" alt="${esc(c)}">
      </div>
      <span>${esc(label)}${isEmpty ? '<span class="cat-soon">Coming soon</span>' : ""}</span>
    </button>`;
  }).join("");
}

export function toggleQuick(key) {
  activeQuick = activeQuick === key ? "" : key;
  renderQuickCollections();
}

export function renderQuickCollections(browseFn) {
  const sec = $("quick-collections");
  const btns = $("quickBtns");
  const panel = $("quickPanel");
  if (!sec || !btns || !panel) return;
  const all = [...state.items].sort((a, b) => b.id - a.id);
  const newList = all.slice(0, 8);
  const dealList = [...all].filter(p => offPct(p) > 0).sort((a, b) => offPct(b) - offPct(a)).slice(0, 8);
  const u999List = all.filter(p => Number(p.price) < 999).slice(0, 8);
  const doBrowse = browseFn || window.browse;

  const quickDefs = [
    newList.length ? {
      key: "new", label: "New arrivals", count: newList.length, list: newList,
      viewAction: () => { toggleQuick(""); doBrowse?.({ sort: "new" }); },
      icon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m12 3 2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z"/></svg>'
    } : null,
    dealList.length ? {
      key: "deals", label: "Deals", count: dealList.length, list: dealList,
      viewAction: () => { toggleQuick(""); doBrowse?.({ sort: "off" }); },
      icon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none"/></svg>'
    } : null,
    u999List.length ? {
      key: "u999", label: "Under ₹999", count: u999List.length, list: u999List,
      viewAction: () => { toggleQuick(""); doBrowse?.({ max: 999 }); },
      icon: '<span style="font-weight:700;font-size:14px">₹</span>'
    } : null
  ].filter(Boolean);

  sec.hidden = quickDefs.length === 0;
  btns.innerHTML = quickDefs.map(d =>
    `<button type="button" class="quick-btn" aria-expanded="${activeQuick === d.key}" onclick="toggleQuick('${d.key}')"><span class="quick-ico">${d.icon}</span><span class="quick-lbl">${esc(d.label)}</span><span class="quick-cnt">${d.count}</span></button>`
  ).join("");

  const activeDef = quickDefs.find(d => d.key === activeQuick);
  panel.hidden = !activeDef;
  if (activeDef) {
    $("quickPanelTitle").textContent = activeDef.label;
    $("quickPanelGrid").innerHTML = activeDef.list.map(productCard).join("");
    $("quickViewAllBtn").onclick = activeDef.viewAction;
  }
}
