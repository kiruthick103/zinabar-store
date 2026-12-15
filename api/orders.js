import { SHIP, getItems, saveItems, getOrders, saveOrders } from "../lib/store.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
  const email = String(body.email || "").trim();
  const shipIdx = Number(body.shipIndex);
  const address = String(body.address || "").trim();
  const pay = String(body.pay || "").trim();
  const reqLines = Array.isArray(body.lines) ? body.lines : [];

  if (name.length < 2) return Response.json({ error: "Enter a valid full name." }, { status: 400 });
  if (!/^\d{10}$/.test(phone)) return Response.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!Number.isInteger(shipIdx) || shipIdx < 0 || shipIdx >= SHIP.length) {
    return Response.json({ error: "Select a valid delivery method." }, { status: 400 });
  }
  if (shipIdx !== 3 && (address.length < 8 || !/\b\d{6}\b/.test(address))) {
    return Response.json({ error: "Enter a full delivery address with a 6-digit PIN code." }, { status: 400 });
  }
  if (!reqLines.length) return Response.json({ error: "Your bag is empty." }, { status: 400 });

  const items = await getItems();
  let subtotal = 0;
  const orderLines = [];

  for (const line of reqLines) {
    const prod = items.find(p => p.id == line.id);
    const sz = String(line.s || "");
    const qty = Number(line.n);
    if (!prod || !Number.isInteger(qty) || qty < 1) {
      return Response.json({ error: "Invalid bag item." }, { status: 400 });
    }
    const avail = Number(prod.sizes?.[sz] || 0);
    if (avail < qty) {
      return Response.json({ error: `Insufficient stock for ${prod.name} (${sz}).` }, { status: 409 });
    }
    prod.sizes[sz] = avail - qty;
    subtotal += prod.price * qty;
    orderLines.push({ id: prod.id, name: prod.name, s: sz, n: qty, price: prod.price });
  }

  const deliveryFee = shipIdx === 0 && subtotal >= 1999 ? 0 : SHIP[shipIdx][1];
  const total = subtotal + deliveryFee;
  const order = {
    no: Date.now(),
    name,
    phone,
    email,
    address: shipIdx === 3 ? "Store pickup" : address,
    ship: SHIP[shipIdx][0],
    pay: pay || "Cash on delivery or pickup",
    total,
    status: "New",
    lines: orderLines
  };

  const orders = await getOrders();
  orders.unshift(order);
  await saveItems(items);
  await saveOrders(orders);

  return Response.json({ order, items }, { status: 201, headers: { "Cache-Control": "no-store" } });
}