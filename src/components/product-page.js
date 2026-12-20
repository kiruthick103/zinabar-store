/**
 * Product detail page: zoomable gallery, size/color picker, size guide, delivery estimate,
 * return rule, Product JSON-LD schema markup, and customer reviews.
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc, rs, titleCase } from "/shared/format.js";
import { $, findProduct, firstColor, firstSize, offPct, state, totalStock, trackEvent } from "../lib/state.js";
import { productCard } from "./product-card.js";

export function currentProductId() {
  const pm = location.pathname.match(/^\/product\/([^/]+)/);
  if (pm) return pm[1];
  const h = location.hash.slice(1);
  return h.startsWith("p-") ? h.slice(2) : "";
}

export function copyProductLink() {
  navigator.clipboard?.writeText(location.href);
  const el = $("shareMsg");
  if (el) {
    el.textContent = "Link copied!";
    setTimeout(() => { if ($("shareMsg")) $("shareMsg").textContent = ""; }, 2000);
  }
}

export function setMainImg(i) {
  const p = findProduct(currentProductId());
  if (!p || !p.imgs?.[i]) return;
  state.pImgIdx = i;
  const st = $("pStage");
  const im = $("pMainImg");
  if (im) {
    im.src = asset(p.imgs[i]);
    st?.classList.remove("zoomed");
    im.style.transformOrigin = "center center";
  }
  document.querySelectorAll(".p-thumb").forEach((b, idx) => b.setAttribute("aria-current", String(idx === i)));
}

export function toggleZoom(e) {
  const st = $("pStage");
  const im = $("pMainImg");
  const zb = $("pZoomBtn");
  if (!st || !im) return;
  const z = st.classList.toggle("zoomed");
  if (z && e && e.clientX) {
    const r = st.getBoundingClientRect();
    im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  } else if (!z) {
    im.style.transformOrigin = "center center";
  }
  if (zb) zb.textContent = z ? "Reset zoom" : "Zoom";
}

export function panZoom(e) {
  const st = $("pStage");
  const im = $("pMainImg");
  if (!st || !im || !st.classList.contains("zoomed")) return;
  const r = st.getBoundingClientRect();
  im.style.transformOrigin = `${Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))}% ${Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))}%`;
}

export function pickSize(id, s) {
  const p = findProduct(id);
  if (!p || !(p.sizes?.[s] > 0)) return;
  state.pSize = s;
  document.querySelectorAll(".sz-btn").forEach(b => b.setAttribute("aria-checked", String(b.dataset.sz === s)));
  if ($("ps")) $("ps").value = s;
}

export function pickPageColor(cName, btn) {
  state.pColor = cName;
  btn.closest(".swatches")?.querySelectorAll(".swatch").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
  if ($("pColName")) $("pColName").textContent = cName;
}

export function setRevRating(n) {
  state.revRating = n;
  document.querySelectorAll(".star-btn").forEach((b, i) => b.classList.toggle("on", i < n));
}

function sizeGuideHtml(pOrCat) {
  const p = typeof pOrCat === "object" ? pOrCat : null;
  const cat = p ? p.cat : pOrCat;
  if (p?.measurements?.length) {
    return `<table><tr><th>Size</th><th>Chest</th><th>Waist</th><th>Length</th></tr>` +
      p.measurements.map(m => `<tr><td><b>${esc(m.size)}</b></td><td>${esc(m.chest || "—")}</td><td>${esc(m.waist || "—")}</td><td>${esc(m.length || "—")}</td></tr>`).join("") +
      `</table>`;
  }
  if (cat === "Footwear") return `<table><tr><th>UK / IN</th><th>7</th><th>8</th><th>9</th><th>10</th></tr><tr><th>Foot (cm)</th><td>25.8</td><td>26.7</td><td>27.5</td><td>28.3</td></tr></table>`;
  if (["Accessories", "Bags"].includes(cat)) return `<p>Free size / One size fits most.</p>`;
  if (cat === "Kids") return `<table><tr><th>Age</th><th>4Y</th><th>6Y</th><th>8Y</th><th>10Y</th></tr><tr><th>Chest (in)</th><td>23</td><td>25</td><td>27</td><td>29</td></tr></table>`;
  if (["Jeans", "Cargos"].includes(cat)) return `<table><tr><th>Waist</th><th>28</th><th>30</th><th>32</th><th>34</th></tr><tr><th>Inseam (in)</th><td>30</td><td>30.5</td><td>31</td><td>31.5</td></tr></table>`;
  return `<table><tr><th>Size</th><th>S</th><th>M</th><th>L</th><th>XL</th></tr><tr><th>Chest (in)</th><td>38–40</td><td>40–42</td><td>42–44</td><td>44–46</td></tr></table><p>Oversized surplus cuts are intentionally relaxed.</p>`;
}

export function updateProductSchema(p, reviews = []) {
  let script = document.getElementById("ldJson");
  if (!script) {
    script = document.createElement("script");
    script.id = "ldJson";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  if (!p) {
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: state.SETTINGS.storeName || "ZINABAR",
      url: location.origin + "/"
    });
    return;
  }
  const soldOut = totalStock(p) === 0;
  const imgUrls = (p.imgs || []).map(u => {
    const a = asset(u);
    return a.startsWith("http") ? a : location.origin + a;
  });
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.desc || `${p.cat} surplus drop from ${state.SETTINGS.storeName || "ZINABAR"}`,
    sku: p.sku || String(p.id),
    brand: { "@type": "Brand", name: p.brand || state.SETTINGS.storeName || "ZINABAR" },
    image: imgUrls.length ? imgUrls : [location.origin + "/collections/hero.jpg"],
    offers: {
      "@type": "Offer",
      url: location.origin + "/product/" + p.id,
      priceCurrency: "INR",
      price: String(p.price),
      availability: soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition"
    }
  };
  if (reviews.length) {
    const avg = Math.round((reviews.reduce((a, r) => a + Number(r.rating || 0), 0) / reviews.length) * 10) / 10;
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: String(avg),
      reviewCount: String(reviews.length)
    };
  }
  script.textContent = JSON.stringify(schema);
}

export function renderProductReviews(pid) {
  const boxEl = $("revSection");
  if (!boxEl) return;
  const list = state.productReviewsCache[String(pid)] || [];
  const p = findProduct(pid);
  if (p) updateProductSchema(p, list);

  const sum = list.length
    ? { count: list.length, average: Math.round((list.reduce((a, r) => a + r.rating, 0) / list.length) * 10) / 10 }
    : { count: 0, average: 0 };

  if ($("pRatingHead")) {
    $("pRatingHead").innerHTML = sum.count
      ? `<a href="#reviewsSec" onclick="event.preventDefault();$('revSection').scrollIntoView()">★ ${sum.average} · ${sum.count} review${sum.count === 1 ? "" : "s"}</a>`
      : `<a href="#reviewsSec" onclick="event.preventDefault();$('revSection').scrollIntoView()">Write the first review</a>`;
  }

  const bars = [5, 4, 3, 2, 1].map(star => {
    const c = list.filter(r => r.rating === star).length;
    const pct = list.length ? Math.round((c / list.length) * 100) : 0;
    return `<div class="rev-bar-row"><span>${star} ★</span><div class="rev-bar-track"><div class="rev-bar-fill" style="width:${pct}%"></div></div><span>${c}</span></div>`;
  }).join("");

  const revItems = list.length
    ? list.map(r => `<article class="rev-item">
        <div><b>${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</b> <b>${esc(r.title)}</b>${r.verifiedBuyer ? `<span class="v-badge">Verified Buyer</span>` : ""}</div>
        <div class="card-meta">${esc(r.authorName)}${r.fit ? " · Fit: " + esc(r.fit) : ""}${r.createdAt ? " · " + new Date(r.createdAt).toLocaleDateString("en-IN") : ""}</div>
        <p style="margin:6px 0 0">${esc(r.comment)}</p>
      </article>`).join("")
    : `<p class="card-meta">No customer reviews yet. Tried this piece? Be the first to share your fit and fabric notes.</p>`;

  const defaultAuthor = state.profileData?.name || state.fbUser?.displayName || "";
  boxEl.innerHTML = `<div class="rev-wrap" id="reviewsSec">
    <h2>Customer Reviews</h2>
    <div class="rev-grid">
      <div>
        ${sum.count ? `<div style="font-size:26px;font-weight:600">★ ${sum.average} <span style="font-size:15px;font-weight:400;color:var(--muted)">out of 5 (${sum.count} review${sum.count === 1 ? "" : "s"})</span></div><div class="rev-bars">${bars}</div>` : ""}
        ${revItems}
      </div>
      <div class="rev-form-box">
        <h3>Write a Review</h3>
        <form onsubmit="submitReview(event,${pid})" novalidate>
          <div class="field"><label>Rating</label><div class="star-pick" role="group" aria-label="Star rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn ${n <= state.revRating ? "on" : ""}" onclick="setRevRating(${n})" aria-label="${n} stars">★</button>`).join("")}</div></div>
          <div class="field"><label for="rv-nm">Your name</label><input id="rv-nm" name="authorName" required placeholder="Your name" value="${esc(defaultAuthor)}"></div>
          <div class="field"><label for="rv-fit">How did it fit?</label><select id="rv-fit" name="fit"><option value="">Prefer not to say</option><option>Runs small</option><option>True to size</option><option>Runs large</option></select></div>
          <div class="field"><label for="rv-ti">Headline</label><input id="rv-ti" name="title" placeholder="e.g. Heavy cotton, great boxy cut"></div>
          <div class="field"><label for="rv-cm">Review</label><textarea id="rv-cm" name="comment" rows="3" required placeholder="Share details on fabric, colour, and sizing..."></textarea></div>
          <button type="submit" id="rvSubmitBtn" class="cta" style="width:100%">Submit review</button>
          <p id="rvMsg" class="err" role="status"></p>
        </form>
      </div>
    </div>
  </div>`;
}

export async function loadProductReviews(pid) {
  try {
    const res = await fetch(`/api/reviews?productId=${encodeURIComponent(pid)}`);
    if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
      const d = await res.json();
      state.productReviewsCache[String(pid)] = d.reviews || [];
      if (String(currentProductId()) === String(pid)) renderProductReviews(pid);
    }
  } catch {}
}

export async function submitReview(e, pid) {
  e.preventDefault();
  const f = e.target.elements;
  const btn = $("rvSubmitBtn");
  const authorName = f.authorName.value.trim();
  const comment = f.comment.value.trim();
  if (authorName.length < 2) { $("rvMsg").textContent = "Enter your name (at least 2 characters)."; return; }
  if (comment.length < 5) { $("rvMsg").textContent = "Write at least 5 characters."; return; }
  if (btn) btn.disabled = true;
  $("rvMsg").textContent = "Posting review...";
  const headers = { "Content-Type": "application/json" };
  if (state.fbUser) {
    try { headers.Authorization = `Bearer ${await state.fbUser.getIdToken()}`; } catch {}
  }
  try {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers,
      body: JSON.stringify({ productId: pid, rating: state.revRating, title: f.title.value.trim(), comment, fit: f.fit.value, authorName })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { $("rvMsg").textContent = d.error || "Could not post review."; return; }
    state.productReviewsCache[String(pid)] = d.reviews || [];
    renderProductReviews(pid);
  } catch {
    $("rvMsg").textContent = "Network error posting review.";
  } finally {
    if (btn) btn.disabled = false;
  }
}

export function renderProductDetail(p) {
  if (state.pCurId !== p.id) {
    state.pCurId = p.id;
    state.pImgIdx = 0;
    state.pSize = firstSize(p);
    state.pColor = firstColor(p);
    state.revRating = 5;
    loadProductReviews(p.id);
    trackEvent("product_view", { productId: p.id, productName: p.name, cat: p.cat, subcat: p.subcat || "", value: p.price });
  } else if (!(p.sizes?.[state.pSize] > 0)) {
    state.pSize = firstSize(p);
  }

  const fb = asset(p.fallback || CAT_IMG[p.cat] || "collections/hero.jpg");
  const sameCat = state.items.filter(x => x.id !== p.id && x.cat === p.cat);
  const sameAud = state.items.filter(x => x.id !== p.id && x.cat !== p.cat && (x.audience === p.audience || x.audience === "Unisex"));
  const rel = [...sameCat, ...sameAud].slice(0, 4);
  const qtyTotal = totalStock(p);
  const soldOut = qtyTotal === 0;
  const saveRs = Math.max(0, p.mrp - p.price);
  const imgs = (p.imgs && p.imgs.length ? p.imgs : [fb]).map(asset);
  const retDays = Number(state.SETTINGS.returnWindowDays || 7);
  const freeMin = Number(state.SETTINGS.freeShipMin ?? 1999);
  const stdShip = state.SHIP[0] || ["Standard delivery, 4 to 6 days", 79];

  const szHtml = Object.entries(p.sizes || {}).map(([s, n]) =>
    `<button type="button" class="sz-btn" role="radio" data-sz="${esc(s)}" aria-checked="${s === state.pSize}" ${n > 0 ? "" : "disabled"} onclick="pickSize(${p.id},this.dataset.sz)">${esc(s)}</button>`
  ).join("");
  const colHtml = (p.colors || []).map(cl =>
    `<button type="button" class="swatch" style="background:${esc(cl.hex)}" aria-label="Colour ${esc(cl.name)}" aria-pressed="${cl.name === state.pColor}" data-color="${esc(cl.name)}" onclick="pickPageColor(this.dataset.color,this)"></button>`
  ).join("");

  $("product").innerHTML = `<section class="two">
    <div class="p-gal">
      <div class="p-stage" id="pStage" tabindex="0" role="button" aria-label="Toggle product image zoom" onclick="toggleZoom(event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleZoom(event)}" onmousemove="panZoom(event)">
        <img id="pMainImg" decoding="async" width="700" height="875" src="${esc(imgs[state.pImgIdx] || imgs[0])}" alt="${esc(p.name)}" onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='${esc(fb)}'}">
        <button type="button" id="pZoomBtn" class="p-zoom-btn" onclick="event.stopPropagation();toggleZoom(event)">Zoom</button>
      </div>
      ${imgs.length > 1 ? `<div class="p-thumbs">${imgs.map((u, i) => `<button type="button" class="p-thumb" aria-label="Photo ${i + 1}" aria-current="${i === state.pImgIdx}" onclick="setMainImg(${i})"><img src="${esc(u)}" alt="${esc(p.name)} view ${i + 1}" onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='${esc(fb)}'}"></button>`).join("")}</div>` : ""}
    </div>
    <div>
      <div class="p-top-row">
        <div class="crumbs" style="margin:0">
          <a href="/" onclick="goHome('',event)">Home</a> /
          <button type="button" data-cat="${esc(p.cat)}" onclick="browse({cat:this.dataset.cat})">${esc(p.cat)}</button>
          ${p.subcat ? ` / <button type="button" data-cat="${esc(p.cat)}" data-sub="${esc(p.subcat)}" onclick="browse({cat:this.dataset.cat,sub:this.dataset.sub})">${esc(p.subcat)}</button>` : ""}
          / <span>${esc(p.name)}</span>
        </div>
        <button type="button" onclick="copyProductLink()" style="padding:5px 12px;min-height:34px;font-size:13px">Copy link</button>
      </div>
      <div id="shareMsg" class="card-meta" aria-live="polite"></div>
      <div class="row" style="margin:4px 0">
        ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
        ${(!soldOut && qtyTotal <= (p.lowStockThreshold ?? 3)) ? `<span class="badge low">Low stock (${qtyTotal} left)</span>` : ""}
      </div>
      <div class="p-title-plain">${esc(titleCase(p.name))}</div>
      <div class="card-meta" id="pRatingHead" style="margin-bottom:8px"></div>
      <div class="card-price" style="font-size:18px"><b>${rs(p.price)}</b><s>${rs(p.mrp)}</s>${offPct(p) > 0 ? `<span class="card-disc">${offPct(p)}% off (Save ${rs(saveRs)})</span>` : ""}</div>
      <div class="card-meta">${esc(p.taxNote || "Inclusive of all taxes")} · <span class="card-disc" id="pStock">${soldOut ? "Sold out" : `${qtyTotal} in stock`}</span></div>
      ${colHtml ? `<div class="card-meta" style="margin-top:12px">Colour: <b id="pColName">${esc(state.pColor)}</b></div><div class="swatches">${colHtml}</div>` : ""}
      <div class="card-meta" style="margin-top:12px">Select size</div>
      <div class="sz-grid" role="radiogroup" aria-label="Select size">${szHtml}</div>
      <input type="hidden" id="ps" value="${esc(state.pSize)}">
      <div class="row">
        <button type="button" class="cta" ${soldOut ? "disabled" : ""} onclick="addFromProductPage(${p.id})">${soldOut ? "Sold out" : "Add to bag"}</button>
        <button type="button" onclick="like(${p.id})" aria-pressed="${state.wish.includes(p.id)}">${state.wish.includes(p.id) ? "♥ Saved" : "♡ Save to wishlist"}</button>
      </div>
      <p>${esc(p.desc || "Surplus garment from end-of-line production.")}</p>
      <div class="p-specs">
        <div><b>Category</b>${esc(p.cat)}${p.subcat ? " · " + esc(p.subcat) : ""}</div>
        ${p.fit ? `<div><b>Fit</b>${esc(p.fit)}</div>` : ""}
        ${p.fabric ? `<div><b>Fabric</b>${esc(p.fabric)}</div>` : ""}
        ${p.sku ? `<div><b>SKU</b>${esc(p.sku)}</div>` : ""}
        <div><b>Estimated Delivery</b>${esc(stdShip[0])} (${p.price >= freeMin ? "Free" : rs(stdShip[1])})</div>
        <div><b>Returns</b>${retDays}-day return &amp; exchange</div>
      </div>
      <div class="p-meta">
        <details open><summary>Fabric &amp; care</summary><p>${esc(p.fabric || "Not listed yet.")}</p>${p.care ? `<p>${esc(p.care)}</p>` : ""}</details>
        <details><summary>Size guide &amp; measurements</summary>${sizeGuideHtml(p)}</details>
        <details><summary>Delivery (Free standard above ${rs(freeMin)})</summary>${state.SHIP.map(x => `<p>${esc(x[0])}: ${x[1] ? rs(x[1]) : "Free"}</p>`).join("")}</details>
        <details><summary>Returns &amp; exchanges (${retDays} days)</summary><p>Eligible within ${retDays} days of delivery for unused items with tags intact. See <a href="/returns" onclick="openPage('returns',event)">Return Policy</a>.</p></details>
      </div>
    </div>
  </section>
  <section id="revSection"></section>
  ${rel.length ? `<section style="margin-top:40px"><h2>You may also like</h2><div class="grid">${rel.map(productCard).join("")}</div></section>` : ""}`;
  renderProductReviews(p.id);
}
