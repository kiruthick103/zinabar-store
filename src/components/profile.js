/**
 * Customer Account / Profile, Addresses, Orders, Invoices, Returns, Wishlist & Account Deletion.
 */
import { esc, rs, TIMELINE_STAGES } from "/shared/format.js";
import { $, bagLines, findProduct, firstColor, saveState, state } from "../lib/state.js";
import { signOutGoogle, syncServerOrders } from "../lib/auth.js";
import { productCard } from "./product-card.js";
import { show, toast } from "./drawers.js";

let profileHooks = {};
export function registerProfileHooks(h) {
  profileHooks = h;
}

export function orderCardHtml(o, showActions = true) {
  const st = o.status === "New" ? "Placed" : o.status;
  const idx = TIMELINE_STAGES.indexOf(st);
  const timelineHtml = TIMELINE_STAGES.map((stage, i) => {
    const cls = st === "Cancelled" ? "" : (i < idx ? "done" : i === idx ? "cur" : "");
    return `<span class="tl-step ${cls}">${esc(stage)}</span>`;
  }).join("");
  const canCancel = ["New", "Placed", "Packed"].includes(o.status);
  const canReturn = o.status === "Delivered";
  return `<article class="ord-card">
    <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div><b>Order #${o.no}</b> · ${rs(o.total)} <span class="card-meta">(${esc(o.pay)})</span></div>
      <span class="badge ${st === "Cancelled" ? "sold" : ""}">${esc(st)}</span>
    </div>
    <div class="tl">${timelineHtml}${idx < 0 ? `<span class="tl-step cur">${esc(st)}</span>` : ""}</div>
    <div class="card-meta">${(o.lines || []).map(l => `${esc(l.name)}${l.c ? " (" + esc(l.c) + ")" : ""} ${esc(l.s)} × ${l.n}`).join(", ")}</div>
    ${o.couponCode ? `<div class="card-meta">Coupon <b>${esc(o.couponCode)}</b> saved ${rs(o.discountAmount || 0)}</div>` : ""}
    ${o.trackingNumber ? `<div class="card-meta">Tracking: <b>${esc(o.carrier ? o.carrier + " · " : "")}${esc(o.trackingNumber)}</b></div>` : ""}
    ${o.refund?.status && o.refund.status !== "None" ? `<div class="card-meta">Refund: <b>${esc(o.refund.status)}</b> (${rs(o.refund.amount || 0)})</div>` : ""}
    ${showActions ? `<div class="row" style="margin-top:10px">
      <button type="button" onclick="showInvoice('${o.no}')">View / Print Invoice</button>
      ${canCancel ? `<button type="button" onclick="customerOrderAction('${o.no}','cancel')">Cancel order</button>` : ""}
      ${canReturn ? `<button type="button" onclick="openReturnPrompt('${o.no}','return')">Return</button><button type="button" onclick="openReturnPrompt('${o.no}','exchange')">Exchange</button>` : ""}
    </div>` : ""}
  </article>`;
}

