import {
  getAdminIdentity,
  isAuthConfigured,
  isAdminEmailConfigured,
  isFirebaseConfigured,
  isPasswordConfigured,
  isSupabaseAuthConfigured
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
<meta name="theme-color" content="#12100E">
<link rel="preload" href="/fonts/the-cathedral.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/traditio.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/theme.css">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--candlelight),var(--bg);background-color:var(--bg);color:var(--text);font:400 15px/1.6 var(--font-body);padding:20px}
.box{width:min(430px,100%);background:var(--split-backdrop);padding:28px;border:1px solid var(--line-strong);border-top:4px solid var(--accent);border-radius:var(--rad);box-shadow:var(--shadow)}
h1{margin:0 0 8px;font-family:var(--font-heading);font-weight:400;font-size:26px;color:var(--text);letter-spacing:.02em}
input,button{width:100%;font:inherit;padding:10px 12px;border:1px solid var(--line-strong);border-radius:8px;margin-top:8px;min-height:44px;background:var(--surface-2);color:var(--text)}
button{background:var(--accent);border-color:var(--accent-line);color:var(--text);font-weight:600;cursor:pointer;transition:background .2s ease,border-color .2s ease}
button:hover{background:var(--accent-hover);border-color:var(--gold)}
button.google{background:var(--surface);color:var(--text);border-color:var(--gold)}
button.google:hover{background:var(--surface-2)}
.err{color:var(--error-text);font-size:13px;min-height:1.2em;margin-top:8px}
.sep{text-align:center;font-size:12px;color:var(--text-muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.08em}
a{color:var(--gold);font-size:13px}
</style>
</head>
<body>
<main class="box">
  <div style="margin-bottom:10px"><div class="zn-split-mark" style="font-size:32px"><span class="zn-left">Zin</span><span class="zn-right">abar</span></div><h1>Admin Vault</h1></div>
  <p style="margin:0 0 12px;color:var(--text-muted)">Admin-role sign-in required. Redirects to <b>/admin/analytics</b>.</p>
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
async function exchangeSupabaseSession(sb) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session?.access_token) return false;
  msg.textContent = "Verifying admin role...";
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: session.access_token })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { msg.textContent = data.error || "Access denied for this Google account."; return false; }
  location.href = data.redirect || "/admin/analytics";
  return true;
}
if (gBtn) {
  (async () => {
    try {
      const cfg = await (await fetch("/api/config")).json();
      if (cfg.supabaseGoogleEnabled && cfg.supabase) {
        const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
        const sb = createClient(cfg.supabase.url, cfg.supabase.anonKey);
        if (location.hash.includes("access_token") || location.search.includes("code=")) {
          await new Promise(r => setTimeout(r, 300));
          await exchangeSupabaseSession(sb);
        }
        gBtn.onclick = async () => {
          msg.textContent = "Redirecting to Google...";
          const ok = await exchangeSupabaseSession(sb);
          if (ok) return;
          const { error } = await sb.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: location.origin + "/admin/analytics" }
          });
          if (error) msg.textContent = error.message;
        };
      } else if (cfg.firebase?.apiKey) {
        const [{ initializeApp }, authMod] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js")
        ]);
        const app = initializeApp(cfg.firebase);
        const fbAuth = authMod.getAuth(app);
        const submitFbUser = async u => {
          if (!u) return false;
          msg.textContent = "Verifying admin role...";
          const idToken = await u.getIdToken();
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accessToken: idToken })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) { msg.textContent = data.error || "Access denied for this Google account."; return false; }
          location.href = data.redirect || "/admin/analytics";
          return true;
        };
        try {
          const red = await authMod.getRedirectResult(fbAuth);
          if (red?.user) await submitFbUser(red.user);
        } catch (err) {
          msg.textContent = err?.message || "Google sign-in failed.";
        }
        gBtn.onclick = async () => {
          msg.textContent = "Opening Google sign-in...";
          const provider = new authMod.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: "select_account" });
          try {
            const cred = await authMod.signInWithPopup(fbAuth, provider);
            await submitFbUser(cred.user);
          } catch (err) {
            if (err?.code === "auth/popup-blocked" || err?.code === "auth/operation-not-supported-in-this-environment") {
              await authMod.signInWithRedirect(fbAuth, provider);
            } else if (err?.code !== "auth/popup-closed-by-user") {
              msg.textContent = err?.message || "Google sign-in failed.";
            }
          }
        };
      } else {
        msg.textContent = "Google Sign-In provider is not configured.";
      }
    } catch (err) {
      msg.textContent = err?.message || "Could not initialize Google Sign-In.";
    }
  })();
}
</script>` : ""}
</body>
</html>`;
}

