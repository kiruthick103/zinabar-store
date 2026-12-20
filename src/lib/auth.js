/**
 * Client-side Supabase + Firebase authentication & customer/admin session synchronization.
 */
import { $, state, store, trackEvent } from "./state.js";

export async function getAuthToken() {
  if (state.fbNativeUser) {
    try { return await state.fbNativeUser.getIdToken(); } catch { return ""; }
  }
  if (!state.sbClient) return "";
  try {
    const { data } = await state.sbClient.auth.getSession();
    return data?.session?.access_token || "";
  } catch {
    return "";
  }
}

function normalizeFbUser(u) {
  if (!u) return null;
  return {
    uid: u.uid,
    id: u.uid,
    email: u.email || "",
    displayName: u.displayName || (u.email ? u.email.split("@")[0] : "ZINABAR Member"),
    photoURL: u.photoURL || "",
    getIdToken: () => u.getIdToken()
  };
}

function normalizeSbUser(u) {
  if (!u) return null;
  const meta = u.user_metadata || {};
  return {
    uid: u.id,
    id: u.id,
    email: u.email || "",
    displayName: meta.full_name || meta.name || (u.email ? u.email.split("@")[0] : "ZINABAR Member"),
    photoURL: meta.avatar_url || meta.picture || "",
    getIdToken: getAuthToken
  };
}

export async function syncAdminSession(user, forceAttempt = false) {
  if (!user) { state.isAdminUser = false; return false; }
  try {
    const sRes = await fetch("/api/admin/session");
    if (sRes.ok) {
      const sData = await sRes.json().catch(() => ({}));
      if (sData.authenticated) {
        if (!user.email || !sData.adminEmail || sData.adminEmail.toLowerCase() === user.email.toLowerCase()) {
          state.isAdminUser = true;
          return true;
        }
      }
    }
    const checkedKey = "zinabar_admin_checked";
    if (!forceAttempt && sessionStorage.getItem(checkedKey) === user.uid) {
      state.isAdminUser = false;
      return false;
    }
    const accessToken = await getAuthToken();
    if (!accessToken) return false;
    const lRes = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken })
    });
    sessionStorage.setItem(checkedKey, user.uid);
    if (lRes.ok) {
      state.isAdminUser = true;
      return true;
    }
  } catch {}
  state.isAdminUser = false;
  return false;
}

export async function syncServerOrders(hooks = {}) {
  if (!state.fbUser) return;
  try {
    const idToken = await state.fbUser.getIdToken();
    const res = await fetch("/api/orders", { headers: { Authorization: `Bearer ${idToken}` } });
    if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
      const d = await res.json();
      if (Array.isArray(d.orders)) {
        state.orders = d.orders;
        store("orders", state.orders);
        hooks.renderProfMenu?.();
        if ((location.pathname.startsWith("/account") || location.hash.startsWith("#account")) && state.accTab === "orders") {
          hooks.renderAccountPageOnly?.();
        }
      }
    }
  } catch {}
}

function subscribeCustomerOrdersRealtime(uid, hooks) {
  if (!state.sbClient || !uid || !/^[0-9a-f-]{36}$/i.test(uid)) return;
  if (state.ordRtChannel) {
    try { state.sbClient.removeChannel(state.ordRtChannel); } catch {}
    state.ordRtChannel = null;
  }
  state.ordRtChannel = state.sbClient.channel("cust-orders-" + uid)
    .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: "user_id=eq." + uid }, () => {
      syncServerOrders(hooks);
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "order_status_history" }, () => {
      syncServerOrders(hooks);
    })
    .subscribe();
}

export async function initAuth(hooks) {
  try {
    const res = await fetch("/api/config");
    if (!res.ok || !(res.headers.get("content-type") || "").includes("application/json")) return;
    const cfg = await res.json();
    if (cfg.razorpayKeyId) state.RAZORPAY_KEY_ID = cfg.razorpayKeyId;
    state.PAYMENT_MODE = cfg.paymentMode || "test";
    state.ONLINE_PAY_ENABLED = Boolean(cfg.onlinePaymentConfigured);
    if (Array.isArray(cfg.shipRates) && cfg.shipRates.length) state.SHIP = cfg.shipRates;
    if (cfg.settings) {
      state.SETTINGS = { ...state.SETTINGS, ...cfg.settings };
      hooks.applySettingsToUi?.();
    }
    if (Array.isArray(cfg.cats) && cfg.cats.length) state.CATS = cfg.cats;
    if (cfg.subcats) state.SUBCATS = cfg.subcats;
    state.useSupabaseGoogle = Boolean(cfg.supabaseGoogleEnabled);

    const handleUser = async normalized => {
      const prevUid = state.fbUser?.uid || "";
      state.fbUser = normalized;
      if (state.fbUser) {
        await Promise.all([hooks.loadProfile?.(), syncServerOrders(hooks), syncAdminSession(state.fbUser, false)]);
        if (state.fbUser.uid !== prevUid) {
          subscribeCustomerOrdersRealtime(state.fbUser.uid, hooks);
          trackEvent("login", { page: location.pathname + location.hash });
        }
        const flow = sessionStorage.getItem("zinabar_oauth_flow");
        if (flow) {
          sessionStorage.removeItem("zinabar_oauth_flow");
          if (state.isAdminUser && flow !== "bag") { location.href = "/admin/analytics"; return; }
          if (flow === "bag") hooks.openBag?.();
          else if (flow === "account") hooks.openAccountTab?.("details");
        }
      } else {
        state.profileData = null;
        state.isAdminUser = false;
        if (state.ordRtChannel) {
          try { state.sbClient?.removeChannel(state.ordRtChannel); } catch {}
          state.ordRtChannel = null;
        }
      }
      hooks.renderProfMenu?.();
      if (location.pathname.startsWith("/account") || location.hash.startsWith("#account")) hooks.renderAccountPage?.();
      if ($("bagDrawer")?.open) hooks.openBag?.();
    };

    if (cfg.supabase) {
      const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm");
      state.sbClient = createClient(cfg.supabase.url, cfg.supabase.anonKey);
      const { data: { session } } = await state.sbClient.auth.getSession();
      state.sbSessionUser = session?.user || null;
      if (state.sbSessionUser) await handleUser(normalizeSbUser(state.sbSessionUser));
      state.sbClient.auth.onAuthStateChange((_event, nextSession) => {
        state.sbSessionUser = nextSession?.user || null;
        if (!state.sbSessionUser && state.fbNativeUser) return;
        handleUser(state.sbSessionUser ? normalizeSbUser(state.sbSessionUser) : null);
      });
    }

    if (cfg.firebase?.apiKey) {
      const [{ initializeApp }, authMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js")
      ]);
      state.fbAuthMod = authMod;
      const app = initializeApp(cfg.firebase);
      state.fbAuthObj = authMod.getAuth(app);
      try {
        const red = await authMod.getRedirectResult(state.fbAuthObj);
        if (red?.user) {
          state.fbNativeUser = red.user;
          await handleUser(normalizeFbUser(red.user));
        }
      } catch {}
      authMod.onAuthStateChanged(state.fbAuthObj, u => {
        state.fbNativeUser = u || null;
        if (state.fbNativeUser) handleUser(normalizeFbUser(state.fbNativeUser));
        else if (!state.sbSessionUser) handleUser(null);
      });
    }
  } catch {}
}

