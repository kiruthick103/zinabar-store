/**
 * ZINABAR storefront bootstrap, client router, catalog loader, and event wiring.
 */
import { esc } from "/shared/format.js";
import {
  $, bagLines, findProduct, getConsent, migrateLegacyBagKeys,
  setConsent, showConsentBanner, state, trackEvent
} from "./lib/state.js";
import { initAuth, signInEmail, signInGoogle, signOutGoogle, signUpEmail } from "./lib/auth.js";
import { closeProfMenu, initAnnouncementTicker, renderHeaderShell, renderProfMenu, toggleMobSearch, toggleProfMenu } from "./components/header.js";
import { buildHero, renderCatTiles, renderPromoBanners, renderQuickCollections, scrollCats, setSlide, stepSlide } from "./components/hero.js";
import { browse as browseBase, buildNav, clearFilter as clearFilterBase, closeFilters, openFilters, parseShopPath, renderCatalogGrid } from "./components/filters.js";
import {
  copyProductLink, currentProductId, panZoom, pickPageColor, pickSize,
  renderProductDetail, setMainImg, setRevRating, submitReview, toggleZoom
} from "./components/product-page.js";
import {
  add, addFromQv, applyCouponCode, checkout, like, openBag, openQuickView,
  pickQvColor, pickQvSize, qty, registerDrawerHooks, renderDrawersShell, rmLine, saveDraft, sum, toast, toggleAddr
} from "./components/drawers.js";
import { applySettingsToUi as applyFooterSettings, initFooterAccordions, renderFooterShell, sendInlineDropAlert, sendNewsletter } from "./components/footer.js";
import {
  customerOrderAction, deleteAccountNow, loadProfile, openReturnPrompt,
  registerProfileHooks, renderAccountPage, renderAccountPageOnly, saveAddressForm,
  savePersonalDetails, savePrefsForm, saveProfilePatch, setEditAddr, showInvoice
} from "./components/profile.js";
import { getPageDef, sendContact, trackOrderLookup } from "./components/pages.js";

function mountChrome() {
  const hdRoot = $("headerRoot");
  const ftRoot = $("footerRoot");
  const drRoot = $("drawersRoot");
  if (hdRoot) hdRoot.innerHTML = renderHeaderShell();
  if (ftRoot) ftRoot.innerHTML = renderFooterShell();
  if (drRoot) drRoot.innerHTML = renderDrawersShell();
}

function browse(f = {}, opts = {}) {
  browseBase(f, opts, render);
}

function clearFilter(key) {
  clearFilterBase(key, render);
}

function toggleQuick(k) {
  state.activeQuick = state.activeQuick === k ? "" : k;
  render();
}

function openQuick(k) {
  state.activeQuick = k;
  render();
  scrollToEl("quick-collections");
}

function openProduct(id, e) {
  if (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) return;
  if (e) e.preventDefault();
  if (location.protocol === "file:") location.hash = `p-${id}`;
  else { history.pushState({}, "", `/product/${id}`); route(); }
  scrollTo(0, 0);
}

function goHome(hash = "", e) {
  if (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) return;
  if (e) e.preventDefault();
  const target = hash ? `/#${hash}` : "/";
  if (location.protocol === "file:") location.hash = hash;
  else { history.pushState({}, "", target); route(); }
  scrollTo(0, 0);
}

function scrollToEl(id) {
  if (location.hash || location.pathname.startsWith("/product/") || location.pathname.startsWith("/account") || location.pathname.startsWith("/shop/")) {
    history.pushState("", document.title, "/");
  }
  route();
  $(id)?.scrollIntoView();
}

function openAccountTab(tab = "details") {
  state.accTab = tab;
  if (location.protocol === "file:") location.hash = `account-${tab}`;
  else { history.pushState({}, "", tab === "details" ? "/account" : `/account/${tab}`); route(); }
  closeProfMenu();
  scrollTo(0, 0);
}

function showWish() {
  closeProfMenu();
  browse({ wish: true });
}