const VALID_TABS = new Set(["analytics", "products", "categories", "orders", "customers", "marketing", "inbox", "settings", "checklist"]);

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
<meta name="theme-color" content="#12100E">
<link rel="preload" href="/fonts/the-cathedral.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/traditio.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/theme.css">
<style>
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:var(--candlelight),var(--bg);background-color:var(--bg);color:var(--text);font:400 14px/1.55 var(--font-body)}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 4vw;border-bottom:1px solid var(--line-strong);background:var(--header-bg);backdrop-filter:blur(10px);position:sticky;top:0;z-index:20}
.logo{margin-right:auto;text-decoration:none;color:var(--text);display:inline-flex;align-items:baseline;gap:10px}
.tabs{display:flex;gap:6px;flex-wrap:wrap;padding:10px 4vw;background:var(--surface);border-bottom:1px solid var(--line)}
.tab{background:var(--surface-2);color:var(--text-muted);border:1px solid var(--line);padding:7px 14px;border-radius:8px;font-weight:600;cursor:pointer;font-size:13px;min-height:40px}
.tab:hover{color:var(--text);border-color:var(--gold)}
.tab[aria-selected="true"]{background:var(--accent);border-color:var(--gold);color:var(--text)}
.wrap{padding:18px 4vw;max-width:1280px;margin:0 auto}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px}
.kpi{background:var(--surface);padding:14px 16px;border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:var(--rad)}
.kpi.live{border-left-color:var(--accent-hover);background:var(--split-backdrop)}
.kpi b{display:block;font-size:24px;line-height:1.15;color:var(--text);font-variant-numeric:tabular-nums}.kpi small{color:var(--text-muted);font-size:11px;text-transform:uppercase;letter-spacing:.04em}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-bottom:16px}
.box{background:var(--surface);padding:16px;border-radius:var(--rad);border:1px solid var(--line);margin-bottom:16px;box-shadow:var(--shadow)}
.card-panel{background:var(--surface);border:1px solid var(--line);padding:16px;border-radius:var(--rad)}
h2{margin:0 0 12px;font-family:var(--font-heading);font-weight:400;font-size:22px;letter-spacing:.02em;color:var(--text)}
h3{margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--gold)}
input,select,textarea,button{font:inherit;padding:7px 10px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface-2);color:var(--text)}
select option{background:var(--surface);color:var(--text)}
button{cursor:pointer}
button:hover:not(:disabled){border-color:var(--gold)}
.btn{background:var(--accent);border-color:var(--accent-line);color:var(--text);font-weight:600}
.btn:hover:not(:disabled){background:var(--accent-hover);border-color:var(--gold)}
.btn.red{background:var(--error);border-color:var(--gold)}
.btn.sm{padding:4px 9px;font-size:12px}
.muted{color:var(--text-muted);font-size:12px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.field{margin-bottom:8px}
.field label{display:block;font-size:11px;font-weight:700;margin-bottom:3px;text-transform:uppercase;color:var(--text-muted)}
.field input,.field select,.field textarea{width:100%}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.table-wrap{overflow-x:auto;border:1px solid var(--line);background:var(--surface);border-radius:var(--rad);margin-bottom:10px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top;color:var(--text)}
th{background:var(--surface-2);font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--gold)}
.thumb{width:40px;height:50px;object-fit:cover;background:var(--surface-2);border:1px solid var(--line);border-radius:4px}
.badge{display:inline-block;padding:2px 8px;font-size:11px;border-radius:999px;font-weight:700;text-transform:uppercase;background:var(--surface-2);color:var(--text);border:1px solid var(--line)}
.badge.live{background:var(--success);color:var(--text);border-color:var(--gold)}.badge.demo{background:var(--accent);color:var(--text);border-color:var(--gold)}.badge.low{background:var(--error);color:var(--text);border-color:var(--gold)}
.dropzone{border:2px dashed var(--line-strong);background:var(--surface-2);padding:14px;text-align:center;border-radius:var(--rad);cursor:pointer;margin-bottom:10px;color:var(--text-muted)}
.photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}
.ph-item{background:var(--surface-2);border:1px solid var(--line);padding:5px;border-radius:6px;text-align:center}
.ph-item img{width:100%;aspect-ratio:4/5;object-fit:cover;background:var(--bg);display:block;margin-bottom:4px;border-radius:4px}
.ph-acts{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}
.size-row{display:grid;grid-template-columns:1fr 80px 34px;gap:6px;margin-bottom:6px;align-items:center}
.chart-wrap{position:relative;height:250px}
.funnel-row{display:grid;grid-template-columns:130px 1fr 56px;gap:10px;align-items:center;margin-bottom:8px;font-size:13px}
.funnel-bar{height:12px;background:var(--surface-2);border:1px solid var(--line);border-radius:99px;overflow:hidden}
.funnel-fill{height:100%;background:var(--accent-hover)}
.pill-live{display:inline-flex;align-items:center;gap:6px;background:var(--success);color:var(--text);border:1px solid var(--gold);padding:3px 10px;border-radius:99px;font-weight:700;font-size:12px}
.dot-live{width:8px;height:8px;border-radius:50%;background:var(--text);animation:pulse 1.5s infinite}
.adm-warn{border-left:4px solid var(--accent-hover);background:var(--oxblood-surface);margin-bottom:14px}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
</style>
</head>
<body>
<header>
  <a class="logo" href="/admin/analytics"><span class="zn-split-mark" style="font-size:26px"><span class="zn-left">Zin</span><span class="zn-right">abar</span></span><span class="zn-substore"><i>&#10022;</i> ADMIN <i>&#10022;</i></span></a>
  <span class="badge live">ROLE: ${identity?.role || "admin"} · ${identity?.email || "admin"}</span>
  <span class="muted">DB: <b>${storage}</b></span>
  <a href="/" target="_blank" style="text-decoration:none;border:1px solid var(--line-strong);padding:6px 10px;border-radius:8px;color:var(--text)">View Store ↗</a>
  <button type="button" id="logoutBtn">Logout</button>
