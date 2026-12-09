/* Desktop-only behaviour for the computer page (index), desktop pass 1 (3 Dec 2026, Abhi). Loaded after rp.js; phone.html never loads it.
   The desktop page now carries the phone page's sections and words, laid out for a wide screen.
   1. The eight reasons: two screens of four rows. One row open at a time (the first to start); its answer shows under it
      and its photo fills the right half of the screen (rp.css, "Desktop pass 1").
   2. The commute: the coral box shows the time back as big numbers (minutes a day, hours a year), read from rp.js's result. */
(function () {
  'use strict';
  if (document.documentElement.classList.contains('rp-phone')) return;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 1. the reasons ---------- */
  $$('.rp-reasons .rp-acc').forEach(function (ol) {
    var items = $$(':scope > li', ol);
    // the photos load with the page, so a row never opens onto an empty frame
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

  /* ---------- 3. Step inside: a click on the picture opens that level full size (as on svamrealty.com) ----------
     The viewer opens out of the picture, covers the picture and the drawing card, and has: Back to the house, the five levels
     on a rail (up, 5 to 1, down), Previous and Next through the level's pictures, the level and its line at the foot.
     Built from the level pictures and words already in the section. Esc or Back closes it into the picture again. */
  var lvb = document.querySelector('[data-lvb]');
  if (lvb && lvb.querySelector('.lvb-pic')) (function () {
    var G = window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches ? window.gsap : null;
    var pic = lvb.querySelector('.lvb-pic'), lf = $$('.lvb-f', lvb);
    var names = {}; $$('.lvb-list button', lvb).forEach(function (b) { var t = b.querySelector('.lvb-t b'); names[b.getAttribute('data-i')] = t ? t.textContent : ''; });
    // more pictures for a level (artist's impressions only)
    var more = { 0: [['/img/r/lv/lift', 2000, 1125]] };
    var svg = function (d) { return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    var room = document.createElement('div');
    room.className = 'fx-room lvr'; room.setAttribute('role', 'dialog'); room.setAttribute('aria-label', 'The levels, full size'); room.setAttribute('aria-hidden', 'true');
    var h = '';
    lf.forEach(function (f) {
      var z = f.getAttribute('data-i'), im = f.querySelector('img');
      var ims = '<img data-src="' + im.getAttribute('src').replace('-800.', '-1200.') + '" width="1200" height="675" alt="' + (im.getAttribute('alt') || '').replace(/"/g, '&quot;') + '" decoding="async">';
      (more[z] || []).forEach(function (m) { ims += '<img data-src="' + m[0] + '-1600.webp" width="' + m[1] + '" height="' + m[2] + '" alt="" aria-hidden="true" decoding="async">'; });
      h += '<figure class="mi" data-z="' + z + '"><div class="mg">' + ims + '</div></figure>';
    });
    h += '<span class="rp-ai lvr-ai">Artist\'s impression</span>' +
      '<button class="fx-back rp-btn rp-on-photo" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7M6 9.5V20h12V9.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>Back to the house</button>' +
      '<div class="fx-rail" role="group" aria-label="Change level"><button type="button" class="fx-ud" data-d="1" aria-label="Up one level">' + svg('M3 10l5-5 5 5') + '</button>';
    for (var z = 4; z >= 0; z--) h += '<button type="button" class="fx-dot r-lab" data-z="' + z + '" aria-label="Level ' + (z + 1) + ', ' + (names[z] || '') + '">' + (z + 1) + '</button>';
    h += '<button type="button" class="fx-ud" data-d="-1" aria-label="Down one level">' + svg('M3 6l5 5 5-5') + '</button></div>' +
      '<div class="fx-hs"><button type="button" class="lvr-p" aria-label="Previous picture">' + svg('M10 3 5 8l5 5') + '</button><span class="fx-hc r-lab" aria-live="polite"></span><button type="button" class="lvr-n" aria-label="Next picture">' + svg('M6 3l5 5-5 5') + '</button></div>' +
      '<div class="fx-cap" aria-live="polite"><span class="r-lab lvr-lv"></span><p class="lvr-c"></p></div>';
    room.innerHTML = h; lvb.appendChild(room);
    var figs = $$('figure', room), dots = $$('.fx-dot', room), hs = room.querySelector('.fx-hs'), hc = room.querySelector('.fx-hc');
    var bp = room.querySelector('.lvr-p'), bn = room.querySelector('.lvr-n'), back = room.querySelector('.fx-back');
    var cur = 0, open = false, busy = false;
    pic.style.cursor = 'zoom-in'; pic.setAttribute('role', 'button'); pic.tabIndex = 0; pic.setAttribute('aria-label', 'Open this level full size');
    function load(f) { $$('img[data-src]', f).forEach(function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); }); }
    function strip() { return figs[cur].querySelector('.mg'); }
    function hsync() {
      var m = strip(), n = m.children.length, i = Math.min(n - 1, Math.round(m.scrollLeft / (m.clientWidth || 1)));
      hc.textContent = (i + 1) + ' / ' + n; bp.disabled = i === 0; bn.disabled = i === n - 1; hs.classList.toggle('one', n < 2);
    }
    function caption() {
      room.querySelector('.lvr-lv').textContent = 'Level ' + (cur + 1) + ' of 5' + (names[cur] ? ' · ' + names[cur] : '');
      var c = lf[cur].querySelector('.lvb-c'); room.querySelector('.lvr-c').textContent = c ? c.textContent : '';
      dots.forEach(function (d) { var on = +d.getAttribute('data-z') === cur; d.classList.toggle('on', on); d.setAttribute('aria-current', on ? 'true' : 'false'); });
      room.querySelector('[data-d="1"]').disabled = cur === 4; room.querySelector('[data-d="-1"]').disabled = cur === 0;
      if (G) G.fromTo(room.querySelectorAll('.fx-cap > *'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: 'power3.out', overwrite: true });
    }
    function inset() { // the picture's place inside the viewer
      var a = lvb.getBoundingClientRect(), b = pic.getBoundingClientRect();
      return 'inset(' + (b.top - a.top) + 'px ' + (a.right - b.right) + 'px ' + (a.bottom - b.bottom) + 'px ' + (b.left - a.left) + 'px round 14px)';
    }
    function hold(on) { if (window.__rpLvb && on === false) window.__rpLvb.go(cur, true); }
    function enter() {
      if (busy || open) return;
      cur = window.__rpLvb ? window.__rpLvb.cur() : 0; open = true;
      figs.forEach(function (f) { var on = +f.getAttribute('data-z') === cur; f.classList.toggle('on', on); f.style.clipPath = ''; f.style.zIndex = on ? 1 : 0; if (on) { load(f); f.querySelector('.mg').scrollLeft = 0; } });
      hsync(); caption(); room.setAttribute('aria-hidden', 'false'); room.style.visibility = 'visible';
      lvb.classList.add('lvr-open');
      if (!G) { room.style.clipPath = 'inset(0 0 0 0)'; back.focus({ preventScroll: true }); return; }
      busy = true;
      G.fromTo(room, { clipPath: inset() }, { clipPath: 'inset(0px 0px 0px 0px round 14px)', duration: 1, ease: 'expo.inOut', onComplete: function () { busy = false; back.focus({ preventScroll: true }); } });
      G.fromTo(figs[cur].querySelectorAll('img'), { scale: 1.18 }, { scale: 1, duration: 1.4, ease: 'expo.out' });
    }
    function go(z) {
      if (busy || !open || z === cur || z < 0 || z > 4) return;
      cur = z; var f = figs[z]; load(f); f.querySelector('.mg').scrollLeft = 0;
      figs.forEach(function (x) { x.style.zIndex = x === f ? 1 : 0; });
      caption(); hsync();
      if (!G) { figs.forEach(function (x) { x.classList.toggle('on', x === f); }); return; }
      busy = true;
      G.fromTo(f, { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'expo.inOut', onComplete: function () { figs.forEach(function (x) { x.classList.toggle('on', x === f); if (x !== f) x.style.clipPath = ''; }); f.style.clipPath = ''; busy = false; } });
      G.fromTo(f.querySelectorAll('img'), { scale: 1.15 }, { scale: 1, duration: 1.3, ease: 'expo.out' });
    }
    function leave() {
      if (!open) return; open = false;
      if (G && busy) { // Back always works, even mid-change: finish the change at once
        G.killTweensOf(figs); G.killTweensOf(room); $$('img', room).forEach(function (im) { G.set(im, { scale: 1 }); });
        figs.forEach(function (x) { var on = +x.getAttribute('data-z') === cur; x.classList.toggle('on', on); x.style.clipPath = ''; });
      }
      hold(false); // the section shows the level you were on
      var done = function () { room.style.visibility = 'hidden'; room.setAttribute('aria-hidden', 'true'); room.style.clipPath = ''; lvb.classList.remove('lvr-open'); busy = false; pic.focus({ preventScroll: true }); };
      if (!G) { done(); return; }
      busy = true; G.to(room, { clipPath: inset(), duration: 0.85, ease: 'expo.inOut', onComplete: done });
    }
    function step(d) { var m = strip(); m.scrollBy({ left: d * m.clientWidth, behavior: G ? 'smooth' : 'auto' }); }
    pic.addEventListener('click', enter);
    pic.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(); } });
    back.addEventListener('click', leave);
    bp.addEventListener('click', function () { step(-1); }); bn.addEventListener('click', function () { step(1); });
    $$('.mg', room).forEach(function (m) { m.addEventListener('scroll', function () { if (strip() === m) hsync(); }, { passive: true }); });
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.getAttribute('data-z')); }); });
    $$('.fx-ud', room).forEach(function (b) { b.addEventListener('click', function () { go(cur + (+b.getAttribute('data-d'))); }); });
    document.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Escape') leave();
      else if (e.key === 'ArrowUp') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    window.__rpLvr = { enter: enter, leave: leave, go: go, state: function () { return { open: open, cur: cur }; } };
  })();


  /* ---------- 4. booking, step 2 in the dialog: two columns on a computer (Abhi's mockup, 3 Dec 2026) ----------
     Left: the kicker, "Thank you, name." over "When would you like to come?", one line, a photo of the model villa and three
     short points (all words already on the page). Right: a card with visit or call, the day, the time, budget and Confirm.
     rp.js keeps running the form; this only moves its parts into two columns and adds the left side. */
  ['#rpSheet', '#rpVisitBox'].forEach(function (box) {   // the dialog and the form in the last screen look the same
    var st = document.querySelector(box + ' .rp-step[data-step="2"]'); if (!st || st.querySelector('.s2-card')) return;
    var h2 = st.querySelector('h2'), back = st.querySelector('.rp-back');
    var ic = {
      home: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5"/>',
      call: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
      stairs: '<path d="M4 20h4v-4h4v-4h4V8h4"/>',
      clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'
    };
    var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + ic[k] + '</svg>'; };
    var left = document.createElement('div'); left.className = 's2-l';
    left.innerHTML = '<p class="r-kick s2-k"><i class="a" aria-hidden="true"></i><span>The site visit</span><i class="c" aria-hidden="true"></i></p>';
    left.appendChild(h2);
    left.insertAdjacentHTML('beforeend',
      '<p class="r-body s2-sub">Walk through the model villa, <span class="rp-nw">floor by floor,</span> with a welcome kit.</p>' +
      '<figure class="s2-pic"><img src="/img/s/lift-hug-800.webp" srcset="/img/s/lift-hug-800.webp 800w, /img/s/lift-hug-1200.webp 1200w" sizes="560px" width="1200" height="800" alt="A father stepping out of the private lift as his son runs to meet him, artist’s impression" loading="lazy" decoding="async"></figure>' +
      '<ul class="s2-pts"><li>' + svg('home') + '<span>The model villa is built</span></li><li>' + svg('stairs') + '<span>Floor by floor</span></li><li>' + svg('clock') + '<span>Evenings and weekends</span></li></ul>');
    var card = document.createElement('div'); card.className = 's2-card';
    [].slice.call(st.children).forEach(function (el) { if (el !== back) card.appendChild(el); });
    st.appendChild(left); st.appendChild(card); st.classList.add('s2-cols');
    // the two choices get their icons
    $$('[data-mode]', card).forEach(function (b) { b.insertAdjacentHTML('afterbegin', svg(b.getAttribute('data-mode') === 'call' ? 'call' : 'home')); });
    // the title on two lines: "Thank you, name." over "When would you like to come?"
    var split = function () {
      if (h2.querySelector('.s2-t')) return;
      var t = h2.textContent, i = t.indexOf('. ');
      if (i < 0) return;
      h2.innerHTML = '<span class="s2-t">' + t.slice(0, i + 1).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span> <span class="s2-t">' + t.slice(i + 2).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>';
    };
    new MutationObserver(split).observe(h2, { childList: true, characterData: true, subtree: true });
    split();
  });

  /* ---------- 5. small layout moves (3 Dec 2026) ---------- */
  // the form in the last screen no longer holds the mouse wheel: the page scrolls from anywhere
  var vb = document.getElementById('rpVisitBox'); if (vb) vb.removeAttribute('data-lenis-prevent');
  // the commute: "Tell us where you live and where you work." sits over the two fields, beside the map
  var cmi = document.querySelector('.rp-commute .rp-hd .rp-intro'), cmb = document.querySelector('.rp-commute .rp-bd');
  if (cmi && cmb) { cmi.classList.add('rp-cm-lead'); cmb.insertBefore(cmi, cmb.firstChild); }

})();
