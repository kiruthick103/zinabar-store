/**
 * Modals, Quick View dialog, Shopping Bag drawer, Razorpay/COD checkout, and Cookie Consent banner.
 */
import { CAT_IMG } from "/shared/catalog-meta.js";
import { asset, esc, rs } from "/shared/format.js";
import { cleanPhone, isValidEmail, isValidPhone } from "/shared/validation.js";
import {
  $, bagLines, bagSubtotal, findProduct, firstColor, firstSize, getConsent,
  saveState, scheduleProfileSync, state, totalStock, trackEvent
} from "../lib/state.js";

let qvPid = 0;
let qvSize = "";
let qvColor = "";
let hooks = {};

export function registerDrawerHooks(h) {
  hooks = h;
}

export function renderDrawersShell() {
  return `<dialog id="box" data-c="modal"><div id="boxBody"></div><div class="row" style="margin-top:12px;justify-content:flex-end"><button type="button" onclick="box.close()">Close</button></div></dialog>
<dialog id="qvDialog" data-c="modal" aria-label="Quick view"><div id="qvBody"></div></dialog>

<div id="consentBar" class="consent-bar" hidden role="region" aria-label="Cookie and analytics consent">
  <div style="display:flex;align-items:center;gap:10px">
    <img src="/brand/zinabar-icon.png" width="28" height="28" alt="ZINABAR" style="border-radius:6px;flex:none" loading="lazy">
    <p><b>Privacy:</b> We use cookies &amp; anonymous analytics only if you accept. <a href="/privacy" style="color:var(--on-dark);text-decoration:underline" onclick="openPage('privacy',event)">Privacy policy</a>.</p>
  </div>
  <div class="row" style="margin:0">
    <button type="button" class="consent-btn-alt" onclick="setConsent('essential')">Essential only</button>
    <button type="button" class="cta" onclick="setConsent('accepted')">Accept analytics</button>
  </div>
</div>

<dialog id="bagDrawer" class="drawer" data-c="drawer" aria-label="Shopping bag">
  <div class="dr-head"><h2>Your bag</h2><button type="button" onclick="bagDrawer.close()" aria-label="Close bag">Close</button></div>
  <div class="dr-body" id="bagBody"></div>
</dialog>`;
}

export function show(html) {
  const box = $("box");
  if (!box) return;
  $("boxBody").innerHTML = html;
  if (!box.open) box.showModal();
}

export function toast(t) {
  show(`<p>${esc(t)}</p>`);
}

export function pickQvColor(colorName, btn) {
  qvColor = colorName;
  btn?.parentElement?.querySelectorAll(".swatch").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
}

export function pickQvSize(sz, btn) {
  qvSize = sz;
  btn?.parentElement?.querySelectorAll(".csz").forEach(b => b.setAttribute("aria-checked", String(b === btn)));
}

export function addFromQv(id) {
  const pid = id || qvPid;
  $("qvDialog")?.close();
  add(pid, qvSize, qvColor);
}

export function openQuickView(id) {
  const p = findProduct(id);
  if (!p) return;
  const fb = asset(p.fallback || CAT_IMG[p.cat] || "collections/hero.jpg");
  const img = asset(p.imgs?.[0]) || fb;
  const soldOut = totalStock(p) === 0;
  qvPid = p.id;
  qvSize = firstSize(p);
  qvColor = firstColor(p);
  const swatchesHtml = (p.colors || []).map(cl =>
    `<button type="button" class="swatch" style="background:${esc(cl.hex)}" title="${esc(cl.name)}" aria-label="Colour ${esc(cl.name)}" aria-pressed="${cl.name === qvColor}" data-qv-color="${esc(cl.name)}" onclick="pickQvColor(this.dataset.qvColor,this)"></button>`
  ).join("");
  const sizeBtnsHtml = Object.entries(p.sizes || {}).map(([sz, qtyLeft]) =>
    `<button type="button" class="csz" role="radio" aria-checked="${sz === qvSize}" ${qtyLeft > 0 ? "" : "disabled"} data-qv-sz="${esc(sz)}" onclick="pickQvSize(this.dataset.qvSz,this)">${esc(sz)}</button>`
  ).join("");
  const disc = Math.max(0, Math.round((1 - p.price / p.mrp) * 100));
  const href = location.protocol === "file:" ? `#p-${p.id}` : `/product/${p.id}`;

  $("qvBody").innerHTML = `<div class="qv-grid">
    <img class="qv-img" src="${esc(img)}" alt="${esc(p.name)}" onerror="this.src='${esc(fb)}'">
    <div>
      <div class="row" style="justify-content:space-between;margin-top:0">
        <span class="card-meta">${esc(p.cat)}${p.subcat ? " · " + esc(p.subcat) : ""}</span>
        <button type="button" onclick="qvDialog.close()" style="min-height:36px;padding:4px 12px">Close</button>
      </div>
      <h3 style="margin:6px 0 8px;font-size:20px">${esc(p.name)}</h3>
      <div class="card-price" style="font-size:16px"><b>${rs(p.price)}</b><s>${rs(p.mrp)}</s>${disc > 0 ? `<span class="red">-${disc}%</span>` : ""}</div>
      ${swatchesHtml ? `<div class="card-meta" style="margin-top:12px">Colour</div><div class="swatches">${swatchesHtml}</div>` : ""}
      <div class="card-meta" style="margin-top:10px">Select size</div>
      <div class="row" role="radiogroup">${sizeBtnsHtml}</div>
      <div class="row" style="margin-top:14px">
        <button type="button" class="cta" style="flex:1" ${soldOut ? "disabled" : ""} onclick="addFromQv(${p.id})">${soldOut ? "Sold out" : "Add to bag"}</button>
        <a href="${href}" class="pill-btn" style="text-decoration:none;display:inline-flex;align-items:center" onclick="qvDialog.close();openProduct(${p.id},event)">Details →</a>
      </div>
    </div>
  </div>`;
  const dlg = $("qvDialog");
  if (dlg && !dlg.open) dlg.showModal();
}

