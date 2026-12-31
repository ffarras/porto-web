(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('js')) return; // reduced motion or no-JS: leave page static
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* 4. Header hide on scroll down */
  var header = document.querySelector('header');
  if (header) header.classList.add('m-header');

  /* 1. Hero headline */
  var h1 = document.querySelector('main h1');
  if (h1) {
    var words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', words.join(' '));
    h1.textContent = '';
    words.forEach(function (w, i) {
      var o = document.createElement('span'); o.className = 'mw'; o.setAttribute('aria-hidden', 'true');
      var n = document.createElement('span'); n.style.setProperty('--i', i); n.textContent = w;
      o.appendChild(n); h1.appendChild(o);
      if (i < words.length - 1) h1.appendChild(document.createTextNode(' '));
    });
    h1.classList.add('m-split');
    var base = words.length * 60 + 250, k = 0;
    var next = h1.nextElementSibling;
    while (next && k < 3) { next.classList.add('m-rise'); next.style.setProperty('--d', (base + k * 120) + 'ms'); next = next.nextElementSibling; k++; }
  }

  var hasIO = 'IntersectionObserver' in window;

  /* 2. Staggered row reveal + 5. image reveal */
  function observe(els, cls, step) {
    if (!hasIO || !els.length) return;
    els.forEach(function (e) { e.classList.add(cls); });
    var io = new IntersectionObserver(function (entries) {
      var i = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.setProperty('--d', (i++ * step) + 'ms');
        en.target.classList.add('in'); io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  }
  var rows = $('.row').map(function (r) { return r.parentElement; });
  observe(rows, 'm-reveal', 80);
  var isCase = !!document.querySelector('main.case');
  if (isCase) observe($('main img'), 'm-img', 90);

  /* floating cursor preview (fine pointers only; decorative) */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && rows.length) {
    var pv = document.createElement('div'); pv.className = 'm-preview'; pv.setAttribute('aria-hidden', 'true');
    var pi = document.createElement('img'); pi.alt = ''; pi.setAttribute('aria-hidden', 'true'); pv.appendChild(pi);
    document.body.appendChild(pv);
    var tx = 0, ty = 0, cx = 0, cy = 0, running = false, seen = false;
    var W = function () { return pv.offsetWidth || 352; };
    function tick() {
      cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
      pv.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (running) requestAnimationFrame(tick);
    }
    function aim(e) {
      var w = W(), h = w * 0.625;
      tx = Math.min(e.clientX + 28, window.innerWidth - w - 16);
      ty = Math.max(12, Math.min(e.clientY - h / 2, window.innerHeight - h - 12));
      if (!seen) { cx = tx; cy = ty; seen = true; }
    }
    $('.row').forEach(function (row) {
      var thumb = row.querySelector('img');
      row.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !thumb) return;
        pi.src = thumb.currentSrc || thumb.src; aim(e);
        pv.classList.add('on'); if (!running) { running = true; requestAnimationFrame(tick); }
      });
      row.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') aim(e); });
      row.addEventListener('pointerleave', function () {
        pv.classList.remove('on'); seen = false;
        setTimeout(function () { if (!pv.classList.contains('on')) running = false; }, 300);
      });
    });
    window.addEventListener('scroll', function () { pv.classList.remove('on'); }, { passive: true });
  }

  /* 5. Reading progress */
  if (isCase) {
    var bar = document.createElement('div'); bar.className = 'm-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
  }

  /* scroll handler (rAF-throttled): progress + header */
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    if (header) {
      var d = y - lastY;
      if (y < 80 || d < -4) header.classList.remove('is-hidden');
      else if (d > 6 && !header.contains(document.activeElement)) header.classList.add('is-hidden');
    }
    lastY = y;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  onScroll();

  /* 6. Arrow glyph nudges inside links */
  $('main a, footer a').forEach(function (a) {
    var walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      if (t.parentNode.closest('.arrow')) return;
      var m = t.nodeValue.match(/[→←]/); if (!m) return;
      var idx = m.index, after = t.splitText(idx + 1); // t = text up to and including arrow
      t.nodeValue = t.nodeValue.slice(0, idx);
      var s = document.createElement('span');
      s.className = 'm-arr ' + (m[0] === '→' ? 'r' : 'l'); s.setAttribute('aria-hidden', 'true'); s.textContent = m[0];
      a.contains(after) && after.parentNode.insertBefore(s, after);
    });
  });
})();
