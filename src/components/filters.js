/**
 * Slide-out product filters, URL synchronization, active filter chips, and catalog grid rendering.
 */
import { esc, slugify } from "/shared/format.js";
import { $, offPct, state, totalStock } from "../lib/state.js";
import { productCard } from "./product-card.js";

const matchAud = (p, a) => !a || p.audience === a || (a !== "Kids" && p.audience === "Unisex");

export function openFilters() {
  $("filterPanel")?.classList.add("open");
  $("filterBackdrop")?.classList.add("open");
}

export function closeFilters() {
  $("filterPanel")?.classList.remove("open");
  $("filterBackdrop")?.classList.remove("open");
}

export function syncBrowseUrl(cat, subcat) {
  if (location.protocol === "file:") return;
  let next = "/shop";
  if (cat && subcat) next = `/shop/${slugify(cat)}/${slugify(subcat)}`;
  else if (cat) next = `/shop/${slugify(cat)}`;
  if (location.pathname !== next || location.hash) history.pushState({}, "", next);
}

export function populateSubSelect(catVal) {
  const fsub = $("fsub");
  if (!fsub) return;
  const prev = fsub.value;
  const subCounts = {};
  const source = catVal ? state.items.filter(p => p.cat === catVal) : state.items;
  for (const p of source) {
    if (p.subcat) subCounts[p.subcat] = (subCounts[p.subcat] || 0) + 1;
  }
  const allowed = catVal ? (state.SUBCATS[catVal] || Object.keys(subCounts)) : Object.keys(subCounts).sort();
  fsub.innerHTML = '<option value="">All sub-categories</option>' +
    allowed.map(sc => `<option value="${esc(sc)}">${esc(sc)}${subCounts[sc] ? ` (${subCounts[sc]})` : ""}</option>`).join("");
  if (allowed.includes(prev)) fsub.value = prev;
}

export function buildNav() {
  const fc = $("fc");
  if (!fc) return;
  const visCats = state.CATS.filter(c => !state.HIDDEN_CATS.includes(c));
  fc.innerHTML = '<option value="">All categories</option>' + visCats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
}

export function clearFilter(key, renderFn) {
  if (key === "wish") state.wishOnly = false;
  else if (key === "drop") state.dropOnly = false;
  else if (key === "priceRange") { $("fmin").value = ""; $("fmax").value = ""; }
  else if (key === "fi") $("fi").checked = false;
  else if (key === "fc") { $("fc").value = ""; $("fsub").value = ""; }
  else if ($(key)) $(key).value = "";
  syncBrowseUrl($("fc").value, $("fsub").value);
  renderFn();
}

export function browse(f = {}, opts = {}, renderFn) {
  state.wishOnly = Boolean(f.wish);
  state.dropOnly = Boolean(f.drop);
  $("q").value = f.q || "";
  buildNav();
  $("fc").value = f.cat || "";
  populateSubSelect(f.cat || "");
  $("fsub").value = f.sub || "";
  $("fa").value = f.aud || "";
  $("fs").value = f.size || "";
  $("fcol").value = f.color || "";
  $("fm").value = f.max || "";
  $("fmin").value = f.min || "";
  $("fmax").value = "";
  $("fdisc").value = f.disc || "";
  $("fi").checked = Boolean(f.inStock);
  if (f.sort) $("so").value = f.sort;
  if (!opts.skipUrl) syncBrowseUrl(f.cat || "", f.sub || "");
  renderFn?.();
  if (!opts.noScroll) $("shop")?.scrollIntoView();
}

export function parseShopPath(browseFn) {
  const m = location.pathname.match(/^\/shop\/([^/]+)(?:\/([^/]+))?/);
  if (m) {
    const cSlug = decodeURIComponent(m[1]).toLowerCase();
    const sSlug = m[2] ? decodeURIComponent(m[2]).toLowerCase() : "";
    const cat = state.CATS.find(c => slugify(c) === cSlug);
    if (cat) {
      const sub = sSlug ? (state.SUBCATS[cat] || []).find(sc => slugify(sc) === sSlug) : "";
      browseFn({ cat, sub }, { skipUrl: true, noScroll: false });
      return true;
    }
  }
  const sp = new URLSearchParams(location.search);
  const rawSort = sp.get("sort") || "";
  const mappedSort = rawSort === "newest" ? "new" : (["new", "low", "high", "off"].includes(rawSort) ? rawSort : "");
  const hasFilter = Boolean(sp.get("cat") || sp.get("sub") || sp.get("aud") || sp.get("q"));
  if (hasFilter || mappedSort) {
    browseFn({
      cat: sp.get("cat") || "",
      sub: sp.get("sub") || "",
      aud: sp.get("aud") || "",
      q: sp.get("q") || "",
      ...(mappedSort ? { sort: mappedSort } : {})
    }, { skipUrl: true, noScroll: !hasFilter });
    return true;
  }
  return false;
}

