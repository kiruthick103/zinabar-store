/* Pre-paint redirect gate for campaign/filter links only.
 * Plain "/" always displays the ZINABAR editorial intro page normally. */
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
    }
  } catch (_err) {}
})();
