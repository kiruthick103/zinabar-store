import { enforceRateLimit, getAdminIdentity, requireAdmin, requireCustomer } from "../lib/auth.js";
import { jsonError, jsonOk, readJson, withApiHandler } from "../lib/http.js";
import { appendChatMessage, getChatThread, listChatThreads, markChatRead } from "../lib/store.js";

export const GET = withApiHandler(async request => {
  const sp = new URL(request.url).searchParams;
  if (sp.get("admin") === "1") {
    const denied = requireAdmin(request);
    if (denied) return denied;
    const rl = await enforceRateLimit(request, "admin-chat-read", 120, 60);
    if (rl) return rl;

    const uid = sp.get("uid") || "";
    if (uid) {
      await markChatRead(uid, "admin");
      const thread = await getChatThread(uid);
      const threads = await listChatThreads();
      return jsonOk({ thread, threads });
    }
    const threads = await listChatThreads();
    return jsonOk({ threads });
  }

  const rl = await enforceRateLimit(request, "chat-read", 120, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  await markChatRead(auth.user.uid, "customer");
  const thread = await getChatThread(auth.user.uid);
  return jsonOk({ thread });
});

export const POST = withApiHandler(async request => {
  const { data: body, errorResponse } = await readJson(request);
  if (errorResponse) return errorResponse;

  const text = String(body.text || "").trim().slice(0, 1000);
  if (!text) return jsonError("Message cannot be empty.", 400);

  if (body.asAdmin === true) {
    const denied = requireAdmin(request);
    if (denied) return denied;
    const rl = await enforceRateLimit(request, "admin-chat-write", 60, 60);
    if (rl) return rl;
    const admin = getAdminIdentity(request);
    const uid = String(body.uid || "").trim();
    if (!uid) return jsonError("Customer thread ID required.", 400);
    const thread = await appendChatMessage({
      uid,
      senderRole: "admin",
      senderName: admin?.email ? "ZINABAR Owner" : "Admin",
      text
    });
    const threads = await listChatThreads();
    return jsonOk({ thread, threads }, 201);
  }

  const rl = await enforceRateLimit(request, "chat-write", 30, 60);
  if (rl) return rl;
  const auth = await requireCustomer(request);
  if (auth.error) return auth.error;

  const thread = await appendChatMessage({
    uid: auth.user.uid,
    customerName: auth.user.name || (auth.user.email ? auth.user.email.split("@")[0] : "Customer"),
    customerEmail: auth.user.email || "",
    senderRole: "customer",
    senderName: auth.user.name || "Customer",
    text
  });
  return jsonOk({ thread }, 201);
});
