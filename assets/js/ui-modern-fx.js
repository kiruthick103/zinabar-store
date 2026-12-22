/* Modern-mode-only visual FX (performance-tuned, zero Classic impact):
 * - ClickSpark (single reused overlay canvas)
 * - GradualBlur (single lightweight layer, storefront only)
 * - PillNav quick-nav strip on /shop
 * - TextLoop wave ribbon marquee on /shop
 * - NeonLogo / ElectricLogo pointer-glow on ZINABAR emblem
 * - OrbitImages (viewport-paused, cached layout)
 * - MagicBento spotlight glow (desktop hover only)
 * - AnimatedContent scroll reveals (IntersectionObserver)
 */
(function () {
  var isModern = function () { return document.documentElement.getAttribute('data-ui') === 'modern'; };
  var isReduced = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var isFinePointer = function () { return window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches; };

  /* ================= 1) ClickSpark (single reused overlay canvas) ================= */
  var sparkCleanup = null;
  function mountSpark() {
    if (sparkCleanup || !isModern()) return;
    var COLORS = ['#8E1B1B', '#B08D4F', '#7B61C9'];
    var cv = document.createElement('canvas');
    cv.className = 'ui-modern-only zn-spark-canvas';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99990;display:none';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    var bursts = [], raf = 0;

    function sizeCanvas() {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.ceil(window.innerWidth * ratio);
      cv.height = Math.ceil(window.innerHeight * ratio);
      if (ctx) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function spawn(x, y) {
      if (!ctx || !isModern() || isReduced()) return;
      if (cv.style.display === 'none') { sizeCanvas(); cv.style.display = 'block'; }
      var sparks = [];
      for (var i = 0; i < 8; i++) {
        var ang = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
        sparks.push({ ang: ang, reach: 24 + Math.random() * 10, color: COLORS[i % 3], len: 8 + Math.random() * 4 });
      }
      bursts.push({ x: x, y: y, start: performance.now(), dur: 400, sparks: sparks });
      if (bursts.length > 8) bursts.shift();
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function tick(now) {
      raf = 0;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (var i = bursts.length - 1; i >= 0; i--) {
        var b = bursts[i], p = (now - b.start) / b.dur;
        if (p >= 1) { bursts.splice(i, 1); continue; }
        var e = 1 - Math.pow(1 - p, 3), fade = 1 - Math.pow(p, 1.4);
        ctx.globalAlpha = fade * 0.42;
        ctx.strokeStyle = '#B08D4F';
        ctx.lineWidth = 1.2 * (1 - p);
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4 + e * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.75;
        for (var j = 0; j < b.sparks.length; j++) {
          var s = b.sparks[j], d = s.reach * e, len = s.len * (1 - p * 0.7);
          ctx.strokeStyle = s.color;
          ctx.beginPath();
          ctx.moveTo(b.x + Math.cos(s.ang) * d, b.y + Math.sin(s.ang) * d);
          ctx.lineTo(b.x + Math.cos(s.ang) * (d + len), b.y + Math.sin(s.ang) * (d + len));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (bursts.length) raf = requestAnimationFrame(tick);
      else cv.style.display = 'none';
    }

    function onDown(e) { if (e.button === 0 || e.pointerType !== 'mouse') spawn(e.clientX, e.clientY); }
    window.addEventListener('resize', sizeCanvas, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    sparkCleanup = function () {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sizeCanvas);
      document.removeEventListener('pointerdown', onDown);
      bursts = [];
      cv.remove();
      sparkCleanup = null;
    };
  }

  /* ================= 2) GradualBlur (single lightweight layer, storefront only) ================= */
  var blurCleanup = null;
  function mountBlur() {
    if (blurCleanup || !isModern() || document.body.getAttribute('data-c') === 'admin') return;
    var root = document.createElement('div');
    root.className = 'ui-modern-only zn-gradual-blur';
    root.setAttribute('aria-hidden', 'true');
    root.style.cssText = 'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);mask-image:linear-gradient(to bottom,transparent 0%,#000 100%);-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 100%);background:linear-gradient(to bottom,rgba(236,239,245,0) 0%,rgba(236,239,245,0.42) 100%)';
    document.body.appendChild(root);

    var ticking = false;
    function syncScroll() {
      ticking = false;
      var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      root.style.opacity = String(Math.max(0, Math.min(1, (max - window.scrollY) / 96)));
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(syncScroll); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    syncScroll();
    blurCleanup = function () {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      root.remove();
      blurCleanup = null;
    };
  }

  /* ================= 3) TextLoop (wave ribbon marquee) ================= */
  var ribbonCleanup = null;
  function mountTextLoop() {
    if (ribbonCleanup || !isModern()) return;
    var hero = document.querySelector('#home .hero-wrap');
    if (!hero || !hero.parentNode) return;
    var wrap = document.createElement('div');
    wrap.className = 'ui-modern-only zn-text-loop';
    wrap.setAttribute('aria-label', 'ZINABAR Surplus Streetwear India');
    var phrase = '<span>ZINABAR</span><i aria-hidden="true">✦</i><span>SURPLUS STREETWEAR</span><i aria-hidden="true">✦</i><span>INDIA</span><i aria-hidden="true">✦</i><span>HONEST PRICES</span><i aria-hidden="true">✦</i>';
    wrap.innerHTML =
      '<div class="zn-tl-ribbon">' +
        '<div class="zn-tl-track" aria-hidden="true">' +
          '<div class="zn-tl-group">' + phrase + phrase + '</div>' +
          '<div class="zn-tl-group">' + phrase + phrase + '</div>' +
        '</div>' +
      '</div>';
    hero.parentNode.insertBefore(wrap, hero.nextSibling);
    ribbonCleanup = function () { wrap.remove(); ribbonCleanup = null; };
  }

  /* ================= 4) PillNav quick strip on /shop ================= */
  var pillNavCleanup = null;
  function mountPillNav() {
    if (pillNavCleanup || !isModern()) return;
    var hero = document.querySelector('#home .hero-wrap');
    if (!hero || !hero.parentNode) return;
    var nav = document.createElement('nav');
    nav.className = 'ui-modern-only zn-pill-nav';
    nav.setAttribute('aria-label', 'Quick store navigation');
    var path = location.pathname + location.search;
    var links = [
      { label: 'Shop', href: '/shop', active: path === '/shop' },
      { label: 'New Drops', href: '/shop?sort=newest', active: path.indexOf('sort=newest') > -1 },
      { label: 'Deals', href: '/shop?deals=1', active: path.indexOf('deals=1') > -1 },
      { label: 'Under ₹999', href: '/shop?max=999', active: path.indexOf('max=999') > -1 },
      { label: 'Lookbook', href: '/#lookbook', active: false }
    ];
    nav.innerHTML = '<div class="zn-pn-shell"><span class="zn-pn-logo" aria-hidden="true"><img src="/brand/zinabar-icon.png" alt="" width="24" height="24"></span><div class="zn-pn-track">' +
      links.map(function (l) {
        return '<a href="' + l.href + '" class="zn-pn-item' + (l.active ? ' is-active' : '') + '">' + l.label + '</a>';
      }).join('') +
      '</div></div>';
    hero.parentNode.insertBefore(nav, hero);
    pillNavCleanup = function () { nav.remove(); pillNavCleanup = null; };
  }

  /* ================= 5) NeonLogo / ElectricLogo glow on ZINABAR logos ================= */
  var neonCleanup = null;
  function mountNeonLogos() {
    if (neonCleanup || !isModern()) return;
    var logos = document.querySelectorAll('.logo, .opening-logo, .closing-logo');
    logos.forEach(function (el) { el.classList.add('zn-neon-logo'); });

    function onClick(e) {
      var target = e.target && e.target.closest ? e.target.closest('.zn-neon-logo') : null;
      if (!target || isReduced()) return;
      target.classList.remove('zn-neon-ignite');
      void target.offsetWidth;
      target.classList.add('zn-neon-ignite');
    }
    document.addEventListener('pointerdown', onClick, { passive: true });
    neonCleanup = function () {
      document.removeEventListener('pointerdown', onClick);
      document.querySelectorAll('.zn-neon-logo').forEach(function (el) { el.classList.remove('zn-neon-logo', 'zn-neon-ignite'); });
      neonCleanup = null;
    };
  }

  /* ================= 6) OrbitImages (cached layout + auto-paused offscreen + Neon emblem center) ================= */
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
        '<div class="zn-orbit-center zn-neon-logo"><img src="/brand/zinabar-icon.png" alt="ZINABAR" width="56" height="56"><span>SURPLUS · INDIA</span></div>' +
      '</div>';

    var catsAnchor = document.querySelector('#categories-section');
    if (catsAnchor && catsAnchor.parentNode) catsAnchor.parentNode.insertBefore(sec, catsAnchor.nextSibling);
    else anchor.parentNode.insertBefore(sec, anchor.nextSibling);

    var stage = sec.querySelector('[data-orbit-stage]');
    var metrics = { rx: 320, ry: 90, sz: 90 };
    var nodes = ORBIT_SRCS.map(function (it, i) {
      var el = document.createElement('div');
      el.className = 'zn-orbit-item';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', it.alt);
      el.innerHTML = '<img src="' + it.src + '" alt="' + it.alt + '" loading="lazy" decoding="async" draggable="false">';
      stage.appendChild(el);
      el.addEventListener('click', function () {
        targetAngle = -((i / ORBIT_SRCS.length) * Math.PI * 2) + Math.PI / 2;
        wake();
      });
      return el;
    });

    function measure() {
      var w = stage.clientWidth || 800, h = stage.clientHeight || 360, isMob = w < 640;
      var sz = isMob ? Math.max(54, Math.min(72, w * 0.16)) : Math.max(76, Math.min(108, w * 0.105));
      var padY = (sz * 1.2 * 1.16) / 2 + 16;
      metrics.sz = sz;
      metrics.rx = Math.min(w * (isMob ? 0.37 : 0.40), 430);
      metrics.ry = Math.max(46, Math.min((h / 2) - padY, isMob ? 74 : 112));
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].style.width = sz + 'px';
        nodes[i].style.height = (sz * 1.2) + 'px';
      }
    }

    var angle = 0, targetAngle = null, hovered = false, dragging = false, startX = 0, startAngle = 0, raf = 0, last = 0, visible = true;
    function render() {
      var len = nodes.length;
      for (var i = 0; i < len; i++) {
        var theta = angle + (i / len) * Math.PI * 2;
        var x = Math.cos(theta) * metrics.rx, y = Math.sin(theta) * metrics.ry;
        var depth = (Math.sin(theta) + 1) / 2;
        var sc = 0.68 + depth * 0.48, op = 0.48 + depth * 0.52;
        var el = nodes[i];
        el.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
        el.style.opacity = op.toFixed(2);
        el.style.zIndex = String((depth * 100) | 0);
      }
    }
    function step(now) {
      raf = 0;
      if (!visible || document.hidden || !isModern()) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!isReduced() && !dragging) {
        if (targetAngle !== null) {
          var diff = targetAngle - angle;
          angle += diff * Math.min(1, dt * 6);
          if (Math.abs(diff) < 0.005) targetAngle = null;
        } else {
          angle += dt * (hovered ? 0.07 : 0.22);
        }
      }
      render();
      if (!isReduced()) raf = requestAnimationFrame(step);
    }
    function wake() { if (!raf && visible && !document.hidden && isModern() && !isReduced()) { last = 0; raf = requestAnimationFrame(step); } }

    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) wake();
    }, { threshold: 0.02 }) : null;
    if (io) io.observe(sec);
    function onVis() { if (!document.hidden && visible) wake(); }
    function onResize() { measure(); render(); }

    stage.addEventListener('pointerenter', function () { hovered = true; });
    stage.addEventListener('pointerleave', function () { hovered = false; dragging = false; });
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true; startX = e.clientX; startAngle = angle; targetAngle = null;
    });
    stage.addEventListener('pointermove', function (e) { if (dragging) { angle = startAngle + (e.clientX - startX) * 0.006; render(); } });
    stage.addEventListener('pointerup', function () { dragging = false; });
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', onResize, { passive: true });
    measure(); render(); wake();

    orbitCleanup = function () {
      cancelAnimationFrame(raf);
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
      sec.remove();
      orbitCleanup = null;
    };
  }

  /* ================= 7) MagicBento pointer spotlight (fine pointer only) ================= */
  var bentoCleanup = null;
  function mountSpotlight() {
    if (bentoCleanup || !isModern() || !isFinePointer() || isReduced()) return;
    function onMove(e) {
      var card = e.target && e.target.closest ? e.target.closest('.b-card, [data-c="card"]') : null;
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mb-x', (e.clientX - r.left) + 'px');
      card.style.setProperty('--mb-y', (e.clientY - r.top) + 'px');
    }
    document.addEventListener('pointermove', onMove, { passive: true });
    bentoCleanup = function () {
      document.removeEventListener('pointermove', onMove);
      bentoCleanup = null;
    };
  }

  /* ================= 8) AnimatedContent scroll reveal (IntersectionObserver) ================= */
  var animCleanup = null;
  function mountScrollAnim() {
    if (animCleanup || !isModern() || isReduced() || !('IntersectionObserver' in window)) return;
    var targets = document.querySelectorAll('.cats-sec, .soft-band .home-sec, .zn-orbit-sec');
    if (!targets.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('zn-anim-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08 });
    targets.forEach(function (el) { el.classList.add('zn-anim-ready'); io.observe(el); });
    animCleanup = function () {
      io.disconnect();
      targets.forEach(function (el) { el.classList.remove('zn-anim-ready', 'zn-anim-in'); });
      animCleanup = null;
    };
  }

  function syncAll() {
    if (isModern()) {
      mountSpark();
      mountBlur();
      mountPillNav();
      mountTextLoop();
      mountNeonLogos();
      mountOrbit();
      mountSpotlight();
      mountScrollAnim();
    } else {
      if (sparkCleanup) sparkCleanup();
      if (blurCleanup) blurCleanup();
      if (pillNavCleanup) pillNavCleanup();
      if (ribbonCleanup) ribbonCleanup();
      if (neonCleanup) neonCleanup();
      if (orbitCleanup) orbitCleanup();
      if (bentoCleanup) bentoCleanup();
      if (animCleanup) animCleanup();
    }
  }

  document.addEventListener('DOMContentLoaded', syncAll);
  window.addEventListener('zinabar:ui', syncAll);
})();
