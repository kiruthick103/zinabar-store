(function () {
  var KEY = 'zinabar_ui';
  var FONTS = 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Inter:wght@400;500;600&display=swap';
  var root = document.documentElement;

  function add(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    (tag === 'script' ? document.body : document.head).appendChild(el);
    return el;
  }
  function loadFonts() {
    if (!document.getElementById('ui-fonts')) add('link', { id: 'ui-fonts', rel: 'stylesheet', href: FONTS });
  }
  /* The React Bits bundle is only downloaded in Modern mode, so Classic stays exactly as light as today. */
  function loadIslands() {
    if (document.getElementById('zi-css')) return;
    add('link', { id: 'zi-css', rel: 'stylesheet', href: '/css/zinabar-islands.css' });
    add('script', { id: 'zi-js', src: '/js/zinabar-islands.js', defer: '' });
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14110F;color:#fff;padding:10px 16px;border-radius:999px;font:500 13px system-ui;z-index:99999';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  function sync() {
    var b = document.getElementById('uiModeToggle');
    if (!b) return;
    var m = root.getAttribute('data-ui');
    b.setAttribute('aria-pressed', m === 'modern' ? 'true' : 'false');
    var label = b.querySelector('.ui-toggle__label');
    if (label) label.textContent = m === 'modern' ? 'Modern site · switch to old' : 'Old site · switch to modern';
  }
  function apply(mode) {
    root.setAttribute('data-ui', mode);
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    if (mode === 'modern') { loadFonts(); loadIslands(); }
    window.dispatchEvent(new CustomEvent('zinabar:ui', { detail: { mode: mode } }));
    sync();
  }
  async function pull() {
    if (new URLSearchParams(location.search).get('ui')) return;   // ?ui= is a preview-only override
    try {
      var r = await fetch('/api/ui-mode', { cache: 'no-store' });
      var j = await r.json();
      if (j.mode && j.mode !== root.getAttribute('data-ui')) apply(j.mode);
    } catch (e) {}
  }
  async function toggle() {
    var b = document.getElementById('uiModeToggle');
    var next = root.getAttribute('data-ui') === 'modern' ? 'classic' : 'modern';
    if (b) b.disabled = true;
    try {
      var f = window.adminFetch || fetch;                          // the SAME authenticated fetch your admin pages already use
      var r = await f('/api/ui-mode', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: next }) });
      if (!r.ok) throw new Error('save failed');
      apply(next);
      toast(next === 'modern' ? 'Website switched to the modern look' : 'Website switched back to the old look');
    } catch (e) { toast('Could not switch. Nothing was changed.'); }
    if (b) b.disabled = false;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('uiModeToggle');
    if (b) b.addEventListener('click', toggle);
    if (root.getAttribute('data-ui') === 'modern') { loadFonts(); loadIslands(); }
    sync(); pull();
  });
  window.ZinabarUI = { apply: apply, toggle: toggle };
})();
