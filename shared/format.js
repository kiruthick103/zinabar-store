/**
 * Shared formatting and escaping utilities used by both Node API routes and browser modules.
 */

export const TIMELINE_STAGES = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered"];

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[c]));
}

export function escXml(s) {
  return String(s ?? "").replace(/[<>&'"]/g, c => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    "\"": "&quot;"
  }[c]));
}

export function titleCase(s) {
  const t = String(s ?? "");
  return (t && t === t.toUpperCase() && /[A-Z]/.test(t))
    ? t.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase())
    : t;
}

export function rs(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

export function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function asset(u) {
  return (!u || u.startsWith("http") || u.startsWith("data:") || u.startsWith("/")) ? u : "/" + u;
}