</header>

<nav class="tabs" role="tablist">
  <button type="button" class="tab" data-tab="analytics" onclick="switchTab('analytics')">Analytics</button>
  <button type="button" class="tab" data-tab="products" onclick="switchTab('products')">Products</button>
  <button type="button" class="tab" data-tab="categories" onclick="switchTab('categories')">Categories</button>
  <button type="button" class="tab" data-tab="orders" onclick="switchTab('orders')">Orders</button>
  <button type="button" class="tab" data-tab="customers" onclick="switchTab('customers')">Customers</button>
  <button type="button" class="tab" data-tab="marketing" onclick="switchTab('marketing')">Coupons, Banners &amp; Reviews</button>
  <button type="button" class="tab" data-tab="inbox" onclick="switchTab('inbox')">Inbox <span id="inbBadge" class="badge"></span></button>
  <button type="button" class="tab" data-tab="settings" onclick="switchTab('settings')">Settings &amp; Audit</button>
  <button type="button" class="tab" data-tab="checklist" onclick="switchTab('checklist')">Launch Checklist <span id="chkBadge" class="badge"></span></button>
</nav>

<main class="wrap">
  <div id="admWarnBanner" class="box adm-warn" hidden></div>
  <!-- SIMPLE 6-SECTION ANALYTICS (/admin/analytics) -->
  <section id="tab-analytics">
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
        <button type="button" class="btn" onclick="exportAnalyticsCsv()">Export CSV</button>
      </div>
    </div>

    <!-- 1. Four Number Cards -->
    <section class="kpis">
      <div class="kpi live"><b id="akVisitors">0</b><small>Visitors now (5m)</small></div>
      <div class="kpi"><b id="akOrders">0</b><small>Orders today</small></div>
      <div class="kpi"><b id="akRev">₹0</b><small>Revenue today</small></div>
      <div class="kpi"><b id="akCarts">0</b><small>Items in carts now</small></div>
    </section>

    <!-- 2. Line Chart (7d / 30d toggle) -->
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

    <!-- 3. Who Logged In + Who Bought What -->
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

    <!-- 4. Live Visitors Now & Active Carts + Live Activity Feed -->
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

    <!-- 5. Top 5 Products + Conversion Funnel + State-wise Orders -->
    <div class="cards">
      <section class="card-panel">
        <h2>Top 5 Products</h2>
        <div class="table-wrap" style="margin:0">
          <table><thead><tr><th>Product</th><th>Views</th><th>Orders</th><th>Revenue</th></tr></thead><tbody id="anTopProds"></tbody></table>
        </div>
      </section>

      <section class="card-panel">
        <h2>Conversion Funnel</h2>
        <div id="anFunnel"></div>
      </section>

      <section class="card-panel">
        <h2>Orders by State</h2>
        <div class="table-wrap" style="max-height:260px;margin:0">
          <table><thead><tr><th>State</th><th>Orders</th><th>Revenue</th></tr></thead><tbody id="anStates"></tbody></table>
        </div>
      </section>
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

  <!-- CATEGORIES TAB -->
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

  <!-- SETTINGS & AUDIT TAB -->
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

  <!-- INBOX TAB -->
  <section id="tab-inbox" hidden>
    <div class="box">
      <div class="row" style="justify-content:space-between;margin-bottom:12px">
        <h2 style="margin:0">Contact Inbox (<span id="inbCount">0</span>)</h2>
        <button type="button" class="btn sm" onclick="loadInbox()">Refresh</button>
      </div>
      <div class="table-wrap">
        <table><thead><tr><th>Date</th><th>From</th><th>Message</th><th>Status</th><th>Actions</th></tr></thead><tbody id="inbBody"></tbody></table>
      </div>
    </div>
  </section>

  <!-- LAUNCH CHECKLIST TAB -->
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

