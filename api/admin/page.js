import {
  getAdminIdentity,
  isAuthConfigured,
  isAdminEmailConfigured,
  isFirebaseConfigured,
  isPasswordConfigured
} from "../../lib/auth.js";
import { CATS, SUBCATS, storageKind } from "../../lib/store.js";

const SEC_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff"
};

function loginHtml(opts) {
  const { configured, googleEnabled, passwordEnabled } = opts;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>ZINABAR Admin Sign In</title>
<style>
:root{--ink:#141414;--soft:#F6F5F3;--red:#C41C26}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--soft);color:var(--ink);font:15px/1.55 system-ui,sans-serif;padding:20px}
.box{width:min(420px,100%);background:#fff;padding:28px;border:1px solid #e5e5e5;border-top:5px solid var(--red)}
h1{margin:0 0 8px;font-size:24px;text-transform:uppercase}
input,button{width:100%;font:inherit;padding:10px 12px;border:1px solid #ccc;border-radius:2px;margin-top:8px}
button{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700;cursor:pointer}
button.google{background:#fff;color:var(--ink);border-color:#141414}
.err{color:var(--red);font-size:13px;min-height:1.2em;margin-top:8px}
.sep{text-align:center;font-size:12px;color:#595959;margin:14px 0 6px;text-transform:uppercase;letter-spacing:.08em}
a{color:inherit;font-size:13px}
</style>
</head>
<body>
<main class="box">
  <h1>ZINABAR Admin</h1>
  <p style="margin:0 0 12px;color:#595959">Admin-role sign-in required. Redirects to <b>/admin/analytics</b>.</p>
  ${!configured ? `<p class="err">Server authentication is not configured. Set <code>FIREBASE_PROJECT_ID</code>, <code>FIREBASE_API_KEY</code>, and <code>ADMIN_EMAIL</code> in Vercel.</p>` : `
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
${configured ? `<script type="module">
const msg=document.getElementById("msg");
const gBtn=document.getElementById("gBtn");
const lf=document.getElementById("lf");
if(lf){
  lf.onsubmit=async e=>{
    e.preventDefault();msg.textContent="Signing in...";
    const res=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:e.target.password.value})});
    const data=await res.json().catch(()=>({}));
    if(!res.ok){msg.textContent=data.error||"Sign-in failed.";return}
    location.href=data.redirect||"/admin/analytics";
  };
}
if(gBtn){
  gBtn.onclick=async()=>{
    msg.textContent="Connecting to Google...";
    try{
      const cfg=await (await fetch("/api/config")).json();
      if(!cfg.firebase){msg.textContent="Firebase client config missing.";return}
      const [{initializeApp},{getAuth,GoogleAuthProvider,signInWithPopup}]=await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js")
      ]);
      const auth=getAuth(initializeApp(cfg.firebase));
      const cred=await signInWithPopup(auth,new GoogleAuthProvider());
      const idToken=await cred.user.getIdToken();
      const res=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok){msg.textContent=data.error||"Access denied.";return}
      location.href=data.redirect||"/admin/analytics";
    }catch(err){msg.textContent=err?.message||"Google sign-in failed."}
  };
}
</script>` : ""}
</body>
</html>`;
}

const VALID_TABS = new Set(["analytics", "products", "categories", "orders", "customers", "marketing", "settings"]);

