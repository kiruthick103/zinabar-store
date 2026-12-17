import { getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import { appendAudit, DEFAULT_ITEMS, getCategories, getItems, saveItems } from "../../lib/store.js";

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
  if (!subcat || (allowedSubs.length && !allowedSubs.includes(subcat))) {
    subcat = allowedSubs[0] || subcat || "";
  }
  const mrp = Number(body.mrp);
  const price = Number(body.price);
  const audience = ["Men", "Women", "Unisex", "Kids"].includes(body.audience) ? body.audience : "Unisex";
  if (name.length < 2) return { error: "Product name is required." };
  if (!validCats.includes(cat)) return { error: `Select a valid category (got ${cat || "empty"}).`} ;
  if (!Number.isFinite(mrp) || mrp < 1) return { error: "Enter a valid MRP." };
  if (!Number.isFinite(price) || price < 1 || price > mrp) {
    return { error: "Selling price must be between ₹1 and MRP." };
  }
  const sizes = {};
  if (body.sizes && typeof body.sizes === "object" && !Array.isArray(body.sizes)) {
    for (const [k, v] of Object.entries(body.sizes)) {
      const sz = String(k).trim();
      const qty = Number(v);
      if (!/^[A-Za-z0-9 ]{1,8}$/.test(sz) || !Number.isInteger(qty) || qty < 0 || qty > 9999) {
        return { error: "Invalid size/stock entry." };
      }
      sizes[sz] = qty;
    }
  }
  if (!Object.keys(sizes).length) return { error: "Provide at least one size and stock count." };
  const rawImgs = Array.isArray(body.imgs) ? body.imgs.slice(0, 6) : (existing?.imgs || []);
  const imgs = rawImgs.filter(u =>
    typeof u === "string" &&
    (u.startsWith("collections/") || u.startsWith("/collections/") || u.startsWith("products/") || u.startsWith("/products/") || u.startsWith("https://") || u.startsWith("data:image/"))
  );
  const colors = sanitizeColors(body.colors ?? existing?.colors);
  const costRaw = Number(body.costPrice);
  const costPrice = Number.isFinite(costRaw) && costRaw >= 0 ? Math.round(costRaw) : (existing?.costPrice || 0);
  return {
    product: {
      id: existing?.id || Date.now() + Math.floor(Math.random() * 1000),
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
      drop: Boolean(body.drop),
      trend: Boolean(body.trend),
      demo: Boolean(body.demo)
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
  const admin = getAdminIdentity(request);
  const url = new URL(request.url);

  if (url.searchParams.get("resetDemo") === "1") {
    const items = await getItems();
    const live = items.filter(p => !p.demo);
    const merged = [...live, ...structuredClone(DEFAULT_ITEMS)];
    await saveItems(merged);
    await appendAudit(admin?.email, "restore_demo_catalog", "", "Restored demo catalog items");
    return Response.json({ items: merged }, { headers: { "Cache-Control": "no-store" } });
  }

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const { cats, subcats } = await getCategories();

  if (url.searchParams.get("bulk") === "1" && Array.isArray(body.products)) {
    if (!body.products.length || body.products.length > 200) {
      return Response.json({ error: "Bulk upload accepts 1 to 200 products at a time." }, { status: 400 });
    }
    const items = await getItems();
    const created = [];
    const errors = [];
    body.products.forEach((raw, idx) => {
      const { product, error } = sanitizeProduct(raw, null, cats, subcats);
      if (error) errors.push(`Row ${idx + 1}: ${error}`);
      else {
        items.push(product);
        created.push(product);
      }
    });
    if (created.length) {
      await saveItems(items);
      await appendAudit(admin?.email, "bulk_upload_products", `${created.length} items`, `Bulk uploaded ${created.length} product(s)`);
    }
    return Response.json({ createdCount: created.length, errors, items }, { status: created.length ? 201 : 400, headers: { "Cache-Control": "no-store" } });
  }

  const { product, error } = sanitizeProduct(body, null, cats, subcats);
  if (error) return Response.json({ error }, { status: 400 });
  const items = await getItems();
  items.push(product);
  await saveItems(items);
  await appendAudit(admin?.email, "create_product", String(product.id), `Added ${product.name} (${product.cat} / ${product.subcat})`);
  return Response.json({ product, items }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const [items, { cats, subcats }] = await Promise.all([getItems(), getCategories()]);
  const idx = items.findIndex(p => p.id == body.id);
  if (idx === -1) return Response.json({ error: "Product not found" }, { status: 404 });
  const { product, error } = sanitizeProduct(body, items[idx], cats, subcats);
  if (error) return Response.json({ error }, { status: 400 });
  items[idx] = product;
  await saveItems(items);
  await appendAudit(admin?.email, "update_product", String(product.id), `Updated ${product.name} (Rs ${product.price})`);
  return Response.json({ product, items }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  const url = new URL(request.url);
  if (url.searchParams.get("demo") === "1") {
    const items = await getItems();
    const next = items.filter(p => !p.demo);
    await saveItems(next);
    await appendAudit(admin?.email, "delete_demo_products", "", "Removed all demo catalog products");
    return Response.json({ items: next }, { headers: { "Cache-Control": "no-store" } });
  }
  const id = url.searchParams.get("id");
  if (!id) return Response.json({ error: "Missing product id" }, { status: 400 });
  const items = await getItems();
  const target = items.find(p => String(p.id) === String(id));
  const next = items.filter(p => String(p.id) !== String(id));
  if (next.length === items.length) return Response.json({ error: "Product not found" }, { status: 404 });
  await saveItems(next);
  await appendAudit(admin?.email, "delete_product", id, `Deleted ${target?.name || id}`);
  return Response.json({ items: next }, { headers: { "Cache-Control": "no-store" } });
}
