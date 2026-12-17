import { getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import {
  appendAudit,
  getAuditLogs,
  getBanners,
  getCategories,
  getCoupons,
  getOrders,
  getProfiles,
  getSettings,
  getSubscribers,
  saveBanners,
  saveCategories,
  saveCoupons,
  saveSettings,
  saveSubscribers
} from "../../lib/store.js";

function resourceOf(request) {
  return new URL(request.url).searchParams.get("res") || "subscribers";
}

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const res = resourceOf(request);

  if (res === "categories") {
    const categories = await getCategories();
    return Response.json({ categories }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "customers") {
    const [profilesMap, orders] = await Promise.all([getProfiles(), getOrders()]);
    const customersMap = new Map();
    for (const p of Object.values(profilesMap)) {
      customersMap.set(p.uid, {
        uid: p.uid,
        name: p.name || "Customer",
        email: p.email || "",
        phone: p.phone || "",
        addressesCount: (p.addresses || []).length,
        ordersCount: 0,
        totalSpent: 0,
        lastActive: p.updatedAt || p.createdAt || ""
      });
    }
    for (const o of orders) {
      if (o.uid === "deleted") continue;
      const key = o.uid || o.userEmail || o.email;
      const existing = customersMap.get(key) || {
        uid: key,
        name: o.name || "Customer",
        email: o.userEmail || o.email || "",
        phone: o.phone || "",
        addressesCount: o.address ? 1 : 0,
        ordersCount: 0,
        totalSpent: 0,
        lastActive: o.createdAt || ""
      };
      existing.ordersCount += 1;
      if (o.status !== "Cancelled") existing.totalSpent += Number(o.total || 0);
      customersMap.set(key, existing);
    }
    return Response.json({ customers: [...customersMap.values()] }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "coupons") return Response.json({ coupons: await getCoupons() }, { headers: { "Cache-Control": "no-store" } });
  if (res === "banners") return Response.json({ banners: await getBanners() }, { headers: { "Cache-Control": "no-store" } });
  if (res === "settings") return Response.json({ settings: await getSettings() }, { headers: { "Cache-Control": "no-store" } });
  if (res === "audit") return Response.json({ audit: await getAuditLogs() }, { headers: { "Cache-Control": "no-store" } });

  const subscribers = await getSubscribers();
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (res === "coupons") {
    const code = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
    const type = body.type === "flat" ? "flat" : "percent";
    const value = Number(body.value);
    if (code.length < 3 || !Number.isFinite(value) || value < 1) {
      return Response.json({ error: "Provide valid coupon code and discount value." }, { status: 400 });
    }
    const coupons = await getCoupons();
    if (coupons.some(c => c.code === code)) return Response.json({ error: "Coupon code already exists." }, { status: 409 });
    const coupon = {
      id: Date.now(),
      code,
      type,
      value: type === "percent" ? Math.min(90, Math.round(value)) : Math.round(value),
      minOrder: Math.max(0, Math.round(Number(body.minOrder || 0))),
      maxDiscount: Math.max(0, Math.round(Number(body.maxDiscount || 0))),
      expiresAt: body.expiresAt ? String(body.expiresAt).slice(0, 25) : "",
      active: body.active !== false,
      usedCount: 0,
      createdAt: new Date().toISOString()
    };
    coupons.unshift(coupon);
    await saveCoupons(coupons);
    await appendAudit(admin?.email, "create_coupon", code, `Created coupon ${code} (${type} ${coupon.value})`);
    return Response.json({ coupon, coupons }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }

  if (res === "banners") {
    const title = String(body.title || "").trim().slice(0, 80);
    if (title.length < 3) return Response.json({ error: "Banner title is required." }, { status: 400 });
    const banners = await getBanners();
    const banner = {
      id: Date.now(),
      slot: ["top", "hero", "promo"].includes(body.slot) ? body.slot : "promo",
      title,
      subtitle: String(body.subtitle || "").trim().slice(0, 140),
      link: String(body.link || "#catalog").trim().slice(0, 120),
      cta: String(body.cta || "Shop now").trim().slice(0, 40),
      active: body.active !== false,
      createdAt: new Date().toISOString()
    };
    banners.unshift(banner);
    await saveBanners(banners);
    await appendAudit(admin?.email, "create_banner", String(banner.id), `Created banner "${title}"`);
    return Response.json({ banner, banners }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ error: "Unsupported POST resource" }, { status: 400 });
}

export async function PUT(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (res === "categories") {
    const cur = await getCategories();
    const cats = Array.isArray(body.cats) ? body.cats.map(s => String(s).trim()).filter(Boolean) : cur.cats;
    const subcats = body.subcats && typeof body.subcats === "object" ? body.subcats : cur.subcats;
    const hidden = Array.isArray(body.hidden) ? body.hidden.map(String) : (cur.hidden || []);
    const cleanSubcats = {};
    for (const c of cats) {
      cleanSubcats[c] = Array.isArray(subcats[c])
        ? [...new Set(subcats[c].map(s => String(s).trim()).filter(Boolean))].slice(0, 20)
        : [];
    }
    const next = { cats, subcats: cleanSubcats, hidden };
    await saveCategories(next);
    await appendAudit(admin?.email, "update_categories", "", `Updated ${cats.length} categories & sub-categories`);
    return Response.json({ categories: next }, { headers: { "Cache-Control": "no-store" } });
  }

  if (res === "settings") {
    const cur = await getSettings();
    const next = {
      ...cur,
      storeName: typeof body.storeName === "string" ? body.storeName.trim().slice(0, 40) || cur.storeName : cur.storeName,
      tagline: typeof body.tagline === "string" ? body.tagline.trim().slice(0, 120) : cur.tagline,
      freeShipMin: Number.isFinite(Number(body.freeShipMin)) ? Math.max(0, Math.round(Number(body.freeShipMin))) : cur.freeShipMin,
      codEnabled: body.codEnabled !== undefined ? Boolean(body.codEnabled) : cur.codEnabled,
      supportEmail: typeof body.supportEmail === "string" ? body.supportEmail.trim().slice(0, 80) : cur.supportEmail,
      supportPhone: typeof body.supportPhone === "string" ? body.supportPhone.trim().slice(0, 30) : cur.supportPhone,
      announcements: Array.isArray(body.announcements) ? body.announcements.map(s => String(s).trim()).filter(Boolean).slice(0, 6) : cur.announcements
    };
    await saveSettings(next);
    await appendAudit(admin?.email, "update_settings", "", `Updated store settings (freeShipMin=Rs ${next.freeShipMin})`);
    return Response.json({ settings: next }, { headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ error: "Unsupported PUT resource" }, { status: 400 });
}

export async function PATCH(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (res === "coupons") {
    const coupons = await getCoupons();
    const c = coupons.find(x => String(x.id) === String(body.id));
    if (!c) return Response.json({ error: "Coupon not found" }, { status: 404 });
    if (body.active !== undefined) c.active = Boolean(body.active);
    await saveCoupons(coupons);
    await appendAudit(admin?.email, "toggle_coupon", c.code, `Coupon ${c.code} active=${c.active}`);
    return Response.json({ coupons }, { headers: { "Cache-Control": "no-store" } });
  }

  if (res === "banners") {
    const banners = await getBanners();
    const b = banners.find(x => String(x.id) === String(body.id));
    if (!b) return Response.json({ error: "Banner not found" }, { status: 404 });
    if (body.active !== undefined) b.active = Boolean(body.active);
    await saveBanners(banners);
    await appendAudit(admin?.email, "toggle_banner", String(b.id), `Banner "${b.title}" active=${b.active}`);
    return Response.json({ banners }, { headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ error: "Unsupported PATCH resource" }, { status: 400 });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  const sp = new URL(request.url).searchParams;
  const res = resourceOf(request);

  if (res === "coupons") {
    const id = sp.get("id");
    const next = (await getCoupons()).filter(c => String(c.id) !== String(id));
    await saveCoupons(next);
    await appendAudit(admin?.email, "delete_coupon", String(id), `Deleted coupon #${id}`);
    return Response.json({ coupons: next }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "banners") {
    const id = sp.get("id");
    const next = (await getBanners()).filter(b => String(b.id) !== String(id));
    await saveBanners(next);
    await appendAudit(admin?.email, "delete_banner", String(id), `Deleted banner #${id}`);
    return Response.json({ banners: next }, { headers: { "Cache-Control": "no-store" } });
  }

  const email = (sp.get("email") || "").trim().toLowerCase();
  const subscribers = (await getSubscribers()).filter(e => e.toLowerCase() !== email);
  await saveSubscribers(subscribers);
  await appendAudit(admin?.email, "delete_subscriber", email, `Removed subscriber ${email}`);
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}
