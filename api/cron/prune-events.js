import crypto from "node:crypto";
import { requireAdmin } from "../../lib/auth.js";
import { jsonError, jsonOk, withApiHandler } from "../../lib/http.js";
import { pruneOldEvents } from "../../lib/store.js";

function verifyCronSecret(request) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret) return false;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(secret, "utf8");
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const GET = withApiHandler(async request => {
  const hasCronAuth = verifyCronSecret(request);
  if (!hasCronAuth) {
    const denied = requireAdmin(request);
    if (denied) return jsonError("Unauthorized cron invocation", 401);
  }
  const result = await pruneOldEvents();
  return jsonOk({ ok: true, ...result });
});
