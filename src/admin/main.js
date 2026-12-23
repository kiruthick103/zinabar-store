/**
 * ZINABAR Admin Portal client controller (analytics, products, categories, orders, customers, marketing, inbox, settings).
 */
import { CATS as DEF_CATS, DEFAULT_INTRO, SUBCATS as DEF_SUBCATS } from "/shared/catalog-meta.js";
import { esc, rs } from "/shared/format.js";

const boot = document.getElementById("admBoot")?.dataset || {};
let CATS = [...DEF_CATS];
let SUBCATS = structuredClone(DEF_SUBCATS);
let HIDDEN_CATS = [];
const $ = id => document.getElementById(id);
const tot = p => Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);

let items = [], orders = [], reviews = [], subscribers = [], customers = [], coupons = [], banners = [], settings = {}, audit = [];
let imgs = [], colors = [];
let currentTab = boot.initialTab || "analytics";
let analyticsData = null, lineDays = 7, trendChart = null, topChart = null, funnelChart = null, stateChart = null, introFunnelChart = null, pollTimer = null, sbClient = null;

async function api(url, opts = {}) {
  const res = await fetch(url, opts);
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/csv")) return res;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { location.href = "/admin"; throw new Error("Unauthorized"); }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const TAB_TITLES = {
  analytics: "Analytics",
  products: "Products",
  categories: "Categories",
  orders: "Orders",
  customers: "Customers",
  marketing: "Coupons, Banners & Reviews",
  intro: "Intro Page",
  chat: "Chat",
  settings: "Settings & Audit",
  checklist: "Launch Checklist"
};

function switchTab(name, push = true) {
  currentTab = name;
  document.title = "ZINABAR Admin | " + (TAB_TITLES[name] || name);
  document.querySelectorAll(".tab").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  document.querySelectorAll("main > section").forEach(s => { s.hidden = s.id !== "tab-" + name; });
  if (push) {
    const dest = name === "analytics" ? "/admin/analytics" : "/admin/" + name;
    if (location.pathname !== dest) history.pushState({}, "", dest);
  }
  clearInterval(pollTimer);
  if (name === "analytics") {
    loadAnalytics();
    pollTimer = setInterval(() => { if (!document.hidden) loadAnalytics(); }, 10000);
  } else if (name === "categories") {
    renderCatManager();
  } else if (name === "customers") {
    loadCustomers();
  } else if (name === "intro") {
    loadIntroEditor();
  } else if (name === "chat") {
    loadAdminChats();
    pollTimer = setInterval(() => { if (!document.hidden) loadAdminChats(); }, 6000);
  } else if (name === "settings") {
    loadSettingsAndAudit();
  } else if (name === "checklist") {
    loadChecklist();
  }
}

window.addEventListener("popstate", () => {
  const seg = location.pathname.replace(/^\/admin\/?/, "") || "analytics";
  switchTab(seg, false);
});

// ---- ANALYTICS ----
function setLineDays(d) {
  lineDays = d;
  $("btnLine7").className = d === 7 ? "btn sm" : "sm";
  $("btnLine30").className = d === 30 ? "btn sm" : "sm";
  renderTrendChart();
}

function exportAnalyticsCsv() {
  const r = $("anRange").value;
  location.href = "/api/admin/analytics?format=csv&range=" + encodeURIComponent(r);
}

const EV_VERBS = {
  intro_view: "viewed intro",
  intro_enter: "clicked latest drop on",
  intro_skip: "skipped intro on",
  intro_mood_click: "clicked mood tile on",
  intro_drop_signup: "signed up for drops on",
  login: "logged in on",
  logout: "logged out on",
  page_view: "visited",
  product_view: "viewed",
  add_to_cart: "added",
  remove_from_cart: "removed",
  wishlist: "wishlisted",
  begin_checkout: "started checkout on",
  purchase: "purchased"
};

function formatActivitySentence(e) {
  const actor = e.user_name || "Guest";
  const place = e.city ? " from " + e.city : (e.state ? " from " + e.state : "");
  const verb = EV_VERBS[e.type] || e.type;
  const target = e.product_name || e.page || "/";
  const tail = e.type === "add_to_cart" ? " to cart" : (e.type === "remove_from_cart" ? " from cart" : (e.type === "purchase" && e.value ? " (" + rs(e.value) + ")" : ""));
  return actor + place + " " + verb + " " + target + tail;
}

function renderTrendChart() {
  if (!analyticsData || !window.Chart || !$("chTrend")) return;
  const series = lineDays === 30 ? (analyticsData.series30 || []) : (analyticsData.series7 || []);
  const labels = series.map(x => x.date.slice(5));
  const rev = series.map(x => x.revenue);
  const ord = series.map(x => x.orders);
  const css = getComputedStyle(document.documentElement);
  const accentCol = css.getPropertyValue("--red").trim() || "#D9232E";
  const inkCol = css.getPropertyValue("--ink").trim() || "#141414";
  if (trendChart) trendChart.destroy();
  trendChart = new window.Chart($("chTrend"), {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Revenue (₹)", data: rev, borderColor: accentCol, backgroundColor: accentCol, tension: 0.25, yAxisID: "y" },
        { label: "Orders", data: ord, borderColor: inkCol, backgroundColor: inkCol, tension: 0.25, yAxisID: "y1" }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { type: "linear", position: "left", beginAtZero: true },
        y1: { type: "linear", position: "right", beginAtZero: true, grid: { drawOnChartArea: false } }
      }
    }
  });
}

function renderBreakdownCharts(d) {
  if (!window.Chart) return;
  const css = getComputedStyle(document.documentElement);
  const accentCol = css.getPropertyValue("--red").trim() || "#D9232E";
  const inkCol = css.getPropertyValue("--ink").trim() || "#141414";
  const lineCol = css.getPropertyValue("--line").trim() || "#E5E5E5";

  const topEl = $("chTopProds");
  if (topEl) {
    if (topChart) topChart.destroy();
    const tops = (d.topProducts || []).slice(0, 5);
    topChart = new window.Chart(topEl, {
      type: "bar",
      data: {
        labels: tops.length ? tops.map(p => p.name.slice(0, 18)) : ["No data"],
        datasets: [{ label: "Revenue (₹)", data: tops.length ? tops.map(p => p.revenue || 0) : [0], backgroundColor: accentCol }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: lineCol } }, x: { grid: { display: false } } } }
    });
  }

  const funEl = $("chFunnel");
  if (funEl) {
    if (funnelChart) funnelChart.destroy();
    const funnel = d.funnel || [];
    funnelChart = new window.Chart(funEl, {
      type: "bar",
      data: {
        labels: funnel.length ? funnel.map(f => f.stage) : ["No data"],
        datasets: [{ label: "Count", data: funnel.length ? funnel.map(f => f.count || 0) : [0], backgroundColor: inkCol }]
      },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: { color: lineCol } }, y: { grid: { display: false } } } }
    });
  }

  const stEl = $("chStates");
  if (stEl) {
    if (stateChart) stateChart.destroy();
    const states = (d.stateOrders || []).slice(0, 8);
    stateChart = new window.Chart(stEl, {
      type: "bar",
      data: {
        labels: states.length ? states.map(s => s.state) : ["No data"],
        datasets: [{ label: "Orders", data: states.length ? states.map(s => s.orders || 0) : [0], backgroundColor: accentCol }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: lineCol } }, x: { grid: { display: false } } } }
    });
  }

  const ifEl = $("chIntroFunnel");
  if (ifEl) {
    if (introFunnelChart) introFunnelChart.destroy();
    const ifun = d.introFunnel || [];
    introFunnelChart = new window.Chart(ifEl, {
      type: "bar",
      data: {
        labels: ifun.length ? ifun.map(f => f.stage) : ["No data"],
        datasets: [{ label: "Sessions", data: ifun.length ? ifun.map(f => f.count || 0) : [0], backgroundColor: accentCol }]
      },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: lineCol } }, y: { grid: { display: false } } } }
    });
  }
}