export async function revalidateAppliedCoupon() {
  if (!state.appliedCoupon?.code) return;
  const l = bagLines();
  const s = bagSubtotal();
  if (s <= 0) { state.appliedCoupon = null; return; }
  try {
    const res = await fetch("/api/config?action=coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        couponCode: state.appliedCoupon.code,
        subtotal: s,
        lines: l.map(x => ({ id: x.p.id, s: x.s, c: x.c, n: x.n }))
      })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.valid) state.appliedCoupon = { code: d.coupon.code, discount: d.discount };
    else state.appliedCoupon = null;
  } catch {
    state.appliedCoupon = null;
  }
}

export function add(id, s, c = "") {
  const p = findProduct(id);
  const col = c || firstColor(p);
  const k = `${id}|${s}|${col}`;
  const n = state.bag[k] || 0;
  if (!p || !(p.sizes?.[s] > n)) return toast("No more stock available in that size.");
  state.bag[k] = n + 1;
  saveState();
  hooks.render?.();
  scheduleProfileSync();
  trackEvent("add_to_cart", { productId: p.id, productName: p.name, cat: p.cat, subcat: p.subcat || "", qty: 1, value: p.price });
  revalidateAppliedCoupon().then(() => openBag());
}

export function like(id) {
  const p = findProduct(id);
  const adding = !state.wish.includes(id);
  state.wish = adding ? [...state.wish, id] : state.wish.filter(x => x !== id);
  saveState();
  hooks.render?.();
  scheduleProfileSync();
  if (adding && p) trackEvent("wishlist", { productId: p.id, productName: p.name, cat: p.cat, subcat: p.subcat || "" });
}

export function qty(k, d) {
  const [id, s] = k.split("|");
  const p = findProduct(id);
  const prev = state.bag[k] || 0;
  state.bag[k] = p ? Math.min(prev + d, p.sizes[s]) : 0;
  if (state.bag[k] < 1) delete state.bag[k];
  saveState();
  hooks.render?.();
  scheduleProfileSync();
  if (p) trackEvent(d > 0 ? "add_to_cart" : "remove_from_cart", { productId: p.id, productName: p.name, cat: p.cat, subcat: p.subcat || "", qty: Math.abs(d), value: p.price });
  revalidateAppliedCoupon().then(() => openBag());
}

export function rmLine(k) {
  const [id] = k.split("|");
  const p = findProduct(id);
  delete state.bag[k];
  saveState();
  hooks.render?.();
  scheduleProfileSync();
  if (p) trackEvent("remove_from_cart", { productId: p.id, productName: p.name, cat: p.cat, subcat: p.subcat || "", value: p.price });
  revalidateAppliedCoupon().then(() => openBag());
}

export function saveDraft() {
  const f = $("coForm")?.elements;
  if (!f) return;
  state.bagDraft = { ship: f.ship.value, nm: f.nm.value, ph: f.ph.value, em: f.em.value, ad: f.ad.value, pay: f.pay.value };
}

