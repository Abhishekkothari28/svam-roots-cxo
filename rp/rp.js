/* The Roots senior leaders page, v6 (2 Dec 2026). Built by _qa/v6/build-v6.mjs; this file is rp/rp.js.
   v6 = v5 in the main site's design system (_brief/09): the main site's gentle snap (desktop) and settle (phone), GSAP reveals
   (kicker, masked heading lines, staggered rise, pictures opening from a centred window), plus the meeting changes of _brief/08:
   the two-route commute (Option B), the slot picker after step 1, a thank-you with its own address, hidden tags on every lead.
   One action: every booking button opens the same visit sheet; the form on the last screen is the same component.
   The hero is the same for every ad; the six reason cards are reordered so the card that matches the ad comes first.
   TEST MODE: no lead ever leaves the browser (see testSend). Scoped to rp- ids and classes. */

/* ---------- page config: the build writes the real values into the page head (window.RP_CONFIG) ---------- */
window.RP_CONFIG = Object.assign({
  PRICE_LINE: "From ₹4.5 Cr all-in*", WORK_DAYS: 230, COMMUTE_MODE: "B", HOME_AREAS: [], BOOKING_FLOW: "number-then-slot",
  SLOTS: { days: 7, visit: { weekday: [], weekend: [] }, call: { any: [] }, leadHours: 2 }, STEP2_QUESTIONS: ["budget"],
  THANKS_HASH: "#thank-you", AUDIENCE: "senior-leaders", PAGE_VARIANT: "v6", OTP_ENABLED: false, WHATSAPP_ENABLED: false,
  CTA_LABEL: "Book a private site visit", SUBMIT_LABEL: "Book my site visit"
}, window.RP_CONFIG || {});