function renderFeedRows(feed) {
  $("anFeed").innerHTML = (feed || []).slice(0, 50).map(e =>
    "<tr><td class='muted' style='white-space:nowrap'>" + new Date(e.created_at || Date.now()).toLocaleTimeString("en-IN") + "</td><td>" + esc(formatActivitySentence(e)) + "</td></tr>"
  ).join("") || "<tr><td colspan='2' class='muted'>No consented visitor events yet.</td></tr>";
}

let lastChecklist = null;

function mountModernAnalytics(d) {
  const el = $("modernAnalytics");
  if (!el || !d) return;
  if (!window.ZinabarIslands?.analytics && !window.ZinabarCharts?.mountBento) return;
  const k = d.kpis || {};
  const s30 = Array.isArray(d.series30) ? d.series30 : [];
  const series = s30.length ? s30 : (Array.isArray(d.series7) ? d.series7 : []);
  const mappedSeries = series.map(x => ({ label: String(x.date || "").slice(5), value: Number(x.revenue || 0) }));
  const curSeries = mappedSeries.slice(-14);
  const prevSeries = mappedSeries.length >= 28 ? mappedSeries.slice(0, 14) : [];
  const revenueMonth = s30.length ? s30.reduce((sum, x) => sum + Number(x.revenue || 0), 0) : null;
  const prevRevSum = prevSeries.length ? prevSeries.reduce((a, b) => a + b.value, 0) : 0;
  const curRevSum = curSeries.reduce((a, b) => a + b.value, 0);
  const revenueDeltaPct = prevRevSum > 0 ? ((curRevSum - prevRevSum) / prevRevSum) * 100 : null;
  const ordersToday = Number.isFinite(Number(k.ordersToday)) ? Number(k.ordersToday) : null;
  const revenueToday = Number.isFinite(Number(k.revenueToday)) ? Number(k.revenueToday) : null;
  const funnelArr = d.funnel || [];
  const visited = Number(funnelArr[0]?.count || 0);
  const added = Number(funnelArr[2]?.count || 0);
  const purchased = Number(funnelArr[funnelArr.length - 1]?.count || 0);
  const conversion = visited > 0 ? (purchased / visited) * 100 : null;
  const abandonRate = added > 0 ? Math.max(0, ((added - purchased) / added) * 100) : null;
  const pendingValue = 0; // revenueMonth already includes all non-cancelled orders; avoid double-counting
  const returnedCount = orders.filter(o => ["Returned", "Return Requested"].includes(o.status)).length;
  const returnRate = orders.length > 0 ? (returnedCount / orders.length) * 100 : null;
  const avgRating = reviews.length > 0
    ? reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length
    : null;
  const seenCust = new Set();
  const recentCustomers = [];
  for (const l of (d.logins || [])) {
    const key = String(l.email || l.name || "").trim().toLowerCase();
    if (!key || seenCust.has(key)) continue;
    seenCust.add(key);
    recentCustomers.push({ id: key, name: l.name || "Customer" });
    if (recentCustomers.length >= 8) break;
  }
  const goalVal = Number(settings.monthlyRevenueGoal);
  const goal = Number.isFinite(goalVal) && goalVal > 0 ? goalVal : null;
  const buyers = new Map();
  for (const o of orders) {
    const key = o.userEmail || o.email || o.phone || o.name;
    if (key) buyers.set(key, (buyers.get(key) || 0) + 1);
  }
  const repeatCustomers = buyers.size ? [...buyers.values()].filter(c => c > 1).length : null;
  const newCustomers = buyers.size ? [...buyers.values()].filter(c => c === 1).length : null;
  const payload = {
    revenueMonth,
    revenuePrevMonth: prevRevSum > 0 ? prevRevSum : null,
    revenueSeries: curSeries,
    prevSeries: prevSeries.length === curSeries.length ? prevSeries : [],
    revenueDeltaPct,
    ordersToday,
    ordersDeltaPct: null,
    aov: ordersToday > 0 && revenueToday != null ? Math.round(revenueToday / ordersToday) : null,
    conversion,
    abandonRate,
    pendingValue,
    goal,
    newCustomers,
    repeatCustomers,
    returnRate,
    checklist: lastChecklist,
    rating: avgRating,
    paymentMode: realPaymentMode,
    codEnabled: settings.codEnabled !== false,
    topProducts: (d.topProducts || []).map(p => ({
      name: p.name,
      price: p.orders > 0 ? Math.round(Number(p.revenue || 0) / p.orders) : 0,
      views: Number(p.views || 0),
      orders: Number(p.orders || 0)
    })),
    recentCustomers,
    visitorsSeries: curSeries.map(x => x.value),
    returningSharePct: buyers.size > 0 && repeatCustomers != null ? (repeatCustomers / buyers.size) * 100 : null,
    newVisitors: Number.isFinite(Number(k.visitorsNow)) ? Number(k.visitorsNow) : null,
    visitorsDeltaPct: null,
    peakHour: null,
    range: $("anRange")?.value || "30d"
  };

  if (window.ZinabarIslands?.analytics) {
    window.ZinabarIslands.analytics(el, payload);
  } else if (window.ZinabarCharts?.mountBento) {
    window.ZinabarCharts.mountBento(el, payload);
  }
}

window.ZinabarAdmin = Object.assign(window.ZinabarAdmin || {}, {
  onRange: r => {
    const sel = $("anRange");
    const mapped = r === "90d" ? "30d" : (["today", "7d", "30d"].includes(r) ? r : "7d");
    if (sel) sel.value = mapped;
    loadAnalytics();
  },
  setLive: on => {
    clearInterval(pollTimer);
    if (on && currentTab === "analytics") {
      pollTimer = setInterval(() => { if (!document.hidden) loadAnalytics(); }, 10000);
    }
  }
});

window.addEventListener("zinabar:ui", () => {
  if (analyticsData) mountModernAnalytics(analyticsData);
});