function adminHtml(identity, initialTab = "analytics") {
  const catsJson = JSON.stringify(CATS);
  const subcatsJson = JSON.stringify(SUBCATS);
  const storage = storageKind();
  const safeTab = VALID_TABS.has(initialTab) ? initialTab : "analytics";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>ZINABAR Admin | ${safeTab}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.min.css">
<style>
:root{--ink:#141414;--soft:#F6F5F3;--red:#C41C26;--muted:#595959;--line:#e5e5e5;--green:#157347}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:#fff;color:var(--ink);font:14px/1.5 system-ui,sans-serif}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 4vw;border-bottom:1px solid var(--line);background:#fff;position:sticky;top:0;z-index:20}
.logo{font-weight:900;font-size:20px;margin-right:auto;text-decoration:none;color:var(--ink);letter-spacing:.03em}
.tabs{display:flex;gap:6px;flex-wrap:wrap;padding:10px 4vw;background:var(--soft);border-bottom:1px solid var(--line)}
.tab{background:#fff;border:1px solid #ccc;padding:7px 13px;border-radius:2px;font-weight:700;cursor:pointer;font-size:13px}
.tab[aria-selected="true"]{background:var(--ink);border-color:var(--ink);color:#fff}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:16px}
.kpi{background:var(--soft);padding:12px 14px;border-left:4px solid var(--ink)}
.kpi.live{border-left-color:var(--red)}
.kpi b{display:block;font-size:21px}.kpi small{color:var(--muted);font-size:11px;text-transform:uppercase}
.wrap{padding:18px 4vw;max-width:1360px;margin:0 auto}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:16px}
.box{background:var(--soft);padding:16px;border-radius:2px;border:1px solid var(--line);margin-bottom:14px}
h2{margin:0 0 10px;text-transform:uppercase;font-size:16px;letter-spacing:.02em}
h3{margin:0 0 8px;font-size:13px;text-transform:uppercase;color:var(--muted)}
input,select,textarea,button{font:inherit;padding:7px 10px;border:1px solid #c6c6c6;border-radius:2px;background:#fff}
button{cursor:pointer}
.btn{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700}
.btn.red{background:var(--red);border-color:var(--red)}
.btn.sm{padding:4px 9px;font-size:12px}
.muted{color:var(--muted);font-size:12px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.field{margin-bottom:8px}
.field label{display:block;font-size:11px;font-weight:700;margin-bottom:3px;text-transform:uppercase;color:#333}
.field input,.field select,.field textarea{width:100%}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.table-wrap{overflow-x:auto;border:1px solid var(--line);background:#fff;margin-bottom:14px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
th{background:var(--soft);font-size:11px;text-transform:uppercase;letter-spacing:.04em}
.thumb{width:40px;height:50px;object-fit:cover;background:var(--soft);border:1px solid var(--line);border-radius:2px}
.badge{display:inline-block;padding:2px 6px;font-size:11px;border-radius:2px;font-weight:700;text-transform:uppercase;background:#e6e6e6}
.badge.live{background:#e8f5ee;color:#157347}.badge.demo{background:#141414;color:#fff}.badge.low{background:#fdecea;color:#b02a37}
.dropzone{border:2px dashed #999;background:#fff;padding:14px;text-align:center;border-radius:2px;cursor:pointer;margin-bottom:10px}
.photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}
.ph-item{background:#fff;border:1px solid var(--line);padding:5px;border-radius:2px;text-align:center}
.ph-item img{width:100%;aspect-ratio:4/5;object-fit:cover;background:var(--soft);display:block;margin-bottom:4px}
.ph-acts{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}
.size-row{display:grid;grid-template-columns:1fr 80px 34px;gap:6px;margin-bottom:6px;align-items:center}
.chart-box{background:#fff;border:1px solid var(--line);padding:14px;border-radius:2px}
.chart-box canvas{max-height:240px}
#mapBox{height:320px;border:1px solid var(--line);border-radius:2px;background:#eceae5}
.pill-live{display:inline-flex;align-items:center;gap:6px;background:#e8f5ee;color:var(--green);padding:3px 9px;border-radius:99px;font-weight:700;font-size:12px}
.dot-live{width:8px;height:8px;border-radius:50%;background:var(--green);animation:pulse 1.5s infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
</style>
</head>
<body>
<header>
  <a class="logo" href="/admin/analytics">ZINABAR ADMIN</a>
  <span class="badge live">ROLE: ${identity?.role || "admin"} · ${identity?.email || "admin"}</span>
  <span class="muted">Store: <b>${storage}</b></span>
  <a href="/" target="_blank" style="text-decoration:none;border:1px solid #ccc;padding:6px 10px;border-radius:2px">View Store ↗</a>
  <button type="button" id="logoutBtn">Logout</button>
</header>

<nav class="tabs" role="tablist">
  <button type="button" class="tab" data-tab="analytics" onclick="switchTab('analytics')">Live Analytics</button>
  <button type="button" class="tab" data-tab="products" onclick="switchTab('products')">Products</button>
  <button type="button" class="tab" data-tab="categories" onclick="switchTab('categories')">Categories</button>
  <button type="button" class="tab" data-tab="orders" onclick="switchTab('orders')">Orders</button>
  <button type="button" class="tab" data-tab="customers" onclick="switchTab('customers')">Customers</button>
  <button type="button" class="tab" data-tab="marketing" onclick="switchTab('marketing')">Coupons, Banners &amp; Reviews</button>
  <button type="button" class="tab" data-tab="settings" onclick="switchTab('settings')">Settings &amp; Audit Log</button>
</nav>

<main class="wrap">
  <!-- ANALYTICS TAB -->
  <section id="tab-analytics">
    <div class="row" style="justify-content:space-between;margin-bottom:14px">
      <div class="row">
        <span class="pill-live"><span class="dot-live"></span> Live Now (<span id="livePulseCount">0</span>)</span>
        <select id="anRange" onchange="toggleCustomDates();loadAnalytics()">
          <option value="today">Today</option>
          <option value="7d" selected>Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="custom">Custom range</option>
        </select>
        <input type="date" id="anFrom" hidden onchange="loadAnalytics()">
        <input type="date" id="anTo" hidden onchange="loadAnalytics()">
      </div>
      <div class="row">
        <button type="button" onclick="loadAnalytics()">Refresh</button>
        <button type="button" class="btn" onclick="exportAnalyticsCsv()">Export CSV</button>
      </div>
    </div>

    <section class="kpis">
      <div class="kpi live"><b id="akLive">0</b><small>Live Visitors Now</small></div>
      <div class="kpi"><b id="akRev">₹0</b><small>Revenue</small></div>
      <div class="kpi"><b id="akOrders">0</b><small>Orders</small></div>
      <div class="kpi"><b id="akConv">0%</b><small>Conversion Rate</small></div>
      <div class="kpi"><b id="akAov">₹0</b><small>Avg Order Value</small></div>
      <div class="kpi"><b id="akAbandon">0</b><small>Abandoned Carts</small></div>
    </section>

    <div class="cards" style="margin-bottom:14px">
      <div class="box">
        <h2>Live Visitors Now</h2>
        <div class="table-wrap" style="max-height:240px">
          <table><thead><tr><th>Visitor</th><th>Viewing</th><th>Device / Browser</th><th>City / State</th><th>Active</th></tr></thead><tbody id="anLiveBody"></tbody></table>
        </div>
      </div>
      <div class="box">
        <h2>Active &amp; Abandoned Carts</h2>
        <div class="table-wrap" style="max-height:240px">
          <table><thead><tr><th>Shopper</th><th>City</th><th>Items</th><th>Value</th><th>Status</th></tr></thead><tbody id="anCartsBody"></tbody></table>
        </div>
      </div>
    </div>

    <div class="cards" style="margin-bottom:14px">
      <div class="chart-box"><h3>Sales Over Time (₹)</h3><canvas id="chSales"></canvas></div>
      <div class="chart-box"><h3>Conversion Funnel</h3><canvas id="chFunnel"></canvas></div>
      <div class="chart-box"><h3>Top Products</h3><canvas id="chProducts"></canvas></div>
      <div class="chart-box"><h3>Top Categories &amp; Sub-categories</h3><canvas id="chCats"></canvas></div>
      <div class="chart-box"><h3>Traffic Sources</h3><canvas id="chSources"></canvas></div>
      <div class="box" style="margin:0">
        <h3>Low-Stock Alerts (&le; 5 units)</h3>
        <div class="table-wrap" style="max-height:220px;margin:0">
          <table><thead><tr><th>Product</th><th>Category</th><th>Left</th><th>Action</th></tr></thead><tbody id="anLowStock"></tbody></table>
        </div>
      </div>
    </div>

    <div class="cards">
      <div class="box">
        <h2>Visitors &amp; Orders by City / State</h2>
        <div id="mapBox"></div>
      </div>
      <div class="box">
        <h2>Live Activity Feed</h2>
        <div class="table-wrap" style="max-height:320px;margin:0">
          <table><thead><tr><th>Time</th><th>Shopper</th><th>Event</th><th>Product / Page</th><th>City</th></tr></thead><tbody id="anFeed"></tbody></table>
        </div>
      </div>
    </div>
  </section>

  <!-- PRODUCTS TAB -->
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
              <div class="field"><label for="pCat">Category *</label><select id="pCat" onchange="syncProdSubcat()"></select></div>
              <div class="field"><label for="pSubcat">Sub-category *</label><select id="pSubcat"></select></div>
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
            <div id="dropZone" class="dropzone" onclick="$('imgFile').click()">Drop photos here or click to upload · <span class="muted">First photo = main, second = hover</span><input id="imgFile" type="file" accept="image/*" multiple hidden></div>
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
            <div class="field"><label for="pCare">Care</label><input id="pCare" placeholder="Cold gentle wash"></div>
            <div class="field"><label for="pDesc">Description</label><textarea id="pDesc" rows="2"></textarea></div>
            <div class="row"><label><input type="checkbox" id="pDrop"> New drop</label><label><input type="checkbox" id="pTrend"> Featured</label><label><input type="checkbox" id="pDemo"> Demo item</label></div>
            <div class="row" style="margin-top:10px"><button type="submit" class="btn">Save Product</button><button type="button" onclick="resetProdForm()">Reset</button><span id="prodMsg" class="muted"></span></div>
          </form>
        </div>

        <div class="box">
          <h2>Bulk Product Upload (CSV or JSON)</h2>
          <p class="muted" style="margin:0 0 8px">Upload CSV with columns: <code>name,cat,subcat,audience,mrp,price,sizes,imgs,fabric,desc</code> (where <code>sizes</code> is e.g. <code>S:4;M:6;L:5</code>) or a JSON array.</p>
          <textarea id="bulkInput" rows="4" style="width:100%" placeholder="name,cat,subcat,audience,mrp,price,sizes&#10;Sample Tee,Oversized Tees,Plain,Unisex,999,449,S:5;M:8;L:5"></textarea>
          <div class="row" style="margin-top:8px">
            <input type="file" id="bulkFile" accept=".csv,.json">
            <button type="button" class="btn" onclick="submitBulkUpload()">Import Products</button>
            <span id="bulkMsg" class="muted"></span>
          </div>
        </div>
      </div>

      <div>
        <div class="box">
          <div class="row" style="justify-content:space-between">
            <h2>Stock Catalog (<span id="catCount">0</span>)</h2>
            <div class="row">
              <button type="button" class="btn sm red" onclick="removeAllDemo()">Remove demo</button>
              <button type="button" class="btn sm" onclick="restoreDemo()">Restore demo</button>
            </div>
          </div>
          <div class="row" style="margin:8px 0">
            <input id="catSearch" placeholder="Search name, SKU, sub-category..." style="flex:1" oninput="renderCatalog()">
            <select id="catFilter" onchange="renderCatalog()"><option value="all">All items</option><option value="live">Live only</option><option value="demo">Demo only</option><option value="oos">Sold out</option></select>
          </div>
          <div class="table-wrap" style="max-height:760px">
            <table><thead><tr><th>Photo</th><th>Product</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody id="catBody"></tbody></table>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- CATEGORIES TAB -->
  <section id="tab-categories" hidden>
    <div class="box">
      <h2>Categories &amp; Sub-categories</h2>
      <div class="row" style="margin-bottom:12px">
        <input id="newCatName" placeholder="New category name">
        <button type="button" class="btn" onclick="addCategoryItem()">Add Category</button>
        <button type="button" class="btn" onclick="saveCategoriesServer()">Save All Category Changes</button>
        <span id="catSaveMsg" class="muted"></span>
      </div>
      <div id="catManagerList"></div>
    </div>
  </section>

  <!-- ORDERS TAB -->
  <section id="tab-orders" hidden>
    <div class="box">
      <h2>Orders, Tracking &amp; Refunds (<span id="ordCount">0</span>)</h2>
      <div class="table-wrap">
        <table><thead><tr><th>Order # &amp; Date</th><th>Customer &amp; City</th><th>Items &amp; Total</th><th>Status &amp; Tracking</th><th>Refund / Actions</th></tr></thead><tbody id="ordBody"></tbody></table>
      </div>
    </div>
  </section>

  <!-- CUSTOMERS TAB -->
  <section id="tab-customers" hidden>
    <div class="box">
      <h2>Customers (<span id="custCount">0</span>)</h2>
      <div class="table-wrap">
        <table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Addresses</th><th>Orders</th><th>Total Spent</th><th>Last Active</th></tr></thead><tbody id="custBody"></tbody></table>
      </div>
    </div>
  </section>

  <!-- MARKETING & REVIEWS TAB -->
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
        <h2>Promo &amp; Announcement Banners</h2>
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

  <!-- SETTINGS & AUDIT TAB -->
  <section id="tab-settings" hidden>
    <div class="cards">
      <div class="box">
        <h2>Store Settings</h2>
        <form onsubmit="saveSettingsForm(event)">
          <div class="field"><label>Store Name</label><input id="stName"></div>
          <div class="field"><label>Free Standard Delivery Above (₹)</label><input id="stFreeMin" type="number" min="0"></div>
          <div class="field"><label>Support Email</label><input id="stEmail" type="email"></div>
          <div class="field"><label>Support Phone / WhatsApp</label><input id="stPhone"></div>
          <div class="field"><label>Top Announcement Messages (one per line)</label><textarea id="stAnn" rows="3"></textarea></div>
          <label class="row"><input type="checkbox" id="stCod"> Enable Cash on Delivery (COD)</label>
          <button type="submit" class="btn" style="margin-top:10px">Save Settings</button>
          <span id="stMsg" class="muted"></span>
        </form>
      </div>
      <div class="box">
        <h2>Admin Audit Log</h2>
        <div class="table-wrap" style="max-height:460px">
          <table><thead><tr><th>Timestamp</th><th>Admin</th><th>Action</th><th>Target</th><th>Summary</th></tr></thead><tbody id="auditBody"></tbody></table>
        </div>
      </div>
    </div>
  </section>
</main>

<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.min.js"></script>
<script>
let CATS = ${catsJson};
let SUBCATS = ${subcatsJson};
let HIDDEN_CATS = [];
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const rs=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const tot=p=>Object.values(p.sizes||{}).reduce((a,b)=>a+b,0);
let items=[], orders=[], reviews=[], subscribers=[], customers=[], coupons=[], banners=[], settings={}, audit=[];
let imgs=[], colors=[];
let currentTab = "${safeTab}";
let liveTimer = null, leafletMap = null, leafletLayer = null, charts = {};

async function api(url, opts={}) {
  const res = await fetch(url, opts);
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/csv")) return res;
  const data = await res.json().catch(()=>({}));
  if (res.status === 401) { location.href = "/admin"; throw new Error("Unauthorized"); }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function switchTab(name, push=true) {
  currentTab = name;
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected", String(b.dataset.tab===name)));
  document.querySelectorAll("main > section").forEach(s=>s.hidden = s.id !== "tab-" + name);
  if (push) {
    const dest = name === "analytics" ? "/admin/analytics" : "/admin/" + name;
    if (location.pathname !== dest) history.pushState({}, "", dest);
  }
  clearInterval(liveTimer);
  if (name === "analytics") {
    loadAnalytics();
    liveTimer = setInterval(loadAnalytics, 4000);
    setTimeout(() => leafletMap?.invalidateSize(), 120);
  } else if (name === "categories") {
    renderCatManager();
  } else if (name === "customers") {
    loadCustomers();
  } else if (name === "settings") {
    loadSettingsAndAudit();
  }
}
window.addEventListener("popstate", () => {
  const seg = location.pathname.replace(/^\\/admin\\/?/, "") || "analytics";
  switchTab(seg, false);
});

// ---- ANALYTICS ----
function toggleCustomDates() {
  const custom = $("anRange").value === "custom";
  $("anFrom").hidden = !custom; $("anTo").hidden = !custom;
}
function analyticsQuery() {
  const r = $("anRange").value;
  if (r === "custom") return \`range=custom&from=\${encodeURIComponent($("anFrom").value)}&to=\${encodeURIComponent($("anTo").value)}\`;
  return \`range=\${encodeURIComponent(r)}\`;
}
function exportAnalyticsCsv() { location.href = \`/api/admin/analytics?format=csv&\${analyticsQuery()}\`; }

function drawBar(id, labels, data, label, color="#141414", type="bar") {
  const ctx = $(id); if (!ctx || !window.Chart) return;
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart(ctx, {
    type,
    data: { labels, datasets: [{ label, data, backgroundColor: color, borderColor: color, tension: 0.25 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: type === "doughnut" } } }
  });
}

async function loadAnalytics() {
  try {
    const d = await api("/api/admin/analytics?" + analyticsQuery());
    const k = d.kpis || {};
    $("livePulseCount").textContent = k.liveVisitorsCount || 0;
    $("akLive").textContent = k.liveVisitorsCount || 0;
    $("akRev").textContent = rs(k.revenue || 0);
    $("akOrders").textContent = k.ordersCount || 0;
    $("akConv").textContent = (k.conversionRate || 0) + "%";
    $("akAov").textContent = rs(k.aov || 0);
    $("akAbandon").textContent = k.abandonedCarts || 0;

    $("anLiveBody").innerHTML = (d.liveNow || []).map(v => \`<tr>
      <td><b>\${esc(v.actorName || "Guest")}</b></td>
      <td>\${esc(v.productName || v.page || "/")}</td>
      <td>\${esc(v.device || "")} / \${esc(v.browser || "")}</td>
      <td>\${esc(v.city || "")}, \${esc(v.region || "")}</td>
      <td>\${Math.max(0, Math.round((Date.now() - v.lastSeen)/1000))}s ago</td>
    </tr>\`).join("") || '<tr><td colspan="5" class="muted">No visitors active in last 60s.</td></tr>';

    $("anCartsBody").innerHTML = (d.activeCarts || []).map(v => {
      const idleMin = Math.round((Date.now() - v.lastSeen) / 60000);
      return \`<tr>
        <td><b>\${esc(v.actorName || "Guest")}</b></td>
        <td>\${esc(v.city || "")}</td>
        <td>\${(v.cart||[]).map(c=>esc(c.name)+" ("+esc(c.s)+") ×"+c.n).join(", ")}</td>
        <td><b>\${rs(v.cartValue || 0)}</b></td>
        <td><span class="badge \${idleMin >= 5 ? "low" : "live"}">\${idleMin >= 5 ? "Abandoned" : "Active"}</span></td>
      </tr>\`;
    }).join("") || '<tr><td colspan="5" class="muted">No active carts right now.</td></tr>';

    $("anFeed").innerHTML = (d.activityFeed || []).map(e => \`<tr>
      <td class="muted">\${new Date(e.ts).toLocaleTimeString("en-IN")}</td>
      <td><b>\${esc(e.actorName || "Guest")}</b></td>
      <td><span class="badge">\${esc(e.type)}</span></td>
      <td>\${esc(e.productName || e.page || "")} \${e.value ? "(" + rs(e.value) + ")" : ""}</td>
      <td>\${esc(e.city || "")}</td>
    </tr>\`).join("") || '<tr><td colspan="5" class="muted">No consented visitor activity recorded in range yet.</td></tr>';

    const c = d.charts || {};
    drawBar("chSales", (c.salesOverTime||[]).map(x=>x.date), (c.salesOverTime||[]).map(x=>x.revenue), "Revenue (₹)", "#C41C26", "line");
    drawBar("chFunnel", (c.funnel||[]).map(x=>x.stage), (c.funnel||[]).map(x=>x.count), "Sessions", "#141414", "bar");
    drawBar("chProducts", (c.topProducts||[]).map(x=>x.label), (c.topProducts||[]).map(x=>x.value), "Revenue / Views", "#141414", "bar");
    const catCombo = [...(c.topCategories||[]).slice(0,4), ...(c.topSubcategories||[]).slice(0,4)];
    drawBar("chCats", catCombo.map(x=>x.label), catCombo.map(x=>x.value), "Category / Sub", "#C41C26", "bar");
    drawBar("chSources", (c.trafficSources||[]).map(x=>x.label), (c.trafficSources||[]).map(x=>x.value), "Visits", ["#141414","#C41C26","#595959","#157347","#888"], "doughnut");

    $("anLowStock").innerHTML = (c.lowStock || []).map(p => \`<tr>
      <td><b>\${esc(p.name)}</b> \${p.demo?'<span class="badge demo">Demo</span>':''}</td>
      <td>\${esc(p.cat)}\${p.subcat?" · "+esc(p.subcat):""}</td>
      <td><span class="badge low">\${p.stock}</span></td>
      <td><button type="button" class="btn sm" onclick="switchTab('products');editProd(\${p.id})">Restock</button></td>
    </tr>\`).join("") || '<tr><td colspan="4" class="muted">No low-stock items.</td></tr>';

    // Leaflet map
    if (window.L && $("mapBox")) {
      if (!leafletMap) {
        leafletMap = L.map("mapBox").setView([20.5937, 78.9629], 5);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap" }).addTo(leafletMap);
        leafletLayer = L.layerGroup().addTo(leafletMap);
      }
      leafletLayer.clearLayers();
      for (const g of d.geoPoints || []) {
        const radius = Math.min(26, 7 + (g.visitors || 0) * 2 + (g.orders || 0) * 3);
        L.circleMarker([g.lat, g.lon], { radius, color: "#C41C26", fillColor: "#C41C26", fillOpacity: 0.55 })
          .bindPopup(\`<b>\${esc(g.city)}, \${esc(g.region)}</b><br>Visitors: \${g.visitors} · Orders: \${g.orders}\`)
          .addTo(leafletLayer);
      }
    }
  } catch {}
}

// ---- PRODUCTS ----
function syncProdSubcat(preferred) {
  const cat = $("pCat").value;
  const subs = SUBCATS[cat] || [];
  $("pSubcat").innerHTML = subs.map(s => \`<option value="\${esc(s)}">\${esc(s)}</option>\`).join("") || '<option value="">General</option>';
  if (preferred && subs.includes(preferred)) $("pSubcat").value = preferred;
}
function updateCalc() {
  const mrp=+$("pMrp").value||0, price=+$("pPrice").value||0, cost=+$("pCost").value||0;
  if(!mrp||!price){$("priceCalc").textContent="";return}
  const disc=Math.max(0,Math.round((1-price/mrp)*100));
  const profit=cost?price-cost:null;
  $("priceCalc").textContent=\`Discount: \${disc}% off (Customer saves \${rs(Math.max(0,mrp-price))})\${profit!==null?(" · Margin: "+rs(profit)+" ("+Math.round((profit/price)*100)+"%)"):""}\`;
}
function renderPhotos() {
  $("photoGrid").innerHTML = imgs.map((u,i)=>\`<div class="ph-item"><img src="\${esc(u.startsWith("http")||u.startsWith("data:")||u.startsWith("/")?u:"/"+u)}" alt=""><div class="muted" style="font-size:10px">\${i===0?"Primary":i===1?"Hover":"#"+(i+1)}</div><div class="ph-acts">\${i>0?\`<button type="button" class="btn sm" onclick="moveImg(\${i},-1)">←</button>\`:""}\${i>0?\`<button type="button" class="btn sm" onclick="makePrimary(\${i})">1st</button>\`:""}<button type="button" class="btn sm red" onclick="rmImg(\${i})">×</button></div></div>\`).join("");
}
function addImgUrl(){const v=$("imgUrlInput").value.trim();if(!v)return;if(imgs.length>=6)return alert("Max 6 photos");imgs.push(v);$("imgUrlInput").value="";renderPhotos();}
function moveImg(i,d){const j=i+d;if(j<0||j>=imgs.length)return;[imgs[i],imgs[j]]=[imgs[j],imgs[i]];renderPhotos();}
function makePrimary(i){const[x]=imgs.splice(i,1);imgs.unshift(x);renderPhotos();}
function rmImg(i){imgs.splice(i,1);renderPhotos();}
async function handleFiles(files){
  for(const f of [...files]){
    if(imgs.length>=6)break;
    const dataUrl=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(f);});
    const img=await new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.src=dataUrl;});
    const c=document.createElement("canvas");
    const sc=Math.min(1,900/Math.max(img.width,img.height));
    c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    imgs.push(c.toDataURL("image/jpeg",0.82));
  }
  renderPhotos();
}
$("imgFile").onchange=e=>{handleFiles(e.target.files);e.target.value="";};
const dz=$("dropZone");
dz.ondragover=e=>{e.preventDefault()};
dz.ondrop=e=>{e.preventDefault();handleFiles(e.dataTransfer.files)};

function addSizeRow(sz="",qty=0){
  const d=document.createElement("div");d.className="size-row";
  d.innerHTML=\`<input class="sz-k" placeholder="Size" value="\${esc(sz)}"><input class="sz-v" type="number" min="0" value="\${qty}"><button type="button" class="btn sm red" onclick="this.parentElement.remove()">×</button>\`;
  $("sizeRows").appendChild(d);
}
function presetSizes(arr){$("sizeRows").innerHTML="";arr.forEach(s=>addSizeRow(s,5));}
function addColor(){const n=$("colName").value.trim();if(!n)return;colors.push({name:n,hex:$("colHex").value});$("colName").value="";renderColors();}
function renderColors(){$("colorChips").innerHTML=colors.map((c,i)=>\`<span class="badge" style="background:#fff;border:1px solid #ccc;display:inline-flex;align-items:center;gap:5px"><span style="width:12px;height:12px;border-radius:50%;background:\${esc(c.hex)}"></span>\${esc(c.name)} <button type="button" style="border:0;padding:0 3px" onclick="colors.splice(\${i},1);renderColors()">×</button></span>\`).join("");}

function resetProdForm(){
  $("prodForm").reset();$("pId").value="";$("formTitle").textContent="Add New Product";$("prodMsg").textContent="";
  imgs=[];colors=[{name:"Black",hex:"#141414"}];
  renderPhotos();renderColors();syncProdSubcat();presetSizes(["S","M","L","XL"]);updateCalc();
}
function editProd(id){
  const p=items.find(x=>x.id==id);if(!p)return;
  $("formTitle").textContent="Edit Product #"+p.id;
  $("pId").value=p.id;$("pName").value=p.name||"";$("pSku").value=p.sku||"";$("pBrand").value=p.brand||"ZINABAR Surplus";
  $("pBadge").value=p.badge||"";$("pCat").value=p.cat||CATS[0];syncProdSubcat(p.subcat);$("pAud").value=p.audience||"Unisex";
  $("pMrp").value=p.mrp;$("pPrice").value=p.price;$("pCost").value=p.costPrice||0;$("pTax").value=p.taxNote||"Inclusive of all taxes";
  $("pFit").value=p.fit||"";$("pFabric").value=p.fabric||"";$("pCare").value=p.care||"";$("pDesc").value=p.desc||"";
  $("pDrop").checked=Boolean(p.drop);$("pTrend").checked=Boolean(p.trend);$("pDemo").checked=Boolean(p.demo);
  imgs=[...(p.imgs||[])];colors=[...(p.colors||[])];
  renderPhotos();renderColors();
  $("sizeRows").innerHTML="";Object.entries(p.sizes||{}).forEach(([k,v])=>addSizeRow(k,v));
  updateCalc();window.scrollTo(0,0);
}

$("prodForm").onsubmit=async e=>{
  e.preventDefault();
  const sizes={};
  document.querySelectorAll("#sizeRows .size-row").forEach(r=>{
    const k=r.querySelector(".sz-k").value.trim(), v=parseInt(r.querySelector(".sz-v").value,10);
    if(k && Number.isInteger(v) && v>=0) sizes[k]=v;
  });
  const payload={
    id:$("pId").value||undefined,name:$("pName").value.trim(),sku:$("pSku").value.trim(),brand:$("pBrand").value.trim(),
    badge:$("pBadge").value.trim(),cat:$("pCat").value,subcat:$("pSubcat").value,audience:$("pAud").value,
    mrp:+$("pMrp").value,price:+$("pPrice").value,costPrice:+$("pCost").value||0,taxNote:$("pTax").value.trim(),
    fit:$("pFit").value.trim(),fabric:$("pFabric").value.trim(),care:$("pCare").value.trim(),desc:$("pDesc").value.trim(),
    drop:$("pDrop").checked,trend:$("pTrend").checked,demo:$("pDemo").checked,imgs,colors,sizes
  };
  $("prodMsg").textContent="Saving...";
  try{
    const res=await api("/api/admin/products",{method:payload.id?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    items=res.items;$("prodMsg").textContent="Saved!";renderCatalog();if(!payload.id)resetProdForm();
  }catch(err){$("prodMsg").textContent=err.message;}
};

$("bulkFile").onchange = async e => {
  const f = e.target.files?.[0];
  if (f) $("bulkInput").value = await f.text();
};
async function submitBulkUpload() {
  const raw = $("bulkInput").value.trim();
  if (!raw) return;
  let products = [];
  if (raw.startsWith("[")) {
    try { products = JSON.parse(raw); } catch { $("bulkMsg").textContent = "Invalid JSON array."; return; }
  } else {
    const lines = raw.split(/\\r?\\n/).filter(Boolean);
    const hdr = lines.shift().split(",").map(s=>s.trim());
    products = lines.map(line => {
      const cols = line.split(",");
      const obj = {};
      hdr.forEach((h, i) => obj[h] = (cols[i] || "").trim());
      if (typeof obj.sizes === "string") {
        const sm = {};
        obj.sizes.split(";").forEach(pair => { const [k,v] = pair.split(":"); if (k) sm[k.trim()] = Number(v||0); });
        obj.sizes = sm;
      }
      if (typeof obj.imgs === "string") obj.imgs = obj.imgs.split(";").map(s=>s.trim()).filter(Boolean);
      return obj;
    });
  }
  $("bulkMsg").textContent = "Importing...";
  try {
    const d = await api("/api/admin/products?bulk=1", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ products }) });
    items = d.items; renderCatalog();
    $("bulkMsg").textContent = \`Imported \${d.createdCount} item(s).\${d.errors?.length ? " Issues: " + d.errors.join("; ") : ""}\`;
  } catch (err) { $("bulkMsg").textContent = err.message; }
}

async function delProd(id){if(!confirm("Delete product #"+id+"?"))return;items=(await api("/api/admin/products?id="+id,{method:"DELETE"})).items;renderCatalog();}
async function removeAllDemo(){if(!confirm("Remove all demo products?"))return;items=(await api("/api/admin/products?demo=1",{method:"DELETE"})).items;renderCatalog();}
async function restoreDemo(){items=(await api("/api/admin/products?resetDemo=1",{method:"POST"})).items;renderCatalog();}

function renderCatalog(){
  const q=$("catSearch").value.trim().toLowerCase(),f=$("catFilter").value;
  const list=items.filter(p=>(f==="all"||(f==="live"&&!p.demo)||(f==="demo"&&p.demo)||(f==="oos"&&tot(p)===0))&&(!q||(p.name+" "+p.cat+" "+(p.subcat||"")+" "+(p.sku||"")).toLowerCase().includes(q)));
  $("catCount").textContent=list.length;
  $("catBody").innerHTML=list.map(p=>{
    const u=p.imgs?.[0]||p.fallback||"collections/hero.jpg";
    const src=u.startsWith("http")||u.startsWith("data:")||u.startsWith("/")?u:"/"+u;
    const t=tot(p);
    return \`<tr><td><img class="thumb" src="\${esc(src)}" alt=""></td><td><b>\${esc(p.name)}</b><div class="muted">\${esc(p.cat)}\${p.subcat?" · "+esc(p.subcat):""} · \${p.demo?'<span class="badge demo">Demo</span>':'<span class="badge live">Live</span>'}</div></td><td><b>\${rs(p.price)}</b> <s class="muted">\${rs(p.mrp)}</s></td><td><span class="badge \${t<=5?'low':''}">\${t}</span></td><td><div class="row"><button type="button" class="btn sm" onclick="editProd(\${p.id})">Edit</button><a class="btn sm" style="text-decoration:none" href="/product/\${p.id}" target="_blank">View ↗</a><button type="button" class="btn sm red" onclick="delProd(\${p.id})">Del</button></div></td></tr>\`;
  }).join("")||'<tr><td colspan="5" class="muted">No products match.</td></tr>';
}

// ---- CATEGORIES ----
function renderCatManager() {
  $("catManagerList").innerHTML = CATS.map((c, ci) => {
    const subs = SUBCATS[c] || [];
    const hidden = HIDDEN_CATS.includes(c);
    return \`<div style="background:#fff;border:1px solid var(--line);padding:12px;margin-bottom:10px;border-radius:2px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <div><b>\${esc(c)}</b> \${hidden?'<span class="badge low">Hidden</span>':'<span class="badge live">Visible</span>'}</div>
        <div class="row">
          <button type="button" class="btn sm" onclick="toggleCatHidden('\${esc(c)}')">\${hidden?"Show":"Hide"}</button>
          <input id="addSub-\${ci}" placeholder="New sub-category" style="padding:4px 8px">
          <button type="button" class="btn sm" onclick="addSubcat(\${ci},'\${esc(c)}')">+ Sub-category</button>
        </div>
      </div>
      <div class="row">\${subs.map((sc, si) => \`<span class="badge">\${esc(sc)} <button type="button" style="border:0;background:none;padding:0 3px" onclick="SUBCATS['\${esc(c)}'].splice(\${si},1);renderCatManager()">×</button></span>\`).join("") || '<span class="muted">No sub-categories</span>'}</div>
    </div>\`;
  }).join("");
}
function addCategoryItem(){const c=$("newCatName").value.trim();if(!c||CATS.includes(c))return;CATS.push(c);SUBCATS[c]=[];$("newCatName").value="";renderCatManager();$("pCat").innerHTML=CATS.map(x=>\`<option>\${esc(x)}</option>\`).join("");}
function addSubcat(ci, c){const v=$("addSub-"+ci).value.trim();if(!v)return;(SUBCATS[c]||=[]).push(v);renderCatManager();}
function toggleCatHidden(c){HIDDEN_CATS=HIDDEN_CATS.includes(c)?HIDDEN_CATS.filter(x=>x!==c):[...HIDDEN_CATS,c];renderCatManager();}
async function saveCategoriesServer(){
  $("catSaveMsg").textContent="Saving...";
  const d=await api("/api/admin/categories",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({cats:CATS,subcats:SUBCATS,hidden:HIDDEN_CATS})});
  CATS=d.categories.cats;SUBCATS=d.categories.subcats;HIDDEN_CATS=d.categories.hidden||[];
  $("catSaveMsg").textContent="Saved!";renderCatManager();
}

// ---- ORDERS ----
const ORD_STATUSES = ["Placed","Packed","Shipped","Out for delivery","Delivered","Cancelled","Return Requested","Returned","Exchange Requested","Exchanged"];
async function updateOrderRow(no) {
  const st = $("ost-"+no).value, trk = $("otrk-"+no).value, car = $("ocar-"+no).value;
  const rSt = $("orst-"+no).value, rAmt = +($("oramt-"+no).value||0);
  const d = await api("/api/admin/orders", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ no, status: st, trackingNumber: trk, carrier: car, refund: { status: rSt, amount: rAmt } })
  });
  orders = d.orders; renderOrders();
}
function renderOrders(){
  $("ordCount").textContent = orders.length;
  $("ordBody").innerHTML = orders.map(o => {
    const curSt = o.status === "New" ? "Placed" : o.status;
    return \`<tr>
      <td><b>#\${o.no}</b><div class="muted">\${esc(o.createdAt?new Date(o.createdAt).toLocaleString("en-IN"):"")}</div></td>
      <td><b>\${esc(o.name)}</b><div class="muted">\${esc(o.phone||"")} · \${esc(o.city||"")} \${esc(o.state||"")}</div><div class="muted">\${esc(o.address||"")}</div></td>
      <td>\${(o.lines||[]).map(l=>\`<div>\${esc(l.name)} (\${esc(l.s)}) × \${l.n}</div>\`).join("")}<b>\${rs(o.total)}</b> <span class="muted">(\${esc(o.pay)})</span></td>
      <td>
        <select id="ost-\${o.no}">\${ORD_STATUSES.map(s=>\`<option \${curSt===s?"selected":""}>\${s}</option>\`).join("")}</select>
        <div class="row" style="margin-top:4px"><input id="ocar-\${o.no}" placeholder="Carrier" value="\${esc(o.carrier||"")}" style="width:90px"><input id="otrk-\${o.no}" placeholder="Tracking #" value="\${esc(o.trackingNumber||"")}" style="width:120px"></div>
      </td>
      <td>
        <div class="row">
          <select id="orst-\${o.no}"><option value="None">No refund</option><option \${o.refund?.status==="Pending"?"selected":""}>Pending</option><option \${o.refund?.status==="Processed"?"selected":""}>Processed</option><option \${o.refund?.status==="Rejected"?"selected":""}>Rejected</option></select>
          <input id="oramt-\${o.no}" type="number" min="0" value="\${o.refund?.amount||0}" style="width:76px">
        </div>
        <button type="button" class="btn sm" style="margin-top:6px" onclick="updateOrderRow('\${o.no}')">Save Order</button>
      </td>
    </tr>\`;
  }).join("") || '<tr><td colspan="5" class="muted">No orders yet.</td></tr>';
}

// ---- CUSTOMERS ----
async function loadCustomers(){
  const d = await api("/api/admin/customers");
  customers = d.customers || [];
  $("custCount").textContent = customers.length;
  $("custBody").innerHTML = customers.map(c => \`<tr><td><b>\${esc(c.name)}</b></td><td>\${esc(c.email)}</td><td>\${esc(c.phone||"—")}</td><td>\${c.addressesCount||0}</td><td>\${c.ordersCount||0}</td><td><b>\${rs(c.totalSpent||0)}</b></td><td class="muted">\${c.lastActive?new Date(c.lastActive).toLocaleDateString("en-IN"):"—"}</td></tr>\`).join("") || '<tr><td colspan="7" class="muted">No customers yet.</td></tr>';
}

// ---- COUPONS, BANNERS, REVIEWS, SUBSCRIBERS ----
async function createCoupon(e){
  e.preventDefault();
  const d = await api("/api/admin/coupons",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:$("cpCode").value,type:$("cpType").value,value:+$("cpVal").value,minOrder:+$("cpMin").value||0,maxDiscount:+$("cpMax").value||0,expiresAt:$("cpExp").value})});
  coupons = d.coupons; renderMarketing(); e.target.reset();
}
async function toggleCoupon(id, active){coupons=(await api("/api/admin/coupons",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,active})})).coupons;renderMarketing();}
async function delCoupon(id){coupons=(await api("/api/admin/coupons?id="+id,{method:"DELETE"})).coupons;renderMarketing();}
async function createBanner(e){
  e.preventDefault();
  const d = await api("/api/admin/banners",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slot:$("bnSlot").value,title:$("bnTitle").value,subtitle:$("bnSub").value,link:$("bnLink").value})});
  banners = d.banners; renderMarketing(); e.target.reset();
}
async function toggleBanner(id, active){banners=(await api("/api/admin/banners",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,active})})).banners;renderMarketing();}
async function delBanner(id){banners=(await api("/api/admin/banners?id="+id,{method:"DELETE"})).banners;renderMarketing();}
async function delRev(id){reviews=(await api("/api/admin/reviews?id="+id,{method:"DELETE"})).reviews;renderMarketing();}
async function delSub(em){subscribers=(await api("/api/admin/subscribers?email="+encodeURIComponent(em),{method:"DELETE"})).subscribers;renderMarketing();}

function renderMarketing(){
  $("cpBody").innerHTML = coupons.map(c=>\`<tr><td><b>\${esc(c.code)}</b></td><td>\${c.type==="percent"?c.value+"% off":rs(c.value)+" off"}\${c.minOrder?" (min "+rs(c.minOrder)+")":""}</td><td>\${c.usedCount||0}</td><td><button type="button" class="btn sm" onclick="toggleCoupon(\${c.id},\${!c.active})">\${c.active?"Active":"Paused"}</button></td><td><button type="button" class="btn sm red" onclick="delCoupon(\${c.id})">×</button></td></tr>\`).join("") || '<tr><td colspan="5" class="muted">No coupons yet.</td></tr>';
  $("bnBody").innerHTML = banners.map(b=>\`<tr><td>\${esc(b.slot)}</td><td><b>\${esc(b.title)}</b></td><td><button type="button" class="btn sm" onclick="toggleBanner(\${b.id},\${!b.active})">\${b.active?"Active":"Hidden"}</button></td><td><button type="button" class="btn sm red" onclick="delBanner(\${b.id})">×</button></td></tr>\`).join("") || '<tr><td colspan="4" class="muted">No banners.</td></tr>';
  $("revCount").textContent = reviews.length;
  $("revBody").innerHTML = reviews.map(r=>{const p=items.find(x=>x.id==r.productId);return \`<tr><td>\${esc(p?.name||"#"+r.productId)}</td><td><b>\${r.rating}★</b></td><td><b>\${esc(r.authorName)}</b>: \${esc(r.comment)}</td><td><button type="button" class="btn sm red" onclick="delRev('\${r.id}')">×</button></td></tr>\`;}).join("") || '<tr><td colspan="4" class="muted">No reviews yet.</td></tr>';
  $("subCount").textContent = subscribers.length;
  $("subBody").innerHTML = subscribers.map(e=>\`<tr><td>\${esc(e)}</td><td><button type="button" class="btn sm red" onclick="delSub('\${esc(e)}')">×</button></td></tr>\`).join("") || '<tr><td colspan="2" class="muted">No subscribers yet.</td></tr>';
}

// ---- SETTINGS & AUDIT LOG ----
async function loadSettingsAndAudit(){
  const [stRes, auRes] = await Promise.all([api("/api/admin/settings"), api("/api/admin/audit")]);
  settings = stRes.settings || {};
  audit = auRes.audit || [];
  $("stName").value = settings.storeName || "ZINABAR";
  $("stFreeMin").value = settings.freeShipMin ?? 1999;
  $("stEmail").value = settings.supportEmail || "";
  $("stPhone").value = settings.supportPhone || "";
  $("stAnn").value = (settings.announcements || []).join("\\n");
  $("stCod").checked = settings.codEnabled !== false;
  $("auditBody").innerHTML = audit.map(a => \`<tr><td class="muted">\${new Date(a.ts).toLocaleString("en-IN")}</td><td>\${esc(a.actor)}</td><td><span class="badge">\${esc(a.action)}</span></td><td>\${esc(a.target)}</td><td>\${esc(a.summary)}</td></tr>\`).join("") || '<tr><td colspan="5" class="muted">No audit entries yet.</td></tr>';
}
async function saveSettingsForm(e){
  e.preventDefault();
  $("stMsg").textContent = "Saving...";
  const d = await api("/api/admin/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    storeName:$("stName").value, freeShipMin:+$("stFreeMin").value, supportEmail:$("stEmail").value, supportPhone:$("stPhone").value,
    codEnabled:$("stCod").checked, announcements:$("stAnn").value.split(/\\r?\\n/).map(s=>s.trim()).filter(Boolean)
  })});
  settings = d.settings; $("stMsg").textContent = "Saved!"; loadSettingsAndAudit();
}

$("logoutBtn").onclick=async()=>{await fetch("/api/admin/logout",{method:"POST"});location.href="/admin";};

async function init(){
  $("pCat").innerHTML = CATS.map(c=>\`<option>\${esc(c)}</option>\`).join("");
  resetProdForm();
  try {
    const [pr, or, sr, rr, cr, cpr, bnr] = await Promise.all([
      api("/api/admin/products"),
      api("/api/admin/orders"),
      api("/api/admin/subscribers"),
      api("/api/admin/reviews"),
      api("/api/admin/categories"),
      api("/api/admin/coupons"),
      api("/api/admin/banners")
    ]);
    items = pr.items||[]; orders = or.orders||[]; subscribers = sr.subscribers||[];
    reviews = rr.reviews||[]; coupons = cpr.coupons||[]; banners = bnr.banners||[];
    if (cr.categories) {
      CATS = cr.categories.cats || CATS;
      SUBCATS = cr.categories.subcats || SUBCATS;
      HIDDEN_CATS = cr.categories.hidden || [];
      $("pCat").innerHTML = CATS.map(c=>\`<option>\${esc(c)}</option>\`).join("");
      syncProdSubcat();
    }
    renderCatalog(); renderOrders(); renderMarketing();
    switchTab(currentTab, false);
  } catch {}
}
init();
</script>
</body>
</html>`;
}

export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  const tab = sp.get("tab") || "analytics";
  const identity = getAdminIdentity(request);
  if (!isAuthConfigured() || !identity) {
    return new Response(
      loginHtml({
        configured: isAuthConfigured(),
        googleEnabled: isFirebaseConfigured() && isAdminEmailConfigured(),
        passwordEnabled: isPasswordConfigured()
      }),
      { status: 401, headers: SEC_HEADERS }
    );
  }
  return new Response(adminHtml(identity, tab), { status: 200, headers: SEC_HEADERS });
}