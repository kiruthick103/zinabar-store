/**
 * Hero slider and round category circles (hiding empty categories).
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc } from "/shared/format.js";
import { $, state } from "../lib/state.js";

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
    `<div class="slide ${i === 0 ? "active" : ""}" style="background-image:url('${s.img}')"><div class="slide-body"><h1>${s.title}</h1><p>${s.sub}</p><button type="button" class="cta" data-slide-cta="${i}">${s.cta}</button></div></div>`
  ).join("");
  heroDots.innerHTML = slides.length > 1
    ? slides.map((_, i) => `<button type="button" class="dot" aria-label="Slide ${i + 1}" aria-current="${i === 0}" onclick="setSlide(${i})"></button>`).join("")
    : "";
  heroSlides.querySelectorAll("[data-slide-cta]").forEach(btn => {
    btn.onclick = () => slides[+btn.dataset.slideCta]?.action();
  });
  const arrows = document.querySelectorAll(".hero-arrow");
  arrows.forEach(a => { a.hidden = slides.length <= 1; });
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
  if (!el) return;
  if (sec) sec.hidden = nonEmptyCats.length === 0;
  const activeCat = $("fc")?.value || "";
  el.innerHTML = nonEmptyCats.map(c => {
    const label = CAT_SHORT[c] || c;
    const active = activeCat === c;
    return `<button type="button" class="cat-circle-btn" aria-pressed="${active}" data-cat="${esc(c)}" onclick="browse({cat:this.dataset.cat})">
      <div class="cat-circle-img">
        <img loading="lazy" decoding="async" width="160" height="160" src="${asset(CAT_IMG[c] || "collections/hero.jpg")}" alt="${esc(c)}">
      </div>
      <span>${esc(label)}</span>
    </button>`;
  }).join("");
}