async function loadAnalytics() {
  try {
    const r = $("anRange").value;
    const d = await api("/api/admin/analytics?range=" + encodeURIComponent(r));
    analyticsData = d;
    mountModernAnalytics(d);
    const k = d.kpis || {};
    $("akVisitors").textContent = k.visitorsNow || 0;
    $("akOrders").textContent = k.ordersToday || 0;
    $("akRev").textContent = rs(k.revenueToday || 0);
    $("akCarts").textContent = k.itemsInCartsNow || 0;

    renderTrendChart();
    renderBreakdownCharts(d);

    const logins = d.logins || [];
    if ($("akLoginsCnt")) $("akLoginsCnt").textContent = logins.length;
    if ($("anLogins")) {
      $("anLogins").innerHTML = logins.map(l =>
        "<tr><td><b>" + esc(l.name) + "</b></td><td>" + esc(l.email || "—") + " <span class='badge'>" + esc(l.role || "customer") + "</span></td><td class='muted'>" + esc([l.device, l.location].filter(Boolean).join(" · ") || "Auth") + "</td><td class='muted'>" + (l.ts ? new Date(l.ts).toLocaleString("en-IN") : "—") + "</td></tr>"
      ).join("") || "<tr><td colspan='4' class='muted'>No logins recorded yet.</td></tr>";
    }

    const purch = d.purchases || [];
    if ($("akPurchasesCnt")) $("akPurchasesCnt").textContent = purch.length;
    if ($("anPurchases")) {
      $("anPurchases").innerHTML = purch.map(p =>
        "<tr><td><b>#" + esc(p.no) + "</b><div class='muted'>" + (p.ts ? new Date(p.ts).toLocaleString("en-IN") : "") + "</div></td><td><b>" + esc(p.name) + "</b><div class='muted'>" + esc([p.email, p.phone, p.location].filter(Boolean).join(" · ")) + "</div></td><td>" + esc(p.itemsText || "—") + "</td><td><b>" + rs(p.total) + "</b><div class='muted'>" + esc(p.status) + " · " + esc(p.pay) + "</div></td></tr>"
      ).join("") || "<tr><td colspan='4' class='muted'>No orders placed yet.</td></tr>";
    }

    const lv = d.liveVisitors || [];
    if ($("akLiveCnt")) $("akLiveCnt").textContent = lv.length;
    if ($("anLiveVisitors")) {
      $("anLiveVisitors").innerHTML = lv.map(v =>
        "<tr><td><b>" + esc(v.user) + "</b></td><td class='muted'>" + esc(v.page) + "</td><td class='muted'>" + esc([v.device, v.location].filter(Boolean).join(" · ")) + "</td><td>" + (v.cartItems > 0 ? "<b>" + v.cartItems + "</b> (" + rs(v.cartValue) + ")<div class='muted'>" + esc(v.cartSummary) + "</div>" : "<span class='muted'>Empty</span>") + "</td></tr>"
      ).join("") || "<tr><td colspan='4' class='muted'>No active visitors in the last 5 minutes.</td></tr>";
    }

    renderFeedRows(d.feed);

    $("anTopProds").innerHTML = (d.topProducts || []).map(p =>
      "<tr><td><b>" + esc(p.name) + "</b></td><td>" + p.views + "</td><td>" + p.orders + "</td><td>" + rs(p.revenue) + "</td></tr>"
    ).join("") || "<tr><td colspan='4' class='muted'>No product activity in range.</td></tr>";

    const funnel = d.funnel || [];
    const maxF = Math.max(1, ...funnel.map(f => f.count));
    $("anFunnel").innerHTML = funnel.map(f => {
      const w = Math.round((f.count / maxF) * 100);
      return "<div class='funnel-row'><b>" + esc(f.stage) + "</b><div class='funnel-bar'><div class='funnel-fill' style='width:" + w + "%'></div></div><span>" + f.count + "</span></div>";
    }).join("");

    const ifun = d.introFunnel || [];
    const maxIf = Math.max(1, ...ifun.map(f => f.count));
    if ($("anIntroFunnel")) {
      $("anIntroFunnel").innerHTML = ifun.map(f => {
        const w = Math.round((f.count / maxIf) * 100);
        return "<div class='funnel-row'><b>" + esc(f.stage) + "</b><div class='funnel-bar'><div class='funnel-fill' style='width:" + w + "%'></div></div><span>" + f.count + "</span></div>";
      }).join("");
    }

    $("anStates").innerHTML = (d.stateOrders || []).map(s =>
      "<tr><td><b>" + esc(s.state) + "</b></td><td>" + s.orders + "</td><td>" + rs(s.revenue) + "</td></tr>"
    ).join("") || "<tr><td colspan='3' class='muted'>No orders in selected range.</td></tr>";
  } catch {}
}

let realPaymentMode = "test";

async function initRealtime() {
  try {
    const cfg = await (await fetch("/api/config")).json();
    if (cfg.paymentMode) realPaymentMode = cfg.paymentMode;
    if (cfg.settings && !Object.keys(settings).length) settings = cfg.settings;
    if (analyticsData) mountModernAnalytics(analyticsData);
    if (!cfg.supabase) return;
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm");
    sbClient = createClient(cfg.supabase.url, cfg.supabase.anonKey);
    sbClient.channel("zinabar-admin-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "events" }, payload => {
        const ev = payload.new;
        if (ev && ev.type !== "heartbeat" && analyticsData) {
          analyticsData.feed = [ev, ...(analyticsData.feed || [])].slice(0, 20);
          renderFeedRows(analyticsData.feed);
        }
        if (currentTab === "analytics") loadAnalytics();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, async () => {
        const or = await api("/api/admin/orders");
        orders = or.orders || [];
        renderOrders();
        if (currentTab === "analytics") loadAnalytics();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        if (currentTab === "analytics") loadAnalytics();
      })
      .subscribe(status => {
        if ($("rtStatus")) $("rtStatus").textContent = status === "SUBSCRIBED" ? "Supabase Realtime Live" : "Live Sync";
      });
  } catch {}
}

// ---- PRODUCTS ----
function syncProdSubcat(preferred) {
  const cat = $("pCat").value;
  const subs = SUBCATS[cat] || [];
  $("pSubcat").innerHTML = subs.map(s => "<option value='" + esc(s) + "'>" + esc(s) + "</option>").join("") || "<option value=''>General</option>";
  if (preferred && subs.includes(preferred)) $("pSubcat").value = preferred;
}

function updateCalc() {
  const mrp = +$("pMrp").value || 0, price = +$("pPrice").value || 0, cost = +$("pCost").value || 0;
  if (!mrp || !price) { $("priceCalc").textContent = ""; return; }
  const disc = Math.max(0, Math.round((1 - price / mrp) * 100));
  const profit = cost ? price - cost : null;
  $("priceCalc").textContent = "Discount: " + disc + "% off" + (profit !== null ? (" · Margin: " + rs(profit)) : "");
}

function renderPhotos() {
  $("photoGrid").innerHTML = imgs.map((u, i) =>
    "<div class='ph-item'><img src='" + esc(u.startsWith("http") || u.startsWith("data:") || u.startsWith("/") ? u : "/" + u) + "' alt='Product photo " + (i + 1) + "'><div class='muted' style='font-size:10px'>" + (i === 0 ? "Primary" : i === 1 ? "Hover" : "#" + (i + 1)) + "</div><div class='ph-acts'>" + (i > 0 ? "<button type='button' class='btn sm' onclick='moveImg(" + i + ",-1)'>←</button><button type='button' class='btn sm' onclick='makePrimary(" + i + ")'>1st</button>" : "") + "<button type='button' class='btn sm red' onclick='rmImg(" + i + ")'>×</button></div></div>"
  ).join("");
}

function addImgUrl() { const v = $("imgUrlInput").value.trim(); if (!v) return; if (imgs.length >= 6) return alert("Max 6"); imgs.push(v); $("imgUrlInput").value = ""; renderPhotos(); }
function moveImg(i, d) { const j = i + d; if (j < 0 || j >= imgs.length) return; [imgs[i], imgs[j]] = [imgs[j], imgs[i]]; renderPhotos(); }
function makePrimary(i) { const [x] = imgs.splice(i, 1); imgs.unshift(x); renderPhotos(); }
function rmImg(i) { imgs.splice(i, 1); renderPhotos(); }

async function handleFiles(files) {
  $("prodMsg").textContent = "Resizing & uploading photos...";
  for (const f of [...files]) {
    if (imgs.length >= 6) break;
    const dataUrl = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
    const img = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.src = dataUrl; });
    const c = document.createElement("canvas");
    const sc = Math.min(1, 1200 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const resized = c.toDataURL("image/webp", 0.84);
    try {
      const up = await api("/api/admin/products?upload=1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: resized, filename: f.name || "product.webp" })
      });
      imgs.push(up.url || resized);
    } catch (err) {
      $("prodMsg").textContent = "Upload failed: " + err.message;
      return;
    }
  }
  $("prodMsg").textContent = "Photos uploaded!";
  renderPhotos();
}

$("imgFile").onchange = e => { handleFiles(e.target.files); e.target.value = ""; };
const dz = $("dropZone");
dz.ondragover = e => e.preventDefault();
dz.ondrop = e => { e.preventDefault(); handleFiles(e.dataTransfer.files); };

function addMeasRow(r = {}) {
  const d = document.createElement("div");
  d.className = "row meas-row";
  d.style.marginBottom = "6px";
  d.innerHTML = "<input class='ms-sz' placeholder='Size (S/M/L)' value='" + esc(r.size || "") + "' style='width:88px'><input class='ms-ch' placeholder='Chest (in)' value='" + esc(r.chest || "") + "' style='width:96px'><input class='ms-wa' placeholder='Waist (in)' value='" + esc(r.waist || "") + "' style='width:96px'><input class='ms-ln' placeholder='Length (in)' value='" + esc(r.length || "") + "' style='width:96px'><button type='button' class='btn sm red' onclick='this.parentElement.remove()'>×</button>";
  $("measRows").appendChild(d);
}