export function showInvoice(no) {
  const o = state.orders.find(x => String(x.no) === String(no));
  if (!o) return;
  const bizMeta = [
    state.SETTINGS.businessAddress ? esc(state.SETTINGS.businessAddress) : "",
    state.SETTINGS.gstin ? "GSTIN: " + esc(state.SETTINGS.gstin) : "",
    state.SETTINGS.supportEmail ? esc(state.SETTINGS.supportEmail) : "",
    state.SETTINGS.supportPhone ? esc(state.SETTINGS.supportPhone) : ""
  ].filter(Boolean).join("<br>");
  show(`<div id="invPrint">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:10px">
      <img src="/brand/zinabar-logo.png" height="72" alt="ZINABAR — Surplus · Streetwear · India" style="height:72px;width:auto;display:block">
      <div style="text-align:right"><h3 style="margin:0">${esc(state.SETTINGS.storeName || "ZINABAR")} Tax Invoice</h3><div class="card-meta">Order #${o.no}</div></div>
    </div>
    ${bizMeta ? `<p class="card-meta">${bizMeta}</p>` : ""}
    <p class="card-meta">Order #${o.no} · ${esc(o.createdAt ? new Date(o.createdAt).toLocaleString("en-IN") : "")}</p>
    <p><b>Customer:</b> ${esc(o.name)} (${esc(o.phone || "")})<br><b>Ship to:</b> ${esc(o.address || "")}</p>
    <table style="width:100%;font-size:13px;margin:10px 0">
      <tr><th>Item</th><th>Size</th><th>Qty</th><th>Amount</th></tr>
      ${(o.lines || []).map(l => `<tr><td>${esc(l.name)}</td><td>${esc(l.s)}</td><td>${l.n}</td><td>${rs(l.price * l.n)}</td></tr>`).join("")}
    </table>
    <p style="font-size:14px">
      Subtotal: ${rs(o.subtotal ?? o.total)}<br>
      ${o.discountAmount ? `Discount (${esc(o.couponCode)}): -${rs(o.discountAmount)}<br>` : ""}
      Delivery: ${o.deliveryFee ? rs(o.deliveryFee) : "Free"}<br>
      <b>Total Paid / Due: ${rs(o.total)}</b> (${esc(o.pay)})
    </p>
  </div>
  <div class="row"><button type="button" class="cta" onclick="window.print()">Print Invoice</button></div>`);
}

export async function customerOrderAction(no, action, reason = "") {
  if (!state.fbUser) return;
  if (action === "cancel" && !confirm("Cancel this order and restore stock?")) return;
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ no, action, reason: reason || "Cancelled by customer" })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return toast(d.error || "Could not update order.");
    const idx = state.orders.findIndex(o => String(o.no) === String(no));
    if (idx >= 0) state.orders[idx] = d.order;
    if (Array.isArray(d.items)) state.items = d.items;
    saveState();
    profileHooks.render?.();
    renderAccountPage();
  } catch {
    toast("Network error updating order.");
  }
}

export function openReturnPrompt(no, kind) {
  show(`<h3>Request ${kind === "return" ? "Return" : "Exchange"} — #${esc(no)}</h3>
    <form onsubmit="event.preventDefault();const r=$('retRsn').value.trim();if(r.length<5){$('retErr').textContent='Enter at least 5 characters.';return;}box.close();customerOrderAction('${esc(no)}','${kind}',r)">
      <div class="field"><label for="retRsn">Reason &amp; preferred size (for exchange)</label><textarea id="retRsn" rows="3" placeholder="e.g. Need size L instead of M / Minor defect"></textarea><div class="err" id="retErr"></div></div>
      <button type="submit" class="cta">Submit request</button>
    </form>`);
}

export async function loadProfile() {
  if (!state.fbUser) { state.profileData = null; return null; }
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/profile", { headers: { Authorization: `Bearer ${idToken}` } });
    if (res.ok) {
      const d = await res.json();
      state.profileData = d.profile;
      if (Array.isArray(state.profileData?.wishlist) && state.profileData.wishlist.length) {
        state.wish = [...new Set([...state.wish, ...state.profileData.wishlist])];
      }
      if (Array.isArray(state.profileData?.savedBag) && state.profileData.savedBag.length && !Object.keys(state.bag).length) {
        for (const l of state.profileData.savedBag) {
          const p = findProduct(l.id);
          if (p && p.sizes?.[l.s] > 0) state.bag[`${l.id}|${l.s}|${l.c || firstColor(p)}`] = l.n;
        }
      }
      saveState();
      profileHooks.render?.();
    }
  } catch { }
  return state.profileData;
}

export async function saveProfilePatch(patch, statusElId) {
  if (!state.fbUser) return null;
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify(patch)
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { if (statusElId && $(statusElId)) $(statusElId).textContent = d.error || "Update failed."; return null; }
    state.profileData = d.profile;
    if (statusElId && $(statusElId)) $(statusElId).textContent = "Saved!";
    return state.profileData;
  } catch {
    if (statusElId && $(statusElId)) $(statusElId).textContent = "Network error.";
    return null;
  }
}