function showOrders() {
  openAccountTab("orders");
}

function openAccountOrLogin() {
  if (state.fbUser) openAccountTab("details");
  else signInGoogle({ goAccount: true }, toast);
}

function addFromProductPage(id) {
  add(id, $("ps")?.value || "", state.pColor || "");
}

function route() {
  const h = location.hash.slice(1);
  const pathAcc = location.pathname.match(/^\/account(?:\/([^/]+))?/);
  if (pathAcc) {
    state.accTab = pathAcc[1] || "details";
    state.pCurId = null;
    renderAccountPage();
    return;
  }
  if (h === "account" || h.startsWith("account-")) {
    state.accTab = h.startsWith("account-") ? h.slice(8) : "details";
    state.pCurId = null;
    renderAccountPage();
    return;
  }
  const pg = getPageDef(h);
  const pid = pg ? "" : currentProductId();
  const p = pid ? findProduct(pid) : null;
  $("home").hidden = Boolean(p || pg || pid);
  $("product").hidden = !(p || (!pg && pid));
  $("page").hidden = !pg;

  if (pg) {
    state.pCurId = null;
    document.title = `${pg.title} | ${state.SETTINGS.storeName || "ZINABAR"}`;
    $("page").innerHTML = `<section class="page"><div class="crumbs"><a href="/" onclick="goHome('',event)">Home</a> / <span>${esc(pg.title)}</span></div><h2>${esc(pg.title)}</h2>${pg.body}</section>`;
    trackEvent("page_view");
    return;
  }
  if (!p) {
    state.pCurId = null;
    if (pid) {
      if (!state.catalogLoaded) {
        $("product").innerHTML = `<section class="two"><div class="skel skel-img"></div><div><div class="skel skel-line"></div><div class="skel skel-line sm" style="margin-top:12px"></div></div></section>`;
        return;
      }
      document.title = `Product not found | ${state.SETTINGS.storeName || "ZINABAR"}`;
      $("product").innerHTML = `<section class="page"><div class="empty"><h3>Product not found</h3><p>This item may have sold out or been removed.</p><button type="button" class="cta" onclick="goHome('')">Browse all styles</button></div></section>`;
      return;
    }
    document.title = `${state.SETTINGS.storeName || "ZINABAR"} | Last season’s best. At surplus prices.`;
    return;
  }

  renderProductDetail(p);
}

function render() {
  renderCatTiles();
  const newest = [...state.items].sort((a, b) => b.id - a.id);
  renderCatalogGrid(newest);
  renderQuickCollections(newest, toggleQuick, browse);
  if ($("bc")) $("bc").textContent = bagLines().reduce((acc, l) => acc + l.n, 0);
  if ($("wc")) $("wc").textContent = state.wish.filter(findProduct).length;
  route();
}

function applySettingsToUi() {
  applyFooterSettings(renderPromoBanners);
}