function addSizeRow(sz = "", qty = 0) {
  const d = document.createElement("div"); d.className = "size-row";
  d.innerHTML = "<input class='sz-k' placeholder='Size' value='" + esc(sz) + "'><input class='sz-v' type='number' min='0' value='" + qty + "'><button type='button' class='btn sm red' onclick='this.parentElement.remove()'>×</button>";
  $("sizeRows").appendChild(d);
}

function presetSizes(arr) { $("sizeRows").innerHTML = ""; arr.forEach(s => addSizeRow(s, 5)); }
function addColor() { const n = $("colName").value.trim(); if (!n) return; colors.push({ name: n, hex: $("colHex").value }); $("colName").value = ""; renderColors(); }
function renderColors() { $("colorChips").innerHTML = colors.map((c, i) => "<span class='badge' style='background:var(--surface);border:1px solid var(--line);display:inline-flex;align-items:center;gap:5px'><span style='width:12px;height:12px;border-radius:50%;background:" + esc(c.hex) + "'></span>" + esc(c.name) + " <button type='button' style='border:0;padding:0 3px' onclick='colors.splice(" + i + ",1);renderColors()'>×</button></span>").join(""); }

function resetProdForm() {
  $("prodForm").reset(); $("pId").value = ""; $("formTitle").textContent = "Add New Product"; $("prodMsg").textContent = "";
  $("pLow").value = 3; $("pStatus").value = "published"; $("measRows").innerHTML = "";
  imgs = []; colors = [{ name: "Black", hex: "#141414" }];
  renderPhotos(); renderColors(); syncProdSubcat(); presetSizes(["S", "M", "L", "XL"]); updateCalc();
}

function editProd(id) {
  const p = items.find(x => x.id == id); if (!p) return;
  $("formTitle").textContent = "Edit Product #" + p.id;
  $("pId").value = p.id; $("pName").value = p.name || ""; $("pSku").value = p.sku || ""; $("pBrand").value = p.brand || "ZINABAR";
  $("pBadge").value = p.badge || ""; $("pCat").value = p.cat || CATS[0]; syncProdSubcat(p.subcat); $("pAud").value = p.audience || "Unisex";
  $("pMrp").value = p.mrp; $("pPrice").value = p.price; $("pCost").value = p.costPrice || 0; $("pTax").value = p.taxNote || "Inclusive of all taxes";
  $("pFit").value = p.fit || ""; $("pFabric").value = p.fabric || ""; $("pCare").value = p.care || ""; $("pDesc").value = p.desc || "";
  $("pLow").value = p.lowStockThreshold ?? 3; $("pStatus").value = p.status === "published" ? "published" : "draft";
  $("pDrop").checked = Boolean(p.drop); $("pTrend").checked = Boolean(p.trend);
  $("measRows").innerHTML = ""; (p.measurements || []).forEach(addMeasRow);
  imgs = [...(p.imgs || [])]; colors = [...(p.colors || [])];
  renderPhotos(); renderColors();
  $("sizeRows").innerHTML = ""; Object.entries(p.sizes || {}).forEach(([k, v]) => addSizeRow(k, v));
  updateCalc(); window.scrollTo(0, 0);
}

$("prodForm").onsubmit = async e => {
  e.preventDefault();
  const sizes = {};
  document.querySelectorAll("#sizeRows .size-row").forEach(r => {
    const k = r.querySelector(".sz-k").value.trim(), v = parseInt(r.querySelector(".sz-v").value, 10);
    if (k && Number.isInteger(v) && v >= 0) sizes[k] = v;
  });
  const measurements = [...document.querySelectorAll("#measRows .meas-row")].map(r => ({
    size: r.querySelector(".ms-sz").value.trim(),
    chest: r.querySelector(".ms-ch").value.trim(),
    waist: r.querySelector(".ms-wa").value.trim(),
    length: r.querySelector(".ms-ln").value.trim()
  })).filter(r => r.size);
  const payload = {
    id: $("pId").value || undefined, name: $("pName").value.trim(), sku: $("pSku").value.trim(), brand: $("pBrand").value.trim(),
    badge: $("pBadge").value.trim(), cat: $("pCat").value, subcat: $("pSubcat").value, audience: $("pAud").value,
    mrp: +$("pMrp").value, price: +$("pPrice").value, costPrice: +$("pCost").value || 0, taxNote: $("pTax").value.trim(),
    fit: $("pFit").value.trim(), fabric: $("pFabric").value.trim(), care: $("pCare").value.trim(), desc: $("pDesc").value.trim(),
    status: $("pStatus").value, lowStockThreshold: +$("pLow").value || 3, measurements,
    drop: $("pDrop").checked, trend: $("pTrend").checked, imgs, colors, sizes
  };
  $("prodMsg").textContent = "Saving...";
  try {
    const res = await api("/api/admin/products", { method: payload.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    items = res.items; $("prodMsg").textContent = "Saved!"; renderCatalog(); if (!payload.id) resetProdForm();
  } catch (err) { $("prodMsg").textContent = err.message; }
};

$("bulkFile").onchange = async e => { const f = e.target.files?.[0]; if (f) $("bulkInput").value = await f.text(); };
async function submitBulkUpload() {
  const raw = $("bulkInput").value.trim(); if (!raw) return;
  let products = [];
  if (raw.startsWith("[")) {
    try { products = JSON.parse(raw); } catch { $("bulkMsg").textContent = "Invalid JSON."; return; }
  } else {
    const lines = raw.split(/\r?\n/).filter(Boolean);
    const hdr = lines.shift().split(",").map(s => s.trim());
    products = lines.map(line => {
      const cols = line.split(","); const obj = {};
      hdr.forEach((h, i) => { obj[h] = (cols[i] || "").trim(); });
      if (typeof obj.sizes === "string") {
        const sm = {}; obj.sizes.split(";").forEach(pair => { const [k, v] = pair.split(":"); if (k) sm[k.trim()] = Number(v || 0); }); obj.sizes = sm;
      }
      if (typeof obj.imgs === "string") obj.imgs = obj.imgs.split(";").map(s => s.trim()).filter(Boolean);
      return obj;
    });
  }
  $("bulkMsg").textContent = "Importing...";
  try {
    const d = await api("/api/admin/products?bulk=1", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ products }) });
    items = d.items; renderCatalog(); $("bulkMsg").textContent = "Imported " + d.createdCount + " item(s).";
  } catch (err) { $("bulkMsg").textContent = err.message; }
}

