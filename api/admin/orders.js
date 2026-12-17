import { enforceRateLimit, getAdminIdentity, requireAdmin } from "../../lib/auth.js";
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

export async function POST(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-orders", 30, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const sp = new URL(request.url).searchParams;
  if (sp.get("testEmails") === "1") {
    const settings = await getSettings();
    const to = String(settings?.supportEmail || admin?.email || "").trim();
    if (!to || !to.includes("@")) {
      return Response.json({ error: "Set Support Email in Settings first." }, { status: 400 });
    }
    const baseOrd = {
      no: 999001,
      name: "ZINABAR Test Order",
      email: to,
      total: 999,
      pay: "Test Email Check",
      ship: "Standard delivery",
      carrier: "TestCourier",
      trackingNumber: "TRK-TEST-001",
      lines: [{ name: "Test Product", s: "M", c: "Black", n: 1, price: 999 }]
    };
    const kinds = [
      ["placed", "Placed"],
      ["shipped", "Shipped"],
      ["out_for_delivery", "Out for delivery"],
      ["delivered", "Delivered"]
    ];
    const results = [];
    for (const [kind, st] of kinds) {
      const res = await sendOrderLifecycleEmail({ kind, order: { ...baseOrd, status: st }, settings });
      results.push({ status: st, ...res });
    }
    const anySent = results.some(r => r.sent);
    if (!anySent) {
      return Response.json({ error: results[0]?.reason || "Could not send emails", results }, { status: 400 });
    }
    await appendAudit(admin?.email, "test_order_emails", to, `Sent 4 order status test emails to ${to}`);
    return Response.json({ ok: true, to, results }, { headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ error: "Unsupported POST action" }, { status: 400 });
}

export async function PATCH(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-orders", 60, 60);
  if (rl) return rl;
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
  const rl = await enforceRateLimit(request, "admin-orders", 60, 60);
  if (rl) return rl;
  const admin = getAdminIdentity(request);
  const no = new URL(request.url).searchParams.get("no");
  if (!no) return Response.json({ error: "Missing order number" }, { status: 400 });
  const ok = await deleteOrderByNo(no);
  if (!ok) return Response.json({ error: "Order not found" }, { status: 404 });
  await appendAudit(admin?.email, "delete_order", String(no), `Deleted order #${no}`);
  const orders = await getOrders();
  return Response.json({ ok: true, orders }, { headers: { "Cache-Control": "no-store" } });
}
