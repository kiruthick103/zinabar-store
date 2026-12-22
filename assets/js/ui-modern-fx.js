/* Modern-mode-only visual FX: ClickSpark, GradualBlur, OrbitImages.
 * Strictly inactive in Classic mode (html[data-ui="classic"]).
 * Automatically mounts/unmounts whenever the user toggles ui-mode.
 */
(function () {
  var isModern = function () { return document.documentElement.getAttribute('data-ui') === 'modern'; };
  var isReduced = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  /* ================= 1) ClickSpark (global canvas bursts) ================= */
  var sparkCleanup = null;
  function mountSpark() {
    if (sparkCleanup || !isModern()) return;
    var layer = document.createElement('div');
    layer.className = 'ui-modern-only zn-spark-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);

    var COLORS = ['#8E1B1B', '#B08D4F', '#14110F'];
    var bursts = [];
    var raf = 0;

    function spawn(x, y) {
      if (!isModern() || isReduced()) return;
      var count = 8;
      var radius = 28;
      var reach = 42;
      var boxL = Math.max(0, x - reach);
      var boxT = Math.max(0, y - reach);
      var boxR = Math.min(window.innerWidth, x + reach);
      var boxB = Math.min(window.innerHeight, y + reach);
      var w = boxR - boxL, h = boxB - boxT;
      if (w < 4 || h < 4) return;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var cv = document.createElement('canvas');
      cv.width = Math.ceil(w * ratio);
      cv.height = Math.ceil(h * ratio);
      cv.style.cssText = 'position:fixed;left:' + boxL + 'px;top:' + boxT + 'px;width:' + w + 'px;height:' + h + 'px;pointer-events:none;z-index:99990';
      layer.appendChild(cv);
      var ctx = cv.getContext('2d');
      if (!ctx) { cv.remove(); return; }
      var sparks = [];
      for (var i = 0; i < count; i++) {
        var ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
        sparks.push({ ang: ang, reach: radius * (0.8 + Math.random() * 0.35), color: COLORS[i % COLORS.length], len: 9 + Math.random() * 4 });
      }
      bursts.push({ x: x, y: y, left: boxL, top: boxT, ratio: ratio, start: performance.now(), dur: 440, cv: cv, ctx: ctx, sparks: sparks });
      while (bursts.length > 16) { bursts[0].cv.remove(); bursts.shift(); }
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function tick(now) {
      raf = 0;
      for (var i = bursts.length - 1; i >= 0; i--) {
        var b = bursts[i];
        var p = (now - b.start) / b.dur;
        if (p >= 1) { b.cv.remove(); bursts.splice(i, 1); continue; }
        var e = 1 - Math.pow(1 - p, 3);
        var fade = 1 - Math.pow(p, 1.4);
        var ctx = b.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, b.cv.width, b.cv.height);
        ctx.setTransform(b.ratio, 0, 0, b.ratio, -b.left * b.ratio, -b.top * b.ratio);
        ctx.globalAlpha = fade * 0.45;
        ctx.strokeStyle = '#B08D4F';
        ctx.lineWidth = 1.2 * (1 - p);
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4 + e * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.8;
        for (var j = 0; j < b.sparks.length; j++) {
          var s = b.sparks[j];
          var d = s.reach * e;
          var len = s.len * (1 - p * 0.7);
          ctx.strokeStyle = s.color;
          ctx.beginPath();
          ctx.moveTo(b.x + Math.cos(s.ang) * d, b.y + Math.sin(s.ang) * d);
          ctx.lineTo(b.x + Math.cos(s.ang) * (d + len), b.y + Math.sin(s.ang) * (d + len));
          ctx.stroke();
        }
      }
      if (bursts.length) raf = requestAnimationFrame(tick);
    }

    function onDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      spawn(e.clientX, e.clientY);
    }
    document.addEventListener('pointerdown', onDown, { passive: true });
    sparkCleanup = function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', onDown);
      bursts.forEach(function (b) { b.cv.remove(); });
      bursts = [];
      layer.remove();
      sparkCleanup = null;
    };
  }

  /* ================= 2) GradualBlur (progressive bottom edge) ================= */
  var blurCleanup = null;
  function mountBlur() {
    if (blurCleanup || !isModern()) return;
    if (document.body.getAttribute('data-c') === 'admin') return;
    var root = document.createElement('div');
    root.className = 'ui-modern-only zn-gradual-blur';
    root.setAttribute('aria-hidden', 'true');
    var layers = 6;
    for (var i = 0; i < layers; i++) {
      var from = (Math.pow(2, 4 * (i / layers)) - 1) / 15 * 14;
      var to = (Math.pow(2, 4 * ((i + 1) / layers)) - 1) / 15 * 14;
      var r = Math.sqrt(Math.max(0, to * to - from * from));
      var d = document.createElement('div');
      var m = 'linear-gradient(to bottom, transparent ' + ((i / layers) * 100).toFixed(1) + '%, #000 ' + (((i + 1) / layers) * 100).toFixed(1) + '%)';
      d.style.cssText = 'position:absolute;inset:0;backdrop-filter:blur(' + r.toFixed(2) + 'px);-webkit-backdrop-filter:blur(' + r.toFixed(2) + 'px);mask-image:' + m + ';-webkit-mask-image:' + m;
      root.appendChild(d);
    }
    document.body.appendChild(root);

    function syncScroll() {
      var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      var room = max - window.scrollY;
      root.style.opacity = String(Math.max(0, Math.min(1, room / 96)));
    }
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll);
    syncScroll();
    blurCleanup = function () {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
      root.remove();
      blurCleanup = null;
    };
  }

  /* ================= 3) OrbitImages (elliptical 3D orbit on /shop) ================= */
  var orbitCleanup = null;
  var ORBIT_SRCS = [
    { src: '/collections/lookbook-1.jpg', alt: 'Utility Shell & Cargos' },
    { src: '/collections/lb-01-cobblestone-trench.jpg', alt: 'Cobblestone Trench' },
    { src: '/collections/lookbook-2.jpg', alt: 'Vintage Denim & Layers' },
    { src: '/collections/lb-02-suede-overshirt.jpg', alt: 'Suede Overshirt' },
    { src: '/collections/lookbook-3.jpg', alt: 'Overshirt & Denim' },
    { src: '/collections/lb-04-slate-hoodie.jpg', alt: 'Slate Heavy Hoodie' },
    { src: '/collections/lookbook-4.jpg', alt: 'Workwear Archive' },
    { src: '/collections/lb-06-brutalist-parka.jpg', alt: 'Brutalist Tech Parka' }
  ];

  function mountOrbit() {
    if (orbitCleanup || !isModern()) return;
    var anchor = document.querySelector('#home .hero-wrap');
    if (!anchor) return;

    var sec = document.createElement('section');
    sec.className = 'ui-modern-only zn-orbit-sec';
    sec.setAttribute('aria-label', 'Archive spotlight orbit');
    sec.innerHTML =
      '<div class="zn-orbit-head">' +
        '<div><p class="eyebrow">Capsule 001 / ZINABAR</p><h2 class="zn-orbit-title">Archive Spotlight<span class="dot">.</span></h2></div>' +
        '<div class="zn-orbit-meta"><p class="zn-orbit-lede">Drag to spin through curated surplus pieces.</p><a class="zn-orbit-cta" href="#categories-section">Browse collections →</a></div>' +
      '</div>' +
      '<div class="zn-orbit-stage" data-orbit-stage>' +
        '<div class="zn-orbit-ring" aria-hidden="true"></div>' +
        '<div class="zn-orbit-center"><img src="/brand/zinabar-icon.png" alt="ZINABAR" width="56" height="56"><span>SURPLUS · INDIA</span></div>' +
      '</div>';

    var catsAnchor = document.querySelector('#categories-section');
    if (catsAnchor && catsAnchor.parentNode) {
      catsAnchor.parentNode.insertBefore(sec, catsAnchor.nextSibling);
    } else {
      anchor.parentNode.insertBefore(sec, anchor.nextSibling);
    }

    var stage = sec.querySelector('[data-orbit-stage]');
    var nodes = ORBIT_SRCS.map(function (it, i) {
      var el = document.createElement('div');
      el.className = 'zn-orbit-item';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', it.alt);
      el.innerHTML = '<img src="' + it.src + '" alt="' + it.alt + '" loading="lazy" draggable="false">';
      stage.appendChild(el);
      el.addEventListener('click', function () {
        targetAngle = -((i / ORBIT_SRCS.length) * Math.PI * 2) + Math.PI / 2;
      });
      return el;
    });

    var angle = 0, targetAngle = null, vel = 0, hovered = false, dragging = false, startX = 0, startAngle = 0, raf = 0, last = 0;
    function render() {
      var w = stage.clientWidth || 800;
      var h = stage.clientHeight || 360;
      var isMob = w < 640;
      var sz = isMob ? Math.max(54, Math.min(72, w * 0.16)) : Math.max(76, Math.min(108, w * 0.105));
      var padY = (sz * 1.2 * 1.16) / 2 + 16;
      var rx = Math.min(w * (isMob ? 0.37 : 0.40), 430);
      var ry = Math.max(46, Math.min((h / 2) - padY, isMob ? 74 : 112));
      for (var i = 0; i < nodes.length; i++) {
        var theta = angle + (i / nodes.length) * Math.PI * 2;
        var x = Math.cos(theta) * rx;
        var y = Math.sin(theta) * ry;
        var depth = (Math.sin(theta) + 1) / 2; // 0 back .. 1 front
        var sc = 0.68 + depth * 0.48;
        var op = 0.48 + depth * 0.52;
        var el = nodes[i];
        el.style.width = sz + 'px';
        el.style.height = (sz * 1.2) + 'px';
        el.style.transform = 'translate(-50%, -50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
        el.style.opacity = op.toFixed(3);
        el.style.zIndex = String(Math.round(depth * 100));
      }
    }

    function step(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!isReduced() && !dragging) {
        if (targetAngle !== null) {
          var diff = targetAngle - angle;
          angle += diff * Math.min(1, dt * 6);
          if (Math.abs(diff) < 0.005) targetAngle = null;
        } else {
          angle += dt * (hovered ? 0.08 : 0.24) + vel * dt;
          vel *= Math.exp(-dt * 4);
        }
      }
      render();
      if (isModern()) raf = requestAnimationFrame(step);
    }

    stage.addEventListener('pointerenter', function () { hovered = true; });
    stage.addEventListener('pointerleave', function () { hovered = false; dragging = false; });
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true; startX = e.clientX; startAngle = angle; targetAngle = null; vel = 0;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      angle = startAngle + (e.clientX - startX) * 0.006;
    });
    stage.addEventListener('pointerup', function () { dragging = false; });
    window.addEventListener('resize', render);
    render();
    if (!isReduced()) raf = requestAnimationFrame(step);

    orbitCleanup = function () {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', render);
      sec.remove();
      orbitCleanup = null;
    };
  }

  function syncAll() {
    if (isModern()) {
      mountSpark();
      mountBlur();
      mountOrbit();
    } else {
      if (sparkCleanup) sparkCleanup();
      if (blurCleanup) blurCleanup();
      if (orbitCleanup) orbitCleanup();
    }
  }

  document.addEventListener('DOMContentLoaded', syncAll);
  window.addEventListener('zinabar:ui', syncAll);
})();
