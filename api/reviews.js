import { enforceRateLimit, getAdminIdentity, isFirebaseConfigured, requireAdmin, verifyFirebaseToken } from "../lib/auth.js";
import { appendAudit, getItems, getOrders, getReviews, saveReviews } from "../lib/store.js";

function summarize(list) {
  if (!list.length) return { count: 0, average: 0 };
  const sum = list.reduce((a, r) => a + Number(r.rating || 0), 0);
  return { count: list.length, average: Math.round((sum / list.length) * 10) / 10 };
}

export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  if (sp.get("admin") === "1") {
    const denied = requireAdmin(request);
    if (denied) return denied;
    const reviews = await getReviews();
    return Response.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
  }
  const pid = sp.get("productId");
  const all = await getReviews();
  if (pid) {
    const reviews = all.filter(r => String(r.productId) === String(pid));
    return Response.json({ reviews, summary: summarize(reviews) }, { headers: { "Cache-Control": "no-store" } });
  }
  const byProduct = {};
  for (const r of all) {
    const k = String(r.productId);
    (byProduct[k] ||= []).push(r);
  }
  const summaries = {};
  for (const [k, list] of Object.entries(byProduct)) summaries[k] = summarize(list);
  return Response.json({ summaries }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const rl = enforceRateLimit(request, "reviews-post", 20, 60);
  if (rl) return rl;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const productId = Number(body.productId);
  const rating = Number(body.rating);
  const title = String(body.title || "").trim().slice(0, 120);
  const comment = String(body.comment || "").trim().slice(0, 1000);
  const fit = ["Runs small", "True to size", "Runs large", ""].includes(body.fit) ? body.fit : "";
  let authorName = String(body.authorName || "").trim().slice(0, 60);

  if (!Number.isFinite(productId)) return Response.json({ error: "Invalid product." }, { status: 400 });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return Response.json({ error: "Select a rating between 1 and 5 stars." }, { status: 400 });
  if (comment.length < 5) return Response.json({ error: "Write a brief review (at least 5 characters)." }, { status: 400 });

  const items = await getItems();
  if (!items.some(p => p.id == productId)) return Response.json({ error: "Product not found." }, { status: 404 });

  let verifiedBuyer = false;
  let uid = "";
  const authHdr = request.headers.get("authorization") || "";
  const token = authHdr.startsWith("Bearer ") ? authHdr.slice(7).trim() : "";
  if (token && isFirebaseConfigured()) {
    try {
      const user = await verifyFirebaseToken(token);
      uid = user.uid;
      if (!authorName) authorName = user.name;
      const orders = await getOrders();
      verifiedBuyer = orders.some(
        o => o.status !== "Cancelled" &&
          (o.uid === user.uid || (user.email && o.userEmail?.toLowerCase() === user.email.toLowerCase())) &&
          (o.lines || []).some(l => l.id == productId)
      );
    } catch {}
  }

  if (authorName.length < 2) return Response.json({ error: "Enter your name (at least 2 characters)." }, { status: 400 });

  const review = {
    id: Date.now(),
    productId,
    rating,
    title: title || `${rating}-star review`,
    comment,
    fit,
    authorName,
    verifiedBuyer,
    uid: uid || undefined,
    createdAt: new Date().toISOString()
  };

  const all = await getReviews();
  all.unshift(review);
  await saveReviews(all);

  const productReviews = all.filter(r => r.productId == productId);
  return Response.json(
    { review, reviews: productReviews, summary: summarize(productReviews) },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Missing review id" }, { status: 400 });
  const reviews = await getReviews();
  const next = reviews.filter(r => String(r.id) !== String(id));
  await saveReviews(next);
  const admin = getAdminIdentity(request);
  await appendAudit(admin?.email, "delete_review", id, `Removed customer review #${id}`);
  return Response.json({ reviews: next }, { headers: { "Cache-Control": "no-store" } });
}
