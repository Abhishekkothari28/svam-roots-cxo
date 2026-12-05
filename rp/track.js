/* Tracking slots for the Roots ad page, v6. Loaded only when window.TRACKING_ENABLED is true (see the page head),
   and even then nothing third-party loads while an ID below is empty. All IDs come from window.RP_TRACK (build-v6.mjs, TRACK_IDS):
     gtm "GTM-...", pixel (Meta, digits), clarity (Microsoft Clarity), googleAds "AW-...",
     googleAdsLeadLabel and googleAdsBookedLabel (the conversion labels from Google Ads).
   The events rp.js sends (dataLayer always):
     lead_submit   step 1 saved (name and mobile)       -> Meta "Lead", Google Ads lead conversion
     lead_complete the thank-you screen (#thank-you)     -> Meta "CompleteRegistration" and, when a slot was picked, "Schedule";
                                                            Google Ads booked conversion
   Everything else goes to the pixel as a custom event and to Clarity as an event. */
(function (w, d) {
  var T = w.RP_TRACK || {};
  w.dataLayer = w.dataLayer || [];
  function add(src) { var s = d.createElement("script"); s.async = true; s.src = src; d.head.appendChild(s); }
  /* Google Tag Manager */
  if (/^GTM-[A-Z0-9]{5,}$/.test(T.gtm || "") && T.gtm !== "GTM-XXXXXXX") {
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    add("https://www.googletagmanager.com/gtm.js?id=" + T.gtm);
  }
  /* Meta pixel */
  if (/^\d{10,20}$/.test(T.pixel || "")) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(w, d, "script", "https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("init", T.pixel); w.fbq("track", "PageView");
  }
  /* Google Ads (gtag), beside the pixel: empty until Sudheer gives the AW- ID and the two conversion labels */
  var ADS = /^AW-\d{6,14}$/.test(T.googleAds || "") ? T.googleAds : "";
  if (ADS) {
    w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date()); w.gtag("config", ADS);
    add("https://www.googletagmanager.com/gtag/js?id=" + ADS);
  }
  /* Microsoft Clarity */
  if (/^[a-z0-9]{8,12}$/.test(T.clarity || "")) {
    (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(w, d, "clarity", "script", T.clarity);
  }
  function ads(label, o) {
    if (!ADS || !label || !w.gtag) return;
    w.gtag("event", "conversion", { send_to: ADS + "/" + label, transaction_id: (o && o.event_id) || "" });
  }
  /* one call for every event */
  w.rpTrack = function (ev, o) {
    o = o || {};
    var e = { event: ev }; for (var k in o) e[k] = o[k]; w.dataLayer.push(e);
    var id = { eventID: o.event_id ? o.event_id + (ev === "lead_complete" ? "-done" : "") : undefined };
    if (w.fbq) {
      if (ev === "lead_submit") { if (T.leadVia !== "gtm") w.fbq("track", "Lead", { content_name: "site-visit" }, id); }
      else if (ev === "lead_complete") {
        if (T.leadVia !== "gtm") {
          w.fbq("track", "CompleteRegistration", { content_name: o.booking_type || "site-visit" }, id);
          if (o.slot) w.fbq("track", "Schedule", { content_name: o.booking_type }, { eventID: o.event_id ? o.event_id + "-slot" : undefined });
        }
      }
      else w.fbq("trackCustom", ev, o);
    }
    if (ev === "lead_submit") ads(T.googleAdsLeadLabel, o);
    if (ev === "lead_complete") ads(T.googleAdsBookedLabel, o);
    if (w.clarity) w.clarity("event", ev);
  };
})(window, document);
