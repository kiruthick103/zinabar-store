import { enforceRateLimit, requireCustomer } from "../lib/auth.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../lib/http.js";
import { deleteCustomerData, getProfile, syncAddressesInDb, upsertProfile } from "../lib/store.js";
import { cleanPhone, isValidPhone, isValidPin } from "../shared/validation.js";

function sanitizeAddress(a, fallbackId) {
  const line1 = String(a?.line1 || "").trim().slice(0, 180);
  const pin = String(a?.pin || "").replace(/\D/g, "").slice(0, 6);
  const city = String(a?.city || "").trim().slice(0, 60);
  const state = String(a?.state || "").trim().slice(0, 60);
  const name = String(a?.name || "").trim().slice(0, 80);
  const phone = cleanPhone(a?.phone);
  const label = String(a?.label || "Home").trim().slice(0, 30);
  if (line1.length < 4 || !isValidPin(pin) || city.length < 2) return null;
  return {
    id: a?.id || fallbackId || undefined,
    label: label || "Home",
    name,
    phone,
    line1,
    line2: String(a?.line2 || "").trim().slice(0, 120),
    city,
    state,
    pin,
    isDefault: Boolean(a?.isDefault)
  };
}

export const GET = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "profile-read", 60, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  const existing = await getProfile(auth.user.uid, auth.user.accessToken);
  const profile = existing || await upsertProfile(auth.user.uid, p => ({
    ...p,
    email: auth.user.email || p.email,
    name: p.name || auth.user.name || "",
    photo: p.photo || auth.user.picture || ""
  }), auth.user.accessToken);

  return jsonOk({ profile });
});

export const PATCH = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "profile-write", 45, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  if (body.addressAction) {
    if (!["upsert", "delete", "default"].includes(body.addressAction)) {
      return jsonError("Invalid address action.", 400);
    }
    if (body.addressAction === "upsert") {
      const addr = sanitizeAddress(body.address, body.address?.id);
      if (!addr) return jsonError("Enter full address, city, and 6-digit PIN code.", 400);
      body.address = addr;
    }
    const profile = await syncAddressesInDb(auth.user.uid, body.addressAction, body, auth.user.accessToken);
    return jsonOk({ profile });
  }

  let errorMsg = "";
  const profile = await upsertProfile(auth.user.uid, prev => {
    const next = {
      ...prev,
      email: auth.user.email || prev.email,
      wishlist: Array.isArray(prev.wishlist) ? [...prev.wishlist] : [],
      savedBag: Array.isArray(prev.savedBag) ? [...prev.savedBag] : [],
      prefs: { ...(prev.prefs || { dropAlerts: true, orderUpdates: true, promoEmails: false }) }
    };
    if (typeof body.name === "string") next.name = body.name.trim().slice(0, 80) || auth.user.name;
    if (typeof body.phone === "string") {
      const clean = cleanPhone(body.phone);
      if (body.phone.trim() && !isValidPhone(clean)) {
        errorMsg = "Enter a valid 10-digit mobile number.";
        return prev;
      }
      next.phone = clean;
    }
    if (typeof body.photo === "string") {
      const u = body.photo.trim();
      if (!u || /^https:\/\//i.test(u) || /^data:image\/(png|jpe?g|webp);base64,/i.test(u)) next.photo = u.slice(0, 300000);
    }
    if (body.prefs && typeof body.prefs === "object") {
      next.prefs = {
        dropAlerts: body.prefs.dropAlerts !== undefined ? Boolean(body.prefs.dropAlerts) : next.prefs.dropAlerts,
        orderUpdates: body.prefs.orderUpdates !== undefined ? Boolean(body.prefs.orderUpdates) : next.prefs.orderUpdates,
        promoEmails: body.prefs.promoEmails !== undefined ? Boolean(body.prefs.promoEmails) : next.prefs.promoEmails
      };
    }
    if (Array.isArray(body.wishlist)) {
      next.wishlist = [...new Set(body.wishlist.map(Number).filter(n => Number.isFinite(n)))].slice(0, 120);
    }
    if (Array.isArray(body.savedBag)) {
      next.savedBag = body.savedBag
        .filter(x => x && Number.isFinite(Number(x.id)) && Number(x.n) > 0)
        .map(x => ({ id: Number(x.id), s: String(x.s || "Free").slice(0, 20), c: String(x.c || "").slice(0, 40), n: Math.min(20, Math.max(1, Number(x.n) || 1)) }))
        .slice(0, 50);
    }
    return next;
  }, auth.user.accessToken);

  if (errorMsg) return jsonError(errorMsg, 400);
  return jsonOk({ profile });
});

export const DELETE = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "profile-delete", 10, 300);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;
  await deleteCustomerData(auth.user.uid, auth.user.email, auth.user.accessToken);
  return jsonOk({ ok: true, deleted: true });
});