export function toggleAddr() {
  const f = $("coForm")?.elements;
  const w = $("adWrap");
  if (f && w) w.hidden = (+f.ship.value === 3);
}

const fee = i => {
  const net = Math.max(0, bagSubtotal() - (state.appliedCoupon?.discount || 0));
  return i == 0 && net >= Number(state.SETTINGS.freeShipMin || 1999) ? 0 : state.SHIP[i][1];
};

export function sum(i) {
  const s = bagSubtotal();
  const disc = Math.min(s, state.appliedCoupon?.discount || 0);
  const f = fee(i);
  if ($("sum")) {
    $("sum").innerHTML = `Items: ${rs(s)}<br>${disc ? `Coupon (${esc(state.appliedCoupon.code)}): -${rs(disc)}<br>` : ""}Delivery: ${f ? rs(f) : "Free"}<br><b>Total: ${rs(Math.max(0, s - disc) + f)}</b>`;
  }
}

export async function applyCouponCode() {
  const code = ($("cpInput")?.value || "").trim().toUpperCase();
  if (!code) { state.appliedCoupon = null; sum(+($("co-ship")?.value || 0)); return; }
  $("cpMsg").textContent = "Checking...";
  const l = bagLines();
  try {
    const res = await fetch("/api/config?action=coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        couponCode: code,
        subtotal: bagSubtotal(),
        lines: l.map(x => ({ id: x.p.id, s: x.s, c: x.c, n: x.n }))
      })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.valid) { state.appliedCoupon = null; $("cpMsg").textContent = d.message || "Invalid coupon."; }
    else { state.appliedCoupon = { code: d.coupon.code, discount: d.discount }; $("cpMsg").textContent = d.message; }
    sum(+($("co-ship")?.value || 0));
  } catch {
    $("cpMsg").textContent = "Unable to check coupon.";
  }
}

