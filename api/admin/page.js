import {
  isAuthConfigured,
  isAdminAuthenticated,
  isFirebaseConfigured,
  isAdminEmailConfigured,
  isPasswordConfigured
} from "../../lib/auth.js";
import { CATS, storageKind } from "../../lib/store.js";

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
  <p style="margin:0 0 12px;color:#595959">Sign in to manage products, photos, pricing, stock, orders, and reviews.</p>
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
    location.reload();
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
      location.reload();
    }catch(err){msg.textContent=err?.message||"Google sign-in failed."}
  };
}
</script>` : ""}
</body>
</html>`;
}

function adminHtml() {
  const catsJson = JSON.stringify(CATS);
  const storage = storageKind();
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>ZINABAR | Admin Studio</title>
<style>
:root{--ink:#141414;--soft:#F6F5F3;--red:#C41C26;--muted:#595959;--line:#e5e5e5}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:#fff;color:var(--ink);font:15px/1.5 system-ui,sans-serif}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 4vw;border-bottom:1px solid var(--line);background:#fff;position:sticky;top:0;z-index:10}
.logo{font-weight:900;font-size:20px;margin-right:auto;text-decoration:none;color:var(--ink);letter-spacing:.03em}
.tabs{display:flex;gap:6px;flex-wrap:wrap;padding:12px 4vw;background:var(--soft);border-bottom:1px solid var(--line)}
.tab{background:#fff;border:1px solid #ccc;padding:8px 14px;border-radius:2px;font-weight:700;cursor:pointer}
.tab[aria-selected="true"]{background:var(--ink);border-color:var(--ink);color:#fff}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;padding:16px 4vw 0}
.kpi{background:var(--soft);padding:12px 14px;border-left:4px solid var(--ink)}
.kpi b{display:block;font-size:21px}.kpi small{color:var(--muted);font-size:11px;text-transform:uppercase}
.wrap{padding:20px 4vw;max-width:1280px;margin:0 auto}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:18px}
.box{background:var(--soft);padding:18px;border-radius:2px;border:1px solid var(--line)}
h2{margin:0 0 12px;text-transform:uppercase;font-size:17px;letter-spacing:.02em}
h3{margin:0 0 10px;font-size:14px;text-transform:uppercase;color:var(--muted)}
input,select,textarea,button{font:inherit;padding:8px 10px;border:1px solid #c6c6c6;border-radius:2px;background:#fff}
button{cursor:pointer}.cta{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700}
.danger{background:#fff;border-color:var(--red);color:var(--red);font-weight:700}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.col{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.col label{font-size:12px;font-weight:700;text-transform:uppercase;color:#333}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}
.calc{background:#fff;border:1px solid var(--line);padding:10px 12px;border-radius:2px;font-size:13px;display:flex;flex-wrap:wrap;gap:14px}
.dropzone{border:2px dashed #999;background:#fff;padding:14px;text-align:center;border-radius:2px;margin-bottom:10px}
.dropzone.over{border-color:var(--red);background:#fff5f5}
.photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(115px,1fr));gap:10px;margin-top:10px}
.ph-card{background:#fff;border:1px solid #ddd;border-radius:2px;padding:6px;display:flex;flex-direction:column;gap:6px}
.ph-card img{width:100%;aspect-ratio:4/5;object-fit:cover;background:var(--soft)}
.ph-card small{font-size:11px;font-weight:700;color:var(--muted)}
.ph-acts{display:flex;gap:4px;justify-content:space-between}
.ph-acts button{padding:3px 6px;font-size:11px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.chip{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #ccc;padding:4px 8px;border-radius:99px;font-size:12px}
.sw{width:14px;height:14px;border-radius:50%;border:1px solid #999;display:inline-block}
.sz-row{display:flex;gap:6px;align-items:center;margin-bottom:6px}
.sz-row input[name="szk"]{width:90px}.sz-row input[name="szv"]{width:90px}
.line{display:flex;justify-content:space-between;gap:12px;border:1px solid #e5e5e5;padding:10px 12px;align-items:center;background:#fff;margin-bottom:8px;border-radius:2px}
.thumb-sm{width:50px;height:62px;object-fit:cover;background:var(--soft);flex:none;border-radius:2px}
.red{color:var(--red);font-weight:700}
.note{background:#fff;border-left:4px solid var(--red);padding:10px 12px;margin:14px 4vw 0;font-size:13px}
.scroll{max-height:70vh;overflow-y:auto}
.pill-btn{font-size:12px;padding:4px 8px;background:#fff}
</style>
</head>
<body>
<header>
  <a class="logo" href="/">ZINABAR ADMIN STUDIO</a>
  <a href="/">Storefront &nearr;</a>
  <button type="button" onclick="logout()">Sign out</button>
</header>
${storage === "memory" ? `<div class="note"><strong>Storage notice:</strong> Running with ephemeral instance memory. Connect Upstash Redis (<code>UPSTASH_REDIS_REST_URL</code> &amp; <code>UPSTASH_REDIS_REST_TOKEN</code>) in Vercel for persistent storage across restarts.</div>` : ""}

<section class="kpis" id="kpis"></section>

<nav class="tabs" role="tablist" aria-label="Admin sections">
  <button type="button" class="tab" role="tab" aria-selected="true" onclick="showTab('editor',this)">Add / Edit Product</button>
  <button type="button" class="tab" role="tab" aria-selected="false" onclick="showTab('stock',this)">Stock Catalog</button>
  <button type="button" class="tab" role="tab" aria-selected="false" onclick="showTab('orders',this)">Orders</button>
  <button type="button" class="tab" role="tab" aria-selected="false" onclick="showTab('reviews',this)">Reviews</button>
  <button type="button" class="tab" role="tab" aria-selected="false" onclick="showTab('subs',this)">Drop Alerts</button>
</nav>

<div class="wrap">
  <!-- TAB 1: STRUCTURED PRODUCT EDITOR -->
  <section id="tab-editor">
    <div class="row" style="justify-content:space-between;margin-bottom:12px">
      <h2 id="formTitle" style="margin:0">Add New Product</h2>
      <div class="row">
        <a id="previewLink" href="#" target="_blank" hidden>Open customer page &nearr;</a>
        <button type="button" id="cancelBtn" hidden onclick="resetForm()">Cancel edit</button>
      </div>
    </div>
    <form id="pf">
      <div class="cards">
        <!-- Card A: Basic Info -->
        <div class="box">
          <h3>1. Product Identity</h3>
          <div class="col"><label for="f-nm">Product name *</label><input id="f-nm" name="nm" required placeholder="e.g. Heavyweight Boxy Acid-Wash Tee"></div>
          <div class="grid2">
            <div class="col"><label for="f-cat">Category *</label><select id="f-cat" name="cat">${CATS.map(c => `<option>${c}</option>`).join("")}</select></div>
            <div class="col"><label for="f-aud">Audience</label><select id="f-aud" name="aud"><option>Men</option><option>Women</option><option>Unisex</option><option>Kids</option></select></div>
          </div>
          <div class="grid2">
            <div class="col"><label for="f-sku">SKU (optional)</label><div class="row"><input id="f-sku" name="sku" style="flex:1" placeholder="ZNB-TEE-001"><button type="button" class="pill-btn" onclick="genSku()">Auto</button></div></div>
            <div class="col"><label for="f-brand">Brand / Line</label><input id="f-brand" name="brand" value="ZINABAR Surplus" placeholder="ZINABAR Surplus"></div>
          </div>
          <div class="col"><label for="f-badge">Custom badge (optional)</label><input id="f-badge" name="badge" placeholder="e.g. Export Surplus, Limited"></div>
          <div class="row" style="margin-top:6px">
            <label><input type="checkbox" name="dr"> New / Surplus drop</label>
            <label><input type="checkbox" name="tr"> Trending</label>
            <label><input type="checkbox" name="dm"> Demo item</label>
          </div>
        </div>

        <!-- Card B: Pictures Manager -->
        <div class="box">
          <h3>2. Pictures (Primary + Hover + Gallery)</h3>
          <div class="dropzone" id="dropzone">
            <div><b>Drag &amp; drop photos here</b> or upload from device (up to 6)</div>
            <input id="phInput" name="ph" type="file" accept="image/*" multiple style="margin-top:8px">
          </div>
          <div class="row">
            <input id="imgUrlIn" type="url" placeholder="Or paste image URL (https://... or /collections/...)" style="flex:1">
            <button type="button" onclick="addImgUrl()">Add URL</button>
          </div>
          <div class="photo-grid" id="photoGrid"></div>
          <small style="color:var(--muted)">Photo 1 shows on cards; Photo 2 shows on hover. Use ★ to make primary.</small>
        </div>

        <!-- Card C: Pricing & Margin Details -->
        <div class="box">
          <h3>3. Price Details (₹)</h3>
          <div class="grid3">
            <div class="col"><label for="f-mrp">Original MRP (₹) *</label><input id="f-mrp" name="mrp" type="number" min="1" required placeholder="1499" oninput="updatePriceCalc()"></div>
            <div class="col"><label for="f-pr">Sale price (₹) *</label><input id="f-pr" name="pr" type="number" min="1" required placeholder="599" oninput="updatePriceCalc()"></div>
            <div class="col"><label for="f-cost">Cost price (₹)</label><input id="f-cost" name="costPrice" type="number" min="0" placeholder="Optional" oninput="updatePriceCalc()"></div>
          </div>
          <div class="col"><label for="f-tax">Tax / Pricing note</label><input id="f-tax" name="taxNote" value="Inclusive of all taxes" placeholder="Inclusive of all taxes"></div>
          <div class="calc" id="priceCalc">Enter MRP &amp; Sale price to preview discount and margin.</div>
        </div>

        <!-- Card D: Colours & Size Stock Matrix -->
        <div class="box">
          <h3>4. Colours &amp; Size Stock</h3>
          <div class="col">
            <label>Colours</label>
            <div class="row">
              <input id="colNameIn" placeholder="Colour name (e.g. Black)" style="flex:1">
              <input id="colHexIn" type="color" value="#141414" style="width:48px;padding:2px">
              <button type="button" onclick="addColor()">Add</button>
            </div>
            <div class="row" style="margin-top:6px">
              <button type="button" class="pill-btn" onclick="quickColor('Black','#141414')">+ Black</button>
              <button type="button" class="pill-btn" onclick="quickColor('Off-White','#F2EFE9')">+ Off-White</button>
              <button type="button" class="pill-btn" onclick="quickColor('Crimson','#C41C26')">+ Crimson</button>
              <button type="button" class="pill-btn" onclick="quickColor('Olive','#556347')">+ Olive</button>
              <button type="button" class="pill-btn" onclick="quickColor('Navy','#1D2B44')">+ Navy</button>
            </div>
            <div class="chips" id="colorChips"></div>
          </div>
          <div class="col" style="margin-top:12px">
            <label>Sizes &amp; Quantities</label>
            <div class="row" style="margin-bottom:8px">
              <button type="button" class="pill-btn" onclick="presetSizes('apparel')">S–XL</button>
              <button type="button" class="pill-btn" onclick="presetSizes('bottoms')">28–34</button>
              <button type="button" class="pill-btn" onclick="presetSizes('footwear')">UK 7–10</button>
              <button type="button" class="pill-btn" onclick="presetSizes('free')">Free</button>
              <button type="button" class="pill-btn" onclick="presetSizes('kids')">4Y–10Y</button>
            </div>
            <div id="sizeRows"></div>
            <button type="button" class="pill-btn" onclick="addSizeRow('',2)">+ Add size</button>
          </div>
        </div>

        <!-- Card E: Fabric, Fit, Care & Description -->
        <div class="box" style="grid-column:1/-1">
          <h3>5. Product Details, Fabric &amp; Care</h3>
          <div class="grid3">
            <div class="col"><label for="f-fit">Fit / Silhouette</label><input id="f-fit" name="fit" placeholder="e.g. Boxy Oversized / Relaxed"></div>
            <div class="col"><label for="f-fa">Fabric</label><input id="f-fa" name="fa" placeholder="e.g. 100% combed cotton, 240 GSM"></div>
            <div class="col"><label for="f-care">Care instructions</label><input id="f-care" name="care" placeholder="e.g. Cold gentle wash, dry in shade"></div>
          </div>
          <div class="col"><label for="f-de">Full Description</label><textarea id="f-de" name="de" rows="3" placeholder="Tell customers about the cut, surplus batch, stitching, or styling..."></textarea></div>
          <div class="row" style="margin-top:10px">
            <button class="cta" id="saveBtn" type="submit">Save &amp; Publish Product</button>
            <span id="am" class="red" role="status"></span>
          </div>
        </div>
      </div>
    </form>
  </section>

  <!-- TAB 2: STOCK CATALOG -->
  <section id="tab-stock" hidden>
    <div class="row" style="justify-content:space-between;margin-bottom:10px">
      <div class="row" style="flex:1">
        <input id="admQ" type="search" placeholder="Search name, SKU, category..." style="flex:1;min-width:180px" oninput="renderLists()">
        <select id="admCat" onchange="renderLists()"><option value="">All categories</option>${CATS.map(c => `<option>${c}</option>`).join("")}</select>
        <select id="admType" onchange="renderLists()"><option value="">All types</option><option value="live">Live only</option><option value="demo">Demo only</option><option value="sold">Sold out</option></select>
      </div>
      <div class="row">
        <button type="button" class="danger" onclick="clearDemo(this)">Clear demo items</button>
        <button type="button" onclick="resetDemo()">Restore demo catalog</button>
      </div>
    </div>
    <p id="ic" style="font-size:13px;color:var(--muted)"></p>
    <div id="itemList" class="scroll">Loading...</div>
  </section>

  <!-- TAB 3: ORDERS -->
  <section id="tab-orders" hidden>
    <div class="row" style="margin-bottom:10px">
      <input id="ordQ" type="search" placeholder="Search order #, customer, phone..." style="flex:1" oninput="renderLists()">
      <select id="ordSt" onchange="renderLists()"><option value="">All statuses</option><option>New</option><option>Packed</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select>
    </div>
    <p id="oc" style="font-size:13px;color:var(--muted)"></p>
    <div id="orderList" class="scroll">Loading...</div>
  </section>

  <!-- TAB 4: REVIEWS -->
  <section id="tab-reviews" hidden>
    <div class="row" style="margin-bottom:10px;justify-content:space-between">
      <input id="revQ" type="search" placeholder="Search reviews by product, author, comment..." style="flex:1;max-width:420px" oninput="renderLists()">
      <span id="rc" style="font-size:13px;color:var(--muted)"></span>
    </div>
    <div id="revList" class="scroll">Loading...</div>
  </section>

  <!-- TAB 5: DROP ALERTS -->
  <section id="tab-subs" hidden>
    <div class="row" style="margin-bottom:10px">
      <button type="button" onclick="exportSubs()">Copy all emails</button>
      <span id="subMsg" class="red"></span>
    </div>
    <p id="sc" style="font-size:13px;color:var(--muted)"></p>
    <div id="subList" class="scroll">Loading...</div>
  </section>
</div>

<script>
const CATS=${catsJson};
let items=[],orders=[],reviews=[],subs=[],editing=null;
let formImgs=[],formColors=[{name:"Black",hex:"#141414"},{name:"Off-White",hex:"#F2EFE9"}];
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const total=p=>Object.values(p.sizes||{}).reduce((a,b)=>a+b,0);
const rs=n=>"₹"+Number(n||0).toLocaleString("en-IN");

function showTab(name,btn){
  ["editor","stock","orders","reviews","subs"].forEach(t=>$("tab-"+t).hidden=(t!==name));
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b===btn)));
}

async function api(url,opts){
  const res=await fetch(url,opts);
  if(res.status===401){location.reload();throw new Error("Unauthorized")}
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||"Request failed");
  return data;
}
async function logout(){await fetch("/api/admin/logout",{method:"POST"});location.reload()}

async function shrink(file){
  const b=await createImageBitmap(file),c=document.createElement("canvas");
  c.width=Math.min(800,b.width);c.height=Math.round(c.width*b.height/b.width);
  c.getContext("2d").drawImage(b,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg",.78);
}

// Pictures Manager
function renderPhotos(){
  $("photoGrid").innerHTML=formImgs.map((u,i)=>\`<div class="ph-card"><img src="\${esc(u)}" alt=""><small>\${i===0?"1 · Primary":i===1?"2 · Hover":(i+1)+" · Gallery"}</small><div class="ph-acts"><button type="button" title="Make primary" onclick="makePrimary(\${i})" \${i===0?"disabled":""}>★</button><button type="button" title="Move left" onclick="movePhoto(\${i},-1)" \${i===0?"disabled":""}>&larr;</button><button type="button" title="Remove" onclick="rmPhoto(\${i})">&times;</button></div></div>\`).join("")||"<small style='color:#595959'>No photos added yet.</small>";
}
function makePrimary(i){const [x]=formImgs.splice(i,1);formImgs.unshift(x);renderPhotos()}
function movePhoto(i,d){const j=i+d;if(j<0||j>=formImgs.length)return;[formImgs[i],formImgs[j]]=[formImgs[j],formImgs[i]];renderPhotos()}
function rmPhoto(i){formImgs.splice(i,1);renderPhotos()}
function addImgUrl(){
  const u=$("imgUrlIn").value.trim();
  if(!u)return;
  if(!(u.startsWith("https://")||u.startsWith("/collections/")||u.startsWith("/products/")||u.startsWith("collections/")||u.startsWith("products/"))){
    $("am").textContent="Use https://, /collections/..., or /products/... URLs.";return;
  }
  if(formImgs.length>=6){$("am").textContent="Max 6 photos per product.";return}
  formImgs.push(u);$("imgUrlIn").value="";renderPhotos();
}
async function handleFiles(fileList){
  try{
    const slots=Math.max(0,6-formImgs.length);
    const added=await Promise.all([...fileList].slice(0,slots).map(shrink));
    formImgs.push(...added);renderPhotos();
  }catch{$("am").textContent="Could not read one of the image files."}
}
$("phInput").onchange=e=>{if(e.target.files?.length)handleFiles(e.target.files);e.target.value=""};
const dz=$("dropzone");
dz.ondragover=e=>{e.preventDefault();dz.classList.add("over")};
dz.ondragleave=()=>dz.classList.remove("over");
dz.ondrop=e=>{e.preventDefault();dz.classList.remove("over");if(e.dataTransfer?.files?.length)handleFiles(e.dataTransfer.files)};

// Pricing Calculator
function updatePriceCalc(){
  const mrp=+$("f-mrp").value,pr=+$("f-pr").value,cost=+$("f-cost").value;
  if(!mrp||!pr){$("priceCalc").textContent="Enter MRP & Sale price to preview discount and margin.";return}
  const disc=Math.round((1-pr/mrp)*100),save=mrp-pr;
  const tier=pr<499?"Under ₹499":pr<999?"Under ₹999":pr<1999?"Under ₹1,999":"₹1,999+";
  const margin=cost>0?\` · Margin: <b>\${rs(pr-cost)}</b> (\${Math.round(((pr-cost)/pr)*100)}%)\`:"";
  $("priceCalc").innerHTML=\`<span>Discount: <b class="red">\${disc}% off</b> (Save \${rs(save)})</span><span>Tier: <b>\${tier}</b></span><span>\${margin}</span>\`;
}
function genSku(){
  const c=($("f-cat").value||"ZNB").replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase();
  $("f-sku").value=\`ZNB-\${c}-\${String(Date.now()).slice(-4)}\`;
}

// Colours & Size Matrix
function renderColors(){
  $("colorChips").innerHTML=formColors.map((c,i)=>\`<span class="chip"><span class="sw" style="background:\${esc(c.hex)}"></span>\${esc(c.name)} <button type="button" style="border:0;padding:0 2px" onclick="rmColor(\${i})">&times;</button></span>\`).join("");
}
function addColor(){
  const n=$("colNameIn").value.trim(),h=$("colHexIn").value;
  if(!n)return;
  if(!formColors.some(c=>c.name.toLowerCase()===n.toLowerCase()))formColors.push({name:n,hex:h});
  $("colNameIn").value="";renderColors();
}
function quickColor(n,h){
  if(!formColors.some(c=>c.name.toLowerCase()===n.toLowerCase()))formColors.push({name:n,hex:h});
  renderColors();
}
function rmColor(i){formColors.splice(i,1);renderColors()}

function addSizeRow(k="",v=2){
  const div=document.createElement("div");div.className="sz-row";
  div.innerHTML=\`<input name="szk" placeholder="Size (M)" value="\${esc(k)}"><input name="szv" type="number" min="0" placeholder="Qty" value="\${v}"><button type="button" onclick="this.parentElement.remove()">&times;</button>\`;
  $("sizeRows").appendChild(div);
}
function presetSizes(kind){
  $("sizeRows").innerHTML="";
  const map={apparel:[["S",3],["M",5],["L",5],["XL",3]],bottoms:[["28",3],["30",5],["32",4],["34",3]],footwear:[["7",3],["8",4],["9",4],["10",2]],free:[["Free",8]],kids:[["4Y",3],["6Y",4],["8Y",4],["10Y",3]]}[kind]||[["M",4]];
  map.forEach(([k,v])=>addSizeRow(k,v));
}

function renderKpis(){
  const live=items.filter(p=>!p.demo).length,demo=items.filter(p=>p.demo).length;
  const units=items.reduce((a,p)=>a+total(p),0),soldOut=items.filter(p=>total(p)===0).length;
  const rev=orders.filter(o=>o.status!=="Cancelled").reduce((a,o)=>a+Number(o.total||0),0);
  $("kpis").innerHTML=\`
    <div class="kpi"><small>Products</small><b>\${items.length}</b><small>\${live} live · \${demo} demo</small></div>
    <div class="kpi"><small>Inventory</small><b>\${units} units</b><small>\${soldOut} sold out</small></div>
    <div class="kpi"><small>Orders</small><b>\${orders.length}</b><small>\${rs(rev)} gross</small></div>
    <div class="kpi"><small>Reviews</small><b>\${reviews.length}</b><small>Customer feedback</small></div>
    <div class="kpi"><small>Drop alerts</small><b>\${subs.length}</b><small>Subscribers</small></div>\`;
}

function renderLists(){
  renderKpis();
  const q=($("admQ")?.value||"").toLowerCase(),cat=$("admCat")?.value||"",tp=$("admType")?.value||"";
  const filtered=items.filter(x=>(!cat||x.cat===cat)&&(!tp||(tp==="live"?!x.demo:tp==="demo"?x.demo:total(x)===0))&&(!q||(x.name+" "+x.cat+" "+(x.sku||"")).toLowerCase().includes(q)));
  $("ic").textContent=\`Showing \${filtered.length} of \${items.length} products\`;
  $("itemList").innerHTML=filtered.map(x=>{
    const im=x.imgs?.[0]||x.fallback||"";
    const imgUrl=im.startsWith("collections/")||im.startsWith("products/")?"/"+im:im;
    return \`<div class="line"><div class="row" style="flex:1">\${imgUrl?\`<img class="thumb-sm" src="\${esc(imgUrl)}" alt="">\`:""}<span><b>\${esc(x.name)}</b> (\${total(x)} pcs)\${x.demo?" [Demo]":""}<br><small>\${x.sku?esc(x.sku)+" · ":""}\${esc(x.cat)} · \${esc(x.audience||"Unisex")} · <b>\${rs(x.price)}</b> / <s>\${rs(x.mrp)}</s></small></span></div><div class="row"><a href="/product/\${x.id}" target="_blank">View &nearr;</a><button type="button" onclick="editItem(\${x.id})">Edit</button><button type="button" onclick="delItem(this,\${x.id})">Delete</button></div></div>\`;
  }).join("")||"<p>No matching products.</p>";

  const oq=($("ordQ")?.value||"").toLowerCase(),ost=$("ordSt")?.value||"";
  const fOrders=orders.filter(o=>(!ost||o.status===ost)&&(!oq||(o.no+" "+o.name+" "+o.phone+" "+(o.userEmail||"")).toLowerCase().includes(oq)));
  $("oc").textContent=\`Showing \${fOrders.length} of \${orders.length} orders\`;
  $("orderList").innerHTML=fOrders.map(o=>\`<div class="line"><span><b>#\${o.no}</b> · \${rs(o.total)}<br><small>\${(o.lines||[]).map(l=>\`\${esc(l.name)} \${l.c?esc(l.c)+", ":""}\${esc(l.s)} × \${l.n}\`).join(", ")}</small><br><small>\${esc(o.pay)} · \${esc(o.name)}, \${esc(o.phone)}, \${esc(o.address)}</small></span><select aria-label="Status" onchange="setStatus(\${o.no},this.value)">\${["New","Packed","Shipped","Delivered","Cancelled"].map(s=>\`<option \${s===o.status?"selected":""}>\${s}</option>\`).join("")}</select></div>\`).join("")||"<p>No orders yet.</p>";

  const rq=($("revQ")?.value||"").toLowerCase();
  const fRevs=reviews.filter(r=>{
    const pn=items.find(x=>x.id==r.productId)?.name||"";
    return !rq||(pn+" "+r.authorName+" "+r.title+" "+r.comment).toLowerCase().includes(rq);
  });
  $("rc").textContent=\`\${fRevs.length} review(s)\`;
  $("revList").innerHTML=fRevs.map(r=>{
    const pn=items.find(x=>x.id==r.productId)?.name||("Product #"+r.productId);
    return \`<div class="line"><span><b>\${"★".repeat(r.rating)}\${"☆".repeat(5-r.rating)}</b> · <b>\${esc(r.title)}</b> (\${esc(pn)})<br><small>\${esc(r.authorName)}\${r.verifiedBuyer?" · Verified Buyer":""}\${r.fit?" · "+esc(r.fit):""}</small><br>\${esc(r.comment)}</span><button type="button" class="danger" onclick="delRev(\${r.id})">Delete</button></div>\`;
  }).join("")||"<p>No customer reviews yet.</p>";

  $("sc").textContent=\`\${subs.length} subscriber(s)\`;
  $("subList").innerHTML=subs.map(e=>\`<div class="line"><span>\${esc(e)}</span><button type="button" onclick="delSub('\${esc(e)}')">Remove</button></div>\`).join("")||"<p>No subscribers yet.</p>";
}

function editItem(id){
  editing=items.find(p=>p.id==id)||null;if(!editing)return;
  const f=$("pf").elements;
  f.nm.value=editing.name;f.cat.value=editing.cat;f.aud.value=editing.audience||"Unisex";
  f.sku.value=editing.sku||"";f.brand.value=editing.brand||"ZINABAR Surplus";f.badge.value=editing.badge||"";
  f.mrp.value=editing.mrp;f.pr.value=editing.price;f.costPrice.value=editing.costPrice||"";f.taxNote.value=editing.taxNote||"Inclusive of all taxes";
  f.fit.value=editing.fit||"";f.fa.value=editing.fabric||"";f.care.value=editing.care||"";f.de.value=editing.desc||"";
  f.dr.checked=!!editing.drop;f.tr.checked=!!editing.trend;f.dm.checked=!!editing.demo;
  formImgs=[...(editing.imgs||[])];renderPhotos();
  formColors=editing.colors?.length?editing.colors.map(c=>({...c})):[{name:"Black",hex:"#141414"}];renderColors();
  $("sizeRows").innerHTML="";
  Object.entries(editing.sizes||{M:2}).forEach(([k,v])=>addSizeRow(k,v));
  updatePriceCalc();
  $("formTitle").textContent="Edit Product #"+editing.id;$("saveBtn").textContent="Save Changes";$("cancelBtn").hidden=false;
  $("previewLink").href="/product/"+editing.id;$("previewLink").hidden=false;$("am").textContent="";
  showTab("editor",document.querySelector(".tab"));window.scrollTo({top:0,behavior:"smooth"});
}
function resetForm(){
  editing=null;$("pf").reset();
  formImgs=[];renderPhotos();
  formColors=[{name:"Black",hex:"#141414"},{name:"Off-White",hex:"#F2EFE9"}];renderColors();
  presetSizes("apparel");updatePriceCalc();
  $("formTitle").textContent="Add New Product";$("saveBtn").textContent="Save & Publish Product";
  $("cancelBtn").hidden=true;$("previewLink").hidden=true;$("am").textContent="";
}

async function delItem(btn,id){
  if(btn.textContent!=="Confirm delete"){btn.textContent="Confirm delete";return}
  try{const d=await api("/api/admin/products?id="+encodeURIComponent(id),{method:"DELETE"});items=d.items;if(editing?.id==id)resetForm();renderLists()}catch(err){$("am").textContent=err.message}
}
async function clearDemo(btn){
  if(btn.textContent!=="Confirm clear all demo"){btn.textContent="Confirm clear all demo";return}
  btn.textContent="Clear demo items";
  try{const d=await api("/api/admin/products?demo=1",{method:"DELETE"});items=d.items;resetForm();renderLists()}catch(err){$("am").textContent=err.message}
}
async function resetDemo(){
  try{const d=await api("/api/admin/products?resetDemo=1",{method:"POST"});items=d.items;renderLists()}catch(err){$("am").textContent=err.message}
}
async function setStatus(no,status){
  try{const d=await api("/api/admin/orders",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({no,status})});orders=d.orders;const p=await api("/api/admin/products");items=p.items;renderLists()}catch(err){alert(err.message)}
}
async function delRev(id){
  try{const d=await api("/api/admin/reviews?id="+encodeURIComponent(id),{method:"DELETE"});reviews=d.reviews;renderLists()}catch(err){alert(err.message)}
}
async function delSub(email){
  try{const d=await api("/api/admin/subscribers?email="+encodeURIComponent(email),{method:"DELETE"});subs=d.subscribers;renderLists()}catch(err){$("subMsg").textContent=err.message}
}
function exportSubs(){
  navigator.clipboard?.writeText(subs.join("\\n"));
  $("subMsg").textContent=subs.length?"Copied "+subs.length+" email(s).":"No emails to copy.";
}

$("pf").onsubmit=async e=>{
  e.preventDefault();const f=e.target.elements,sizes={};
  document.querySelectorAll("#sizeRows .sz-row").forEach(row=>{
    const k=row.querySelector('[name="szk"]').value.trim(),v=Number(row.querySelector('[name="szv"]').value);
    if(k&&Number.isInteger(v)&&v>=0)sizes[k]=v;
  });
  if(!Object.keys(sizes).length){$("am").textContent="Add at least one size and quantity.";return}
  if(+f.pr.value>+f.mrp.value){$("am").textContent="Sale price cannot exceed MRP.";return}
  const payload={
    id:editing?.id,name:f.nm.value.trim(),cat:f.cat.value,audience:f.aud.value,
    sku:f.sku.value.trim(),brand:f.brand.value.trim(),badge:f.badge.value.trim(),
    mrp:+f.mrp.value,price:+f.pr.value,costPrice:+f.costPrice.value||0,taxNote:f.taxNote.value.trim(),
    colors:formColors,sizes,imgs:formImgs,
    fit:f.fit.value.trim(),fabric:f.fa.value.trim(),care:f.care.value.trim(),desc:f.de.value.trim(),
    drop:f.dr.checked,trend:f.tr.checked,demo:f.dm.checked
  };
  try{
    const d=await api("/api/admin/products",{method:editing?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    items=d.items;
    const savedId=d.product?.id;
    resetForm();renderLists();
    $("am").innerHTML=\`Saved! <a href="/product/\${savedId}" target="_blank">Open customer page &nearr;</a>\`;
  }catch(err){$("am").textContent=err.message}
};

resetForm();
(async()=>{
  try{
    const [p,o,r,s]=await Promise.all([api("/api/admin/products"),api("/api/admin/orders"),api("/api/admin/reviews"),api("/api/admin/subscribers")]);
    items=p.items||[];orders=o.orders||[];reviews=r.reviews||[];subs=s.subscribers||[];renderLists();
  }catch(err){$("itemList").textContent=err.message}
})();
</script>
</body>
</html>`;
}

export async function GET(request) {
  const authed = isAdminAuthenticated(request);
  if (!authed) {
    return new Response(
      loginHtml({
        configured: isAuthConfigured(),
        googleEnabled: isFirebaseConfigured() && isAdminEmailConfigured(),
        passwordEnabled: isPasswordConfigured()
      }),
      { status: 401, headers: SEC_HEADERS }
    );
  }
  return new Response(adminHtml(), { status: 200, headers: SEC_HEADERS });
}
