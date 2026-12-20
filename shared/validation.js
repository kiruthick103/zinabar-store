/**
 * Shared validation and pricing/coupon helpers.
 */

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function cleanPhone(raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
}

export function isValidPhone(phone) {
  return /^\d{10}$/.test(cleanPhone(phone));
}

export function isValidPin(pin) {
  return /^\d{6}$/.test(String(pin || "").trim());
}

export function sanitizeExternalUrl(val) {
  const s = String(val || "").trim().slice(0, 200);
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

export function computeCouponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.active) {
    return { valid: false, discount: 0, message: "Invalid or inactive coupon code." };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discount: 0, message: "This coupon code has expired." };
  }
  const minOrder = Number(coupon.minOrder || 0);
  if (subtotal < minOrder) {
    return { valid: false, discount: 0, message: `Minimum order of Rs ${minOrder} required for ${coupon.code}.` };
  }
  let discount = coupon.type === "percent"
    ? Math.round((subtotal * Number(coupon.value || 0)) / 100)
    : Math.round(Number(coupon.value || 0));
  const maxD = Number(coupon.maxDiscount || 0);
  if (coupon.type === "percent" && maxD > 0) discount = Math.min(discount, maxD);
  discount = Math.max(0, Math.min(discount, subtotal));
  return { valid: true, discount, coupon, message: `Applied ${coupon.code}: -Rs ${discount}` };
}
