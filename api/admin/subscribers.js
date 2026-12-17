import { requireAdmin } from "../../lib/auth.js";
import { getSubscribers, saveSubscribers } from "../../lib/store.js";

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const subscribers = await getSubscribers();
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const email = (new URL(request.url).searchParams.get("email") || "").trim().toLowerCase();
  const subscribers = (await getSubscribers()).filter(e => e.toLowerCase() !== email);
  await saveSubscribers(subscribers);
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}