import { getSubscribers, saveSubscribers } from "../lib/store.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const email = String(body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  const subs = await getSubscribers();
  if (!subs.includes(email)) {
    subs.push(email);
    await saveSubscribers(subs);
  }
  return Response.json({ ok: true, message: "Subscribed for upcoming ZINABAR surplus drops." }, { headers: { "Cache-Control": "no-store" } });
}