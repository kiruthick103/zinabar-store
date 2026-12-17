import { getAdminIdentity, requireAdmin } from "../../lib/auth.js";
import { sendOrderLifecycleEmail } from "../../lib/email.js";
import { appendAudit, deleteOrderByNo, getOrders, getSettings, updateOrderInDb } from "../../lib/store.js";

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
  if (status === "Shipped" || status === "Out for delivery" || status === "Delivered") {
    const kind = status === "Shipped" ? "shipped" : (status === "Out for delivery" ? "out_for_delivery" : "delivered");
    const settings = await getSettings();
    await sendOrderLifecycleEmail({ kind, order: res.order, settings }).catch(() => {});
  }
  await appendAudit(admin?.email, "update_order", String(body.no), `Order #${body.no} updated (${status || "details"})`);
  const orders = await getOrders();
  return Response.json({ order: res.order, orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const admin = getAdminIdentity(request);
  const no = new URL(request.url).searchParams.get("no");
  if (!no) return Response.json({ error: "Missing order number" }, { status: 400 });
  const ok = await deleteOrderByNo(no);
  if (!ok) return Response.json({ error: "Order not found" }, { status: 404 });
  await appendAudit(admin?.email, "delete_order", String(no), `Deleted order #${no}`);
  const orders = await getOrders();
  return Response.json({ ok: true, orders }, { headers: { "Cache-Control": "no-store" } });
}