async function delProd(id) { if (!confirm("Delete product #" + id + "?")) return; items = (await api("/api/admin/products?id=" + id, { method: "DELETE" })).items; renderCatalog(); loadChecklist(); }
async function dupProd(id) { items = (await api("/api/admin/products?duplicate=" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).items; renderCatalog(); loadChecklist(); }
async function toggleProdStatus(id, pubFlag) { const nextStatus = pubFlag === 1 || pubFlag === "published" ? "published" : "draft"; items = (await api("/api/admin/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: nextStatus }) })).items; renderCatalog(); loadChecklist(); }

function renderCatalog() {
  const q = $("catSearch").value.trim().toLowerCase(), f = $("catFilter").value;
  const list = items.filter(p => {
    const t = tot(p);
    const lowLim = Number.isFinite(Number(p.lowStockThreshold)) ? Number(p.lowStockThreshold) : 3;
    const matchF = f === "all" || (f === "published" && p.status === "published") || (f === "draft" && p.status !== "published") || (f === "low" && t > 0 && t <= lowLim) || (f === "oos" && t === 0);
    return matchF && (!q || (p.name + " " + p.cat + " " + (p.subcat || "") + " " + (p.sku || "")).toLowerCase().includes(q));
  });
  $("catCount").textContent = list.length;
  $("catBody").innerHTML = list.map(p => {
    const u = p.imgs?.[0] || "";
    const src = u ? (u.startsWith("http") || u.startsWith("data:") || u.startsWith("/") ? u : "/" + u) : "";
    const t = tot(p);
    const lowLim = Number.isFinite(Number(p.lowStockThreshold)) ? Number(p.lowStockThreshold) : 3;
    const disc = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
    const pub = p.status === "published";
    return "<tr><td>" + (src ? "<img class='thumb' src='" + esc(src) + "' alt='" + esc(p.name) + "'>" : "<div class='thumb' style='display:grid;place-items:center;font-size:10px;color:var(--muted)'>No photo</div>") + "</td><td><b>" + esc(p.name) + "</b><div class='muted'>" + esc(p.cat) + (p.subcat ? " · " + esc(p.subcat) : "") + " · " + (pub ? "<span class='badge live'>Published</span>" : "<span class='badge'>Draft</span>") + "</div></td><td><b>" + rs(p.price) + "</b> <s class='muted'>" + rs(p.mrp) + "</s>" + (disc > 0 ? " <span class='muted'>(-" + disc + "%)</span>" : "") + "</td><td><span class='badge " + (t === 0 || t <= lowLim ? "low" : "") + "'>" + (t === 0 ? "Sold out" : (t <= lowLim ? "Low (" + t + ")" : t)) + "</span></td><td><div class='row'><button type='button' class='btn sm' onclick='toggleProdStatus(" + p.id + "," + (pub ? 0 : 1) + ")'>" + (pub ? "Unpublish" : "Publish") + "</button><button type='button' class='btn sm' onclick='editProd(" + p.id + ")'>Edit</button><button type='button' class='btn sm' onclick='dupProd(" + p.id + ")'>Dup</button><a class='btn sm' style='text-decoration:none' href='/product/" + p.id + "' target='_blank'>View ↗</a><button type='button' class='btn sm red' onclick='delProd(" + p.id + ")'>Del</button></div></td></tr>";
  }).join("") || "<tr><td colspan='5' class='muted'>No products yet. Add your first real product on the left.</td></tr>";
}

// ---- CATEGORIES ----
function renderCatManager() {
  $("catManagerList").innerHTML = CATS.map((c, ci) => {
    const subs = SUBCATS[c] || [], hidden = HIDDEN_CATS.includes(c);
    return "<div style='background:var(--surface);border:1px solid var(--line);padding:12px;margin-bottom:10px'><div class='row' style='justify-content:space-between;margin-bottom:8px'><div><b>" + esc(c) + "</b> " + (hidden ? "<span class='badge low'>Hidden</span>" : "<span class='badge live'>Visible</span>") + "</div><div class='row'><button type='button' class='btn sm' data-cat='" + esc(c) + "' onclick='toggleCatHidden(this.dataset.cat)'>" + (hidden ? "Show" : "Hide") + "</button><input id='addSub-" + ci + "' placeholder='New sub-category' style='padding:4px 8px'><button type='button' class='btn sm' data-cat='" + esc(c) + "' onclick='addSubcat(" + ci + ",this.dataset.cat)'>+ Sub</button></div></div><div class='row'>" + (subs.map((sc, si) => "<span class='badge'>" + esc(sc) + " <button type='button' style='border:0;background:none;padding:0 3px' data-cat='" + esc(c) + "' onclick='SUBCATS[this.dataset.cat].splice(" + si + ",1);renderCatManager()'>×</button></span>").join("") || "<span class='muted'>None</span>") + "</div></div>";
  }).join("");
}
async function quickAddCategory() {
  const name = (prompt("New category name:") || "").trim();
  if (!name) return;
  if (!CATS.includes(name)) {
    CATS.push(name);
    SUBCATS[name] = SUBCATS[name] || [];
    try {
      const d = await api("/api/admin/categories", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cats: CATS, subcats: SUBCATS, hidden: HIDDEN_CATS }) });
      CATS = d.categories.cats; SUBCATS = d.categories.subcats; HIDDEN_CATS = d.categories.hidden || [];
      window.SUBCATS = SUBCATS;
    } catch (err) {
      $("prodMsg").textContent = "Could not save category: " + err.message;
      return;
    }
  }
  $("pCat").innerHTML = CATS.map(x => "<option>" + esc(x) + "</option>").join("");
  $("pCat").value = name;
  syncProdSubcat();
  renderCatManager();
  $("prodMsg").textContent = "Category \"" + name + "\" ready.";
}

async function quickAddSubcategory() {
  const cat = $("pCat").value;
  if (!cat) { alert("Pick a category first."); return; }
  const sub = (prompt("New sub-category under " + cat + ":") || "").trim();
  if (!sub) return;
  (SUBCATS[cat] ||= []);
  if (!SUBCATS[cat].includes(sub)) {
    SUBCATS[cat].push(sub);
    try {
      const d = await api("/api/admin/categories", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cats: CATS, subcats: SUBCATS, hidden: HIDDEN_CATS }) });
      CATS = d.categories.cats; SUBCATS = d.categories.subcats; HIDDEN_CATS = d.categories.hidden || [];
      window.SUBCATS = SUBCATS;
    } catch (err) {
      $("prodMsg").textContent = "Could not save sub-category: " + err.message;
      return;
    }
  }
  syncProdSubcat(sub);
  renderCatManager();
  $("prodMsg").textContent = "Sub-category \"" + sub + "\" added under " + cat + ".";
}

function addCategoryItem() { const c = $("newCatName").value.trim(); if (!c || CATS.includes(c)) return; CATS.push(c); SUBCATS[c] = []; $("newCatName").value = ""; renderCatManager(); $("pCat").innerHTML = CATS.map(x => "<option>" + esc(x) + "</option>").join(""); }
function addSubcat(ci, c) { const v = $("addSub-" + ci).value.trim(); if (!v) return; (SUBCATS[c] ||= []).push(v); renderCatManager(); }
function toggleCatHidden(c) { HIDDEN_CATS = HIDDEN_CATS.includes(c) ? HIDDEN_CATS.filter(x => x !== c) : [...HIDDEN_CATS, c]; renderCatManager(); }
async function saveCategoriesServer() {
  $("catSaveMsg").textContent = "Saving...";
  const d = await api("/api/admin/categories", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cats: CATS, subcats: SUBCATS, hidden: HIDDEN_CATS }) });
  CATS = d.categories.cats; SUBCATS = d.categories.subcats; HIDDEN_CATS = d.categories.hidden || [];
  $("catSaveMsg").textContent = "Saved!"; renderCatManager();
}

