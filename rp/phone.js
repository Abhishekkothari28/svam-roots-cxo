/* Phone-only behaviour for phone.html (Abhi's phone pass, 3 Dec 2026). Loaded after rp.js.
   1. Accordions (the eight reasons, About us): one row open per list, the first row open to start.
      In the reasons, the open photo is sized to the room the phone actually has, so the open row never runs under the button.
   2. The commute: the coral box shows the time back as big numbers (minutes a day, hours a year), read from rp.js's result.
   3. A soft band behind the fixed logo, in the colour of the section under it, so text scrolls behind it instead of into the logo. */
(function () {
  'use strict';
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 1. accordions ---------- */
  $$('.rp-acc').forEach(function (ol) {
    var items = $$(':scope > li', ol);
    // photos load with the page, so an opened row never shows an empty frame
    $$('img[loading="lazy"]', ol).forEach(function (im) { im.loading = 'eager'; });
    function open(it) {
      items.forEach(function (x) {
        var on = x === it, b = x.querySelector('.rp-acc-btn');
        x.classList.toggle('is-open', on); if (b) b.setAttribute('aria-expanded', String(on));
      });
    }
    items.forEach(function (it) {
      var b = it.querySelector('.rp-acc-btn');
      if (b) b.addEventListener('click', function () { if (!it.classList.contains('is-open')) open(it); });
    });
    if (items.length) open(items[0]);
  });

  /* the reasons photo: each row's photo is as tall as the room its own words leave above the button (72 to 200 px) */
  // the screen height a section is laid out to (100lvh since pass 6; its padding keeps the content in the 100svh you see), measured, since a section that overflows grows past it
  var probe = document.createElement('i'); probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  function fitPhotos() {
    $$('.rp-reasons').forEach(function (sec) {
      var ol = sec.querySelector('.rp-acc'); if (!ol) return;
      var items = $$(':scope > li', ol), figs = $$('.rp-card-f', ol); if (!figs.length) return;
      var st = getComputedStyle(sec), padB = parseFloat(st.paddingBottom) || 0;
      var bodies = $$('.rp-acc-body', ol), open = 0;
      bodies.forEach(function (b) { open += b.offsetHeight; });
      var closedBottom = ol.getBoundingClientRect().bottom - sec.getBoundingClientRect().top - open;   // list bottom with every row shut, from the section top
      var room = Math.min(sec.clientHeight, probe.offsetHeight || window.innerHeight) - padB - closedBottom - 14;              // what one open row may take
      items.forEach(function (it) {
        var inn = it.querySelector('.rp-acc-in'), f = it.querySelector('.rp-card-f'); if (!inn || !f) return;
        var other = inn.scrollHeight - f.offsetHeight;                     // the words and gaps of that row
        f.style.height = Math.round(Math.max(72, Math.min(200, room - other))) + 'px';   // each row's photo fills the room its own words leave
      });
    });
  }
  window.__rpFit = fitPhotos;   // for checks
  var fitT = 0;
  function fitSoon() { clearTimeout(fitT); fitT = setTimeout(fitPhotos, 120); }
  fitPhotos();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPhotos);
  window.addEventListener('load', fitPhotos);
  window.addEventListener('resize', fitSoon);

  /* ---------- 2. commute time-back box ---------- */
  var say = document.getElementById('rpSay'), box = say && say.parentNode;
  var day = document.getElementById('rpDay'), yr = document.getElementById('rpYr'), each = document.getElementById('rpEach');
  if (say && box && day && yr && each) {
    var sync = function () {
      // rp.js writes the honest sentence; only a real saving becomes big numbers
      var m = /About (\d+) minutes a day[^(]*\((\d+) each way\)\. That's about (\d+) hours?/.exec(say.textContent);
      box.classList.toggle('rp-has-back', !!m);
      if (m) { day.textContent = m[1]; yr.textContent = m[3]; each.textContent = m[2] + ' minutes each way, there and back.'; }
    };
    new MutationObserver(sync).observe(say, { childList: true, characterData: true, subtree: true });
    sync();
  }

  /* ---------- 3. the band behind the logo ---------- */
  var logo = document.querySelector('.rp-logo');
  if (logo) {
    var band = document.createElement('div'); band.className = 'rp-topband'; band.setAttribute('aria-hidden', 'true');
    document.body.appendChild(band);
    var screens = $$('[data-screen], .rp-enquiry, footer'), raf = 0, last = '';
    var tint = function () {
      raf = 0;
      var y = logo.getBoundingClientRect().bottom, c = '';
      for (var i = 0; i < screens.length; i++) {
        var r = screens[i].getBoundingClientRect();
        if (r.top <= y && r.bottom > y) { c = getComputedStyle(screens[i]).backgroundColor; break; }
      }
      if (!c || c === 'rgba(0, 0, 0, 0)' || c === 'transparent') c = getComputedStyle(document.body).backgroundColor;
      if (c !== last) { band.style.backgroundColor = c; last = c; }
    };
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(tint); }, { passive: true });
    window.addEventListener('resize', tint);
    tint();
  }

  /* ---------- 4. construction updates (5 Dec): the list shows up to 3 videos, as many as the screen has room for; the floating Book button steps aside here ---------- */
  var cu = document.getElementById('construction');
  if (cu) {
    var ROW = 64, GAP = 8, MAX = 3 * ROW + 2 * GAP, MIN = 2.5 * ROW + 2 * GAP;
    var fitCu = function () {
      var list = cu.querySelector('.cu-list'); if (!list) return;
      list.style.maxHeight = MAX + 'px';
      var padB = parseFloat(getComputedStyle(cu).paddingBottom) || 0;
      var limit = Math.min(cu.getBoundingClientRect().height, probe.offsetHeight || window.innerHeight) - padB;   // where the content must end, from the section top
      var over = list.getBoundingClientRect().bottom - cu.getBoundingClientRect().top - limit;
      if (over > 0) list.style.maxHeight = Math.floor(Math.max(MIN, MAX - over)) + 'px';
    };
    var fitAll = window.__rpFit;
    window.__rpFit = function () { fitAll(); fitCu(); };
    new MutationObserver(function () { fitCu(); }).observe(cu, { childList: true, subtree: true });
    window.addEventListener('load', fitCu);
    window.addEventListener('resize', function () { setTimeout(fitCu, 140); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCu);
    fitCu();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { document.documentElement.classList.toggle('rp-cu-on', es[es.length - 1].intersectionRatio >= 0.35); }, { threshold: [0, 0.35, 0.6] }).observe(cu);
    }
  }
})();
