import {
  getAdminIdentity,
  isAdminEmailConfigured,
  isAuthConfigured,
  isFirebaseConfigured,
  isPasswordConfigured,
  isSupabaseAuthConfigured
} from "../../lib/auth.js";
import { withApiHandler } from "../../lib/http.js";
import { storageKind } from "../../lib/store.js";
import { esc } from "../../shared/format.js";

const SEC_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff"
};

const VALID_TABS = new Set(["analytics", "products", "categories", "orders", "customers", "marketing", "intro", "chat", "settings", "checklist"]);

const BRAND_ICON_SVG = `<img src="/brand/zinabar-icon.png" width="28" height="28" alt="ZINABAR" style="display:block;border-radius:6px;flex:none">`;

function loginHtml({ configured, googleEnabled, passwordEnabled }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>ZINABAR Admin Sign In</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-32x32.png">
<link rel="stylesheet" href="/fonts.css">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/src/styles/theme.css">
<link rel="stylesheet" href="/src/admin/admin.css">
<script src="/js/ui-init.js"></script>
<link rel="stylesheet" href="/css/modern.css">
<link rel="stylesheet" href="/css/modern-admin.css">
<link rel="stylesheet" href="/css/modern-store.css">
<script src="/js/ui-mode.js" defer></script>
<script src="/js/ui-charts.js" defer></script>
<script src="/js/ui-admin.js" defer></script>
<script src="/js/ui-glow.js" defer></script>
</head>
<body class="adm-login-body" data-c="admin">
<main class="adm-login-box">
  <div style="text-align:center;margin-bottom:14px"><img src="/brand/zinabar-logo.png" height="108" alt="ZINABAR — Surplus · Streetwear · India" style="height:108px;width:auto;display:block;margin:0 auto"></div>
  <h1 style="text-align:center;margin:0 0 8px">Admin Sign In</h1>
  <p style="margin:0 0 12px;color:var(--muted)">Admin-role sign-in required. Redirects to <b>/admin/analytics</b>.</p>
  ${!configured ? `<p class="err">Server authentication is not configured. Set <code>SUPABASE_URL</code>, <code>SUPABASE_ANON_KEY</code>, and <code>ADMIN_EMAIL</code> in Vercel.</p>` : `
    ${googleEnabled ? `<button type="button" id="gBtn" class="google">Sign in with Admin Google Account</button>` : ""}
    ${googleEnabled && passwordEnabled ? `<div class="sep">or</div>` : ""}
    ${passwordEnabled ? `<form id="lf">
      <label for="pw" style="font-size:13px;font-weight:700">Admin password</label>
      <input id="pw" name="password" type="password" autocomplete="current-password" required>
      <button type="submit">Sign in with password</button>
    </form>` : ""}
    <p id="msg" class="err" role="status"></p>
  `}
  <p style="margin:14px 0 0"><a href="/">&larr; Back to storefront</a></p>
</main>
${configured ? `<script type="module" src="/src/admin/login.js"></script>` : ""}
</body>
</html>`;
}

function adminHtml(identity, initialTab = "analytics") {
  const storage = storageKind();
  const safeTab = VALID_TABS.has(initialTab) ? initialTab : "analytics";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>ZINABAR Admin | ${esc(safeTab)}</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-32x32.png">
<link rel="preload" href="/fonts/traditio.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts.css">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/src/styles/theme.css">
<link rel="stylesheet" href="/src/admin/admin.css">
<script src="/js/ui-init.js"></script>
<link rel="stylesheet" href="/css/modern.css">
<link rel="stylesheet" href="/css/modern-admin.css">
<link rel="stylesheet" href="/css/modern-store.css">
<script src="/js/ui-mode.js" defer></script>
<script src="/js/ui-charts.js" defer></script>
<script src="/js/ui-admin.js" defer></script>
<script src="/js/ui-glow.js" defer></script>
</head>
<body data-c="admin">
<header class="adm-hd" data-c="admin-header">
  <a class="logo" data-c="logo" href="/admin/analytics" style="display:inline-flex;align-items:center;gap:8px">${BRAND_ICON_SVG}<span>ZINABAR ADMIN</span></a>
  <button id="uiModeToggle" class="ui-toggle" type="button" aria-pressed="false" title="Switch the whole website between the old and the modern look">
    <span class="ui-toggle__dot" aria-hidden="true"></span>
    <span class="ui-toggle__label">Old site · switch to modern</span>
  </button>
  <span class="badge live">ROLE: ${esc(identity?.role || "admin")} · ${esc(identity?.email || "admin")}</span>
  <span class="muted">DB: <b>${esc(storage)}</b></span>
  <a href="/" target="_blank" style="text-decoration:none;border:1px solid var(--line);padding:6px 10px;border-radius:2px">View Store ↗</a>
  <button type="button" id="logoutBtn">Logout</button>
</header>

<nav class="tabs" data-c="admin-tabs" role="tablist">
  <button type="button" class="tab" data-tab="analytics" onclick="switchTab('analytics')">Analytics</button>
  <button type="button" class="tab" data-tab="products" onclick="switchTab('products')">Products</button>
  <button type="button" class="tab" data-tab="categories" onclick="switchTab('categories')">Categories</button>
  <button type="button" class="tab" data-tab="orders" onclick="switchTab('orders')">Orders</button>
  <button type="button" class="tab" data-tab="customers" data-nav="customers" onclick="switchTab('customers')">Customers</button>
  <button type="button" class="tab" data-tab="marketing" onclick="switchTab('marketing')">Coupons, Banners &amp; Reviews</button>
  <button type="button" class="tab" data-tab="intro" onclick="switchTab('intro')">Intro Page</button>
  <button type="button" class="tab" data-tab="chat" onclick="switchTab('chat')">Chat <span id="chatBadge" class="badge"></span></button>
  <button type="button" class="tab" data-tab="settings" onclick="switchTab('settings')">Settings &amp; Audit</button>
  <button type="button" class="tab" data-tab="checklist" data-nav="launch-checklist" onclick="switchTab('checklist')">Launch Checklist <span id="chkBadge" class="badge"></span></button>
</nav>

<main class="wrap" data-c="admin-main">
  <div id="admWarnBanner" class="box box-warn" hidden></div>

  <section id="tab-analytics">
    <div id="modernAnalytics" class="ui-modern-only" style="margin-bottom:18px"></div>
    <div class="row" style="justify-content:space-between;margin-bottom:14px">
      <div class="row">
        <span class="pill-live"><span class="dot-live"></span> <span id="rtStatus">Realtime</span></span>
        <select id="anRange" onchange="loadAnalytics()">
          <option value="today">Today</option>
          <option value="7d" selected>Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>
      <div class="row">
        <button type="button" onclick="loadAnalytics()">Refresh</button>
        <button type="button" class="btn" data-c="export-csv" onclick="exportAnalyticsCsv()">Export CSV</button>
      </div>
    </div>

    <div class="ui-classic-only">
    <section class="kpis">
      <div class="kpi live"><b id="akVisitors">0</b><small>Visitors now (5m)</small></div>
      <div class="kpi"><b id="akOrders">0</b><small>Orders today</small></div>
      <div class="kpi"><b id="akRev">₹0</b><small>Revenue today</small></div>
      <div class="kpi"><b id="akCarts">0</b><small>Items in carts now</small></div>
    </section>

    <section class="card-panel" style="margin-bottom:16px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <h2 style="margin:0">Revenue &amp; Orders Trend</h2>
        <div class="row" style="margin:0">
          <button type="button" id="btnLine7" class="btn sm" onclick="setLineDays(7)">7 days</button>
          <button type="button" id="btnLine30" class="sm" onclick="setLineDays(30)">30 days</button>
        </div>
      </div>
      <div class="chart-wrap"><canvas id="chTrend"></canvas></div>
    </section>

    <div class="cards">
      <section class="card-panel">
        <h2>Who Logged In (<span id="akLoginsCnt">0</span>)</h2>
        <div class="table-wrap" style="max-height:320px;margin:0">
          <table><thead><tr><th>User</th><th>Email / Role</th><th>Source / City</th><th>Last Login</th></tr></thead><tbody id="anLogins"></tbody></table>
        </div>
      </section>
      <section class="card-panel">
        <h2>Who Bought What (<span id="akPurchasesCnt">0</span>)</h2>
        <div class="table-wrap" style="max-height:320px;margin:0">
          <table><thead><tr><th>Order</th><th>Customer</th><th>Items Bought</th><th>Total &amp; Status</th></tr></thead><tbody id="anPurchases"></tbody></table>
        </div>
      </section>
    </div>

    <div class="cards">
      <section class="card-panel">
        <h2>Live Visitors &amp; Carts Now (<span id="akLiveCnt">0</span>)</h2>
        <div class="table-wrap" style="max-height:300px;margin:0">
          <table><thead><tr><th>Visitor</th><th>Page</th><th>Device / City</th><th>Cart Now</th></tr></thead><tbody id="anLiveVisitors"></tbody></table>
        </div>
      </section>
      <section class="card-panel">
        <h2>Live Activity Feed (Latest 50)</h2>
        <div class="table-wrap" style="max-height:300px;margin:0">
          <table><thead><tr><th>Time</th><th>Activity</th></tr></thead><tbody id="anFeed"></tbody></table>
        </div>
      </section>
    </div>

    <div class="cards">
      <section class="card-panel">
        <h2>Top 5 Products</h2>
        <div class="chart-wrap sm" style="margin-bottom:12px"><canvas id="chTopProds"></canvas></div>
        <div class="table-wrap" style="margin:0">
          <table><thead><tr><th>Product</th><th>Views</th><th>Orders</th><th>Revenue</th></tr></thead><tbody id="anTopProds"></tbody></table>
        </div>
      </section>
      <section class="card-panel">
        <h2>Conversion Funnel</h2>
        <div class="chart-wrap sm" style="margin-bottom:12px"><canvas id="chFunnel"></canvas></div>
        <div id="anFunnel"></div>
      </section>
      <section class="card-panel">
        <h2>Orders by State</h2>
        <div class="chart-wrap sm" style="margin-bottom:12px"><canvas id="chStates"></canvas></div>
        <div class="table-wrap" style="max-height:220px;margin:0">
          <table><thead><tr><th>State</th><th>Orders</th><th>Revenue</th></tr></thead><tbody id="anStates"></tbody></table>
        </div>
      </section>
      <section class="card-panel">
        <h2>Intro Page Funnel</h2>
        <div class="chart-wrap sm" style="margin-bottom:12px"><canvas id="chIntroFunnel"></canvas></div>
        <div id="anIntroFunnel"></div>
      </section>
    </div>
    </div>
  </section>

  <section id="tab-products" hidden>
    <div class="cards">
      <div>
        <div class="box">
          <h2 id="formTitle">Add New Product</h2>
          <form id="prodForm">
            <input type="hidden" id="pId">
            <div class="grid2">
              <div class="field"><label for="pName">Product name *</label><input id="pName" required placeholder="e.g. Heavyweight Boxy Tee"></div>
              <div class="field"><label for="pSku">SKU / Style code</label><input id="pSku" placeholder="ZNB-TEE-101"></div>
              <div class="field"><label for="pBrand">Brand / Batch</label><input id="pBrand" value="ZINABAR Surplus"></div>
              <div class="field"><label for="pBadge">Badge</label><input id="pBadge" placeholder="Export Surplus / Limited"></div>
              <div class="field"><label for="pCat">Category *</label><div class="row" style="gap:6px;flex-wrap:nowrap"><select id="pCat" style="flex:1" onchange="syncProdSubcat()"></select><button type="button" class="btn sm" onclick="quickAddCategory()" title="Create new category">+ New</button></div></div>
              <div class="field"><label for="pSubcat">Sub-category *</label><div class="row" style="gap:6px;flex-wrap:nowrap"><select id="pSubcat" style="flex:1"></select><button type="button" class="btn sm" onclick="quickAddSubcategory()" title="Create new sub-category">+ New</button></div></div>
              <div class="field"><label for="pAud">Audience</label><select id="pAud"><option>Unisex</option><option>Men</option><option>Women</option><option>Kids</option></select></div>
            </div>
            <h3>Pricing &amp; Margin (₹)</h3>
            <div class="grid2">
              <div class="field"><label for="pMrp">MRP (₹) *</label><input id="pMrp" type="number" min="1" required oninput="updateCalc()"></div>
              <div class="field"><label for="pPrice">Selling Price (₹) *</label><input id="pPrice" type="number" min="1" required oninput="updateCalc()"></div>
              <div class="field"><label for="pCost">Cost Price (₹)</label><input id="pCost" type="number" min="0" value="0" oninput="updateCalc()"></div>
              <div class="field"><label for="pTax">Tax Note</label><input id="pTax" value="Inclusive of all taxes"></div>
            </div>
            <div id="priceCalc" class="muted" style="margin-bottom:10px"></div>
            <h3>Product Pictures (max 6)</h3>
            <div id="dropZone" class="dropzone" onclick="$('imgFile').click()">Drop photos here or click to upload<input id="imgFile" type="file" accept="image/*" multiple hidden></div>
            <div class="row"><input id="imgUrlInput" style="flex:1" placeholder="Paste https://... or /collections/..."><button type="button" onclick="addImgUrl()">Add URL</button></div>
            <div class="photo-grid" id="photoGrid"></div>
            <h3 style="margin-top:12px">Sizes &amp; Stock</h3>
            <div id="sizeRows"></div>
            <div class="row"><button type="button" class="btn sm" onclick="addSizeRow('',0)">+ Size</button><button type="button" class="btn sm" onclick="presetSizes(['S','M','L','XL'])">Apparel S-XL</button><button type="button" class="btn sm" onclick="presetSizes(['28','30','32','34'])">Waist 28-34</button></div>
            <h3>Colours</h3>
            <div class="row" style="margin-bottom:6px"><input id="colName" placeholder="Black" style="flex:1"><input id="colHex" type="color" value="#141414" style="width:48px;height:36px;padding:2px"><button type="button" onclick="addColor()">Add colour</button></div>
            <div class="row" id="colorChips"></div>
            <div class="grid2" style="margin-top:8px">
              <div class="field"><label for="pFit">Fit</label><input id="pFit" placeholder="Boxy Oversized"></div>
              <div class="field"><label for="pFabric">Fabric</label><input id="pFabric" placeholder="100% Cotton 240 GSM"></div>
            </div>
            <div class="grid2">
              <div class="field"><label for="pCare">Care</label><input id="pCare" placeholder="Cold gentle wash"></div>
              <div class="field"><label for="pLow">Low-stock badge threshold</label><input id="pLow" type="number" min="0" value="3"></div>
            </div>
            <h3>Size Guide Measurements (optional)</h3>
            <div id="measRows"></div>
            <div class="row" style="margin-bottom:8px"><button type="button" class="btn sm" onclick="addMeasRow()">+ Measurement row</button></div>
            <div class="field"><label for="pDesc">Description</label><textarea id="pDesc" rows="2"></textarea></div>
            <div class="grid2">
              <div class="field"><label for="pStatus">Visibility status</label><select id="pStatus"><option value="draft">Draft (hidden from store)</option><option value="published">Published (live on store)</option></select></div>
              <div class="row" style="align-items:end;padding-bottom:8px"><label><input type="checkbox" id="pDrop"> New drop</label><label><input type="checkbox" id="pTrend"> Featured</label></div>
            </div>
            <div class="row" style="margin-top:10px"><button type="submit" class="btn">Save Product</button><button type="button" onclick="resetProdForm()">Reset</button><span id="prodMsg" class="muted"></span></div>
          </form>
        </div>

        <div class="box">
          <h2>Bulk Product Upload (CSV or JSON)</h2>
          <textarea id="bulkInput" rows="3" style="width:100%" placeholder="name,cat,subcat,audience,mrp,price,sizes"></textarea>
          <div class="row" style="margin-top:8px">
            <input type="file" id="bulkFile" accept=".csv,.json">
            <button type="button" class="btn" onclick="submitBulkUpload()">Import</button>
            <span id="bulkMsg" class="muted"></span>
          </div>
        </div>
      </div>

      <div>
        <div class="box">
          <div class="row" style="justify-content:space-between">
            <h2>Catalog (<span id="catCount">0</span>)</h2>
            <span class="muted">Only <b>Published</b> products show on the storefront</span>
          </div>
          <div class="row" style="margin:8px 0">
            <input id="catSearch" placeholder="Search name, SKU, sub-category..." style="flex:1" oninput="renderCatalog()">
            <select id="catFilter" onchange="renderCatalog()"><option value="all">All items</option><option value="published">Published</option><option value="draft">Drafts</option><option value="low">Low stock</option><option value="oos">Sold out</option></select>
          </div>
          <div class="table-wrap" style="max-height:760px">
            <table><thead><tr><th>Photo</th><th>Product</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody id="catBody"></tbody></table>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section id="tab-categories" hidden>
    <div class="box">
      <h2>Categories &amp; Sub-categories</h2>
      <div class="row" style="margin-bottom:12px">
        <input id="newCatName" placeholder="New category name">
        <button type="button" class="btn" onclick="addCategoryItem()">Add Category</button>
        <button type="button" class="btn" onclick="saveCategoriesServer()">Save All Changes</button>
        <span id="catSaveMsg" class="muted"></span>
      </div>
      <div id="catManagerList"></div>
    </div>
  </section>

  <section id="tab-orders" hidden>
    <div class="box">
      <h2>Orders, Tracking &amp; Refunds (<span id="ordCount">0</span>)</h2>
      <div class="table-wrap">
        <table><thead><tr><th>Order # &amp; Date</th><th>Customer &amp; City</th><th>Items &amp; Total</th><th>Status &amp; Tracking</th><th>Refund / Actions</th></tr></thead><tbody id="ordBody"></tbody></table>
      </div>
    </div>
  </section>

  <section id="tab-customers" hidden>
    <div class="box">
      <h2>Customers (<span id="custCount">0</span>)</h2>
      <div class="table-wrap">
        <table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Addresses</th><th>Orders</th><th>Total Spent</th><th>Last Active</th></tr></thead><tbody id="custBody"></tbody></table>
      </div>
    </div>
  </section>

  <section id="tab-marketing" hidden>
    <div class="cards">
      <div class="box">
        <h2>Promo Coupons</h2>
        <form onsubmit="createCoupon(event)" class="grid2" style="margin-bottom:12px">
          <input id="cpCode" placeholder="Code e.g. ZNB20" required>
          <select id="cpType"><option value="percent">% Discount</option><option value="flat">Flat ₹ Off</option></select>
          <input id="cpVal" type="number" min="1" placeholder="Value" required>
          <input id="cpMin" type="number" min="0" placeholder="Min order ₹">
          <input id="cpMax" type="number" min="0" placeholder="Max discount ₹">
          <input id="cpExp" type="date" title="Expiry date">
          <button type="submit" class="btn">Create Coupon</button>
        </form>
        <div class="table-wrap"><table><thead><tr><th>Code</th><th>Offer</th><th>Used</th><th>Status</th><th></th></tr></thead><tbody id="cpBody"></tbody></table></div>
      </div>
      <div class="box">
        <h2>Promo Banners</h2>
        <form onsubmit="createBanner(event)" style="margin-bottom:12px">
          <div class="grid2">
            <select id="bnSlot"><option value="promo">Promo Card</option><option value="top">Top Bar</option><option value="hero">Hero Slide</option></select>
            <input id="bnTitle" placeholder="Banner headline" required>
            <input id="bnSub" placeholder="Subtitle">
            <input id="bnLink" placeholder="Link e.g. /shop/hoodies">
          </div>
          <button type="submit" class="btn" style="margin-top:8px">Add Banner</button>
        </form>
        <div class="table-wrap"><table><thead><tr><th>Slot</th><th>Title</th><th>Status</th><th></th></tr></thead><tbody id="bnBody"></tbody></table></div>
      </div>
    </div>
    <div class="cards">
      <div class="box">
        <h2>Customer Reviews (<span id="revCount">0</span>)</h2>
        <div class="table-wrap"><table><thead><tr><th>Product</th><th>Rating</th><th>Author &amp; Review</th><th></th></tr></thead><tbody id="revBody"></tbody></table></div>
      </div>
      <div class="box">
        <h2>Drop Alert Subscribers (<span id="subCount">0</span>)</h2>
        <div class="table-wrap"><table><thead><tr><th>Email</th><th></th></tr></thead><tbody id="subBody"></tbody></table></div>
      </div>
    </div>
  </section>

  <section id="tab-intro" hidden>
    <div class="box">
      <div class="row" style="justify-content:space-between;margin-bottom:12px">
        <h2 style="margin:0">Editorial Intro Page (/)</h2>
        <a href="/?intro=1" target="_blank" class="btn sm" style="text-decoration:none">Preview Intro ↗</a>
      </div>
      <p class="muted" style="margin-top:0">Edit the text, lookbook arch photos, and links shown on the editorial entry screen at <code>/</code>. Returning visitors or campaign links automatically jump to <code>/shop</code>.</p>
      <form onsubmit="saveIntroForm(event)">
        <label class="row" style="margin-bottom:12px"><input type="checkbox" id="inEnabled"> Enable intro page at <code>/</code> (when unchecked, <code>/</code> sends visitors straight to <code>/shop</code>)</label>
        <div class="grid2">
          <div class="field"><label for="inHeadline">Opening Wordmark / Headline</label><input id="inHeadline" maxlength="60" placeholder="Zinabar"></div>
          <div class="field"><label for="inSubline">Opening Tagline</label><input id="inSubline" maxlength="140" placeholder="Last season's best. At surplus prices."></div>
          <div class="field"><label for="inCta">Primary Button Label</label><input id="inCta" maxlength="40" placeholder="Enter the store"></div>
          <div class="field"><label for="inSkip">Skip Link Label</label><input id="inSkip" maxlength="40" placeholder="Skip to shop"></div>
        </div>
        <h3>Manifesto Strip</h3>
        <div class="grid2">
          <div class="field"><label for="inMan1">Manifesto Line 1</label><input id="inMan1" maxlength="140"></div>
          <div class="field"><label for="inMan2">Manifesto Line 2</label><input id="inMan2" maxlength="180"></div>
        </div>
        <h3>Drop Teaser</h3>
        <div class="grid2">
          <div class="field"><label for="inDropTitle">Drop Teaser Heading</label><input id="inDropTitle" maxlength="80"></div>
          <div class="field"><label for="inDropCopy">Drop Teaser Copy</label><input id="inDropCopy" maxlength="200"></div>
        </div>
        <h3>Lookbook Arch Frames (up to 5)</h3>
        <div id="inLookbookRows"></div>
        <div class="row" style="margin-top:8px;margin-bottom:16px">
          <button type="button" class="btn sm" onclick="addLookbookRow()">+ Add lookbook frame</button>
        </div>
        <div class="row">
          <button type="submit" class="btn">Save Intro Page</button>
          <span id="inMsg" class="muted"></span>
        </div>
      </form>
    </div>
  </section>

  <section id="tab-settings" hidden>
    <div class="cards">
      <div class="box">
        <h2>Business Details, Shipping &amp; Policies</h2>
        <form onsubmit="saveSettingsForm(event)">
          <div class="grid2">
            <div class="field"><label>Business Name *</label><input id="stName" required></div>
            <div class="field"><label>Tagline</label><input id="stTagline"></div>
            <div class="field"><label>Support Email *</label><input id="stEmail" type="email" required></div>
            <div class="field"><label>Support Phone *</label><input id="stPhone" required></div>
            <div class="field"><label>GSTIN (optional)</label><input id="stGstin" placeholder="29ABCDE1234F1Z5"></div>
            <div class="field"><label>Return Window (days) *</label><input id="stReturnDays" type="number" min="1" max="60" required></div>
          </div>
          <div class="field"><label>Registered Business Address *</label><textarea id="stAddr" rows="2" required placeholder="Street, City, State, PIN"></textarea></div>
          <h3>Delivery Charges (₹)</h3>
          <div class="grid2">
            <div class="field"><label>Free Standard Delivery Above (₹) *</label><input id="stFreeMin" type="number" min="0" required></div>
            <div class="field"><label>Standard Shipping Fee (₹)</label><input id="stShipStd" type="number" min="0"></div>
            <div class="field"><label>Express Shipping Fee (₹)</label><input id="stShipExp" type="number" min="0"></div>
            <div class="field"><label>Same-Day Fee (₹)</label><input id="stShipSame" type="number" min="0"></div>
            <div class="field"><label>Monthly Revenue Goal (₹, optional)</label><input id="stMonthlyGoal" type="number" min="0" placeholder="Leave empty to hide marker"></div>
          </div>
          <h3>Social Links (blank links are hidden in footer)</h3>
          <div class="grid2">
            <div class="field"><label>Instagram URL</label><input id="stIg" placeholder="https://instagram.com/..."></div>
            <div class="field"><label>X / Twitter URL</label><input id="stX" placeholder="https://x.com/..."></div>
            <div class="field"><label>YouTube URL</label><input id="stYt" placeholder="https://youtube.com/..."></div>
          </div>
          <div class="field"><label>Announcement Bar Lines (one per line)</label><textarea id="stAnn" rows="2"></textarea></div>
          <label class="row"><input type="checkbox" id="stCod"> Enable Cash on Delivery (COD)</label>
          <button type="submit" class="btn" style="margin-top:10px">Save Business Settings</button>
          <span id="stMsg" class="muted"></span>
        </form>
      </div>
      <div class="box">
        <h2>Admin Audit Log</h2>
        <div class="table-wrap" style="max-height:580px">
          <table><thead><tr><th>Timestamp</th><th>Admin</th><th>Action</th><th>Target</th><th>Summary</th></tr></thead><tbody id="auditBody"></tbody></table>
        </div>
      </div>
    </div>
  </section>

  <section id="tab-chat" hidden>
    <div class="cards" style="grid-template-columns:minmax(260px,340px) minmax(0,1fr)">
      <div class="box">
        <div class="row" style="justify-content:space-between;margin-bottom:8px">
          <h2 style="margin:0">Customer Threads</h2>
          <button type="button" class="btn sm" onclick="loadAdminChats()">Refresh</button>
        </div>
        <div id="admChatThreads" style="display:flex;flex-direction:column;gap:8px;max-height:520px;overflow-y:auto"></div>
      </div>
      <div class="box">
        <h2 id="admChatTitle" style="margin-top:0">Select a conversation</h2>
        <div id="admChatMessages" style="display:flex;flex-direction:column;gap:8px;min-height:260px;max-height:420px;overflow-y:auto;padding:10px;background:var(--surface);border:1px solid var(--line)"></div>
        <form onsubmit="sendAdminChatReply(event)" class="row" style="margin-top:10px;flex-wrap:nowrap">
          <input id="admChatInput" style="flex:1" maxlength="1000" placeholder="Write a reply to the customer…" disabled>
          <button type="submit" class="btn" id="admChatSendBtn" disabled>Send Reply</button>
        </form>
        <p id="admChatMsg" class="muted" style="margin:6px 0 0"></p>
      </div>
    </div>
  </section>

  <section id="tab-checklist" hidden>
    <div class="box">
      <div class="row" style="justify-content:space-between;margin-bottom:12px">
        <h2 style="margin:0">Store Launch Readiness</h2>
        <div class="row" style="margin:0">
          <button type="button" class="btn sm" onclick="sendTestOrderEmails()">Test Order Emails</button>
          <button type="button" class="btn sm" onclick="loadChecklist()">Re-check now</button>
        </div>
      </div>
      <div id="chkList"></div>
      <p id="chkEmailMsg" class="muted" style="margin-top:8px"></p>
    </div>
  </section>
</main>

<div id="admBoot" data-initial-tab="${esc(safeTab)}" hidden></div>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
<script type="module" src="/src/admin/main.js"></script>
</body>
</html>`;
}

export const GET = withApiHandler(async request => {
  const sp = new URL(request.url).searchParams;
  const tab = sp.get("tab") === "inbox" ? "chat" : (sp.get("tab") || "analytics");
  const identity = getAdminIdentity(request);
  if (!isAuthConfigured() || !identity) {
    return new Response(
      loginHtml({
        configured: isAuthConfigured(),
        googleEnabled: (isSupabaseAuthConfigured() || isFirebaseConfigured()) && isAdminEmailConfigured(),
        passwordEnabled: isPasswordConfigured()
      }),
      { status: 401, headers: SEC_HEADERS }
    );
  }
  return new Response(adminHtml(identity, tab), { status: 200, headers: SEC_HEADERS });
});
