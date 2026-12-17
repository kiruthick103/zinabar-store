import { enforceRateLimit, requireCustomer } from "../lib/auth.js";
import { deleteCustomerData, getProfile, upsertProfile } from "../lib/store.js";

function sanitizeAddress(a, fallbackId) {
  const line1 = String(a?.line1 || "").trim().slice(0, 180);
  const pin = String(a?.pin || "").replace(/\D/g, "").slice(0, 6);
  const city = String(a?.city || "").trim().slice(0, 60);
  const state = String(a?.state || "").trim().slice(0, 60);
  const name = String(a?.name || "").trim().slice(0, 80);
  const phone = String(a?.phone || "").replace(/\D/g, "").slice(-10);
  const label = String(a?.label || "Home").trim().slice(0, 30);
  if (line1.length < 4 || !/^\d{6}$/.test(pin) || city.length < 2) return null;
  return {
    id: String(a?.id || fallbackId || Date.now()),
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

export async function GET(request) {
  const rl = enforceRateLimit(request, "profile-read", 60, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  const existing = await getProfile(auth.user.uid);
  const profile = existing || await upsertProfile(auth.user.uid, p => ({
    ...p,
    email: auth.user.email || p.email,
    name: p.name || auth.user.name || "",
    photo: p.photo || auth.user.picture || ""
  }));

  return Response.json({ profile }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request) {
  const rl = enforceRateLimit(request, "profile-write", 45, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  let errorMsg = "";
  const profile = await upsertProfile(auth.user.uid, prev => {
    const next = {
      ...prev,
      email: auth.user.email || prev.email,
      addresses: Array.isArray(prev.addresses) ? [...prev.addresses] : [],
      wishlist: Array.isArray(prev.wishlist) ? [...prev.wishlist] : [],
      savedBag: Array.isArray(prev.savedBag) ? [...prev.savedBag] : [],
      prefs: { ...(prev.prefs || { dropAlerts: true, orderUpdates: true, promoEmails: false }) }
    };

    if (typeof body.name === "string") next.name = body.name.trim().slice(0, 80) || auth.user.name;
    if (typeof body.phone === "string") {
      const clean = body.phone.replace(/\D/g, "").slice(-10);
      if (body.phone.trim() && !/^\d{10}$/.test(clean)) { errorMsg = "Enter a valid 10-digit mobile number."; return prev; }
      next.phone = clean;
    }
    if (typeof body.photo === "string") {
      const u = body.photo.trim();
      if (!u || /^https:\/\//i.test(u) || /^data:image\/(png|jpe?g|webp);base64,/i.test(u)) {
        next.photo = u.slice(0, 300000);
      }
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
        .map(x => ({
          id: Number(x.id),
          s: String(x.s || "Free Size").slice(0, 20),
          c: String(x.c || "").slice(0, 40),
          n: Math.min(20, Math.max(1, Number(x.n) || 1))
        }))
        .slice(0, 50);
    }
    if (body.addressAction === "upsert") {
      const addr = sanitizeAddress(body.address, body.address?.id);
      if (!addr) { errorMsg = "Enter full address, city, and 6-digit PIN code."; return prev; }
      const idx = next.addresses.findIndex(a => String(a.id) === String(addr.id));
      if (addr.isDefault || next.addresses.length === 0) {
        next.addresses = next.addresses.map(a => ({ ...a, isDefault: false }));
        addr.isDefault = true;
      }
      if (idx >= 0) next.addresses[idx] = addr;
      else next.addresses.unshift(addr);
      next.addresses = next.addresses.slice(0, 10);
    } else if (body.addressAction === "delete") {
      const id = String(body.addressId || "");
      next.addresses = next.addresses.filter(a => String(a.id) !== id);
      if (next.addresses.length && !next.addresses.some(a => a.isDefault)) next.addresses[0].isDefault = true;
    } else if (body.addressAction === "default") {
      const id = String(body.addressId || "");
      next.addresses = next.addresses.map(a => ({ ...a, isDefault: String(a.id) === id }));
    }
    return next;
  });

  if (errorMsg) return Response.json({ error: errorMsg }, { status: 400 });
  return Response.json({ profile }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  const rl = enforceRateLimit(request, "profile-delete", 10, 300);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  await deleteCustomerData(auth.user.uid, auth.user.email);
  return Response.json({ ok: true, deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
