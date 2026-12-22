import { CATS, SUBCATS, DEFAULT_SETTINGS, shipOptionsFromSettings } from "../shared/catalog-meta.js";
import { getDb, getSupabaseAdmin, getSupabaseAnon, hasServiceRole, isSupabaseConfigured } from "./supabase.js";

export { CATS, SUBCATS, DEFAULT_SETTINGS, shipOptionsFromSettings };

export function storageKind() {
  return isSupabaseConfigured() ? (hasServiceRole() ? "supabase-admin" : "supabase-anon") : "memory";
}

function requireAdminDb() {
  const db = getSupabaseAdmin();
  if (!db && isSupabaseConfigured()) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing in Vercel Environment Variables. Add it and redeploy so admin changes save to Supabase.");
  }
  return db;
}

function getMem() {
  if (!globalThis.__zinabarStore) {
    globalThis.__zinabarStore = {
      items: [],
      categories: { cats: [...CATS], subcats: structuredClone(SUBCATS), hidden: [] },
      orders: [],
      subscribers: [],
      reviews: [],
      profiles: {},
      coupons: [],
      banners: [],
      settings: structuredClone(DEFAULT_SETTINGS),
      audit: [],
      events: []
    };
  }
  return globalThis.__zinabarStore;
}

function mapDbProduct(row, variants = [], { publicView = false } = {}) {
  const sizes = {};
  for (const v of variants) {
    sizes[v.size] = (sizes[v.size] || 0) + Number(v.stock || 0);
  }
  const prod = {
    id: Number(row.id),
    sku: row.sku || "",
    brand: row.brand || "ZINABAR Surplus",
    name: row.name,
    cat: row.cat,
    subcat: row.subcat || (SUBCATS[row.cat]?.[0] || ""),
    audience: row.audience || "Unisex",
    price: Number(row.price),
    mrp: Number(row.mrp),
    taxNote: row.tax_note || "Inclusive of all taxes",
    badge: row.badge || "",
    colors: Array.isArray(row.colors) ? row.colors : [],
    imgs: Array.isArray(row.imgs) ? row.imgs : [],
    fallback: row.fallback || "",
    fabric: row.fabric || "",
    fit: row.fit || "",
    care: row.care || "",
    desc: row.description || "",
    status: row.status === "published" ? "published" : "draft",
    measurements: Array.isArray(row.measurements) ? row.measurements : [],
    lowStockThreshold: Number.isFinite(Number(row.low_stock_threshold)) ? Number(row.low_stock_threshold) : 3,
    drop: Boolean(row.drop_flag),
    trend: Boolean(row.trend_flag),
    demo: Boolean(row.demo),
    sizes
  };
  if (!publicView) prod.costPrice = Number(row.cost_price || 0);
  return prod;
}

export async function getItems({ publishedOnly = false, publicView = false } = {}) {
  const db = getDb();
  if (!db) {
    const list = getMem().items;
    const filtered = publishedOnly ? list.filter(p => p.status === "published") : list;
    return publicView ? filtered.map(({ costPrice: _cp, ...rest }) => rest) : filtered;
  }
  let pq = db.from("products").select("*").order("id", { ascending: true });
  if (publishedOnly) pq = pq.eq("status", "published");
  const [{ data: prods, error: pe }, { data: vars, error: ve }] = await Promise.all([
    pq,
    db.from("variants").select("*")
  ]);
  if (pe || ve) throw new Error(pe?.message || ve?.message || "Failed to load products");
  const byPid = new Map();
  for (const v of vars || []) {
    const k = Number(v.product_id);
    if (!byPid.has(k)) byPid.set(k, []);
    byPid.get(k).push(v);
  }
  return (prods || []).map(p => mapDbProduct(p, byPid.get(Number(p.id)) || [], { publicView }));
}