export function openBag(opts = {}) {
  saveDraft();
  const l = bagLines();
  const s = bagSubtotal();
  const goal = Number(state.SETTINGS.freeShipMin || 1999);
  const rem = Math.max(0, goal - s);
  const pct = Math.min(100, Math.round((s / Math.max(1, goal)) * 100));
  const bar = `<div class="ship-bar" aria-live="polite">${rem ? `Add <b>${rs(rem)}</b> more for <b>free standard delivery</b>` : `<b>Free standard delivery unlocked!</b>`}<div class="track"><div class="fill ${rem ? "" : "done"}" style="width:${pct}%"></div></div></div>`;

  const listHtml = l.map(x => {
    const fb = asset(x.p.fallback || CAT_IMG[x.p.cat] || "collections/hero.jpg");
    const thumb = asset(x.p.imgs?.[0]) || fb;
    return `<div class="bag-item"><img class="bag-thumb" src="${esc(thumb)}" alt="${esc(x.p.name)}" onerror="this.src='${esc(fb)}'"><div class="bag-info"><b>${esc(x.p.name)}</b><div class="card-meta">${x.c ? esc(x.c) + " · " : ""}Size ${esc(x.s)} · ${rs(x.p.price)}</div><div class="bag-qty"><button type="button" aria-label="Decrease quantity" data-k="${esc(x.k)}" onclick="qty(this.dataset.k,-1)">−</button><span>${x.n}</span><button type="button" aria-label="Increase quantity" data-k="${esc(x.k)}" onclick="qty(this.dataset.k,1)">+</button><button type="button" class="bag-rm" data-k="${esc(x.k)}" onclick="rmLine(this.dataset.k)">Remove</button></div></div><b>${rs(x.p.price * x.n)}</b></div>`;
  }).join("");

  let checkoutBlock = "";
  if (l.length) {
    if (opts.trackCheckout) trackEvent("begin_checkout", { value: s });
    if (!state.fbUser) {
      checkoutBlock = `<div class="notice">
        <b>Sign in with Google to checkout</b><br>
        <span class="card-meta">Your bag items stay saved while you sign in.</span>
        <div class="row" style="margin-top:10px">
          <button type="button" class="cta" style="width:100%" onclick="signInGoogle({reopenBag:true})">Sign in with Google &amp; continue</button>
        </div>
        <p id="coAuthMsg" class="err" role="status"></p>
      </div>`;
    } else {
      const defAddr = (state.profileData?.addresses || []).find(a => a.isDefault) || (state.profileData?.addresses || [])[0];
      const defText = defAddr ? `${defAddr.line1}${defAddr.line2 ? ", " + defAddr.line2 : ""}, ${defAddr.city}, ${defAddr.state} ${defAddr.pin}` : "";
      const nmVal = state.bagDraft.nm || state.profileData?.name || state.fbUser.displayName || "";
      const phVal = state.bagDraft.ph || defAddr?.phone || state.profileData?.phone || "";
      const emVal = state.bagDraft.em || state.fbUser.email || "";
      const adVal = state.bagDraft.ad || defText;
      checkoutBlock = `<div class="card-meta" style="margin:10px 0">Signed in as <b>${esc(state.fbUser.email || state.fbUser.displayName)}</b> · <button type="button" class="link-btn" onclick="signOutGoogle()">Logout</button></div>
      <form id="coForm" onsubmit="checkout(event)" oninput="saveDraft()" novalidate>
        <div class="field"><label for="co-ship">Delivery method</label><select id="co-ship" name="ship" onchange="sum(this.value);toggleAddr()">${state.SHIP.map((x, i) => `<option value="${i}" ${String(i) === state.bagDraft.ship ? "selected" : ""}>${x[0]} (${x[1] ? rs(x[1]) : "Free"})</option>`).join("")}</select></div>
        <div class="field"><label for="co-nm">Full name</label><input id="co-nm" name="nm" autocomplete="name" placeholder="Full name" value="${esc(nmVal)}"><div class="err" id="err-nm"></div></div>
        <div class="field"><label for="co-ph">10-digit mobile</label><input id="co-ph" name="ph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile" value="${esc(phVal)}"><div class="err" id="err-ph"></div></div>
        <div class="field"><label for="co-em">Email</label><input id="co-em" name="em" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(emVal)}"><div class="err" id="err-em"></div></div>
        <div class="field" id="adWrap"><label for="co-ad">Delivery address &amp; 6-digit PIN</label><textarea id="co-ad" name="ad" rows="2" autocomplete="street-address" placeholder="House/Street, City, 6-digit PIN code">${esc(adVal)}</textarea><div class="err" id="err-ad"></div></div>
        <div class="field"><label for="cpInput">Promo / Coupon code</label><div class="row" style="margin:0"><input id="cpInput" style="flex:1" placeholder="Enter coupon code" value="${esc(state.appliedCoupon?.code || "")}"><button type="button" onclick="applyCouponCode()">Apply</button></div><div class="card-meta" id="cpMsg"></div></div>
        <div class="field"><label for="co-pay">Payment</label><select id="co-pay" name="pay">${state.SETTINGS.codEnabled !== false ? `<option value="cod" ${state.bagDraft.pay === "cod" ? "selected" : ""}>Cash on delivery or pickup</option>` : ""}${state.ONLINE_PAY_ENABLED ? `<option value="online" ${state.bagDraft.pay === "online" ? "selected" : ""}>${state.PAYMENT_MODE === "live" ? "Pay online (UPI, Cards, NetBanking)" : "Pay online (Razorpay Test Mode)"}</option>` : (!state.SETTINGS.codEnabled ? '<option value="">No payment method active</option>' : "")}</select></div>
        <p id="sum"></p>
        <button type="submit" id="coSubmitBtn" class="cta" style="width:100%">Place order</button>
        <p id="msg" class="red" role="status"></p>
      </form>`;
    }
  }

  $("bagBody").innerHTML = l.length
    ? `${bar}${listHtml}${checkoutBlock}`
    : `<p>Your bag is empty.</p><button type="button" class="cta" onclick="bagDrawer.close();browse({})">Shop surplus</button>`;
  const dr = $("bagDrawer");
  if (dr && !dr.open) dr.showModal();
  if (l.length && state.fbUser) { sum(+state.bagDraft.ship || 0); toggleAddr(); }
}

function setErr(f, name, msg) {
  const el = f[name];
  const er = $("err-" + name);
  if (el) { el.classList.toggle("invalid", Boolean(msg)); el.setAttribute("aria-invalid", String(Boolean(msg))); }
  if (er) er.textContent = msg || "";
}

