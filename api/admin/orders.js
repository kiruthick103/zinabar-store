import { getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import { appendAudit, getItems, getOrders, saveItems, saveOrders } from "../../lib/store.js";

const VALID_STATUSES = [
  "New",
  "Placed",
  "Packed",
  "Shipped",
  "Out for delivery",
  "Delivered",
  "Cancelled",
  "Return Requested",
  "Returned",
  "Exchange Requested",
  "Exchanged"
];

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const orders = await getOrders();
  return Response.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const orders = await getOrders();
  const order = orders.find(o => String(o.no) === String(body.no));
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });

  const notes = [];
  const nowIso = new Date().toISOString();
  const status = body.status !== undefined ? String(body.status) : order.status;
  if (!VALID_STATUSES.includes(status)) {
    return Response.json({ error: "Invalid order status" }, { status: 400 });
  }

  const restoresStock = s => s === "Cancelled" || s === "Returned";
  if (restoresStock(order.status) !== restoresStock(status)) {
    const items = await getItems();
    for (const l of order.lines || []) {
      const p = items.find(x => x.id == l.id);
      if (p && l.s in (p.sizes || {})) {
        p.sizes[l.s] = Math.max(0, Number(p.sizes[l.s] || 0) + (restoresStock(status) ? Number(l.n || 0) : -Number(l.n || 0)));
      }
    }
    await saveItems(items);
  }

  if (status !== order.status) {
    order.status = status;
    order.timeline = [...(order.timeline || []), { status, ts: nowIso, note: String(body.note || `Status updated by ${admin?.email || "admin"}`).slice(0, 160) }];
    notes.push(`status=${status}`);
  }

  if (typeof body.trackingNumber === "string") {
    order.trackingNumber = body.trackingNumber.trim().slice(0, 80);
    notes.push(`tracking=${order.trackingNumber || "cleared"}`);
  }
  if (typeof body.carrier === "string") {
    order.carrier = body.carrier.trim().slice(0, 60);
  }
  if (body.refund && typeof body.refund === "object") {
    const rStatus = ["None", "Pending", "Processed", "Rejected"].includes(body.refund.status) ? body.refund.status : "Pending";
    const rAmount = Math.max(0, Math.min(Number(order.total || 0), Math.round(Number(body.refund.amount || 0))));
    order.refund = {
      status: rStatus,
      amount: rAmount,
      note: String(body.refund.note || "").trim().slice(0, 200),
      updatedAt: nowIso
    };
    notes.push(`refund=${rStatus} Rs ${rAmount}`);
  }

  await saveOrders(orders);
  await appendAudit(admin?.email, "update_order", String(order.no), `Order #${order.no}: ${notes.join(", ") || "updated"}`);
  return Response.json({ order, orders }, { headers: { "Cache-Control": "no-store" } });
}
