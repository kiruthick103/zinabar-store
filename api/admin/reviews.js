import { requireAdmin } from "../../lib/auth.js";
import { getReviews, saveReviews } from "../../lib/store.js";

export async function GET(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const reviews = await getReviews();
  return Response.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Missing review id" }, { status: 400 });
  const reviews = await getReviews();
  const next = reviews.filter(r => String(r.id) !== String(id));
  await saveReviews(next);
  return Response.json({ reviews: next }, { headers: { "Cache-Control": "no-store" } });
}