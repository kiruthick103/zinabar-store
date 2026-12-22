/**
 * Classic white header matching ZINABAR f0b5432:
 * ZINABAR wordmark left, Search box right, Account / Wishlist (0) / Bag (0) buttons,
 * and horizontally scrollable category text links below.
 */
import { esc } from "/shared/format.js";
import { $, findProduct, state } from "../lib/state.js";

export function renderHeaderShell() {
  const catLinks = state.CATS.filter(c => !state.HIDDEN_CATS.includes(c))
    .map(c => `<a href="#shop" data-cat="${esc(c)}" onclick="event.preventDefault();browse({cat:this.dataset.cat})">${esc(c)}</a>`)
    .join("");

  return `<div class="bar" id="annBar" data-c="announce" aria-live="polite">
  <span id="annText">New surplus drops in limited quantities. Free standard delivery above ₹1,999.</span>
</div>
<header data-c="header">
  <div class="hd-inner">
    <a class="logo" data-c="logo" href="/shop" onclick="goHome('',event)" aria-label="ZINABAR Shop Home"><img class="zn-icon" src="/brand/zinabar-icon.png" width="32" height="32" alt="ZINABAR" decoding="async"><span>ZINABAR</span></a>
    <div class="hd-search" id="hdSearch">
      <input id="q" data-c="search" type="search" placeholder="Search" aria-label="Search">
    </div>
    <div class="hd-actions" data-c="icons">
      <div class="prof-wrap" id="profWrap">
        <button type="button" id="authBtn" onclick="toggleProfMenu()" aria-haspopup="true" aria-expanded="false">Account</button>
        <div class="prof-menu" id="profMenu" hidden></div>
      </div>
      <button type="button" onclick="showWish()">Wishlist (<span id="wc">0</span>)</button>
      <button type="button" class="cta" data-c="btn" onclick="openBag({trackCheckout:true})">Bag (<span id="bc">0</span>)</button>
    </div>
    <nav class="cat-nav" id="catNav" data-c="nav" aria-label="Categories">${catLinks}</nav>
  </div>
</header>`;
}

export function renderProfMenu() {
  const btn = $("authBtn");
  const menu = $("profMenu");
  if (!btn || !menu) return;
  const wishCount = state.wish.filter(findProduct).length;
  if (!state.fbUser) {
    btn.textContent = "Account";
    menu.innerHTML = `
      <button type="button" onclick="openAccountTab('details')"><b>Profile &amp; Sign in</b></button>
      <button type="button" onclick="closeProfMenu();signInGoogle({goAccount:true})">Sign in with Google</button>
      <button type="button" onclick="closeProfMenu();showWish()">Wishlist (${wishCount})</button>`;
    return;
  }
  const pic = state.profileData?.photo || state.fbUser.photoURL;
  const first = (state.profileData?.name || state.fbUser.displayName || "Account").split(" ")[0];
  btn.innerHTML = `${pic ? `<img class="prof-av" src="${esc(pic)}" alt="${esc(first)} avatar">` : ""}${esc(first)}`;
  menu.innerHTML = `
    ${state.isAdminUser ? '<button type="button" onclick="location.href=\'/admin/analytics\'"><b>Admin Analytics ↗</b></button>' : ""}
    <button type="button" onclick="openAccountTab('details')">Profile</button>
    <button type="button" onclick="openAccountTab('orders')">Orders (${state.orders.length})</button>
    <button type="button" onclick="openAccountTab('chat')">Chat with Owner</button>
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
  $("q")?.focus();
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
