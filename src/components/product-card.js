/**
 * Editorial product card: 4:5 image with hover alternate view, Bladge name,
 * Inter price/strike-through/small red discount tag, thin-line heart, and slide-up Quick add.
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc, rs, titleCase } from "/shared/format.js";
import { offPct, productHref, state, totalStock } from "../lib/state.js";

const HEART_SVG = saved => `<svg viewBox="0 0 24 24" width="18" height="18" fill="${saved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7-4.6-9-8.8C1.5 8.5 3.6 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.4 0 5.5 3.5 4 6.7-2 4.2-9 8.8-9 8.8Z"/></svg>`;

export function imgTag(src, cls, alt, fb) {
  return `<img class="${cls}" loading="lazy" decoding="async" width="700" height="875" src="${esc(src)}" alt="${esc(alt)}" onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='${esc(fb)}'}">`;
}

export function productCard(p) {
  const saved = state.wish.includes(p.id);
  const qtyTotal = totalStock(p);
  const soldOut = qtyTotal === 0;
  const lowLim = Number.isFinite(Number(p.lowStockThreshold)) ? Number(p.lowStockThreshold) : 3;
  const isLow = !soldOut && qtyTotal <= lowLim;
  const fb = asset(p.fallback || CAT_IMG[p.cat] || "collections/hero.jpg");
  const img1 = asset(p.imgs?.[0]) || fb;
  const img2 = asset(p.imgs?.[1]) || img1;
  const disc = offPct(p);
  const href = productHref(p.id);

  return `<article class="card" data-pid="${p.id}">
    <div class="card-media">
      <div class="badges">
        ${soldOut ? `<span class="badge sold">Sold out</span>` : (disc > 0 ? `<span class="badge">-${disc}%</span>` : "")}
        ${isLow ? `<span class="badge low">Low stock</span>` : ""}
      </div>
      <button type="button" class="wish-btn" onclick="like(${p.id})" aria-pressed="${saved}" aria-label="${saved ? "Remove from wishlist" : "Save to wishlist"}">${HEART_SVG(saved)}</button>
      <a class="pic" href="${href}" onclick="openProduct(${p.id},event)" aria-label="Open ${esc(titleCase(p.name))} page">
        ${imgTag(img1, "img-1", titleCase(p.name), fb)}
        ${imgTag(img2, "img-2", `${titleCase(p.name)} alternate view`, fb)}
      </a>
      <button type="button" class="qv-btn" onclick="event.stopPropagation();openQuickView(${p.id})">${soldOut ? "View" : "Quick add"}</button>
    </div>
    <div class="card-body">
      <a class="card-title" href="${href}" onclick="openProduct(${p.id},event)">${esc(titleCase(p.name))}</a>
      <div class="card-price">
        <b>${rs(p.price)}</b>
        ${p.mrp > p.price ? `<s>${rs(p.mrp)}</s>` : ""}
        ${disc > 0 ? `<span class="card-disc">-${disc}%</span>` : ""}
      </div>
    </div>
  </article>`;
}