// ---- ORDERS ----
const ORD_STATUSES = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled", "Return Requested", "Returned", "Exchange Requested", "Exchanged"];
async function updateOrderRow(no) {
  const st = $("ost-" + no).value, trk = $("otrk-" + no).value, car = $("ocar-" + no).value;
  const rSt = $("orst-" + no).value, rAmt = +($("oramt-" + no).value || 0);
  const d = await api("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no, status: st, trackingNumber: trk, carrier: car, refund: { status: rSt, amount: rAmt } }) });
  orders = d.orders; renderOrders();
}
async function delOrder(no) {
  if (!confirm("Delete order #" + no + "? Active order stock will be restored.")) return;
  try {
    const d = await api("/api/admin/orders?no=" + encodeURIComponent(no), { method: "DELETE" });
    orders = d.orders || [];
    renderOrders();
    const pr = await api("/api/admin/products");
    if (pr.items) { items = pr.items; renderCatalog(); }
    loadChecklist();
  } catch (err) { alert(err.message); }
}
function renderOrders() {
  $("ordCount").textContent = orders.length;
  $("ordBody").innerHTML = orders.map(o => {
    const curSt = o.status === "New" ? "Placed" : o.status;
    return "<tr><td><b>#" + o.no + "</b><div class='muted'>" + esc(o.createdAt ? new Date(o.createdAt).toLocaleString("en-IN") : "") + "</div></td><td><b>" + esc(o.name) + "</b><div class='muted'>" + esc(o.phone || "") + " · " + esc(o.city || "") + " " + esc(o.state || "") + "</div><div class='muted'>" + esc(o.address || "") + "</div></td><td>" + (o.lines || []).map(l => "<div>" + esc(l.name) + " (" + esc(l.s) + ") × " + l.n + "</div>").join("") + "<b>" + rs(o.total) + "</b> <span class='muted'>(" + esc(o.pay) + ")</span></td><td><select id='ost-" + o.no + "'>" + ORD_STATUSES.map(s => "<option " + (curSt === s ? "selected" : "") + ">" + s + "</option>").join("") + "</select><div class='row' style='margin-top:4px'><input id='ocar-" + o.no + "' placeholder='Carrier' value='" + esc(o.carrier || "") + "' style='width:90px'><input id='otrk-" + o.no + "' placeholder='Tracking #' value='" + esc(o.trackingNumber || "") + "' style='width:120px'></div></td><td><div class='row'><select id='orst-" + o.no + "'><option value='None'>No refund</option><option " + (o.refund?.status === "Pending" ? "selected" : "") + ">Pending</option><option " + (o.refund?.status === "Processed" ? "selected" : "") + ">Processed</option><option " + (o.refund?.status === "Rejected" ? "selected" : "") + ">Rejected</option></select><input id='oramt-" + o.no + "' type='number' min='0' value='" + (o.refund?.amount || 0) + "' style='width:76px'></div><div class='row' style='margin-top:6px'><button type='button' class='btn sm' onclick='updateOrderRow(" + o.no + ")'>Save Order</button><button type='button' class='btn sm red' onclick='delOrder(" + o.no + ")'>Delete</button></div></td></tr>";
  }).join("") || "<tr><td colspan='5' class='muted'>No orders yet.</td></tr>";
}

// ---- CUSTOMERS ----
async function loadCustomers() {
  const d = await api("/api/admin/customers");
  customers = d.customers || [];
  $("custCount").textContent = customers.length;
  $("custBody").innerHTML = customers.map(c => "<tr><td><b>" + esc(c.name) + "</b></td><td>" + esc(c.email) + "</td><td>" + esc(c.phone || "—") + "</td><td>" + (c.addressesCount || 0) + "</td><td>" + (c.ordersCount || 0) + "</td><td><b>" + rs(c.totalSpent || 0) + "</b></td><td class='muted'>" + (c.lastActive ? new Date(c.lastActive).toLocaleDateString("en-IN") : "—") + "</td></tr>").join("") || "<tr><td colspan='7' class='muted'>No customers yet.</td></tr>";
}

// ---- MARKETING & REVIEWS ----
async function createCoupon(e) {
  e.preventDefault();
  const d = await api("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: $("cpCode").value, type: $("cpType").value, value: +$("cpVal").value, minOrder: +$("cpMin").value || 0, maxDiscount: +$("cpMax").value || 0, expiresAt: $("cpExp").value }) });
  coupons = d.coupons; renderMarketing(); e.target.reset();
}
async function toggleCoupon(id, active) { coupons = (await api("/api/admin/coupons", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, active }) })).coupons; renderMarketing(); }
async function delCoupon(id) { coupons = (await api("/api/admin/coupons?id=" + id, { method: "DELETE" })).coupons; renderMarketing(); }
async function createBanner(e) {
  e.preventDefault();
  const d = await api("/api/admin/banners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slot: $("bnSlot").value, title: $("bnTitle").value, subtitle: $("bnSub").value, link: $("bnLink").value }) });
  banners = d.banners; renderMarketing(); e.target.reset();
}
async function toggleBanner(id, active) { banners = (await api("/api/admin/banners", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, active }) })).banners; renderMarketing(); }
async function delBanner(id) { banners = (await api("/api/admin/banners?id=" + id, { method: "DELETE" })).banners; renderMarketing(); }
async function delRev(id) { reviews = (await api("/api/admin/reviews?id=" + id, { method: "DELETE" })).reviews; renderMarketing(); }
async function delSub(em) { subscribers = (await api("/api/admin/subscribers?email=" + encodeURIComponent(em), { method: "DELETE" })).subscribers; renderMarketing(); }

function renderMarketing() {
  $("cpBody").innerHTML = coupons.map(c => "<tr><td><b>" + esc(c.code) + "</b></td><td>" + (c.type === "percent" ? c.value + "% off" : rs(c.value) + " off") + "</td><td>" + (c.usedCount || 0) + "</td><td><button type='button' class='btn sm' onclick='toggleCoupon(" + c.id + "," + (!c.active) + ")'>" + (c.active ? "Active" : "Paused") + "</button></td><td><button type='button' class='btn sm red' onclick='delCoupon(" + c.id + ")'>×</button></td></tr>").join("") || "<tr><td colspan='5' class='muted'>No coupons yet.</td></tr>";
  $("bnBody").innerHTML = banners.map(b => "<tr><td>" + esc(b.slot) + "</td><td><b>" + esc(b.title) + "</b></td><td><button type='button' class='btn sm' onclick='toggleBanner(" + b.id + "," + (!b.active) + ")'>" + (b.active ? "Active" : "Hidden") + "</button></td><td><button type='button' class='btn sm red' onclick='delBanner(" + b.id + ")'>×</button></td></tr>").join("") || "<tr><td colspan='4' class='muted'>No banners.</td></tr>";
  $("revCount").textContent = reviews.length;
  $("revBody").innerHTML = reviews.map(r => { const p = items.find(x => x.id == r.productId); return "<tr><td>" + esc(p?.name || "#" + r.productId) + "</td><td><b>" + r.rating + "★</b></td><td><b>" + esc(r.authorName) + "</b>: " + esc(r.comment) + "</td><td><button type='button' class='btn sm red' onclick='delRev(" + r.id + ")'>×</button></td></tr>"; }).join("") || "<tr><td colspan='4' class='muted'>No reviews yet.</td></tr>";
  $("subCount").textContent = subscribers.length;
  $("subBody").innerHTML = subscribers.map(e => "<tr><td>" + esc(e) + "</td><td><button type='button' class='btn sm red' data-em='" + esc(e) + "' onclick='delSub(this.dataset.em)'>×</button></td></tr>").join("") || "<tr><td colspan='2' class='muted'>No subscribers yet.</td></tr>";
}

// ---- INTRO PAGE EDITOR ----
let introLookbook = [];

function renderLookbookRows() {
  const host = $("inLookbookRows");
  if (!host) return;
  host.innerHTML = introLookbook.map((item, idx) => `
    <div style="background:var(--surface);border:1px solid var(--line);padding:12px;margin-bottom:10px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <b>Frame #${idx + 1}</b>
        <button type="button" class="btn sm red" onclick="rmLookbookRow(${idx})">Remove</button>
      </div>
      <div class="grid2">
        <div class="field">
          <label>Caption</label>
          <input value="${esc(item.caption || "")}" oninput="setLookbookField(${idx},'caption',this.value)" placeholder="e.g. Oversized silhouettes">
        </div>
        <div class="field">
          <label>Target Link</label>
          <input value="${esc(item.link || "/shop")}" oninput="setLookbookField(${idx},'link',this.value)" placeholder="/shop/hoodies">
        </div>
      </div>
      <div class="field">
        <label>Image URL (or upload)</label>
        <div class="row" style="gap:6px;flex-wrap:nowrap">
          <input style="flex:1" value="${esc(item.image || "")}" oninput="setLookbookField(${idx},'image',this.value)" placeholder="https://... or /collections/...">
          <label class="btn sm" style="cursor:pointer;margin:0;display:inline-flex;align-items:center">Upload<input type="file" accept="image/*" hidden onchange="uploadLookbookImg(${idx},this.files)"></label>
        </div>
      </div>
    </div>
  `).join("") || "<p class='muted'>No lookbook frames added yet.</p>";
}

