/**
 * Slim dark announcement bar, single-row sticky header with ZINABAR collage mark,
 * inline pill search bar on desktop, thin-line SVG icons, and profile dropdown.
 */
import { esc } from "/shared/format.js";
import { $, findProduct, state } from "../lib/state.js";
import { logoSvg } from "./logo.js";

const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;
const ICON_USER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6"/></svg>`;
const ICON_HEART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7-4.6-9-8.8C1.5 8.5 3.6 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.4 0 5.5 3.5 4 6.7-2 4.2-9 8.8-9 8.8Z"/></svg>`;
const ICON_BAG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`;

export function renderHeaderShell() {
  return `<div class="bar" id="annBar" aria-live="polite">
  <span id="annText">Free standard delivery above ₹1,999 across India.</span>
</div>
<header id="siteHeader">
  <div class="hd-inner">
    <a class="logo" href="/" onclick="goHome('',event)" aria-label="ZINABAR Home">${logoSvg()}</a>
    <div class="hd-search" id="hdSearch">
      <input id="q" type="search" placeholder="Search tees, cargos, hoodies..." aria-label="Search products">
    </div>
    <div class="hd-actions">
      <button type="button" class="icon-btn" id="mobSearchBtn" aria-label="Toggle search" aria-expanded="false" onclick="toggleMobSearch()">${ICON_SEARCH}</button>
      <div class="prof-wrap" id="profWrap">
        <button type="button" class="icon-btn" id="authBtn" onclick="toggleProfMenu()" aria-haspopup="true" aria-expanded="false" aria-label="Account profile">${ICON_USER}</button>
        <div class="prof-menu" id="profMenu" hidden></div>
      </div>
      <button type="button" class="icon-btn" onclick="showWish()" aria-label="Wishlist">${ICON_HEART}<span class="icon-count" id="wc">0</span></button>
      <button type="button" class="icon-btn" onclick="openBag({trackCheckout:true})" aria-label="Shopping bag">${ICON_BAG}<span class="icon-count red-dot" id="bc">0</span></button>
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
    btn.innerHTML = ICON_USER;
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
  btn.innerHTML = `${pic ? `<img class="prof-av" src="${esc(pic)}" alt="${esc(first)} avatar">` : ICON_USER}`;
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
    }, 300);
  }, 4800);
}
