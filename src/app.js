/**
 * ZINABAR storefront bootstrap, client router (real URLs + 404), dynamic SEO/OG/JSON-LD, and event wiring.
 */
import { asset, esc, rs } from "/shared/format.js";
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
  renderProductDetail, setMainImg, setRevRating, submitReview, toggleZoom, updateProductSchema
} from "./components/product-page.js";
import {
  add, addFromQv, applyCouponCode, checkout, like, openBag, openQuickView,
  pickQvColor, pickQvSize, qty, registerDrawerHooks, renderDrawersShell, rmLine, saveDraft, sum, toast, toggleAddr
} from "./components/drawers.js";
import { applySettingsToUi, initFooterAccordions, renderFooterShell, sendInlineDropAlert, sendNewsletter } from "./components/footer.js";
import {
  customerOrderAction, deleteAccountNow, loadCustomerChat, loadProfile, openReturnPrompt,
  registerProfileHooks, renderAccountPage, renderAccountPageOnly, saveAddressForm,
  savePersonalDetails, savePrefsForm, saveProfilePatch, sendCustomerChat, setEditAddr, showInvoice
} from "./components/profile.js";
import { getPageDef, PAGE_SLUGS, sendContact, trackOrderLookup } from "./components/pages.js";

function mountChrome() {
  if ($("headerRoot")) $("headerRoot").innerHTML = renderHeaderShell();
  if ($("footerRoot")) $("footerRoot").innerHTML = renderFooterShell();
  if ($("drawersRoot")) $("drawersRoot").innerHTML = renderDrawersShell();
}

function updateHeadMeta({ title, description, canonicalPath = location.pathname, ogImage = "/collections/hero.jpg", noindex = false }) {
  document.title = title;
  const setMeta = (sel, attr, val) => {
    const el = document.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  };
  const canon = location.origin + (canonicalPath.startsWith("/") ? canonicalPath : "/" + canonicalPath);
  const imgUrl = ogImage.startsWith("http") ? ogImage : location.origin + asset(ogImage);
  setMeta('meta[name="description"]', "content", description);
  setMeta('link[rel="canonical"]', "href", canon);
  setMeta('meta[property="og:title"]', "content", title);
  setMeta('meta[property="og:description"]', "content", description);
  setMeta('meta[property="og:url"]', "content", canon);
  setMeta('meta[property="og:image"]', "content", imgUrl);
  setMeta('meta[name="twitter:title"]', "content", title);
  setMeta('meta[name="twitter:description"]', "content", description);
  setMeta('meta[name="twitter:image"]', "content", imgUrl);

  let rob = document.querySelector('meta[name="robots"]');
  if (noindex) {
    if (!rob) {
      rob = document.createElement("meta");
      rob.name = "robots";
      document.head.appendChild(rob);
    }
    rob.content = "noindex,nofollow";
  } else if (rob) {
    rob.remove();
  }
}

function browse(f = {}, opts = {}) {
  browseBase(f, opts, render);
}

function clearFilter(key) {
  clearFilterBase(key, render);
}

function openPage(slug, e) {
  if (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) return;
  if (e) e.preventDefault();
  const clean = slug === "track" ? "track-order" : slug;
  if (location.protocol === "file:") location.hash = clean;
  else { history.pushState({}, "", "/" + clean); route(); }
  scrollTo(0, 0);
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
  if (hash && PAGE_SLUGS.has(hash)) return openPage(hash, null);
  const target = hash ? `/shop#${hash}` : "/shop";
  if (location.protocol === "file:") location.hash = hash;
  else { history.pushState({}, "", target); route(); }
  scrollTo(0, 0);
}