function setLookbookField(idx, key, val) {
  if (introLookbook[idx]) introLookbook[idx][key] = val;
}

function addLookbookRow() {
  if (introLookbook.length >= 5) { alert("Maximum 5 lookbook frames."); return; }
  introLookbook.push({ image: "", caption: "", link: "/shop" });
  renderLookbookRows();
}

function rmLookbookRow(idx) {
  introLookbook.splice(idx, 1);
  renderLookbookRows();
}

async function uploadLookbookImg(idx, files) {
  const f = files?.[0];
  if (!f) return;
  if ($("inMsg")) $("inMsg").textContent = "Uploading frame #" + (idx + 1) + "...";
  try {
    const dataUrl = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
    const img = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.src = dataUrl; });
    const c = document.createElement("canvas");
    const sc = Math.min(1, 1400 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * sc);
    c.height = Math.round(img.height * sc);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const resized = c.toDataURL("image/webp", 0.84);
    const up = await api("/api/admin/products?upload=1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl: resized, filename: f.name || "lookbook.webp" })
    });
    if (introLookbook[idx]) introLookbook[idx].image = up.url || resized;
    renderLookbookRows();
    if ($("inMsg")) $("inMsg").textContent = "Photo uploaded. Click Save Intro Page to publish.";
  } catch (err) {
    if ($("inMsg")) $("inMsg").textContent = "Upload failed: " + err.message;
  }
}

async function loadIntroEditor() {
  try {
    const stRes = await api("/api/admin/settings");
    settings = stRes.settings || {};
    const cfg = { ...DEFAULT_INTRO, ...(settings.intro || {}) };
    $("inEnabled").checked = cfg.enabled !== false;
    $("inHeadline").value = cfg.headline || "";
    $("inSubline").value = cfg.subline || "";
    $("inCta").value = cfg.ctaLabel || "";
    $("inSkip").value = cfg.skipLabel || "";
    $("inMan1").value = cfg.manifesto1 || "";
    $("inMan2").value = cfg.manifesto2 || "";
    $("inDropTitle").value = cfg.dropTitle || "";
    $("inDropCopy").value = cfg.dropCopy || "";
    introLookbook = Array.isArray(cfg.lookbook) && cfg.lookbook.length
      ? cfg.lookbook.map(x => ({ image: x.image || "", caption: x.caption || "", link: x.link || "/shop" }))
      : DEFAULT_INTRO.lookbook.map(x => ({ ...x }));
    renderLookbookRows();
  } catch (err) {
    if ($("inMsg")) $("inMsg").textContent = err.message;
  }
}

async function saveIntroForm(e) {
  e.preventDefault();
  if ($("inMsg")) $("inMsg").textContent = "Saving...";
  try {
    const payload = {
      intro: {
        enabled: $("inEnabled").checked,
        headline: $("inHeadline").value.trim(),
        subline: $("inSubline").value.trim(),
        ctaLabel: $("inCta").value.trim(),
        skipLabel: $("inSkip").value.trim(),
        manifesto1: $("inMan1").value.trim(),
        manifesto2: $("inMan2").value.trim(),
        dropTitle: $("inDropTitle").value.trim(),
        dropCopy: $("inDropCopy").value.trim(),
        lookbook: introLookbook.slice(0, 5)
      }
    };
    const d = await api("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    settings = d.settings || settings;
    if ($("inMsg")) $("inMsg").textContent = "Saved!";
  } catch (err) {
    if ($("inMsg")) $("inMsg").textContent = err.message;
  }
}

// ---- SETTINGS & AUDIT ----
async function loadSettingsAndAudit() {
  const [stRes, auRes] = await Promise.all([api("/api/admin/settings"), api("/api/admin/audit")]);
  settings = stRes.settings || {}; audit = auRes.audit || [];
  $("stName").value = settings.storeName || "ZINABAR";
  $("stTagline").value = settings.tagline || "";
  $("stEmail").value = settings.supportEmail || "";
  $("stPhone").value = settings.supportPhone || "";
  $("stAddr").value = settings.businessAddress || "";
  $("stGstin").value = settings.gstin || "";
  $("stReturnDays").value = settings.returnWindowDays ?? 7;
  $("stFreeMin").value = settings.freeShipMin ?? 1999;
  $("stShipStd").value = settings.standardShipFee ?? 79;
  $("stShipExp").value = settings.expressShipFee ?? 149;
  $("stShipSame").value = settings.sameDayShipFee ?? 199;
  if ($("stMonthlyGoal")) $("stMonthlyGoal").value = settings.monthlyRevenueGoal || "";
  $("stIg").value = settings.instagramUrl || "";
  $("stX").value = settings.xUrl || "";
  $("stYt").value = settings.youtubeUrl || "";
  $("stAnn").value = (settings.announcements || []).join("\n");
  $("stCod").checked = settings.codEnabled !== false;
  $("auditBody").innerHTML = audit.map(a => "<tr><td class='muted'>" + new Date(a.ts).toLocaleString("en-IN") + "</td><td>" + esc(a.actor) + "</td><td><span class='badge'>" + esc(a.action) + "</span></td><td>" + esc(a.target) + "</td><td>" + esc(a.summary) + "</td></tr>").join("") || "<tr><td colspan='5' class='muted'>No audit entries yet.</td></tr>";
}

async function saveSettingsForm(e) {
  e.preventDefault(); $("stMsg").textContent = "Saving...";
  try {
    const d = await api("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeName: $("stName").value,
        tagline: $("stTagline").value,
        supportEmail: $("stEmail").value,
        supportPhone: $("stPhone").value,
        businessAddress: $("stAddr").value,
        gstin: $("stGstin").value,
        returnWindowDays: +$("stReturnDays").value,
        freeShipMin: +$("stFreeMin").value,
        standardShipFee: +$("stShipStd").value,
        expressShipFee: +$("stShipExp").value,
        sameDayShipFee: +$("stShipSame").value,
        monthlyRevenueGoal: $("stMonthlyGoal") && $("stMonthlyGoal").value !== "" ? +$("stMonthlyGoal").value : null,
        instagramUrl: $("stIg").value,
        xUrl: $("stX").value,
        youtubeUrl: $("stYt").value,
        codEnabled: $("stCod").checked,
        announcements: $("stAnn").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
      })
    });
    settings = d.settings; $("stMsg").textContent = "Saved!";
    await Promise.all([loadSettingsAndAudit(), loadChecklist()]);
  } catch (err) { $("stMsg").textContent = err.message; }
}

// ---- CUSTOMER <-> ADMIN CHAT ----
let activeChatUid = "";
let adminChatThreads = [];

function renderAdminChatMessages(thread) {
  const host = $("admChatMessages");
  const title = $("admChatTitle");
  const inp = $("admChatInput");
  const btn = $("admChatSendBtn");
  if (!host) return;
  if (!thread) {
    if (title) title.textContent = "Select a conversation";
    if (inp) inp.disabled = true;
    if (btn) btn.disabled = true;
    host.innerHTML = "<p class='muted' style='margin:auto'>Choose a customer thread on the left to read and reply.</p>";
    return;
  }
  if (title) title.textContent = thread.customerName + (thread.customerEmail ? " (" + thread.customerEmail + ")" : "");
  if (inp) inp.disabled = false;
  if (btn) btn.disabled = false;
  const msgs = thread.messages || [];
  host.innerHTML = msgs.map(m => {
    const isAdmin = m.sender === "admin";
    return "<div style='align-self:" + (isAdmin ? "flex-end" : "flex-start") + ";max-width:82%'>" +
      "<div class='muted' style='font-size:11px;margin-bottom:2px;text-align:" + (isAdmin ? "right" : "left") + "'>" + esc(isAdmin ? "You (Owner)" : (m.senderName || "Customer")) + " · " + (m.ts ? new Date(m.ts).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "") + "</div>" +
      "<div style='padding:8px 12px;border:1px solid var(--line);background:" + (isAdmin ? "var(--ink)" : "var(--card)") + ";color:" + (isAdmin ? "var(--on-dark)" : "var(--ink)") + ";white-space:pre-wrap;word-break:break-word'>" + esc(m.text) + "</div>" +
      "</div>";
  }).join("") || "<p class='muted'>No messages yet.</p>";
  host.scrollTop = host.scrollHeight;
}

