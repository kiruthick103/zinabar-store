import { enforceRateLimit, getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import {
  appendAudit,
  createBannerInDb,
  deleteContactMessage,
  createCouponInDb,
  deleteBannerInDb,
  deleteCouponInDb,
  getAuditLogs,
  getBanners,
  getCategories,
  getContactMessages,
  getCoupons,
  getLaunchChecklist,
  getOrders,
  getProfiles,
  getSettings,
  getSubscribers,
  removeSubscriber,
  saveCategories,
  saveSettings,
  toggleBannerInDb,
  toggleCouponInDb,
  updateContactMessageStatus
} from "../../lib/store.js";

function resourceOf(request) {
  return new URL(request.url).searchParams.get("res") || "subscribers";
}

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const res = resourceOf(request);

  if (res === "categories") return Response.json({ categories: await getCategories() }, { headers: { "Cache-Control": "no-store" } });
  if (res === "customers") {
    const [profilesMap, orders] = await Promise.all([getProfiles(), getOrders()]);
    const customersMap = new Map();
    for (const p of Object.values(profilesMap)) {
      customersMap.set(p.uid, {
        uid: p.uid, name: p.name || "Customer", email: p.email || "", phone: p.phone || "",
        addressesCount: (p.addresses || []).length, ordersCount: 0, totalSpent: 0, lastActive: p.updatedAt || p.createdAt || ""
      });
    }
    for (const o of orders) {
      if (!o.uid && !o.email) continue;
      const key = o.uid || o.userEmail || o.email;
      const existing = customersMap.get(key) || {
        uid: key, name: o.name || "Customer", email: o.userEmail || o.email || "", phone: o.phone || "",
        addressesCount: o.address ? 1 : 0, ordersCount: 0, totalSpent: 0, lastActive: o.createdAt || ""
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
  if (res === "checklist") return Response.json(await getLaunchChecklist(), { headers: { "Cache-Control": "no-store" } });
  if (res === "inbox") return Response.json({ messages: await getContactMessages() }, { headers: { "Cache-Control": "no-store" } });
  if (res === "audit") return Response.json({ audit: await getAuditLogs() }, { headers: { "Cache-Control": "no-store" } });

  return Response.json({ subscribers: await getSubscribers() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (res === "coupons") {
    const code = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
    const type = body.type === "flat" ? "flat" : "percent";
    const value = Number(body.value);
    if (code.length < 3 || !Number.isFinite(value) || value < 1) return Response.json({ error: "Provide valid coupon code and value." }, { status: 400 });
    const coupons = await getCoupons();
    if (coupons.some(c => c.code === code)) return Response.json({ error: "Coupon code already exists." }, { status: 409 });
    const coupon = await createCouponInDb({
      id: Date.now(), code, type,
      value: type === "percent" ? Math.min(90, Math.round(value)) : Math.round(value),
      minOrder: Math.max(0, Math.round(Number(body.minOrder || 0))),
      maxDiscount: Math.max(0, Math.round(Number(body.maxDiscount || 0))),
      expiresAt: body.expiresAt ? String(body.expiresAt).slice(0, 25) : "",
      active: body.active !== false
    });
    await appendAudit(admin?.email, "create_coupon", code, `Created coupon ${code}`);
    return Response.json({ coupon, coupons: await getCoupons() }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }

  if (res === "banners") {
    const title = String(body.title || "").trim().slice(0, 80);
    if (title.length < 3) return Response.json({ error: "Banner title is required." }, { status: 400 });
    const banner = await createBannerInDb({
      slot: ["top", "hero", "promo"].includes(body.slot) ? body.slot : "promo",
      title, subtitle: String(body.subtitle || "").trim().slice(0, 140),
      link: String(body.link || "#shop").trim().slice(0, 120),
      cta: String(body.cta || "Shop now").trim().slice(0, 40),
      active: body.active !== false
    });
    await appendAudit(admin?.email, "create_banner", String(banner.id), `Created banner "${title}"`);
    return Response.json({ banner, banners: await getBanners() }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ error: "Unsupported POST resource" }, { status: 400 });
}

export async function PUT(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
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
      cleanSubcats[c] = Array.isArray(subcats[c]) ? [...new Set(subcats[c].map(s => String(s).trim()).filter(Boolean))].slice(0, 20) : [];
    }
    const next = { cats, subcats: cleanSubcats, hidden };
    await saveCategories(next);
    await appendAudit(admin?.email, "update_categories", "", `Updated ${cats.length} categories & sub-categories`);
    return Response.json({ categories: next }, { headers: { "Cache-Control": "no-store" } });
  }

  if (res === "settings") {
    const cur = await getSettings();
    const cleanUrl = v => {
      const s = String(v || "").trim().slice(0, 200);
      return !s ? "" : (/^https?:\/\//i.test(s) ? s : "https://" + s);
    };
    const next = {
      ...cur,
      storeName: typeof body.storeName === "string" ? body.storeName.trim().slice(0, 60) : cur.storeName,
      tagline: typeof body.tagline === "string" ? body.tagline.trim().slice(0, 120) : cur.tagline,
      supportEmail: typeof body.supportEmail === "string" ? body.supportEmail.trim().slice(0, 100) : cur.supportEmail,
      supportPhone: typeof body.supportPhone === "string" ? body.supportPhone.trim().slice(0, 30) : cur.supportPhone,
      businessAddress: typeof body.businessAddress === "string" ? body.businessAddress.trim().slice(0, 240) : cur.businessAddress,
      gstin: typeof body.gstin === "string" ? body.gstin.trim().toUpperCase().slice(0, 20) : cur.gstin,
      instagramUrl: typeof body.instagramUrl === "string" ? cleanUrl(body.instagramUrl) : cur.instagramUrl,
      xUrl: typeof body.xUrl === "string" ? cleanUrl(body.xUrl) : cur.xUrl,
      youtubeUrl: typeof body.youtubeUrl === "string" ? cleanUrl(body.youtubeUrl) : cur.youtubeUrl,
      standardShipFee: Number.isFinite(Number(body.standardShipFee)) ? Math.max(0, Math.round(Number(body.standardShipFee))) : cur.standardShipFee,
      expressShipFee: Number.isFinite(Number(body.expressShipFee)) ? Math.max(0, Math.round(Number(body.expressShipFee))) : cur.expressShipFee,
      sameDayShipFee: Number.isFinite(Number(body.sameDayShipFee)) ? Math.max(0, Math.round(Number(body.sameDayShipFee))) : cur.sameDayShipFee,
      pickupFee: Number.isFinite(Number(body.pickupFee)) ? Math.max(0, Math.round(Number(body.pickupFee))) : cur.pickupFee,
      freeShipMin: Number.isFinite(Number(body.freeShipMin)) ? Math.max(0, Math.round(Number(body.freeShipMin))) : cur.freeShipMin,
      returnWindowDays: Number.isFinite(Number(body.returnWindowDays)) ? Math.max(1, Math.min(60, Math.round(Number(body.returnWindowDays)))) : cur.returnWindowDays,
      codEnabled: body.codEnabled !== undefined ? Boolean(body.codEnabled) : cur.codEnabled,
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
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (res === "coupons") {
    const coupons = await toggleCouponInDb(body.id, body.active);
    await appendAudit(admin?.email, "toggle_coupon", String(body.id), `Toggled coupon #${body.id}`);
    return Response.json({ coupons }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "banners") {
    const banners = await toggleBannerInDb(body.id, body.active);
    await appendAudit(admin?.email, "toggle_banner", String(body.id), `Toggled banner #${body.id}`);
    return Response.json({ banners }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "inbox") {
    const messages = await updateContactMessageStatus(body.id, body.status);
    await appendAudit(admin?.email, "inbox_status", String(body.id), `Inquiry #${body.id} -> ${body.status}`);
    return Response.json({ messages }, { headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ error: "Unsupported PATCH resource" }, { status: 400 });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const sp = new URL(request.url).searchParams;
  const res = resourceOf(request);

  if (res === "coupons") {
    const id = sp.get("id");
    const coupons = await deleteCouponInDb(id);
    await appendAudit(admin?.email, "delete_coupon", String(id), `Deleted coupon #${id}`);
    return Response.json({ coupons }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "banners") {
    const id = sp.get("id");
    const banners = await deleteBannerInDb(id);
    await appendAudit(admin?.email, "delete_banner", String(id), `Deleted banner #${id}`);
    return Response.json({ banners }, { headers: { "Cache-Control": "no-store" } });
  }
  if (res === "inbox") {
    const id = sp.get("id");
    const messages = await deleteContactMessage(id);
    await appendAudit(admin?.email, "delete_inquiry", String(id), `Deleted inquiry #${id}`);
    return Response.json({ messages }, { headers: { "Cache-Control": "no-store" } });
  }
  const email = (sp.get("email") || "").trim().toLowerCase();
  const subscribers = await removeSubscriber(email);
  await appendAudit(admin?.email, "delete_subscriber", email, `Removed subscriber ${email}`);
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}