<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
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
let analyticsData = null, lineDays = 7, trendChart = null, pollTimer = null, sbClient = null;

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
  clearInterval(pollTimer);
  if (name === "analytics") {
    loadAnalytics();
    pollTimer = setInterval(loadAnalytics, 8000);
  } else if (name === "categories") {
    renderCatManager();
  } else if (name === "customers") {
    loadCustomers();
  } else if (name === "inbox") {
    loadInbox();
  } else if (name === "settings") {
    loadSettingsAndAudit();
  } else if (name === "checklist") {
    loadChecklist();
  }
}
window.addEventListener("popstate", () => {
  const seg = location.pathname.replace(/^\\/admin\\/?/, "") || "analytics";
  switchTab(seg, false);
});

// ---- SIMPLE 6-SECTION ANALYTICS ----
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
  if (trendChart) trendChart.destroy();
  const cs = getComputedStyle(document.documentElement);
  const cAcc = cs.getPropertyValue("--accent-hover").trim() || "#A82424";
  const cGold = cs.getPropertyValue("--gold").trim() || "#B8975A";
  const cMuted = cs.getPropertyValue("--text-muted").trim() || "#B9B08A";
  const cText = cs.getPropertyValue("--text").trim() || "#F3EDC8";
  const cLine = cs.getPropertyValue("--line").trim() || "rgba(184,151,90,.25)";
  trendChart = new Chart($("chTrend"), {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Revenue (₹)", data: rev, borderColor: cAcc, backgroundColor: "rgba(168,36,36,0.18)", tension: 0.28, yAxisID: "y", pointRadius: 3 },
        { label: "Orders", data: ord, borderColor: cGold, backgroundColor: "rgba(184,151,90,0.18)", tension: 0.28, yAxisID: "y1", pointRadius: 3 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: cText } } },
      scales: {
        x: { ticks: { color: cMuted }, grid: { color: cLine } },
        y: { type: "linear", position: "left", beginAtZero: true, ticks: { color: cMuted }, grid: { color: cLine } },
        y1: { type: "linear", position: "right", beginAtZero: true, ticks: { color: cMuted }, grid: { drawOnChartArea: false } }
      }
    }
  });
}

