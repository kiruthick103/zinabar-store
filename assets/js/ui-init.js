(function () {
  try {
    var q = new URLSearchParams(location.search).get("ui");
    var m = (q === "modern" || q === "classic")
      ? q
      : (localStorage.getItem("zinabar_ui") || "classic");
    document.documentElement.setAttribute("data-ui", m);
  } catch (e) {
    document.documentElement.setAttribute("data-ui", "classic");
  }
})();
