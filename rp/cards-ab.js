/* Review build: switch the reason cards between Now, Version A (expanding panels) and Version B (one photo, tab pill).
   The choice sits in the address (?cards=a or ?cards=b) so a link opens the same version for everyone. */
(function () {
  var H = document.documentElement, KEY = 'roots-cards';
  // phone (3 Dec 2026, Abhi): the eight reasons are an accordion on a phone (rp/phone.js), so the A/B photo layouts and their switch stay off
  if (H.classList.contains('rp-phone')) return;
  // desktop pass 1 (3 Dec 2026, Abhi): the desktop page now uses the phone's accordion reasons (rp/desk.js), so the switch stays off there too
  if (document.querySelector('#main .rp-reasons .rp-acc')) return;
  var q = new URLSearchParams(location.search).get('cards');
  var v = /^(now|a|b)$/.test(q || '') ? q : (sessionStorage.getItem(KEY) || 'a');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function apply(x) {
    v = x; sessionStorage.setItem(KEY, x);
    H.classList.toggle('cards-a', x === 'a'); H.classList.toggle('cards-b', x === 'b');
    var u = new URL(location.href); u.searchParams.set('cards', x); history.replaceState(history.state, '', u);
    var s = document.getElementById('cab-switch');
    if (s) [].forEach.call(s.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === x)); });
    groups.forEach(function (g) { g.go(g.cur); });
  }
  apply.early = function () { H.classList.toggle('cards-a', v === 'a'); H.classList.toggle('cards-b', v === 'b'); };
  apply.early();

  var groups = [];
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var CHEV = function (d) { return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="' + (d < 0 ? 'M15 4 7 12l8 8' : 'M9 4l8 8-8 8') + '" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
  function setup() {
    [].forEach.call(document.querySelectorAll('#main .rp-reasons .rp-cards'), function (ol) {
      var cards = [].slice.call(ol.children).filter(function (c) { return c.classList.contains('rp-card'); });
      if (!cards.length) return;
      cards.forEach(function (c) {
        var l = c.querySelector('.rp-card-l');
        c.setAttribute('data-lab', l ? l.textContent.replace(/^\s*\d+\s*·\s*/, '').trim() : '');
      });
      // one stage around the photos holds the tab pill, the arrows and the timer line, so they sit on the photo
      var st = document.createElement('div'); st.className = 'cab-stage';
      ol.parentNode.insertBefore(st, ol); st.appendChild(ol);
      var tabs = document.createElement('div'); tabs.className = 'cab-tabs'; tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = cards.map(function (c, i) {
        var n = c.querySelector('.rp-card-n');
        return '<button type="button" role="tab" data-i="' + i + '"><span class="n">' + (n ? n.textContent : i + 1) + '</span>' + c.getAttribute('data-lab') + '</button>';
      }).join('');
      var prev = document.createElement('button'); prev.type = 'button'; prev.className = 'cab-arw cab-prev'; prev.setAttribute('aria-label', 'Previous reason'); prev.innerHTML = CHEV(-1);
      var next = document.createElement('button'); next.type = 'button'; next.className = 'cab-arw cab-next'; next.setAttribute('aria-label', 'Next reason'); next.innerHTML = CHEV(1);
      var bar = document.createElement('div'); bar.className = 'cab-bar'; bar.innerHTML = '<i></i>';
      st.insertBefore(tabs, ol); st.appendChild(prev); st.appendChild(next); st.appendChild(bar);
      var g = { cur: 0, t: null, hover: false, seen: false };
      g.go = function (i) {
        i = (i + cards.length) % cards.length; g.cur = i;
        cards.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
        [].forEach.call(tabs.children, function (b, k) { b.setAttribute('aria-selected', String(k === i)); if (k === i && v === 'b' && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); });
        clearTimeout(g.t); var fill = bar.firstChild; fill.classList.remove('run'); void fill.offsetWidth;
        // autoplay: Version B, on screen, tab visible, not under a desktop mouse. Touch never pauses it.
        if (v === 'b' && !reduce && !g.hover && g.seen && !document.hidden) { fill.classList.add('run'); g.t = setTimeout(function () { g.go(g.cur + 1); }, 6500); }
      };
      tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) g.go(+b.dataset.i); });
      prev.addEventListener('click', function () { g.go(g.cur - 1); });
      next.addEventListener('click', function () { g.go(g.cur + 1); });
      cards.forEach(function (c, k) {
        c.addEventListener('mouseenter', function () { if (v === 'a' && fine) g.go(k); });
        c.addEventListener('click', function (e) { if (v === 'a' && !c.classList.contains('is-on')) { e.preventDefault(); g.go(k); } });
      });
      if (fine) {
        st.addEventListener('mouseenter', function () { g.hover = true; if (v === 'b') g.go(g.cur); });
        st.addEventListener('mouseleave', function () { g.hover = false; if (v === 'b') g.go(g.cur); });
      }
      // swipe left / right (finger, or drag with a mouse)
      var x0 = null, y0 = 0, moved = false;
      st.addEventListener('pointerdown', function (e) { if (v !== 'b' || e.target.closest('.cab-tabs,.cab-arw')) return; x0 = e.clientX; y0 = e.clientY; moved = false; });
      st.addEventListener('pointermove', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 10) moved = true; });
      function end(e) {
        if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) g.go(g.cur + (dx < 0 ? 1 : -1));
      }
      st.addEventListener('pointerup', end); st.addEventListener('pointercancel', function () { x0 = null; });
      st.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      st.addEventListener('dragstart', function (e) { if (v === 'b') e.preventDefault(); });
      st.addEventListener('keydown', function (e) { if (v !== 'b') return; if (e.key === 'ArrowRight') g.go(g.cur + 1); else if (e.key === 'ArrowLeft') g.go(g.cur - 1); });
      // the photos only start turning once the section is on screen
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { var was = g.seen; g.seen = e.isIntersecting; if (was !== g.seen) g.go(g.cur); }); }, { threshold: .25 }).observe(st);
      else g.seen = true;
      groups.push(g); g.go(0);
    });
    document.addEventListener('visibilitychange', function () { groups.forEach(function (g) { g.go(g.cur); }); });
    var s = document.createElement('div'); s.id = 'cab-switch'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Card layout for review');
    s.innerHTML = '<span class="lab">Cards</span><button type="button" data-v="now"><span class="l">Now</span><span class="s">Now</span></button><button type="button" data-v="a"><span class="l">Version A</span><span class="s">A</span></button><button type="button" data-v="b"><span class="l">Version B</span><span class="s">B</span></button>';
    s.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (H.classList.contains('rp-phone') && !s.classList.contains('open')) { s.classList.add('open'); return; }
      s.classList.remove('open'); apply(b.dataset.v);
    });
    document.addEventListener('click', function (e) { if (!s.contains(e.target)) s.classList.remove('open'); });
    document.body.appendChild(s);
    if (window.top !== window) s.style.display = 'none'; // the iPhone frame page has its own switch
    // on a phone it sits in the header, just left of the Test build tag, so it never covers the page
    function park() {
      if (!H.classList.contains('rp-phone')) {
        s.style.right = ''; s.style.top = '';
        var pl = document.getElementById('aero-pill'), pr = pl && pl.getBoundingClientRect();
        s.style.left = (pr && pr.width ? pr.right + 10 : 14) + 'px'; return;
      }
      var t = document.querySelector('.rp-test'), r = t && t.getBoundingClientRect();
      if (r && r.width) { s.style.right = (innerWidth - r.left + 8) + 'px'; s.style.top = Math.max(6, r.top + r.height / 2 - 18) + 'px'; }
      else { s.style.right = '10px'; s.style.top = '60px'; }
    }
    // phone: the switch tucks away while you scroll down and comes back when you scroll up, so it never sits on a heading
    // (the page nudges the scroll back a little at some screens, so it only comes back after a clear 140px scroll up)
    var lastY = scrollY, up = 0;
    addEventListener('scroll', function () {
      if (!H.classList.contains('rp-phone')) return;
      var y = scrollY, d = y - lastY; lastY = y;
      if (y < 80 || s.classList.contains('open')) { up = 0; s.classList.remove('cab-hid'); return; }
      if (d > 0) { up = 0; s.classList.add('cab-hid'); }
      else if (d < 0) { up -= d; if (up > 140) s.classList.remove('cab-hid'); }
    }, { passive: true });
    park(); addEventListener('resize', park); setTimeout(park, 800); setTimeout(park, 2500);
    apply(v);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