export async function savePersonalDetails(e) {
  e.preventDefault();
  const f = e.target.elements;
  await saveProfilePatch({ name: f.name.value, phone: f.phone.value, photo: f.photo.value }, "pfMsg");
}

export async function saveAddressForm(e) {
  e.preventDefault();
  const f = e.target.elements;
  const p = await saveProfilePatch({
    addressAction: "upsert",
    address: {
      id: state.editAddrId || undefined,
      label: f.label.value,
      name: f.name.value,
      phone: f.phone.value,
      line1: f.line1.value,
      line2: f.line2.value,
      city: f.city.value,
      state: f.state.value,
      pin: f.pin.value,
      isDefault: f.isDefault.checked
    }
  }, "addrMsg");
  if (p) { state.editAddrId = ""; renderAccountPage(); }
}

export async function savePrefsForm(e) {
  e.preventDefault();
  const f = e.target.elements;
  await saveProfilePatch({
    prefs: { dropAlerts: f.dropAlerts.checked, orderUpdates: f.orderUpdates.checked, promoEmails: f.promoEmails.checked }
  }, "prefMsg");
}

export async function deleteAccountNow(e) {
  e.preventDefault();
  if (!state.fbUser) return;
  if ($("delConfirm").value.trim() !== "DELETE") {
    $("delMsg").textContent = "Type DELETE in uppercase to confirm.";
    return;
  }
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/profile", { method: "DELETE", headers: { Authorization: `Bearer ${idToken}` } });
    if (!res.ok) { $("delMsg").textContent = "Could not delete data."; return; }
    state.profileData = null;
    state.orders = [];
    state.wish = [];
    state.bag = {};
    localStorage.removeItem("orders");
    localStorage.removeItem("wish");
    localStorage.removeItem("bag");
    await signOutGoogle(profileHooks);
    profileHooks.goHome?.("");
    toast("Your profile, addresses, saved bag, and personal records have been deleted.");
  } catch {
    $("delMsg").textContent = "Network error.";
  }
}

export function setEditAddr(id) {
  state.editAddrId = id || "";
  renderAccountPage();
}

export function renderAccountPageOnly() {
  if (!state.fbUser || !$("page")) return;
  const ordArea = $("accOrdList");
  if (ordArea) ordArea.innerHTML = state.orders.map(o => orderCardHtml(o, true)).join("") || '<p class="card-meta">No orders placed yet.</p>';
}

let chatPollTimer = null;
let chatMessagesCache = [];

function renderChatMessagesHtml(messages = []) {
  if (!messages.length) {
    return `<p class="card-meta" style="text-align:center;margin:28px 0">No messages yet. Say hello to the ZINABAR owner — ask about sizing, orders, returns, or upcoming drops.</p>`;
  }
  return messages.map(m => {
    const mine = m.sender === "customer";
    return `<div class="chat-msg ${mine ? "mine" : "owner"}">
      <div class="chat-meta">${esc(mine ? "You" : (m.senderName || "ZINABAR Owner"))} · ${m.ts ? new Date(m.ts).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}</div>
      <div class="chat-bubble">${esc(m.text)}</div>
    </div>`;
  }).join("");
}

export async function loadCustomerChat() {
  if (!state.fbUser || document.hidden || state.accTab !== "chat") return;
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/chat", { headers: { Authorization: `Bearer ${idToken}` } });
    if (!res.ok) return;
    const d = await res.json();
    chatMessagesCache = d.thread?.messages || [];
    const box = $("accChatList");
    if (box) {
      const wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      box.innerHTML = renderChatMessagesHtml(chatMessagesCache);
      if (wasAtBottom) box.scrollTop = box.scrollHeight;
    }
  } catch {}
}

