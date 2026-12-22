(function () {
  /* ---------- helpers ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var has = function (v) { return v != null && v !== '' && isFinite(v); };
  var inr = function (n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); };
  var compact = function (n) { n = Number(n || 0); return '₹' + (n >= 1e7 ? (n / 1e7).toFixed(2) + 'Cr' : n >= 1e5 ? (n / 1e5).toFixed(2) + 'L' : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(Math.round(n))); };
  var FMT = {
    inr: inr, compact: compact,
    int: function (n) { return Number(n).toLocaleString('en-IN'); },
    pct0: function (n) { return Number(n).toFixed(0) + '%'; },
    pct1: function (n) { return Number(n).toFixed(1) + '%'; }
  };
  var num = function (n) { return has(n) ? FMT.int(n) : '—'; };
  var cnt = function (v, fmt) { return has(v) ? '<span data-count="' + Number(v) + '" data-fmt="' + fmt + '">' + FMT[fmt](v) + '</span>' : '—'; };
  var pill = function (p) { if (!has(p) || Number(p) === 0) return ''; var up = p > 0; return '<span class="pill ' + (up ? 'up' : 'down') + '">' + (up ? '↑' : '↓') + ' ' + Math.abs(p).toFixed(2) + '%</span>'; };
  var reduced = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var ico = function (d) { return '<span class="ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg></span>'; };
  var I = {
    flame: 'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z',
    trend: 'M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'
  };

  /* ---------- scales ---------- */
  function niceStep(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw || 1))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function niceScale(max, n) { max = Math.max(Number(max) || 0, 100); var step = niceStep(max / (n || 4)); return { step: step, max: step * Math.ceil(max / step) }; }
  function ticks(sc) { var a = [], v = 0; while (v <= sc.max + 1e-9) { a.push(v); v += sc.step; } return a; }

  /* smooth monotone curve (never dips below the data, no overshoot) */
  function smooth(p) {
    var n = p.length, i, dx = [], m = [], t = [];
    if (n < 2) return '';
    for (i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
      var a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) { var k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
    }
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      d += ' C' + (p[i][0] + dx[i] / 3).toFixed(1) + ' ' + (p[i][1] + t[i] * dx[i] / 3).toFixed(1) + ',' +
        (p[i + 1][0] - dx[i] / 3).toFixed(1) + ' ' + (p[i + 1][1] - t[i + 1] * dx[i] / 3).toFixed(1) + ',' +
        p[i + 1][0].toFixed(1) + ' ' + p[i + 1][1].toFixed(1);
    }
    return d;
  }

  /* ---------- ActivityRibbon (interactive scrubber spline chart) ---------- */
  var ribbonUid = 0;
  function traceRibbon(data, rounded) {
    var values = data.map(function (p) { return Math.max(0, Number(p.value) || 0); });
    var rawPeak = values.reduce(function (m, v) { return Math.max(v, m); }, 0);
    var top;
    if (rawPeak <= 0) {
      top = 100;
    } else {
      var order = Math.pow(10, Math.floor(Math.log10(rawPeak)));
      top = Math.ceil(rawPeak / order) * order;
      if (top < 2) top = 2;
    }
    var last = values.length - 1;
    var y = values.map(function (v) { return 100 - (v / top) * 100; });
    var tangent = y.map(function (v, i) {
      var left = i > 0 ? v - y[i - 1] : 0;
      var right = i < last ? y[i + 1] - v : 0;
      if (i === 0) return right;
      if (i === last) return left;
      return left * right > 0 ? (2 * left * right) / (left + right) : 0;
    });
    var step = 1000 / Math.max(1, last);
    var d = y.map(function (v, i) {
      if (i === 0) return 'M0 ' + v.toFixed(2);
      if (!rounded) return 'L' + (i * step).toFixed(2) + ' ' + v.toFixed(2);
      return 'C' + ((i - 2 / 3) * step).toFixed(2) + ' ' + (y[i - 1] + tangent[i - 1] / 3).toFixed(2) + ' ' +
        ((i - 1 / 3) * step).toFixed(2) + ' ' + (v - tangent[i] / 3).toFixed(2) + ' ' +
        (i * step).toFixed(2) + ' ' + v.toFixed(2);
    }).join('');
    var sampleY = function (f) {
      if (last < 1) return y[0] != null ? y[0] : 100;
      var i = Math.min(Math.floor(f * last), last - 1);
      if (i < 0) i = 0;
      var u = f * last - i;
      if (!rounded) return y[i] + (y[i + 1] - y[i]) * u;
      return y[i] + (y[i + 1] - y[i]) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * tangent[i] - u * tangent[i + 1]);
    };
    return { d: last === 0 ? 'M0 ' + y[0].toFixed(2) + 'H1000' : d, sampleY: sampleY, top: top };
  }

  function activityRibbonHtml(series, opts) {
    opts = opts || {};
    var n = series.length;
    if (n < 2) return '<p class="muted">Not enough data yet.</p>';
    var id = 'ar' + (++ribbonUid);
    var g = traceRibbon(series, true);
    var sel = n - 1;
    var cur = series[sel];
    var frac = n > 1 ? sel / (n - 1) : 0.5;
    var prevVal = sel > 0 ? Number(series[sel - 1].value) : null;
    var delta = prevVal > 0 ? ((Number(cur.value) - prevVal) / prevVal) * 100 : (has(opts.fallbackDelta) ? Number(opts.fallbackDelta) : null);
    var measure = series.reduce(function (w, p) { var s = inr(p.value); return s.length > w.length ? s : w; }, '');
    var scale = [g.top, g.top / 2, 0];
    var tickIdxs = [];
    [0, Math.floor(n / 2), n - 1].forEach(function (idx) { if (tickIdxs.indexOf(idx) === -1) tickIdxs.push(idx); });
    var deltaHtml = delta != null && isFinite(delta)
      ? '<span class="ar-delta" data-ar-delta data-up="' + (delta >= 0) + '" title="' + delta.toFixed(1) + '% change">' +
          '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (delta < 0 ? ' style="transform:scaleY(-1)"' : '') + '>' +
            '<path d="' + (delta === 0 ? 'M2 8h12' : 'M1.5 11.5 6 7l3 3 5.5-6M10 4h4.5v4.5') + '"/>' +
          '</svg>' +
          '<span data-ar-delta-txt>' + (delta > 0 ? '+' : '') + delta.toFixed(1) + '%</span>' +
        '</span>'
      : '<span class="ar-delta" data-ar-delta hidden><span data-ar-delta-txt></span></span>';

    return '<div class="activity-ribbon" data-ar-id="' + id + '" style="--ac-ink:#7B61C9;--ac-x:' + (frac * 100).toFixed(2) + '%;--ac-y:' + g.sampleY(frac).toFixed(2) + '%">' +
      '<div class="activity-ribbon__header">' +
        '<span class="activity-ribbon__label">' +
          '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 12V9m4 3V4m4 8V7m4 5V2"/></svg>' +
          esc(opts.label || 'Net revenue growth') +
        '</span>' +
        deltaHtml +
      '</div>' +
      '<div class="activity-ribbon__line">' +
        '<span class="activity-ribbon__number" data-measure="' + esc(measure) + '"><span data-ar-val>' + inr(cur.value) + '</span></span>' +
        (opts.unit ? '<span class="activity-ribbon__unit">' + esc(opts.unit) + '</span>' : '') +
      '</div>' +
      '<div class="activity-ribbon__chart">' +
        '<div role="slider" aria-label="' + esc(opts.label || 'Revenue trend') + '" aria-valuetext="' + esc(cur.label + ', ' + inr(cur.value)) + '" aria-valuenow="' + sel + '" aria-valuemin="0" aria-valuemax="' + (n - 1) + '" tabindex="0" class="activity-ribbon__plot" data-engaged="false">' +
          scale.map(function (_, i) { return '<span aria-hidden="true" class="activity-ribbon__guide" style="top:' + (i * 50) + '%"></span>'; }).join('') +
          '<svg aria-hidden="true" class="activity-ribbon__curve" viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none">' +
            '<defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse"><stop stop-color="var(--ac-ink)" stop-opacity=".4"/><stop offset="1" stop-color="var(--ac-ink)" stop-opacity=".02"/></linearGradient></defs>' +
            '<path d="' + g.d + '" vector-effect="non-scaling-stroke" stroke="currentColor" opacity=".2" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<g style="clip-path:inset(-10% calc(100% - var(--ac-x)) -10% -1%)">' +
              '<path d="' + g.d + 'L1000 100H0Z" fill="url(#' + id + ')"/>' +
              '<path d="' + g.d + '" vector-effect="non-scaling-stroke" stroke="var(--ac-ink)" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</g>' +
          '</svg>' +
          '<div class="activity-ribbon__hairline" aria-hidden="true"></div>' +
          '<div class="activity-ribbon__point" aria-hidden="true"></div>' +
          tickIdxs.map(function (idx) {
            var at = n === 1 ? 0.5 : idx / (n - 1);
            return '<span aria-hidden="true" data-tick="' + at + '" class="activity-ribbon__tick" style="left:' + (at * 100) + '%;transform:translateX(-' + (at * 100) + '%);opacity:0">' + esc(series[idx].label) + '</span>';
          }).join('') +
          '<span data-stamp="" class="activity-ribbon__stamp" aria-hidden="true">' + esc(cur.label) + '</span>' +
        '</div>' +
        '<div class="activity-ribbon__scale" aria-hidden="true">' + scale.map(function (v) { return '<span>' + compact(v) + '</span>'; }).join('') + '</div>' +
      '</div>' +
    '</div>';
  }

  function initRibbons(root, d) {
    var series = d.revenueSeries || [];
    if (series.length < 2) return;
    var g = traceRibbon(series, true);
    var n = series.length;
    root.querySelectorAll('.activity-ribbon').forEach(function (wrap) {
      var plot = wrap.querySelector('.activity-ribbon__plot');
      var stamp = wrap.querySelector('[data-stamp]');
      var valEl = wrap.querySelector('[data-ar-val]');
      var deltaBox = wrap.querySelector('[data-ar-delta]');
      var deltaTxt = wrap.querySelector('[data-ar-delta-txt]');
      var ticks = Array.prototype.slice.call(wrap.querySelectorAll('[data-tick]'));
      if (!plot || !stamp) return;

      var cur = n - 1;
      var frac = cur / (n - 1);
      var animFrame = 0;

      function layoutLabels(f) {
        var w = plot.clientWidth;
        if (!w) return;
        var half = stamp.offsetWidth / 2;
        var x = Math.min(w - 12, Math.max(12, w * f));
        ticks.forEach(function (tk) {
          var left = Number(tk.getAttribute('data-tick')) * (w - tk.offsetWidth);
          var right = left + tk.offsetWidth;
          var gap = Math.max(left - x, x - right) - half;
          tk.style.opacity = String(Math.max(0, Math.min(1, (gap - 4) / 12)));
        });
      }

      function animateTo(targetF) {
        cancelAnimationFrame(animFrame);
        if (reduced()) {
          frac = targetF;
          plot.style.setProperty('--ac-x', (frac * 100) + '%');
          plot.style.setProperty('--ac-y', g.sampleY(frac) + '%');
          layoutLabels(frac);
          return;
        }
        var from = frac;
        var dur = Math.min(240, 70 + Math.abs(from - targetF) * 320);
        var start = performance.now();
        function step(now) {
          var t = dur ? Math.max(0, Math.min(1, (now - start) / dur)) : 1;
          frac = targetF + (from - targetF) * Math.pow(1 - t, 3);
          plot.style.setProperty('--ac-x', (frac * 100) + '%');
          plot.style.setProperty('--ac-y', g.sampleY(frac) + '%');
          layoutLabels(frac);
          if (t < 1 && from !== targetF) animFrame = requestAnimationFrame(step);
        }
        animFrame = requestAnimationFrame(step);
      }

      function choose(i) {
        var next = Math.max(0, Math.min(n - 1, Math.round(i)));
        if (next === cur) return;
        cur = next;
        var item = series[cur];
        var vText = inr(item.value);
        if (valEl) valEl.textContent = vText;
        stamp.textContent = item.label;
        plot.setAttribute('aria-valuenow', String(cur));
        plot.setAttribute('aria-valuetext', item.label + ', ' + vText);
        if (deltaBox && deltaTxt) {
          var prevVal = cur > 0 ? Number(series[cur - 1].value) : null;
          var pct = prevVal > 0 ? ((Number(item.value) - prevVal) / prevVal) * 100 : null;
          if (pct != null && isFinite(pct)) {
            deltaBox.hidden = false;
            deltaBox.setAttribute('data-up', String(pct >= 0));
            deltaBox.setAttribute('title', pct.toFixed(1) + '% from the previous day');
            var svg = deltaBox.querySelector('svg');
            if (svg) svg.style.transform = pct < 0 ? 'scaleY(-1)' : '';
            deltaTxt.textContent = (pct > 0 ? '+' : '') + pct.toFixed(1) + '%';
          } else {
            deltaBox.hidden = true;
          }
        }
        animateTo(n > 1 ? cur / (n - 1) : 0.5);
      }

      function point(ev) {
        var r = plot.getBoundingClientRect();
        if (r.width) choose(((n - 1) * (ev.clientX - r.left)) / r.width);
      }

      plot.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') plot.setAttribute('data-engaged', 'true'); });
      plot.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || (plot.hasPointerCapture && plot.hasPointerCapture(e.pointerId))) point(e); });
      plot.addEventListener('pointerdown', function (e) {
        if (!e.isPrimary || e.button !== 0) return;
        if (plot.setPointerCapture) plot.setPointerCapture(e.pointerId);
        plot.focus({ preventScroll: true });
        plot.setAttribute('data-engaged', 'true');
        point(e);
      });
      plot.addEventListener('pointerleave', function (e) { if (!plot.hasPointerCapture || !plot.hasPointerCapture(e.pointerId)) plot.setAttribute('data-engaged', 'false'); });
      plot.addEventListener('focus', function () { plot.setAttribute('data-engaged', 'true'); });
      plot.addEventListener('blur', function () { plot.setAttribute('data-engaged', 'false'); });
      plot.addEventListener('keydown', function (e) {
        var page = Math.max(1, Math.floor(n / 10));
        var map = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowUp: cur + 1, ArrowRight: cur + 1, Home: 0, End: n - 1, PageUp: cur + page, PageDown: cur - page };
        if (Object.prototype.hasOwnProperty.call(map, e.key)) { e.preventDefault(); choose(map[e.key]); }
      });

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { layoutLabels(frac); });
        ro.observe(plot);
        ro.observe(stamp);
      }
      layoutLabels(frac);
    });
  }

  /* ---------- interactive line chart ---------- */
  var uid = 0;
  function lineChart(series, prev) {
    var n = series.length;
    if (n < 2) return '<p class="muted">Not enough data yet.</p>';
    var w = 520, h = 270, L = 54, R = 14, T = 16, B = 34, id = 'g' + (++uid);
    var hasPrev = prev && prev.length === n;
    var vals = series.map(function (d) { return d.value; }).concat(hasPrev ? prev.map(function (d) { return d.value; }) : []);
    var sc = niceScale(Math.max.apply(null, vals.concat([1])), 4);
    var X = function (i) { return L + i * (w - L - R) / (n - 1); };
    var Y = function (v) { return h - B - v / sc.max * (h - T - B); };
    var pts = series.map(function (d, i) { return [X(i), Y(d.value)]; });
    var line = smooth(pts);
    var area = line + ' L' + X(n - 1).toFixed(1) + ' ' + Y(0).toFixed(1) + ' L' + X(0).toFixed(1) + ' ' + Y(0).toFixed(1) + ' Z';
    var peak = 0; series.forEach(function (d, i) { if (d.value >= series[peak].value) peak = i; });
    var mid = n > 8 ? Math.round((n - 1) / 2) : -1;
    var svg = '<svg class="linechart" viewBox="0 0 ' + w + ' ' + h + '" role="img" tabindex="0" aria-label="Revenue trend. Use the arrow keys to inspect each day.">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7B61C9" stop-opacity=".22"/><stop offset="1" stop-color="#7B61C9" stop-opacity="0"/></linearGradient></defs>' +
      ticks(sc).map(function (v) { var y = Y(v); return '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (L - 10) + '" y="' + (y + 4) + '" text-anchor="end" class="lbl">' + compact(v) + '</text>'; }).join('') +
      '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      (hasPrev ? '<path d="' + smooth(prev.map(function (d, i) { return [X(i), Y(d.value)]; })) + '" class="ln prev"/>' : '') +
      '<path d="' + line + '" class="ln cur"/>' +
      '<line class="guide" x1="0" x2="0" y1="' + T + '" y2="' + (h - B) + '"/><circle class="pt" r="5.5" cx="0" cy="0"/>' +
      '<text x="' + L + '" y="' + (h - 8) + '" class="lbl">' + esc(series[0].label) + '</text>' +
      (mid > 0 ? '<text x="' + X(mid) + '" y="' + (h - 8) + '" text-anchor="middle" class="lbl">' + esc(series[mid].label) + '</text>' : '') +
      '<text x="' + (w - R) + '" y="' + (h - 8) + '" text-anchor="end" class="lbl">' + esc(series[n - 1].label) + '</text>' +
      '<rect class="hit" x="' + L + '" y="0" width="' + (w - L - R) + '" height="' + h + '" fill="transparent"/></svg>';
    return '<div class="ch-wrap" data-peak="' + peak + '">' + svg + '<div class="ch-tip" role="status" aria-live="polite"></div></div>';
  }
  function initCharts(root, d) {
    var series = d.revenueSeries || [], prev = d.prevSeries || [];
    root.querySelectorAll('.ch-wrap').forEach(function (wrap) {
      var svg = wrap.querySelector('svg'), tip = wrap.querySelector('.ch-tip'), guide = svg.querySelector('.guide'), pt = svg.querySelector('.pt'), hit = svg.querySelector('.hit');
      var vb = svg.viewBox.baseVal, n = series.length, L = 54, R = 14, T = 16, B = 34, w = vb.width, h = vb.height;
      var vals = series.map(function (x) { return x.value; }).concat(prev.length === n ? prev.map(function (x) { return x.value; }) : []);
      var sc = niceScale(Math.max.apply(null, vals.concat([1])), 4);
      var X = function (i) { return L + i * (w - L - R) / (n - 1); }, Y = function (v) { return h - B - v / sc.max * (h - T - B); };
      var cur = Number(wrap.getAttribute('data-peak')) || 0, home = cur;
      function show(i) {
        i = Math.max(0, Math.min(n - 1, i)); cur = i;
        var x = X(i), y = Y(series[i].value), r = svg.getBoundingClientRect();
        guide.setAttribute('x1', x); guide.setAttribute('x2', x); pt.setAttribute('cx', x); pt.setAttribute('cy', y);
        var p = prev.length === n ? prev[i].value : null;
        tip.innerHTML = '<b>' + inr(series[i].value) + '</b><em>' + esc(series[i].label) + '</em>' + (p != null ? '<small>prev ' + inr(p) + '</small>' : '');
        tip.style.left = Math.min(Math.max(x / w * r.width, 70), r.width - 70) + 'px';
        tip.style.top = Math.max(y / h * r.height - 14, 44) + 'px';
        tip.classList.add('on'); svg.classList.add('ready');
      }
      function idxAt(ev) { var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * w; return Math.round((x - L) / ((w - L - R) / (n - 1))); }
      hit.addEventListener('pointermove', function (ev) { show(idxAt(ev)); });
      hit.addEventListener('pointerdown', function (ev) { show(idxAt(ev)); });
      svg.addEventListener('pointerleave', function () { show(home); });
      svg.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') { ev.preventDefault(); show(cur - 1); } if (ev.key === 'ArrowRight') { ev.preventDefault(); show(cur + 1); } });
      svg.addEventListener('blur', function () { show(home); });
      show(home);
    });
  }

  /* ---------- other widgets ---------- */
  function segbar(filled, pending, goal) {
    var top = Math.max(goal || 0, filled + pending), sc = niceScale(top || 1, 4);
    var a = Math.min(100, filled / sc.max * 100), b = Math.min(100 - a, pending / sc.max * 100);
    return '<div class="seg" role="img" aria-label="' + inr(filled) + ' earned' + (pending ? ', ' + inr(pending) + ' pending' : '') + '"><span class="f" style="width:' + a + '%"></span>' + (b > 0 ? '<span class="p" style="width:' + b + '%"></span>' : '') + '</div>' +
      '<div class="ticks">' + ticks(sc).map(function (v) { return '<span>' + compact(v) + '</span>'; }).join('') + '</div>' +
      '<div class="chip-row"><b class="chip" style="left:clamp(46px,' + a + '%,calc(100% - 46px))">' + inr(filled) + '</b></div>';
  }
  function bars(vals, labels) {
    if (!vals || !vals.length) return '';
    var m = Math.max.apply(null, vals.concat([1])), k = Math.max(vals.length - 5, 0);
    return '<div class="gbars" role="img" aria-label="Visitors per day">' + vals.map(function (v, i) {
      return '<i tabindex="0" class="' + (i >= k ? 'hi' : '') + '" style="height:' + Math.max(5, v / m * 100) + '%" data-tip="' + esc((labels && labels[i] ? labels[i] + ': ' : '') + v + ' visitor' + (v === 1 ? '' : 's')) + '"></i>';
    }).join('') + '</div>';
  }
  function uniq(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (c) { var k = String((c && (c.id || c.email || c.name)) || '').toLowerCase(); if (k && !seen[k]) { seen[k] = 1; out.push(c); } });
    return out;
  }
  function avatars(list) {
    var u = uniq(list), colors = ['#E8D9B5', '#CFE0A0', '#C9BDF0', '#F0C7C2'];
    if (!u.length) return '<span class="muted">No customers yet</span>';
    var shown = u.slice(0, 4), more = u.length - shown.length;
    return '<div class="avs">' + shown.map(function (c, i) { return '<span style="background:' + colors[i % 4] + '" data-tip="' + esc(c.name) + '">' + esc((c.name || '?').trim().charAt(0).toUpperCase()) + '</span>'; }).join('') + (more > 0 ? '<span class="more">+' + more + '</span>' : '') + '</div>';
  }
  function click(sel) { var el = document.querySelector(sel); if (el) el.click(); }

  /* ---------- count-up (first render only, honours reduced motion) ---------- */
  function countUp(root) {
    if (reduced()) return;
    root.querySelectorAll('[data-count]').forEach(function (el) {
      var end = Number(el.getAttribute('data-count')), f = FMT[el.getAttribute('data-fmt')], t0 = null;
      if (!f || !isFinite(end) || end === 0) return;
      (function step(t) { if (t0 == null) t0 = t; var p = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - p, 3); el.textContent = f(end * e); if (p < 1) requestAnimationFrame(step); else el.textContent = f(end); })(performance.now ? performance.now() : 0);
    });
  }

  /* ---------- skeleton ---------- */
  function skeleton(root) {
    if (!root) return;
    var c = function (cls) { return '<article class="b-card sk ' + cls + '"><i></i><i></i><i></i></article>'; };
    root.setAttribute('aria-busy', 'true');
    root.innerHTML = '<div class="bento"><div class="b-col">' + c('tall') + c('') + '</div><div class="b-col">' + c('') + c('tall') + '</div><div class="b-col">' + c('') + c('tall') + '</div></div>';
  }

  /* data = values from the EXISTING analytics variables (use null when unavailable):
     { revenueMonth, revenuePrevMonth, revenueSeries:[{label,value}], prevSeries:[{label,value}],
       revenueDeltaPct, ordersToday, ordersDeltaPct, aov, conversion, abandonRate,
       pendingValue, goal, newCustomers, repeatCustomers, returnRate,
       checklist:{done,total}, rating, paymentMode:'live'|'test', codEnabled:true|false,
       topProducts:[{name,price,views,orders}], recentCustomers:[{id,name}],
       visitorsSeries:[number], visitorsLabels:[string], returningSharePct, newVisitors,
       visitorsDeltaPct, peakHour, range:'today'|'7d'|'30d'|'90d' }
     Optional hooks set by your page: ZinabarAdmin.onRange(value), ZinabarAdmin.setLive(boolean) */
  function mountBento(root, d) {
    if (!root) return;
    if (document.documentElement.getAttribute('data-ui') !== 'modern') { root.innerHTML = ''; root.removeAttribute('data-rendered'); return; }
    d = d || {};
    var A = window.ZinabarAdmin || {}, first = !root.getAttribute('data-rendered');
    var mult = has(d.revenueMonth) && d.revenuePrevMonth > 0 ? (d.revenueMonth / d.revenuePrevMonth) : null;
    var goal = has(d.goal) && d.goal > 0 ? Number(d.goal) : null;
    var status = '<span class="chip-s">' + (d.paymentMode === 'live' ? 'Payments live' : 'Payments in test mode') + '</span>' + (d.codEnabled ? '<span class="chip-s">COD on</span>' : '');
    var ranges = [['today', 'Today'], ['7d', '7D'], ['30d', '30D'], ['90d', '90D']];
    var toolbar = (typeof A.onRange === 'function' || typeof A.setLive === 'function') ?
      '<div class="b-toolbar">' + (typeof A.onRange === 'function' ? '<div class="seg-ctl" role="group" aria-label="Date range">' + ranges.map(function (r) { return '<button type="button" data-range="' + r[0] + '" class="' + ((d.range || '30d') === r[0] ? 'on' : '') + '" aria-pressed="' + ((d.range || '30d') === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</div>' : '') +
      (typeof A.setLive === 'function' ? '<label class="live-ctl"><span>Live updates</span><button type="button" class="sw" role="switch" aria-checked="' + (A.liveOn !== false) + '"></button></label>' : '<span class="live-badge"><i class="pulse"></i>Live</span>') + '</div>' : '';
    root.innerHTML = toolbar + '<div class="bento">' +
      '<div class="b-col">' +
        '<article class="b-card b-hero"><div class="b-big">' + (has(d.revenueMonth) ? cnt(d.revenueMonth, 'compact') : '—') + '</div><div class="b-sub"><span>Revenue</span>' + (has(d.rating) ? '<span class="star">★ ' + Number(d.rating).toFixed(1) + '</span>' : '') + '</div><p>' + (mult ? mult.toFixed(1) + '× compared with last month.' : 'This month so far.') + '</p></article>' +
        '<article class="b-card"><div class="b-head">' + ico(I.flame) + '<span class="micro">Monthly revenue</span></div><div class="b-row"><div class="b-num">' + cnt(d.revenueMonth, 'inr') + '</div>' + pill(d.revenueDeltaPct) + '</div>' +
          '<p class="muted">' + (has(d.revenueDeltaPct) && Number(d.revenueDeltaPct) !== 0 ? 'Earnings ' + (d.revenueDeltaPct > 0 ? 'increased' : 'decreased') + ' <b>' + Math.abs(d.revenueDeltaPct).toFixed(1) + '%</b> than last month' : 'No earlier period to compare yet') + '</p>' +
          segbar(Number(d.revenueMonth) || 0, Number(d.pendingValue) || 0, goal) +
          '<div class="mini3"><div><span class="micro">New customers</span><b>' + num(d.newCustomers) + '</b></div><div><span class="micro">Repeat</span><b>' + num(d.repeatCustomers) + '</b></div><div><span class="micro">Returns</span><b>' + (has(d.returnRate) ? FMT.pct0(d.returnRate) : '—') + '</b></div></div></article>' +
      '</div>' +
      '<div class="b-col">' +
        '<article class="b-card b-brand"><img src="/brand/zinabar-icon.svg" alt="" width="64" height="64"><div><p class="micro">ZINABAR</p><h3>Surplus streetwear, delivered across India.</h3><div class="chips">' + status + '</div></div></article>' +
        '<article class="b-card b-ribbon-card">' + activityRibbonHtml(d.revenueSeries || [], { label: 'Net revenue growth', unit: 'INR', fallbackDelta: d.revenueDeltaPct }) + '<p class="ar-hint muted">Drag or use arrow keys to inspect each day</p></article>' +
        '<div class="b-pair"><article class="b-card b-dark"><span class="px" aria-hidden="true"></span><p class="micro">Today</p><div class="b-big sm">' + cnt(d.ordersToday, 'int') + ' <small>orders</small></div>' + pill(d.ordersDeltaPct) + '</article>' +
          '<article class="b-card b-action"><p class="t">Launch checklist</p><p class="muted">' + (d.checklist ? d.checklist.done + ' of ' + d.checklist.total + ' done' : '—') + '</p><button type="button" class="gbtn" id="bOpenChecklist">Open checklist</button></article></div>' +
      '</div>' +
      '<div class="b-col">' +
        '<article class="b-card"><div class="b-head between"><h3>Overview</h3><button class="pill-btn" type="button" id="bExport">Export CSV</button></div><table class="an-table"><thead><tr><th>Product</th><th>Price</th><th>Views</th><th>Orders</th></tr></thead><tbody>' +
          ((d.topProducts || []).length ? d.topProducts.slice(0, 5).map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td>' + inr(p.price) + '</td><td>' + num(p.views) + '</td><td>' + num(p.orders) + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="muted">No product activity yet</td></tr>') + '</tbody></table></article>' +
        '<div class="b-pair"><article class="b-card b-live"><span>Customers</span><b>' + num(uniq(d.recentCustomers).length) + '</b></article><article class="b-card b-people">' + avatars(d.recentCustomers) + '</article></div>' +
        '<article class="b-card"><div class="b-head between"><span class="b-head">' + ico(I.users) + '<span class="micro">Active visitors</span></span></div><h3 class="b-title">Returning visitors</h3>' +
          '<div class="b-split"><div><div class="b-num">' + (has(d.returningSharePct) ? cnt(d.returningSharePct, 'pct0') : '—') + ' ' + pill(d.visitorsDeltaPct) + '</div><p class="muted">New visitors ' + num(d.newVisitors) + '</p></div>' + bars(d.visitorsSeries, d.visitorsLabels) + '</div>' +
          '<div class="panel"><div><span class="micro">Peak hour</span><b>' + esc(d.peakHour || '—') + '</b></div><div><span class="micro">Conversion</span><b>' + (has(d.conversion) ? FMT.pct1(d.conversion) : '—') + '</b></div><div><span class="micro">Cart abandonment</span><b>' + (has(d.abandonRate) ? FMT.pct0(d.abandonRate) : '—') + '</b></div>' +
          '<p class="muted">See customer details more clearly. <a href="#" id="bInsights">View customer insights</a></p></div></article>' +
      '</div></div>';
    root.removeAttribute('aria-busy'); root.setAttribute('data-rendered', '1');
    root.querySelectorAll('.b-card').forEach(function (el, i) { el.style.setProperty('--i', i); });

    var q = function (s) { return root.querySelector(s); };
    if (q('#bExport')) q('#bExport').onclick = function () { click('[data-c="export-csv"]'); };
    if (q('#bOpenChecklist')) q('#bOpenChecklist').onclick = function () { click('[data-nav="launch-checklist"]'); };
    if (q('#bInsights')) q('#bInsights').onclick = function (e) { e.preventDefault(); click('[data-nav="customers"]'); };
    root.querySelectorAll('[data-range]').forEach(function (b) {
      b.onclick = function () {
        root.querySelectorAll('[data-range]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        A.onRange(b.getAttribute('data-range'));                 // your existing date filter reloads the data, then call mountBento again
      };
    });
    var sw = q('.sw');
    if (sw) sw.onclick = function () { var on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); A.liveOn = on; A.setLive(on); };
    initCharts(root, d);
    initRibbons(root, d);
    if (first) countUp(root);
  }
  window.ZinabarCharts = { mountBento: mountBento, skeleton: skeleton, inr: inr, compact: compact, niceScale: niceScale, smooth: smooth, uniq: uniq };
})();
