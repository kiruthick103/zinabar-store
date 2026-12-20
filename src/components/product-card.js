/**
 * Product card renderer and shared image tag helper.
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc, rs, titleCase } from "/shared/format.js";
import { offPct, productHref, state, totalStock } from "../lib/state.js";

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
      <button type="button" class="wish-btn" onclick="like(${p.id})" aria-pressed="${saved}" aria-label="${saved ? "Remove from wishlist" : "Save to wishlist"}">${saved ? "♥" : "♡"}</button>
      <a class="pic" href="${href}" onclick="openProduct(${p.id},event)" aria-label="Open ${esc(p.name)} page">
        ${imgTag(img1, "img-1", p.name, fb)}
        ${imgTag(img2, "img-2", `${p.name} alternate view`, fb)}
      </a>
      <button type="button" class="qv-btn" onclick="event.stopPropagation();openQuickView(${p.id})">${soldOut ? "View" : "+ Quick add"}</button>
    </div>
    <div class="card-body">
      <a class="card-title" href="${href}" onclick="openProduct(${p.id},event)">${esc(titleCase(p.name))}</a>
      <div class="card-price"><b>${rs(p.price)}</b><s>${rs(p.mrp)}</s></div>
    </div>
  </article>`;
}
