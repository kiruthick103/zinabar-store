/**
 * Announcement bar, sticky storefront header, search toggle, and profile dropdown menu.
 */
import { esc } from "/shared/format.js";
import { $, findProduct, state } from "../lib/state.js";
import { logoSvg } from "./logo.js";

export function renderHeaderShell() {
  return `<div class="bar" id="annBar" aria-live="polite">
  <span id="annText">Free standard delivery above ₹1,999 across India.</span>
</div>
<header>
  <div class="hd-inner">
    <a class="logo" href="/" onclick="goHome('',event)" aria-label="ZINABAR Home">${logoSvg()}</a>
    <div class="hd-search" id="hdSearch">
      <input id="q" type="search" placeholder="Search tees, cargos, hoodies..." aria-label="Search products">
    </div>
    <div class="hd-actions">
      <button type="button" class="icon-btn" id="mobSearchBtn" aria-label="Toggle search" aria-expanded="false" onclick="toggleMobSearch()">🔍</button>
      <div class="prof-wrap" id="profWrap">
        <button type="button" class="icon-btn" id="authBtn" onclick="toggleProfMenu()" aria-haspopup="true" aria-expanded="false" aria-label="Account profile">👤</button>
        <div class="prof-menu" id="profMenu" hidden></div>
      </div>
      <button type="button" class="icon-btn" onclick="showWish()" aria-label="Wishlist">♡ <span class="icon-count" id="wc">0</span></button>
      <button type="button" class="icon-btn" onclick="openBag({trackCheckout:true})" aria-label="Shopping bag">🛍 <span class="icon-count red-dot" id="bc">0</span></button>
    </div>
  </div>
</header>`;
}

export function renderProfMenu() {
  const btn = $("authBtn");
  const menu = $("profMenu");
  if (!btn || !menu) return;
  const wishCount = state.wish.filter(findProduct).length;
  if (!state.fbUser) {
    btn.innerHTML = "👤";
    btn.title = "Profile & Sign in";
    btn.onclick = () => toggleProfMenu();
    menu.innerHTML = `
      <button type="button" onclick="openAccountTab('details')"><b>Profile &amp; Sign in</b></button>
      <button type="button" onclick="closeProfMenu();signInGoogle({goAccount:true})">Sign in with Google</button>
      <button type="button" onclick="closeProfMenu();showWish()">Wishlist (${wishCount})</button>`;
    return;
  }
  const pic = state.profileData?.photo || state.fbUser.photoURL;
  const first = (state.profileData?.name || state.fbUser.displayName || "Account").split(" ")[0];
  btn.title = first;
  btn.innerHTML = `${pic ? `<img class="prof-av" src="${esc(pic)}" alt="${esc(first)} avatar">` : "👤"}`;
  btn.onclick = () => toggleProfMenu();
  menu.innerHTML = `
    ${state.isAdminUser ? '<button type="button" onclick="location.href=\'/admin/analytics\'"><b>Admin Analytics ↗</b></button>' : ""}
    <button type="button" onclick="openAccountTab('details')">Profile</button>
    <button type="button" onclick="openAccountTab('orders')">Orders (${state.orders.length})</button>
    <button type="button" onclick="openAccountTab('wishlist')">Wishlist (${wishCount})</button>
    <button type="button" onclick="closeProfMenu();signOutGoogle()">Logout</button>`;
}

export function toggleProfMenu() {
  const m = $("profMenu");
  const b = $("authBtn");
  if (!m || !b) return;
  m.hidden = !m.hidden;
  b.setAttribute("aria-expanded", String(!m.hidden));
}

export function closeProfMenu() {
  const m = $("profMenu");
  const b = $("authBtn");
  if (m) m.hidden = true;
  if (b) b.setAttribute("aria-expanded", "false");
}

export function toggleMobSearch() {
  const s = $("hdSearch");
  const b = $("mobSearchBtn");
  if (!s || !b) return;
  const open = s.classList.toggle("open");
  b.setAttribute("aria-expanded", String(open));
  if (open) $("q")?.focus();
}

export function initAnnouncementTicker() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let annIdx = 0;
  setInterval(() => {
    const el = $("annText");
    const list = state.SETTINGS.announcements || [];
    if (!el || !list.length) return;
    el.style.opacity = "0";
    setTimeout(() => {
      annIdx = (annIdx + 1) % list.length;
      el.textContent = list[annIdx];
      el.style.opacity = "1";
    }, 200);
  }, 4200);
}