function scrollToEl(id) {
  if (location.hash || location.pathname !== "/shop") {
    history.pushState("", document.title, "/shop");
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
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const pathSlug = path.startsWith("/") ? path.slice(1) : path;
  const h = location.hash.slice(1);
  const storeName = state.SETTINGS.storeName || "ZINABAR";

  const pathAcc = path.match(/^\/account(?:\/([^/]+))?/);
  if (pathAcc) {
    state.accTab = pathAcc[1] || "details";
    state.pCurId = null;
    updateProductSchema(null);
    updateHeadMeta({
      title: `My Account | ${storeName}`,
      description: `Manage your ${storeName} profile, saved addresses, orders, and wishlist.`,
      canonicalPath: path,
      noindex: true
    });
    renderAccountPage();
    return;
  }
  if (h === "account" || h.startsWith("account-")) {
    state.accTab = h.startsWith("account-") ? h.slice(8) : "details";
    state.pCurId = null;
    updateProductSchema(null);
    renderAccountPage();
    return;
  }

  const pageKey = PAGE_SLUGS.has(pathSlug) ? pathSlug : (PAGE_SLUGS.has(h) ? h : "");
  const pg = pageKey ? getPageDef(pageKey) : null;
  const pid = pg ? "" : currentProductId();
  const p = pid ? findProduct(pid) : null;

  const isKnownHomeOrShop = path === "/" || path === "/shop" || path.startsWith("/shop/");
  const is404 = !pg && !pid && !isKnownHomeOrShop;

  $("home").hidden = Boolean(p || pg || pid || is404);
  $("product").hidden = !(p || (!pg && pid));
  $("page").hidden = !(pg || is404);

  if (pg) {
    state.pCurId = null;
    updateProductSchema(null);
    updateHeadMeta({
      title: `${pg.title} | ${storeName}`,
      description: pg.desc || `${pg.title} — ${storeName}`,
      canonicalPath: "/" + pg.slug
    });
    $("page").innerHTML = `<section class="page"><div class="crumbs"><a href="/" onclick="goHome('',event)">Home</a> / <span>${esc(pg.title)}</span></div><h2>${esc(pg.title)}</h2>${pg.body}</section>`;
    trackEvent("page_view");
    return;
  }

  if (is404) {
    state.pCurId = null;
    updateProductSchema(null);
    updateHeadMeta({
      title: `Page not found (404) | ${storeName}`,
      description: `The requested page could not be found on ${storeName}.`,
      canonicalPath: path,
      noindex: true
    });
    $("page").innerHTML = `<section class="page"><div class="empty"><img src="/brand/zinabar-icon.png" width="48" height="48" alt="ZINABAR" style="border-radius:10px;display:block;margin:0 auto 12px" loading="lazy"><h2>Page not found</h2><p class="card-meta">We couldn’t find <code>${esc(path)}</code>. Explore our current catalog or return home.</p><div class="row" style="justify-content:center;margin-top:16px"><button type="button" class="cta" onclick="goHome('')">Back to Home</button><a href="/contact" class="pill-btn" style="text-decoration:none;display:inline-flex;align-items:center" onclick="openPage('contact',event)">Contact Support</a></div></div></section>`;
    return;
  }

  if (!p) {
    state.pCurId = null;
    if (pid) {
      if (!state.catalogLoaded) {
        $("product").innerHTML = `<section class="two"><div class="skel skel-img"></div><div><div class="skel skel-line"></div><div class="skel skel-line sm" style="margin-top:12px"></div></div></section>`;
        return;
      }
      updateProductSchema(null);
      updateHeadMeta({
        title: `Product not found | ${storeName}`,
        description: `This item is no longer available on ${storeName}.`,
        canonicalPath: path,
        noindex: true
      });
      $("product").innerHTML = `<section class="page"><div class="empty"><img src="/brand/zinabar-icon.png" width="48" height="48" alt="ZINABAR" style="border-radius:10px;display:block;margin:0 auto 12px" loading="lazy"><h2>Product not found</h2><p class="card-meta">This item may have sold out or been removed.</p><button type="button" class="cta" onclick="goHome('')">Browse all styles</button></div></section>`;
      return;
    }
    updateProductSchema(null);
    updateHeadMeta({
      title: `Shop | ${storeName}`,
      description: `Shop curated streetwear surplus at ${storeName}. Free standard delivery above ${rs(state.SETTINGS.freeShipMin ?? 1999)}.`,
      canonicalPath: path === "/" ? "/shop" : path
    });
    return;
  }

  updateHeadMeta({
    title: `${p.name} — ${rs(p.price)} | ${storeName}`,
    description: p.desc || `${p.name} (${p.cat}) at surplus price ${rs(p.price)} on ${storeName}.`,
    canonicalPath: `/product/${p.id}`,
    ogImage: p.imgs?.[0] || "/collections/hero.jpg"
  });
  renderProductDetail(p);
}

function toggleQuick(k) {
  state.activeQuick = state.activeQuick === k ? "" : k;
  render();
}

let revealIo = null;

function observeMotionElements() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const targets = document.querySelectorAll(".cats-sec, .price-strip, .quick-sec, #grid .card, #quickPanelGrid .card");
  if (reduced || !("IntersectionObserver" in window)) {
    targets.forEach(el => {
      el.classList.remove("zn-reveal");
      el.classList.add("in");
    });
    return;
  }
  if (!revealIo) {
    revealIo = new IntersectionObserver(entries => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          revealIo.unobserve(en.target);
        }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
  }
  targets.forEach((el, idx) => {
    if (el.classList.contains("in")) return;
    if (el.classList.contains("card")) {
      el.style.transitionDelay = `${Math.min(idx % 4, 3) * 45}ms`;
    }
    el.classList.add("zn-reveal");
    revealIo.observe(el);
  });
}