function renderFeedRows(feed) {
  $("anFeed").innerHTML = (feed || []).slice(0, 50).map(e =>
    "<tr><td class='muted' style='white-space:nowrap'>" + new Date(e.created_at || Date.now()).toLocaleTimeString("en-IN") + "</td><td>" + esc(formatActivitySentence(e)) + "</td></tr>"
  ).join("") || "<tr><td colspan='2' class='muted'>No consented visitor events yet.</td></tr>";
}

async function loadAnalytics() {
  try {
    const r = $("anRange").value;
    const d = await api("/api/admin/analytics?range=" + encodeURIComponent(r));
    analyticsData = d;
    const k = d.kpis || {};
    // 1. 4 Number Cards
    $("akVisitors").textContent = k.visitorsNow || 0;
    $("akOrders").textContent = k.ordersToday || 0;
    $("akRev").textContent = rs(k.revenueToday || 0);
    $("akCarts").textContent = k.itemsInCartsNow || 0;

    // 2. Line Chart
    renderTrendChart();

    // 3a. Who Logged In
    const logins = d.logins || [];
    if ($("akLoginsCnt")) $("akLoginsCnt").textContent = logins.length;
    if ($("anLogins")) {
      $("anLogins").innerHTML = logins.map(l =>
        "<tr><td><b>" + esc(l.name) + "</b></td><td>" + esc(l.email || "—") + " <span class='badge'>" + esc(l.role || "customer") + "</span></td><td class='muted'>" + esc([l.device, l.location].filter(Boolean).join(" · ") || "Auth") + "</td><td class='muted'>" + (l.ts ? new Date(l.ts).toLocaleString("en-IN") : "—") + "</td></tr>"
      ).join("") || "<tr><td colspan='4' class='muted'>No logins recorded yet.</td></tr>";
    }

    // 3b. Who Bought What
    const purch = d.purchases || [];
    if ($("akPurchasesCnt")) $("akPurchasesCnt").textContent = purch.length;
    if ($("anPurchases")) {
      $("anPurchases").innerHTML = purch.map(p =>
        "<tr><td><b>#" + esc(p.no) + "</b><div class='muted'>" + (p.ts ? new Date(p.ts).toLocaleString("en-IN") : "") + "</div></td><td><b>" + esc(p.name) + "</b><div class='muted'>" + esc([p.email, p.phone, p.location].filter(Boolean).join(" · ")) + "</div></td><td>" + esc(p.itemsText || "—") + "</td><td><b>" + rs(p.total) + "</b><div class='muted'>" + esc(p.status) + " · " + esc(p.pay) + "</div></td></tr>"
      ).join("") || "<tr><td colspan='4' class='muted'>No orders placed yet.</td></tr>";
    }

    // 3c. Live Visitors & Carts Now
    const lv = d.liveVisitors || [];
    if ($("akLiveCnt")) $("akLiveCnt").textContent = lv.length;
    if ($("anLiveVisitors")) {
      $("anLiveVisitors").innerHTML = lv.map(v =>
        "<tr><td><b>" + esc(v.user) + "</b></td><td class='muted'>" + esc(v.page) + "</td><td class='muted'>" + esc([v.device, v.location].filter(Boolean).join(" · ")) + "</td><td>" + (v.cartItems > 0 ? "<b>" + v.cartItems + "</b> (" + rs(v.cartValue) + ")<div class='muted'>" + esc(v.cartSummary) + "</div>" : "<span class='muted'>Empty</span>") + "</td></tr>"
      ).join("") || "<tr><td colspan='4' class='muted'>No active visitors in the last 5 minutes.</td></tr>";
    }

    // 3d. Live Feed (latest 50)
    renderFeedRows(d.feed);

    // 4. Top 5 Products
    $("anTopProds").innerHTML = (d.topProducts || []).map(p =>
      "<tr><td><b>" + esc(p.name) + "</b></td><td>" + p.views + "</td><td>" + p.orders + "</td><td>" + rs(p.revenue) + "</td></tr>"
    ).join("") || "<tr><td colspan='4' class='muted'>No product activity in range.</td></tr>";

    // 5. Simple Funnel
    const funnel = d.funnel || [];
    const maxF = Math.max(1, ...funnel.map(f => f.count));
    $("anFunnel").innerHTML = funnel.map(f => {
      const w = Math.round((f.count / maxF) * 100);
      return "<div class='funnel-row'><b>" + esc(f.stage) + "</b><div class='funnel-bar'><div class='funnel-fill' style='width:" + w + "%'></div></div><span>" + f.count + "</span></div>";
    }).join("");

    // 6. State-wise Orders
    $("anStates").innerHTML = (d.stateOrders || []).map(s =>
      "<tr><td><b>" + esc(s.state) + "</b></td><td>" + s.orders + "</td><td>" + rs(s.revenue) + "</td></tr>"
    ).join("") || "<tr><td colspan='3' class='muted'>No orders in selected range.</td></tr>";
  } catch {}
}

