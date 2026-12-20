/**
 * Slim announcement bar, sticky transparent-to-white header with centred gothic logo,
 * left slide-out navigation drawer, expandable search bar, and thin-line SVG icons.
 */
import { esc } from "/shared/format.js";
import { $, findProduct, state } from "../lib/state.js";
import { logoSvg } from "./logo.js";

const ICON_MENU = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;
const ICON_USER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6"/></svg>`;
const ICON_HEART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7-4.6-9-8.8C1.5 8.5 3.6 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.4 0 5.5 3.5 4 6.7-2 4.2-9 8.8-9 8.8Z"/></svg>`;
const ICON_BAG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`;

export function renderHeaderShell() {
  return `<div class="bar" id="annBar" aria-live="polite">
  <span id="annText">Free standard delivery above ₹1,999 across India.</span>
</div>
<header id="siteHeader">
  <div class="hd-inner">
    <div class="hd-left">
      <button type="button" class="icon-btn" id="navMenuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="navDrawer" onclick="toggleNavDrawer()">${ICON_MENU}</button>
    </div>
    <div class="hd-center">
      <a class="logo" href="/" onclick="goHome('',event)" aria-label="ZINABAR Home">${logoSvg()}</a>
    </div>
    <div class="hd-actions">
      <button type="button" class="icon-btn" id="mobSearchBtn" aria-label="Toggle search" aria-expanded="false" aria-controls="hdSearch" onclick="toggleMobSearch()">${ICON_SEARCH}</button>
      <div class="prof-wrap" id="profWrap">
        <button type="button" class="icon-btn" id="authBtn" onclick="toggleProfMenu()" aria-haspopup="true" aria-expanded="false" aria-label="Account profile">${ICON_USER}</button>
        <div class="prof-menu" id="profMenu" hidden></div>
      </div>
      <button type="button" class="icon-btn" onclick="showWish()" aria-label="Wishlist">${ICON_HEART}<span class="icon-count" id="wc">0</span></button>
      <button type="button" class="icon-btn" onclick="openBag({trackCheckout:true})" aria-label="Shopping bag">${ICON_BAG}<span class="icon-count red-dot" id="bc">0</span></button>
    </div>
  </div>
  <div class="hd-search" id="hdSearch">
    <div class="hd-search-inner">
      <input id="q" type="search" placeholder="Search tees, cargos, hoodies..." aria-label="Search products">
      <button type="button" class="icon-btn" aria-label="Close search" onclick="toggleMobSearch(false)">${ICON_CLOSE}</button>
    </div>
  </div>
</header>
<div class="nav-backdrop" id="navBackdrop" onclick="closeNavDrawer()"></div>
<aside class="nav-drawer" id="navDrawer" aria-label="Site navigation" aria-hidden="true">
  <div class="nav-drawer-head">
    <a class="logo" href="/" onclick="closeNavDrawer();goHome('',event)" aria-label="ZINABAR Home">${logoSvg()}</a>
    <button type="button" class="icon-btn" aria-label="Close menu" onclick="closeNavDrawer()">${ICON_CLOSE}</button>
  </div>
  <div class="nav-list" id="navShopList"></div>
  <div class="nav-sub-label">Information</div>
  <div class="nav-list">
    <a href="/about" onclick="closeNavDrawer();openPage('about',event)">About</a>
    <a href="/contact" onclick="closeNavDrawer();openPage('contact',event)">Contact</a>
    <a href="/faq" onclick="closeNavDrawer();openPage('faq',event)">FAQ</a>
    <a href="/track-order" onclick="closeNavDrawer();openPage('track-order',event)">Track order</a>
    <a href="/shipping" onclick="closeNavDrawer();openPage('shipping',event)">Shipping</a>
    <a href="/returns" onclick="closeNavDrawer();openPage('returns',event)">Returns</a>
    <a href="/privacy" onclick="closeNavDrawer();openPage('privacy',event)">Privacy policy</a>
    <a href="/terms" onclick="closeNavDrawer();openPage('terms',event)">Terms of service</a>
  </div>
</aside>`;
}

export function syncNavDrawer() {
  const el = $("navShopList");
  if (!el) return;
  const nonEmpty = state.CATS.filter(
    c => !state.HIDDEN_CATS.includes(c) && state.items.some(p => p.cat === c)
  );
  const hasNew = state.items.some(p => p.drop);
  const hasU999 = state.items.some(p => p.price < 999);
  el.innerHTML = [
    `<button type="button" onclick="closeNavDrawer();browse({})">All styles</button>`,
    hasNew ? `<button type="button" onclick="closeNavDrawer();browse({drop:true,sort:'new'})">New drops</button>` : "",
    hasU999 ? `<button type="button" onclick="closeNavDrawer();browse({max:999})">Under ₹999</button>` : "",
    ...nonEmpty.map(c => `<button type="button" data-cat="${esc(c)}" onclick="closeNavDrawer();browse({cat:this.dataset.cat})">${esc(c)}</button>`)
  ].filter(Boolean).join("");
}

export function toggleNavDrawer() {
  const d = $("navDrawer");
  const bd = $("navBackdrop");
  const b = $("navMenuBtn");
  if (!d || !bd || !b) return;
  const open = !d.classList.contains("open");
  d.classList.toggle("open", open);
  bd.classList.toggle("open", open);
  d.setAttribute("aria-hidden", String(!open));
  b.setAttribute("aria-expanded", String(open));
}

export function closeNavDrawer() {
  const d = $("navDrawer");
  const bd = $("navBackdrop");
  const b = $("navMenuBtn");
  if (d) {
    d.classList.remove("open");
    d.setAttribute("aria-hidden", "true");
  }
  bd?.classList.remove("open");
  b?.setAttribute("aria-expanded", "false");
}

export function updateHeaderScrollState() {
  const hd = $("siteHeader");
  const bar = $("annBar");
  const home = $("home");
  if (!hd) return;
  const isHomeVisible = Boolean(home && !home.hidden);
  const noBar = !bar || bar.hidden;
  hd.classList.toggle("over-hero", isHomeVisible);
  hd.classList.toggle("no-bar", noBar);
  hd.classList.toggle("scrolled", !isHomeVisible || window.scrollY > 36 || Boolean($("hdSearch")?.classList.contains("open")));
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
      <button type="button" onclick="openAccountTab('details')"><b>Profile &amp; sign in</b></button>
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
    ${state.isAdminUser ? '<button type="button" onclick="location.href=\'/admin/analytics\'"><b>Admin analytics ↗</b></button>' : ""}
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

export function toggleMobSearch(force) {
  const s = $("hdSearch");
  const b = $("mobSearchBtn");
  if (!s || !b) return;
  const open = typeof force === "boolean" ? force : !s.classList.contains("open");
  s.classList.toggle("open", open);
  b.setAttribute("aria-expanded", String(open));
  updateHeaderScrollState();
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
