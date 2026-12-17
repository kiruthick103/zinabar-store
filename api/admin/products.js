import { enforceRateLimit, getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import {
  appendAudit,
  deleteProductById,
  getCategories,
  getItems,
  uploadProductImageInDb,
  upsertProductInDb
} from "../../lib/store.js";

function sanitizeColors(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 6)
    .map(c => ({
      name: String(c?.name || "").trim().slice(0, 24),
      hex: /^#[0-9a-fA-F]{3,6}$/.test(String(c?.hex || "").trim()) ? String(c.hex).trim() : "#141414"
    }))
    .filter(c => c.name);
}

function sanitizeProduct(body, existing, validCats, validSubcats) {
  const name = String(body.name || "").trim();
  const cat = String(body.cat || "");
  const allowedSubs = validSubcats[cat] || [];
  let subcat = String(body.subcat || existing?.subcat || "").trim();
  if (!subcat || (allowedSubs.length && !allowedSubs.includes(subcat))) subcat = allowedSubs[0] || subcat || "";
  const mrp = Number(body.mrp);
  const price = Number(body.price);
  const audience = ["Men", "Women", "Unisex", "Kids"].includes(body.audience) ? body.audience : "Unisex";
  if (name.length < 2) return { error: "Product name is required." };
  if (!validCats.includes(cat)) return { error: `Select a valid category (got ${cat || "empty"}).`} ;
  if (!Number.isFinite(mrp) || mrp < 1) return { error: "Enter a valid MRP." };
  if (!Number.isFinite(price) || price < 1 || price > mrp) return { error: "Selling price must be between Rs 1 and MRP." };
  const sizes = {};
  if (body.sizes && typeof body.sizes === "object" && !Array.isArray(body.sizes)) {
    for (const [k, v] of Object.entries(body.sizes)) {
      const sz = String(k).trim();
      const qty = Number(v);
      if (!/^[A-Za-z0-9 ]{1,8}$/.test(sz) || !Number.isInteger(qty) || qty < 0 || qty > 9999) return { error: "Invalid size/stock entry." };
      sizes[sz] = qty;
    }
  }
  if (!Object.keys(sizes).length) return { error: "Provide at least one size and stock count." };
  const rawImgs = Array.isArray(body.imgs) ? body.imgs.slice(0, 6) : (existing?.imgs || []);
  const imgs = rawImgs.filter(u =>
    typeof u === "string" &&
    (u.startsWith("https://") || u.startsWith("data:image/") || u.startsWith("/"))
  );
  const colors = sanitizeColors(body.colors ?? existing?.colors);
  const costRaw = Number(body.costPrice);
  const costPrice = Number.isFinite(costRaw) && costRaw >= 0 ? Math.round(costRaw) : (existing?.costPrice || 0);
  return {
    product: {
      id: existing?.id || undefined,
      sku: String(body.sku || existing?.sku || "").trim().slice(0, 40),
      brand: String(body.brand || existing?.brand || "ZINABAR Surplus").trim().slice(0, 60),
      name,
      cat,
      subcat,
      audience,
      mrp: Math.round(mrp),
      price: Math.round(price),
      costPrice,
      taxNote: String(body.taxNote || existing?.taxNote || "Inclusive of all taxes").trim().slice(0, 80),
      badge: String(body.badge || "").trim().slice(0, 30),
      colors: colors.length ? colors : [{ name: "Black", hex: "#141414" }],
      sizes,
      imgs,
      fallback: existing?.fallback || `collections/${cat.toLowerCase().replace(/\s+/g, "-")}.jpg`,
      desc: String(body.desc || "").trim().slice(0, 1500),
      fabric: String(body.fabric || "").trim().slice(0, 240),
      fit: String(body.fit || existing?.fit || "").trim().slice(0, 100),
      care: String(body.care || existing?.care || "").trim().slice(0, 200),
      status: body.status === "published" ? "published" : (body.status === "draft" ? "draft" : (existing?.status || "draft")),
      measurements: Array.isArray(body.measurements) ? body.measurements.slice(0, 12).map(r => ({
        size: String(r?.size || "").trim().slice(0, 20),
        chest: String(r?.chest || "").trim().slice(0, 20),
        waist: String(r?.waist || "").trim().slice(0, 20),
        length: String(r?.length || "").trim().slice(0, 20)
      })).filter(r => r.size) : (existing?.measurements || []),
      lowStockThreshold: Number.isFinite(Number(body.lowStockThreshold)) ? Math.max(0, Math.min(50, Math.round(Number(body.lowStockThreshold)))) : (existing?.lowStockThreshold ?? 3),
      drop: Boolean(body.drop),
      trend: Boolean(body.trend),
      demo: false
    }
  };
}

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const items = await getItems();
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-products", 90, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const url = new URL(request.url);

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (url.searchParams.get("upload") === "1") {
    try {
      const publicUrl = await uploadProductImageInDb(body.dataUrl, body.filename || "product.jpg");
      return Response.json({ url: publicUrl }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      return Response.json({ error: err.message || "Image upload failed" }, { status: 400 });
    }
  }

  if (url.searchParams.get("duplicate")) {
    const srcId = Number(url.searchParams.get("duplicate"));
    const items = await getItems();
    const src = items.find(p => p.id == srcId);
    if (!src) return Response.json({ error: "Source product not found" }, { status: 404 });
    const clone = {
      ...src,
      id: undefined,
      name: src.name + " (Copy)",
      sku: src.sku ? src.sku + "-COPY" : "",
      status: "draft"
    };
    const saved = await upsertProductInDb(clone);
    await appendAudit(admin?.email, "duplicate_product", String(saved.id), `Duplicated #${srcId} as #${saved.id}`);
    return Response.json({ product: saved, items: await getItems() }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }
  const { cats, subcats } = await getCategories();

  if (url.searchParams.get("bulk") === "1" && Array.isArray(body.products)) {
    if (!body.products.length || body.products.length > 200) {
      return Response.json({ error: "Bulk upload accepts 1 to 200 products at a time." }, { status: 400 });
    }
    const created = [];
    const errors = [];
    for (let idx = 0; idx < body.products.length; idx++) {
      const { product, error } = sanitizeProduct(body.products[idx], null, cats, subcats);
      if (error) errors.push(`Row ${idx + 1}: ${error}`);
      else created.push(await upsertProductInDb(product));
    }
    if (created.length) await appendAudit(admin?.email, "bulk_upload_products", `${created.length} items`, `Bulk uploaded ${created.length} product(s)`);
    return Response.json({ createdCount: created.length, errors, items: await getItems() }, { status: created.length ? 201 : 400, headers: { "Cache-Control": "no-store" } });
  }

  const { product, error } = sanitizeProduct(body, null, cats, subcats);
  if (error) return Response.json({ error }, { status: 400 });
  const saved = await upsertProductInDb(product);
  await appendAudit(admin?.email, "create_product", String(saved.id), `Added ${saved.name} (${saved.cat} / ${saved.subcat})`);
  return Response.json({ product: saved, items: await getItems() }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-products", 90, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const [items, { cats, subcats }] = await Promise.all([getItems(), getCategories()]);
  const existing = items.find(p => p.id == body.id);
  if (!existing) return Response.json({ error: "Product not found" }, { status: 404 });
  const { product, error } = sanitizeProduct(body, existing, cats, subcats);
  if (error) return Response.json({ error }, { status: 400 });
  const saved = await upsertProductInDb(product);
  await appendAudit(admin?.email, "update_product", String(saved.id), `Updated ${saved.name} (${saved.status})`);
  return Response.json({ product: saved, items: await getItems() }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-products", 90, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const items = await getItems();
  const existing = items.find(p => p.id == body.id);
  if (!existing) return Response.json({ error: "Product not found" }, { status: 404 });
  const nextStatus = body.status === "published" ? "published" : "draft";
  const saved = await upsertProductInDb({ ...existing, status: nextStatus });
  await appendAudit(admin?.email, "set_product_status", String(saved.id), `${saved.name} -> ${nextStatus}`);
  return Response.json({ product: saved, items: await getItems() }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-products", 90, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return Response.json({ error: "Missing product id" }, { status: 400 });
  const ok = await deleteProductById(id);
  if (!ok) return Response.json({ error: "Product not found" }, { status: 404 });
  await appendAudit(admin?.email, "delete_product", id, `Deleted product #${id}`);
  return Response.json({ items: await getItems() }, { headers: { "Cache-Control": "no-store" } });
}