async function initRealtime() {
  try {
    const cfg = await (await fetch("/api/config")).json();
    if (!cfg.supabase) return;
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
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
    "<div class='ph-item'><img src='" + esc(u.startsWith("http") || u.startsWith("data:") || u.startsWith("/") ? u : "/" + u) + "' alt=''><div class='muted' style='font-size:10px'>" + (i === 0 ? "Primary" : i === 1 ? "Hover" : "#" + (i + 1)) + "</div><div class='ph-acts'>" + (i > 0 ? "<button type='button' class='btn sm' onclick='moveImg(" + i + ",-1)'>←</button><button type='button' class='btn sm' onclick='makePrimary(" + i + ")'>1st</button>" : "") + "<button type='button' class='btn sm red' onclick='rmImg(" + i + ")'>×</button></div></div>"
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
function renderColors() { $("colorChips").innerHTML = colors.map((c, i) => "<span class='badge' style='background:var(--surface-2);border:1px solid var(--line-strong);color:var(--text);display:inline-flex;align-items:center;gap:5px'><span style='width:12px;height:12px;border-radius:50%;background:" + esc(c.hex) + "'></span>" + esc(c.name) + " <button type='button' style='border:0;padding:0 3px' onclick='colors.splice(" + i + ",1);renderColors()'>×</button></span>").join(""); }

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
    const lines = raw.split(/\\r?\\n/).filter(Boolean);
    const hdr = lines.shift().split(",").map(s => s.trim());
    products = lines.map(line => {
      const cols = line.split(","); const obj = {};
      hdr.forEach((h, i) => obj[h] = (cols[i] || "").trim());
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
    return "<tr><td>" + (src ? "<img class='thumb' src='" + esc(src) + "' alt=''>" : "<div class='thumb' style='display:grid;place-items:center;font-size:10px;color:var(--text-muted)'>No photo</div>") + "</td><td><b>" + esc(p.name) + "</b><div class='muted'>" + esc(p.cat) + (p.subcat ? " · " + esc(p.subcat) : "") + " · " + (pub ? "<span class='badge live'>Published</span>" : "<span class='badge'>Draft</span>") + "</div></td><td><b>" + rs(p.price) + "</b> <s class='muted'>" + rs(p.mrp) + "</s>" + (disc > 0 ? " <span class='muted'>(-" + disc + "%)</span>" : "") + "</td><td><span class='badge " + (t === 0 || t <= lowLim ? "low" : "") + "'>" + (t === 0 ? "Sold out" : (t <= lowLim ? "Low (" + t + ")" : t)) + "</span></td><td><div class='row'><button type='button' class='btn sm' onclick='toggleProdStatus(" + p.id + "," + (pub ? 0 : 1) + ")'>" + (pub ? "Unpublish" : "Publish") + "</button><button type='button' class='btn sm' onclick='editProd(" + p.id + ")'>Edit</button><button type='button' class='btn sm' onclick='dupProd(" + p.id + ")'>Dup</button><a class='btn sm' style='text-decoration:none' href='/product/" + p.id + "' target='_blank'>View ↗</a><button type='button' class='btn sm red' onclick='delProd(" + p.id + ")'>Del</button></div></td></tr>";
  }).join("") || "<tr><td colspan='5' class='muted'>No products yet. Add your first real product on the left.</td></tr>";
}

// ---- CATEGORIES ----
function renderCatManager() {
  $("catManagerList").innerHTML = CATS.map((c, ci) => {
    const subs = SUBCATS[c] || [], hidden = HIDDEN_CATS.includes(c);
    return "<div style='background:var(--surface-2);border:1px solid var(--line);padding:12px;margin-bottom:10px'><div class='row' style='justify-content:space-between;margin-bottom:8px'><div><b>" + esc(c) + "</b> " + (hidden ? "<span class='badge low'>Hidden</span>" : "<span class='badge live'>Visible</span>") + "</div><div class='row'><button type='button' class='btn sm' onclick='toggleCatHidden(\\"" + esc(c) + "\\")'>" + (hidden ? "Show" : "Hide") + "</button><input id='addSub-" + ci + "' placeholder='New sub-category' style='padding:4px 8px'><button type='button' class='btn sm' onclick='addSubcat(" + ci + ",\\"" + esc(c) + "\\")'>+ Sub</button></div></div><div class='row'>" + (subs.map((sc, si) => "<span class='badge'>" + esc(sc) + " <button type='button' style='border:0;background:none;padding:0 3px' onclick='SUBCATS[\\"" + esc(c) + "\\"].splice(" + si + ",1);renderCatManager()'>×</button></span>").join("") || "<span class='muted'>None</span>") + "</div></div>";
  }).join("");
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
  $("subBody").innerHTML = subscribers.map(e => "<tr><td>" + esc(e) + "</td><td><button type='button' class='btn sm red' onclick='delSub(\\"" + esc(e) + "\\")'>×</button></td></tr>").join("") || "<tr><td colspan='2' class='muted'>No subscribers yet.</td></tr>";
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
  $("stIg").value = settings.instagramUrl || "";
  $("stX").value = settings.xUrl || "";
  $("stYt").value = settings.youtubeUrl || "";
  $("stAnn").value = (settings.announcements || []).join("\\n");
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
        instagramUrl: $("stIg").value,
        xUrl: $("stX").value,
        youtubeUrl: $("stYt").value,
        codEnabled: $("stCod").checked,
        announcements: $("stAnn").value.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean)
      })
    });
    settings = d.settings; $("stMsg").textContent = "Saved!";
    await Promise.all([loadSettingsAndAudit(), loadChecklist()]);
  } catch (err) { $("stMsg").textContent = err.message; }
}
async function loadInbox() {
  try {
    const d = await api("/api/admin/inbox");
    const list = d.messages || [];
    const openCnt = list.filter(m => m.status !== "resolved").length;
    if ($("inbBadge")) $("inbBadge").textContent = openCnt > 0 ? openCnt : "";
    if ($("inbCount")) $("inbCount").textContent = list.length;
    if ($("inbBody")) {
      $("inbBody").innerHTML = list.map(m => {
        const res = m.status === "resolved";
        return "<tr><td class='muted'>" + new Date(m.created_at).toLocaleString("en-IN") + "</td><td><b>" + esc(m.name) + "</b><div class='muted'>" + esc(m.email) + (m.phone ? " · " + esc(m.phone) : "") + "</div></td><td style='max-width:420px;white-space:pre-wrap'>" + esc(m.message) + "</td><td><span class='badge " + (res ? "live" : "low") + "'>" + (res ? "Resolved" : "Open") + "</span></td><td><div class='row'><button type='button' class='btn sm' onclick='toggleInboxStatus(" + m.id + "," + (res ? 0 : 1) + ")'>" + (res ? "Reopen" : "Mark Resolved") + "</button><button type='button' class='btn sm red' onclick='delInbox(" + m.id + ")'>Del</button></div></td></tr>";
      }).join("") || "<tr><td colspan='5' class='muted'>No contact messages yet.</td></tr>";
    }
  } catch {}
}
async function toggleInboxStatus(id, resolveFlag) {
  await api("/api/admin/inbox", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: resolveFlag ? "resolved" : "open" }) });
  loadInbox();
}
async function delInbox(id) {
  if (!confirm("Delete message #" + id + "?")) return;
  await api("/api/admin/inbox?id=" + id, { method: "DELETE" });
  loadInbox();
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
    if ($("chkBadge")) $("chkBadge").textContent = doneCnt + "/" + totCnt;
    const warns = [];
    if (c.serviceRoleReady === false) warns.push("<b>Supabase write key missing:</b> Add <code>SUPABASE_SERVICE_ROLE_KEY</code> in Vercel Environment Variables and redeploy so products, images &amp; settings save to Supabase.");
    if ((c.missingSettings || []).length) warns.push("<b>Business details incomplete:</b> Fill in " + esc(c.missingSettings.join(", ")) + " under <a href='#settings' data-t='settings' onclick='switchTab(this.dataset.t);return false'>Settings</a> before launching.");
    if ($("admWarnBanner")) {
      $("admWarnBanner").hidden = warns.length === 0;
      $("admWarnBanner").innerHTML = warns.join("<br>");
    }
    if ($("chkList")) {
      $("chkList").innerHTML = (c.items || []).map(it =>
        "<div class='row' style='justify-content:space-between;padding:12px;background:var(--surface-2);border:1px solid var(--line);margin-bottom:8px'><div><b>" + (it.done ? "✅" : "⬜") + " " + esc(it.label) + "</b><div class='muted' style='margin-left:24px'>" + esc(it.detail) + "</div></div><span class='badge " + (it.done ? "live" : "low") + "'>" + (it.done ? "Ready" : "Pending") + "</span></div>"
      ).join("") + "<p class='muted' style='margin-top:10px'>Confirmation/Shipping emails: " + (c.emailReady ? "<b>Active (Resend API)</b>" : "Optional — add <code>RESEND_API_KEY</code> in Vercel to enable automated emails") + ".</p>";
    }
  } catch {}
}

$("logoutBtn").onclick = async () => {
  if (sbClient) await sbClient.auth.signOut().catch(() => {});
  await fetch("/api/admin/logout", { method: "POST" });
  location.href = "/admin";
};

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
      $("pCat").innerHTML = CATS.map(c => "<option>" + esc(c) + "</option>").join(""); syncProdSubcat();
    }
    renderCatalog(); renderOrders(); renderMarketing(); loadInbox(); loadChecklist(); switchTab(currentTab, false);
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
        googleEnabled: (isSupabaseAuthConfigured() || isFirebaseConfigured()) && isAdminEmailConfigured(),
        passwordEnabled: isPasswordConfigured()
      }),
      { status: 401, headers: SEC_HEADERS }
    );
  }
  return new Response(adminHtml(identity, tab), { status: 200, headers: SEC_HEADERS });
}