const skelHtml = (n = 4) => Array.from({ length: n }, () => '<div class="skel-card"><div class="skel skel-img"></div><div class="skel skel-line"></div><div class="skel skel-line sm"></div></div>').join("");
let skelTimer;
function renderFiltered() {
  clearTimeout(skelTimer);
  $("grid").innerHTML = skelHtml(4);
  const c = $("fc").value;
  const sub = $("fsub").value;
  if (location.protocol !== "file:") {
    let next = "/";
    if (c && sub) next = `/shop/${c.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}/${sub.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    else if (c) next = `/shop/${c.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    if (location.pathname !== next || location.hash) history.pushState({}, "", next);
  }
  skelTimer = setTimeout(render, 120);
}

async function bootCatalog() {
  try {
    const [pRes] = await Promise.all([fetch("/api/products"), fetch("/api/reviews")]);
    if (pRes.ok && (pRes.headers.get("content-type") || "").includes("application/json")) {
      const data = await pRes.json();
      state.items = Array.isArray(data.items) ? data.items : [];
      if (Array.isArray(data.cats) && data.cats.length) state.CATS = data.cats;
      if (data.subcats) state.SUBCATS = data.subcats;
      if (Array.isArray(data.hidden)) state.HIDDEN_CATS = data.hidden;
      if (data.settings) {
        state.SETTINGS = { ...state.SETTINGS, ...data.settings };
        state.SHIP = [
          ["Standard delivery, 4 to 6 days", state.SETTINGS.standardShipFee ?? 79],
          ["Express delivery, 1 to 2 days", state.SETTINGS.expressShipFee ?? 149],
          ["Same-day local, selected PIN codes", state.SETTINGS.sameDayShipFee ?? 199],
          ["Store pickup", state.SETTINGS.pickupFee ?? 0]
        ];
      }
      if (Array.isArray(data.banners)) state.BANNERS = data.banners;
      migrateLegacyBagKeys();
      buildNav();
      applySettingsToUi();
    }
  } catch {}
  state.catalogLoaded = true;
  parseShopPath(browse);
  render();
}

const hooks = {
  render,
  renderProfMenu,
  renderAccountPage,
  renderAccountPageOnly,
  loadProfile,
  openBag,
  openAccountTab,
  applySettingsToUi,
  goHome
};
registerDrawerHooks(hooks);
registerProfileHooks(hooks);

mountChrome();
buildNav();
buildHero(browse);
initAnnouncementTicker();
initFooterAccordions();

["fc", "fsub", "fa", "fs", "fcol", "fm", "fmin", "fmax", "fdisc", "so", "fi"].forEach(id => {
  if ($(id)) $(id).onchange = renderFiltered;
});
$("fc")?.addEventListener("change", () => { $("fsub").value = ""; });
if ($("q")) $("q").oninput = () => { if (location.hash) location.hash = ""; renderFiltered(); $("shop")?.scrollIntoView(); };
window.addEventListener("hashchange", () => { route(); if (location.hash) scrollTo(0, 0); });
window.addEventListener("popstate", () => { if (!parseShopPath(browse)) route(); scrollTo(0, 0); });
document.addEventListener("click", e => { if (!$("profWrap")?.contains(e.target)) closeProfMenu(); });
$("bagDrawer")?.addEventListener("click", e => { if (e.target === $("bagDrawer")) $("bagDrawer").close(); });
$("qvDialog")?.addEventListener("click", e => { if (e.target === $("qvDialog")) $("qvDialog").close(); });
$("box")?.addEventListener("click", e => { if (e.target === $("box")) $("box").close(); });

if (!getConsent()) showConsentBanner();
else if (getConsent() === "accepted") {
  trackEvent("page_view");
  setInterval(() => trackEvent("heartbeat"), 20000);
}

Object.assign(window, {
  $, browse, toggleQuick, openQuick, scrollToEl, add, addFromProductPage, like, qty, rmLine, openBag, checkout, applyCouponCode,
  pickSize, pickPageColor, setMainImg, toggleZoom, panZoom,
  showOrders, showWish, openAccountOrLogin, openAccountTab, toggleProfMenu, closeProfMenu,
  signInGoogle: opts => signInGoogle(opts, toast),
  signOutGoogle: () => signOutGoogle(hooks),
  signInEmail, signUpEmail,
  openQuickView, pickQvColor, pickQvSize, addFromQv, toggleMobSearch, scrollCats,
  savePersonalDetails, saveAddressForm, savePrefsForm, saveProfilePatch, deleteAccountNow,
  setEditAddr, renderAccountPage, saveDraft,
  showInvoice, customerOrderAction, openReturnPrompt,
  openFilters, closeFilters, clearFilter, setSlide, stepSlide,
  sendContact, sendNewsletter, sendInlineDropAlert, trackOrderLookup, sum, toggleAddr, openProduct, goHome,
  copyProductLink, setRevRating, submitReview, setConsent, showConsentBanner
});

applySettingsToUi();
renderCatTiles();
renderProfMenu();
parseShopPath(browse);
route();
initAuth(hooks);
bootCatalog();
