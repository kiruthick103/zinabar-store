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
  <p style="margin:0 0 12px;color:#595959">Server-authenticated stock, orders &amp; store controls.</p>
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
    e.preventDefault();
    msg.textContent="Signing in...";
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
      const cfgRes=await fetch("/api/config");
      const cfg=await cfgRes.json();
      if(!cfg.firebase){msg.textContent="Firebase client config missing.";return}
      const [{initializeApp},{getAuth,GoogleAuthProvider,signInWithPopup}]=await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js")
      ]);
      const app=initializeApp(cfg.firebase);
      const auth=getAuth(app);
      const cred=await signInWithPopup(auth,new GoogleAuthProvider());
      const idToken=await cred.user.getIdToken();
      const res=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok){msg.textContent=data.error||"Access denied.";return}
      location.reload();
    }catch(err){
      msg.textContent=err?.message||"Google sign-in failed.";
    }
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
<title>ZINABAR | Admin Control Center</title>
<style>
:root{--ink:#141414;--soft:#F6F5F3;--red:#C41C26}
*{box-sizing:border-box}
body{margin:0;background:#fff;color:var(--ink);font:15px/1.5 system-ui,sans-serif}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:14px 4vw;border-bottom:1px solid #e5e5e5;background:#fff;position:sticky;top:0;z-index:5}
.logo{font-weight:900;font-size:20px;margin-right:auto;text-decoration:none;color:var(--ink)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;padding:18px 4vw 0}
.kpi{background:var(--soft);padding:14px;border-radius:2px;border-left:4px solid var(--ink)}
.kpi b{display:block;font-size:22px}.kpi small{color:#595959;font-size:12px;text-transform:uppercase}
main{padding:20px 4vw;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}
.panel{background:var(--soft);padding:18px;border-radius:2px}
h2{margin:0 0 12px;text-transform:uppercase;font-size:18px}
input,select,textarea,button{font:inherit;padding:8px 11px;border:1px solid #ccc;border-radius:2px;background:#fff}
form>input,form>select,form>textarea,form>label{display:block;width:100%;margin-bottom:8px}
button{cursor:pointer}.cta{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700}
.danger{background:#fff;border-color:var(--red);color:var(--red);font-weight:700}
.line{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #ddd;padding:10px;align-items:center;background:#fff;margin-bottom:6px}
.red{color:var(--red);font-weight:700}.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.note{background:#fff;border-left:4px solid var(--red);padding:10px 12px;margin:14px 4vw 0;font-size:13px}
.scroll{max-height:68vh;overflow-y:auto}
</style>
</head>
<body>
<header>
  <a class="logo" href="/">ZINABAR ADMIN</a>
  <a href="/">View Storefront</a>
  <button type="button" onclick="logout()">Sign out</button>
</header>
${storage === "memory" ? `<div class="note"><strong>Storage notice:</strong> Running with ephemeral instance memory. Connect Upstash Redis (<code>UPSTASH_REDIS_REST_URL</code> &amp; <code>UPSTASH_REDIS_REST_TOKEN</code>) in Vercel for persistent stock, orders, and drop alerts across restarts.</div>` : ""}
<section class="kpis" id="kpis"></section>
<main>
  <section class="panel">
    <h2 id="formTitle">Add / Edit Product</h2>
    <form id="pf">
      <input name="nm" placeholder="Product name" required>
      <select name="cat" aria-label="Category">${CATS.map(c => `<option>${c}</option>`).join("")}</select>
      <select name="aud" aria-label="Audience"><option>Men</option><option>Women</option><option>Unisex</option><option>Kids</option></select>
      <div class="row"><input style="flex:1" name="mrp" type="number" min="1" placeholder="MRP (₹)" required><input style="flex:1" name="pr" type="number" min="1" placeholder="Sale price (₹)" required></div>
      <input name="col" placeholder="Colours, e.g. Black:#141414, Off-White:#F2EFE9" value="Black:#141414, Off-White:#F2EFE9">
      <input name="sz" required placeholder="Sizes and stock, e.g. S:4, M:2" value="S:2, M:2, L:2, XL:1">
      <textarea name="urls" rows="2" placeholder="Image URLs (comma or newline separated, optional)"></textarea>
      <textarea name="de" rows="2" placeholder="Description"></textarea>
      <input name="fa" placeholder="Fabric">
      <label style="font-size:13px">Or upload photos (replaces URLs if chosen)<input name="ph" type="file" accept="image/*" multiple></label>
      <div class="row">
        <label><input type="checkbox" name="dr"> Surplus drop</label>
        <label><input type="checkbox" name="tr"> Trending</label>
        <label><input type="checkbox" name="dm"> Demo item</label>
      </div>
      <div class="row">
        <button class="cta" id="saveBtn" type="submit">Add product</button>
        <button type="button" id="cancelBtn" hidden onclick="resetForm()">Cancel edit</button>
      </div>
      <p id="am" class="red" role="status"></p>
    </form>
  </section>

  <section class="panel">
    <h2>Stock (<span id="ic">0</span>)</h2>
    <div class="row">
      <input id="admQ" type="search" placeholder="Search stock..." style="flex:1" oninput="renderLists()">
      <select id="admCat" onchange="renderLists()"><option value="">All cats</option>${CATS.map(c => `<option>${c}</option>`).join("")}</select>
    </div>
    <div class="row">
      <button type="button" class="danger" onclick="clearDemo(this)">Clear demo items</button>
      <button type="button" onclick="resetDemo()">Restore demo catalog</button>
    </div>
    <div id="itemList" class="scroll">Loading...</div>
  </section>

  <section class="panel">
    <h2>Orders (<span id="oc">0</span>)</h2>
    <div class="row">
      <input id="ordQ" type="search" placeholder="Search order #, name, phone..." style="flex:1" oninput="renderLists()">
      <select id="ordSt" onchange="renderLists()"><option value="">All</option><option>New</option><option>Packed</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select>
    </div>
    <div id="orderList" class="scroll">Loading...</div>
    <h2 style="margin-top:20px">Drop Alert Subscribers (<span id="sc">0</span>)</h2>
    <div class="row"><button type="button" onclick="exportSubs()">Copy emails</button><span id="subMsg" class="red"></span></div>
    <div id="subList" class="scroll" style="max-height:180px">Loading...</div>
  </section>
</main>
<script>
const CATS=${catsJson};
let items=[],orders=[],subs=[],editing=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const total=p=>Object.values(p.sizes||{}).reduce((a,b)=>a+b,0);
const rs=n=>"₹"+Number(n||0).toLocaleString("en-IN");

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
  c.width=Math.min(700,b.width);c.height=c.width*b.height/b.width;
  c.getContext("2d").drawImage(b,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg",.72);
}
function renderKpis(){
  const live=items.filter(p=>!p.demo).length;
  const demo=items.filter(p=>p.demo).length;
  const soldOut=items.filter(p=>total(p)===0).length;
  const rev=orders.filter(o=>o.status!=="Cancelled").reduce((a,o)=>a+Number(o.total||0),0);
  $("kpis").innerHTML=\`
    <div class="kpi"><small>Products</small><b>\${items.length}</b><small>\${live} live · \${demo} demo</small></div>
    <div class="kpi"><small>Sold out</small><b>\${soldOut}</b><small>Zero stock SKUs</small></div>
    <div class="kpi"><small>Orders</small><b>\${orders.length}</b><small>\${rs(rev)} gross</small></div>
    <div class="kpi"><small>Drop alerts</small><b>\${subs.length}</b><small>Subscribers</small></div>\`;
}
function renderLists(){
  renderKpis();
  const q=($("admQ")?.value||"").toLowerCase(), cat=$("admCat")?.value||"";
  const filtered=items.filter(x=>(!cat||x.cat===cat)&&(!q||(x.name+" "+x.cat).toLowerCase().includes(q)));
  $("ic").textContent=filtered.length+" / "+items.length;
  $("itemList").innerHTML=filtered.map(x=>\`<div class="line"><span><b>\${esc(x.name)}</b> (\${total(x)})\${x.demo?" [Demo]":""}<br><small>\${esc(x.cat)} · \${esc(x.audience||"Unisex")} · \${rs(x.price)} / <s>\${rs(x.mrp)}</s></small></span><span class="row"><button type="button" onclick="editItem(\${x.id})">Edit</button><button type="button" onclick="delItem(this,\${x.id})">Delete</button></span></div>\`).join("")||"<p>No products.</p>";

  const oq=($("ordQ")?.value||"").toLowerCase(), ost=$("ordSt")?.value||"";
  const fOrders=orders.filter(o=>(!ost||o.status===ost)&&(!oq||(o.no+" "+o.name+" "+o.phone+" "+(o.userEmail||"")).toLowerCase().includes(oq)));
  $("oc").textContent=fOrders.length+" / "+orders.length;
  $("orderList").innerHTML=fOrders.map(o=>\`<div class="line"><span><b>#\${o.no}</b> · \${rs(o.total)}<br><small>\${(o.lines||[]).map(l=>\`\${esc(l.name)} \${l.c?esc(l.c)+", ":""}\${esc(l.s)} × \${l.n}\`).join(", ")}</small><br><small>\${esc(o.pay)} · \${esc(o.name)}, \${esc(o.phone)}, \${esc(o.address)}</small></span><select aria-label="Status" onchange="setStatus(\${o.no},this.value)">\${["New","Packed","Shipped","Delivered","Cancelled"].map(s=>\`<option \${s===o.status?"selected":""}>\${s}</option>\`).join("")}</select></div>\`).join("")||"<p>No matching orders.</p>";

  $("sc").textContent=subs.length;
  $("subList").innerHTML=subs.map(e=>\`<div class="line"><span>\${esc(e)}</span><button type="button" onclick="delSub('\${esc(e)}')">Remove</button></div>\`).join("")||"<p>No subscribers yet.</p>";
}
function editItem(id){
  editing=items.find(p=>p.id==id)||null;if(!editing)return;
  const f=$("pf").elements;
  f.nm.value=editing.name;f.cat.value=editing.cat;f.aud.value=editing.audience||"Unisex";
  f.mrp.value=editing.mrp;f.pr.value=editing.price;
  f.col.value=(editing.colors||[]).map(c=>c.name+":"+c.hex).join(", ");
  f.sz.value=Object.entries(editing.sizes||{}).map(x=>x.join(":")).join(", ");
  f.urls.value=(editing.imgs||[]).join("\\n");
  f.de.value=editing.desc||"";f.fa.value=editing.fabric||"";
  f.dr.checked=!!editing.drop;f.tr.checked=!!editing.trend;f.dm.checked=!!editing.demo;f.ph.value="";
  $("formTitle").textContent="Edit product";$("saveBtn").textContent="Save changes";$("cancelBtn").hidden=false;$("am").textContent="";
  window.scrollTo({top:0,behavior:"smooth"});
}
function resetForm(){
  editing=null;$("pf").reset();
  $("formTitle").textContent="Add / Edit Product";$("saveBtn").textContent="Add product";$("cancelBtn").hidden=true;$("am").textContent="";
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
  try{const d=await api("/api/admin/orders",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({no,status})});orders=d.orders;const p=await api("/api/admin/products");items=p.items;renderLists()}catch(err){$("am").textContent=err.message}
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
  for(const part of f.sz.value.split(",")){const m=part.trim().match(/^([A-Za-z0-9 ]{1,8}):\\s*(\\d{1,4})$/);if(!m){$("am").textContent="Write sizes like S:4, M:2";return}sizes[m[1].trim()]=+m[2]}
  if(+f.pr.value>+f.mrp.value){$("am").textContent="Selling price cannot be above MRP.";return}
  const colors=f.col.value.split(",").map(s=>s.trim()).filter(Boolean).map(s=>{const [n,h]=s.split(":");return{name:(n||"").trim(),hex:(h||"#141414").trim()}}).filter(c=>c.name);
  let imgs=f.urls.value.split(/[\\n,]+/).map(s=>s.trim()).filter(Boolean);
  if(!imgs.length&&editing?.imgs?.length)imgs=editing.imgs;
  try{if(f.ph.files.length)imgs=await Promise.all([...f.ph.files].slice(0,4).map(shrink))}catch{$("am").textContent="A photo could not be read. Use JPG or PNG.";return}
  const payload={id:editing?.id,name:f.nm.value.trim(),cat:f.cat.value,audience:f.aud.value,mrp:+f.mrp.value,price:+f.pr.value,colors,sizes,imgs,desc:f.de.value,fabric:f.fa.value,drop:f.dr.checked,trend:f.tr.checked,demo:f.dm.checked};
  try{
    const d=await api("/api/admin/products",{method:editing?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    items=d.items;resetForm();renderLists();$("am").textContent="Saved.";
  }catch(err){$("am").textContent=err.message}
};
(async()=>{
  try{
    const [p,o,s]=await Promise.all([api("/api/admin/products"),api("/api/admin/orders"),api("/api/admin/subscribers")]);
    items=p.items||[];orders=o.orders||[];subs=s.subscribers||[];renderLists();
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
