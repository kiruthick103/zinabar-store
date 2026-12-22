import { enforceRateLimit, getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../../lib/http.js";
import {
  appendAudit,
  createBannerInDb,
  createCouponInDb,
  deleteBannerInDb,
  deleteContactMessage,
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
import { sanitizeExternalUrl } from "../../shared/validation.js";

function resourceOf(request) {
  return new URL(request.url).searchParams.get("res") || "subscribers";
}

export const GET = withApiHandler(async request => {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc-read", 60, 60);
  if (rl) return rl;
  const res = resourceOf(request);

  if (res === "categories") return jsonOk({ categories: await getCategories() });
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
    return jsonOk({ customers: [...customersMap.values()] });
  }
  if (res === "coupons") return jsonOk({ coupons: await getCoupons() });
  if (res === "banners") return jsonOk({ banners: await getBanners() });
  if (res === "settings") return jsonOk({ settings: await getSettings() });
  if (res === "checklist") return jsonOk(await getLaunchChecklist());
  if (res === "inbox") return jsonOk({ messages: await getContactMessages() });
  if (res === "audit") return jsonOk({ audit: await getAuditLogs() });

  return jsonOk({ subscribers: await getSubscribers() });
});

export const POST = withApiHandler(async request => {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  if (res === "coupons") {
    const code = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
    const type = body.type === "flat" ? "flat" : "percent";
    const value = Number(body.value);
    if (code.length < 3 || !Number.isFinite(value) || value < 1) return jsonError("Provide valid coupon code and value.", 400);
    const coupons = await getCoupons();
    if (coupons.some(c => c.code === code)) return jsonError("Coupon code already exists.", 409);
    const coupon = await createCouponInDb({
      id: Date.now(), code, type,
      value: type === "percent" ? Math.min(90, Math.round(value)) : Math.round(value),
      minOrder: Math.max(0, Math.round(Number(body.minOrder || 0))),
      maxDiscount: Math.max(0, Math.round(Number(body.maxDiscount || 0))),
      expiresAt: body.expiresAt ? String(body.expiresAt).slice(0, 25) : "",
      active: body.active !== false
    });
    await appendAudit(admin?.email, "create_coupon", code, `Created coupon ${code}`);
    return jsonOk({ coupon, coupons: await getCoupons() }, 201);
  }

  if (res === "banners") {
    const title = String(body.title || "").trim().slice(0, 80);
    if (title.length < 3) return jsonError("Banner title is required.", 400);
    const banner = await createBannerInDb({
      slot: ["top", "hero", "promo"].includes(body.slot) ? body.slot : "promo",
      title, subtitle: String(body.subtitle || "").trim().slice(0, 140),
      link: String(body.link || "/#shop").trim().slice(0, 120),
      cta: String(body.cta || "Shop now").trim().slice(0, 40),
      active: body.active !== false
    });
    await appendAudit(admin?.email, "create_banner", String(banner.id), `Created banner "${title}"`);
    return jsonOk({ banner, banners: await getBanners() }, 201);
  }

  return jsonError("Unsupported POST resource", 400);
});

export const PUT = withApiHandler(async request => {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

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
    return jsonOk({ categories: next });
  }

  if (res === "settings") {
    const cur = await getSettings();
    const next = {
      ...cur,
      storeName: typeof body.storeName === "string" ? body.storeName.trim().slice(0, 60) : cur.storeName,
      tagline: typeof body.tagline === "string" ? body.tagline.trim().slice(0, 120) : cur.tagline,
      supportEmail: typeof body.supportEmail === "string" ? body.supportEmail.trim().slice(0, 100) : cur.supportEmail,
      supportPhone: typeof body.supportPhone === "string" ? body.supportPhone.trim().slice(0, 30) : cur.supportPhone,
      businessAddress: typeof body.businessAddress === "string" ? body.businessAddress.trim().slice(0, 240) : cur.businessAddress,
      gstin: typeof body.gstin === "string" ? body.gstin.trim().toUpperCase().slice(0, 20) : cur.gstin,
      instagramUrl: typeof body.instagramUrl === "string" ? sanitizeExternalUrl(body.instagramUrl) : cur.instagramUrl,
      xUrl: typeof body.xUrl === "string" ? sanitizeExternalUrl(body.xUrl) : cur.xUrl,
      youtubeUrl: typeof body.youtubeUrl === "string" ? sanitizeExternalUrl(body.youtubeUrl) : cur.youtubeUrl,
      standardShipFee: Number.isFinite(Number(body.standardShipFee)) ? Math.max(0, Math.round(Number(body.standardShipFee))) : cur.standardShipFee,
      expressShipFee: Number.isFinite(Number(body.expressShipFee)) ? Math.max(0, Math.round(Number(body.expressShipFee))) : cur.expressShipFee,
      sameDayShipFee: Number.isFinite(Number(body.sameDayShipFee)) ? Math.max(0, Math.round(Number(body.sameDayShipFee))) : cur.sameDayShipFee,
      pickupFee: Number.isFinite(Number(body.pickupFee)) ? Math.max(0, Math.round(Number(body.pickupFee))) : cur.pickupFee,
      freeShipMin: Number.isFinite(Number(body.freeShipMin)) ? Math.max(0, Math.round(Number(body.freeShipMin))) : cur.freeShipMin,
      returnWindowDays: Number.isFinite(Number(body.returnWindowDays)) ? Math.max(1, Math.min(60, Math.round(Number(body.returnWindowDays)))) : cur.returnWindowDays,
      codEnabled: body.codEnabled !== undefined ? Boolean(body.codEnabled) : cur.codEnabled,
      monthlyRevenueGoal: body.monthlyRevenueGoal === "" || body.monthlyRevenueGoal === null
        ? null
        : (Number.isFinite(Number(body.monthlyRevenueGoal)) && Number(body.monthlyRevenueGoal) > 0
            ? Math.round(Number(body.monthlyRevenueGoal))
            : (cur.monthlyRevenueGoal ?? null)),
      announcements: Array.isArray(body.announcements) ? body.announcements.map(s => String(s).trim()).filter(Boolean).slice(0, 6) : cur.announcements,
      intro: body.intro && typeof body.intro === "object"
        ? {
            enabled: body.intro.enabled !== false,
            headline: typeof body.intro.headline === "string" ? body.intro.headline.trim().slice(0, 60) : (cur.intro?.headline || "Zinabar"),
            subline: typeof body.intro.subline === "string" ? body.intro.subline.trim().slice(0, 140) : (cur.intro?.subline || ""),
            ctaLabel: typeof body.intro.ctaLabel === "string" ? body.intro.ctaLabel.trim().slice(0, 40) : (cur.intro?.ctaLabel || "Enter the store"),
            skipLabel: typeof body.intro.skipLabel === "string" ? body.intro.skipLabel.trim().slice(0, 40) : (cur.intro?.skipLabel || "Skip to shop"),
            manifesto1: typeof body.intro.manifesto1 === "string" ? body.intro.manifesto1.trim().slice(0, 140) : (cur.intro?.manifesto1 || ""),
            manifesto2: typeof body.intro.manifesto2 === "string" ? body.intro.manifesto2.trim().slice(0, 180) : (cur.intro?.manifesto2 || ""),
            dropTitle: typeof body.intro.dropTitle === "string" ? body.intro.dropTitle.trim().slice(0, 80) : (cur.intro?.dropTitle || ""),
            dropCopy: typeof body.intro.dropCopy === "string" ? body.intro.dropCopy.trim().slice(0, 200) : (cur.intro?.dropCopy || ""),
            lookbook: Array.isArray(body.intro.lookbook)
              ? body.intro.lookbook.slice(0, 5).map(item => {
                  const rawImg = String(item?.image || "").trim().slice(0, 400);
                  const safeImg = !rawImg
                    ? ""
                    : (rawImg.startsWith("/") || /^https?:\/\//i.test(rawImg) ? rawImg : "");
                  const rawLink = String(item?.link || "/shop").trim().slice(0, 160);
                  const safeLink = rawLink.startsWith("/") || /^https?:\/\//i.test(rawLink) ? rawLink : "/shop";
                  return {
                    image: safeImg,
                    caption: String(item?.caption || "").trim().slice(0, 80),
                    link: safeLink
                  };
                })
              : (cur.intro?.lookbook || [])
          }
        : cur.intro
    };
    await saveSettings(next);
    await appendAudit(admin?.email, "update_settings", "", `Updated store settings (freeShipMin=Rs ${next.freeShipMin})`);
    return jsonOk({ settings: next });
  }

  return jsonError("Unsupported PUT resource", 400);
});

export const PATCH = withApiHandler(async request => {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-misc", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const res = resourceOf(request);
  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  if (res === "coupons") {
    const coupons = await toggleCouponInDb(body.id, body.active);
    await appendAudit(admin?.email, "toggle_coupon", String(body.id), `Toggled coupon #${body.id}`);
    return jsonOk({ coupons });
  }
  if (res === "banners") {
    const banners = await toggleBannerInDb(body.id, body.active);
    await appendAudit(admin?.email, "toggle_banner", String(body.id), `Toggled banner #${body.id}`);
    return jsonOk({ banners });
  }
  if (res === "inbox") {
    const messages = await updateContactMessageStatus(body.id, body.status);
    await appendAudit(admin?.email, "inbox_status", String(body.id), `Inquiry #${body.id} -> ${body.status}`);
    return jsonOk({ messages });
  }
  return jsonError("Unsupported PATCH resource", 400);
});

export const DELETE = withApiHandler(async request => {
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
    return jsonOk({ coupons });
  }
  if (res === "banners") {
    const id = sp.get("id");
    const banners = await deleteBannerInDb(id);
    await appendAudit(admin?.email, "delete_banner", String(id), `Deleted banner #${id}`);
    return jsonOk({ banners });
  }
  if (res === "inbox") {
    const id = sp.get("id");
    const messages = await deleteContactMessage(id);
    await appendAudit(admin?.email, "delete_inquiry", String(id), `Deleted inquiry #${id}`);
    return jsonOk({ messages });
  }
  const email = (sp.get("email") || "").trim().toLowerCase();
  const subscribers = await removeSubscriber(email);
  await appendAudit(admin?.email, "delete_subscriber", email, `Removed subscriber ${email}`);
  return jsonOk({ subscribers });
});
