/* Stick It house banners (Dec 19, 2026).
   College Camps: Meet Score Cards banner. College Tickets: Preset Photo Templates banner.
   Shown only during normal browsing while that page's paid top-banner spot has no live ad.
   Hidden in Advertising Browse Mode (?advertise=1) and whenever a paid ad runs in the spot,
   so the paid banner or the open-spot card always shows on its own.
   Rankings: one rotating Stick It banner between the rankings board and the footer,
   picked by event tab (All-Around & Beam = IG Story Cards, Vault & Floor = Meet Score Cards, Bars = Preset Photo Templates).
   Every banner links straight to the App Store in the same tab. Never touches ad slots or their status. */
(function () {
  "use strict";
  var APP = "https://apps.apple.com/us/app/stick-it-gym-photo-editor/id6848215471";
  var B = {
    score: { src: "/stickit/stickit-score-cards.png", alt: "Stick It Meet Score Cards: put Vault, Bars, Beam, Floor and All-Around scores on a card for any gymnast" },
    preset: { src: "/stickit/stickit-preset-templates.png", alt: "Stick It Preset Photo Templates: ready-made collage layouts for every gymnast" },
    story: { src: "/stickit/stickit-ig-story-cards.png", alt: "Stick It IG Story Cards for any gymnast, ranked or not" }
  };
  var BY_BOARD = { aa: "story", vt: "score", ub: "preset", bb: "story", fx: "score" };
  var body = document.body;
  var isRankings = body.classList.contains("recruits-page");
  var tcMode = body.classList.contains("tc-page") ? (body.getAttribute("data-tc-mode") === "tickets" ? "tickets" : "camps") : null;
  if (!isRankings && !tcMode) return;

  function makeBanner(key, where) {
    var a = document.createElement("a");
    a.className = "stickit-house stickit-house-" + where;
    a.href = APP;
    a.setAttribute("aria-label", "Stick It Gym Photo Editor on the App Store");
    var img = document.createElement("img");
    img.src = B[key].src; img.alt = B[key].alt;
    img.width = 1200; img.height = 240; img.decoding = "async"; img.loading = "lazy";
    a.appendChild(img);
    a.setAttribute("data-stickit", key);
    return a;
  }

  if (tcMode) {
    var key = tcMode === "camps" ? "score" : "preset";
    var slotId = "page_" + tcMode;
    var liveAd = null; // null = not known yet
    var banner = null;
    function browseOn() { return body.classList.contains("ad-browse"); }
    function place() {
      var slot = document.getElementById("ad-page-slot");
      var host = document.querySelector(".tc-scroll > .wrap");
      if (!host) return;
      if (!banner) banner = makeBanner(key, "page");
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
    return;
  }

  // Rankings
  var rb = null;
  function currentBoard() {
    var on = document.querySelector('#rk-board-tabs button[aria-selected="true"]');
    return (on && on.getAttribute("data-board")) || "aa";
  }
  function updateRankings() {
    var note = document.querySelector(".rk-pb-note");
    if (!note) return;
    if (!rb) { rb = makeBanner("story", "rankings"); note.after(rb); }
    var key = BY_BOARD[currentBoard()] || "story";
    if (rb.getAttribute("data-stickit") !== key) {
      rb.setAttribute("data-stickit", key);
      var img = rb.querySelector("img");
      img.src = B[key].src; img.alt = B[key].alt;
    }
  }
  var rstart = function () {
    updateRankings();
    var tabs = document.getElementById("rk-board-tabs");
    if (tabs) new MutationObserver(updateRankings).observe(tabs, { attributes: true, subtree: true, attributeFilter: ["aria-selected"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", rstart); else rstart();
})();