function renderAdminChatThreads() {
  const host = $("admChatThreads");
  const unreadTotal = adminChatThreads.reduce((acc, t) => acc + (t.unreadByAdmin || 0), 0);
  if ($("chatBadge")) $("chatBadge").textContent = unreadTotal > 0 ? unreadTotal : "";
  if (!host) return;
  host.innerHTML = adminChatThreads.map(t => {
    const last = t.messages?.[t.messages.length - 1];
    const active = t.uid === activeChatUid;
    return "<button type='button' style='text-align:left;padding:10px;border:1px solid " + (active ? "var(--ink)" : "var(--line)") + ";background:" + (active ? "var(--surface)" : "var(--card)") + ";cursor:pointer' data-uid='" + esc(t.uid) + "' onclick='openAdminChat(this.dataset.uid)'>" +
      "<div class='row' style='justify-content:space-between;margin:0'><b>" + esc(t.customerName) + "</b>" + (t.unreadByAdmin > 0 ? "<span class='badge low'>" + t.unreadByAdmin + " new</span>" : "") + "</div>" +
      "<div class='muted' style='font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>" + esc(last ? last.text : "") + "</div>" +
      "</button>";
  }).join("") || "<p class='muted'>No customer chats yet.</p>";
}

async function loadAdminChats() {
  try {
    const qs = activeChatUid ? "&uid=" + encodeURIComponent(activeChatUid) : "";
    const d = await api("/api/chat?admin=1" + qs);
    adminChatThreads = d.threads || [];
    renderAdminChatThreads();
    if (activeChatUid && d.thread) renderAdminChatMessages(d.thread);
    else if (!activeChatUid) renderAdminChatMessages(null);
  } catch {}
}

async function openAdminChat(uid) {
  activeChatUid = uid;
  await loadAdminChats();
}

async function sendAdminChatReply(e) {
  e.preventDefault();
  if (!activeChatUid) return;
  const inp = $("admChatInput");
  const msg = $("admChatMsg");
  const text = (inp?.value || "").trim();
  if (!text) return;
  if (msg) msg.textContent = "Sending reply...";
  try {
    const d = await api("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ asAdmin: true, uid: activeChatUid, text })
    });
    adminChatThreads = d.threads || adminChatThreads;
    if (inp) inp.value = "";
    if (msg) msg.textContent = "";
    renderAdminChatThreads();
    renderAdminChatMessages(d.thread);
  } catch (err) {
    if (msg) msg.textContent = err.message;
  }
}

async function sendTestOrderEmails() {
  if ($("chkEmailMsg")) $("chkEmailMsg").textContent = "Sending 4 order lifecycle test emails...";
  try {
    const d = await api("/api/admin/orders?testEmails=1", { method: "POST" });
    if ($("chkEmailMsg")) $("chkEmailMsg").textContent = "Sent Placed, Shipped, Out for delivery & Delivered test emails to " + d.to + ".";
  } catch (err) {
    if ($("chkEmailMsg")) $("chkEmailMsg").textContent = "Error: " + err.message;
  }
}
async function loadChecklist() {
  try {
    const c = await api("/api/admin/checklist");
    const doneCnt = (c.items || []).filter(i => i.done).length;
    const totCnt = (c.items || []).length;
    lastChecklist = { done: doneCnt, total: totCnt };
    if ($("chkBadge")) $("chkBadge").textContent = doneCnt + "/" + totCnt;
    if (analyticsData) mountModernAnalytics(analyticsData);
    const warns = [];
    if (c.serviceRoleReady === false) warns.push("<b>Supabase write key missing:</b> Add <code>SUPABASE_SERVICE_ROLE_KEY</code> in Vercel Environment Variables and redeploy so products, images &amp; settings save to Supabase.");
    if ((c.missingSettings || []).length) warns.push("<b>Business details incomplete:</b> Fill in " + esc(c.missingSettings.join(", ")) + " under <button type='button' class='btn sm' onclick='switchTab(\"settings\")'>Settings</button> before launching.");
    if ($("admWarnBanner")) {
      $("admWarnBanner").hidden = warns.length === 0;
      $("admWarnBanner").innerHTML = warns.join("<br>");
    }
    if ($("chkList")) {
      $("chkList").innerHTML = (c.items || []).map(it =>
        "<div class='row' style='justify-content:space-between;padding:12px;background:var(--surface);border:1px solid var(--line);margin-bottom:8px'><div><b>" + (it.done ? "✅" : "⬜") + " " + esc(it.label) + "</b><div class='muted' style='margin-left:24px'>" + esc(it.detail) + "</div></div><span class='badge " + (it.done ? "live" : "low") + "'>" + (it.done ? "Ready" : "Pending") + "</span></div>"
      ).join("") + "<p class='muted' style='margin-top:10px'>Confirmation/Shipping emails: " + (c.emailReady ? "<b>Active (Resend API)</b>" : "Optional — add <code>RESEND_API_KEY</code> in Vercel to enable automated emails") + ".</p>";
    }
  } catch {}
}

$("logoutBtn").onclick = async () => {
  if (sbClient) await sbClient.auth.signOut().catch(() => {});
  await fetch("/api/admin/logout", { method: "POST" });
  location.href = "/admin";
};

Object.assign(window, {
  $, switchTab, setLineDays, exportAnalyticsCsv, loadAnalytics,
  syncProdSubcat, updateCalc, addImgUrl, moveImg, makePrimary, rmImg,
  addMeasRow, addSizeRow, presetSizes, addColor, resetProdForm, editProd,
  submitBulkUpload, delProd, dupProd, toggleProdStatus, renderCatalog,
  addCategoryItem, quickAddCategory, quickAddSubcategory, addSubcat, toggleCatHidden, saveCategoriesServer,
  updateOrderRow, delOrder, createCoupon, toggleCoupon, delCoupon,
  createBanner, toggleBanner, delBanner, delRev, delSub,
  saveSettingsForm, loadIntroEditor, saveIntroForm, addLookbookRow, rmLookbookRow, setLookbookField, uploadLookbookImg, loadAdminChats, openAdminChat, sendAdminChatReply,
  sendTestOrderEmails, loadChecklist, SUBCATS
});

async function init() {
  $("pCat").innerHTML = CATS.map(c => "<option>" + esc(c) + "</option>").join("");
  resetProdForm();
  initRealtime();
  try {
    const [pr, or, sr, rr, cr, cpr, bnr] = await Promise.all([
      api("/api/admin/products"), api("/api/admin/orders"), api("/api/admin/subscribers"),
      api("/api/admin/reviews"), api("/api/admin/categories"), api("/api/admin/coupons"), api("/api/admin/banners")
    ]);
    items = pr.items || []; orders = or.orders || []; subscribers = sr.subscribers || [];
    reviews = rr.reviews || []; coupons = cpr.coupons || []; banners = bnr.banners || [];
    if (cr.categories) {
      CATS = cr.categories.cats || CATS; SUBCATS = cr.categories.subcats || SUBCATS; HIDDEN_CATS = cr.categories.hidden || [];
      window.SUBCATS = SUBCATS;
      $("pCat").innerHTML = CATS.map(c => "<option>" + esc(c) + "</option>").join(""); syncProdSubcat();
    }
    renderCatalog(); renderOrders(); renderMarketing(); loadAdminChats(); loadChecklist(); switchTab(currentTab, false);
  } catch {}
}
init();
