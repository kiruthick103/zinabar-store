import { requireAdmin } from "../../lib/auth.js";
import { getOrders, saveOrders, getItems, saveItems } from "../../lib/store.js";

const VALID_STATUSES = ["New", "Packed", "Shipped", "Delivered", "Cancelled"];

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const orders = await getOrders();
  return Response.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const status = String(body.status || "");
  if (!VALID_STATUSES.includes(status)) {
    return Response.json({ error: "Invalid order status" }, { status: 400 });
  }
  const orders = await getOrders();
  const order = orders.find(o => String(o.no) === String(body.no));
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });

  if ((order.status === "Cancelled") !== (status === "Cancelled")) {
    const items = await getItems();
    for (const l of order.lines || []) {
      const p = items.find(x => x.id == l.id);
      if (p && l.s in (p.sizes || {})) {
        p.sizes[l.s] = Math.max(0, p.sizes[l.s] + (status === "Cancelled" ? l.n : -l.n));
      }
    }
    await saveItems(items);
  }
  order.status = status;
  await saveOrders(orders);
  return Response.json({ order, orders }, { headers: { "Cache-Control": "no-store" } });
}