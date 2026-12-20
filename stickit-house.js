/* Stick It house banners for College Camps & College Tickets (Dec 20, 2026).
   College Camps: Meet Score Cards banner. College Tickets: Preset Photo Templates banner.
   Shown only during normal browsing while that page's paid top-banner spot has no live ad.
   Hidden in Advertising Browse Mode (?advertise=1) and whenever a paid ad runs in the spot.
   Rankings Under Top 10 house banners are rendered directly by ads.js (no duplicate bottom banner). */
(function () {
  "use strict";
  var APP = "https://apps.apple.com/us/app/stick-it-gym-photo-editor/id6848215471";
  var B = {
    score: { src: "/stickit/stickit-score-cards.png", alt: "Stick It Meet Score Cards: put Vault, Bars, Beam, Floor and All-Around scores on a card for any gymnast" },
    preset: { src: "/stickit/stickit-preset-templates.png", alt: "Stick It Preset Photo Templates: ready-made collage layouts for every gymnast" }
  };
  var body = document.body;
  var tcMode = body.classList.contains("tc-page") ? (body.getAttribute("data-tc-mode") === "tickets" ? "tickets" : "camps") : null;
  if (!tcMode) return;

  function makeBanner(key) {
    var a = document.createElement("a");
    a.className = "stickit-house stickit-house-page";
    a.href = APP;
    a.setAttribute("aria-label", "Stick It Gym Photo Editor on the App Store");
    var img = document.createElement("img");
    img.src = B[key].src; img.alt = B[key].alt;
    img.width = 1200; img.height = 240; img.decoding = "async"; img.loading = "lazy";
    a.appendChild(img);
    a.setAttribute("data-stickit", key);
    return a;
  }

  var key = tcMode === "camps" ? "score" : "preset";
  var slotId = "page_" + tcMode;
  var liveAd = null;
  var banner = null;
  function browseOn() { return body.classList.contains("ad-browse"); }
  function place() {
    var slot = document.getElementById("ad-page-slot");
    var host = document.querySelector(".tc-scroll > .wrap");
    if (!host) return;
    if (!banner) banner = makeBanner(key);
    if (slot) { if (banner.previousElementSibling !== slot) slot.after(banner); }
    else if (!banner.parentNode) host.insertBefore(banner, host.firstChild);
    var paidHere = !!document.querySelector('#ad-page-slot .ad-banner[data-ad-slot="' + slotId + '"]');
    var show = !browseOn() && liveAd === false && !paidHere;
    banner.hidden = !show;
  }
  function checkLive() {
    fetch("https://api.d1gymrecruits.com/ads/live", { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : { ads: [] }; })
      .then(function (d) { liveAd = (d.ads || []).some(function (a) { return a.slot_id === slotId; }); place(); })
      .catch(function () { liveAd = false; place(); });
  }
  var start = function () {
    place();
    checkLive();
    new MutationObserver(place).observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
