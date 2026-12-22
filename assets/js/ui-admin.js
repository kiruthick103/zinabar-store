/* Admin interactions for modern mode: floating tooltips for [data-tip] and the ZinabarAdmin hook object.
   Your page assigns the hooks (see README):
     ZinabarAdmin.onRange = function (value) { ...call your EXISTING date-filter code... }
     ZinabarAdmin.setLive = function (on)    { ...pause/resume your EXISTING live refresh... }   */
(function () {
  window.ZinabarAdmin = window.ZinabarAdmin || { liveOn: true };
  var tip;
  function ensure() {
    if (tip) return tip;
    tip = document.createElement('div');
    tip.className = 'zt-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
    document.body.appendChild(tip);
    return tip;
  }
  function place(el) {
    var t = ensure(), r = el.getBoundingClientRect();
    t.textContent = el.getAttribute('data-tip'); t.hidden = false;
    var w = t.offsetWidth, x = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    t.style.left = x + 'px'; t.style.top = Math.max(r.top - t.offsetHeight - 8, 8) + 'px';
  }
  function hide() { if (tip) tip.hidden = true; }
  document.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) place(el); });
  document.addEventListener('pointerout', function (e) { if (e.target.closest && e.target.closest('[data-tip]')) hide(); });
  document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) place(el); });
  document.addEventListener('focusout', hide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
})();