function initScrollProgress() {
  const bar = $("znScrollProg");
  if (!bar || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ticking = false;
  const update = () => {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / max));
    bar.style.transform = `scaleX(${ratio})`;
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

function renderModernRail(newest) {
  const sec = $("modernRailSec");
  const el = $("rail");
  if (!sec || !el) return;
  const list = (newest || []).slice(0, 8);
  const isModern = document.documentElement.getAttribute("data-ui") === "modern";
  if (!isModern || list.length < 3) {
    sec.hidden = true;
    el.innerHTML = "";
    return;
  }
  sec.hidden = false;
  const hanger = '<svg class="hanger" viewBox="0 0 120 44" aria-hidden="true"><path d="M60 4c0-3 7-3 7 2 0 4-4 5-7 8v6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M60 20 6 38h108z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  el.innerHTML = list.map((p, i) => {
    const img = asset(p.imgs?.[0] || p.fallback || "collections/hero.jpg");
    const colName = p.colors?.[0]?.name || "";
    const meta = [colName, p.fabric || ""].filter(Boolean).join(" / ");
    return `<a class="rail-item" href="/product/${p.id}" onclick="openProduct(${p.id},event)">${hanger}<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy"><span class="idx">${String(i + 1).padStart(2, "0")}</span><strong>${esc(p.name)}</strong><span class="micro">${esc(meta)}</span></a>`;
  }).join("");
  const c = $("railCount");
  if (c) c.textContent = String(list.length).padStart(2, "0");
  const step = d => el.scrollBy({ left: d * el.clientWidth * 0.8, behavior: "smooth" });
  const prevBtn = sec.querySelector(".rail-arrow.prev");
  const nextBtn = sec.querySelector(".rail-arrow.next");
  if (prevBtn) prevBtn.onclick = () => step(-1);
  if (nextBtn) nextBtn.onclick = () => step(1);
}

function render() {
  renderCatTiles();
  renderPromoBanners();
  const newest = [...state.items].sort((a, b) => b.id - a.id);
  renderModernRail(newest);
  renderQuickCollections(newest, browse);
  renderCatalogGrid(newest);
  if ($("bc")) $("bc").textContent = bagLines().reduce((acc, l) => acc + l.n, 0);
  if ($("wc")) $("wc").textContent = state.wish.filter(findProduct).length;
  route();
  observeMotionElements();
}