export function renderCatalogGrid(newest) {
  const curCatVal = $("fc").value;
  buildNav();
  if ([...$("fc").options].some(o => o.value === curCatVal)) $("fc").value = curCatVal;

  const sizes = [...new Set(state.items.flatMap(p => Object.entries(p.sizes || {}).filter(([, n]) => n > 0).map(([sz]) => sz)))];
  const curS = $("fs").value;
  $("fs").innerHTML = '<option value="">All sizes</option>' + sizes.map(s => `<option>${esc(s)}</option>`).join("");
  $("fs").value = sizes.includes(curS) ? curS : "";

  const colors = [...new Set(state.items.flatMap(p => (p.colors || []).map(c => c.name)))].sort();
  const curC = $("fcol").value;
  $("fcol").innerHTML = '<option value="">All colours</option>' + colors.map(c => `<option>${esc(c)}</option>`).join("");
  $("fcol").value = colors.includes(curC) ? curC : "";

  const auds = ["Men", "Women", "Unisex", "Kids"].filter(av => state.items.some(p => matchAud(p, av)));
  const curA = $("fa").value;
  $("fa").innerHTML = '<option value="">All</option>' + auds.map(av => `<option>${av}</option>`).join("");
  $("fa").value = auds.includes(curA) ? curA : "";

  const tiers = [[499, "Under ₹499"], [999, "Under ₹999"], [1999, "Under ₹1,999"]].filter(([m]) => state.items.some(p => p.price < m));
  const curM = $("fm").value;
  $("fm").innerHTML = '<option value="">Any price</option>' + tiers.map(([m, lb]) => `<option value="${m}">${lb}</option>`).join("");
  $("fm").value = tiers.some(([m]) => String(m) === curM) ? curM : "";

  const discs = [30, 50, 60].filter(d => state.items.some(p => offPct(p) >= d));
  const curD = $("fdisc").value;
  $("fdisc").innerHTML = '<option value="">Any discount</option>' + discs.map(d => `<option value="${d}">${d}% off or more</option>`).join("");
  $("fdisc").value = discs.some(d => String(d) === curD) ? curD : "";

  const c = $("fc").value;
  populateSubSelect(c);
  const subc = $("fsub").value;
  const a = $("fa").value;
  const s = $("fs").value;
  const col = $("fcol").value;
  const q = $("q").value.trim().toLowerCase();
  const maxTier = +$("fm").value;
  const minP = $("fmin").value !== "" ? +$("fmin").value : 0;
  const maxP = $("fmax").value !== "" ? +$("fmax").value : 0;
  const discMin = +$("fdisc").value;
  const inStockOnly = $("fi").checked;

  if (c) {
    const subs = state.SUBCATS[c] || [];
    const catCount = state.items.filter(p => p.cat === c).length;
    $("subChips").innerHTML =
      `<button type="button" class="sub-chip" onclick="browse({})">← All categories</button>` +
      `<button type="button" class="sub-chip ${!subc ? "on" : ""}" data-cat="${esc(c)}" onclick="browse({cat:this.dataset.cat})">All ${esc(c)} (${catCount})</button>` +
      subs.map(sc => {
        const cnt = state.items.filter(p => p.cat === c && p.subcat === sc).length;
        return `<button type="button" class="sub-chip ${subc === sc ? "on" : ""}" data-cat="${esc(c)}" data-sub="${esc(sc)}" onclick="browse({cat:this.dataset.cat,sub:this.dataset.sub})">${esc(sc)}${cnt ? ` (${cnt})` : ""}</button>`;
      }).join("");
  } else {
    const activeCats = state.CATS.filter(cat => !state.HIDDEN_CATS.includes(cat) && state.items.some(p => p.cat === cat));
    $("subChips").innerHTML = activeCats.length > 1
      ? activeCats.map(cat => `<button type="button" class="sub-chip" data-cat="${esc(cat)}" onclick="browse({cat:this.dataset.cat})">${esc(cat)}</button>`).join("")
      : "";
  }

  const list = newest.filter(p =>
    (!state.wishOnly || state.wish.includes(p.id)) &&
    (!state.dropOnly || p.drop) &&
    (!c || p.cat === c) &&
    (!subc || p.subcat === subc) &&
    matchAud(p, a) &&
    (!s || (p.sizes?.[s] || 0) > 0) &&
    (!col || (p.colors || []).some(cl => cl.name === col)) &&
    (!maxTier || p.price < maxTier) &&
    (!minP || p.price >= minP) &&
    (!maxP || p.price <= maxP) &&
    (!discMin || offPct(p) >= discMin) &&
    (!inStockOnly || totalStock(p) > 0) &&
    (!q || (p.name + " " + p.cat + " " + (p.subcat || "") + " " + (p.audience || "") + " " + (p.colors || []).map(x => x.name).join(" ")).toLowerCase().includes(q))
  );

  const so = $("so").value;
  if (so === "low") list.sort((x, y) => x.price - y.price);
  else if (so === "high") list.sort((x, y) => y.price - x.price);
  else if (so === "off") list.sort((x, y) => offPct(y) - offPct(x));

  $("title").textContent = state.wishOnly
    ? "Wishlist"
    : state.dropOnly
      ? "Limited Drops"
      : [a, c, subc, maxTier ? `Under ₹${maxTier.toLocaleString("en-IN")}` : ""].filter(Boolean).join(" · ") || "All styles";

  const chipDefs = [
    state.wishOnly ? ["Wishlist", "wish"] : null,
    state.dropOnly ? ["Limited drops", "drop"] : null,
    q ? [`Search: "${q}"`, "q"] : null,
    c ? [c, "fc"] : null,
    subc ? [subc, "fsub"] : null,
    a ? [a, "fa"] : null,
    s ? [`Size: ${s}`, "fs"] : null,
    col ? [`Colour: ${col}`, "fcol"] : null,
    maxTier ? [`Under ₹${maxTier.toLocaleString("en-IN")}`, "fm"] : null,
    (minP || maxP) ? [`₹${minP || 0}–${maxP ? "₹" + maxP : "∞"}`, "priceRange"] : null,
    discMin ? [`${discMin}%+ off`, "fdisc"] : null,
    inStockOnly ? ["In stock", "fi"] : null
  ].filter(Boolean);

  $("mobFCount").textContent = chipDefs.length ? `(${chipDefs.length})` : "";
  $("activeFilters").innerHTML = `<span class="card-meta">${list.length} style${list.length === 1 ? "" : "s"}</span>` +
    chipDefs.map(([label, key]) => `<span class="chip">${esc(label)} <button type="button" aria-label="Remove ${esc(label)}" onclick="clearFilter('${key}')">×</button></span>`).join("") +
    (chipDefs.length ? '<button type="button" onclick="browse({})">Clear all</button>' : "");

  const catItems = c ? state.items.filter(p => p.cat === c) : state.items;
  if (!state.catalogLoaded) {
    return;
  }
  if (!list.length && (state.items.length === 0 || catItems.length === 0)) {
    const heading = c ? `${c} — Coming soon` : "New drop arriving soon";
    $("grid").innerHTML = `<div class="empty">
      <img src="/brand/zinabar-icon.png" width="48" height="48" alt="ZINABAR" style="border-radius:10px;display:block;margin:0 auto 12px" loading="lazy">
      <h3>${esc(heading)}</h3>
      <p class="card-meta">No published pieces in this collection yet. Check back soon or join Drop Alerts below.</p>
      ${state.items.length > 0 ? '<button type="button" class="pill-btn" style="margin-top:8px" onclick="browse({})">Browse all styles</button>' : ""}
    </div>`;
  } else {
    $("grid").innerHTML = list.map(productCard).join("") ||
      `<div class="empty"><img src="/brand/zinabar-icon.png" width="48" height="48" alt="ZINABAR" style="border-radius:10px;display:block;margin:0 auto 12px" loading="lazy"><h3>No matching styles</h3><p class="card-meta">Try adjusting or clearing your filters.</p><button type="button" class="cta" onclick="browse({})">Clear filters</button></div>`;
  }

  const fcBox = document.querySelector(".filter-controls");
  if (fcBox) fcBox.hidden = state.items.length === 0;
}