export async function signInEmail(e) {
  e.preventDefault();
  const f = e.target;
  const m = $("emAuthMsg");
  if (!state.sbClient) { if (m) m.textContent = "Supabase Auth is not configured."; return; }
  const email = f.email.value.trim();
  const password = f.password.value;
  if (m) m.textContent = "Signing in...";
  const { error } = await state.sbClient.auth.signInWithPassword({ email, password });
  if (error && m) { m.textContent = error.message; return; }
  if (m) m.textContent = "";
}

export async function signUpEmail(f) {
  if (!f) return;
  const m = $("emAuthMsg");
  if (!state.sbClient) { if (m) m.textContent = "Supabase Auth is not configured."; return; }
  const email = f.email.value.trim();
  const password = f.password.value;
  if (!email || password.length < 6) { if (m) m.textContent = "Enter a valid email and 6+ char password."; return; }
  if (m) m.textContent = "Creating account...";
  const { data, error } = await state.sbClient.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + "/account" } });
  if (error) { if (m) m.textContent = error.message; return; }
  if (!data.session && m) m.textContent = "Check your email to confirm your account, then sign in.";
}

export async function signInGoogle(opts = {}, toastFn) {
  const m = $("coAuthMsg") || $("emAuthMsg");
  if (state.useSupabaseGoogle && state.sbClient) {
    try {
      try { sessionStorage.setItem("zinabar_oauth_flow", opts.reopenBag ? "bag" : "account"); } catch {}
      const { error } = await state.sbClient.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: location.origin + (opts.reopenBag ? "/" : "/account") }
      });
      if (error) throw error;
    } catch (err) {
      if (m) m.textContent = err?.message || "Google sign-in failed.";
      else toastFn?.(err?.message || "Google sign-in failed.");
    }
    return;
  }
  if (state.fbAuthObj && state.fbAuthMod) {
    try {
      try { sessionStorage.setItem("zinabar_oauth_flow", opts.reopenBag ? "bag" : "account"); } catch {}
      const provider = new state.fbAuthMod.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await state.fbAuthMod.signInWithPopup(state.fbAuthObj, provider);
    } catch (err) {
      if (err?.code === "auth/popup-blocked" || err?.code === "auth/operation-not-supported-in-this-environment") {
        const provider = new state.fbAuthMod.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await state.fbAuthMod.signInWithRedirect(state.fbAuthObj, provider);
        return;
      }
      if (err?.code === "auth/popup-closed-by-user") return;
      if (m) m.textContent = err?.message || "Google sign-in failed.";
      else toastFn?.(err?.message || "Google sign-in failed.");
    }
    return;
  }
  const msg = "Google Sign-In is still initializing or not configured yet. Please wait a second and try again.";
  if (m) m.textContent = msg;
  else toastFn?.(msg);
}

export async function signOutGoogle(hooks = {}) {
  try { sessionStorage.removeItem("zinabar_admin_checked"); sessionStorage.removeItem("zinabar_oauth_flow"); } catch {}
  if (state.isAdminUser) {
    try { await fetch("/api/admin/logout", { method: "POST" }); } catch {}
  }
  if (state.fbAuthObj && state.fbAuthMod) await state.fbAuthMod.signOut(state.fbAuthObj).catch(() => {});
  if (state.sbClient) await state.sbClient.auth.signOut().catch(() => {});
  state.fbNativeUser = null;
  state.sbSessionUser = null;
  state.fbUser = null;
  state.profileData = null;
  state.isAdminUser = false;
  hooks.renderProfMenu?.();
  if (location.pathname.startsWith("/account") || location.hash.startsWith("#account")) hooks.renderAccountPage?.();
  if ($("bagDrawer")?.open) hooks.openBag?.();
}
