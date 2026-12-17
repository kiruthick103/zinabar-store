import { getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import { appendAudit, getOrders, updateOrderInDb } from "../../lib/store.js";

const VALID_STATUSES = [
  "New", "Placed", "Packed", "Shipped", "Out for delivery", "Delivered",
  "Cancelled", "Return Requested", "Returned", "Exchange Requested", "Exchanged"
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
  const status = body.status !== undefined ? String(body.status) : undefined;
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    return Response.json({ error: "Invalid order status" }, { status: 400 });
  }

  const patch = {
    note: String(body.note || `Status updated by ${admin?.email || "admin"}`).slice(0, 160)
  };
  if (status !== undefined) patch.status = status;
  if (typeof body.trackingNumber === "string") patch.trackingNumber = body.trackingNumber.trim().slice(0, 80);
  if (typeof body.carrier === "string") patch.carrier = body.carrier.trim().slice(0, 60);
  if (body.refund && typeof body.refund === "object") {
    patch.refund = {
      status: ["None", "Pending", "Processed", "Rejected"].includes(body.refund.status) ? body.refund.status : "Pending",
      amount: Math.max(0, Math.round(Number(body.refund.amount || 0))),
      note: String(body.refund.note || "").trim().slice(0, 200),
      updatedAt: new Date().toISOString()
    };
  }

  const res = await updateOrderInDb(body.no, patch);
  if (!res) return Response.json({ error: "Order not found" }, { status: 404 });
  await appendAudit(admin?.email, "update_order", String(body.no), `Order #${body.no} updated (${status || "details"})`);
  const orders = await getOrders();
  return Response.json({ order: res.order, orders }, { headers: { "Cache-Control": "no-store" } });
}
