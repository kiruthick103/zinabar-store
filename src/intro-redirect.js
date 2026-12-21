/* Synchronous pre-paint redirect gate for the ZINABAR editorial intro page. */
(function () {
  try {
    var sp = new URLSearchParams(location.search);
    if (sp.get("intro") === "1") return;

    var bypassKeys = ["cat", "sub", "q", "ref", "product", "fbclid", "gclid"];
    var hasCampaign = false;
    sp.forEach(function (_v, k) {
      if (k.indexOf("utm_") === 0 || bypassKeys.indexOf(k) !== -1) hasCampaign = true;
    });
    if (hasCampaign) {
      location.replace("/shop" + location.search + location.hash);
      return;
    }

    var seen = false;
    try {
      seen = localStorage.getItem("zn_intro_seen") === "1";
    } catch (_e) {}
    if (!seen && /(?:^|;\s*)zn_intro_seen=1/.test(document.cookie || "")) {
      seen = true;
    }
    if (seen) {
      location.replace("/shop");
      return;
    }

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      location.replace("/shop");
    }
  } catch (_err) {}
})();
