/* Review build: the About section in two lighter layouts. Version A = a 1980 to today line with the numbers on it and
   the three proofs as buttons. Version B = two parts: a band of big numbers, then three photo tiles that open on tap.
   Words come from the saved page (the editor still edits them in the Now layout); only the layout changes.
   The choice sits in the address (?about=a|b|now) so a shared link opens the same version. */
(function () {
  var H = document.documentElement, KEY = 'roots-about';
  // phone (3 Dec 2026, Abhi): About us on a phone is four number boxes and an accordion (phone.html + rp/phone.js), so the A/B layouts stay off
  if (H.classList.contains('rp-phone')) return;
  // desktop pass 1 (3 Dec 2026, Abhi): the desktop About us is the phone's number boxes and three proofs, so the A/B layouts stay off there too
  if (document.querySelector('#about .rp-ab-box')) return;
  var q = new URLSearchParams(location.search).get('about');
  var v = /^(now|a|b)$/.test(q || '') ? q : (sessionStorage.getItem(KEY) || 'a');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cls() { H.classList.toggle('about-a', v === 'a'); H.classList.toggle('about-b', v === 'b'); }
  cls();
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function setup() {
    var sec = document.querySelector('#main #about'); if (!sec) return;
    var bd = sec.querySelector('.rp-bd'); if (!bd) return;
    var nums = [].map.call(sec.querySelectorAll('.rp-nums li'), function (li) {
      var b = li.querySelector('.r-num'), l = li.querySelector('.r-lab');
      return { n: b ? b.textContent.trim() : '', l: l ? l.textContent.trim() : '' };
    });
    var own = [].map.call(sec.querySelectorAll('.rp-own > li'), function (li) {
      var im = li.querySelector('img'), b = li.querySelector('b'), s = li.querySelector('.r-sm');
      return { img: im ? (im.currentSrc || im.src) : '', alt: im ? im.alt : '', seal: !im && li.querySelector('.rp-seal') ? li.querySelector('.rp-seal').textContent.trim() : '', t: b ? b.textContent.trim().replace(/\.$/, '') : '', s: s ? s.innerHTML : '' };
    });
    var intro = sec.querySelector('.rp-intro'), year = ((intro && intro.textContent.match(/(19|20)\d\d/)) || ['1980'])[0];

    /* ---------- Version A: the line ---------- */
    var A = document.createElement('div'); A.className = 'ab-view ab-a';
    A.innerHTML =
      '<div class="ab-line"><span class="ab-end ab-from r-lab">' + esc(year) + '</span><span class="ab-end ab-to r-lab">Today</span><i class="ab-track"><i></i></i>' +
      '<ol class="ab-nodes">' + nums.map(function (x) { return '<li><i class="ab-dot"></i><b class="r-num" data-to="' + esc(x.n) + '">' + esc(x.n) + '</b><span class="r-lab">' + esc(x.l) + '</span></li>'; }).join('') + '</ol></div>' +
      '<div class="ab-proofs" role="tablist">' + own.map(function (o, i) {
        var ic = o.img ? '<img src="' + esc(o.img) + '" alt="" aria-hidden="true">' : '<span class="ab-seal">' + esc(o.seal || '✓') + '</span>';
        return '<button type="button" role="tab" aria-selected="false" data-i="' + i + '">' + ic + '<span>' + esc(o.t) + '</span><i class="ab-plus" aria-hidden="true"></i></button>';
      }).join('') + '</div>' +
      '<div class="ab-say" aria-live="polite"><p class="r-sm"></p></div>';
    /* ---------- Version B: numbers band + photo tiles ---------- */
    var B = document.createElement('div'); B.className = 'ab-view ab-b';
    B.innerHTML =
      '<div class="ab-band"><ul>' + nums.map(function (x) { return '<li><b class="r-num" data-to="' + esc(x.n) + '">' + esc(x.n) + '</b><span class="r-lab">' + esc(x.l) + '</span></li>'; }).join('') + '</ul></div>' +
      '<ul class="ab-tiles">' + own.map(function (o) {
        var bg = o.img ? '<img src="' + esc(o.img) + '" alt="' + esc(o.alt) + '" loading="lazy">' : '<span class="ab-bigseal">' + esc(o.seal || '') + '</span>';
        return '<li tabindex="0" role="button" aria-expanded="false"' + (o.img ? '' : ' class="ab-sealtile"') + '>' + bg + '<div class="ab-cap"><b class="r-lab">' + esc(o.t) + '</b><span class="r-sm">' + o.s + '</span><i class="ab-plus" aria-hidden="true"></i></div></li>';
      }).join('') + '</ul>';
    bd.appendChild(A); bd.appendChild(B);

    // A: one proof open at a time; the first opens by itself once the line has drawn
    var say = A.querySelector('.ab-say p'), btns = [].slice.call(A.querySelectorAll('.ab-proofs button'));
    function pick(i) {
      btns.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); });
      A.querySelector('.ab-say').classList.toggle('on', i >= 0);
      say.innerHTML = i >= 0 ? own[i].s : '';
    }
    btns.forEach(function (b, i) {
      // a click right after the mouse opened it keeps it open (otherwise hover opens and the click shuts it)
      b.addEventListener('click', function () { var on = b.getAttribute('aria-selected') === 'true'; pick(on && Date.now() - (b._hov || 0) > 600 ? -1 : i); });
      b.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover)').matches && b.getAttribute('aria-selected') !== 'true') { b._hov = Date.now(); pick(i); } });
    });
    // B: tiles open on tap (phone) or hover (computer)
    [].forEach.call(B.querySelectorAll('.ab-tiles li'), function (li) {
      function t() { var on = li.getAttribute('aria-expanded') !== 'true'; [].forEach.call(li.parentNode.children, function (x) { x.setAttribute('aria-expanded', 'false'); }); li.setAttribute('aria-expanded', String(on)); }
      li.addEventListener('click', t); li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } });
    });

    // numbers count up the first time they come into view
    function count(el) {
      var raw = el.getAttribute('data-to'), m = raw.match(/^([^\d]*)([\d,]+)(.*)$/); if (!m || reduce) return;
      var to = +m[2].replace(/,/g, ''), comma = m[2].indexOf(',') > -1, t0 = null, D = 1400;
      function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3), n = Math.round(to * e);
        el.textContent = m[1] + (comma ? n.toLocaleString('en-IN') : n) + m[3]; if (p < 1) requestAnimationFrame(f); }
      requestAnimationFrame(f);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return; io.unobserve(e.target);
          e.target.classList.add('ab-in');
          [].forEach.call(e.target.querySelectorAll('[data-to]'), count);
          if (e.target === A && btns.length) setTimeout(function () { if (!btns.some(function (b) { return b.getAttribute('aria-selected') === 'true'; })) pick(0); }, 1400);
        });
      }, { threshold: 0.35 });
      io.observe(A); io.observe(B);
    } else { A.classList.add('ab-in'); B.classList.add('ab-in'); pick(0); }

    // the section's own review switch
    var s = document.createElement('div'); s.className = 'ab-switch'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'About layout for review');
    s.innerHTML = '<span class="lab">About</span><button type="button" data-v="now">Now</button><button type="button" data-v="a">A</button><button type="button" data-v="b">B</button>';
    s.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) set(b.dataset.v); });
    sec.appendChild(s);
    function set(x) {
      v = x; sessionStorage.setItem(KEY, x); cls();
      var u = new URL(location.href); u.searchParams.set('about', x); history.replaceState(history.state, '', u);
      [].forEach.call(s.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === x)); });
      if (window.ScrollTrigger) try { window.ScrollTrigger.refresh(); } catch (e) {}
    }
    set(v);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
