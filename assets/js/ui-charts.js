(function () {
  var inr = function (n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c];
    });
  };
  var pill = function (p) {
    var num = Number(p || 0);
    var up = num >= 0;
    return '<span class="pill ' + (up ? "up" : "down") + '">' + (up ? "↑" : "↓") + " " + Math.abs(num).toFixed(2) + "%</span>";
  };

  function bars(vals, hi) {
    var list = (vals || []).length ? vals : [0];
    var m = Math.max.apply(null, list.concat([1]));
    return '<div class="bars" aria-hidden="true">' + list.map(function (v, i) {
      return '<i class="' + (i === hi ? "hi" : "") + '" style="height:' + Math.max(6, (v / m) * 100) + '%"></i>';
    }).join("") + "</div>";
  }

  function progress(value, max, label) {
    var pct = Math.min(100, max ? (value / max) * 100 : 0);
    return '<div class="progress" role="img" aria-label="' + esc(label || "") + '"><span style="width:' + pct + '%"></span><b style="left:' + Math.max(8, Math.min(92, pct)) + '%">' + esc(label || "") + "</b></div>";
  }

  function line(series, prev) {
    var w = 560, h = 220, p = 28, n = (series || []).length;
    if (n < 2) return '<p class="muted">Not enough data yet.</p>';
    var all = series.map(function (d) { return d.value; }).concat((prev || []).map(function (d) { return d.value; }));
    var max = Math.max.apply(null, all.concat([1]));
    var X = function (i) { return p + (i * (w - 2 * p)) / (n - 1); };
    var Y = function (v) { return h - p - (v / max) * (h - 2 * p); };
    var path = function (arr) {
      return arr.map(function (d, i) {
        return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(d.value).toFixed(1);
      }).join(" ");
    };
    var last = series[n - 1];
    var lx = X(n - 1);
    var ly = Y(last.value);
    var bx = Math.min(Math.max(lx - 52, 4), w - 108);
    return '<svg class="linechart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Revenue trend chart">' +
      '<line x1="' + p + '" y1="' + (h - p) + '" x2="' + (w - p) + '" y2="' + (h - p) + '" class="axis"/>' +
      (prev && prev.length === n ? '<path d="' + path(prev) + '" class="ln prev"/>' : "") +
      '<path d="' + path(series) + '" class="ln cur"/>' +
      '<line x1="' + lx + '" y1="' + ly + '" x2="' + lx + '" y2="' + (h - p) + '" class="guide"/>' +
      '<circle cx="' + lx + '" cy="' + ly + '" r="5" class="pt"/>' +
      '<g transform="translate(' + bx + " " + Math.max(ly - 40, 4) + ')"><rect width="104" height="26" rx="13" class="tip"/><text x="52" y="17" text-anchor="middle">' + inr(last.value) + "</text></g>" +
      '<text x="' + p + '" y="' + (h - 6) + '" class="lbl">' + esc(series[0].label) + "</text>" +
      '<text x="' + (w - p) + '" y="' + (h - 6) + '" text-anchor="end" class="lbl">' + esc(last.label) + "</text></svg>";
  }

  function mount(root, d) {
    if (!root || document.documentElement.getAttribute("data-ui") !== "modern" || !d) {
      if (root) root.innerHTML = "";
      return;
    }
    var f = d.funnel || [];
    var fmax = f.length ? Math.max(1, f[0].value || 1) : 1;
    var sparkVals = (d.revenueSeries || []).map(function (x) { return x.value; }).slice(-14);
    root.innerHTML =
      '<div class="an-grid">' +
      '<article class="an-card an-hero s4"><p class="eyebrow">Revenue today</p><h2 class="big">' + inr(d.revenueToday) + "</h2><p>" + (d.ordersToday || 0) + " orders · " + inr(d.aov) + " average</p></article>" +
      '<article class="an-card s4"><p class="micro">Visitors now</p><h3 class="big">' + (d.visitorsNow || 0) + " " + pill((d.deltas && d.deltas.visitors) || 0) + "</h3>" + bars(sparkVals, sparkVals.length - 1) + "</article>" +
      '<article class="an-card s4"><p class="micro">Items in carts now</p><h3 class="big">' + (d.cartsNow || 0) + '</h3><p class="muted">Conversion ' + Number(d.conversion || 0).toFixed(2) + "%</p></article>" +
      '<article class="an-card s8"><div class="an-head"><p class="micro">Revenue</p>' + pill((d.deltas && d.deltas.revenue) || 0) + "</div>" + line(d.revenueSeries || [], d.prevSeries) + "</article>" +
      '<article class="an-card s4"><p class="micro">Funnel</p>' + f.map(function (s) { return '<div class="fn"><span>' + esc(s.label) + "</span>" + progress(s.value, fmax, String(s.value)) + "</div>"; }).join("") + "</article>" +
      '<article class="an-card s8"><div class="an-head"><h3>Overview</h3><button class="pill-btn" type="button" id="anExport">Export CSV</button></div>' +
      '<table class="an-table"><thead><tr><th>Product</th><th>Price</th><th>Views</th><th>Orders</th></tr></thead><tbody>' +
      ((d.topProducts || []).length
        ? (d.topProducts || []).map(function (p) {
            return "<tr><td>" + esc(p.name) + "</td><td>" + inr(p.price) + "</td><td>" + (p.views || 0) + "</td><td>" + (p.orders || 0) + "</td></tr>";
          }).join("")
        : '<tr><td colspan="4" class="muted">No product activity in range.</td></tr>') +
      "</tbody></table></article>" +
      '<article class="an-card s4"><p class="micro">Live activity</p><ul class="feed" aria-live="polite">' +
      ((d.feed || []).length
        ? (d.feed || []).slice(0, 8).map(function (e) {
            return "<li><span>" + esc(e.text) + "</span><time>" + esc(e.time) + "</time></li>";
          }).join("")
        : '<li><span class="muted">No live events yet.</span></li>') +
      "</ul></article>" +
      "</div>";
    var ex = root.querySelector("#anExport");
    if (ex) {
      ex.addEventListener("click", function () {
        var old = document.querySelector('[data-c="export-csv"]');
        if (old) old.click();
      });
    }
  }

  window.ZinabarCharts = { mount: mount, inr: inr };
})();
