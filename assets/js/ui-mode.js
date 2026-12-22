(function () {
  var KEY = "zinabar_ui";
  var FONTS = "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Inter:wght@400;500;600&display=swap";
  var root = document.documentElement;

  function loadFonts() {
    if (document.getElementById("ui-fonts")) return;
    var l = document.createElement("link");
    l.id = "ui-fonts";
    l.rel = "stylesheet";
    l.href = FONTS;
    document.head.appendChild(l);
  }

  function toast(msg) {
    var t = document.createElement("div");
    t.setAttribute("role", "status");
    t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14110F;color:#fff;padding:10px 16px;border-radius:999px;font:500 13px system-ui;z-index:99999";
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function sync() {
    var b = document.getElementById("uiModeToggle");
    if (!b) return;
    var m = root.getAttribute("data-ui") || "classic";
    b.setAttribute("aria-pressed", m === "modern" ? "true" : "false");
    var label = b.querySelector(".ui-toggle__label");
    if (label) {
      label.textContent = m === "modern" ? "Modern site · switch to old" : "Old site · switch to modern";
    }
  }

  function apply(mode) {
    var next = mode === "modern" ? "modern" : "classic";
    root.setAttribute("data-ui", next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
    if (next === "modern") loadFonts();
    window.dispatchEvent(new CustomEvent("zinabar:ui", { detail: { mode: next } }));
    sync();
  }

  async function pull() {
    if (new URLSearchParams(location.search).get("ui")) return;
    try {
      var r = await fetch("/api/ui-mode", { cache: "no-store" });
      if (!r.ok) return;
      var j = await r.json();
      if (j.mode && j.mode !== root.getAttribute("data-ui")) apply(j.mode);
    } catch (e) {}
  }

  async function toggle() {
    var b = document.getElementById("uiModeToggle");
    var next = root.getAttribute("data-ui") === "modern" ? "classic" : "modern";
    if (b) b.disabled = true;
    try {
      var f = window.adminFetch || fetch;
      var r = await f("/api/ui-mode", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: next })
      });
      if (!r.ok) throw new Error("save failed");
      apply(next);
      toast(next === "modern" ? "Website switched to the modern look" : "Website switched back to the old look");
    } catch (e) {
      toast("Could not switch. Nothing was changed.");
    }
    if (b) b.disabled = false;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("uiModeToggle");
    if (b) b.addEventListener("click", toggle);
    if (root.getAttribute("data-ui") === "modern") loadFonts();
    sync();
    pull();
  });

  window.ZinabarUI = { apply: apply, toggle: toggle, pull: pull };
})();
