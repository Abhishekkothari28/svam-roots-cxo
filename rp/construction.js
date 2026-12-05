/* Construction updates (5 Dec 2026). A shared module for every Roots landing page, desktop and phone.
   Put <div class="cu" data-cu></div> anywhere, load rp/construction.css and this file. It fills itself:
   - the videos come from /api/yt (SVAM's YouTube playlist, newest first, month taken from each title),
     falling back to /rp/construction.json (a saved copy) if the API cannot be reached;
   - one player (YouTube IFrame API on youtube-nocookie.com, YouTube's own controls off) with our own controls:
     play/pause, back and forward 10 s, previous/next video, mute, volume down/up, a seek bar;
   - a clear layer over the video takes every click, so nothing in the video ever opens YouTube;
   - the list shows 3 videos at a time and scrolls for the rest (wheel scrolls the list, then the page).
   Options on the element: data-src (default /api/yt), data-list (playlist id, default SVAM's).
   Keys while focus is inside: Space/K play-pause, Left/Right 10 s, Up/Down volume, M mute, N/P next/previous. */
(function () {
  'use strict';
  var API_SRC = 'https://www.youtube.com/iframe_api';
  var HOST = 'https://www.youtube-nocookie.com';
  var ytWaiters = [];
  function withYT(cb) {
    if (window.YT && window.YT.Player) return cb();
    ytWaiters.push(cb);
    if (ytWaiters.length > 1) return;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) try { prev(); } catch (e) {} var w = ytWaiters; ytWaiters = []; w.forEach(function (f) { f(); }); };
    var s = document.createElement('script'); s.src = API_SRC; s.async = true; document.head.appendChild(s);
  }
  var I = {
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    pause: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/>',
    prev: '<path d="M6 5h2v14H6zM19 5.5v13L9.5 12z" fill="currentColor"/>',
    next: '<path d="M16 5h2v14h-2zM5 5.5v13L14.5 12z" fill="currentColor"/>',
    back: '<path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M4.2 4.6l1.2 5.1 5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.2" text-anchor="middle" font-size="6.4" font-family="sans-serif" fill="currentColor">10</text>',
    fwd: '<path d="M12 5a7 7 0 1 0 6.6 4.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M19.8 4.6l-1.2 5.1-5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.2" text-anchor="middle" font-size="6.4" font-family="sans-serif" fill="currentColor">10</text>',
    vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    minus: '<path d="M6 12h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    plus: '<path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + I[n] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function thumb(id, big) { return 'https://i.ytimg.com/vi/' + id + '/' + (big ? 'hqdefault' : 'mqdefault') + '.jpg'; }
  var uid = 0;

  function init(root) {
    if (root.__cu) return; root.__cu = true;
    var n = ++uid, src = root.getAttribute('data-src') || '/api/yt', list = root.getAttribute('data-list') || '';
    root.innerHTML =
      '<div class="cu-in"><div class="cu-stage">' +
        '<div class="cu-screen"><div class="cu-yt"><div id="cuYt' + n + '"></div></div>' +
          '<img class="cu-poster" alt="" decoding="async">' +
          '<button type="button" class="cu-hit" aria-label="Play video"><span class="cu-big" aria-hidden="true">' + svg('play') + '</span></button>' +
          '<span class="cu-load" aria-hidden="true"></span></div>' +
        '<div class="cu-bar" role="group" aria-label="Video controls">' +
          '<button type="button" class="cu-b" data-a="prev" aria-label="Previous video">' + svg('prev') + '</button>' +
          '<button type="button" class="cu-b" data-a="back" aria-label="Back 10 seconds">' + svg('back') + '</button>' +
          '<button type="button" class="cu-b cu-pp" data-a="toggle" aria-label="Play">' + svg('play') + '</button>' +
          '<button type="button" class="cu-b" data-a="fwd" aria-label="Forward 10 seconds">' + svg('fwd') + '</button>' +
          '<button type="button" class="cu-b" data-a="next" aria-label="Next video">' + svg('next') + '</button>' +
          '<span class="cu-time"><span class="cu-cur">0:00</span></span>' +
          '<input class="cu-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">' +
          '<span class="cu-time"><span class="cu-dur">0:00</span></span>' +
          '<button type="button" class="cu-b" data-a="mute" aria-label="Mute">' + svg('vol') + '</button>' +
          '<button type="button" class="cu-b cu-sm" data-a="vdown" aria-label="Volume down">' + svg('minus') + '</button>' +
          '<span class="cu-vol" aria-hidden="true"><i></i></span>' +
          '<button type="button" class="cu-b cu-sm" data-a="vup" aria-label="Volume up">' + svg('plus') + '</button>' +
        '</div>' +
        '<p class="cu-now"><b class="cu-now-l"></b> <span class="cu-now-s"></span></p>' +
      '</div>' +
      '<div class="cu-side"><p class="cu-count r-lab"></p><ol class="cu-list" aria-label="Construction update videos, newest first"></ol></div></div>';
    var $ = function (s) { return root.querySelector(s); };
    var ol = $('.cu-list'), poster = $('.cu-poster'), hit = $('.cu-hit'), seek = $('.cu-seek'), cur = $('.cu-cur'), dur = $('.cu-dur'),
      pp = $('.cu-pp'), muteB = root.querySelector('[data-a="mute"]'), volI = $('.cu-vol i');
    var vids = [], at = 0, player = null, ready = false, wantPlay = false, state = -1, seeking = false, vol = 80, muted = false, tick = 0;
    root.classList.add('is-idle');

    function setState(s) {
      state = s; var playing = s === 1 || s === 3;
      root.classList.toggle('is-playing', playing); root.classList.toggle('is-buffering', s === 3);
      root.classList.toggle('is-idle', s === -1 || s === 5 || s === 0);
      root.classList.toggle('is-paused', s === 2);
      pp.innerHTML = svg(playing ? 'pause' : 'play'); pp.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      hit.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
      clearInterval(tick); if (playing) tick = setInterval(update, 250);
      update();
    }
    function update() {
      if (!player || !ready || seeking) return;
      var d = player.getDuration() || 0, t = player.getCurrentTime() || 0;
      cur.textContent = fmt(t); dur.textContent = fmt(d || (vids[at] && 0));
      seek.value = d ? Math.round(t / d * 1000) : 0;
      seek.style.setProperty('--p', (d ? t / d * 100 : 0) + '%');
    }
    function showVol() {
      volI.style.width = (muted ? 0 : vol) + '%';
      muteB.innerHTML = svg(muted ? 'mute' : 'vol'); muteB.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    }
    function mark() {
      [].forEach.call(ol.children, function (li, i) {
        var b = li.firstChild; if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      var v = vids[at]; if (!v) return;
      $('.cu-now-l').textContent = v.label || 'Construction update';
      $('.cu-now-s').textContent = [v.sub, at === 0 ? 'Latest update' : ''].filter(Boolean).join(' · ');
      poster.src = thumb(v.id, true);
      dur.textContent = v.len || '0:00'; cur.textContent = '0:00'; seek.value = 0; seek.style.setProperty('--p', '0%');
      root.querySelector('[data-a="prev"]').disabled = at === 0;
      root.querySelector('[data-a="next"]').disabled = at === vids.length - 1;
    }
    function scrollToItem(i) {
      var li = ol.children[i]; if (!li) return;
      var top = li.offsetTop - ol.offsetTop, bot = top + li.offsetHeight;
      if (top < ol.scrollTop) ol.scrollTo({ top: top, behavior: 'smooth' });
      else if (bot > ol.scrollTop + ol.clientHeight) ol.scrollTo({ top: bot - ol.clientHeight, behavior: 'smooth' });
    }
    function pick(i, play) {
      if (i < 0 || i >= vids.length) return;
      at = i; mark(); scrollToItem(i);
      if (!player || !ready) { wantPlay = !!play; makePlayer(); return; }
      if (play) player.loadVideoById(vids[i].id); else { player.cueVideoById(vids[i].id); setState(5); }
    }
    function makePlayer() {
      if (player) return;
      root.classList.add('is-loading');
      withYT(function () {
        if (player) return;
        player = new YT.Player('cuYt' + n, {
          host: HOST, videoId: vids[at].id, width: '100%', height: '100%',
          playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, modestbranding: 1, cc_load_policy: 0, origin: location.origin },
          events: {
            onReady: function () {
              ready = true; root.classList.remove('is-loading');
              var f = player.getIframe(); f.setAttribute('tabindex', '-1'); f.setAttribute('title', 'Construction update video');
              player.setVolume(vol); if (muted) player.mute();
              if (wantPlay) player.playVideo();
            },
            onStateChange: function (e) { setState(e.data); }
          }
        });
      });
    }
    function toggle() {
      if (!player || !ready) { wantPlay = true; makePlayer(); return; }
      if (state === 1 || state === 3) player.pauseVideo(); else player.playVideo();
    }
    function act(a) {
      if (a === 'toggle') return toggle();
      if (a === 'prev') return pick(at - 1, state === 1 || state === 3 || state === 2);
      if (a === 'next') return pick(at + 1, state === 1 || state === 3 || state === 2);
      if (a === 'mute') { muted = !muted; if (player && ready) { if (muted) player.mute(); else player.unMute(); } return showVol(); }
      if (a === 'vup' || a === 'vdown') {
        vol = Math.max(0, Math.min(100, vol + (a === 'vup' ? 10 : -10)));
        if (vol > 0 && muted && a === 'vup') { muted = false; if (player && ready) player.unMute(); }
        if (player && ready) player.setVolume(vol); return showVol();
      }
      if ((a === 'back' || a === 'fwd') && player && ready) {
        var t = player.getCurrentTime() + (a === 'fwd' ? 10 : -10), d = player.getDuration();
        player.seekTo(Math.max(0, Math.min(d ? d - 0.5 : t, t)), true); setTimeout(update, 80);
      }
    }
    hit.addEventListener('click', toggle);
    root.querySelector('.cu-bar').addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) act(b.getAttribute('data-a')); });
    seek.addEventListener('input', function () { seeking = true; seek.style.setProperty('--p', seek.value / 10 + '%'); var d = player && ready ? player.getDuration() : 0; cur.textContent = fmt(d * seek.value / 1000); });
    seek.addEventListener('change', function () { seeking = false; if (player && ready) { player.seekTo(player.getDuration() * seek.value / 1000, true); setTimeout(update, 80); } });
    ol.addEventListener('click', function (e) { var b = e.target.closest('.cu-it'); if (b) pick(Number(b.getAttribute('data-i')), true); });
    root.addEventListener('keydown', function (e) {
      if (e.target === seek && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      var k = e.key, m = { ' ': 'toggle', k: 'toggle', K: 'toggle', ArrowLeft: 'back', ArrowRight: 'fwd', m: 'mute', M: 'mute', n: 'next', N: 'next', p: 'prev', P: 'prev', ArrowUp: 'vup', ArrowDown: 'vdown' }[k];
      if (!m) return;
      if ((k === ' ' || k === 'Enter') && e.target.closest('button')) return; // buttons keep their own Space
      if ((k === 'ArrowUp' || k === 'ArrowDown') && e.target.closest('.cu-list')) return;
      e.preventDefault(); act(m);
    });
    // the wheel scrolls the list while it can, then the page (smooth-scroll libraries never see the list's own wheel)
    ol.addEventListener('wheel', function (e) {
      var dy = e.deltaY; if (!dy) return;
      var max = ol.scrollHeight - ol.clientHeight;
      if ((dy > 0 && ol.scrollTop < max - 1) || (dy < 0 && ol.scrollTop > 0)) {
        e.preventDefault(); e.stopPropagation(); ol.scrollTop += dy * (e.deltaMode === 1 ? 32 : 1);
      }
    }, { passive: false });
    // pause when the section leaves the screen; load the player when it comes near
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (!en.isIntersecting && player && ready && (state === 1 || state === 3)) player.pauseVideo(); });
      }, { threshold: 0.15 }).observe(root);
      var near = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; }) && vids.length) { near.disconnect(); makePlayer(); } }, { rootMargin: '600px 0px' });
      root.__near = near;
    }

    function render(data) {
      vids = (data && data.videos || []).filter(function (v) { return v && /^[\w-]{11}$/.test(v.id); });
      if (!vids.length) { root.classList.add('is-empty'); $('.cu-count').textContent = 'Videos will appear here soon.'; return; }
      $('.cu-count').textContent = vids.length + ' updates, newest first';
      ol.innerHTML = vids.map(function (v, i) {
        return '<li><button type="button" class="cu-it" data-i="' + i + '">' +
          '<span class="cu-th"><img src="' + thumb(v.id) + '" alt="" loading="lazy" decoding="async" width="320" height="180">' + (v.len ? '<span class="cu-len">' + esc(v.len) + '</span>' : '') + '</span>' +
          '<span class="cu-tx"><b>' + esc(v.label || 'Construction update') + '</b>' +
          '<small>' + esc([v.sub, i === 0 ? 'Latest' : ''].filter(Boolean).join(' · ')) + '</small></span></button></li>';
      }).join('');
      showVol(); mark();
      if (root.__near) root.__near.observe(root); else makePlayer();
    }
    function get(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
    get(src + (list ? (src.indexOf('?') < 0 ? '?' : '&') + 'list=' + encodeURIComponent(list) : ''))
      .then(function (d) { if (!d || !d.videos || !d.videos.length) throw new Error('empty'); return d; })
      .catch(function () { return get('/rp/construction.json').then(function (d) { d.videos = (d.videos || []).map(label); return d; }); })
      .then(render, function () { render(null); });
  }
  // the saved copy has titles only: same month rule as api/yt.js
  var MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  var FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function label(v) {
    if (v.label) return v;
    var t = String(v.title || ''), ms = [], re = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\b/gi, m;
    while ((m = re.exec(t))) ms.push(MON.indexOf(m[1].slice(0, 3).toLowerCase()));
    var yr = (t.match(/\b(20\d\d)\b/) || [])[1], wk = (t.match(/\bweek[\s-]*(\d)\b/i) || [])[1];
    if (ms.length && yr) { var a = ms[0], b = ms[ms.length - 1]; v.label = (a !== b ? FULL[a] + ' to ' + FULL[b] : FULL[b]) + ' ' + yr; v.sub = wk ? 'Week ' + wk : ''; }
    return v;
  }
  function boot() { [].forEach.call(document.querySelectorAll('[data-cu]'), init); }
  window.RPConstruction = { init: init, boot: boot };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