export async function checkout(e) {
  e.preventDefault();
  if (!state.fbUser) { openBag(); return; }
  const f = e.target.elements;
  const i = +f.ship.value;
  const l = bagLines();
  const disc = Math.min(bagSubtotal(), state.appliedCoupon?.discount || 0);
  const amt = Math.max(0, bagSubtotal() - disc) + fee(i);
  const nm = f.nm.value.trim();
  const ph = cleanPhone(f.ph.value);
  const em = f.em.value.trim();
  const ad = f.ad.value.trim();

  let ok = true;
  let firstBad = null;
  const check = (name, cond, msg) => { setErr(f, name, cond ? "" : msg); if (!cond) { ok = false; if (!firstBad) firstBad = f[name]; } };
  check("nm", nm.length >= 2, "Enter your full name (at least 2 characters).");
  check("ph", isValidPhone(ph), "Enter a valid 10-digit mobile number.");
  check("em", isValidEmail(em), "Enter a valid email address.");
  if (i !== 3) check("ad", ad.length >= 8 && /\b\d{6}\b/.test(ad), "Enter your full address including a 6-digit PIN code.");
  else setErr(f, "ad", "");
  if (!ok) { $("msg").textContent = "Please fix the highlighted fields."; firstBad?.focus(); return; }
  $("msg").textContent = "";

  const submitBtn = $("coSubmitBtn");
  const setBusy = (busy, label = "Place order") => {
    if (submitBtn) { submitBtn.disabled = busy; submitBtn.textContent = label; }
  };

  const place = async (pay, rzpMeta = {}) => {
    setBusy(true, "Placing order...");
    try {
      const idToken = await state.fbUser.getIdToken();
      const defAddr = (state.profileData?.addresses || []).find(a => a.isDefault);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          name: nm, phone: ph, email: em, shipIndex: i, address: ad, pay,
          city: defAddr?.city || "", state: defAddr?.state || "",
          couponCode: state.appliedCoupon?.code || "",
          sid: state.sid,
          analyticsConsent: getConsent() === "accepted",
          razorpayPaymentId: rzpMeta.razorpay_payment_id || "",
          razorpayOrderId: rzpMeta.razorpay_order_id || "",
          razorpaySignature: rzpMeta.razorpay_signature || "",
          lines: l.map(x => ({ id: x.p.id, s: x.s, c: x.c, n: x.n }))
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { $("msg").textContent = data.error || "Could not place order."; return; }
      if (Array.isArray(data.items)) state.items = data.items;
      state.orders.unshift(data.order);
      state.bag = {};
      state.appliedCoupon = null;
      state.bagDraft = { ship: "0", nm: "", ph: "", em: "", ad: "", pay: "cod" };
      saveState();
      hooks.render?.();
      scheduleProfileSync();
      $("bagBody").innerHTML = `<h3>Order confirmed</h3><p>Order <b>#${data.order.no}</b> · ${esc(pay)}<br>Total: <b>${rs(data.order.total)}</b></p><button type="button" class="cta" onclick="bagDrawer.close();openAccountTab('orders')">Track in Orders</button>`;
    } catch {
      $("msg").textContent = "Network error placing order.";
    } finally {
      setBusy(false);
    }
  };

  if (f.pay.value === "cod") return place("Cash on delivery or pickup");
  if (!f.pay.value) { $("msg").textContent = "Enable Cash on Delivery or configure payment keys in Admin."; return; }
  if (!window.Razorpay || !state.ONLINE_PAY_ENABLED) {
    $("msg").textContent = "Online payment keys are not configured yet. Choose Cash on delivery.";
    return;
  }

  setBusy(true, "Preparing payment...");
  const idToken = await state.fbUser.getIdToken();
  let rzpOrderId = "";
  let rzpAmount = amt * 100;
  try {
    const rOrd = await fetch("/api/orders?action=rzp-order", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({
        shipIndex: i,
        couponCode: state.appliedCoupon?.code || "",
        lines: l.map(x => ({ id: x.p.id, s: x.s, c: x.c, n: x.n }))
      })
    });
    const d = await rOrd.json().catch(() => ({}));
    if (!rOrd.ok || !d.orderId) {
      $("msg").textContent = d.error || "Could not initialize online payment. Please try again.";
      setBusy(false);
      return;
    }
    rzpOrderId = d.orderId;
    if (d.amount) rzpAmount = Number(d.amount);
  } catch {
    $("msg").textContent = "Network error starting online payment. Please try again.";
    setBusy(false);
    return;
  }
  setBusy(false);

  const themeAccent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  $("bagDrawer")?.close();
  new window.Razorpay({
    key: state.RAZORPAY_KEY_ID,
    order_id: rzpOrderId,
    amount: rzpAmount,
    currency: "INR",
    name: state.SETTINGS.storeName || "ZINABAR",
    prefill: { name: nm, email: em, contact: ph },
    ...(themeAccent ? { theme: { color: themeAccent } } : {}),
    modal: { ondismiss: () => openBag() },
    handler: r => place(state.PAYMENT_MODE === "live" ? "Razorpay Online" : "Razorpay (Test)", r)
  }).open();
}
