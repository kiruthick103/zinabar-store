/**
 * Admin Login Page client script (password & Google Supabase/Firebase auth).
 */
const msg = document.getElementById("msg");
const gBtn = document.getElementById("gBtn");
const lf = document.getElementById("lf");

if (lf) {
  lf.onsubmit = async e => {
    e.preventDefault();
    msg.textContent = "Signing in...";
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: e.target.password.value })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { msg.textContent = data.error || "Sign-in failed."; return; }
    location.href = data.redirect || "/admin/analytics";
  };
}

async function exchangeSupabaseSession(sb) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session?.access_token) return false;
  msg.textContent = "Verifying admin role...";
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: session.access_token })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { msg.textContent = data.error || "Access denied for this Google account."; return false; }
  location.href = data.redirect || "/admin/analytics";
  return true;
}

if (gBtn) {
  (async () => {
    try {
      const cfg = await (await fetch("/api/config")).json();
      if (cfg.supabaseGoogleEnabled && cfg.supabase) {
        const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm");
        const sb = createClient(cfg.supabase.url, cfg.supabase.anonKey);
        if (location.hash.includes("access_token") || location.search.includes("code=")) {
          await new Promise(r => setTimeout(r, 300));
          await exchangeSupabaseSession(sb);
        }
        gBtn.onclick = async () => {
          msg.textContent = "Redirecting to Google...";
          const ok = await exchangeSupabaseSession(sb);
          if (ok) return;
          const { error } = await sb.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: location.origin + "/admin/analytics" }
          });
          if (error) msg.textContent = error.message;
        };
      } else if (cfg.firebase?.apiKey) {
        const [{ initializeApp }, authMod] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js")
        ]);
        const app = initializeApp(cfg.firebase);
        const fbAuth = authMod.getAuth(app);
        const submitFbUser = async u => {
          if (!u) return false;
          msg.textContent = "Verifying admin role...";
          const idToken = await u.getIdToken();
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accessToken: idToken })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) { msg.textContent = data.error || "Access denied for this Google account."; return false; }
          location.href = data.redirect || "/admin/analytics";
          return true;
        };
        try {
          const red = await authMod.getRedirectResult(fbAuth);
          if (red?.user) await submitFbUser(red.user);
        } catch (err) {
          msg.textContent = err?.message || "Google sign-in failed.";
        }
        gBtn.onclick = async () => {
          msg.textContent = "Opening Google sign-in...";
          const provider = new authMod.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: "select_account" });
          try {
            const cred = await authMod.signInWithPopup(fbAuth, provider);
            await submitFbUser(cred.user);
          } catch (err) {
            if (err?.code === "auth/popup-blocked" || err?.code === "auth/operation-not-supported-in-this-environment") {
              await authMod.signInWithRedirect(fbAuth, provider);
            } else if (err?.code !== "auth/popup-closed-by-user") {
              msg.textContent = err?.message || "Google sign-in failed.";
            }
          }
        };
      } else {
        msg.textContent = "Google Sign-In provider is not configured.";
      }
    } catch (err) {
      msg.textContent = err?.message || "Could not initialize Google Sign-In.";
    }
  })();
}