(function () {
  "use strict";
  var C = window.RP_CONFIG;
  var qs = new URLSearchParams(location.search);
  var rmq = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduce() { return rmq.matches; }
  var PHONE = window.RP_BUILD === "m";
  var TEST = window.RP_TEST_MODE !== false;
  var HOME = window.ROOTS_HOME || [13.212287, 77.653947]; // The Roots pin on svamrealty.com
  var track = function (e, o) { var f = window.rpTrack; if (f) f(e, o); else (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: e }, o || {})); };
  var gsap = window.gsap, ST = window.ScrollTrigger;
  if (gsap && ST) gsap.registerPlugin(ST);
  function $(id) { return document.getElementById(id); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- first-touch attribution (kept for the session) ---------- */
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "fbclid", "gclid", "ad_id", "adset_id", "campaign_id", "audience"];
  var attr = {};
  try { attr = JSON.parse(sessionStorage.getItem("rp:attr") || "{}"); } catch (e) {}
  if (!attr.landing) {
    KEYS.forEach(function (k) { if (qs.get(k)) attr[k] = qs.get(k).slice(0, 200); });
    attr.landing = location.href.slice(0, 500); attr.referrer = document.referrer.slice(0, 300); attr.first_seen = new Date().toISOString();
    try { sessionStorage.setItem("rp:attr", JSON.stringify(attr)); } catch (e) {}
  }

  /* ---------- the ad angle: picks which reason card comes first (the hero never changes) ----------
     Order, first match wins: ?angle=, a creative word in utm_content, an audience word in utm_campaign (then audience=), else cxo.
     Words are whole tokens split on any non-letter/digit; a token matches when it equals a listed word or starts with it. */
  var ANGLES = { cxo: 1, drive: 1, calls: 1, privacy: 1, family: 1, proof: 1, terrace: 1, owner: 1 };
  var ALIAS = { commute: "drive", time: "drive", work: "calls", boardroom: "privacy", model: "proof", facts: "proof",
    airport: "cxo", nri: "cxo", leaders: "cxo", doctor: "cxo", compare: "cxo", invest: "owner" };
  var CONTENT_TOKENS = [
    ["drive",   ["drive", "commute", "hour169", "itemis", "calculator", "parkmap", "842"]],
    ["calls",   ["latecall", "calls", "europe", "california"]],
    ["terrace", ["terrace", "dayends", "whereday", "friday"]],
    ["privacy", ["boardroom", "lobby", "privacy", "privatelift"]],
    ["family",  ["family", "mafirst", "threegen", "generations", "sunday", "carfree"]],
    ["proof",   ["proof", "model"]],
    ["owner",   ["owner", "business", "scratch", "independent"]]
  ];
  var CAMPAIGN_TOKENS = [
    ["cxo",    ["cxo", "leaders", "airport", "flyer", "nri", "doc"]],
    ["owner",  ["bo", "owner", "business", "inv", "invest", "investor"]],
    ["family", ["family", "fam"]]
  ];
  /* which card leads for each angle (cxo and owner keep the default order) */
  var FIRST_CARD = { drive: "time", calls: "work", privacy: "privacy", family: "family", proof: "facts", terrace: "terrace" };
  /* the hidden "pain" tag on every lead: the pain line the ad led with (08: drive-home by default) */
  var PAIN = { cxo: "drive-home", drive: "drive-home", calls: "late-calls", privacy: "own-way-in", family: "family", proof: "proof", terrace: "time-to-yourself", owner: "owner" };
  function tokens(v) { return String(v || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }
  function matchList(v, list) {
    var t = tokens(v);
    for (var i = 0; i < list.length; i++)
      for (var j = 0; j < t.length; j++)
        if (list[i][1].some(function (w) { return t[j] === w || t[j].indexOf(w) === 0; })) return list[i][0];
    return "";
  }
  function norm(a) { a = String(a || "").toLowerCase(); a = ALIAS[a] || a; return ANGLES[a] ? a : ""; }
  var angle = norm(window.RP_PAGE) || norm(qs.get("angle")) ||
              matchList(attr.utm_content, CONTENT_TOKENS) ||
              matchList(attr.utm_campaign, CAMPAIGN_TOKENS) ||
              matchList(qs.get("audience") || attr.audience, CAMPAIGN_TOKENS) || "cxo";
  attr.angle = angle;
  document.documentElement.setAttribute("data-rp-angle", angle);
  /* hidden tags on every lead (08): audience, pain, page variant; booking_type and slot are added by the flow */
  var TAGS = { audience: String(qs.get("audience") || attr.audience || C.AUDIENCE).slice(0, 60), pain: PAIN[angle] || angle, page: C.PAGE_VARIANT };

  /* the cards live in two lists of three on a computer and three lists of two on a phone (one screen each):
     the matching card moves to the front, the rest keep their order, and 01 is always the first card on screen */
  (function orderCards() {
    var lists = $$(".rp-cards"); if (!lists.length) return;
    var cards = []; lists.forEach(function (l) { cards = cards.concat($$(":scope > .rp-card", l)); });
    var k = FIRST_CARD[angle], at = -1;
    cards.forEach(function (c, i) { if (c.getAttribute("data-k") === k) at = i; });
    if (at > 0) cards.unshift(cards.splice(at, 1)[0]);
    var per = Math.ceil(cards.length / lists.length);
    cards.forEach(function (c, i) { lists[Math.min(lists.length - 1, Math.floor(i / per))].appendChild(c); });
    cards.forEach(function (c, i) { var n = c.querySelector(".rp-card-n"); if (n) n.textContent = (i < 9 ? "0" : "") + (i + 1); });
  })();
  track("rp_view", { angle: angle, page: C.PAGE_VARIANT });

  /* ---------- config values into the page ---------- */
  function fillConfig(root) { $$("[data-rp-price]", root).forEach(function (el) { el.textContent = C.PRICE_LINE; }); }
  fillConfig(document);

  var screens = $$("[data-screen]");

  /* ================= reveals (09, 4c): one GSAP timeline per screen, played once when the screen comes up =================
     Kicker rises 16px; each heading line rises out of its own mask; everything else rises 22px in turn; pictures open from a
     centred window while the photo settles from 1.12. Phones: lighter (12px, .6s). Reduced motion or no GSAP: shown at once. */
  var ANIM = document.documentElement.classList.contains("rp-anim") && !!(gsap && ST) && !reduce();
  function doneAll() { screens.forEach(function (s) { s.classList.add("rp-done"); }); }
  if (!ANIM) { document.documentElement.classList.remove("rp-anim"); doneAll(); }
  window.__rpReady = true;

  /* wrap each visual line of a heading in a mask; returns the inner lines and a function that puts the heading back */
  function maskLines(h) {
    var html = h.innerHTML, inner = [];
    var parts = $$(":scope > .rp-s", h);
    if (parts.length) {   // the hero line: each sentence is its own unit
      parts.forEach(function (p) { var w = document.createElement("span"); w.className = "rp-lni"; while (p.firstChild) w.appendChild(p.firstChild); p.appendChild(w); p.classList.add("rp-ln"); p.style.display = "inline-block"; inner.push(w); });
    } else {
      var words = h.textContent.trim().split(/\s+/);
      h.innerHTML = words.map(function (w) { return '<span class="rp-wd" style="display:inline-block">' + esc(w) + "</span>"; }).join(" ");
      var lines = [], top = null;
      $$(".rp-wd", h).forEach(function (s) { var t = s.offsetTop; if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; } lines[lines.length - 1].push(s.textContent); });
      h.innerHTML = lines.map(function (l) { return '<span class="rp-ln"><span class="rp-lni">' + esc(l.join(" ")) + "</span></span>"; }).join("");
      inner = $$(".rp-lni", h);
    }
    return { lines: inner, restore: function () { h.innerHTML = html; } };
  }

  function buildReveal(scr) {
    var hero = scr.id === "hero", ph = PHONE;
    var RISE = ph ? 12 : 22, DUR = ph ? 0.6 : 0.9, STAG = ph ? 0.05 : 0.08, LINE = ph ? 1 : 1.2, PIC = ph ? 1 : 1.2;
    var head = hero ? scr.querySelector(".rp-hero-txt") : scr.querySelector(".rp-hd");
    var kick = head ? head.querySelector(".r-kick") : null;
    var h = head ? head.querySelector(hero ? ".r-h1" : ".r-h2") : null;
    var rest = head ? $$(":scope > *", head).filter(function (el) { return el !== kick && el !== h; }) : [];
    rest = rest.concat($$("[data-rv]", scr).filter(function (el) { return !el.closest("[data-rv] [data-rv]") && rest.indexOf(el) < 0; }));
    var wins = $$("[data-win]", scr);
    var heroPic = hero ? scr.querySelector(".rp-hero-pic") : null;
    var tl = gsap.timeline({ paused: true });
    var m = null;
    if (kick) tl.fromTo(kick, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: DUR, ease: "power3.out" }, 0);
    if (h) {
      gsap.set(h, { opacity: 1 });
      m = maskLines(h);
      tl.fromTo(m.lines, { yPercent: 115 }, { yPercent: 0, duration: LINE, ease: "power4.out", stagger: 0.12 }, 0.1);
    }
    if (rest.length) tl.fromTo(rest, { y: RISE, opacity: 0 }, { y: 0, opacity: 1, duration: DUR, ease: "power3.out", stagger: STAG }, 0.35);
    if (heroPic) {
      tl.fromTo(heroPic, { clipPath: ph ? "inset(7% 8% 0% 8% round 18px)" : "inset(14% 17% 0% 17% round 28px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.6, ease: "power4.inOut" }, 0.2);
      var him = heroPic.querySelector("img"); if (him) tl.fromTo(him, { scale: 1.12 }, { scale: 1, duration: 6.5, ease: "power1.out" }, 0.2);
    }
    wins.forEach(function (w, i) {
      tl.fromTo(w, { clipPath: "inset(50% 50% 50% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: PIC, ease: "power4.inOut" }, 0.2 + i * 0.1);
      var ims = $$("img", w).filter(function (im) { return !im.closest(".leaflet-container"); }); if (ims.length && ims.length <= 3) tl.fromTo(ims, { scale: 1.12 }, { scale: 1, duration: 6.5, ease: "power1.out" }, 0.2 + i * 0.1);
    });
    /* the screen is done once the words and pictures are in (the slow photo settle runs on) */
    var marked = false;
    function finish() {
      if (marked) return; marked = true;
      scr.classList.add("rp-done");
      var all = [kick, h].concat(rest, wins, heroPic ? [heroPic] : []).filter(Boolean);
      gsap.set(all, { clearProps: "transform,opacity,clipPath" });
      if (m) m.restore();
    }
    var nl = m ? m.lines.length : 0;
    tl.call(finish, null, Math.max(kick ? DUR : 0, h ? 0.1 + LINE + 0.12 * Math.max(0, nl - 1) : 0, rest.length ? 0.35 + DUR + STAG * (rest.length - 1) : 0,
      wins.length ? 0.2 + PIC + 0.1 * (wins.length - 1) : 0, heroPic ? 1.8 : 0) + 0.02);
    tl.eventCallback("onComplete", function () { finish(); gsap.set($$("img", scr).filter(function (im) { return !im.closest(".leaflet-container"); }), { clearProps: "transform" }); /* never touch map tiles: Leaflet places them with transform */ });
    return tl;
  }
  if (ANIM) {
    var firstFonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]) : Promise.resolve();
    firstFonts.then(function () {
      screens.forEach(function (scr) {
        var tl = null;
        ST.create({ trigger: scr, start: PHONE ? "top 85%" : "top 65%", once: true, onEnter: function () { if (!tl) tl = buildReveal(scr); tl.play(); } });
      });
      ST.refresh();
    });
  }

  /* the fixed logo (and the test tag) turn light while a dark screen sits under them */
  (function logoTone() {
    var logo = document.querySelector(".rp-logo"); if (!logo) return;
    var raf = 0;
    function tone() {
      raf = 0;
      var r = logo.getBoundingClientRect(), y = r.top + r.height / 2, dark = false;
      for (var i = 0; i < screens.length; i++) { var q = screens[i].getBoundingClientRect(); if (q.top <= y && q.bottom > y) { dark = screens[i].hasAttribute("data-dark"); break; } }
      document.body.classList.toggle("rp-ui-dark", dark);
    }
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(tone); }, { passive: true });
    window.addEventListener("resize", tone); tone();
  })();

  /* ================= scrolling and the snap (09, 4a and 4b) =================
     Computer (mouse or trackpad): Lenis as on the main site, and the main site's gentle snap: it acts on where the glide is heading,
     while it is still moving, so the move bends onto the nearest screen top in one go. Phone: native scrolling; once the finger is up
     and the page has stopped for 180 ms, it glides onto the nearest screen top (within 60% of the screen); a touch stops the glide.
     Screens taller than the window keep a free zone between their top and their bottom. Never while the sheet, the film, the
     lightbox or a room view is open, or while typing. Off with reduced motion. window.__rpSnap counts the glides (for QA). */
  var TOUCH = window.matchMedia("(pointer: coarse)").matches;
  var lenis = null;
  if (!PHONE && !TOUCH && !reduce() && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.2, smoothWheel: true, touchMultiplier: 2, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    if (gsap) { gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0); }
    else (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    if (ST) lenis.on("scroll", ST.update);
    window.__rpLenis = lenis;
  }
  var snapRest = function () {};
  var sheetOpen = false;
  function snapBlocked() {
    if (sheetOpen || window.__rpFilmOpen || window.__rpLbOpen || window.__rpRoomOpen || document.documentElement.classList.contains("rp-locked")) return true;
    var a = document.activeElement;
    if (!(a && a.matches && a.matches("input, textarea"))) return false;
    /* phone (Abhi, 3 Dec 2026): a field only holds the snap while the keyboard is up; a field left focused after the keyboard closed used to stop the snap for the rest of the visit */
    if (TOUCH && window.visualViewport) return window.visualViewport.height < window.innerHeight - 120;
    return true;
  }
  var TALL = document.documentElement.classList.contains("rp-phone") ? 1.3 : 1.15;
  function snapTargets() {
    var de = document.documentElement, vh = window.innerHeight, max = de.scrollHeight - vh, y = window.scrollY, t = [];
    screens.forEach(function (s) {
      var r = s.getBoundingClientRect(), top = r.top + y;
      t.push(Math.min(top, max));
      if (r.height > vh * TALL) t.push(Math.min(top + r.height - vh, max));
    });
    if (!PHONE) t.push(max);   /* computer (Abhi, 3 Dec 2026): the foot of the page is always a stop, so a last screen a little taller than the window (the booking open in it) can scroll to the footer */
    return t.map(Math.round).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  }
  /* inside a tall screen, between its top and its bottom target, the page scrolls freely */
  function inFreeZone(y) {
    var vh = window.innerHeight, sy = window.scrollY;
    for (var i = 0; i < screens.length; i++) {
      var r = screens[i].getBoundingClientRect(); if (r.height <= vh * TALL) continue;
      var top = r.top + sy, bot = top + r.height - vh;
      if (y > top + 1 && y < bot - 1) return true;
    }
    return false;
  }
  var SNAP = window.__rpSnap = { enabled: !reduce(), count: 0, last: null, mode: lenis ? "lenis" : "settle" };
  (function desktopSnap() {
    if (!lenis) return;
    var REACH = 0.5, timer = 0, lastInput = 0;
    function settle() {
      timer = 0;
      if (snapBlocked()) return;
      var y = lenis.targetScroll, cur = lenis.scroll, tg = snapTargets(); if (!tg.length) return;
      if (inFreeZone(y)) return;
      var t = tg[0]; tg.forEach(function (v) { if (Math.abs(v - y) < Math.abs(t - y)) t = v; });
      if (Math.abs(t - y) > window.innerHeight * REACH || Math.abs(t - cur) <= 1 || Math.abs(t - y) <= 1) return;   // already there, or already heading there: no second glide
      var d = Math.abs(t - cur);
      SNAP.count++; SNAP.last = { from: Math.round(cur), to: t, at: Date.now() };
      lenis.scrollTo(t, { duration: Math.min(0.9, Math.max(0.45, d / 700 + 0.35)), easing: function (x) { return 1 - Math.pow(1 - x, 2.2); }, lock: true });
    }
    function later(ms) { clearTimeout(timer); timer = setTimeout(settle, ms); }
    window.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; later(110); }, { passive: true });
    window.addEventListener("keydown", function (e) { if (/^(Arrow|Page|Home|End| )/.test(e.key) && !snapBlocked()) later(140); });
    ["wheel", "keydown", "pointerdown"].forEach(function (n) { window.addEventListener(n, function () { lastInput = performance.now(); }, { passive: true }); });
    lenis.on("scroll", function () { if (performance.now() - lastInput > 600 && !SNAP.gliding) later(220); });
  })();
  (function phoneSettle() {
    if (lenis || reduce()) return;
    var timer = 0, down = false, raf = 0, gliding = false;
    var HTML = document.documentElement;
    /* phone.html (pass 5): the CSS snap steps aside while our glide runs, so the two never pull against each other */
    function done() { raf = 0; gliding = false; SNAP.gliding = false; HTML.classList.remove("rp-nosnap"); }
    SNAP.cancel = function () { if (raf) cancelAnimationFrame(raf); done(); };
    function settle() {
      timer = 0;
      if (down || gliding || snapBlocked()) return;
      var y = window.scrollY, vh = window.innerHeight, tg = snapTargets(); if (!tg.length) return;
      if (inFreeZone(y)) return;
      var best = tg[0]; tg.forEach(function (v) { if (Math.abs(v - y) < Math.abs(best - y)) best = v; });
      var d = best - y;
      var REACH = document.documentElement.classList.contains("rp-phone") ? 0.18 : 0.6;   // phone.html (Abhi, 3 Dec, pass 7): scroll freely; snap only when it comes to rest within 18% of a screen of a section's start or end
      if (Math.abs(d) <= 1.5 || Math.abs(d) > vh * REACH) return;
      var dur = Math.min(1.25, 0.8 + Math.abs(d) / vh * 1.6) * 1000, t0 = performance.now();   // pass 10: a long, soft glide (about 0.9 to 1.1 s)
      HTML.classList.add("rp-nosnap");
      gliding = true; SNAP.gliding = true; SNAP.count++; SNAP.last = { from: Math.round(y), to: best, at: Date.now() };
      (function step(now) {
        if (!gliding) return;
        var p = Math.min(1, (now - t0) / dur), e = -(Math.cos(Math.PI * p) - 1) / 2;
        window.scrollTo(0, y + d * e);
        if (p < 1) raf = requestAnimationFrame(step); else done();
      })(t0);
    }
    function later() { clearTimeout(timer); timer = setTimeout(settle, HTML.classList.contains("rp-phone") ? 220 : 180); }   // phone.html: wait until the page has really come to rest
    window.addEventListener("scroll", function () { if (!gliding) later(); }, { passive: true });
    window.addEventListener("touchstart", function () { down = true; clearTimeout(timer); if (gliding) SNAP.cancel(); }, { passive: true });
    function up() { down = false; later(); }
    window.addEventListener("touchend", up, { passive: true });
    window.addEventListener("touchcancel", up, { passive: true });
    window.addEventListener("wheel", function () { if (gliding) SNAP.cancel(); }, { passive: true });
  })();

  /* ---------- the commute section shares its answers with the lead ---------- */
  var WORK = window.ROOTS_WORK || [];
  /* home: { name, lat, lng } ; work: { id, name, lat, lng, min, path, typed } ; fromHome: minutes, with basis "route" or "typed" */
  var commute = { home: null, work: null, fromHome: null, basis: "", fromRoots: null };
  function commuteLead() {
    if (!commute.work && !commute.home) return null;
    var o = { home_area: commute.home ? commute.home.name : "", workplace: commute.work ? commute.work.name : "", mins_roots: commute.fromRoots, mins_home: commute.fromHome, mins_home_basis: commute.basis };
    if (commute.fromHome && commute.fromRoots) { var d = Math.max(0, (commute.fromHome - commute.fromRoots) * 2); o.back_day_min = d; o.back_year_hours = Math.round(d * C.WORK_DAYS / 60); }
    return o;
  }

  /* ================= the visit flow (one component: the sheet and the inline form share markup, logic and state) =================
     Step 1: name and mobile; the lead is saved here (lead_submit). Step 2: the slot picker (a visit or a call first, a day, a time)
     and one optional question; Confirm or Skip. Step 3: the thank-you, at its own address (#thank-you), which sends lead_complete.
     Every day and time comes from RP_CONFIG.SLOTS (placeholders until SVAM confirms). */
  var CODES = [["+91", "+91 India"], ["+971", "+971 UAE"], ["+1", "+1 USA and Canada"], ["+44", "+44 UK"], ["+65", "+65 Singapore"], ["+61", "+61 Australia"],
    ["+974", "+974 Qatar"], ["+966", "+966 Saudi Arabia"], ["+968", "+968 Oman"], ["+965", "+965 Kuwait"], ["+973", "+973 Bahrain"], ["+49", "+49 Germany"], ["other", "Other"]];
  /* the optional questions after the slot (RP_CONFIG.STEP2_QUESTIONS picks which; 08 recommends budget only) */
  var QDEF = {
    budget: { q: "What is your approximate property budget?", o: [["4-4.5", "₹4 to 4.5 Cr"], ["4.5-5", "₹4.5 to 5 Cr"], ["5+", "Above ₹5 Cr"], ["discuss", "Prefer to discuss"]] },
    workplace: { q: "Where do you currently work?", o: WORK.map(function (w) { return [w.id, w.name]; }).concat([["other", "Other"]]) },
    role: { q: "What best describes your professional role?", o: [["cxo", "CXO"], ["founder", "Founder"], ["md", "MD"], ["director", "Director"], ["senior-management", "Senior Management"], ["other", "Other"]] }
  };
  var QS = (C.STEP2_QUESTIONS || []).filter(function (k) { return QDEF[k]; }).map(function (k) { return { k: k, q: QDEF[k].q, o: QDEF[k].o }; });
  var LABEL = {}; QS.forEach(function (g) { LABEL[g.k] = {}; g.o.forEach(function (o) { LABEL[g.k][o[0]] = o[1]; }); });
  var MODES = [["visit", "Visit the model villa"], ["call", "A call first"]];
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayName(d) { return DOW[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()]; }
  /* the times on offer for a mode and a day: [value "HH:MM", label, small label] */
  function timesFor(mode, d) {
    var S = C.SLOTS || {}, list = allTimes(mode, d);
    var now = new Date(), soon = now.getTime() + (S.leadHours || 0) * 3600000;
    return list.filter(function (t) {
      var hm = t[0].split(":"), at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hm[0], +hm[1] || 0);
      return at.getTime() >= soon;
    });
  }
  /* the next N days that still have a time left */
  function daysFor(mode) {
    var out = [], n = (C.SLOTS && C.SLOTS.days) || 7, t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (var i = 0; i < n + 1 && out.length < n; i++) {
      var d = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + i);
      if (!timesFor(mode, d).length) continue;
      out.push({ v: ymd(d), d: d, top: i === 0 ? "Today" : i === 1 ? "Tomorrow" : DOW[d.getDay()], sub: d.getDate() + " " + MON[d.getMonth()], wk: d.getDay() === 0 || d.getDay() === 6 });
    }
    return out;
  }
  function allTimes(mode, d) {
    var S = C.SLOTS || {}, wk = d.getDay() === 0 || d.getDay() === 6;
    return mode === "call" ? ((S.call && (S.call.any || (wk ? S.call.weekend : S.call.weekday))) || []) : ((S.visit && (wk ? S.visit.weekend : S.visit.weekday)) || []);
  }
  function slotLabel(b) {
    if (!b || !b.day || !b.time) return "";
    var p = b.day.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    var t = allTimes(b.mode, d).filter(function (x) { return x[0] === b.time; })[0];
    var lab = b.mode === "call" ? (t && t[2]) || b.time : (t && t[1]) || b.time;
    return dayName(d) + ", " + lab;
  }

  var booking = null; /* { event_id, name, phone, country_code, ctx, ans, mode, day, time, done, booking_type, slot, slot_label } for this session */
  try { booking = JSON.parse(sessionStorage.getItem("rp:booking") || "null"); } catch (e) {}
  function saveBooking() { try { sessionStorage.setItem("rp:booking", JSON.stringify(booking)); } catch (e) {} }
  /* Abhi, 3 Dec 2026: a finished booking is not shown again after a refresh. The page opens on the form, with the name and number
     filled in from last time, so a visitor who changes their mind can book again. A booking still in progress (number saved, no time yet) resumes. */
  var again = null;
  if (booking && booking.done) { again = { name: booking.name, phone: booking.phone, cc: booking.country_code }; booking = null; try { sessionStorage.removeItem("rp:booking"); } catch (e) {} }
  function first(name) { return String(name || "").trim().split(/\s+/)[0] || ""; }

  function flowHTML(p, mode) {
    var opts = CODES.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("");
    var groups = QS.map(function (g, gi) {
      return '<div class="rp-qg"><p class="r-lab" id="' + p + "Q" + gi + '">' + g.q + ' <span class="rp-opt-l">(optional)</span></p>' +
        '<div class="rp-opts" role="group" aria-labelledby="' + p + "Q" + gi + '" data-k="' + g.k + '">' +
        g.o.map(function (o) { return '<button type="button" class="rp-chip rp-opt" data-v="' + o[0] + '" aria-pressed="false">' + esc(o[1]) + "</button>"; }).join("") + "</div>" +
        (g.k === "workplace" ? '<input class="rp-in rp-wother" name="wother" hidden aria-label="Your workplace or company" placeholder="Workplace or company" autocomplete="organization" maxlength="80">' : "") +
        "</div>";
    }).join("");
    return '' +
      '<div class="rp-step" data-step="1">' +
        '<div class="rp-step-hd">' +
          '<h2 class="r-st rp-st" id="' + p + 'T1" tabindex="-1">Your next home deserves a closer look.</h2>' +
          '<p class="r-body">Leave your number. We\'ll call to set up a private walkthrough.</p>' +
        "</div>" +
        '<form class="rp-form" novalidate>' +
          '<div class="rp-form-row">' +
          '<div class="rp-f"><label class="r-lab" for="' + p + 'Name">Name</label>' +
            '<input class="rp-in" id="' + p + 'Name" name="name" autocomplete="name" autocapitalize="words" enterkeyhint="next" aria-describedby="' + p + 'NameE">' +
            '<p class="r-sm rp-ferr" id="' + p + 'NameE" aria-live="polite"></p></div>' +
          '<div class="rp-f"><label class="r-lab" for="' + p + 'Phone">Mobile number</label>' +
            '<div class="rp-tel"><select class="rp-in" name="cc" aria-label="Country code">' + opts + "</select>" +
            '<input name="ccx" class="rp-in rp-ccx" hidden aria-label="Country code" placeholder="+" inputmode="tel" autocomplete="tel-country-code" maxlength="6">' +
            '<input class="rp-in" id="' + p + 'Phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" enterkeyhint="done" placeholder="10-digit mobile" aria-describedby="' + p + 'PhoneE"></div>' +
            '<p class="r-sm rp-ferr" id="' + p + 'PhoneE" aria-live="polite"></p></div>' +
          "</div>" +
          '<input class="rp-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<button class="rp-btn rp-btn-w" type="submit">' + esc(C.SUBMIT_LABEL) + "</button>" +
          '<p class="r-sm rp-privacy">Your information will only be used to respond to your enquiry and coordinate your visit.</p>' +
          '<p class="r-sm rp-err" role="alert"></p>' +
          '<p class="r-lab rp-stepn">Step 1 of 2</p>' +
        "</form>" +
      "</div>" +
      '<div class="rp-step" data-step="2" hidden>' +
        '<button type="button" class="rp-back r-lab"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>Back</button>' +
        '<h2 class="r-st rp-st" id="' + p + 'T2" tabindex="-1">When would you like to come?</h2>' +
        '<div class="rp-qg"><p class="r-lab rp-sr" id="' + p + 'Mq">Visit or call</p><div class="rp-mode" role="group" aria-labelledby="' + p + 'Mq">' +
          MODES.map(function (m) { return '<button type="button" class="rp-chip" data-mode="' + m[0] + '" aria-pressed="' + (m[0] === "visit") + '">' + m[1] + "</button>"; }).join("") + "</div></div>" +
        '<div class="rp-qg"><p class="r-lab" id="' + p + 'Dq">Pick a day</p><div class="rp-days" role="group" aria-labelledby="' + p + 'Dq"></div></div>' +
        '<div class="rp-qg"><p class="r-lab" id="' + p + 'Tq">Pick a time</p><div class="rp-times" role="group" aria-labelledby="' + p + 'Tq"></div><p class="r-sm rp-tnote" aria-live="polite"></p></div>' +
        groups +
        '<button type="button" class="rp-btn rp-btn-w rp-confirm">Confirm this time</button>' +
        '<p class="r-sm rp-err" role="alert"></p>' +
        '<button type="button" class="rp-tlink rp-skip">None of these work? Skip, and we\'ll call you to find a time.</button>' +
        '<p class="r-lab rp-stepn">Step 2 of 2</p>' +
      "</div>" +
      '<div class="rp-step rp-thanks" data-step="3" hidden>' +
        '<h2 class="r-st rp-st" id="' + p + 'T3" tabindex="-1"></h2>' +
        '<p class="r-sm rp-note" hidden></p>' +
        '<p class="r-body">We call to confirm.</p>' +
        '<button type="button" class="rp-tlink rp-rebook">Change the day or time</button>' +
        '<p class="r-body rp-th-nlp">No long presentations.</p>' +
        (TEST ? '<p class="r-lab rp-testnote">Test mode: nothing was sent to SVAM.</p>' : "") +
        (mode === "sheet" ? '<button type="button" class="rp-btn rp-ghost rp-done-x">Back to the page</button>' : "") +
      "</div>";
  }

  var flows = [];
  function Flow(root, mode) {
    var p = mode === "sheet" ? "rpS" : "rpI", F = { root: root, mode: mode, ctx: { source: mode === "inline" ? "enquiry-form" : "" } };
    root.innerHTML = flowHTML(p, mode); fillConfig(root);
    var steps = $$(".rp-step", root), form = $$("form", root)[0], fName = form.elements.name, fPhone = form.elements.phone, fCc = form.elements.cc, fCcx = form.elements.ccx;
    if (again) { fName.value = again.name || ""; if (again.cc && [].some.call(fCc.options || [], function (o) { return o.value === again.cc; })) { fCc.value = again.cc; fPhone.value = again.phone || ""; } }
    var eName = $(p + "NameE"), ePhone = $(p + "PhoneE"), eForm = form.querySelector(".rp-err"), e2 = steps[1].querySelector(".rp-err"), bSubmit = form.querySelector("button[type=submit]");
    var bConfirm = steps[1].querySelector(".rp-confirm"), bSkip = steps[1].querySelector(".rp-skip"), wOther = steps[1].querySelector(".rp-wother"), busy = false;
    var daysEl = steps[1].querySelector(".rp-days"), timesEl = steps[1].querySelector(".rp-times"), tnote = steps[1].querySelector(".rp-tnote");
    F.step = 1;
    function fieldErr(inp, el, msg) { el.textContent = msg || ""; if (msg) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid"); }
    F.show = function (n, focus) {
      F.step = n;
      steps.forEach(function (s) { s.hidden = +s.getAttribute("data-step") !== n; });
      root.setAttribute("data-step", n);
      if (root.scrollTop) root.scrollTop = 0;
      var cur = steps[n - 1];
      if (!reduce()) { cur.classList.remove("rp-enter"); void cur.offsetWidth; cur.classList.add("rp-enter"); }
      if (mode === "sheet") sheetPanel.setAttribute("aria-labelledby", p + "T" + n);
      if (focus) {
        var t = n === 1 ? fName : $(p + "T" + n);
        setTimeout(function () { try { t.focus({ preventScroll: mode !== "sheet" }); } catch (e) { t.focus(); } }, 30);
      }
    };
    /* ---- step 2: the slot picker ---- */
    function paintPicker() {
      var b = booking || {}, md = b.mode || "visit";
      $$("[data-mode]", steps[1]).forEach(function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-mode") === md)); });
      var days = daysFor(md);
      if (b.day && !days.some(function (d) { return d.v === b.day; })) { b.day = ""; b.time = ""; }
      daysEl.innerHTML = days.map(function (d) {
        return '<button type="button" class="rp-chip" data-day="' + d.v + '" aria-pressed="' + (b.day === d.v) + '" aria-label="' + esc(dayName(d.d)) + (d.wk ? ", weekend" : "") + '">' +
          "<span>" + d.top + "</span><small>" + (d.top === DOW[d.d.getDay()] ? d.sub : DOW[d.d.getDay()] + " " + d.sub) + "</small>" + (d.wk ? '<small class="rp-wk">Weekend</small>' : "") + "</button>";
      }).join("");
      var times = [];
      if (b.day) { var q = b.day.split("-"); times = timesFor(md, new Date(+q[0], +q[1] - 1, +q[2])); }
      if (b.time && !times.some(function (t) { return t[0] === b.time; })) b.time = "";
      timesEl.innerHTML = times.map(function (t) {
        return '<button type="button" class="rp-chip" data-time="' + t[0] + '" aria-pressed="' + (b.time === t[0]) + '">' + (t[2] ? "<span>" + esc(t[1]) + "</span><small>" + esc(t[2]) + "</small>" : esc(t[1])) + "</button>";
      }).join("");
      timesEl.hidden = !times.length;
      tnote.textContent = !b.day ? "Pick a day to see the times." : md === "call" ? "We call you in this window." : "";
      var a = b.ans || {};
      $$(".rp-opts", steps[1]).forEach(function (g) {
        var k = g.getAttribute("data-k");
        $$(".rp-opt", g).forEach(function (x) { x.setAttribute("aria-pressed", String(a[k] === x.getAttribute("data-v"))); });
      });
      if (wOther) { wOther.hidden = a.workplace !== "other"; if (a.workplace === "other" && !wOther.value) wOther.value = a.workplace_other || ""; }
      bConfirm.textContent = md === "call" ? "Confirm this call" : "Confirm this time";
    }
    F.paintPicker = paintPicker;
    /* the workplace from the commute section, unless the visitor has already answered here */
    F.prefill = function () {
      if (!booking) return;
      booking.ans = booking.ans || {};
      if (LABEL.workplace && !booking.ans.workplace && commute.work) {
        if (commute.work.typed) { booking.ans.workplace = "other"; booking.ans.workplace_other = commute.work.name; if (wOther) wOther.value = commute.work.name; }
        else booking.ans.workplace = commute.work.id;
      }
      $(p + "T2").textContent = "Thank you" + (first(booking.name) ? ", " + first(booking.name) : "") + ". When would you like to come?";
      paintPicker();
    };
    steps[1].addEventListener("click", function (e) {
      if (!booking) return;
      var m = e.target.closest("[data-mode]"), d = e.target.closest("[data-day]"), t = e.target.closest("[data-time]"), o = e.target.closest(".rp-opt");
      if (m) { var nm = m.getAttribute("data-mode"); if (booking.mode !== nm) { booking.mode = nm; booking.time = ""; track("slot_mode", { mode: nm }); } }
      else if (d) { booking.day = d.getAttribute("data-day"); booking.time = ""; }
      else if (t) { booking.time = t.getAttribute("data-time"); }
      else if (o) {
        var k = o.parentNode.getAttribute("data-k"), v = o.getAttribute("data-v");
        booking.ans = booking.ans || {}; booking.ans[k] = booking.ans[k] === v ? "" : v;
      } else return;
      booking.mode = booking.mode || "visit";
      e2.textContent = "";
      saveBooking(); paintPicker();
      var again = m ? steps[1].querySelector('[data-mode="' + booking.mode + '"]') : d ? steps[1].querySelector('[data-day="' + booking.day + '"]') : t ? steps[1].querySelector('[data-time="' + booking.time + '"]') : null;
      if (again && document.activeElement !== again) try { again.focus({ preventScroll: true }); } catch (x) {}
      if (o && wOther && booking.ans.workplace === "other") wOther.focus();
    });
    if (wOther) wOther.addEventListener("input", function () { if (booking) { booking.ans = booking.ans || {}; booking.ans.workplace_other = wOther.value.trim().slice(0, 80); } });
    F.paintThanks = function (note) {
      var b = booking || {}, f = first(b.name), lead = "Thank you" + (f ? ", " + f : "") + ". ";
      /* phone pass 6 (Abhi): the thanks on one line, the booking on the next with the day and time in bold (built as text nodes, never as HTML) */
      var t3 = $(p + "T3"); t3.textContent = "";
      var hi = document.createElement("span"); hi.className = "rp-th-hi"; hi.textContent = lead; t3.appendChild(hi);
      var when = document.createElement("span"); when.className = "rp-th-when"; t3.appendChild(when);
      var say = function (a, bold, c) { when.appendChild(document.createTextNode(a)); if (bold) { var x = document.createElement("b"); x.textContent = bold; when.appendChild(x); } if (c) when.appendChild(document.createTextNode(c)); };
      if (b.booking_type === "visit" && b.slot_label) say("Your visit is booked for ", b.slot_label, ".");
      else if (b.booking_type === "call" && b.slot_label) say("We'll call you on ", b.slot_label, ".");
      else say("Your visit request is in.");
      var nt = steps[2].querySelector(".rp-note"); nt.textContent = note || ""; nt.hidden = !note;
      var rb = steps[2].querySelector(".rp-rebook"); if (rb) rb.hidden = !b.event_id;
    };
    /* the country code: "Other" swaps the list for a small box */
    fCc.addEventListener("change", function () {
      var other = fCc.value === "other";
      fCcx.hidden = !other; fCc.hidden = other;
      fPhone.placeholder = fCc.value === "+91" ? "10-digit mobile" : "Mobile number";
      if (other) fCcx.focus();
    });
    fCcx.addEventListener("blur", function () { if (!fCcx.value.replace(/[\s+]/g, "")) { fCcx.hidden = true; fCc.hidden = false; fCc.value = "+91"; fPhone.placeholder = "10-digit mobile"; } });
    fName.addEventListener("input", function () { if (eName.textContent) fieldErr(fName, eName, ""); });
    fPhone.addEventListener("input", function () { if (ePhone.textContent) fieldErr(fPhone, ePhone, ""); });

    form.addEventListener("submit", function (e) {
      e.preventDefault(); if (busy) return;
      eForm.textContent = ""; fieldErr(fName, eName, ""); fieldErr(fPhone, ePhone, "");
      var name = fName.value.trim().replace(/\s+/g, " "), other = fCc.value === "other";
      var cc = other ? "+" + fCcx.value.replace(/\D/g, "") : fCc.value, phone = null, bad = null;
      if (name.replace(/[^A-Za-zÀ-￿]/g, "").length < 2) { fieldErr(fName, eName, "Please add your name."); bad = fName; }
      if (other && cc.length < 2) { fieldErr(fPhone, ePhone, "Please add your country code, for example +49."); bad = bad || fCcx; }
      else if (cc === "+91") { phone = cleanIN(fPhone.value); if (!phone) { fieldErr(fPhone, ePhone, "Please check your mobile number. It should have 10 digits."); bad = bad || fPhone; } }
      else { var d = fPhone.value.replace(/\D/g, ""); if (d.length < 6 || d.length > 13) { fieldErr(fPhone, ePhone, "Please check your mobile number, without the country code."); bad = bad || fPhone; } else phone = d; }
      if (bad) { bad.focus(); return; }
      if (form.elements.website.value) { /* honeypot: the normal thank-you, nothing saved */
        booking = { name: name, done: true, ctx: F.ctx, ans: {}, booking_type: "none" }; F.paintThanks(); F.show(3, true); return;
      }
      if (navigator.onLine === false) { eForm.textContent = "You seem to be offline. Please check your connection and try again."; return; }
      /* OTP_ENABLED (placeholder, off): a code or WhatsApp check of the number would go here, before the lead is saved */
      busy = true; bSubmit.disabled = true; bSubmit.textContent = "Saving...";
      var eid = "rp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      var next = { event_id: eid, name: name, phone: phone, country_code: cc, ctx: F.ctx, ans: {}, mode: "visit", day: "", time: "", done: false, booking_type: "none" };
      send(lead(next, "contact"), qs.get("rp_fail") === "1")
        .then(function () {
          booking = next; F.prefill(); saveBooking();
          track("lead_submit", { event_id: eid, source: F.ctx.source, angle: angle, audience: TAGS.audience, page: TAGS.page, test_mode: TEST });
          F.show(2, true); syncOthers(F);
        }, function () { eForm.textContent = "Sorry, that didn't go through. Please try again in a moment."; })
        .then(function () { busy = false; bSubmit.disabled = false; bSubmit.textContent = C.SUBMIT_LABEL; });
    });
    function finish(note) {
      booking.done = true; saveBooking(); F.paintThanks(note); F.show(3, true); syncOthers(F);
      thanksAddress(booking);
    }
    bConfirm.addEventListener("click", function () {
      if (busy || !booking || !booking.event_id) return;
      if (!booking.day || !booking.time) { e2.textContent = "Please pick a day and a time, or use Skip below."; return; }
      booking.booking_type = booking.mode === "call" ? "call" : "visit";
      booking.slot = booking.day + "T" + booking.time; booking.slot_label = slotLabel(booking);
      busy = true; bConfirm.disabled = true; bConfirm.textContent = "Saving..."; e2.textContent = "";
      send(lead(booking, "booking"), qs.get("rp_fail") === "2")
        .then(function () { track("booking", { event_id: booking.event_id, booking_type: booking.booking_type, slot: booking.slot, source: F.ctx.source }); finish(); },
              function () { finish("Your number is saved. We couldn't save the time, so our team will ask on the call."); })
        .then(function () { busy = false; bConfirm.disabled = false; paintPicker(); });
    });
    bSkip.addEventListener("click", function () {
      if (busy || !booking || !booking.event_id) return;
      booking.booking_type = "none"; booking.slot = ""; booking.slot_label = "";
      busy = true;
      send(lead(booking, "booking"), false).then(function () { track("booking", { event_id: booking.event_id, booking_type: "none", slot: "" }); finish(); }, function () { finish(); })
        .then(function () { busy = false; });
    });
    steps[1].querySelector(".rp-back").addEventListener("click", function () { F.show(1, true); });
    /* Abhi, 3 Dec 2026: from the thank-you, back to the day and time picker to change the booking (same lead, same event id; Confirm sends the new time) */
    var rebook = steps[2].querySelector(".rp-rebook");
    if (rebook) rebook.addEventListener("click", function () {
      if (busy || !booking || !booking.event_id) return;
      booking.done = false; saveBooking(); F.prefill(); F.show(2, true); syncOthers(F);
      if (location.hash === (C.THANKS_HASH || "#thank-you")) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
    });
    var dx = root.querySelector(".rp-done-x"); if (dx) dx.addEventListener("click", function () { closeSheet(); });
    /* where the flow starts: the thank-you once done, the picker once the number is saved */
    F.sync = function () {
      if (booking && booking.done) { F.paintThanks(); F.show(3, false); }
      else if (booking && booking.event_id) { F.prefill(); F.show(2, false); }
      else F.show(1, false);
    };
    flows.push(F);
    return F;
  }
  function syncOthers(from) { flows.forEach(function (f) { if (f !== from && !(f.mode === "sheet" && sheetOpen)) f.sync(); }); }
  /* the thank-you has its own address so it can be counted: #thank-you, and lead_complete once per booking */
  function thanksAddress(b) {
    var H = C.THANKS_HASH || "#thank-you";
    if (location.hash !== H) { try { history.pushState({ rp: "thanks" }, "", location.pathname + location.search + H); } catch (e) {} }
    if (!b.completeSent) {
      b.completeSent = true; saveBooking();
      track("lead_complete", { event_id: b.event_id, booking_type: b.booking_type || "none", slot: b.slot || "", source: (b.ctx && b.ctx.source) || "", angle: angle, audience: TAGS.audience, page: TAGS.page, test_mode: TEST });
    }
  }
  function clearThanksAddress() {
    /* the page keeps its own place when Back leaves the thank-you address (the browser would restore the locked, fixed page at 0) */
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
  if (location.hash === (C.THANKS_HASH || "#thank-you")) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  }
  if (location.hash === (C.THANKS_HASH || "#thank-you")) clearThanksAddress();   // a reload or a shared link does not show a thank-you
  window.addEventListener("popstate", function () {
    if (location.hash !== (C.THANKS_HASH || "#thank-you") && sheetOpen) { var y = lockY; closeSheet(true); requestAnimationFrame(function () { if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); }); }
  });

  function lead(b, step) {
    var c = b.ctx || {}, a = b.ans || {}, body = {
      event_id: b.event_id, kind: "site-visit", step: step, name: b.name, phone: b.phone, country_code: b.country_code,
      source: c.source || "", want: c.want || "", angle: angle,
      audience: TAGS.audience, pain: TAGS.pain, page: TAGS.page, page_path: location.pathname, site: window.RP_SITE || "", page_url: String(location.href).slice(0, 300),
      booking_type: b.booking_type || "none", slot: b.slot || "", slot_label: b.slot_label || "",
      otp_verified: C.OTP_ENABLED ? false : null, attr: attr
    };
    KEYS.forEach(function (k) { if (attr[k]) body[k] = attr[k]; });
    if (step === "booking") QS.forEach(function (g) {
      var v = a[g.k]; body[g.k] = v ? (v === "other" ? "Other" : LABEL[g.k][v] || v) : "";
      if (g.k === "workplace") body.workplace_other = v === "other" ? (a.workplace_other || "") : "";
    });
    var cm = commuteLead(); if (cm) body.commute = cm;
    return body;
  }
  function cleanIN(v) {
    var d = String(v || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d[0] === "0") d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? d : null;
  }

  /* ---------- the sheet: a bottom sheet on phones, a centred dialog on a computer (it scrolls inside; snapping is paused) ---------- */
  var sheet = document.createElement("div");
  sheet.className = "rp rp-sheet"; sheet.id = "rpSheet"; sheet.hidden = true;
  sheet.innerHTML = '<div class="rp-sheet-bd" data-x></div><div class="rp-sheet-p" role="dialog" aria-modal="true" aria-labelledby="rpST1">' +
    '<button type="button" class="rp-sheet-x r-lab" aria-label="Close the booking form">Close<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
    '<div class="rp-sheet-body"></div></div>';
  document.body.appendChild(sheet);
  var sheetPanel = sheet.querySelector(".rp-sheet-p"), sheetBody = sheet.querySelector(".rp-sheet-body");
  var sheetFlow = Flow(sheetBody, "sheet");
  var inlineBox = $("rpVisitBox"), inlineFlow = inlineBox ? Flow(inlineBox, "inline") : null;
  if (inlineFlow) inlineFlow.sync();

  sheetBody.setAttribute("data-lenis-prevent", "");
  var lastFocus = null, lockY = 0, locks = 0, inerted = [], closeT = 0;
  function lock(on) {
    var de = document.documentElement, b = document.body;
    if (on) {
      if (locks++) return;
      lockY = window.scrollY;
      if (SNAP.cancel) SNAP.cancel();
      if (lenis) lenis.stop();
      de.classList.add("rp-locked");
      if (PHONE || TOUCH) { b.style.position = "fixed"; b.style.top = -lockY + "px"; b.style.left = "0"; b.style.right = "0"; b.style.width = "100%"; }
    } else {
      if (!locks || --locks) return;
      if (PHONE || TOUCH) { b.style.position = ""; b.style.top = ""; b.style.left = ""; b.style.right = ""; b.style.width = ""; }
      de.classList.remove("rp-locked");
      window.scrollTo(0, lockY);
      if (lenis) { lenis.scrollTo(lockY, { immediate: true, force: true }); lenis.start(); }
      snapRest();
    }
  }
  function setInert(on) {
    if (on) { inerted = [].slice.call(document.body.children).filter(function (el) { return el !== sheet && el.tagName !== "SCRIPT" && !el.hasAttribute("inert"); }); inerted.forEach(function (el) { el.setAttribute("inert", ""); }); }
    else { inerted.forEach(function (el) { el.removeAttribute("inert"); }); inerted = []; }
  }
  function openSheet(opener, ctx) {
    if (sheetOpen) return;
    clearTimeout(closeT);
    sheetOpen = true; lastFocus = opener || document.activeElement;
    sheetFlow.ctx = ctx;
    if (booking && !booking.done && ctx.want && booking.ctx) booking.ctx.want = booking.ctx.want || ctx.want;
    sheetFlow.sync();
    lock(true); setInert(true); stickState();
    sheet.hidden = false; void sheet.offsetWidth; sheet.classList.add("rp-open");
    sheetBody.scrollTop = 0;
    var n = sheetFlow.step;
    setTimeout(function () { var t = n === 1 ? $("rpSName") : $("rpST" + n); if (t) t.focus({ preventScroll: true }); }, reduce() ? 0 : 60);
    track("sheet_open", { source: ctx.source, angle: angle });
  }
  function closeSheet(fromHistory) {
    if (!sheetOpen) return;
    sheetOpen = false; track("sheet_close", { step: sheetFlow.step, source: sheetFlow.ctx.source });
    if (!fromHistory) clearThanksAddress();
    sheet.classList.remove("rp-open");
    setInert(false); lock(false);
    stickState();   // first, so a sticky opener is visible again and can take focus back
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); } }
    closeT = setTimeout(function () { sheet.hidden = true; }, reduce() ? 0 : 320);
    if (inlineFlow) inlineFlow.sync();
  }
  sheet.addEventListener("click", function (e) { if (e.target.closest("[data-x]") || e.target.closest(".rp-sheet-x")) closeSheet(); });
  function trapTab(e, box) {
    var f = $$('button:not([disabled]), [href], input:not([type=hidden]):not(.rp-hp), select, video, [tabindex="0"]', box).filter(function (el) { return !el.hidden && !el.closest("[hidden]") && el.offsetParent !== null; });
    if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
  }
  document.addEventListener("keydown", function (e) {
    if (!sheetOpen) return;
    if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
    if (e.key === "Tab") trapTab(e, sheetPanel);
  });

  /* every booking button opens the same sheet in place */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-cta]"); if (!b || sheet.contains(b)) return;
    e.preventDefault(); e.stopPropagation();
    var src = b.getAttribute("data-cta"), ctx = { source: src, want: b.getAttribute("data-want") || "" };
    track("cta_click", { cta: src, angle: angle });
    openSheet(b, ctx);
  }, true);

  /* ---------- the booking button that stays: the phone bar and the desktop pill, both at the bottom centre ----------
     Hidden until the hero's own button has scrolled away, while any other booking button or the form is on screen, and over the footer. */
  var stick = $("rpStick"), sv = { heroOut: false, ctas: 0, visit: false, foot: false, focus: false };
  function stickState() {
    if (!stick) return;
    stick.classList.toggle("rp-on", sv.heroOut && !sv.ctas && !sv.visit && !sv.foot && !sv.focus && !sheetOpen && !window.__rpLbOpen && !window.__rpFilmOpen);
  }
  if (stick && "IntersectionObserver" in window) {
    var heroBtn = document.querySelector('#hero [data-cta="hero"]');
    if (heroBtn) new IntersectionObserver(function (es) { var e = es[es.length - 1]; sv.heroOut = !e.isIntersecting && e.boundingClientRect.top < 0; stickState(); }).observe(heroBtn);
    else sv.heroOut = true;
    var onScreen = [];
    var ctaIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = onScreen.indexOf(e.target); if (e.isIntersecting && i < 0) onScreen.push(e.target); else if (!e.isIntersecting && i >= 0) onScreen.splice(i, 1); });
      sv.ctas = onScreen.length; stickState();
    });
    $$("main [data-cta]").forEach(function (b) { if (b.getAttribute("data-cta") !== "hero") ctaIO.observe(b); });
    var vs = $("rp-visit"); if (vs) new IntersectionObserver(function (es) { sv.visit = es[es.length - 1].isIntersecting; stickState(); }).observe(vs);
  }
  // the footer: the sticky button stays hidden over it, and the fixed logo steps aside (no second SVAM name on screen)
  var ft = $("contact");
  if (ft && "IntersectionObserver" in window) new IntersectionObserver(function (es) {
    var on = es[es.length - 1].isIntersecting; sv.foot = on; document.body.classList.toggle("rp-at-foot", on); stickState();
  }).observe(ft);
  document.addEventListener("focusin", function (e) { if (e.target.matches && e.target.matches("input, select, textarea") && !sheet.contains(e.target)) { sv.focus = true; stickState(); } });
  document.addEventListener("focusout", function () { setTimeout(function () { var a = document.activeElement; sv.focus = !!(a && a.matches && a.matches("input, select, textarea") && !sheet.contains(a)); stickState(); }, 60); });

  /* ================= the commute (Option B, 08): where you live, where you work; both drives routed the same way =================
     From The Roots: OSRM light-traffic minutes (rp/places.js for the listed workplaces, live OSRM for "Other").
     From your home: live OSRM, the same basis, kept for the session. If the route lookup fails, the visitor types their minutes.
     Time back per working day = max(0, (home - roots) x 2); hours a year = that x WORK_DAYS / 60, rounded. */
  (function commuteTool() {
    var sec = $("rp-drive"); if (!sec) return;
    var hIn = $("rpHome"), hList = $("rpHomeList"), hMsg = $("rpHomeMsg"), minsBox = $("rpMinsBox"), minsIn = $("rpMins");
    var sel = $("rpWork"), oForm = $("rpOtherF"), oIn = $("rpOther"), oMsg = $("rpOtherMsg"), mapEl = $("rpMap");
    var outHome = $("rpOutHome"), outRoots = $("rpOutRoots"), nHome = $("rpFromHome"), nRoots = $("rpFromRoots"), say = $("rpSay");
    var typed = null, homePath = null, typedMins = null, routeFail = false, routeTok = 0;
    var AREAS = (C.HOME_AREAS || []).map(function (a) { return { name: a[0], lat: a[1], lng: a[2], quick: true }; });
    sel.innerHTML = '<option value="">Select your workplace</option>' + WORK.map(function (w) { return '<option value="' + w.id + '">' + esc(w.name) + "</option>"; }).join("") + '<option value="other">Other</option>';

    /* ---- the results ---- */
    function render() {
      var h = commute.fromHome, r = commute.fromRoots;
      nHome.textContent = h ? h : "00"; outHome.classList.toggle("rp-empty", !h);
      nRoots.textContent = r ? r : "00"; outRoots.classList.toggle("rp-empty", !r);
      if (h && r) {
        var day = Math.max(0, (h - r) * 2), yr = Math.round(day * C.WORK_DAYS / 60);
        /* honest in both directions: "about as close" only when the two drives are within 3 minutes;
           when The Roots is farther, say so plainly and show no time-back figure */
        say.textContent = day > 0 && yr > 0 && h - r > 3 ? "About " + day + " minutes a day, there and back (" + (h - r) + " each way). That's about " + yr + (yr === 1 ? " hour" : " hours") + " a year."
                        : Math.abs(h - r) <= 3 ? "The Roots is about as close as where you live now."
                        : "Your drive from home is shorter today. From The Roots it is about " + r + " minutes each way.";
        track("commute_result", { home: commute.home && commute.home.name, workplace: commute.work && commute.work.name, mins_home: h, mins_roots: r, basis: commute.basis });
      } else if (commute.work && !commute.home) say.textContent = "Now add where you live.";
      else if (commute.home && !commute.work) say.textContent = "Now pick where you work.";
      else if (commute.home && commute.work && routeFail) say.textContent = "Type your usual drive time to see the time back.";
      else if (commute.home && commute.work) say.textContent = "Finding both drives...";
      else say.textContent = "Pick where you live and where you work.";
    }
    /* ---- the two routes ---- */
    function recompute() {
      var w = commute.work, h = commute.home, my = ++routeTok;
      commute.fromRoots = w ? w.min || null : null;
      commute.fromHome = null; commute.basis = ""; homePath = null;
      if (w && !w.min && w.typed) commute.fromRoots = null;
      if (!(w && h)) { routeFail = false; minsBox.hidden = true; render(); drawMap(); return; }
      if (routeFail && typedMins) { commute.fromHome = typedMins; commute.basis = "typed"; render(); drawMap(); return; }
      render();
      findRoute(h, w).then(function (rt) {
        if (my !== routeTok) return;
        routeFail = false; minsBox.hidden = true; hMsg.textContent = "";
        commute.fromHome = rt.min; commute.basis = "route"; homePath = rt.path;
        render(); drawMap();
      }, function () {
        if (my !== routeTok) return;
        routeFail = true; minsBox.hidden = false;
        hMsg.textContent = "We couldn't reach the maps just now. Type your usual drive, home to work, one way.";
        if (typedMins) { commute.fromHome = typedMins; commute.basis = "typed"; }
        render(); drawMap();
      });
    }
    minsIn.addEventListener("input", function () {
      var n = parseInt(String(minsIn.value).replace(/[^\d]/g, ""), 10);
      typedMins = n > 0 && n <= 600 ? n : null;
      if (routeFail) { commute.fromHome = typedMins; commute.basis = typedMins ? "typed" : ""; render(); }
    });

    /* ---- where do you live: quick picks, then a place search (Photon, then Nominatim) ---- */
    var opts = [], act = -1, deb = 0, qTok = 0;
    function openList(items, head) {
      opts = items; act = -1;
      hList.innerHTML = (head ? '<li class="rp-sugg-h" role="presentation">' + esc(head) + "</li>" : "") +
        items.map(function (o, i) { return '<li role="option" id="rpHo' + i + '" data-i="' + i + '" aria-selected="false">' + esc(o.name) + "</li>"; }).join("");
      hList.hidden = !items.length && !head; hIn.setAttribute("aria-expanded", String(!hList.hidden));
      hIn.removeAttribute("aria-activedescendant");
    }
    function closeList() { hList.hidden = true; hIn.setAttribute("aria-expanded", "false"); hIn.removeAttribute("aria-activedescendant"); act = -1; }
    function move(d) {
      if (hList.hidden || !opts.length) return;
      act = (act + d + opts.length) % opts.length;
      $$("[role=option]", hList).forEach(function (li, i) { li.setAttribute("aria-selected", String(i === act)); if (i === act) li.scrollIntoView({ block: "nearest" }); });
      hIn.setAttribute("aria-activedescendant", "rpHo" + act);
    }
    function pickHome(o) {
      commute.home = { name: o.name, lat: o.lat, lng: o.lng }; hIn.value = o.name; closeList(); hMsg.textContent = "";
      track("commute_home", { home: o.name, quick: !!o.quick });
      recompute();
    }
    function quick(q) {
      q = String(q || "").toLowerCase();
      return AREAS.filter(function (a) { return !q || a.name.toLowerCase().indexOf(q) === 0; });
    }
    function search(q) {
      var my = ++qTok;
      hMsg.textContent = "Searching...";
      searchPlaces(q).then(function (list) {
        if (my !== qTok) return;
        var seen = {}, all = quick(q).concat(list).filter(function (o) { var k = o.name.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 6);
        hMsg.textContent = all.length ? "" : "We couldn't find that area near Bengaluru. Try a nearby area or landmark.";
        openList(all, all.length ? "Places" : "");
      }, function () {
        if (my !== qTok) return;
        var qk = quick(q);
        hMsg.textContent = "Maps are busy right now. Pick from the list, or try again in a minute.";
        openList(qk.length ? qk : AREAS, "Quick picks");
      });
    }
    hIn.addEventListener("focus", function () { if (!hIn.value || (commute.home && hIn.value === commute.home.name)) openList(AREAS, "Quick picks"); });
    hIn.addEventListener("click", function () { if (hList.hidden && (!hIn.value || (commute.home && hIn.value === commute.home.name))) openList(AREAS, "Quick picks"); });
    hIn.addEventListener("input", function () {
      clearTimeout(deb); var q = hIn.value.trim();
      if (commute.home && q !== commute.home.name) { commute.home = null; recompute(); }
      if (q.length < 3) { hMsg.textContent = ""; openList(quick(q), "Quick picks"); return; }
      closeList(); hMsg.textContent = "Searching...";
      deb = setTimeout(function () { search(q); }, 350);
    });
    hIn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (hList.hidden) openList(quick(hIn.value.trim().length < 3 ? hIn.value.trim() : ""), "Quick picks"); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Escape") { closeList(); }
      else if (e.key === "Enter") {
        e.preventDefault();
        if (!hList.hidden && act >= 0 && opts[act]) pickHome(opts[act]);
        else if (!hList.hidden && opts.length === 1) pickHome(opts[0]);
        else if (hIn.value.trim().length >= 3) { clearTimeout(deb); search(hIn.value.trim()); }
      }
    });
    hIn.addEventListener("blur", function () { setTimeout(closeList, 150); });
    hList.addEventListener("mousedown", function (e) { e.preventDefault(); });
    hList.addEventListener("click", function (e) { var li = e.target.closest("[role=option]"); if (li) pickHome(opts[+li.getAttribute("data-i")]); });

    /* ---- where do you work: the list, or "Other" (typed, found, then routed to The Roots) ---- */
    sel.addEventListener("change", function () {
      var v = sel.value;
      oForm.hidden = v !== "other";
      if (v === "other") { commute.work = typed; if (!typed) setTimeout(function () { oIn.focus({ preventScroll: true }); }, 30); }
      else commute.work = WORK.filter(function (w) { return w.id === v; })[0] || null;
      if (commute.work) track("commute_pick", { workplace: commute.work.name });
      recompute();
    });
    oForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = oForm.querySelector("button"), q = oIn.value.trim();
      if (q.length < 3) { oMsg.textContent = "Type at least 3 letters, for example Hebbal."; oIn.focus(); return; }
      if (navigator.onLine === false) { oMsg.textContent = "You seem to be offline. Please pick from the list."; return; }
      oMsg.textContent = ""; btn.disabled = true; btn.textContent = "Finding...";
      geocode(q).then(function (pl) {
        if (!pl) { oMsg.textContent = "We couldn't find that place near Bengaluru. Try a nearby area or landmark."; return; }
        return findRoute({ lat: HOME[0], lng: HOME[1] }, pl).then(function (r) {
          typed = { id: "other", name: pl.name, lat: pl.lat, lng: pl.lng, min: r.min, path: r.path, typed: true };
          oMsg.textContent = "Found: " + pl.name;
          if (sel.value === "other") { commute.work = typed; recompute(); }
          track("commute_pick", { workplace: pl.name, typed: true });
        });
      }).catch(function (err) { oMsg.textContent = err && err.noroute ? "We found the place but not a road route. Please try a nearby area." : "Maps are busy right now. Please pick from the list, or try again in a minute."; })
        .then(function () { btn.disabled = false; btn.textContent = "Find"; });
    });

    /* ---- lookups ---- */
    var BOX = [77.25, 12.65, 78.05, 13.55]; // west, south, east, north: Bengaluru and the airport belt
    function getJson(url, ms) {
      var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 9000);
      return fetch(url, { signal: ctl ? ctl.signal : undefined, headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
    }
    function inBox(lat, lng) { return lng >= BOX[0] && lng <= BOX[2] && lat >= BOX[1] && lat <= BOX[3]; }
    function photonName(f, q) {
      var pr = f.properties || {}, near = pr.district || pr.locality || pr.city || "", nm = pr.name || pr.street || q;
      return (near && near !== nm && nm.indexOf(near) < 0 && near !== "Bengaluru" && near !== "Bangalore" ? nm + ", " + near : nm).slice(0, 60);
    }
    function photonList(q, n) {
      var u = "https://photon.komoot.io/api/?limit=" + (n || 5) + "&lang=en&lat=13.05&lon=77.62&bbox=" + BOX.join(",") + "&q=" + encodeURIComponent(q);
      return getJson(u).then(function (j) {
        return (j.features || []).filter(function (x) { var c = x.geometry && x.geometry.coordinates; return c && inBox(c[1], c[0]); })
          .map(function (f) { return { name: photonName(f, q), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }; });
      });
    }
    function nominatimList(q, n) {
      var u = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=" + (n || 5) + "&countrycodes=in&bounded=1&viewbox=" + [BOX[0], BOX[3], BOX[2], BOX[1]].join(",") + "&q=" + encodeURIComponent(q);
      return getJson(u).then(function (a) { return (a || []).map(function (r) { return { name: String(r.display_name || q).split(",").slice(0, 2).join(",").trim().slice(0, 60), lat: +r.lat, lng: +r.lon }; }); });
    }
    /* a list of places for the home box: Photon first, Nominatim when Photon fails or finds nothing; kept for the session */
    function searchPlaces(q) {
      var key = "rp:pl:" + q.toLowerCase();
      try { var hit = JSON.parse(sessionStorage.getItem(key) || "null"); if (hit) return Promise.resolve(hit); } catch (e) {}
      var failed = 0;
      return photonList(q, 5).catch(function () { failed++; return []; })
        .then(function (l) { return l.length ? l : nominatimList(q, 5).catch(function () { failed++; return []; }); })
        .then(function (l) { if (!l.length && failed === 2) throw new Error("busy"); try { sessionStorage.setItem(key, JSON.stringify(l)); } catch (e) {} return l; });
    }
    function geocode(q) { return searchPlaces(q).then(function (l) { return l[0] || null; }); }
    function thin(path, max) { if (path.length <= max) return path; var out = [], s = (path.length - 1) / (max - 1); for (var i = 0; i < max; i++) out.push(path[Math.round(i * s)]); return out; }
    function findRoute(from, to) {
      var key = "rp:rt6:" + from.lat.toFixed(4) + "," + from.lng.toFixed(4) + ">" + to.lat.toFixed(4) + "," + to.lng.toFixed(4);
      try { var hit = JSON.parse(sessionStorage.getItem(key) || "null"); if (hit) return Promise.resolve(hit); } catch (e) {}
      if (qs.get("rp_noroute") === "1") return Promise.reject(Object.assign(new Error("busy"), { busy: true }));   // QA: simulate a routing failure
      var u = "https://router.project-osrm.org/route/v1/driving/" + from.lng.toFixed(6) + "," + from.lat.toFixed(6) + ";" + to.lng.toFixed(6) + "," + to.lat.toFixed(6) + "?overview=simplified&geometries=geojson";
      return getJson(u, 10000).then(function (j) {
        var rt = j && j.code === "Ok" && j.routes && j.routes[0];
        if (!rt) { var er = new Error("noroute"); er.noroute = true; throw er; }
        var r = { km: Math.round(rt.distance / 100) / 10, min: Math.max(1, Math.ceil(rt.duration / 60)), path: thin(rt.geometry.coordinates.map(function (c) { return [+c[1].toFixed(5), +c[0].toFixed(5)]; }), 90) };
        try { sessionStorage.setItem(key, JSON.stringify(r)); } catch (e) {}
        return r;
      }, function (e) { if (e && e.noroute) throw e; var er = new Error("busy"); er.busy = true; throw er; });
    }

    /* ---- a quiet map, computer only: The Roots, your workplace, your home and the two drives (Leaflet, Esri light grey tiles) ---- */
    var map = null, layers = [];
    var CS = getComputedStyle(document.documentElement), COL = { coral: CS.getPropertyValue("--coral").trim() || "#e87767", ink: CS.getPropertyValue("--ink").trim() || "#61544c", slate: CS.getPropertyValue("--slate").trim() || "#3e4751" };
    function initMap() {
      if (map || !mapEl || !(window.L && window.L.map)) return;
      map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false, keyboard: false, zoomAnimation: false, fadeAnimation: !reduce() });
      L.control.zoom({ position: "topright" }).addTo(map);
      var esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
      L.tileLayer(esri + "World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors" }).addTo(map);
      L.tileLayer(esri + "World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16 }).addTo(map);
      map.setView(HOME, 11, { animate: false });
      drawMap();
      /* the box can still be growing (reveal animation, fonts, a folding phone opening): re-measure whenever it changes,
         otherwise Leaflet only loads tiles for the first size and the rest of the map stays grey */
      var fit = function () { if (!map) return; map.invalidateSize({ pan: false }); drawMap(); };
      var rt = null, kick = function () { clearTimeout(rt); rt = setTimeout(fit, 120); };
      if ("ResizeObserver" in window) new ResizeObserver(kick).observe(mapEl);
      window.addEventListener("resize", kick); window.addEventListener("orientationchange", kick);
      [300, 900, 2000].forEach(function (t) { setTimeout(fit, t); });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) kick(); }, { threshold: 0.3 }).observe(mapEl);
    }
    function pin(ll, cls, label, dir, live) {
      return L.marker(ll, { icon: L.divIcon({ className: "", html: '<div class="rp-pin ' + cls + (live ? ' rp-pin-live' : '') + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), keyboard: false, interactive: false })
        .bindTooltip(label, { permanent: true, direction: dir, offset: dir === "right" ? [10, 0] : dir === "left" ? [-10, 0] : [0, dir === "bottom" ? 10 : -10], className: "rp-tt" });
    }
    function drawMap() {
      if (!map) return;
      layers.forEach(function (l) { map.removeLayer(l); }); layers = [];
      function add(l) { l.addTo(map); layers.push(l); return l; }
      var w = commute.work, h = commute.home, pts = [HOME];
      if (h && w && homePath) add(L.polyline(homePath, { color: COL.slate, weight: 4, opacity: 0.85, dashArray: "2 8", lineCap: "round" }));
      if (w && w.path) add(L.polyline(w.path, { color: COL.coral, weight: 5, opacity: 0.9 }));
      // the place just picked pulses and glows so the eye finds it; with nothing picked, The Roots does
      add(pin(HOME, "rp-pin-roots", "The Roots", w && w.lat > HOME[0] ? "bottom" : "top", !w && !h));
      if (w) { add(pin([w.lat, w.lng], "rp-pin-work", w.typed ? "Your workplace" : w.name, w.lng < HOME[1] ? "right" : "left", true)); pts.push([w.lat, w.lng]); if (w.path) pts = pts.concat(w.path); }
      if (h) { add(pin([h.lat, h.lng], "rp-pin-home", "Your home", "bottom", true)); pts.push([h.lat, h.lng]); if (homePath) pts = pts.concat(homePath); }
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [60, 48], maxZoom: 13, animate: false });
      else map.setView(HOME, 11, { animate: false });
    }
    function leaflet(cb) {
      if (window.L && window.L.map) return cb(true);
      if (document.readyState === "complete") return cb(false);
      window.addEventListener("load", function () { cb(!!(window.L && window.L.map)); }, { once: true });
    }
    if (mapEl) {
      if ("IntersectionObserver" in window) {
        var mo = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { mo.disconnect(); leaflet(function (ok) { if (ok) initMap(); }); } }, { rootMargin: "300px" });
        mo.observe(mapEl);
      } else leaflet(function (ok) { if (ok) initMap(); });
    }
    render();
    window.__rpCommute = { state: function () { return { home: commute.home, work: commute.work && commute.work.name, fromHome: commute.fromHome, fromRoots: commute.fromRoots, basis: commute.basis, routeFail: routeFail, say: say.textContent }; } };
  })();

  /* ================= the villa, floor by floor: the v2 "Step inside" explorer =================
     Computer (#fx): the drawing of the villa in section, a label per floor joined to it by a leader line, and a preview that
     tours the floors every 4 seconds while it is on screen (the lift rises with it). Picking a level shows it and holds the tour
     for 8 seconds; the pause button stops it. "Step inside" opens the rooms of that floor from its band in the drawing.
     Phone (#rpLvb): the picture with its line on top, the drawing and the five levels under it; a tour every 3 seconds while on screen. */
  var LIFT = [768, 654, 544, 434, 325];   // the lift car's y in the drawing, basement to terrace
  (function explorer() {
    var fx = $("fx"); if (!fx) return;
    var svg = $("fxSvg"), room = $("fxRoom"), lift = $("fxLift"), house = $("fxHouse"), lead = $("fxLead"), NS = "http://www.w3.org/2000/svg";
    var bands = $$(".fxb", fx), tags = $$(".fx-tags button", fx), figs = $$("figure", room), dots = $$(".fx-dot", room);
    var G = !!window.gsap && !reduce(), gsap = window.gsap;
    var C = []; tags.forEach(function (t) { C[+t.getAttribute("data-z")] = { t: t.querySelector("b").textContent, p: t.querySelector("small").textContent }; });
    var cur = -1, open = false, busy = false, hz = 0;
    function band(z) { return bands.filter(function (b) { return +b.getAttribute("data-z") === z; })[0]; }
    /* the labels spread evenly down the column, each joined to the middle of its floor by a leader line */
    function place() {
      var col = fx.querySelector(".fx-tags"), fr = col.getBoundingClientRect(), hr = house.getBoundingClientRect();
      if (!fr.height) return;
      tags.forEach(function (t, i) { t.parentNode.style.top = ((i + 0.5) * fr.height / tags.length) + "px"; });
      lead.innerHTML = "";
      tags.forEach(function (t) {
        var z = +t.getAttribute("data-z"), r = band(z).getBoundingClientRect(), n = t.querySelector(".n").getBoundingClientRect();
        var sx = r.right - hr.left + 2, sy = r.top + r.height / 2 - hr.top, ex = n.left - hr.left - 6, ey = n.top + n.height / 2 - hr.top, mx = sx + (ex - sx) * 0.45;
        var pa = document.createElementNS(NS, "path"); pa.setAttribute("d", "M" + sx + " " + sy + "H" + mx + "V" + ey + "H" + ex); pa.setAttribute("data-z", z); lead.appendChild(pa);
        var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", sx); c.setAttribute("cy", sy); c.setAttribute("r", 2.6); c.setAttribute("data-z", z); lead.appendChild(c);
      });
      [].forEach.call(lead.children, function (e) { e.classList.toggle("hot", +e.getAttribute("data-z") === hz); });
    }
    function insetOf(z) {
      var f = fx.getBoundingClientRect(), r = band(z).getBoundingClientRect();
      return "inset(" + (r.top - f.top) + "px " + (f.right - r.right) + "px " + (f.bottom - r.bottom) + "px " + (r.left - f.left) + "px round 2px)";
    }
    function hot(z) {
      hz = z;
      [].forEach.call(lead.children, function (e) { e.classList.toggle("hot", +e.getAttribute("data-z") === z); });
      bands.forEach(function (b) { b.classList.toggle("hot", +b.getAttribute("data-z") === z); });
      tags.forEach(function (t) { var on = +t.getAttribute("data-z") === z; t.classList.toggle("hot", on); t.setAttribute("aria-pressed", String(on)); });
      if (G) gsap.to(lift, { attr: { y: LIFT[z] }, duration: 0.7, ease: "power2.inOut" }); else lift.setAttribute("y", LIFT[z]);
    }
    function caption(z) {
      $("fxLv").textContent = "Level " + (z + 1) + " of 5"; $("fxT").textContent = C[z].t; $("fxP").textContent = C[z].p;
      dots.forEach(function (d) { var on = +d.getAttribute("data-z") === z; d.classList.toggle("on", on); d.setAttribute("aria-current", on ? "true" : "false"); });
      room.querySelector('[data-d="1"]').disabled = z === 4; room.querySelector('[data-d="-1"]').disabled = z === 0;
      if (G) gsap.fromTo(".fx-cap > *", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: "power3.out", overwrite: true });
    }
    function mark(z) { band(z).classList.add("seen"); tags.forEach(function (t) { if (+t.getAttribute("data-z") === z) t.classList.add("seen"); }); }
    /* the rooms of a floor: a strip of pictures, Previous and Next */
    function strip() { return figs[cur] && figs[cur].querySelector(".mg"); }
    function hsync() {
      var m = strip(); if (!m) return;
      var n = m.children.length, w = m.clientWidth || 1, i = Math.min(n - 1, Math.round(m.scrollLeft / w));
      $("fxHc").textContent = (i + 1) + " / " + n; $("fxHp").disabled = i === 0; $("fxHn").disabled = i === n - 1; $("fxHs").classList.toggle("one", n < 2);
    }
    function hmove(d) { var m = strip(); if (m) m.scrollBy({ left: d * m.clientWidth, behavior: reduce() ? "auto" : "smooth" }); }
    $$(".mg", room).forEach(function (m) { m.addEventListener("scroll", function () { if (strip() === m) hsync(); }, { passive: true }); });
    $("fxHp").addEventListener("click", function () { hmove(-1); });
    $("fxHn").addEventListener("click", function () { hmove(1); });
    room.addEventListener("keydown", function (e) { if (!open) return; if (e.key === "ArrowRight") { e.preventDefault(); hmove(1); } if (e.key === "ArrowLeft") { e.preventDefault(); hmove(-1); } });
    function enter(z) {
      if (busy) return; hot(z); cur = z; open = true; window.__rpRoomOpen = true; mark(z); sync();
      figs.forEach(function (f) { f.classList.toggle("on", +f.getAttribute("data-z") === z); f.style.clipPath = ""; var m = f.querySelector(".mg"); if (m) m.scrollLeft = 0; });
      hsync(); caption(z); room.setAttribute("aria-hidden", "false"); room.style.visibility = "visible";
      track("level_open", { level: C[z].t });
      if (!G) { room.style.clipPath = "inset(0 0 0 0)"; $("fxBack").focus({ preventScroll: true }); return; }
      busy = true;
      gsap.fromTo(room, { clipPath: insetOf(z) }, { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 1, ease: "expo.inOut", onComplete: function () { busy = false; $("fxBack").focus({ preventScroll: true }); } });
      gsap.fromTo(figs[z].querySelectorAll("img"), { scale: 1.18 }, { scale: 1, duration: 1.4, ease: "expo.out" });
    }
    function go(z) {
      if (busy || z === cur || z < 0 || z > 4) return; cur = z; mark(z); hot(z); caption(z); hsync();
      var f = figs[z]; figs.forEach(function (x) { x.style.zIndex = x === f ? 1 : 0; });
      var m = f.querySelector(".mg"); if (m) m.scrollLeft = 0; hsync();
      if (!G) { figs.forEach(function (x) { x.classList.toggle("on", x === f); }); return; }
      busy = true;
      gsap.fromTo(f, { clipPath: "inset(50% 50% 50% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.95, ease: "expo.inOut", onComplete: function () { figs.forEach(function (x) { x.classList.toggle("on", x === f); if (x !== f) x.style.clipPath = ""; }); busy = false; } });
      gsap.fromTo(f.querySelectorAll("img"), { scale: 1.15 }, { scale: 1, duration: 1.3, ease: "expo.out" });
    }
    function leave() {
      if (busy || !open) return; open = false;
      var z = cur, back = function () {
        room.style.visibility = "hidden"; room.setAttribute("aria-hidden", "true"); busy = false; window.__rpRoomOpen = false; sync();
        var t = tags.filter(function (t) { return +t.getAttribute("data-z") === z; })[0]; if (t) t.focus({ preventScroll: true });
        if (z !== pcur) show(z);
      };
      if (!G) { room.style.clipPath = ""; back(); return; }
      busy = true;
      gsap.to(room, { clipPath: insetOf(z), duration: 0.85, ease: "expo.inOut", onComplete: back });
    }
    /* the tour: every 4 seconds the lift rises a floor and the preview opens that floor's picture from its centre */
    var peek = $("fxPeek"), pfigs = $$("figure", peek), pbar = $("fxPbar"), pause = $("fxPause");
    var pcur = -1, paused = false, inView = false, holdUntil = 0;
    function show(z) {
      if (z === pcur) return; var first = pcur < 0; pcur = z; hot(z);
      $("fxPlv").textContent = "Level " + (z + 1) + " of 5"; $("fxPt").textContent = C[z].t; $("fxPp").textContent = C[z].p;
      var f = pfigs[z]; pfigs.forEach(function (x) { x.style.zIndex = x === f ? 1 : 0; });
      if (!G || first) pfigs.forEach(function (x) { x.classList.toggle("on", x === f); x.style.clipPath = ""; });
      else {
        gsap.fromTo(f, { clipPath: "inset(50% 50% 50% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "expo.inOut", overwrite: true, onComplete: function () { pfigs.forEach(function (x) { x.classList.toggle("on", x === f); if (x !== f) x.style.clipPath = ""; }); } });
        gsap.fromTo(f.querySelectorAll("img"), { scale: 1.14 }, { scale: 1, duration: 1.4, ease: "expo.out" });
        gsap.fromTo(".fx-pcap > *", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: "power3.out", overwrite: true });
      }
      pbar.classList.remove("run"); void pbar.offsetWidth; pbar.classList.add("run");
    }
    function running() { return inView && !open && !paused && !document.hidden && Date.now() >= holdUntil; }
    function sync() { peek.classList.toggle("hold", !running()); }
    pbar.addEventListener("animationend", function () { if (running()) show((pcur + 1) % 5); else pbar.classList.remove("run"); });
    setInterval(function () { sync(); if (running() && !pbar.classList.contains("run")) pbar.classList.add("run"); }, 500);
    function choose(z) { holdUntil = Date.now() + 8000; show(z); sync(); track("level_pick", { level: C[z].t }); }
    tags.forEach(function (t) { t.addEventListener("click", function () { choose(+t.getAttribute("data-z")); }); });
    bands.forEach(function (b) { b.addEventListener("click", function () { choose(+b.getAttribute("data-z")); }); });
    $("fxPeekIn").addEventListener("click", function () { enter(pcur < 0 ? 0 : pcur); });
    pause.addEventListener("click", function () { paused = !paused; pause.classList.toggle("off", paused); pause.setAttribute("aria-label", paused ? "Play the floor tour" : "Pause the floor tour"); sync(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.45 }).observe(fx);
    else inView = true;
    if (reduce()) { paused = true; pause.classList.add("off"); pause.setAttribute("aria-label", "Play the floor tour"); }
    dots.forEach(function (d) { d.addEventListener("click", function () { go(+d.getAttribute("data-z")); }); });
    $$(".fx-ud", room).forEach(function (b) { b.addEventListener("click", function () { go(cur + (+b.getAttribute("data-d"))); }); });
    $("fxBack").addEventListener("click", leave);
    fx.addEventListener("keydown", function (e) {
      if (!open) return;
      if (e.key === "Escape") leave();
      if (e.key === "ArrowUp") { e.preventDefault(); go(cur + 1); }
      if (e.key === "ArrowDown") { e.preventDefault(); go(cur - 1); }
    });
    place(); window.addEventListener("resize", place); if (document.fonts) document.fonts.ready.then(place);
    show(0); sync();
    window.__rpFx = { show: show, enter: enter, leave: leave, go: go, state: function () { return { pcur: pcur, cur: cur, open: open, paused: paused }; } };
    /* the drawing draws itself once, and the labels rise into place, when the section first comes on screen */
    if (G && "IntersectionObserver" in window) {
      var ln = $$(".fx-lines path,.fx-soft path,.fx-soft circle", fx);
      ln.forEach(function (p) { var l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
      gsap.set(tags, { y: 16, opacity: 0 });
      var drew = new IntersectionObserver(function (es) {
        if (!es[es.length - 1].isIntersecting) return; drew.disconnect();
        gsap.to(ln, { strokeDashoffset: 0, duration: 2, ease: "power2.inOut", stagger: 0.04, onComplete: function () { ln.forEach(function (p) { p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; }); } });
        gsap.fromTo(tags, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power3.out", delay: 0.6, clearProps: "transform,opacity", onComplete: place });
      }, { threshold: 0.2 });
      drew.observe(fx);
    }
  })();

  (function phoneLevels() {
    var w = document.querySelector("[data-lvb]"); if (!w) return;
    var figs = $$(".lvb-f", w), btns = $$(".lvb-list button", w), bands = $$(".fxb", w), lift = w.querySelector(".fx-lift"), bar = w.querySelector(".lvb-bar i");
    var n = figs.length, cur = 0, t = null, vis = false, holdUntil = 0;
    function run() {
      clearTimeout(t); bar.style.transition = "none"; bar.style.transform = "scaleX(0)";
      if (!vis || document.hidden || reduce()) return;
      var wait = Math.max(0, holdUntil - Date.now());
      t = setTimeout(function () {
        void bar.offsetWidth; bar.style.transition = "transform 3s linear"; bar.style.transform = "scaleX(1)";
        t = setTimeout(function () { go(cur + 1); }, 3000);
      }, wait);
    }
    function go(i, user) {
      cur = (i + n) % n; w.setAttribute("data-lv", cur);
      figs.forEach(function (f) { var on = +f.getAttribute("data-i") === cur; f.classList.toggle("on", on); f.setAttribute("aria-hidden", String(!on)); });
      btns.forEach(function (b) { var on = +b.getAttribute("data-i") === cur; b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; });
      if (lift) lift.style.transform = "translateY(" + (LIFT[cur] - LIFT[0]) + "px)";
      if (user) { holdUntil = Date.now() + 5000; track("level_pick", { level: btns.filter(function (b) { return +b.getAttribute("data-i") === cur; })[0].textContent }); }
      run();
    }
    btns.forEach(function (b, k) {
      b.addEventListener("click", function () { go(+b.getAttribute("data-i"), true); });
      b.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return; e.preventDefault();
        var nb = btns[(k + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length]; nb.focus(); go(+nb.getAttribute("data-i"), true);
      });
    });
    bands.forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-z"), true); }); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { vis = es[es.length - 1].isIntersecting; run(); }, { threshold: 0.35 }).observe(w);
    else { vis = true; run(); }
    document.addEventListener("visibilitychange", run);
    go(0);
    window.__rpLvb = { go: go, cur: function () { return cur; } };
  })();

  /* ================= the gallery (v2): Model villa photos and Artist's impressions, a page at a time, and the lightbox =================
     Computer: three at a time, "Photos 1 to 3 of 18"; the last page is always full. Phone: a 2 x 2 sheet of the first eight
     photos ("1 to 4 of 8"), or two wide renders at a time. Previous and Next cross-fade. A picture opens large in the lightbox,
     which steps through the whole set (arrow keys, or a swipe on a phone). Pictures load only when their page is shown. */
  (function gallery() {
    var view = $("rgStrip"), trackEl = $("rgTrack"); if (!view || !trackEl) return;
    var all = $$(".rg", trackEl), set = "mv", lis = [], N = 0, SHOW = 0, PER = 3, pages = 1, page = 0, ft = 0, ready = false;
    var bar = document.createElement("div"); bar.className = "rs-pg";
    var arr = function (d) { return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    bar.innerHTML = '<button type="button" class="rs-pb" aria-label="Previous photos">' + arr("M10 3L5 8l5 5") + '</button><p class="rs-pn" aria-live="polite"></p><button type="button" class="rs-pb" aria-label="Next photos">' + arr("M6 3l5 5-5 5") + "</button>";
    view.parentNode.insertBefore(bar, view.nextSibling);
    var bPrev = bar.children[0], num = bar.children[1], bNext = bar.children[2];
    function load(im) { if (!im || !im.getAttribute("data-src")) return; if (im.getAttribute("data-srcset")) im.srcset = im.getAttribute("data-srcset"); im.src = im.getAttribute("data-src"); im.removeAttribute("data-src"); im.removeAttribute("data-srcset"); }
    function useSet(s) {
      set = s; lis = all.filter(function (li) { return li.getAttribute("data-set") === s; }); N = lis.length;
      var land = s === "rd";
      PER = PHONE ? (land ? 1 : 4) : 3;   /* phone (Abhi, 3 Dec 2026): one artist's impression at a time */ SHOW = PHONE && !land ? Math.min(8, N) : N;
      pages = Math.ceil(SHOW / PER); page = 0;
      trackEl.classList.toggle("land", PHONE && land);
    }
    function first(p) { return Math.min(p * PER, Math.max(0, SHOW - PER)); }   // the last page is always full
    function paint() {
      var a = first(page);
      all.forEach(function (li) { if (li.getAttribute("data-set") !== set) { li.hidden = true; li.tabIndex = -1; } });
      lis.forEach(function (li, i) { var on = i >= a && i < a + PER && i < SHOW; li.hidden = !on; li.tabIndex = on ? 0 : -1; if (on && ready) load(li.querySelector("img")); });
      num.textContent = PER === 1 ? (a + 1) + " of " + SHOW : (PHONE ? "" : "Photos ") + (a + 1) + " to " + Math.min(SHOW, a + PER) + " of " + SHOW;
      bPrev.disabled = page === 0; bNext.disabled = page >= pages - 1; bar.hidden = pages < 2;
      trackEl.classList.remove("out");
    }
    function turn(d) {
      var nx = Math.max(0, Math.min(pages - 1, page + d)); if (nx === page) return; page = nx; clearTimeout(ft);
      track("gallery_page", { set: set, page: page + 1 });
      if (reduce()) { paint(); return; } trackEl.classList.add("out"); ft = setTimeout(paint, 300);
    }
    bPrev.addEventListener("click", function () { turn(-1); }); bNext.addEventListener("click", function () { turn(1); });
    all.forEach(function (li) {
      var im = li.querySelector("img"); li.setAttribute("role", "button");
      li.setAttribute("aria-label", "Open photo: " + (im.alt || "").replace(/, artist's impression$/, "") + (li.getAttribute("data-set") === "rd" ? " (artist's impression)" : ""));
    });
    useSet(all.some(function (li) { return li.getAttribute("data-set") === "mv"; }) ? "mv" : "rd"); paint();
    if ("IntersectionObserver" in window) {
      var lo = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { lo.disconnect(); ready = true; paint(); } }, { rootMargin: "600px 0px" });
      lo.observe(view);
    } else { ready = true; paint(); }

    /* the two tabs */
    var tabs = $$(".rp-gtabs [role=tab]"), notes = $$(".rp-gnote");
    function pick(b, focus) {
      var s2 = b.id === "gt-rd" ? "rd" : "mv";
      tabs.forEach(function (t) { var on = t === b; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
      notes.forEach(function (nn) { nn.hidden = nn.getAttribute("data-gnote") !== s2; });
      trackEl.setAttribute("aria-labelledby", b.id); if (focus) b.focus();
      if (s2 === set) return;
      track("gallery_tab", { set: s2 });
      useSet(s2);
      if (reduce()) { paint(); return; } trackEl.classList.add("out"); clearTimeout(ft); ft = setTimeout(paint, 300);
    }
    tabs.forEach(function (b, i) {
      b.addEventListener("click", function () { pick(b); });
      b.addEventListener("keydown", function (e) { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; e.preventDefault(); pick(tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length], true); });
    });

    /* the lightbox */
    function best(im) {
      var ss = (im.getAttribute("srcset") || im.getAttribute("data-srcset") || "").split(",").map(function (x) { return x.trim().split(/\s+/); }).filter(function (a) { return a[0]; }).map(function (a) { return [a[0], parseInt(a[1], 10) || 0]; });
      ss.sort(function (a, b) { return b[1] - a[1]; });
      var want = PHONE ? 1200 : 1600, pickd = ss.filter(function (a) { return a[1] <= want; })[0] || ss[ss.length - 1];
      return pickd ? pickd[0] : (im.getAttribute("data-src") || im.currentSrc || im.src);
    }
    function itemOf(li) { var im = li.querySelector("img"); return { src: best(im), alt: (im.alt || "").replace(/, artist's impression$/, "") + (li.getAttribute("data-set") === "rd" ? " (artist's impression)" : "") }; }
    var lb = document.createElement("div");
    lb.className = "rp-lb"; lb.id = "rpLb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Gallery photo"); lb.setAttribute("data-lenis-prevent", "");
    lb.innerHTML = '<div class="rp-lb-bd"></div><div class="rp-lb-panel"><div class="rp-lb-stage"><img alt=""><img alt=""></div><p class="rp-lb-cap" aria-live="polite"></p>' +
      '<button type="button" class="rp-lb-x" aria-label="Close"><i>' + arr("M3 3l10 10M13 3L3 13") + "</i></button>" +
      '<button type="button" class="rp-lb-pv" aria-label="Previous photo"><i>' + arr("M10 3L5 8l5 5") + "</i></button>" +
      '<button type="button" class="rp-lb-nx" aria-label="Next photo"><i>' + arr("M6 3l5 5-5 5") + "</i></button></div>";
    document.body.appendChild(lb);
    var bd = lb.querySelector(".rp-lb-bd"), imgs = $$(".rp-lb-stage img", lb), cap = lb.querySelector(".rp-lb-cap"), bX = lb.querySelector(".rp-lb-x"), bP = lb.querySelector(".rp-lb-pv"), bN = lb.querySelector(".rp-lb-nx");
    var items = [], cur = 0, front = 0, isOpen = false, opener = null, token = 0;
    function pre(src) { return new Promise(function (res) { var i = new Image(); i.onload = i.onerror = function () { res(); }; i.src = src; }); }
    function show(i) {
      var my = ++token; i = (i + items.length) % items.length; cur = i; var it = items[i];
      pre(it.src).then(function () {
        if (my !== token || !isOpen) return;
        var a = imgs[front], b = imgs[1 - front];
        b.src = it.src; b.alt = it.alt; b.style.clipPath = ""; cap.textContent = it.alt;
        b.classList.add("on"); a.classList.remove("on"); front = 1 - front;
      });
    }
    function openLb(i, li) {
      if (isOpen) return;
      items = lis.map(itemOf); isOpen = true; opener = li; window.__rpLbOpen = true; lock(true); stickState();
      lb.classList.add("rp-open"); token++; front = 0; cur = i;
      var it = items[i]; imgs[0].src = it.src; imgs[0].alt = it.alt; imgs[1].removeAttribute("src"); imgs[1].classList.remove("on"); cap.textContent = it.alt;
      imgs[0].classList.add("on");
      if (!reduce()) { imgs[0].style.clipPath = "inset(50% 50% 50% 50%)"; void lb.offsetWidth; }
      requestAnimationFrame(function () { lb.classList.add("rp-show"); imgs[0].style.clipPath = reduce() ? "" : "inset(0 0 0 0)"; });
      setTimeout(function () { try { bX.focus({ preventScroll: true }); } catch (e) {} }, 30);
      track("gallery_open", { set: set, photo: i + 1 });
    }
    function closeLb() {
      if (!isOpen) return; isOpen = false; token++;
      lb.classList.remove("rp-show");
      setTimeout(function () {
        lb.classList.remove("rp-open"); imgs.forEach(function (m) { m.removeAttribute("src"); m.classList.remove("on"); m.style.clipPath = ""; });
        window.__rpLbOpen = false; lock(false); stickState();
        if (opener) { try { opener.focus({ preventScroll: true }); } catch (e) {} opener = null; }
      }, reduce() ? 0 : 320);
    }
    function step(d) { if (isOpen) show(cur + d); }
    trackEl.addEventListener("click", function (e) { var li = e.target.closest && e.target.closest(".rg"); if (!li) return; var i = lis.indexOf(li); if (i >= 0) openLb(i, li); });
    trackEl.addEventListener("keydown", function (e) { if (e.key !== "Enter" && e.key !== " ") return; var li = e.target.closest && e.target.closest(".rg"); if (!li) return; e.preventDefault(); var i = lis.indexOf(li); if (i >= 0) openLb(i, li); });
    bX.addEventListener("click", closeLb); bd.addEventListener("click", closeLb);
    bP.addEventListener("click", function () { step(-1); }); bN.addEventListener("click", function () { step(1); });
    lb.querySelector(".rp-lb-panel").addEventListener("click", function (e) { if (e.target === e.currentTarget || e.target.classList.contains("rp-lb-stage")) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (!isOpen) return;
      if (e.key === "Escape") { e.preventDefault(); closeLb(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "Tab") trapTab(e, lb);
    });
    lb.addEventListener("wheel", function (e) { e.preventDefault(); }, { passive: false });
    var tx = 0, ty = 0;
    lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });
    lb.addEventListener("touchend", function (e) { var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1); }, { passive: true });
    window.__rpGal = { state: function () { return { set: set, page: page, pages: pages, per: PER, show: SHOW, n: N, open: isOpen, cur: cur }; } };
  })();

  /* ---------- questions: one answer open at a time, so the screen never overflows ---------- */
  (function faq() {
    var qsBtn = $$(".rp-acc .rp-q-b"); if (!qsBtn.length) return;
    function set(b, open) {
      b.setAttribute("aria-expanded", String(open));
      var a = $(b.getAttribute("aria-controls")); if (a) { a.classList.toggle("rp-open", open); if (open) a.removeAttribute("inert"); else a.setAttribute("inert", ""); }
    }
    qsBtn.forEach(function (b) {
      set(b, false);
      b.addEventListener("click", function () {
        var open = b.getAttribute("aria-expanded") !== "true";
        qsBtn.forEach(function (o) { if (o !== b) set(o, false); });
        set(b, open);
        if (open) track("faq_open", { q: b.id });
      });
    });
  })();

  /* ---------- the walkthrough film, in its own section ----------
     Computer: the film plays in place (it pauses when its section leaves the screen).
     Phone: the poster card opens a player over the page (Esc or Close ends it). */
  (function inlineFilm() {
    var v = $("rpWtV"); if (!v) return;
    var told = false;
    v.addEventListener("play", function () { if (!told) { told = true; track("film_play", { angle: angle, where: "inline" }); } });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { if (!es[es.length - 1].isIntersecting && !v.paused) v.pause(); }, { threshold: 0.15 }).observe(v);
  })();
  (function film() {
    var b = document.querySelector("[data-film]"); if (!b) return;
    var dlg = document.createElement("div"), v = null, opener = null;
    dlg.className = "rp-filmdlg"; dlg.id = "rpFilm"; dlg.hidden = true;
    dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "The Roots walkthrough film");
    dlg.innerHTML = '<div class="rp-film-in"><button type="button" class="rp-film-x" aria-label="Close the film">Close<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button><div class="rp-film-box"><span class="rp-ai">Artist\'s impression</span></div></div>';
    document.body.appendChild(dlg);
    var boxEl = dlg.querySelector(".rp-film-box"), xBtn = dlg.querySelector(".rp-film-x");
    function close() {
      if (dlg.hidden) return;
      if (v) { try { v.pause(); } catch (e) {} }
      dlg.classList.remove("rp-open"); dlg.hidden = true; window.__rpFilmOpen = false; lock(false); stickState();
      if (opener) try { opener.focus({ preventScroll: true }); } catch (e) {}
    }
    b.addEventListener("click", function () {
      opener = b;
      if (!v) {
        v = document.createElement("video");
        v.controls = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
        v.setAttribute("controlslist", "nodownload"); v.setAttribute("aria-label", "The Roots walkthrough film");
        if (b.getAttribute("data-poster")) v.poster = b.getAttribute("data-poster");
        v.src = b.getAttribute("data-film");
        boxEl.insertBefore(v, boxEl.firstChild);
      }
      dlg.hidden = false; window.__rpFilmOpen = true; lock(true); stickState();
      void dlg.offsetWidth; dlg.classList.add("rp-open");
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      setTimeout(function () { try { xBtn.focus({ preventScroll: true }); } catch (e) {} }, 30);
      track("film_play", { angle: angle });
    });
    xBtn.addEventListener("click", close);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    document.addEventListener("keydown", function (e) {
      if (dlg.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Tab") trapTab(e, dlg);
    });
  })();

  /* ================= forms: TEST MODE, nothing leaves the browser =================
     Each step of a booking is logged to the console and kept in localStorage "rp:test-leads" (last 50).
     Step 1 saves step "contact"; the slot picker (Confirm or Skip) updates the same record (same event_id) with step "booking",
     booking_type, slot and the optional answers. Hidden tags (audience, pain, page, UTMs) are on every record.
     To go live (Aditya's call): replace testSend with the real POST and set window.RP_TEST_MODE = false. */
  function testSend(body, fail) {
    return new Promise(function (ok, no) {
      setTimeout(function () {
        if (fail) { console.warn("[TEST MODE] simulated save failure (rp_fail)"); no(new Error("test fail")); return; }
        var all = [];
        try { all = JSON.parse(localStorage.getItem("rp:test-leads") || "[]"); } catch (e) {}
        body = JSON.parse(JSON.stringify(body)); body.test_mode = true; body.stored_at = new Date().toISOString();
        var at = -1; all.forEach(function (r, i) { if (r && r.event_id === body.event_id) at = i; });
        if (at >= 0 && body.step !== "contact") { body.created_at = all[at].created_at || all[at].stored_at; all[at] = Object.assign(all[at], body); body = all[at]; }
        else { body.created_at = body.stored_at; all.push(body); }
        try { localStorage.setItem("rp:test-leads", JSON.stringify(all.slice(-50))); } catch (e) {}
        console.log("[TEST MODE] enquiry NOT sent anywhere. Saved in localStorage rp:test-leads:", body);
        ok({ ok: true, test_mode: true });
      }, 400);
    });
  }
  function send(body, fail) {
    if (TEST || !window.RP_LEAD_URL) return testSend(body, fail);
    /* LIVE: one POST per step to the n8n hook "SVAM Roots landing leads" (Sheet + alert). Same event_id links step 1 and step 2. */
    var ctl = window.AbortController ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : 0;
    return fetch(window.RP_LEAD_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined, keepalive: true })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(t); if (!j || !j.ok) throw new Error((j && j.error) || "save failed"); return j; },
            function (e) { clearTimeout(t); throw e; });
  }
})();
