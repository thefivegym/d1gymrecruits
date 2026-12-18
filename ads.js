/* D1 Gym Recruits sponsor banners (Dec 13, 2026).
   Normal browsing: only sold + approved banners show, in place. Unsold slots are invisible.
   Ad Browse Mode (?advertise=1 or the "Advertise Here" link, kept in sessionStorage): every open slot
   lights up in place with its price and a "Claim This Spot" button. Never loaded on /pro/ or inside the Story card. */
(function () {
  "use strict";
  var API = "https://api.d1gymrecruits.com";
  // Forgiving link entry: trim, upgrade http:// to https://, add https:// when no scheme was typed.
  function normLink(v) {
    v = String(v || "").trim();
    if (!v) return v;
    if (/^http:\/\//i.test(v)) return "https://" + v.slice(7);
    if (/^\/\//.test(v)) return "https:" + v;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) return "https://" + v;
    return v;
  }
  var KEY = "d1gr_ad_browse";
  var BANNER_W = 1200, BANNER_H = 240; // 5:1
  var MAX_BYTES = 350 * 1024;
  var EVENT_LABEL = { aa: "All-Around", vt: "Vault", ub: "Bars", bb: "Beam", fx: "Floor", camps: "College Camps", tickets: "College Tickets", search: "Search Results" };
  var TIERS = [["star_5", 5], ["star_4_5", 4.5], ["star_4", 4], ["star_3_5", 3.5], ["star_3", 3], ["star_2_5", 2.5], ["star_2", 2], ["star_1_5", 1.5], ["star_1", 1]];
  var POLICY_CANCEL = "Cancel anytime \u2014 your subscription ends at the end of your current billing cycle. No pausing; once your cycle ends, the spot reopens for sale.";
  var POLICY_CHARGE = "$0 charged today. Your card is saved on file and only charged once D1 Gym Recruits approves your ad.";
  function trialEligible(s) { if (!s) return false; if (typeof s.trial_eligible === "boolean") return s.trial_eligible; return /^(aa|vt|ub|bb|fx)_star_(5|4_5|4|3_5|3|2_5|2|1_5|1)$/.test(String(s.id || "")); }
  var TRIAL_NOTE_EXCLUDED = "The free 3-month (90-day) trial is available on star-tier spots (Under 5\u2605 through Under 1\u2605).";
  var POLICY_CHARGE_TRIAL = "$0 charged today. Your card is saved on file through Stripe. With the free 3-month (90-day) trial, billing starts only after the 90 days, unless you cancel anytime before then in the Advertiser Portal.";

  var body = document.body;
  var page = body.classList.contains("recruits-page") ? "rankings" : (body.classList.contains("tc-page") ? (body.getAttribute("data-tc-mode") === "tickets" ? "tickets" : "camps") : "other");
  var live = null, slots = null, lastCtx = null, slotsLoading = false;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dollars(c) { var d = c / 100; return "$" + (d % 1 ? d.toFixed(2) : d.toLocaleString("en-US")); }

  // ---------- browse mode ----------
  function browseOn() { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function setBrowse(on) {
    try { if (on) sessionStorage.setItem(KEY, "1"); else sessionStorage.removeItem(KEY); } catch (e) {}
    try {
      var u = new URL(location.href);
      if (u.searchParams.has("advertise")) { u.searchParams.delete("advertise"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
    } catch (e) {}
    paintBar();
    if (on) loadSlots(); else rerender();
  }
  var openListOnLoad = false;
  (function readParam() {
    try {
      var pu = new URL(location.href), v = pu.searchParams.get("advertise");
      if (v === "1") { setBrowseSilently(true); if (!pu.searchParams.get("focus")) openListOnLoad = true; }
      if (v === "0") setBrowseSilently(false);
    } catch (e) {}
    function setBrowseSilently(on) { try { if (on) sessionStorage.setItem(KEY, "1"); else sessionStorage.removeItem(KEY); } catch (e) {} }
  })();

  var bar = null;
  function paintBar() {
    var on = browseOn() && page !== "other";
    body.classList.toggle("ad-browse", on);
    if (!on) { if (bar) { bar.remove(); bar = null; } return; }
    if (bar) return;
    bar = document.createElement("div");
    bar.className = "ad-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Advertising Browse Mode");
    bar.innerHTML = '<div class="ad-bar-in"><div class="ad-bar-copy"><p class="ad-bar-text"><strong>Advertising Browse Mode</strong><span> \u2014 scroll and tap any open spot to see pricing &amp; claim it. Spots cover all 7 levels.</span></p><p class="ad-bar-size">Banner size: 1200 × 240 px (5:1)</p></div>'
      + '<div class="ad-bar-actions"><button type="button" class="ad-bar-list" data-ad-list>← Back to Advertising</button><a class="ad-bar-login" href="/ads/">Advertiser Login</a><button type="button" class="ad-bar-exit">Exit</button></div></div>';
    body.insertBefore(bar, body.firstChild);
    bar.querySelector(".ad-bar-exit").addEventListener("click", function () { setBrowse(false); });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-ad-advertise]");
    if (!a || page === "other") return;
    e.preventDefault();
    openList(a);
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ad-list]");
    if (b) { e.preventDefault(); openList(b); }
  });

  // ---------- "Available Advertising Spots" list ----------
  var listDlg = null, listOpener = null, slotsWaiters = [];
  var SEARCH_COV = "Shows up under every name search";
  var LIST_GROUPS = [["search", "Marquee Placement"], ["aa", "All-Around"], ["vt", "Vault"], ["ub", "Bars"], ["bb", "Beam"], ["fx", "Floor"], ["page", "Page Top Banners"]];
  function whenSlots(cb) {
    if (slots) { cb(); return; }
    slotsWaiters.push(cb);
    if (!slotsLoading) fetchSlots();
  }
  function fetchSlots() {
    slotsLoading = true;
    fetch(API + "/ads/slots", { credentials: "omit", cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (d) { slots = {}; (d.slots || []).forEach(function (s) { slots[s.id] = s; }); slotsLoading = false; rerender(); flushWaiters(); })
      .catch(function () { slotsLoading = false; flushWaiters(); });
  }
  function flushWaiters() { var w = slotsWaiters.splice(0); w.forEach(function (cb) { cb(); }); }
  // Unavailable spots stay listed in their normal order, greyed out with a Taken / Pending / Reserved badge.
  function takenLabel(s) {
    if (s.status === "available") return "";
    if (s.status === "pending") return "Pending";
    if (s.status === "held") return "Reserved";
    return "Taken";
  }
  function listHtml() {
    var avail = Object.keys(slots || {}).map(function (k) { return slots[k]; }).sort(function (a, b) { return a.sort - b.sort; });
    var h = '<div class="ad-list-head"><div><p class="ad-kicker">Advertise with D1 Gym Recruits</p><h2 class="ad-form-title" id="ad-list-title">Available Advertising Spots</h2>'
      + '<p class="ad-list-sub">Tap any spot to jump straight to where it appears on the site \u00b7 Banner size: 1200 \u00d7 240 px (5:1)</p>'
      + '<p class="ad-list-links"><a href="/ads/">Advertiser Login</a> \u00b7 <a href="/terms/#advertising">Advertising spots &amp; terms</a></p></div>'
      + '<button type="button" class="ad-x" aria-label="Close">&times;</button></div><div class="ad-list-body">';
    if (!slots) return h + '<p class="ad-list-empty">Loading open spots\u2026</p></div>';
    if (!avail.length) return h + '<p class="ad-list-empty">No spots to show right now. Check back soon, or DM <a href="https://ig.me/m/d1gymrecruits" target="_blank" rel="noopener">@d1gymrecruits</a> on Instagram.</p></div>';
    if (!avail.some(function (s) { return s.status === "available"; })) h += '<p class="ad-list-empty">All spots are currently taken. Check back soon, or DM <a href="https://ig.me/m/d1gymrecruits" target="_blank" rel="noopener">@d1gymrecruits</a> on Instagram.</p>';
    LIST_GROUPS.forEach(function (g) {
      var list = avail.filter(function (s) { return g[0] === "page" ? (s.event === "camps" || s.event === "tickets") : s.event === g[0]; });
      if (!list.length) return;
      h += '<p class="ad-picker-group">' + g[1] + (g[0] === "page" ? "" : g[0] === "search" ? ' <span>(shows under every name search)</span>' : ' <span>(all 7 level tabs)</span>') + "</p>";
      list.forEach(function (s) {
        var pg = s.event === "camps" || s.event === "tickets";
        var tk = takenLabel(s);
        h += '<button type="button" class="ad-pick' + (tk ? " ad-pick-taken" : "") + '" data-goto="' + esc(s.id) + '"' + (tk ? ' aria-label="' + esc(s.name.split(" \u00b7 ")[0] + ", " + tk + " \u00b7 view on site") + '"' : "") + '>'
          + '<span class="ad-pick-main"><b>' + esc(s.name.split(" \u00b7 ")[0]) + (tk ? ' <span class="ad-pick-badge">' + tk + "</span>" : "") + "</b><span>" + (s.event === "search" ? SEARCH_COV : pg ? esc(coverage(s)) : esc(EVENT_LABEL[s.event]) + " board \u00b7 All 7 level tabs") + "</span></span>"
          + '<span class="ad-pick-price"><b>' + dollars(s.monthly_cents) + "</b>/mo<br>" + dollars(s.yearly_cents) + "/yr</span></button>";
      });
    });
    return h + "</div>";
  }
  function openList(from) {
    if (page === "other") return;
    listOpener = from || null;
    if (!listDlg) {
      listDlg = document.createElement("dialog");
      listDlg.className = "ad-dialog ad-list-dialog";
      listDlg.setAttribute("aria-labelledby", "ad-list-title");
      document.body.appendChild(listDlg);
      listDlg.addEventListener("close", function () { document.documentElement.classList.remove("ad-modal-open"); if (listOpener && listOpener.focus) listOpener.focus({ preventScroll: true }); });
      listDlg.addEventListener("click", function (e) {
        if (e.target === listDlg) { listDlg.close(); return; }
        if (e.target.closest(".ad-x")) { listDlg.close(); return; }
        var b = e.target.closest("[data-goto]");
        if (b) { listDlg.close(); goToSlot(b.getAttribute("data-goto")); }
      });
    }
    listDlg.innerHTML = listHtml();
    if (!listDlg.open) { if (typeof listDlg.showModal === "function") listDlg.showModal(); else listDlg.setAttribute("open", ""); }
    document.documentElement.classList.add("ad-modal-open");
    if (!slots) whenSlots(function () { if (listDlg.open) listDlg.innerHTML = listHtml(); });
    else fetchSlotsQuiet();
  }
  function fetchSlotsQuiet() {
    // Refresh availability in the background so the list stays current.
    fetch(API + "/ads/slots", { credentials: "omit", cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (d) { slots = {}; (d.slots || []).forEach(function (s) { slots[s.id] = s; }); rerender(); if (listDlg && listDlg.open) listDlg.innerHTML = listHtml(); })
      .catch(function () {});
  }

  // ---------- jump to a spot ----------
  function slotEvent(id) { return id === "search_exclusive" ? "search" : id.indexOf("page_") === 0 ? id.slice(5) : id.split("_")[0]; }
  function goToSlot(id) {
    var ev = slotEvent(id);
    var wasBrowse = browseOn();
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    if (ev === "camps" || ev === "tickets") {
      if (page !== ev) { location.href = "/college-" + ev + "/?advertise=1&focus=" + encodeURIComponent(id); return; }
    } else if (ev === "search") {
      if (page !== "rankings") { location.href = "/?advertise=1&focus=" + encodeURIComponent(id); return; }
    } else {
      if (page !== "rankings") { location.href = "/?" + (ev !== "aa" ? "event=" + ev + "&" : "") + "advertise=1&focus=" + encodeURIComponent(id); return; }
    }
    if (!wasBrowse) setBrowse(true); else { paintBar(); rerender(); }
    focusWhenReady(id, 0);
  }
  function currentBoard() {
    var b = document.querySelector("#rk-board-tabs button[aria-selected='true']");
    return b ? b.getAttribute("data-board") : "aa";
  }
  function prepareRankings(ev) {
    var s = document.getElementById("rk-search");
    if (s && s.value) { s.value = ""; s.dispatchEvent(new Event("input", { bubbles: true })); }
    var st = document.getElementById("rk-stars");
    if (st && st.value !== "all") { st.value = "all"; st.dispatchEvent(new Event("change", { bubbles: true })); }
    // Ads only sit between rows in rank order (or stars high-to-low); reset other sorts.
    var rankTh = document.querySelector(".rk-table th button[data-sort='rank']");
    var starsTh = document.querySelector(".rk-table th button[data-sort='stars']");
    var rankAsc = rankTh && rankTh.closest("th").getAttribute("aria-sort") === "ascending";
    var starsDesc = starsTh && starsTh.closest("th").getAttribute("aria-sort") === "descending";
    if (!rankAsc && !starsDesc && rankTh) rankTh.click();
    if (ev !== "search" && currentBoard() !== ev) { var t = document.querySelector("#rk-board-tabs button[data-board='" + ev + "']"); if (t) t.click(); }
  }
  function findSpot(id) {
    return document.querySelector('.ad-open[data-slot="' + id + '"], .ad-taken') && (document.querySelector('.ad-open[data-slot="' + id + '"]') || document.querySelector("#ad-page-slot .ad-taken"));
  }
  function focusWhenReady(id, tries) {
    var ev = slotEvent(id);
    if (page === "rankings" && tries === 0) prepareRankings(ev);
    var el = page === "rankings" ? (document.querySelector('.ad-open[data-slot="' + id + '"], [data-ad-slot="' + id + '"]') || (id === "search_exclusive" ? document.querySelector('#ad-search-slot .ad-taken, #ad-search-slot .ad-banner') : null)) : document.querySelector("#ad-page-slot .ad-open, #ad-page-slot .ad-taken, #ad-page-slot .ad-banner");
    if (!el) {
      if (tries < 40) { setTimeout(function () { focusWhenReady(id, tries + 1); }, 150); return; }
      if (page === "rankings") prepareRankings(ev);
      return;
    }
    scrollToEl(el);
    // Layout above the spot can still shift (late images/rows), so re-center once scrolling settles if it drifted off.
    [900, 1800].forEach(function (ms) {
      setTimeout(function () {
        if (!el.isConnected) {
          // The table re-renders and replaces ad rows; find the spot again.
          el = page === "rankings" ? document.querySelector('.ad-open[data-slot="' + id + '"], [data-ad-slot="' + id + '"]') : document.querySelector("#ad-page-slot .ad-open, #ad-page-slot .ad-taken, #ad-page-slot .ad-banner");
          if (!el) return;
        }
        var r = el.getBoundingClientRect(), barH2 = bar ? bar.getBoundingClientRect().height : 0;
        if (r.bottom < barH2 + 8 || r.top > window.innerHeight - 8) scrollToEl(el);
      }, ms);
    });
    var pulse = el.closest("tr.ad-row") || el;
    pulse.classList.remove("ad-focus"); void pulse.offsetWidth; pulse.classList.add("ad-focus");
    setTimeout(function () { pulse.classList.remove("ad-focus"); }, 3600);
    var btn = el.querySelector && el.querySelector(".ad-claim-btn");
    if (btn) btn.focus({ preventScroll: true });
  }
  function scrollToEl(el) {
    var sc = document.getElementById("tc-scroll");
    if (sc && sc.contains(el) && sc.scrollHeight > sc.clientHeight + 1) {
      var top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 12;
      sc.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      return;
    }
    var barH = bar ? bar.getBoundingClientRect().height : 0;
    var y = el.getBoundingClientRect().top + window.scrollY - barH - Math.max(12, (window.innerHeight - barH - el.getBoundingClientRect().height) / 3);
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }
  (function focusFromUrl() {
    var id = null;
    try { id = new URL(location.href).searchParams.get("focus"); } catch (e) {}
    if (!id || !/^[a-z0-9_]{2,40}$/.test(id) || page === "other") return;
    try { var u = new URL(location.href); u.searchParams.delete("focus"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
    var start = function () { if (!browseOn()) setBrowse(true); focusWhenReady(id, 0); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  })();

  // ---------- data ----------
  function loadLive() {
    if (page === "other") return;
    fetch(API + "/ads/live", { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : { ads: [] }; })
      .then(function (d) { live = {}; (d.ads || []).forEach(function (a) { live[a.slot_id] = a; }); rerender(); })
      .catch(function () { live = {}; });
  }
  function loadSlots() {
    if (page === "other" || slotsLoading) return;
    fetchSlots();
  }

  // ---------- rendering ----------
  function bannerHtml(ad) {
    return '<a class="ad-banner" href="' + esc(ad.click) + '" target="_blank" rel="sponsored noopener noreferrer" data-ad-id="' + esc(ad.id) + '" data-ad-slot="' + esc(ad.slot_id) + '" aria-label="Advertisement: ' + esc(ad.sponsor) + '">'
      + '<img src="' + esc(ad.image) + '" width="' + BANNER_W + '" height="' + BANNER_H + '" alt="' + esc(ad.sponsor) + '" loading="lazy" decoding="async">'
      + '</a>';
  }
  function coverage(slot) {
    if (slot.event === "search") return "";
    if (slot.event === "camps" || slot.event === "tickets") return "Top of the " + EVENT_LABEL[slot.event] + " page";
    return EVENT_LABEL[slot.event] + " board";
  }
  function placeText(slot) {
    if (slot.event === "search") return "";
    var t = String(slot.placement || "").replace(/ \(all [45] levels[^)]*\)/i, "");
    return t === coverage(slot) ? "" : t;
  }
  function levelsBadge(slot) {
    if (slot.event === "search") return '<span class="ad-levels">\u2713 Shows up under <b>every name search</b></span>';
    if (slot.event === "camps" || slot.event === "tickets") return "";
    return '<span class="ad-levels">\u2713 Includes this spot across <b>all 7 level tabs</b>: Sr Elite, Jr Elite, HOPES 13–14, HOPES 11–12, L10, L9 &amp; L8</span>';
  }
  function openHtml(slot) {
    if (slot.status !== "available") {
      var label = slot.status === "pending" ? "Pending Review" : slot.status === "held" ? "Reserved \u00b7 checkout in progress" : "Reserved";
      return '<div class="ad-taken" data-ad-slot="' + esc(slot.id) + '"><span class="ad-lock" aria-hidden="true">\uD83D\uDD12</span> <strong>' + esc(slot.name.split(" \u00b7 ")[0]) + '</strong> <span class="ad-taken-tag">' + label + "</span></div>";
    }
    return '<div class="ad-open" data-slot="' + esc(slot.id) + '">'
      + '<div class="ad-open-main"><span class="ad-open-tag">Open advertising spot</span>'
      + '<strong class="ad-open-name">' + esc(slot.name.split(" \u00b7 ")[0]) + "</strong>"
      + '<span class="ad-open-cov">' + esc(coverage(slot)) + "</span>"
      + '<span class="ad-open-price"><b>' + dollars(slot.monthly_cents) + "</b>/mo \u00b7 or <b>" + dollars(slot.yearly_cents) + '</b>/yr <span class="ad-save">Save 2 months</span></span><span class="ad-open-size">Banner size: 1200 × 240 px (5:1)</span>'
      + levelsBadge(slot) + '</div>'
      + '<div class="ad-open-actions"><button type="button" class="ad-back-btn" data-ad-list>\u2190 Back to Advertising</button>'
      + '<button type="button" class="ad-claim-btn" data-claim="' + esc(slot.id) + '">Claim This Spot \u2192</button></div></div>';
  }
  function slimHtml(slot) {
    var page = slot.event === "camps" || slot.event === "tickets";
    var short = page ? (slot.event === "camps" ? "College Camps Top Banner" : "College Tickets Top Banner") : slot.name.split(" · ")[0].replace(/ Banner$/, "");
    var price = dollars(slot.monthly_cents) + "/mo";
    if (slot.id === "search_exclusive") {
      return '<button type="button" class="ad-slim ad-slim-search" data-claim="search_exclusive" aria-label="Marquee Advertising Every Search — lock it in before it is gone, ' + price + '">'
        + '<span class="ad-slim-copy">'
        + '<span class="ad-slim-title"><span class="ad-slim-long">Marquee Advertising \u00b7 Every Search — lock it in before it\u2019s gone</span><span class="ad-slim-short">Marquee Advertising \u00b7 Every Search</span></span>'
        + '<span class="ad-slim-sub"><span class="ad-slim-long">Exclusive across all 7 levels &amp; 5 events \u00b7 ' + price + '</span><span class="ad-slim-short">Lock it in before it\u2019s gone \u00b7 ' + price + '</span></span>'
        + '</span>'
        + '<span class="ad-slim-cta"><span class="ad-slim-long">Claim This Spot \u2192</span><span class="ad-slim-short">Claim \u2192</span></span></button>';
    }
    var subLong = page ? (esc(short) + " \u00b7 " + price + " \u00b7 1200\u00d7240 Banner") : (esc(short) + " \u00b7 All 7 Levels \u00b7 " + price);
    var subShort = page ? ("Top Banner \u00b7 " + price) : (esc(short) + " \u00b7 " + price);
    return '<button type="button" class="ad-slim" data-claim="' + esc(slot.id) + '" aria-label="Lock in this advertisement: ' + esc(slot.name) + ', ' + price + '">'
      + '<span class="ad-slim-copy">'
      + '<span class="ad-slim-title"><span class="ad-slim-long">Your ad here — lock in this advertisement</span><span class="ad-slim-short">Lock in this advertisement</span></span>'
      + '<span class="ad-slim-sub"><span class="ad-slim-long">' + subLong + '</span><span class="ad-slim-short">' + subShort + '</span></span>'
      + '</span>'
      + '<span class="ad-slim-cta"><span class="ad-slim-long">Claim This Spot \u2192</span><span class="ad-slim-short">Claim \u2192</span></span></button>';
  }
  function slotContent(slotId) {
    var ad = live && live[slotId];
    if (ad) return bannerHtml(ad);
    if (browseOn() && slots && slots[slotId]) return openHtml(slots[slotId]);
    // Normal browsing: a whisper-thin "Lock in this advertisement" bar at every open spot (pending/held spots stay hidden).
    if (!browseOn() && slots && slots[slotId] && slots[slotId].status === "available") return slimHtml(slots[slotId]);
    return "";
  }

  function starNumber(stars) {
    if (stars === "NR" || stars == null || stars === "") return null;
    var n = Math.round(Number(stars) * 2) / 2;
    if (!isFinite(n) || n <= 0) return null;
    return Math.min(5, n);
  }

  // Called by app.js after every table render.
  function decorateTable(ctx) {
    lastCtx = ctx;
    var tbody = ctx.tbody;
    Array.prototype.slice.call(tbody.querySelectorAll("tr.ad-row")).forEach(function (r) { r.remove(); });
    renderSearchTop(ctx);
    if (ctx.query) { placeSearchRow(ctx); return; }
    var rankOrder = ctx.sortKey === "rank" && ctx.sortDir === "asc";
    var starOrder = ctx.sortKey === "stars" && ctx.sortDir === "desc";
    if (!rankOrder && !starOrder) return;
    var rows = ctx.rows;
    var trs = Array.prototype.slice.call(tbody.children);
    var places = []; // [afterIndex, tier, order]
    if (rankOrder) {
      for (var i = 0; i < rows.length; i++) if (rows[i].rank === 5) { places.push([i, "top5", 0]); break; }
    }
    TIERS.forEach(function (t, k) {
      var last = -1;
      for (var j = 0; j < rows.length; j++) if (starNumber(rows[j].stars) === t[1]) last = j;
      if (last >= 0) places.push([last, t[0], k + 1]);
    });
    places.sort(function (a, b) { return b[0] - a[0] || b[2] - a[2]; });
    var shown = [];
    places.forEach(function (p) {
      var slotId = ctx.board + "_" + p[1];
      var html = slotContent(slotId);
      if (!html || !trs[p[0]]) return;
      var tr = document.createElement("tr");
      tr.className = "ad-row";
      tr.innerHTML = '<td colspan="3" class="ad-cell">' + html + "</td>";
      trs[p[0]].after(tr);
      shown.push(tr);
    });
    watch(shown);
  }

  // Search Results Exclusive Ad: in Advertising Browse Mode, a full card right above the rankings table.
  function renderSearchTop(ctx) {
    if (page !== "rankings") return;
    var wrap = document.querySelector(".rk-table-wrap");
    if (!wrap) return;
    var box = document.getElementById("ad-search-slot");
    if (!box) { box = document.createElement("div"); box.id = "ad-search-slot"; box.className = "ad-search-slot"; wrap.parentNode.insertBefore(box, wrap); }
    var html = "";
    if (browseOn() && !ctx.query) {
      var ad = live && live.search_exclusive;
      html = ad ? bannerHtml(ad) : (slots && slots.search_exclusive ? openHtml(slots.search_exclusive) : "");
    }
    if (box.innerHTML !== html) box.innerHTML = html;
    box.hidden = !html;
    if (html) watch([box]);
  }

  // During a name search: the exclusive spot sits right under the matching athlete(s), or after the 3rd match when there are more.
  function placeSearchRow(ctx) {
    var tbody = ctx.tbody;
    var n = ctx.rows ? ctx.rows.length : 0;
    if (!n) return;
    var trs = Array.prototype.slice.call(tbody.children).filter(function (tr) { return !tr.classList.contains("ad-row"); });
    var idx = Math.min(n, 3) - 1;
    if (!trs[idx] || trs.length < n) return;
    var html = slotContent("search_exclusive");
    if (!html) return;
    var tr = document.createElement("tr");
    tr.className = "ad-row ad-row-search";
    tr.innerHTML = '<td colspan="3" class="ad-cell">' + html + "</td>";
    trs[idx].after(tr);
    watch([tr]);
  }

  function renderPage() {
    if (page !== "camps" && page !== "tickets") return;
    var host = document.querySelector(".tc-scroll > .wrap");
    if (!host) return;
    var box = document.getElementById("ad-page-slot");
    if (!box) { box = document.createElement("div"); box.id = "ad-page-slot"; box.className = "ad-page-slot"; host.insertBefore(box, host.firstChild); }
    var html = slotContent("page_" + page);
    box.innerHTML = html;
    box.hidden = !html;
    watch([box]);
  }

  function rerender() {
    if (page === "rankings" && lastCtx) decorateTable(lastCtx);
    renderPage();
  }

  // ---------- impressions (one per ad per session) ----------
  var seen = {}, queue = [], flushT = null, io = null;
  try { seen = JSON.parse(sessionStorage.getItem("d1gr_ad_seen") || "{}"); } catch (e) { seen = {}; }
  function flush() {
    flushT = null;
    if (!queue.length) return;
    var ids = queue.splice(0, queue.length);
    try { sessionStorage.setItem("d1gr_ad_seen", JSON.stringify(seen)); } catch (e) {}
    var payload = JSON.stringify(ids);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(API + "/ads/imp", new Blob([payload], { type: "text/plain" }))) return;
    } catch (e) {}
    try { fetch(API + "/ads/imp", { method: "POST", body: payload, headers: { "Content-Type": "text/plain" }, keepalive: true, credentials: "omit" }); } catch (e) {}
  }
  function watch(nodes) {
    if (!("IntersectionObserver" in window)) return;
    if (!io) io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.getAttribute("data-ad-id");
        io.unobserve(en.target);
        if (!id || seen[id]) return;
        seen[id] = 1; queue.push(id);
        if (!flushT) flushT = setTimeout(flush, 1500);
      });
    }, { threshold: 0.5 });
    nodes.forEach(function (n) { Array.prototype.forEach.call(n.querySelectorAll(".ad-banner"), function (b) { io.observe(b); }); });
  }

  // ---------- banner crop tool (shared with /ads/ portal) ----------
  function CropTool(host) {
    host.innerHTML = '<div class="ad-crop">'
      + '<p class="ad-crop-hint"><span class="ad-size-label">Recommended size: 1200 × 240 px (5:1 ratio · PNG, JPG, or WebP)</span><br>Build your graphic to this size for the crispest result. Uploaded a different size? We\u2019ll fit or crop it automatically.</p>'
      + '<label class="ad-file"><input type="file" accept="image/png,image/jpeg,image/webp" class="ad-file-input"><span class="ad-file-btn">Upload your banner (PNG, JPG or WebP)</span></label>'
      + '<div class="ad-crop-stage" hidden><canvas width="' + BANNER_W + '" height="' + BANNER_H + '" class="ad-crop-canvas" aria-label="Banner preview (drag to reposition)"></canvas></div>'
      + '<div class="ad-crop-controls" hidden>'
      + '<div class="ad-seg" role="group" aria-label="Fit mode"><button type="button" data-mode="fill" aria-pressed="true">Fill / Crop</button><button type="button" data-mode="fit" aria-pressed="false">Fit whole image</button></div>'
      + '<label class="ad-range">Zoom <input type="range" min="1" max="3" step="0.01" value="1" data-k="zoom"></label>'
      + '<label class="ad-range">Left / Right <input type="range" min="-1" max="1" step="0.01" value="0" data-k="px"></label>'
      + '<label class="ad-range">Up / Down <input type="range" min="-1" max="1" step="0.01" value="0" data-k="py"></label>'
      + '<div class="ad-bgs" role="group" aria-label="Background color"><span>Background</span>'
      + ["#ffffff", "#ffe3ea", "#e6f4ec", "#ff4f7b", "#2e9e5b", "#1f5c3a"].map(function (c, i) { return '<button type="button" class="ad-bg" data-bg="' + c + '" style="background:' + c + '" aria-label="Background ' + c + '" aria-pressed="' + (i === 0) + '"></button>'; }).join("")
      + "</div><p class=\"ad-crop-tip\">Tip: drag the preview to reposition.</p></div></div>";
    var canvas = host.querySelector("canvas"), ctx2 = canvas.getContext("2d");
    var stage = host.querySelector(".ad-crop-stage"), controls = host.querySelector(".ad-crop-controls");
    var st = { img: null, mode: "fill", zoom: 1, px: 0, py: 0, bg: "#ffffff" };
    function geom() {
      var w = st.img.naturalWidth, h = st.img.naturalHeight;
      var base = st.mode === "fill" ? Math.max(BANNER_W / w, BANNER_H / h) : Math.min(BANNER_W / w, BANNER_H / h);
      var s = base * st.zoom, dw = w * s, dh = h * s;
      return { dw: dw, dh: dh, x: (BANNER_W - dw) / 2 + st.px * Math.abs(BANNER_W - dw) / 2, y: (BANNER_H - dh) / 2 + st.py * Math.abs(BANNER_H - dh) / 2 };
    }
    function draw() {
      if (!st.img) return;
      ctx2.fillStyle = st.bg; ctx2.fillRect(0, 0, BANNER_W, BANNER_H);
      ctx2.imageSmoothingQuality = "high";
      var g = geom(); ctx2.drawImage(st.img, g.x, g.y, g.dw, g.dh);
    }
    host.querySelector(".ad-file-input").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { alert("Please choose a PNG, JPG or WebP image."); return; }
      if (f.size > 20 * 1024 * 1024) { alert("That image is over 20 MB. Please choose a smaller one."); return; }
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        st.img = img; st.zoom = 1; st.px = 0; st.py = 0;
        var ratio = img.naturalWidth / img.naturalHeight;
        setMode(ratio > 3.2 && ratio < 7.5 ? "fill" : "fit");
        host.querySelectorAll("input[type=range]").forEach(function (r) { r.value = r.getAttribute("data-k") === "zoom" ? 1 : 0; });
        stage.hidden = false; controls.hidden = false; draw();
        host.dispatchEvent(new CustomEvent("adimage"));
      };
      img.onerror = function () { alert("That image could not be read. Please try another file."); };
      img.src = url;
    });
    function setMode(m) { st.mode = m; host.querySelectorAll(".ad-seg button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === m)); }); draw(); }
    host.querySelectorAll(".ad-seg button").forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); }); });
    host.querySelectorAll("input[type=range]").forEach(function (r) { r.addEventListener("input", function () { st[r.getAttribute("data-k")] = Number(r.value); draw(); }); });
    host.querySelectorAll(".ad-bg").forEach(function (b) { b.addEventListener("click", function () { st.bg = b.getAttribute("data-bg"); host.querySelectorAll(".ad-bg").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); draw(); }); });
    var drag = null;
    canvas.addEventListener("pointerdown", function (e) { if (!st.img) return; drag = { x: e.clientX, y: e.clientY, px: st.px, py: st.py }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var scale = BANNER_W / canvas.getBoundingClientRect().width, g = geom();
      var rx = Math.abs(BANNER_W - g.dw) / 2, ry = Math.abs(BANNER_H - g.dh) / 2;
      if (rx > 0) st.px = Math.max(-1, Math.min(1, drag.px + (e.clientX - drag.x) * scale / rx));
      if (ry > 0) st.py = Math.max(-1, Math.min(1, drag.py + (e.clientY - drag.y) * scale / ry));
      host.querySelector('[data-k="px"]').value = st.px; host.querySelector('[data-k="py"]').value = st.py;
      draw();
    });
    function endDrag() { drag = null; }
    canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", endDrag);
    canvas.style.touchAction = "none";
    return {
      hasImage: function () { return !!st.img; },
      export: function () {
        draw();
        var types = ["image/webp", "image/jpeg"], qs = [0.92, 0.85, 0.78, 0.7, 0.62, 0.54, 0.46];
        for (var t = 0; t < types.length; t++) for (var q = 0; q < qs.length; q++) {
          var d = canvas.toDataURL(types[t], qs[q]);
          if (d.indexOf("data:" + types[t]) !== 0) break;
          if ((d.length - d.indexOf(",") - 1) * 0.75 < MAX_BYTES) return d;
        }
        return null;
      }
    };
  }

  // ---------- claim modal ----------
  var dlg = null;
  function openClaim(slotId) {
    var slot = slots && slots[slotId];
    if (!slot || slot.status !== "available") return;
    var current = slot;
    if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "ad-dialog"; document.body.appendChild(dlg); dlg.addEventListener("close", function () { document.documentElement.classList.remove("ad-modal-open"); }); dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); }
    dlg.innerHTML = '<form class="ad-form" novalidate>'
      + '<div class="ad-form-head"><div><p class="ad-kicker">Claim this advertising spot</p><h2 class="ad-form-title">' + esc(slot.name.split(" \u00b7 ")[0]) + "</h2>"
      + '<p class="ad-form-cov">' + esc(coverage(slot)) + "</p>" + levelsBadge(slot) + "<p class=\"ad-form-place\">" + esc(placeText(slot)) + "</p></div>"
      + '<button type="button" class="ad-x" aria-label="Close">&times;</button></div>'
      + '<button type="button" class="ad-other-btn" aria-expanded="false" aria-controls="ad-picker">Look at other options \u25BE</button>'
      + '<div class="ad-picker" id="ad-picker" hidden></div>'
      + '<fieldset class="ad-plan"><legend>Billing</legend>'
      + '<label><input type="radio" name="plan" value="monthly" checked><span><b>Monthly</b> ' + dollars(slot.monthly_cents) + "/mo</span></label>"
      + '<label><input type="radio" name="plan" value="yearly"><span><b>Yearly</b> ' + dollars(slot.yearly_cents) + '/yr <em class="ad-save">2 months free</em></span></label></fieldset>'
      + '<div class="ad-trial-slot"></div>'
      + '<div class="ad-trial" hidden style="border:2px solid #2e9e5b;border-radius:12px;padding:10px 14px;margin:12px 0;background:#fff">'
      + '<p style="margin:0 0 4px;font-weight:800;color:#1f5c3a">\ud83c\udf81 Free 3-month (90-day) trial</p>'
      + '<p style="margin:0;font-size:14px;color:#1f5c3a">$0 today. Your card is saved through Stripe\u2019s secure page. If your ad is approved for the trial, it runs free for 90 days from approval, then automatically renews at this spot\u2019s rate unless you cancel anytime before then in the Advertiser Portal.</p></div>'
      + '<div class="ad-policy"><p>\u2705 <span class="ad-charge-policy"></span></p><p>\u21BA ' + esc(POLICY_CANCEL) + "</p></div>"
      + '<label class="ad-field">Business / Advertiser name<input name="sponsor" maxlength="80" required autocomplete="organization"></label>'
      + '<label class="ad-field">Contact email<input name="email" type="email" maxlength="254" required autocomplete="email"></label>'
      + '<label class="ad-field">Click-through link<input name="url" type="text" maxlength="500" required placeholder="https://yourwebsite.com" inputmode="url"></label>'
      + '<div class="ad-field">Banner graphic<div class="ad-crop-host"></div></div>'
      + '<p class="ad-err" role="alert" hidden></p>'
      + '<button type="submit" class="ad-submit"></button>'
      + '<p class="ad-fine">You\u2019ll add your card on Stripe\u2019s secure page. <span class="ad-fine-charge"></span> By continuing you agree to the <a href="/terms/" target="_blank" rel="noopener">Terms</a> · <a href="/terms/#advertising" target="_blank" rel="noopener">Advertising spots &amp; terms</a>.</p></form>';
    function applyTrialUi() {
      var ok = trialEligible(current);
      var box = dlg.querySelector(".ad-trial"), slotEl = dlg.querySelector(".ad-trial-slot");
      box.hidden = !ok;
      slotEl.innerHTML = ok ? "" : '<p class="ad-trial-note" style="margin:10px 0 0;font-size:13px;color:#3f7a5a">' + esc(TRIAL_NOTE_EXCLUDED) + "</p>";
      dlg.querySelector(".ad-charge-policy").textContent = ok ? POLICY_CHARGE_TRIAL : POLICY_CHARGE;
      dlg.querySelector(".ad-submit").textContent = ok ? "Start my free 3-month trial \u2014 $0 today" : "Continue to save card \u2014 $0 today";
      dlg.querySelector(".ad-fine-charge").textContent = ok ? "$0 is charged today; with the free 3-month trial, billing starts only after the 90 days unless you cancel before then." : "Nothing is charged until your ad is approved.";
    }
    var tool = CropTool(dlg.querySelector(".ad-crop-host"));
    var form = dlg.querySelector("form"), errEl = dlg.querySelector(".ad-err"), submit = dlg.querySelector(".ad-submit");
    applyTrialUi();
    dlg.querySelector(".ad-x").addEventListener("click", function () { dlg.close(); });

    // "Look at other options": in-modal picker of every currently available spot. Switching keeps whatever the advertiser already typed or uploaded.
    var otherBtn = dlg.querySelector(".ad-other-btn"), picker = dlg.querySelector(".ad-picker");
    var GROUPS = [["search", "Marquee Placement"], ["aa", "All-Around"], ["vt", "Vault"], ["ub", "Bars"], ["bb", "Beam"], ["fx", "Floor"], ["page", "Page Top Banners"]];
    function pickerHtml() {
      var avail = Object.keys(slots || {}).map(function (k) { return slots[k]; }).filter(function (s) { return s.status === "available"; }).sort(function (a, b) { return a.sort - b.sort; });
      var h = '<div class="ad-picker-head"><strong>Open advertising spots (' + avail.length + ')</strong><button type="button" class="ad-picker-close">Back to form</button></div>';
      GROUPS.forEach(function (g) {
        var list = avail.filter(function (s) { return g[0] === "page" ? (s.event === "camps" || s.event === "tickets") : s.event === g[0]; });
        if (!list.length) return;
        h += '<p class="ad-picker-group">' + g[1] + "</p>";
        list.forEach(function (s) {
          var page = s.event === "camps" || s.event === "tickets";
          h += '<button type="button" class="ad-pick' + (s.id === current.id ? " is-current" : "") + '" data-pick="' + esc(s.id) + '"' + (s.id === current.id ? ' aria-current="true"' : "") + '>'
            + '<span class="ad-pick-main"><b>' + esc(s.name.split(" \u00b7 ")[0]) + "</b><span>" + (s.event === "search" ? SEARCH_COV : page ? esc(coverage(s)) : esc(EVENT_LABEL[s.event]) + " board \u00b7 All 7 level tabs") + (s.id === current.id ? " \u00b7 <em>Selected</em>" : "") + "</span></span>"
            + '<span class="ad-pick-price"><b>' + dollars(s.monthly_cents) + "</b>/mo<br>" + dollars(s.yearly_cents) + "/yr</span></button>";
        });
      });
      return h;
    }
    function showPicker(on) {
      if (on) { picker.innerHTML = pickerHtml(); picker.hidden = false; form.classList.add("ad-picking"); }
      else { picker.hidden = true; form.classList.remove("ad-picking"); }
      otherBtn.setAttribute("aria-expanded", String(on));
      otherBtn.innerHTML = on ? "Hide other options \u25B4" : "Look at other options \u25BE";
      dlg.scrollTop = 0;
    }
    function switchSlot(id) {
      var s = slots && slots[id];
      if (!s || s.status !== "available") return;
      current = s;
      dlg.querySelector(".ad-form-title").textContent = s.name.split(" \u00b7 ")[0];
      dlg.querySelector(".ad-form-cov").textContent = coverage(s);
      var badge = dlg.querySelector(".ad-form-head .ad-levels");
      if (badge) { if (levelsBadge(s)) badge.outerHTML = levelsBadge(s); else badge.remove(); }
      else if (levelsBadge(s)) dlg.querySelector(".ad-form-cov").insertAdjacentHTML("afterend", levelsBadge(s));
      dlg.querySelector(".ad-form-place").textContent = placeText(s);
      var radios = form.querySelectorAll('input[name="plan"]');
      radios[0].parentNode.querySelector("span").innerHTML = "<b>Monthly</b> " + dollars(s.monthly_cents) + "/mo";
      radios[1].parentNode.querySelector("span").innerHTML = "<b>Yearly</b> " + dollars(s.yearly_cents) + '/yr <em class="ad-save">2 months free</em>';
      applyTrialUi();
      errEl.hidden = true;
      showPicker(false);
    }
    otherBtn.addEventListener("click", function () { showPicker(picker.hidden); });
    picker.addEventListener("click", function (e) {
      if (e.target.closest(".ad-picker-close")) { showPicker(false); return; }
      var b = e.target.closest("[data-pick]");
      if (b) switchSlot(b.getAttribute("data-pick"));
    });
    function fail(msg) { errEl.textContent = msg; errEl.hidden = false; submit.disabled = false; submit.textContent = trialEligible(current) ? "Start my free 3-month trial \u2014 $0 today" : "Continue to save card \u2014 $0 today"; }
    var urlInput = form.url;
    urlInput.addEventListener("blur", function () { urlInput.value = normLink(urlInput.value); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var sponsor = form.sponsor.value.trim(), email = form.email.value.trim(), url = normLink(form.url.value);
      form.url.value = url;
      if (!sponsor) return fail("Please enter your business or advertiser name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Please enter a valid email.");
      if (!/^https:\/\/[^\s.]+\.[^\s]+$/i.test(url)) return fail("Your link must start with https:// (for example https://yourwebsite.com).");
      if (!tool.hasImage()) return fail("Please upload your banner graphic.");
      var image = tool.export();
      if (!image) return fail("That image could not be compressed under 350 KB. Try a simpler graphic.");
      submit.disabled = true; submit.textContent = "Saving your spot\u2026";
      fetch(API + "/ads/claim", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
        body: JSON.stringify({ slot_id: current.id, plan: form.plan.value, sponsor_name: sponsor, email: email, url: url, image: image, trial_requested: trialEligible(current) }) })
        .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
        .then(function (x) {
          if (x.d && x.d.ok && x.d.url) { try { sessionStorage.setItem("d1gr_ad_sub", x.d.submission); } catch (e) {} location.href = x.d.url; return; }
          var code = x.d && x.d.error;
          if (code === "slot_taken") { fail("Sorry \u2014 someone just reserved this spot. Please pick another open spot."); loadSlots(); return; }
          if (code === "invalid_url") return fail("Please check your link (it must start with https://).");
          if (code === "too_many_requests") return fail("Too many attempts. Please wait a bit and try again.");
          fail((x.d && x.d.message) || "Something went wrong. Please try again.");
        })
        .catch(function () { fail("Network error. Please try again."); });
    });
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    document.documentElement.classList.add("ad-modal-open");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-claim]");
    if (b) { e.preventDefault(); openClaim(b.getAttribute("data-claim")); }
  });

  window.D1Ads = { decorateTable: decorateTable, CropTool: CropTool, API: API };
  if (page !== "other") {
    paintBar();
    loadLive();
    loadSlots();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderPage); else renderPage();
    // A shared ?advertise=1 link (e.g. from an IG DM) opens the "Available Advertising Spots" list right away.
    if (openListOnLoad) { try { var cu = new URL(location.href); cu.searchParams.delete("advertise"); history.replaceState(history.state, "", cu.pathname + cu.search + cu.hash); } catch (e) {} openList(null); }
  }
})();
