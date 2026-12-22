(function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]; }); };
  var has = function (v) { return v != null && isFinite(v); };
  var inr = function (n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); };
  var compact = function (n) { n = Number(n || 0); return "₹" + (n >= 1e7 ? (n / 1e7).toFixed(2) + "Cr" : n >= 1e5 ? (n / 1e5).toFixed(2) + "L" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(Math.round(n))); };
  var num = function (n) { return has(n) ? Number(n).toLocaleString("en-IN") : "—"; };
  var pill = function (p) { if (!has(p) || p === 0) return ""; var up = p > 0; return '<span class="pill ' + (up ? "up" : "down") + '">' + (up ? "↑" : "↓") + " " + Math.abs(p).toFixed(2) + "%</span>"; };
  var ico = function (d) { return '<span class="ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg></span>'; };
  var I = {
    flame: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z",
    trend: "M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
  };

  function line(series, prev) {
    var w = 560, h = 250, L = 58, R = 16, T = 18, B = 34, n = (series || []).length;
    if (n < 2) return '<p class="muted">Not enough data yet.</p>';
    var vals = series.map(function (d) { return d.value; }).concat((prev || []).map(function (d) { return d.value; }));
    var max = Math.max.apply(null, vals.concat([1]));
    var X = function (i) { return L + i * (w - L - R) / (n - 1); };
    var Y = function (v) { return h - B - v / max * (h - T - B); };
    var path = function (a) { return a.map(function (d, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(d.value).toFixed(1); }).join(" "); };
    var last = series[n - 1], lx = X(n - 1), ly = Y(last.value), bx = Math.min(Math.max(lx - 70, L), w - 150);
    return '<svg class="linechart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Revenue trend">' +
      [0, 0.5, 1].map(function (f) { var y = Y(max * f); return '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + y + '" y2="' + y + '" class="grid"/>'; }).join("") +
      '<text x="0" y="' + (Y(max) + 4) + '" class="lbl">' + compact(max) + '</text><text x="0" y="' + (Y(0) + 4) + '" class="lbl">₹0</text>' +
      (prev && prev.length === n ? '<path d="' + path(prev) + '" class="ln prev"/>' : "") +
      '<path d="' + path(series) + '" class="ln cur"/>' +
      '<line x1="' + lx + '" y1="' + ly + '" x2="' + lx + '" y2="' + (h - B) + '" class="guide"/><circle cx="' + lx + '" cy="' + ly + '" r="5" class="pt"/>' +
      '<g transform="translate(' + bx + " " + Math.max(ly - 46, 2) + ')"><rect width="140" height="32" rx="16" class="tip"/><text x="14" y="21" class="tv">' + inr(last.value) + "</text></g>" +
      '<text x="' + L + '" y="' + (h - 8) + '" class="lbl">' + esc(series[0].label) + '</text><text x="' + (w - R) + '" y="' + (h - 8) + '" text-anchor="end" class="lbl">' + esc(last.label) + "</text></svg>";
  }

  function segbar(filled, pending, max) {
    var m = Math.max(max || 0, filled + pending, 1), a = filled / m * 100, b = pending / m * 100;
    var ticks = [0, 0.25, 0.5, 0.75, 1].map(function (f) { return "<span>" + compact(m * f) + "</span>"; }).join("");
    return '<div class="seg"><span class="f" style="width:' + a + '%"></span><span class="p" style="width:' + b + '%"></span><b class="chip" style="left:' + Math.max(8, Math.min(92, a)) + '%">' + inr(filled) + '</b></div><div class="ticks">' + ticks + "</div>";
  }

  function bars(vals) {
    if (!vals || !vals.length) return "";
    var m = Math.max.apply(null, vals.concat([1])), k = Math.max(vals.length - 5, 0);
    return '<div class="gbars" aria-hidden="true">' + vals.map(function (v, i) { return '<i class="' + (i >= k ? "hi" : "") + '" style="height:' + Math.max(8, v / m * 100) + '%"></i>'; }).join("") + "</div>";
  }

  function avatars(list) {
    var colors = ["#E8D9B5", "#CFE0A0", "#C9BDF0", "#F0C7C2"];
    var items = (list || []).slice(0, 4);
    if (!items.length) return "";
    return '<div class="avs">' + items.map(function (c, i) { return '<span style="background:' + colors[i % 4] + '" title="' + esc(c.name) + '">' + esc((c.name || "?").trim().charAt(0).toUpperCase()) + "</span>"; }).join("") + "</div>";
  }

  function click(sel) { var el = document.querySelector(sel); if (el) el.click(); }

  function mountBento(root, d) {
    if (!root) return;
    if (document.documentElement.getAttribute("data-ui") !== "modern" || !d) { root.innerHTML = ""; return; }
    var mult = has(d.revenueMonth) && d.revenuePrevMonth > 0 ? (d.revenueMonth / d.revenuePrevMonth) : null;
    var goalLine = has(d.goal) && d.goal > 0 ? d.goal : null;
    var status = '<span class="chip-s">' + (d.paymentMode === "live" ? "Payments live" : "Payments in test mode") + "</span>" + (d.codEnabled ? '<span class="chip-s">COD on</span>' : "");
    var peopleHtml = avatars(d.recentCustomers);
    root.innerHTML = '<div class="bento">' +
      '<div class="b-col">' +
        '<article class="b-card b-hero"><div class="b-big">' + (has(d.revenueMonth) ? compact(d.revenueMonth) : "—") + '</div><div class="b-sub"><span>Revenue</span>' + (has(d.rating) ? '<span class="star">★ ' + Number(d.rating).toFixed(1) + "</span>" : "") + "</div><p>" + (mult ? mult.toFixed(1) + "× compared with last month." : "This month so far.") + "</p></article>" +
        '<article class="b-card"><div class="b-head">' + ico(I.flame) + '<span class="micro">Monthly revenue</span></div><div class="b-row"><div class="b-num">' + (has(d.revenueMonth) ? inr(d.revenueMonth) : "—") + "</div>" + pill(d.revenueDeltaPct) + "</div>" +
          '<p class="muted">' + (has(d.revenueDeltaPct) && d.revenueDeltaPct !== 0 ? "Earnings " + (d.revenueDeltaPct > 0 ? "increased" : "decreased") + " <b>" + Math.abs(d.revenueDeltaPct).toFixed(1) + "%</b> than last month" : "No earlier period to compare yet") + "</p>" +
          segbar(d.revenueMonth || 0, d.pendingValue || 0, goalLine) +
          '<div class="mini3"><div><span class="micro">New customers</span><b>' + num(d.newCustomers) + '</b></div><div><span class="micro">Repeat</span><b>' + num(d.repeatCustomers) + '</b></div><div><span class="micro">Returns</span><b>' + (has(d.returnRate) ? Number(d.returnRate).toFixed(0) + "%" : "—") + "</b></div></div></article>" +
      "</div>" +
      '<div class="b-col">' +
        '<article class="b-card b-brand"><img src="/brand/zinabar-icon.png" alt="ZINABAR" width="64" height="64"><div><p class="micro">ZINABAR</p><h3>Surplus streetwear, delivered across India.</h3><div class="chips">' + status + "</div></div></article>" +
        '<article class="b-card"><div class="b-head">' + ico(I.trend) + '<span class="micro">Net revenue growth</span></div><div class="b-row"><div class="b-num">' + (has(d.revenueMonth) ? inr(d.revenueMonth) : "—") + "</div>" + pill(d.revenueDeltaPct) + "</div>" +
          '<p class="muted">Compared with the previous period</p>' + line(d.revenueSeries || [], d.prevSeries) + "</article>" +
        '<div class="b-pair"><article class="b-card b-dark"><span class="px" aria-hidden="true"></span><p class="micro">Today</p><div class="b-big sm">' + num(d.ordersToday) + " <small>orders</small></div>" + pill(d.ordersDeltaPct) + "</article>" +
          '<article class="b-card b-action"><p class="t">Launch checklist</p><p class="muted">' + (d.checklist ? d.checklist.done + " of " + d.checklist.total + " done" : "—") + '</p><button type="button" class="gbtn" id="bOpenChecklist">Open checklist</button></article></div>' +
      "</div>" +
      '<div class="b-col">' +
        '<article class="b-card"><div class="b-head between"><h3>Overview</h3><button class="pill-btn" type="button" id="bExport">Export CSV</button></div><table class="an-table"><thead><tr><th>Product</th><th>Price</th><th>Views</th><th>Orders</th></tr></thead><tbody>' +
          ((d.topProducts || []).length ? d.topProducts.slice(0, 5).map(function (p) { return "<tr><td>" + esc(p.name) + "</td><td>" + inr(p.price) + "</td><td>" + num(p.views) + "</td><td>" + num(p.orders) + "</td></tr>"; }).join("") : '<tr><td colspan="4" class="muted">No product activity yet</td></tr>') + "</tbody></table></article>" +
        '<div class="b-pair"><article class="b-card b-live"><span>Live updates</span><i class="live-dot" aria-hidden="true"></i></article>' + (peopleHtml ? '<article class="b-card b-people">' + peopleHtml + "</article>" : "") + "</div>" +
        '<article class="b-card"><div class="b-head between"><span class="b-head">' + ico(I.users) + '<span class="micro">Active visitors</span></span></div><h3 class="b-title">Returning visitors</h3>' +
          '<div class="b-split"><div><div class="b-num">' + (has(d.returningSharePct) ? Number(d.returningSharePct).toFixed(0) + "%" : "—") + " " + pill(d.visitorsDeltaPct) + '</div><p class="muted">New visitors ' + num(d.newVisitors) + "</p></div>" + bars(d.visitorsSeries) + "</div>" +
          '<div class="panel"><div><span class="micro">Peak hour</span><b>' + esc(d.peakHour || "—") + '</b></div><div><span class="micro">Conversion</span><b>' + (has(d.conversion) ? Number(d.conversion).toFixed(1) + "%" : "—") + '</b></div><div><span class="micro">Cart abandonment</span><b>' + (has(d.abandonRate) ? Number(d.abandonRate).toFixed(0) + "%" : "—") + "</b></div>" +
          '<p class="muted">See customer details more clearly. <a href="/admin/customers" id="bInsights">View customer insights</a></p></div></article>' +
      "</div></div>";

    var q = function (id) { return root.querySelector(id); };
    if (q("#bExport")) q("#bExport").onclick = function () { click('[data-c="export-csv"]'); };
    if (q("#bOpenChecklist")) q("#bOpenChecklist").onclick = function () { click('[data-nav="launch-checklist"]'); };
    if (q("#bInsights")) q("#bInsights").onclick = function (e) { e.preventDefault(); click('[data-nav="customers"]'); };
  }

  window.ZinabarCharts = { mountBento: mountBento, inr: inr, compact: compact };
})();