const skelHtml = (n = 4) => Array.from({ length: n }, () => '<div class="skel-card"><div class="skel skel-img"></div><div class="skel skel-line"></div><div class="skel skel-line sm"></div></div>').join("");
let skelTimer;
function renderFiltered() {
  cancelAnimationFrame(skelTimer);
  const c = $("fc").value;
  const sub = $("fsub").value;
  if (location.protocol !== "file:") {
    let next = "/shop";
    if (c && sub) next = `/shop/${c.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}/${sub.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    else if (c) next = `/shop/${c.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    if (location.pathname !== next || location.hash) history.pushState({}, "", next);
  }
  skelTimer = requestAnimationFrame(render);
}

function applyCatalogPayload(data) {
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

async function bootCatalog() {
  // Hydrate immediately from session cache (60s SWR) so navigation feels instant
  try {
    const raw = sessionStorage.getItem("zn_catalog_cache");
    if (raw) {
      const cached = JSON.parse(raw);
      if (cached?.data && Date.now() - Number(cached.ts || 0) < 60000) {
        applyCatalogPayload(cached.data);
        state.catalogLoaded = true;
        parseShopPath(browse);
        render();
      }
    }
  } catch { }

  try {
    const pRes = await fetch("/api/products");
    if (pRes.ok && (pRes.headers.get("content-type") || "").includes("application/json")) {
      const data = await pRes.json();
      try { sessionStorage.setItem("zn_catalog_cache", JSON.stringify({ ts: Date.now(), data })); } catch { }
      applyCatalogPayload(data);
    }
  } catch { }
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
initScrollProgress();

["fc", "fsub", "fa", "fs", "fcol", "fm", "fmin", "fmax", "fdisc", "so", "fi"].forEach(id => {
  if ($(id)) $(id).onchange = renderFiltered;
});
$("fc")?.addEventListener("change", () => { $("fsub").value = ""; });
if ($("q")) $("q").oninput = () => { if (location.hash) location.hash = ""; renderFiltered(); $("shop")?.scrollIntoView(); };
window.addEventListener("hashchange", () => { route(); if (location.hash) scrollTo(0, 0); });
window.addEventListener("popstate", () => { if (!parseShopPath(browse)) route(); scrollTo(0, 0); });
window.addEventListener("zinabar:ui", () => renderModernRail([...state.items].sort((a, b) => b.id - a.id)));
document.addEventListener("click", e => { if (!$("profWrap")?.contains(e.target)) closeProfMenu(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeFilters();
    closeProfMenu();
  }
});
$("bagDrawer")?.addEventListener("click", e => { if (e.target === $("bagDrawer")) $("bagDrawer").close(); });
$("qvDialog")?.addEventListener("click", e => { if (e.target === $("qvDialog")) $("qvDialog").close(); });
$("box")?.addEventListener("click", e => { if (e.target === $("box")) $("box").close(); });

if (!getConsent()) showConsentBanner();
else if (getConsent() === "accepted") {
  trackEvent("page_view");
  setInterval(() => { if (!document.hidden) trackEvent("heartbeat"); }, 25000);
}

Object.assign(window, {
  $, browse, toggleQuick, scrollToEl, add, addFromProductPage, like, qty, rmLine, openBag, checkout, applyCouponCode,
  pickSize, pickPageColor, setMainImg, toggleZoom, panZoom,
  showOrders, showWish, openAccountOrLogin, openAccountTab, toggleProfMenu, closeProfMenu,
  signInGoogle: opts => signInGoogle(opts, toast),
  signOutGoogle: () => signOutGoogle(hooks),
  signInEmail, signUpEmail,
  openQuickView, pickQvColor, pickQvSize, addFromQv, toggleMobSearch, scrollCats,
  savePersonalDetails, saveAddressForm, savePrefsForm, saveProfilePatch, deleteAccountNow,
  loadCustomerChat, sendCustomerChat,
  setEditAddr, renderAccountPage, saveDraft,
  showInvoice, customerOrderAction, openReturnPrompt,
  openFilters, closeFilters, clearFilter, setSlide, stepSlide,
  sendContact, sendNewsletter, sendInlineDropAlert, trackOrderLookup, sum, toggleAddr, openProduct, openPage, goHome,
  copyProductLink, setRevRating, submitReview, setConsent, showConsentBanner
});

applySettingsToUi();
renderCatTiles();
renderProfMenu();
parseShopPath(browse);
route();
initAuth(hooks);
bootCatalog();
