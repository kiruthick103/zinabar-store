import { enforceRateLimit, getAdminIdentity, isFirebaseConfigured, isSupabaseAuthConfigured, requireAdmin, verifySupabaseToken } from "../lib/auth.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../lib/http.js";
import { addReview, appendAudit, deleteReviewById, getItems, getOrders, getReviews } from "../lib/store.js";

function summarize(list) {
  if (!list.length) return { count: 0, average: 0 };
  const sum = list.reduce((a, r) => a + Number(r.rating || 0), 0);
  return { count: list.length, average: Math.round((sum / list.length) * 10) / 10 };
}

export const GET = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "reviews-read", 90, 60);
  if (rl) return rl;

  const sp = new URL(request.url).searchParams;
  if (sp.get("admin") === "1") {
    const denied = requireAdmin(request);
    if (denied) return denied;
    const reviews = await getReviews();
    return jsonOk({ reviews });
  }
  const pid = sp.get("productId");
  const all = await getReviews(pid || "");
  if (pid) return jsonOk({ reviews: all, summary: summarize(all) });
  const byProduct = {};
  for (const r of all) {
    const k = String(r.productId);
    (byProduct[k] ||= []).push(r);
  }
  const summaries = {};
  for (const [k, list] of Object.entries(byProduct)) summaries[k] = summarize(list);
  return jsonOk({ summaries });
});

export const POST = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "reviews-post", 20, 60);
  if (rl) return rl;

  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  const productId = Number(body.productId);
  const rating = Number(body.rating);
  const title = String(body.title || "").trim().slice(0, 120);
  const comment = String(body.comment || "").trim().slice(0, 1000);
  const fit = ["Runs small", "True to size", "Runs large", ""].includes(body.fit) ? body.fit : "";
  let authorName = String(body.authorName || "").trim().slice(0, 60);

  if (!Number.isFinite(productId)) return jsonError("Invalid product.", 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return jsonError("Select a rating between 1 and 5 stars.", 400);
  if (comment.length < 5) return jsonError("Write a brief review (at least 5 characters).", 400);

  const items = await getItems({ publishedOnly: true, publicView: true });
  if (!items.some(p => p.id == productId)) return jsonError("Product not found.", 404);

  let verifiedBuyer = false;
  let uid = "";
  const authHdr = request.headers.get("authorization") || "";
  const token = authHdr.startsWith("Bearer ") ? authHdr.slice(7).trim() : "";
  if (token && (isSupabaseAuthConfigured() || isFirebaseConfigured())) {
    try {
      const user = await verifySupabaseToken(token);
      uid = user.uid;
      if (!authorName) authorName = user.name;
      const orders = await getOrders(user.uid, user.emailVerified ? user.email : "", token);
      verifiedBuyer = orders.some(o => o.status !== "Cancelled" && (o.lines || []).some(l => l.id == productId));
    } catch {}
  }

  if (authorName.length < 2) return jsonError("Enter your name (at least 2 characters).", 400);

  const review = await addReview({ productId, rating, title: title || `${rating}-star review`, comment, fit, authorName, verifiedBuyer, uid: uid || undefined });
  const productReviews = await getReviews(productId);
  return jsonOk({ review, reviews: productReviews, summary: summarize(productReviews) }, 201);
});

export const DELETE = withApiHandler(async request => {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const rl = await enforceRateLimit(request, "admin-reviews", 60, 60);
  if (rl) return rl;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("Missing review id", 400);
  const next = await deleteReviewById(id);
  const admin = getAdminIdentity(request);
  await appendAudit(admin?.email, "delete_review", id, `Removed review #${id}`);
  return jsonOk({ reviews: next });
});