export async function sendCustomerChat(e) {
  e.preventDefault();
  if (!state.fbUser) return;
  const input = $("accChatInput");
  const msg = $("accChatStatus");
  const btn = $("accChatSendBtn");
  const text = (input?.value || "").trim();
  if (!text) return;
  if (btn) btn.disabled = true;
  if (msg) msg.textContent = "Sending…";
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ text })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (msg) msg.textContent = d.error || "Could not send message.";
      return;
    }
    chatMessagesCache = d.thread?.messages || [];
    if (input) input.value = "";
    if (msg) msg.textContent = "";
    const box = $("accChatList");
    if (box) {
      box.innerHTML = renderChatMessagesHtml(chatMessagesCache);
      box.scrollTop = box.scrollHeight;
    }
  } catch {
    if (msg) msg.textContent = "Network error.";
  } finally {
    if (btn) btn.disabled = false;
  }
}

export async function renderAccountPage() {
  clearInterval(chatPollTimer);
  $("home").hidden = true;
  $("product").hidden = true;
  $("page").hidden = false;
  document.title = "My Account | ZINABAR";
  if (state.fbUser) {
    await Promise.all([loadProfile(), syncServerOrders(profileHooks)]);
  }
  const tabs = [
    ["details", "Personal details"],
    ["addresses", "Addresses"],
    ["orders", "Orders"],
    ["chat", "Chat with owner"],
    ["wishlist", "Wishlist & saved bag"],
    ["prefs", "Notifications"],
    ["delete", "Delete account"]
  ];

  let tabBody = "";
  if (!state.fbUser) {
    tabBody = `<div class="notice">
      Sign in to access your profile, saved addresses, order tracking, invoices, and synced bag.
      <div class="row" style="margin-top:10px"><button type="button" class="cta" onclick="signInGoogle({goAccount:true})">Sign in with Google</button></div>
    </div>
    <form onsubmit="signInEmail(event)" style="max-width:440px;margin-top:16px">
      <h3>Or sign in with email</h3>
      <div class="field"><label for="emIn">Email</label><input id="emIn" name="email" type="email" required placeholder="you@example.com"></div>
      <div class="field"><label for="pwIn">Password</label><input id="pwIn" name="password" type="password" minlength="6" required placeholder="At least 6 characters"></div>
      <div class="row">
        <button type="submit" class="cta" data-mode="login">Sign in</button>
        <button type="button" onclick="signUpEmail(this.closest('form'))">Create account</button>
      </div>
      <p id="emAuthMsg" class="red" role="status"></p>
    </form>`;
  } else if (state.accTab === "details") {
    const pf = state.profileData || {};
    tabBody = `<form onsubmit="savePersonalDetails(event)" style="max-width:480px">
      <div class="field"><label for="pf-nm">Full name</label><input id="pf-nm" name="name" value="${esc(pf.name || state.fbUser.displayName || "")}" required></div>
      <div class="field"><label for="pf-em">Verified Google Email</label><input id="pf-em" value="${esc(state.fbUser.email || "")}" disabled></div>
      <div class="field"><label for="pf-ph">10-digit mobile number</label><input id="pf-ph" name="phone" type="tel" value="${esc(pf.phone || "")}" placeholder="98XXXXXXXX"></div>
      <div class="field"><label for="pf-img">Profile photo URL</label><input id="pf-img" name="photo" value="${esc(pf.photo || state.fbUser.photoURL || "")}" placeholder="https://..."></div>
      <button type="submit" class="cta">Save profile</button>
      <p id="pfMsg" class="red" role="status"></p>
    </form>`;
  } else if (state.accTab === "addresses") {
    const addrs = state.profileData?.addresses || [];
    const cur = addrs.find(a => String(a.id) === String(state.editAddrId)) || {};
    tabBody = `<h3>Saved Addresses</h3>
      ${addrs.map(a => `<div class="addr-card">
        <div>
          <b>${esc(a.label)}</b> ${a.isDefault ? '<span class="v-badge">Default</span>' : ""}
          <div>${esc(a.name)} ${a.phone ? "· " + esc(a.phone) : ""}</div>
          <div class="card-meta">${esc(a.line1)}${a.line2 ? ", " + esc(a.line2) : ""}, ${esc(a.city)}, ${esc(a.state)} — ${esc(a.pin)}</div>
        </div>
        <div class="row" style="margin:0">
          ${!a.isDefault ? `<button type="button" onclick="saveProfilePatch({addressAction:'default',addressId:'${esc(a.id)}'}).then(renderAccountPage)">Set default</button>` : ""}
          <button type="button" onclick="setEditAddr('${esc(a.id)}')">Edit</button>
          <button type="button" onclick="saveProfilePatch({addressAction:'delete',addressId:'${esc(a.id)}'}).then(renderAccountPage)">Delete</button>
        </div>
      </div>`).join("") || '<p class="card-meta">No addresses saved yet.</p>'}
      <h3 style="margin-top:22px">${state.editAddrId ? "Edit Address" : "Add New Address"}</h3>
      <form onsubmit="saveAddressForm(event)" style="max-width:540px">
        <div class="two" style="gap:10px">
          <div class="field"><label>Label</label><input name="label" value="${esc(cur.label || "Home")}" placeholder="Home / Work"></div>
          <div class="field"><label>Recipient name</label><input name="name" value="${esc(cur.name || state.fbUser.displayName || "")}" required></div>
          <div class="field"><label>10-digit phone</label><input name="phone" value="${esc(cur.phone || state.profileData?.phone || "")}" required></div>
          <div class="field"><label>6-digit PIN</label><input name="pin" value="${esc(cur.pin || "")}" required></div>
          <div class="field"><label>City</label><input name="city" value="${esc(cur.city || "")}" required></div>
          <div class="field"><label>State</label><input name="state" value="${esc(cur.state || "")}"></div>
        </div>
        <div class="field"><label>Street / Flat / Building</label><input name="line1" value="${esc(cur.line1 || "")}" required></div>
        <div class="field"><label>Landmark (optional)</label><input name="line2" value="${esc(cur.line2 || "")}"></div>
        <label class="row"><input type="checkbox" name="isDefault" ${cur.isDefault ? "checked" : ""}> Make default delivery address</label>
        <div class="row">
          <button type="submit" class="cta">Save address</button>
          ${state.editAddrId ? '<button type="button" onclick="setEditAddr(\'\')">Cancel edit</button>' : ""}
        </div>
        <p id="addrMsg" class="red" role="status"></p>
      </form>`;
  } else if (state.accTab === "orders") {
    tabBody = `<h3>Orders (${state.orders.length})</h3><div id="accOrdList">` + (state.orders.map(o => orderCardHtml(o, true)).join("") || '<p class="card-meta">No orders placed yet.</p>') + `</div>`;
  } else if (state.accTab === "chat") {
    tabBody = `<h3>Chat with ZINABAR Owner</h3>
      <p class="card-meta" style="margin-top:0">Direct message with the store owner about sizing, delivery, returns, or custom requests.</p>
      <div class="chat-shell">
        <div class="chat-list" id="accChatList" role="log" aria-live="polite">${renderChatMessagesHtml(chatMessagesCache)}</div>
        <form class="chat-form" onsubmit="sendCustomerChat(event)">
          <input id="accChatInput" type="text" maxlength="1000" placeholder="Write a message to the owner…" aria-label="Message to store owner" required>
          <button type="submit" class="cta" id="accChatSendBtn">Send</button>
        </form>
        <p id="accChatStatus" class="card-meta" role="status" style="margin:6px 0 0"></p>
      </div>`;
  } else if (state.accTab === "wishlist") {
    const wishItems = state.wish.map(findProduct).filter(Boolean);
    const lines = bagLines();
    tabBody = `<h3>Wishlist (${wishItems.length})</h3>
      <div class="grid">${wishItems.map(productCard).join("") || '<p class="card-meta">Your wishlist is empty.</p>'}</div>
      <h3 style="margin-top:26px">Saved Bag (${lines.length} items)</h3>
      ${lines.map(x => `<div class="line"><span><b>${esc(x.p.name)}</b> (${esc(x.s)}${x.c ? " · " + esc(x.c) : ""}) × ${x.n}</span><b>${rs(x.p.price * x.n)}</b></div>`).join("") || '<p class="card-meta">No items in your saved bag.</p>'}
      ${lines.length ? '<div class="row" style="margin-top:12px"><button type="button" class="cta" onclick="openBag()">Open Bag &amp; Checkout</button></div>' : ""}`;
  } else if (state.accTab === "prefs") {
    const pr = state.profileData?.prefs || { dropAlerts: true, orderUpdates: true, promoEmails: false };
    tabBody = `<h3>Notifications &amp; Preferences</h3>
      <form onsubmit="savePrefsForm(event)" style="max-width:480px">
        <label class="row"><input type="checkbox" name="orderUpdates" ${pr.orderUpdates !== false ? "checked" : ""}> Order &amp; shipment status notifications</label>
        <label class="row"><input type="checkbox" name="dropAlerts" ${pr.dropAlerts !== false ? "checked" : ""}> Weekly surplus drop alerts</label>
        <label class="row"><input type="checkbox" name="promoEmails" ${pr.promoEmails ? "checked" : ""}> Clearance &amp; coupon alerts</label>
        <button type="submit" class="cta" style="margin-top:10px">Save preferences</button>
        <p id="prefMsg" class="red" role="status"></p>
      </form>`;
  } else if (state.accTab === "delete") {
    tabBody = `<div class="notice"><b>Delete Account &amp; Personal Data</b><br>This permanently removes your saved profile, delivery addresses, wishlist, saved bag, and anonymizes your personal order/review details on ZINABAR.</div>
      <form onsubmit="deleteAccountNow(event)" style="max-width:420px">
        <div class="field"><label for="delConfirm">Type DELETE to confirm</label><input id="delConfirm" placeholder="DELETE" required></div>
        <button type="submit" class="cta">Permanently delete my account &amp; data</button>
        <p id="delMsg" class="err" role="status"></p>
      </form>`;
  }

  const avatarUrl = state.profileData?.photo || state.fbUser?.photoURL;
  const userName = state.profileData?.name || state.fbUser?.displayName || "ZINABAR Member";
  $("page").innerHTML = `<section class="page" style="max-width:960px">
    <div class="crumbs"><a href="/" onclick="goHome('',event)">Home</a> / <span>Account</span></div>
    ${state.fbUser ? `<div class="user-card">
      ${avatarUrl ? `<img src="${esc(avatarUrl)}" alt="${esc(userName)} avatar">` : ""}
      <div style="flex:1"><b>${esc(userName)}</b><div class="card-meta">${esc(state.fbUser.email || "")}</div></div>
      <div class="row" style="margin:0">${state.isAdminUser ? '<a class="cta" href="/admin/analytics" style="text-decoration:none;display:inline-flex;align-items:center">Admin Analytics ↗</a>' : ""}<button type="button" onclick="signOutGoogle()">Logout</button></div>
    </div>` : ""}
    <div class="acc-tabs" role="tablist">${tabs.map(([id, label]) => `<button type="button" role="tab" aria-selected="${state.accTab === id}" class="acc-tab ${state.accTab === id ? "on" : ""}" onclick="openAccountTab('${id}')">${label}</button>`).join("")}</div>
    ${tabBody}
  </section>`;
  if (state.fbUser && state.accTab === "chat") {
    await loadCustomerChat();
    const box = $("accChatList");
    if (box) box.scrollTop = box.scrollHeight;
    chatPollTimer = setInterval(loadCustomerChat, 6000);
  }
}