export async function uploadProductImageInDb(dataUrl, rawName = "product.jpg") {
  const db = requireAdminDb();
  const m = String(dataUrl || "").match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) throw new Error("Unsupported image format. Upload JPEG, PNG, or WebP.");
  const mime = m[1].toLowerCase() === "image/jpg" ? "image/jpeg" : m[1].toLowerCase();
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > 5 * 1024 * 1024) throw new Error("Image exceeds 5 MB limit after resize.");
  if (!db) return dataUrl;
  const ext = mime === "image/png" ? "png" : (mime === "image/webp" ? "webp" : "jpg");
  const safeBase = String(rawName || "img").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || "img";
  const objPath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeBase}.${ext}`;
  const { error } = await db.storage.from("product-images").upload(objPath, buf, { contentType: mime, upsert: false });
  if (error) throw new Error("Storage upload failed: " + error.message);
  const { data } = db.storage.from("product-images").getPublicUrl(objPath);
  return data.publicUrl;
}

export async function upsertProductInDb(prod) {
  const db = requireAdminDb();
  if (!db) {
    const mem = getMem();
    const saved = { ...prod, id: prod.id || Date.now() };
    const idx = mem.items.findIndex(x => x.id == saved.id);
    if (idx >= 0) mem.items[idx] = saved;
    else mem.items.push(saved);
    return saved;
  }
  const row = {
    sku: prod.sku || "",
    brand: prod.brand || "ZINABAR",
    name: prod.name,
    cat: prod.cat,
    subcat: prod.subcat || "",
    audience: prod.audience || "Unisex",
    price: Math.round(prod.price),
    mrp: Math.round(prod.mrp),
    cost_price: Math.round(prod.costPrice || 0),
    tax_note: prod.taxNote || "Inclusive of all taxes",
    badge: prod.badge || "",
    colors: prod.colors || [],
    imgs: prod.imgs || [],
    fallback: prod.fallback || "",
    fabric: prod.fabric || "",
    fit: prod.fit || "",
    care: prod.care || "",
    description: prod.desc || "",
    status: prod.status === "published" ? "published" : "draft",
    measurements: Array.isArray(prod.measurements) ? prod.measurements : [],
    low_stock_threshold: Number.isFinite(Number(prod.lowStockThreshold)) ? Math.max(0, Math.round(Number(prod.lowStockThreshold))) : 3,
    drop_flag: Boolean(prod.drop),
    trend_flag: Boolean(prod.trend),
    demo: false,
    updated_at: new Date().toISOString()
  };
  let savedId = prod.id;
  if (savedId) {
    const { data: ex } = await db.from("products").select("id").eq("id", savedId).maybeSingle();
    if (ex) {
      const { error } = await db.from("products").update(row).eq("id", savedId);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await db.from("products").insert({ id: savedId, ...row }).select("id").single();
      if (error) throw new Error(error.message);
      savedId = data.id;
    }
  } else {
    const { data, error } = await db.from("products").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    savedId = data.id;
  }

  await db.from("variants").delete().eq("product_id", savedId);
  const colour = (prod.colors && prod.colors[0]?.name) || "Default";
  const varRows = Object.entries(prod.sizes || {}).map(([size, stock]) => ({
    product_id: savedId,
    size,
    colour,
    stock: Math.max(0, Math.round(Number(stock) || 0))
  }));
  if (varRows.length) {
    const { error } = await db.from("variants").insert(varRows);
    if (error) throw new Error(error.message);
  }
  return { ...prod, id: Number(savedId) };
}

export async function deleteProductById(id) {
  const db = requireAdminDb();
  if (!db) {
    const mem = getMem();
    const before = mem.items.length;
    mem.items = mem.items.filter(p => String(p.id) !== String(id));
    return before !== mem.items.length;
  }
  const { error, count } = await db.from("products").delete({ count: "exact" }).eq("id", Number(id));
  if (error) throw new Error(error.message);
  return (count || 0) > 0;
}

export async function getCategories() {
  const base = { cats: [...CATS], subcats: structuredClone(SUBCATS), hidden: [] };
  const db = getDb();
  if (!db) return getMem().categories || base;
  const { data } = await db.from("store_config").select("value").eq("key", "categories").maybeSingle();
  return data?.value || base;
}

export async function saveCategories(catData) {
  const db = requireAdminDb();
  if (!db) { getMem().categories = catData; return; }
  await db.from("store_config").upsert({ key: "categories", value: catData, updated_at: new Date().toISOString() }, { onConflict: "key" });
}

export async function getSettings() {
  const db = getDb();
  if (!db) return getMem().settings;
  const { data } = await db.from("store_config").select("value").eq("key", "settings").maybeSingle();
  return { ...DEFAULT_SETTINGS, ...(data?.value || {}) };
}

export async function getUiMode() {
  const db = getDb();
  if (!db) return getMem().uiMode === "modern" ? "modern" : "classic";
  const { data } = await db.from("store_config").select("value").eq("key", "ui_mode").maybeSingle();
  const val = typeof data?.value === "string" ? data.value : data?.value?.mode;
  return val === "modern" ? "modern" : "classic";
}

export async function saveUiMode(mode) {
  const safe = mode === "modern" ? "modern" : "classic";
  const db = getSupabaseAdmin();
  if (!db) {
    getMem().uiMode = safe;
    return safe;
  }
  const { error } = await db.from("store_config").upsert(
    { key: "ui_mode", value: { mode: safe }, updated_at: new Date().toISOString() },
    { onConflict: "key" }
  );
  if (error) throw new Error(error.message);
  return safe;
}

export async function saveSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  const db = requireAdminDb();
  if (!db) { getMem().settings = merged; return; }
  await db.from("store_config").upsert({ key: "settings", value: merged, updated_at: new Date().toISOString() }, { onConflict: "key" });
}

function mapDbOrder(row, itemsRows = [], histRows = []) {
  return {
    id: row.id,
    no: Number(row.no),
    uid: row.user_id || "",
    userEmail: row.user_email || row.email || "",
    name: row.name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    city: row.city || "",
    state: row.state || "",
    ship: row.ship_method,
    pay: row.pay_method,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount || 0),
    couponCode: row.coupon_code || "",
    deliveryFee: Number(row.delivery_fee || 0),
    total: Number(row.total),
    status: row.status,
    trackingNumber: row.tracking_number || "",
    carrier: row.carrier || "",
    refund: row.refund || null,
    returnRequest: row.return_request || null,
    createdAt: row.created_at,
    timeline: histRows.map(h => ({ status: h.status, trackingNumber: h.tracking_number || "", note: h.note || "", ts: h.created_at })),
    lines: itemsRows.map(l => ({
      id: Number(l.product_id),
      name: l.name,
      cat: l.cat || "",
      subcat: l.subcat || "",
      s: l.size,
      c: l.colour || "",
      n: Number(l.qty),
      price: Number(l.price)
    }))
  };
}

export async function getOrders(filterUserId = "", filterEmail = "", accessToken = "") {
  const db = getSupabaseAdmin() || (accessToken ? getSupabaseAnon(accessToken) : requireAdminDb());
  if (!db) {
    const all = getMem().orders;
    if (!filterUserId && !filterEmail) return all;
    return all.filter(o => o.uid === filterUserId || (filterEmail && o.userEmail?.toLowerCase() === filterEmail.toLowerCase()));
  }
  let q = db.from("orders").select("*, order_items(*), order_status_history(*)").order("created_at", { ascending: false });
  if (filterUserId && !filterEmail) q = q.eq("user_id", filterUserId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  let rows = data || [];
  if (filterUserId || filterEmail) {
    rows = rows.filter(r => r.user_id === filterUserId || (filterEmail && r.user_email?.toLowerCase() === filterEmail.toLowerCase()));
  }
  return rows.map(r => mapDbOrder(r, r.order_items || [], (r.order_status_history || []).sort((a, b) => new Date(a.created_at) - new Date(b.created_at))));
}

export async function quoteOrderTotals({ reqLines, shipIdx, couponCode = "" }) {
  const db = requireAdminDb();
  const settings = await getSettings();
  const shipList = shipOptionsFromSettings(settings);
  if (!Number.isInteger(shipIdx) || shipIdx < 0 || shipIdx >= shipList.length) {
    return { error: "Select a valid delivery method.", status: 400 };
  }
  if (!Array.isArray(reqLines) || !reqLines.length) {
    return { error: "Your bag is empty.", status: 400 };
  }
  const items = await getItems({ publishedOnly: true });

  let subtotal = 0;
  const orderLines = [];
  const stockUpdates = [];
  const reserved = new Map();

  for (const line of reqLines) {
    const prod = items.find(p => p.id == line.id);
    const sz = String(line.s || "");
    const colour = String(line.c || "").trim();
    const qty = Number(line.n);
    if (!prod || !Number.isInteger(qty) || qty < 1) {
      return { error: "Invalid bag item.", status: 400 };
    }
    const rKey = `${prod.id}|${sz}`;
    const avail = Number(prod.sizes?.[sz] || 0) - (reserved.get(rKey) || 0);
    if (avail < qty) {
      return { error: `Insufficient stock for ${prod.name} (${sz}).`, status: 409 };
    }
    reserved.set(rKey, (reserved.get(rKey) || 0) + qty);
    subtotal += Number(prod.price) * qty;
    orderLines.push({
      id: prod.id,
      name: prod.name,
      cat: prod.cat,
      subcat: prod.subcat || "",
      s: sz,
      c: colour,
      n: qty,
      price: Number(prod.price)
    });
    stockUpdates.push({ productId: prod.id, size: sz, qty });
  }

  let discountAmount = 0;
  let appliedCoupon = "";
  const coupons = await getCoupons();
  const cleanCode = String(couponCode || "").trim().toUpperCase();
  if (cleanCode) {
    const c = coupons.find(x => String(x.code || "").toUpperCase() === cleanCode);
    if (!c || !c.active) return { error: "Invalid or inactive coupon code.", status: 400 };
    if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) return { error: "This coupon code has expired.", status: 400 };
    if (subtotal < Number(c.minOrder || 0)) return { error: `Minimum order Rs ${c.minOrder} required.`, status: 400 };
    discountAmount = c.type === "percent" ? Math.round((subtotal * Number(c.value || 0)) / 100) : Math.round(Number(c.value || 0));
    if (c.type === "percent" && Number(c.maxDiscount || 0) > 0) discountAmount = Math.min(discountAmount, Number(c.maxDiscount));
    discountAmount = Math.max(0, Math.min(discountAmount, subtotal));
    appliedCoupon = c.code;
  }

  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const freeMin = Number(settings.freeShipMin ?? 1999);
  const deliveryFee = shipIdx === 0 && netSubtotal >= freeMin ? 0 : shipList[shipIdx][1];
  const total = netSubtotal + deliveryFee;

  return { db, settings, shipList, items, subtotal, discountAmount, appliedCoupon, coupons, deliveryFee, total, orderLines, stockUpdates };
}

export async function placeOrderInDb({ uid, userEmail, name, phone, email, address, city, state, shipIdx, pay, reqLines, couponCode, paymentId = "", razorpayOrderId = "" }) {
  const quoted = await quoteOrderTotals({ reqLines, shipIdx, couponCode });
  if (quoted.error) return quoted;
  const { db, shipList, items, subtotal, discountAmount, appliedCoupon, coupons, deliveryFee, total, orderLines, stockUpdates } = quoted;

  const orderNo = Date.now();
  const nowIso = new Date().toISOString();

  if (!db) {
    const mem = getMem();
    for (const su of stockUpdates) {
      const target = mem.items.find(x => x.id == su.productId);
      if (target?.sizes && target.sizes[su.size] !== undefined) {
        target.sizes[su.size] = Math.max(0, Number(target.sizes[su.size] || 0) - su.qty);
      }
    }
    if (appliedCoupon) {
      const c = mem.coupons.find(x => x.code === appliedCoupon);
      if (c) c.usedCount = Number(c.usedCount || 0) + 1;
    }
    const order = {
      no: orderNo, uid, userEmail, name, phone, email, address: shipIdx === 3 ? "Store pickup" : address,
      city, state, ship: shipList[shipIdx][0], pay, subtotal, discountAmount, couponCode: appliedCoupon,
      deliveryFee, total, status: "Placed", trackingNumber: "", carrier: "",
      timeline: [{ status: "Placed", ts: nowIso, note: "Order placed by customer" }],
      lines: orderLines, createdAt: nowIso
    };
    mem.orders.unshift(order);
    const pubItems = await getItems({ publishedOnly: true, publicView: true });
    return { order, items: pubItems };
  }

  const rollbackStock = async list => {
    for (const prev of list) {
      const { data: vr } = await db.from("variants").select("*").eq("product_id", prev.productId).eq("size", prev.size).limit(1).maybeSingle();
      if (vr) await db.from("variants").update({ stock: Number(vr.stock || 0) + prev.qty }).eq("id", vr.id);
    }
  };

  // Atomic stock decrement via SQL FOR UPDATE RPC (rolls back prior lines on failure)
  const decremented = [];
  for (const su of stockUpdates) {
    const { error: stErr } = await db.rpc("decrement_variant_stock", {
      p_product_id: su.productId,
      p_size: su.size,
      p_qty: su.qty
    });
    if (stErr) {
      await rollbackStock(decremented);
      return { error: "Stock changed while checking out. Please review your bag.", status: 409 };
    }
    decremented.push(su);
  }

  const { data: ordRow, error: oe } = await db.from("orders").insert({
    no: orderNo,
    user_id: uid || null,
    user_email: userEmail || email,
    name,
    phone,
    email,
    address: shipIdx === 3 ? "Store pickup" : address,
    city: city || "",
    state: state || "",
    ship_method: shipList[shipIdx][0],
    pay_method: paymentId ? `${pay} (${paymentId}${razorpayOrderId ? " · " + razorpayOrderId : ""})` : pay,
    subtotal,
    discount_amount: discountAmount,
    coupon_code: appliedCoupon,
    delivery_fee: deliveryFee,
    total,
    status: "Placed",
    created_at: nowIso,
    updated_at: nowIso
  }).select("*").single();
  if (oe) {
    await rollbackStock(decremented);
    throw new Error(oe.message);
  }

  if (appliedCoupon) {
    const c = coupons.find(x => x.code === appliedCoupon);
    await db.from("coupons").update({ used_count: Number(c?.usedCount || 0) + 1 }).eq("code", appliedCoupon);
  }

  const itemPayload = orderLines.map(l => ({
    order_id: ordRow.id,
    product_id: l.id,
    name: l.name,
    cat: l.cat,
    subcat: l.subcat,
    size: l.s,
    colour: l.c,
    qty: l.n,
    price: l.price
  }));
  await db.from("order_items").insert(itemPayload);
  await db.from("order_status_history").insert({
    order_id: ordRow.id,
    status: "Placed",
    note: "Order placed by customer",
    created_at: nowIso
  });

  const order = mapDbOrder(ordRow, itemPayload, [{ status: "Placed", note: "Order placed by customer", created_at: nowIso }]);
  const freshItems = await getItems({ publishedOnly: true, publicView: true });
  return { order, items: freshItems };
}

export async function updateOrderInDb(orderNo, patch) {
  const db = getSupabaseAdmin();
  const nowIso = new Date().toISOString();
  if (!db) {
    const mem = getMem();
    const o = mem.orders.find(x => String(x.no) === String(orderNo));
    if (!o) return null;
    const prevStatus = o.status;
    const nextSt = patch.status !== undefined ? patch.status : prevStatus;
    const restoresStock = s => s === "Cancelled" || s === "Returned";
    if (restoresStock(prevStatus) !== restoresStock(nextSt)) {
      const sign = restoresStock(nextSt) ? 1 : -1;
      for (const l of o.lines || []) {
        const target = mem.items.find(x => x.id == l.id);
        if (target?.sizes && target.sizes[l.s] !== undefined) {
          target.sizes[l.s] = Math.max(0, Number(target.sizes[l.s] || 0) + sign * Number(l.n || 0));
        }
      }
    }
    Object.assign(o, patch);
    if (patch.status) (o.timeline ||= []).push({ status: patch.status, trackingNumber: o.trackingNumber || "", note: patch.note || "", ts: nowIso });
    return { order: o, items: mem.items };
  }

  const { data: existing } = await db.from("orders").select("*, order_items(*)").eq("no", Number(orderNo)).maybeSingle();
  if (!existing) return null;

  const nextStatus = patch.status !== undefined ? patch.status : existing.status;
  const restoresStock = s => s === "Cancelled" || s === "Returned";
  if (restoresStock(existing.status) !== restoresStock(nextStatus)) {
    const deltaSign = restoresStock(nextStatus) ? 1 : -1;
    for (const l of existing.order_items || []) {
      const { data: vr } = await db.from("variants").select("*").eq("product_id", l.product_id).eq("size", l.size).limit(1).maybeSingle();
      if (vr) {
        await db.from("variants").update({ stock: Math.max(0, Number(vr.stock || 0) + deltaSign * Number(l.qty || 0)) }).eq("id", vr.id);
      }
    }
  }

  const upd = { updated_at: nowIso };
  if (patch.status !== undefined) upd.status = nextStatus;
  if (patch.trackingNumber !== undefined) upd.tracking_number = patch.trackingNumber;
  if (patch.carrier !== undefined) upd.carrier = patch.carrier;
  if (patch.refund !== undefined) upd.refund = patch.refund;
  if (patch.returnRequest !== undefined) upd.return_request = patch.returnRequest;

  const { error } = await db.from("orders").update(upd).eq("id", existing.id);
  if (error) throw new Error(error.message);

  if (patch.status !== undefined && (patch.status !== existing.status || patch.trackingNumber)) {
    await db.from("order_status_history").insert({
      order_id: existing.id,
      status: nextStatus,
      tracking_number: patch.trackingNumber ?? existing.tracking_number ?? "",
      note: patch.note || `Status: ${nextStatus}`,
      created_at: nowIso
    });
  }

  const { data: reloaded } = await db.from("orders").select("*, order_items(*), order_status_history(*)").eq("id", existing.id).single();
  const order = mapDbOrder(reloaded, reloaded.order_items || [], (reloaded.order_status_history || []).sort((a, b) => new Date(a.created_at) - new Date(b.created_at)));
  return { order };
}

export async function deleteOrderByNo(orderNo) {
  const db = requireAdminDb();
  if (!db) {
    const mem = getMem();
    const idx = mem.orders.findIndex(x => String(x.no) === String(orderNo));
    if (idx < 0) return false;
    mem.orders.splice(idx, 1);
    return true;
  }
  const { data: existing } = await db.from("orders").select("*, order_items(*)").eq("no", Number(orderNo)).maybeSingle();
  if (!existing) return false;
  if (existing.status !== "Cancelled" && existing.status !== "Returned") {
    for (const l of existing.order_items || []) {
      const { data: vr } = await db.from("variants").select("*").eq("product_id", l.product_id).eq("size", l.size).limit(1).maybeSingle();
      if (vr) {
        await db.from("variants").update({ stock: Number(vr.stock || 0) + Number(l.qty || 0) }).eq("id", vr.id);
      }
    }
  }
  const { error } = await db.from("orders").delete().eq("id", existing.id);
  if (error) throw new Error(error.message);
  return true;
}

export async function getSubscribers() {
  const db = getSupabaseAdmin();
  if (!db) return getMem().subscribers;
  const { data } = await db.from("subscribers").select("email").order("created_at", { ascending: false });
  return (data || []).map(r => r.email);
}

export async function addSubscriber(email) {
  const db = getDb();
  if (!db) {
    const subs = getMem().subscribers;
    if (!subs.includes(email)) subs.push(email);
    return;
  }
  await db.from("subscribers").upsert({ email }, { onConflict: "email" });
}

export async function removeSubscriber(email) {
  const db = getSupabaseAdmin();
  if (!db) {
    getMem().subscribers = getMem().subscribers.filter(e => e.toLowerCase() !== email.toLowerCase());
    return getMem().subscribers;
  }
  await db.from("subscribers").delete().eq("email", email.toLowerCase());
  return await getSubscribers();
}

export async function getReviews(productId = "") {
  const db = getDb();
  if (!db) {
    const all = getMem().reviews;
    return productId ? all.filter(r => String(r.productId) === String(productId)) : all;
  }
  let q = db.from("reviews").select("*").order("created_at", { ascending: false });
  if (productId) q = q.eq("product_id", Number(productId));
  const { data } = await q;
  return (data || []).map(r => ({
    id: r.id,
    productId: Number(r.product_id),
    uid: r.user_id || undefined,
    authorName: r.author_name,
    rating: Number(r.rating),
    title: r.title || "",
    comment: r.comment,
    fit: r.fit || "",
    verifiedBuyer: Boolean(r.verified_buyer),
    createdAt: r.created_at
  }));
}

export async function addReview(rev) {
  const db = getDb();
  if (!db) {
    getMem().reviews.unshift(rev);
    return rev;
  }
  const { data, error } = await db.from("reviews").insert({
    product_id: rev.productId,
    user_id: rev.uid || null,
    author_name: rev.authorName,
    rating: rev.rating,
    title: rev.title || "",
    comment: rev.comment,
    fit: rev.fit || "",
    verified_buyer: Boolean(rev.verifiedBuyer)
  }).select("*").single();
  if (error) throw new Error(error.message);
  return { ...rev, id: data.id, createdAt: data.created_at };
}

export async function deleteReviewById(id) {
  const db = getSupabaseAdmin();
  if (!db) {
    getMem().reviews = getMem().reviews.filter(r => String(r.id) !== String(id));
    return getMem().reviews;
  }
  await db.from("reviews").delete().eq("id", Number(id));
  return await getReviews();
}

export async function getProfiles() {
  const db = getSupabaseAdmin();
  if (!db) return getMem().profiles;
  const [{ data: profs }, { data: addrs }] = await Promise.all([
    db.from("profiles").select("*"),
    db.from("addresses").select("user_id")
  ]);
  const addrCount = {};
  for (const a of addrs || []) addrCount[a.user_id] = (addrCount[a.user_id] || 0) + 1;
  const out = {};
  for (const p of profs || []) {
    out[p.id] = {
      uid: p.id, email: p.email, name: p.name, phone: p.phone, photo: p.photo, role: p.role,
      prefs: p.prefs, savedBag: p.saved_bag || [],
      addresses: Array.from({ length: addrCount[p.id] || 0 }),
      createdAt: p.created_at, updatedAt: p.updated_at
    };
  }
  return out;
}

export async function getProfile(uid, accessToken = "") {
  const db = getSupabaseAdmin() || (accessToken ? getSupabaseAnon(accessToken) : requireAdminDb());
  if (!db) return getMem().profiles[uid] || null;
  const [{ data: p }, { data: addrs }, { data: wishes }] = await Promise.all([
    db.from("profiles").select("*").eq("id", uid).maybeSingle(),
    db.from("addresses").select("*").eq("user_id", uid).order("is_default", { ascending: false }),
    db.from("wishlists").select("product_id").eq("user_id", uid)
  ]);
  if (!p) return null;
  return {
    uid: p.id,
    email: p.email || "",
    name: p.name || "",
    phone: p.phone || "",
    photo: p.photo || "",
    role: p.role || "customer",
    prefs: p.prefs || { dropAlerts: true, orderUpdates: true, promoEmails: false },
    savedBag: p.saved_bag || [],
    addresses: (addrs || []).map(a => ({
      id: String(a.id),
      label: a.label,
      name: a.name,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: a.state,
      pin: a.pin,
      isDefault: Boolean(a.is_default)
    })),
    wishlist: (wishes || []).map(w => Number(w.product_id)),
    createdAt: p.created_at,
    updatedAt: p.updated_at
  };
}

export async function upsertProfile(uid, updater, accessToken = "") {
  const db = getSupabaseAdmin() || (accessToken ? getSupabaseAnon(accessToken) : requireAdminDb());
  const existing = await getProfile(uid, accessToken);
  const prev = existing || {
    uid, email: "", name: "", phone: "", photo: "", role: "customer",
    addresses: [], wishlist: [], savedBag: [],
    prefs: { dropAlerts: true, orderUpdates: true, promoEmails: false },
    createdAt: new Date().toISOString()
  };
  const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
  next.uid = uid;
  next.updatedAt = new Date().toISOString();

  if (!db) {
    getMem().profiles[uid] = next;
    return next;
  }

  await db.from("profiles").upsert({
    id: uid,
    email: next.email || "",
    name: next.name || "",
    phone: next.phone || "",
    photo: next.photo || "",
    prefs: next.prefs || { dropAlerts: true, orderUpdates: true, promoEmails: false },
    saved_bag: next.savedBag || [],
    updated_at: next.updatedAt
  }, { onConflict: "id" });

  // Sync wishlist table if changed
  if (Array.isArray(next.wishlist)) {
    await db.from("wishlists").delete().eq("user_id", uid);
    if (next.wishlist.length) {
      await db.from("wishlists").upsert(
        next.wishlist.map(pid => ({ user_id: uid, product_id: Number(pid) })),
        { onConflict: "user_id,product_id" }
      );
    }
  }

  return await getProfile(uid, accessToken);
}

export async function syncAddressesInDb(uid, addressAction, body, accessToken = "") {
  const db = getSupabaseAdmin() || (accessToken ? getSupabaseAnon(accessToken) : requireAdminDb());
  if (!db) {
    return await upsertProfile(uid, prev => {
      const addrs = Array.isArray(prev.addresses) ? [...prev.addresses] : [];
      if (addressAction === "delete") {
        return { ...prev, addresses: addrs.filter(a => String(a.id) !== String(body.addressId)) };
      }
      if (addressAction === "default") {
        return { ...prev, addresses: addrs.map(a => ({ ...a, isDefault: String(a.id) === String(body.addressId) })) };
      }
      if (addressAction === "upsert" && body.address) {
        const a = { ...body.address, id: body.address.id || String(Date.now()) };
        const base = a.isDefault ? addrs.map(x => ({ ...x, isDefault: false })) : addrs;
        const idx = base.findIndex(x => String(x.id) === String(a.id));
        if (idx >= 0) base[idx] = a; else base.push(a);
        return { ...prev, addresses: base };
      }
      return prev;
    }, "");
  }
  if (addressAction === "delete") {
    await db.from("addresses").delete().eq("id", Number(body.addressId)).eq("user_id", uid);
  } else if (addressAction === "default") {
    await db.from("addresses").update({ is_default: false }).eq("user_id", uid);
    await db.from("addresses").update({ is_default: true }).eq("id", Number(body.addressId)).eq("user_id", uid);
  } else if (addressAction === "upsert" && body.address) {
    const a = body.address;
    if (a.isDefault) await db.from("addresses").update({ is_default: false }).eq("user_id", uid);
    const payload = {
      user_id: uid,
      label: a.label || "Home",
      name: a.name || "",
      phone: a.phone || "",
      line1: a.line1,
      line2: a.line2 || "",
      city: a.city,
      state: a.state || "",
      pin: a.pin,
      is_default: Boolean(a.isDefault)
    };
    if (a.id && /^\d+$/.test(String(a.id))) {
      await db.from("addresses").update(payload).eq("id", Number(a.id)).eq("user_id", uid);
    } else {
      await db.from("addresses").insert(payload);
    }
  }
  return await getProfile(uid, accessToken);
}

export async function deleteCustomerData(uid, email, accessToken = "") {
  const db = getSupabaseAdmin() || (accessToken ? getSupabaseAnon(accessToken) : null);
  if (!db) {
    delete getMem().profiles[uid];
    if (email) getMem().subscribers = getMem().subscribers.filter(e => e.toLowerCase() !== email.toLowerCase());
    return;
  }
  const adm = getSupabaseAdmin();
  if (adm) {
    await adm.from("orders").update({
      user_id: null, user_email: "", name: "Deleted Customer", phone: "", email: "", address: "Removed on user request"
    }).eq("user_id", uid);
    await adm.from("reviews").update({ user_id: null, author_name: "Former Customer" }).eq("user_id", uid);
    if (email) await adm.from("subscribers").delete().eq("email", email.toLowerCase());
  }
  await db.from("profiles").delete().eq("id", uid);
}

export async function getCoupons() {
  const db = getSupabaseAdmin();
  if (!db) return getMem().coupons;
  const { data } = await db.from("coupons").select("*").order("created_at", { ascending: false });
  return (data || []).map(c => ({
    id: c.id, code: c.code, type: c.type, value: Number(c.value),
    minOrder: Number(c.min_order || 0), maxDiscount: Number(c.max_discount || 0),
    expiresAt: c.expires_at || "", active: Boolean(c.active), usedCount: Number(c.used_count || 0),
    createdAt: c.created_at
  }));
}

export async function createCouponInDb(c) {
  const db = getSupabaseAdmin();
  if (!db) { getMem().coupons.unshift(c); return c; }
  const { data, error } = await db.from("coupons").insert({
    code: c.code, type: c.type, value: c.value,
    min_order: c.minOrder || 0, max_discount: c.maxDiscount || 0,
    expires_at: c.expiresAt || null, active: c.active !== false
  }).select("*").single();
  if (error) throw new Error(error.message);
  return { ...c, id: data.id };
}

export async function toggleCouponInDb(id, active) {
  const db = getSupabaseAdmin();
  if (!db) {
    const c = getMem().coupons.find(x => String(x.id) === String(id));
    if (c) c.active = Boolean(active);
    return getMem().coupons;
  }
  await db.from("coupons").update({ active: Boolean(active) }).eq("id", Number(id));
  return await getCoupons();
}

export async function deleteCouponInDb(id) {
  const db = getSupabaseAdmin();
  if (!db) {
    getMem().coupons = getMem().coupons.filter(c => String(c.id) !== String(id));
    return getMem().coupons;
  }
  await db.from("coupons").delete().eq("id", Number(id));
  return await getCoupons();
}

export async function getBanners() {
  const db = getDb();
  if (!db) return getMem().banners;
  const { data } = await db.from("banners").select("*").order("id", { ascending: false });
  return data || [];
}

export async function createBannerInDb(b) {
  const db = getSupabaseAdmin();
  if (!db) { getMem().banners.unshift(b); return b; }
  const { data, error } = await db.from("banners").insert({
    slot: b.slot, title: b.title, subtitle: b.subtitle, link: b.link, cta: b.cta, active: b.active !== false
  }).select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function toggleBannerInDb(id, active) {
  const db = getSupabaseAdmin();
  if (!db) {
    const b = getMem().banners.find(x => String(x.id) === String(id));
    if (b) b.active = Boolean(active);
    return getMem().banners;
  }
  await db.from("banners").update({ active: Boolean(active) }).eq("id", Number(id));
  return await getBanners();
}

export async function deleteBannerInDb(id) {
  const db = getSupabaseAdmin();
  if (!db) {
    getMem().banners = getMem().banners.filter(b => String(b.id) !== String(id));
    return getMem().banners;
  }
  await db.from("banners").delete().eq("id", Number(id));
  return await getBanners();
}

export async function getAuditLogs() {
  const db = getSupabaseAdmin();
  if (!db) return getMem().audit;
  const { data } = await db.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200);
  return (data || []).map(a => ({ id: a.id, ts: a.created_at, actor: a.actor, action: a.action, target: a.target, summary: a.summary }));
}

export async function getContactMessages() {
  const db = requireAdminDb();
  if (!db) return getMem().contactMessages || [];
  const { data, error } = await db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createContactMessage({ name, email, phone = "", message }) {
  const db = requireAdminDb();
  const row = {
    name: String(name || "").trim().slice(0, 80),
    email: String(email || "").trim().slice(0, 120),
    phone: String(phone || "").trim().slice(0, 20),
    message: String(message || "").trim().slice(0, 2000),
    status: "open"
  };
  if (!db) {
    const rec = { id: Date.now(), ...row, created_at: new Date().toISOString() };
    (getMem().contactMessages ||= []).unshift(rec);
    return rec;
  }
  const { data, error } = await db.from("contact_messages").insert(row).select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateContactMessageStatus(id, status) {
  const db = requireAdminDb();
  const clean = status === "resolved" ? "resolved" : "open";
  if (!db) {
    const list = getMem().contactMessages ||= [];
    const hit = list.find(m => String(m.id) === String(id));
    if (hit) hit.status = clean;
    return list;
  }
  const { error } = await db.from("contact_messages").update({ status: clean, updated_at: new Date().toISOString() }).eq("id", Number(id));
  if (error) throw new Error(error.message);
  return await getContactMessages();
}

export async function deleteContactMessage(id) {
  const db = requireAdminDb();
  if (!db) {
    getMem().contactMessages = (getMem().contactMessages || []).filter(m => String(m.id) !== String(id));
    return getMem().contactMessages;
  }
  const { error } = await db.from("contact_messages").delete().eq("id", Number(id));
  if (error) throw new Error(error.message);
  return await getContactMessages();
}

export async function appendAudit(actor, action, target = "", summary = "") {
  const entry = { actor: String(actor || "admin"), action: String(action || ""), target: String(target || ""), summary: String(summary || "").slice(0, 240) };
  const db = getSupabaseAdmin();
  if (!db) {
    const rec = { id: Date.now(), ts: new Date().toISOString(), ...entry };
    getMem().audit.unshift(rec);
    return rec;
  }
  const { data } = await db.from("audit_logs").insert(entry).select("*").single();
  return data || entry;
}

// ---- CUSTOMER <-> ADMIN SUPPORT CHAT (stored in store_config as chat:<uid>) ----
const CHAT_PREFIX = "chat:";
const chatMem = () => {
  const m = getMem();
  if (!m.chats) m.chats = {};
  return m.chats;
};

function normalizeThread(uid, raw = {}) {
  return {
    uid: String(uid),
    customerName: String(raw.customerName || "Customer").slice(0, 80),
    customerEmail: String(raw.customerEmail || "").slice(0, 120),
    messages: Array.isArray(raw.messages) ? raw.messages.slice(-200) : [],
    unreadByAdmin: Number(raw.unreadByAdmin || 0),
    unreadByCustomer: Number(raw.unreadByCustomer || 0),
    updatedAt: raw.updatedAt || ""
  };
}

export async function getChatThread(uid) {
  const safeUid = String(uid || "").trim();
  if (!safeUid) return null;
  const db = getSupabaseAdmin();
  if (!db) {
    return chatMem()[safeUid] ? normalizeThread(safeUid, chatMem()[safeUid]) : normalizeThread(safeUid);
  }
  const { data } = await db.from("store_config").select("value").eq("key", `${CHAT_PREFIX}${safeUid}`).maybeSingle();
  return data?.value ? normalizeThread(safeUid, data.value) : normalizeThread(safeUid);
}

export async function listChatThreads() {
  const db = getSupabaseAdmin();
  if (!db) {
    return Object.entries(chatMem())
      .map(([uid, val]) => normalizeThread(uid, val))
      .filter(t => t.messages.length > 0)
      .sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
  }
  const { data } = await db.from("store_config").select("key,value,updated_at").like("key", `${CHAT_PREFIX}%`);
  return (data || [])
    .map(r => normalizeThread(r.key.slice(CHAT_PREFIX.length), r.value || {}))
    .filter(t => t.messages.length > 0)
    .sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
}

export async function appendChatMessage({ uid, customerName = "", customerEmail = "", senderRole = "customer", senderName = "", text = "" }) {
  const safeUid = String(uid || "").trim();
  const cleanText = String(text || "").trim().slice(0, 1000);
  if (!safeUid || !cleanText) return null;
  const cur = await getChatThread(safeUid);
  const nowIso = new Date().toISOString();
  const msg = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sender: senderRole === "admin" ? "admin" : "customer",
    senderName: String(senderName || (senderRole === "admin" ? "ZINABAR Owner" : (customerName || cur.customerName || "Customer"))).slice(0, 80),
    text: cleanText,
    ts: nowIso
  };
  const next = {
    uid: safeUid,
    customerName: customerName ? String(customerName).slice(0, 80) : cur.customerName,
    customerEmail: customerEmail ? String(customerEmail).slice(0, 120) : cur.customerEmail,
    messages: [...cur.messages, msg].slice(-200),
    unreadByAdmin: senderRole === "admin" ? 0 : (cur.unreadByAdmin + 1),
    unreadByCustomer: senderRole === "admin" ? (cur.unreadByCustomer + 1) : 0,
    updatedAt: nowIso
  };
  const db = getSupabaseAdmin();
  if (!db) {
    chatMem()[safeUid] = next;
    return next;
  }
  await db.from("store_config").upsert(
    { key: `${CHAT_PREFIX}${safeUid}`, value: next, updated_at: nowIso },
    { onConflict: "key" }
  );
  return next;
}

export async function markChatRead(uid, role = "customer") {
  const safeUid = String(uid || "").trim();
  if (!safeUid) return null;
  const cur = await getChatThread(safeUid);
  if (!cur || !cur.messages.length) return cur;
  const needUpdate = role === "admin" ? cur.unreadByAdmin > 0 : cur.unreadByCustomer > 0;
  if (!needUpdate) return cur;
  const next = {
    ...cur,
    unreadByAdmin: role === "admin" ? 0 : cur.unreadByAdmin,
    unreadByCustomer: role === "admin" ? cur.unreadByCustomer : 0
  };
  const db = getSupabaseAdmin();
  if (!db) {
    chatMem()[safeUid] = next;
    return next;
  }
  await db.from("store_config").upsert(
    { key: `${CHAT_PREFIX}${safeUid}`, value: next, updated_at: new Date().toISOString() },
    { onConflict: "key" }
  );
  return next;
}

export async function recordEvent(ev) {
  const db = getDb();
  if (!db) {
    const mem = getMem();
    const rec = { id: Date.now() + Math.random(), ...ev, created_at: new Date().toISOString() };
    mem.events.unshift(rec);
    return rec;
  }
  const { error } = await db.from("events").insert({
    type: ev.type,
    session_id: ev.session_id,
    user_id: ev.user_id || null,
    user_name: ev.user_name || "Guest",
    product_id: ev.product_id || null,
    product_name: ev.product_name || "",
    cat: ev.cat || "",
    subcat: ev.subcat || "",
    page: ev.page || "/",
    value: Number(ev.value || 0),
    qty: Number(ev.qty || 1),
    city: ev.city || "",
    state: ev.state || "",
    device: ev.device || "Desktop",
    cart: Array.isArray(ev.cart) ? ev.cart : []
  });
  if (error) throw new Error(error.message);

  return ev;
}

export async function getSimpleAnalytics(range = "7d") {
  const db = getSupabaseAdmin();
  const now = new Date();
  const startToday = new Date(now); startToday.setHours(0, 0, 0, 0);
  const days = range === "today" ? 1 : range === "30d" ? 30 : 7;
  const startRange = range === "today" ? startToday : new Date(now.getTime() - days * 86400000);
  const start30 = new Date(now.getTime() - 30 * 86400000);
  const fiveMinAgo = now.getTime() - 5 * 60 * 1000;

  let events = [];
  let orders = [];
  let profiles = [];
  if (!db) {
    events = getMem().events;
    orders = getMem().orders;
    profiles = Object.values(getMem().profiles || {});
  } else {
    const [{ data: evRows }, { data: ordRows }, { data: profRows }] = await Promise.all([
      db.from("events").select("*").gte("created_at", start30.toISOString()).order("created_at", { ascending: false }).limit(5000),
      db.from("orders").select("*, order_items(*)").gte("created_at", start30.toISOString()).order("created_at", { ascending: false }),
      db.from("profiles").select("id,email,name,role,created_at,updated_at").order("updated_at", { ascending: false }).limit(100)
    ]);
    events = evRows || [];
    orders = (ordRows || []).map(r => mapDbOrder(r, r.order_items || [], []));
    profiles = profRows || [];
  }

  // 1. 4 Number Cards & Live Visitors/Carts in last 5 minutes
  const activeSessions = new Set();
  const latestCartBySession = new Map();
  const liveMap = new Map();
  for (const e of events) {
    const ts = Date.parse(e.created_at);
    if (ts >= fiveMinAgo) {
      activeSessions.add(e.session_id);
      if (!latestCartBySession.has(e.session_id)) {
        latestCartBySession.set(e.session_id, Array.isArray(e.cart) ? e.cart : []);
      }
      if (!liveMap.has(e.session_id)) {
        const cArr = Array.isArray(e.cart) ? e.cart : [];
        liveMap.set(e.session_id, {
          sessionId: e.session_id,
          user: e.user_name || "Guest",
          page: e.page || "/",
          device: e.device || "Desktop",
          location: [e.city, e.state].filter(Boolean).join(", "),
          cartItems: cArr.reduce((s, c) => s + Number(c.n || c.qty || 1), 0),
          cartValue: cArr.reduce((s, c) => s + Number(c.price || 0) * Number(c.n || c.qty || 1), 0),
          cartSummary: cArr.map(c => `${c.name || "Item"} (${c.s || ""}) × ${c.n || 1}`).join(", "),
          lastSeen: e.created_at
        });
      }
    }
  }
  const liveVisitors = [...liveMap.values()];
  const activeCarts = liveVisitors.filter(v => v.cartItems > 0);
  let itemsInCartsNow = 0;
  for (const cart of latestCartBySession.values()) {
    itemsInCartsNow += cart.reduce((s, c) => s + Number(c.n || c.qty || 1), 0);
  }

  const validOrders = orders.filter(o => o.status !== "Cancelled");
  const todayOrders = validOrders.filter(o => Date.parse(o.createdAt || o.created_at) >= startToday.getTime());
  const ordersToday = todayOrders.length;
  const revenueToday = todayOrders.reduce((s, o) => s + Number(o.total || 0), 0);

  // 2. Daily line chart series (7-day and 30-day)
  const buildSeries = numDays => {
    const buckets = new Map();
    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
      buckets.set(d, { date: d, revenue: 0, orders: 0 });
    }
    for (const o of validOrders) {
      const d = new Date(o.createdAt || o.created_at).toISOString().slice(0, 10);
      if (buckets.has(d)) {
        buckets.get(d).revenue += Number(o.total || 0);
        buckets.get(d).orders += 1;
      }
    }
    return [...buckets.values()];
  };

  // Filter by requested range (Today, 7d, 30d) for feed, top 5, funnel, state list
  const evInRange = events.filter(e => Date.parse(e.created_at) >= startRange.getTime());
  const ordInRange = validOrders.filter(o => Date.parse(o.createdAt || o.created_at) >= startRange.getTime());

  // 3. Latest 50 non-heartbeat events
  const feed = events.filter(e => e.type !== "heartbeat").slice(0, 50).map(e => ({
    id: e.id,
    type: e.type,
    session_id: e.session_id,
    user_id: e.user_id,
    user_name: e.user_name || "Guest",
    product_id: e.product_id,
    product_name: e.product_name || "",
    page: e.page || "/",
    value: Number(e.value || 0),
    city: e.city || "",
    state: e.state || "",
    device: e.device || "Desktop",
    created_at: e.created_at
  }));

  // 4. Top 5 products by views and orders
  const prodStats = new Map();
  for (const e of evInRange) {
    if (e.type === "product_view" && e.product_name) {
      const k = e.product_name;
      const cur = prodStats.get(k) || { name: k, views: 0, orders: 0, revenue: 0 };
      cur.views += 1;
      prodStats.set(k, cur);
    }
  }
  for (const o of ordInRange) {
    for (const l of o.lines || []) {
      const k = l.name || ("#" + l.id);
      const cur = prodStats.get(k) || { name: k, views: 0, orders: 0, revenue: 0 };
      cur.orders += Number(l.n || 1);
      cur.revenue += Number(l.price || 0) * Number(l.n || 1);
      prodStats.set(k, cur);
    }
  }
  const topProducts = [...prodStats.values()]
    .sort((a, b) => (b.orders * 10 + b.views) - (a.orders * 10 + a.views))
    .slice(0, 5);

  // 5. Simple 5-step Funnel
  const uniq = type => new Set(evInRange.filter(e => e.type === type).map(e => e.session_id)).size;
  const funnel = [
    { stage: "Visited", count: uniq("page_view") },
    { stage: "Viewed product", count: uniq("product_view") },
    { stage: "Added to cart", count: uniq("add_to_cart") },
    { stage: "Checkout", count: uniq("begin_checkout") },
    { stage: "Purchased", count: Math.max(ordInRange.length, uniq("purchase")) }
  ];

  // 5b. Intro page funnel (consent-gated events)
  const introFunnel = [
    { stage: "Intro view", count: uniq("intro_view") },
    { stage: "Latest drop click", count: uniq("intro_enter") },
    { stage: "Skip click", count: uniq("intro_skip") },
    { stage: "Mood tile click", count: uniq("intro_mood_click") },
    { stage: "Drop signup", count: uniq("intro_drop_signup") }
  ];

  // 6. State-wise orders list
  const stMap = new Map();
  for (const o of ordInRange) {
    const st = (o.state || o.city || "Other / Unknown").trim();
    const cur = stMap.get(st) || { state: st, orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += Number(o.total || 0);
    stMap.set(st, cur);
  }
  const stateOrders = [...stMap.values()].sort((a, b) => b.orders - a.orders || b.revenue - a.revenue);

  // 7. Who logged in (accounts synced in profiles + login events)
  const loginEvents = evInRange.filter(e => e.type === "login").map(e => ({
    name: e.user_name || "Customer",
    email: "",
    role: "login_event",
    device: e.device || "Desktop",
    location: [e.city, e.state].filter(Boolean).join(", "),
    ts: e.created_at
  }));
  const accountLogins = (profiles || []).map(p => ({
    name: p.name || (p.email ? p.email.split("@")[0] : "Customer"),
    email: p.email || "",
    role: p.role || "customer",
    device: "Google / Email Auth",
    location: "",
    ts: p.updated_at || p.created_at
  }));
  const logins = [...accountLogins, ...loginEvents]
    .sort((a, b) => Date.parse(b.ts || 0) - Date.parse(a.ts || 0))
    .slice(0, 50);

  // 8. Who bought what (orders + exact purchased items breakdown)
  const purchases = orders.slice(0, 50).map(o => ({
    no: o.no,
    name: o.name || "Customer",
    email: o.userEmail || o.email || "",
    phone: o.phone || "",
    location: [o.city, o.state].filter(Boolean).join(", "),
    itemsText: (o.lines || []).map(l => `${l.name}${l.c ? " (" + l.c + ")" : ""} [${l.s}] × ${l.n}`).join(", "),
    total: Number(o.total || 0),
    pay: o.pay || "",
    status: o.status || "Placed",
    ts: o.createdAt
  }));

  return {
    range,
    kpis: {
      visitorsNow: activeSessions.size,
      ordersToday,
      revenueToday,
      itemsInCartsNow
    },
    series7: buildSeries(7),
    series30: buildSeries(30),
    feed,
    topProducts,
    funnel,
    introFunnel,
    stateOrders,
    liveVisitors,
    activeCarts,
    logins,
    purchases,
    csvEvents: evInRange.filter(e => e.type !== "heartbeat").slice(0, 1000)
  };
}

export async function getLaunchChecklist() {
  const [items, settings, orders] = await Promise.all([getItems(), getSettings(), getOrders().catch(() => [])]);
  const published = items.filter(p => p.status === "published");
  const validProducts = published.filter(p => {
    const stock = Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);
    const hasRealImg = (p.imgs || []).some(u => typeof u === "string" && (u.startsWith("https://") || u.startsWith("data:image/") || u.startsWith("/storage/")));
    return stock > 0 && p.price > 0 && p.mrp >= p.price && hasRealImg;
  });
  const missingFields = [];
  if (!settings.storeName?.trim()) missingFields.push("Business name");
  if (!settings.supportPhone?.trim()) missingFields.push("Phone");
  if (!settings.supportEmail?.trim()) missingFields.push("Email");
  if (!settings.businessAddress?.trim()) missingFields.push("Business address");
  if (!Number.isFinite(Number(settings.freeShipMin))) missingFields.push("Free delivery threshold");
  if (!Number.isFinite(Number(settings.returnWindowDays)) || Number(settings.returnWindowDays) < 1) missingFields.push("Return window");

  const rzpKey = (process.env.RAZORPAY_KEY_ID || "").trim();
  const rzpSec = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  const livePaymentReady = Boolean(rzpKey && rzpSec && rzpKey.startsWith("rzp_live_"));
  const hasTestOrder = orders.length > 0;
  const hasRefundedOrder = orders.some(o => o.refund?.status === "Processed" || o.status === "Returned" || o.status === "Cancelled");
  const adminEmailSet = Boolean((process.env.ADMIN_EMAIL || "").trim());

  return {
    items: [
      {
        id: "products",
        label: "At least 1 published product with real photos, price & stock",
        done: validProducts.length > 0,
        detail: validProducts.length > 0 ? `${validProducts.length} ready product(s)` : `${published.length} published (add real photos & stock > 0)`
      },
      {
        id: "settings",
        label: "Business details & policies filled in",
        done: missingFields.length === 0,
        detail: missingFields.length === 0 ? "All required fields completed" : "Missing: " + missingFields.join(", ")
      },
      {
        id: "payment",
        label: "Live Razorpay keys set, test order placed & refunded",
        done: livePaymentReady && hasTestOrder && hasRefundedOrder,
        detail: `Keys: ${livePaymentReady ? "Live" : "Test/Unset"} · Orders: ${orders.length} · Refunded: ${hasRefundedOrder ? "Yes" : "No"}`
      },
      {
        id: "admin_auth",
        label: "Admin login restricted to your ADMIN_EMAIL",
        done: adminEmailSet,
        detail: adminEmailSet ? "Server ADMIN_EMAIL check active" : "Set ADMIN_EMAIL in Vercel"
      },
      {
        id: "consent",
        label: "Analytics consent banner enabled",
        done: true,
        detail: "Visitors only tracked after clicking Accept analytics"
      },
      {
        id: "sitemap",
        label: "Sitemap (/sitemap.xml) & page titles use real published products",
        done: published.length > 0,
        detail: `/sitemap.xml serving ${published.length} live product URL(s)`
      }
    ],
    missingSettings: missingFields,
    serviceRoleReady: !isSupabaseConfigured() || hasServiceRole(),
    emailReady: Boolean((process.env.RESEND_API_KEY || "").trim())
  };
}

export async function pruneOldEvents() {
  const db = getSupabaseAdmin();
  if (!db) {
    const mem = getMem();
    const before = mem.events.length;
    const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
    mem.events = mem.events.filter(e => Date.parse(e.created_at) >= cutoff);
    return { deletedEvents: before - mem.events.length, storage: "memory" };
  }
  const { data, error } = await db.rpc("prune_old_events");
  if (error) throw new Error(error.message);
  await db.from("rate_limits").delete().lt("reset_at", new Date().toISOString());
  return { deletedEvents: Number(data || 0), storage: "supabase" };
}
