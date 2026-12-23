/* Modern mode only: a soft spotlight that follows the pointer over product cards and panels (CSS does the drawing). */
(function () {
  var SEL = '[data-c="card"], [data-c="panel"], .m-glow';
  var raf = 0, last = null;
  document.addEventListener('pointermove', function (e) {
    if (document.documentElement.getAttribute('data-ui') !== 'modern') return;
    last = e;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var t = last.target && last.target.closest ? last.target.closest(SEL) : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (last.clientX - r.left) + 'px');
      t.style.setProperty('--my', (last.clientY - r.top) + 'px');
    });
  }, { passive: true });
})();
