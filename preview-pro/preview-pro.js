/* D1 Gym Recruits — Pro features private preview (Dec 12, 2026).
   Hidden sandbox (noindex, not linked on the live site). 100% client-side: reads the public /rankings.json only
   (names, ranks, stars and the public C / S status). Claims, approvals and photos live in this browser's localStorage. */
(function () {
  "use strict";

  // ---------- Constants ----------
  var W = 1080, H = 1920;
  var DISPLAY = '"Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
  var BODY = '"DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var STORE_KEY = "d1gr-pro-preview-v1";
  var LEVELS = [
    { key: "sr", label: "Senior Elite", short: "Sr Elite", word: "SENIOR ELITE" },
    { key: "jr", label: "Junior Elite", short: "Jr Elite", word: "JUNIOR ELITE" },
    { key: "10", label: "Level 10", short: "Level 10", word: "LEVEL 10" },
    { key: "9", label: "Level 9", short: "Level 9", word: "LEVEL 9" }
  ];
  var LEVEL_BY_KEY = {}; LEVELS.forEach(function (l) { LEVEL_BY_KEY[l.key] = l; });
  var EVENTS = [
    { src: "vault", key: "vault", label: "Vault", abbr: "VT" },
    { src: "bars", key: "bars", label: "Bars", abbr: "UB" },
    { src: "beam", key: "beam", label: "Beam", abbr: "BB" },
    { src: "floor_exercise", key: "floor", label: "Floor", abbr: "FX" }
  ];
  var BOARDS = [{ key: "full", label: "Full" }, { key: "aa", label: "All-Around" }].concat(EVENTS.map(function (e) { return { key: e.key, label: e.label }; }));
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var STAR_PTS = [[12, 1.8], [14.94, 8.26], [21.82, 9.27], [16.86, 14.06], [18.04, 20.91], [12, 17.7], [5.96, 20.91], [7.14, 14.06], [2.18, 9.27], [9.06, 8.26]];

  // ---------- Color themes: D1 Signature + college color combos ----------
  function hx(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function toHex(c) { return "#" + c.map(function (v) { v = Math.round(Math.min(255, Math.max(0, v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function mix(a, b, t) { var A = hx(a), B = hx(b); return toHex([0, 1, 2].map(function (i) { return A[i] + (B[i] - A[i]) * t; })); }
  function lumOf(c) { var v = hx(c).map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function contrast(a, b) { var x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rgba(c, a) { return "rgba(" + hx(c).join(",") + "," + a + ")"; }

  // Dark card: deep primary background, white text, secondary color for ranks, stars and pills.
  function collegeDark(key, name, primary, secondary, o) {
    o = o || {};
    var bgB = mix(primary, "#ffffff", 0) , deep = mix(primary, "#000000", 0.22);
    // keep the background dark enough for white text
    var bgA = primary; while (contrast(bgA, "#ffffff") < 7) bgA = mix(bgA, "#000000", 0.08);
    deep = mix(bgA, "#000000", 0.3);
    var acc = o.accent || secondary;
    while (contrast(acc, bgA) < 2.6) acc = mix(acc, "#ffffff", 0.12);
    var accText = acc;
    while (contrast(accText, bgA) < 3.6) accText = mix(accText, "#ffffff", 0.1);
    var onAcc = contrast(acc, primary) >= contrast(acc, "#ffffff") ? primary : "#ffffff";
    if (contrast(acc, onAcc) < 3.5) onAcc = contrast(acc, "#0f1a14") > contrast(acc, "#ffffff") ? "#0f1a14" : "#ffffff";
    return {
      key: key, name: name, sw: [primary, secondary], light: false,
      accent: acc, accentText: accText, onAccent: onAcc, second: acc, onSecond: onAcc,
      kicker: acc, onKicker: onAcc, ink: "#ffffff", ink2: "rgba(255,255,255,.86)",
      panel: "rgba(255,255,255,.09)", panelLine: acc, cell: "rgba(255,255,255,.06)", cellLine: rgba(acc, .55),
      chip: "rgba(255,255,255,.13)", chipLine: "rgba(255,255,255,.30)", chipInk: "#ffffff", starEmpty: "rgba(255,255,255,.10)",
      wordmark: "#ffffff", sub: accText, hair: "rgba(255,255,255,.24)", overlay: hx(deep), bgA: bgA, bgB: deep
    };
  }
  // Light card: white / cream background, deep primary text, primary for ranks and stars, secondary details.
  function collegeLight(key, name, primary, secondary, o) {
    o = o || {};
    var bg = o.bg || "#ffffff";
    var ink = primary; while (contrast(ink, bg) < 7) ink = mix(ink, "#000000", 0.1);
    var acc = primary; while (contrast(acc, bg) < 3.4) acc = mix(acc, "#000000", 0.08);
    var sec = secondary;
    var detail = sec; while (contrast(detail, bg) < 3.2) detail = mix(detail, "#000000", 0.1);
    var pillBg = sec, onPill = contrast(sec, ink) >= 4.5 ? ink : (contrast(sec, "#ffffff") >= 4.5 ? "#ffffff" : mix(ink, "#000000", 0.3));
    if (contrast(pillBg, bg) < 1.25) pillBg = mix(sec, ink, 0.12);
    var photoAcc = o.photoAccent || secondary;
    var ov = hx(mix(primary, "#000000", 0.35));
    while (contrast(photoAcc, toHex(ov)) < 3.2) photoAcc = mix(photoAcc, "#ffffff", 0.12);
    return {
      key: key, name: name, sw: [primary, secondary], light: true,
      accent: acc, accentText: acc, onAccent: contrast(acc, "#ffffff") >= 3.2 ? "#ffffff" : ink,
      second: pillBg, onSecond: onPill, kicker: ink, onKicker: "#ffffff",
      ink: ink, ink2: mix(ink, bg, 0.15), panel: mix(acc, bg, 0.93), panelLine: acc,
      cell: mix(detail, bg, 0.96), cellLine: detail, chip: mix(detail, bg, 0.88), chipLine: mix(detail, bg, 0.6), chipInk: ink,
      starEmpty: "#ffffff", wordmark: acc, sub: detail, hair: mix(acc, bg, 0.7), overlay: ov, bgA: bg, bgB: bg,
      photoAccent: photoAcc
    };
  }
  var D1_THEME = { key: "d1", name: "D1 Signature", sw: ["#ff4f7b", "#2e9e5b"], light: true,
      accent: "#ff4f7b", accentText: "#ff4f7b", onAccent: "#ffffff", second: "#2e9e5b", onSecond: "#ffffff",
      kicker: "#236b43", onKicker: "#ffffff", ink: "#1f5c3a", ink2: "#236b43", panel: "#fff0f4", panelLine: "#ff4f7b",
      cell: "#fbfefc", cellLine: "#2e9e5b", chip: "#edf8f1", chipLine: "#bfe3cd", chipInk: "#1f5c3a", starEmpty: "#ffffff",
      wordmark: "#ff4f7b", sub: "#2e9e5b", hair: "#f6c4d1", overlay: [31, 92, 58], bgA: "#ffffff", bgB: "#ffffff" };
  var THEMES = [
    D1_THEME,
    collegeDark("crimson-cream", "Crimson & Cream", "#841617", "#fdf9d8"),
    collegeDark("crimson-white", "Crimson & White", "#9e1b32", "#ffffff"),
    collegeDark("purple-gold", "Purple & Gold", "#4f2683", "#fdd023"),
    collegeDark("blue-orange", "Blue & Orange", "#0021a5", "#fa4616", { accent: "#ff7a33" }),
    collegeDark("maize-blue", "Maize & Blue", "#00274c", "#ffcb05"),
    collegeDark("ucla", "UCLA Blue & Gold", "#2774ae", "#ffd100"),
    collegeDark("navy-gold", "Navy & Gold", "#13294b", "#e8b923"),
    collegeDark("navy-orange", "Navy & Orange", "#0c2340", "#f26522", { accent: "#ff8a3d" }),
    collegeDark("orange-purple", "Orange & Purple", "#522d80", "#f66733", { accent: "#ff8a4c" }),
    collegeDark("cardinal-gold", "Cardinal & Gold", "#8c1515", "#d2c295"),
    collegeDark("maroon-gold", "Maroon & Gold", "#7a0019", "#ffcc33"),
    collegeDark("scarlet-gray", "Scarlet & Gray", "#ba0c2f", "#d0d3d4"),
    collegeDark("garnet-gold", "Garnet & Gold", "#73000a", "#ceb888"),
    collegeLight("carolina", "Carolina Blue & White", "#13294b", "#7bafd4", { photoAccent: "#9cc6e6" }),
    collegeDark("royal-white", "Royal & White", "#0033a0", "#ffffff"),
    collegeDark("green-white", "Green & White", "#18453b", "#ffffff"),
    collegeDark("red-white", "Red & White", "#c8102e", "#ffffff"),
    collegeDark("red-charcoal", "Red & Charcoal", "#ba0c2f", "#c8cacc", { accent: "#ffffff" }),
    collegeDark("orange-charcoal", "Orange & Charcoal", "#3d3d3d", "#dc4405", { accent: "#ff7a33" }),
    collegeDark("gold-charcoal", "Gold & Charcoal", "#2f2f2f", "#f1b82d"),
    collegeLight("burnt-orange", "Burnt Orange & White", "#bf5700", "#ffffff", { photoAccent: "#ffb36b" }),
    collegeDark("green-gold", "Green & Gold", "#115740", "#c9973f", { accent: "#e0b75a" })
  ];
  var THEME_BY_KEY = {}; THEMES.forEach(function (t) { THEME_BY_KEY[t.key] = t; });

  // All 61 NCAA D1 women's gymnastics programs (same list as the College Camps / College Tickets pages) -> color combo.
  var SCHOOLS = [
    ["Air Force", "royal-white"], ["Alabama", "crimson-white"], ["Alaska Anchorage", "green-gold"], ["Arizona", "navy-orange"],
    ["Arizona State", "maroon-gold"], ["Arkansas", "red-white"], ["Auburn", "navy-orange"], ["Ball State", "red-white"],
    ["Boise State", "blue-orange"], ["Bowling Green", "orange-charcoal"], ["Brown", "red-charcoal"], ["BYU", "royal-white"],
    ["California", "navy-gold"], ["Central Michigan", "maroon-gold"], ["Clemson", "orange-purple"], ["Cornell", "red-white"],
    ["Denver", "crimson-cream"], ["Eastern Michigan", "green-white"], ["Florida", "blue-orange"], ["George Washington", "navy-gold"],
    ["Georgia", "red-charcoal"], ["Illinois", "navy-orange"], ["Illinois State", "red-white"], ["Iowa", "gold-charcoal"],
    ["Kent State", "navy-gold"], ["Kentucky", "royal-white"], ["LIU", "royal-white"], ["LSU", "purple-gold"],
    ["Maryland", "red-white"], ["Michigan", "maize-blue"], ["Michigan State", "green-white"], ["Minnesota", "maroon-gold"],
    ["Missouri", "gold-charcoal"], ["NC State", "red-white"], ["Nebraska", "scarlet-gray"], ["New Hampshire", "royal-white"],
    ["North Carolina", "carolina"], ["Northern Illinois", "red-charcoal"], ["Ohio State", "scarlet-gray"], ["Oklahoma", "crimson-cream"],
    ["Oregon State", "orange-charcoal"], ["Penn", "red-charcoal"], ["Penn State", "navy-gold"], ["Pitt", "navy-gold"],
    ["Rutgers", "scarlet-gray"], ["Sacramento State", "green-gold"], ["San Jose State", "royal-white"], ["SEMO", "red-charcoal"],
    ["Southern Utah", "red-white"], ["Stanford", "cardinal-gold"], ["Temple", "red-white"], ["Towson", "gold-charcoal"],
    ["UC Davis", "navy-gold"], ["UCLA", "ucla"], ["Utah", "red-white"], ["Utah State", "navy-gold"],
    ["Washington", "purple-gold"], ["West Virginia", "navy-gold"], ["Western Michigan", "gold-charcoal"], ["William & Mary", "green-gold"],
    ["Yale", "royal-white"]
  ];

  // ---------- Small helpers ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function slug(s) { return norm(s).replace(/ /g, "-") || "athlete"; }
  function fmtInt(n) { return Number(n).toLocaleString("en-US"); }
  function initials(name) { var p = String(name || "").trim().split(/\s+/); return ((p[0] || "")[0] || "").toUpperCase() + ((p.length > 1 ? p[p.length - 1][0] : "") || "").toUpperCase(); }
  function starNumber(v) { if (v === "NR" || v == null || v === "") return null; var n = Math.round(Number(v) * 2) / 2; if (!isFinite(n) || n <= 0) return null; return Math.min(5, n); }
  function starWord(v) { var n = starNumber(v); return n === null ? "not ranked" : n + (n === 1 ? " star" : " stars"); }
  function formatDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "")); return m && MONTHS[+m[2] - 1] ? MONTHS[+m[2] - 1] + " " + (+m[3]) + ", " + m[1] : String(v || ""); }
  function seasonLabel(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "")), now = new Date();
    var y = m ? +m[1] : now.getFullYear(), mo = m ? +m[2] : now.getMonth() + 1, s = mo >= 8 ? y : y - 1;
    return s + "\u2013" + String(s + 1).slice(2);
  }
  // Top X%: shown only inside the Top 10% (same rule as the live story card).
  function topPercent(rank, total) {
    if (!rank || !total || rank > total) return null;
    var pct = rank / total * 100;
    if (pct > 10) return null;
    if (pct <= 1) return "Top 1%";
    if (pct < 10) return "Top " + (Math.ceil(pct * 10) / 10).toString().replace(/\.0$/, "") + "%";
    return "Top " + Math.ceil(pct) + "%";
  }
  var CT_FMT = null;
  function fmtCT(iso) {
    try {
      CT_FMT = CT_FMT || new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
      return CT_FMT.format(new Date(iso)) + " CT";
    } catch (e) { return String(iso); }
  }
  function randCode() { var a = new Uint32Array(1); crypto.getRandomValues(a); return "D1-" + String(1000 + (a[0] % 9000)); }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || "").trim()); }
  function cleanHandle(s) { return String(s || "").trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, ""); }
  function validHandle(s) { return /^[A-Za-z0-9._]{1,30}$/.test(s); }

  var toastTimer = 0;
  function toast(msg) {
    var t = $("pp-toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = el("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) { /* ignore */ } ta.remove();
  }
  // Downscale an image file to a JPEG data URL so it fits in localStorage.
  function fileToDataUrl(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error("read failed")); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("not an image")); };
        img.onload = function () {
          var s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
          var cx = c.getContext("2d"); cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", quality || 0.85));
        };
        img.src = String(fr.result);
      };
      fr.readAsDataURL(file);
    });
  }
  function loadImage(src) {
    return new Promise(function (resolve) { var i = new Image(); i.onload = function () { resolve(i); }; i.onerror = function () { resolve(null); }; i.src = src; });
  }

  // ---------- Data: live rankings index ----------
  var DATA = null, ALL = [], BY_ID = {};
  function sectionFor(d, key) { return key === "sr" ? d.senior_elite : key === "jr" ? d.junior_elite : key === "9" ? d.level9 : d; }
  function pick(list, name, cs) {
    var same = (list || []).filter(function (a) { return a.name === name; });
    if (same.length > 1) same = same.filter(function (a) { return (a.cs || "") === (cs || ""); });
    if (same.length === 1) return { row: same[0], unknown: false };
    return { row: null, unknown: same.length > 1 };
  }
  function buildIndex(d) {
    var out = [], ids = {};
    LEVELS.forEach(function (L) {
      var src = sectionFor(d, L.key);
      if (!src || !src.athletes) return;
      var aaList = src.athletes, aaTotal = aaList.filter(function (a) { return a.rank != null; }).length;
      var boards = {}, totals = {};
      EVENTS.forEach(function (e) {
        var list = (src.event_boards && src.event_boards[e.src]) || [];
        boards[e.key] = list; totals[e.key] = list.filter(function (a) { return a.rank != null; }).length;
      });
      function make(name, cs, aaRow) {
        var base = L.key + "-" + slug(name), id = base, n = 2;
        while (ids[id]) id = base + "-" + (n++);
        ids[id] = 1;
        var p = {
          id: id, name: name, n: norm(name), level: L.key, cs: cs === "C" || cs === "S" ? cs : "",
          aa: { rank: aaRow && aaRow.rank != null ? aaRow.rank : null, stars: aaRow ? aaRow.stars : "NR", total: aaTotal },
          events: EVENTS.map(function (e) {
            var pk = pick(boards[e.key], name, cs);
            return { key: e.key, label: e.label, abbr: e.abbr, rank: pk.row && pk.row.rank != null ? pk.row.rank : null, stars: pk.row ? pk.row.stars : "NR", total: totals[e.key], unknown: pk.unknown };
          })
        };
        out.push(p); return p;
      }
      var seen = {};
      aaList.forEach(function (a) { seen[a.name + "|" + (a.cs || "")] = 1; make(a.name, a.cs, a); });
      // Gymnasts who appear only on an event board (no all-around yet).
      EVENTS.forEach(function (e) {
        boards[e.key].forEach(function (a) {
          var k = a.name + "|" + (a.cs || "");
          if (!seen[k]) { seen[k] = 1; make(a.name, a.cs, null); }
        });
      });
    });
    return out;
  }
  function boardRow(p, key) {
    if (key === "aa") return { key: "aa", label: "All-Around", abbr: "AA", rank: p.aa.rank, stars: p.aa.stars, total: p.aa.total };
    for (var i = 0; i < p.events.length; i++) if (p.events[i].key === key) return p.events[i];
    return null;
  }
  function bestBoard(p) {
    if (p.aa.rank != null) return "aa";
    var best = null, bp = 2;
    p.events.forEach(function (e) { if (e.rank != null && e.rank / e.total < bp) { bp = e.rank / e.total; best = e.key; } });
    return best || "aa";
  }
  function levelOf(p) { return LEVEL_BY_KEY[p.level] || LEVEL_BY_KEY["10"]; }
  function rankSummary(p) {
    if (p.aa.rank != null) return "AA #" + p.aa.rank;
    var b = bestBoard(p), r = boardRow(p, b);
    return r && r.rank != null ? r.label + " #" + r.rank : "Not ranked";
  }
  function search(q) {
    var nq = norm(q);
    if (!nq) return [];
    var starts = [], has = [];
    for (var i = 0; i < ALL.length; i++) {
      var p = ALL[i];
      if (p.n.indexOf(nq) === 0 || p.n.indexOf(" " + nq) !== -1) starts.push(p);
      else if (p.n.indexOf(nq) !== -1) has.push(p);
    }
    var order = { sr: 0, jr: 1, "10": 2, "9": 3 };
    function cmp(a, b) {
      var ra = a.aa.rank == null ? 1e6 : a.aa.rank, rb = b.aa.rank == null ? 1e6 : b.aa.rank;
      return ra - rb || order[a.level] - order[b.level];
    }
    return starts.sort(cmp).concat(has.sort(cmp)).slice(0, 8);
  }
  function findByName(name, level) {
    for (var i = 0; i < ALL.length; i++) if (ALL[i].name === name && (!level || ALL[i].level === level)) return ALL[i];
    return null;
  }

  // ---------- Storage ----------
  var store = { claims: [] };
  function loadStore() {
    try { var s = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); if (s && Array.isArray(s.claims)) store = s; } catch (e) { /* ignore */ }
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); return true; }
    catch (e) {
      // Out of space (big photos): drop the oldest photos and try again.
      for (var i = 0; i < store.claims.length; i++) {
        var c = store.claims[i];
        if (c.profile && c.profile.photo) { c.profile.photo = ""; try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); toast("Saved (older photos removed to make room)"); return true; } catch (e2) { /* keep going */ } }
        if (c.shot) { c.shot = ""; }
      }
      toast("Couldn't save — browser storage is full");
      return false;
    }
  }
  function seedSamples() {
    if (store.seeded) return;
    var l10 = ALL.filter(function (p) { return p.level === "10" && p.aa.rank === 37; })[0] || ALL.filter(function (p) { return p.level === "10" && p.aa.rank != null; })[30];
    var l9 = ALL.filter(function (p) { return p.level === "9" && p.aa.rank === 12; })[0] || ALL.filter(function (p) { return p.level === "9" && p.aa.rank != null; })[10];
    var now = Date.now();
    function first(p) { return norm(p.name).split(" ")[0]; }
    function last(p) { var s = norm(p.name).split(" "); return s[s.length - 1]; }
    if (l10) store.claims.push({
      id: "sample-1", sample: true, athleteId: l10.id, name: l10.name, level: l10.level, status: "pending",
      method: "ig", handle: first(l10) + "." + last(l10) + "2028", code: "D1-4829", email: "mom.sample@example.com",
      submittedAt: new Date(now - 2 * 3600e3 - 14 * 60e3).toISOString(),
      profile: { grad: "2028", club: "Sample Gymnastics Club", state: "OH", gpa: "3.92", height: "5'1\"", ig: first(l10) + "." + last(l10) + "2028", video: "", bio: "Powerful vaulter and all-arounder. Loves beam and big skills. (sample)", photo: "", college: "" }
    });
    if (l9) store.claims.push({
      id: "sample-2", sample: true, athleteId: l9.id, name: l9.name, level: l9.level, status: "pending",
      method: "usag", usag: "2318840", coach: "headcoach.sample@example.com", email: "parent.sample@example.com",
      submittedAt: new Date(now - 26 * 3600e3 - 41 * 60e3).toISOString(),
      profile: { grad: "2030", club: "Sample Academy of Gymnastics", state: "UT", gpa: "4.0", height: "4'11\"", ig: "", video: "", bio: "Level 9 standout chasing Level 10 next season. (sample)", photo: "", college: "" }
    });
    store.seeded = true; saveStore();
  }
  function claimFor(athleteId) {
    var list = store.claims.filter(function (c) { return c.athleteId === athleteId && c.status !== "rejected"; });
    if (!list.length) return null;
    list.sort(function (a, b) {
      var sa = a.status === "approved" ? 1 : 0, sb = b.status === "approved" ? 1 : 0;
      return sb - sa || String(b.submittedAt).localeCompare(String(a.submittedAt));
    });
    return list[0];
  }
  function pendingCount() { return store.claims.filter(function (c) { return c.status === "pending"; }).length; }
  function updateAdminCount() { var n = pendingCount(), b = $("admin-count"); b.textContent = String(n); b.hidden = n === 0; }

  // ---------- Stars (HTML, vector half-stars) ----------
  var starUid = 0;
  function starsHtml(value, label) {
    var n = starNumber(value), out = '<span class="pp-stars" role="img" aria-label="' + esc(label || starWord(value)) + '">';
    var d = "M" + STAR_PTS.map(function (p) { return p[0] + " " + p[1]; }).join(" L") + " Z";
    for (var i = 1; i <= 5; i++) {
      var f = n !== null && n >= i ? 1 : n !== null && n >= i - 0.5 ? 0.5 : 0, id = "ppst" + (++starUid);
      out += '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="' + id + '"><rect x="0" y="0" width="' + (24 * f) + '" height="24"/></clipPath></defs>' +
        '<path d="' + d + '" fill="#ffffff"/>' + (f ? '<path d="' + d + '" fill="#ff4f7b" clip-path="url(#' + id + ')"/>' : "") +
        '<path d="' + d + '" fill="none" stroke="#ff4f7b" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    }
    return out + "</span>";
  }
  function avatarHtml(name, photo) {
    return photo ? '<img src="' + esc(photo) + '" alt="">' : esc(initials(name));
  }
  function levelPill(p) { return '<span class="pp-lvl">' + esc(levelOf(p).label) + "</span>"; }
  function csPill(cs) { return cs === "S" ? '<span class="pp-cs pp-cs-S">Signed</span>' : cs === "C" ? '<span class="pp-cs pp-cs-C">Verbally Committed</span>' : ""; }

  // ---------- Athlete picker (shared by Profile, Claim and Studio) ----------
  var pickerUid = 0;
  function createPicker(host, opts) {
    var uid = "pk" + (++pickerUid);
    host.innerHTML = '<label class="pp-sr" for="' + uid + '" style="position:absolute;left:-9999px">Search any gymnast</label>' +
      '<input class="pp-search" id="' + uid + '" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="' + uid + '-list" aria-autocomplete="list" placeholder="' + esc(opts.placeholder || "Search any gymnast — Elite, Level 10 or Level 9") + '">' +
      '<ul class="pp-results" id="' + uid + '-list" role="listbox" hidden></ul>';
    var input = host.querySelector("input"), list = host.querySelector("ul"), items = [], active = -1;
    function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); active = -1; }
    function choose(p) { input.value = p.name; close(); opts.onSelect(p); }
    function paint() {
      [].forEach.call(list.children, function (li, i) { li.setAttribute("aria-selected", i === active ? "true" : "false"); });
    }
    function update() {
      items = search(input.value);
      list.innerHTML = "";
      if (!norm(input.value)) { close(); return; }
      if (!items.length) { list.innerHTML = '<li class="pp-empty">No gymnast found</li>'; }
      items.forEach(function (p, i) {
        var li = el("li"); li.setAttribute("role", "option"); li.id = uid + "-o" + i;
        li.innerHTML = '<span class="pp-r-name">' + esc(p.name) + "</span>" + levelPill(p) + '<span class="pp-r-meta">' + esc(rankSummary(p)) + "</span>";
        li.addEventListener("mousedown", function (e) { e.preventDefault(); });
        li.addEventListener("click", function () { choose(p); });
        list.appendChild(li);
      });
      list.hidden = false; input.setAttribute("aria-expanded", "true"); active = items.length ? 0 : -1; paint();
    }
    input.addEventListener("input", update);
    input.addEventListener("focus", function () { var c = opts.current && opts.current(); if (norm(input.value) && (!c || input.value !== c.name)) update(); else if (input.value) input.select(); });
    input.addEventListener("blur", function () { setTimeout(close, 120); });
    input.addEventListener("keydown", function (e) {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { active = Math.min(items.length - 1, active + 1); paint(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { active = Math.max(0, active - 1); paint(); e.preventDefault(); }
      else if (e.key === "Enter") { if (items[active]) { choose(items[active]); e.preventDefault(); } }
      else if (e.key === "Escape") close();
    });
    return { set: function (p) { input.value = p ? p.name : ""; close(); }, input: input };
  }

  // ---------- State ----------
  var state = { tab: "profile", profileId: null, claimAthlete: null, method: "ig", code: "", claimPhoto: "", claimShot: "",
    studio: { id: null, type: "photo", board: "full", theme: "d1", school: "", sample: true, zoom: 100, posy: 50, posx: 50, status: "C", college: "", classYear: "2028", commitPhoto: false } };
  var pickers = {};

  // ---------- Tabs ----------
  var TABS = ["profile", "claim", "studio", "admin"];
  function showTab(name, push) {
    if (TABS.indexOf(name) === -1) name = "profile";
    state.tab = name;
    TABS.forEach(function (t) {
      var b = $("tab-" + t), p = $("panel-" + t), on = t === name;
      b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; p.hidden = !on;
    });
    if (name === "profile") renderProfile();
    if (name === "admin") renderAdmin();
    if (name === "studio") { renderStudioControls(); scheduleRender(); }
    if (push !== false && history.replaceState) history.replaceState(null, "", "#" + name);
    window.scrollTo(0, 0);
  }
  function initTabs() {
    TABS.forEach(function (t, i) {
      var b = $("tab-" + t);
      b.addEventListener("click", function () { showTab(t); });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        var n = TABS[(i + d + TABS.length) % TABS.length]; showTab(n); $("tab-" + n).focus(); e.preventDefault();
      });
    });
  }

  // ---------- Tab 1: Recruit Profile ----------
  var SAMPLE_PROFILE = { grad: "2028", club: "Sample Gymnastics Club", state: "TX", gpa: "3.9", height: "5'2\"", ig: "", video: "", bio: "", photo: "", college: "" };
  function setProfileAthlete(p) {
    if (!p) return;
    state.profileId = p.id;
    if (pickers.profile) pickers.profile.set(p);
    state.studio.id = p.id;
    if (pickers.studio) pickers.studio.set(p);
    if (state.tab === "profile") renderProfile();
  }
  function rankCellHtml(r) {
    var has = r.rank != null, tp = has ? topPercent(r.rank, r.total) : null;
    return '<div class="pp-rk-cell"><div class="pp-rk-top"><span class="pp-rk-ev">' + esc(r.label.toUpperCase()) + "</span>" + (tp ? '<span class="pp-top">' + esc(tp.toUpperCase()) + "</span>" : "") + "</div>" +
      '<div class="pp-rk-num' + (has ? "" : " is-nr") + '">' + (has ? "#" + r.rank : r.unknown ? "\u2014" : "NR") + "</div>" +
      (has ? starsHtml(r.stars) + '<div class="pp-of">of ' + fmtInt(r.total) + " ranked</div>" : '<div class="pp-of">' + (r.unknown ? "Not available" : "No score") + "</div>") + "</div>";
  }
  function rankingsHtml(p) {
    var aa = p.aa, has = aa.rank != null, tp = has ? topPercent(aa.rank, aa.total) : null;
    var hero = '<div class="pp-rk-hero"><span class="pp-rk-label">ALL-AROUND · NATIONAL RANKING</span>' +
      '<span class="pp-rk-num' + (has ? "" : " is-nr") + '">' + (has ? "#" + aa.rank : "Not Ranked") + "</span>" +
      '<span class="pp-rk-side">' + (has ? starsHtml(aa.stars) + '<span>' + (tp ? '<span class="pp-top">' + esc(tp.toUpperCase()) + "</span> " : "") + '<span class="pp-of">of ' + fmtInt(aa.total) + " ranked</span></span>" : '<span class="pp-of">Complete a four-event all-around to be ranked</span>') + "</span></div>";
    return hero + '<div class="pp-rk-grid">' + p.events.map(rankCellHtml).join("") + "</div>";
  }
  function ytLabel(url) {
    if (/youtu\.?be/i.test(url)) return ["YT", "YouTube highlight", "#ff4f7b"];
    if (/hudl/i.test(url)) return ["HU", "Hudl highlight", "#2e9e5b"];
    return ["\u25B6", "Meet highlight video", "#236b43"];
  }
  function safeUrl(u) { u = String(u || "").trim(); if (!u) return ""; if (!/^https?:\/\//i.test(u)) u = "https://" + u; try { var x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch (e) { return ""; } }
  function renderProfile() {
    var host = $("profile-view"), p = BY_ID[state.profileId];
    if (!p) { host.innerHTML = ""; return; }
    var claim = claimFor(p.id), d = claim ? claim.profile : SAMPLE_PROFILE, isSample = !claim;
    var badge = !claim || claim.status === "approved"
      ? '<span class="pp-verified"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Verified Profile</span>'
      : '<span class="pp-verified pp-pending">Verification pending</span>';
    var lv = levelOf(p), slugTxt = slug(p.name);
    var facts = [["Class", d.grad || "\u2014"], ["Club", d.club || "\u2014"], ["State", d.state || "\u2014"], ["GPA", d.gpa || "\u2014"], ["Height", d.height || "\u2014"], ["Level", lv.short]];
    if (d.college) facts.push(["College", d.college]);
    var ig = cleanHandle(d.ig), vid = safeUrl(d.video), links = "";
    if (ig && validHandle(ig)) links += '<a class="pp-link" href="https://www.instagram.com/' + esc(ig) + '/" target="_blank" rel="noopener"><span class="pp-link-ic" style="background:linear-gradient(135deg,#ff4f7b,#2e9e5b)">IG</span><span class="pp-link-txt">@' + esc(ig) + "<small>Instagram</small></span></a>";
    else links += '<span class="pp-link is-sample"><span class="pp-link-ic" style="background:linear-gradient(135deg,#ff4f7b,#2e9e5b)">IG</span><span class="pp-link-txt">@herhandle_' + esc(d.grad || "2028") + "<small>Instagram · sample until claimed</small></span></span>";
    if (vid) { var y = ytLabel(vid); links += '<a class="pp-link" href="' + esc(vid) + '" target="_blank" rel="noopener"><span class="pp-link-ic" style="background:' + y[2] + '">' + y[0] + '</span><span class="pp-link-txt">' + y[1] + "<small>" + esc(vid.replace(/^https?:\/\//, "")) + "</small></span></a>"; }
    else {
      links += '<span class="pp-link is-sample"><span class="pp-link-ic" style="background:#ff4f7b">YT</span><span class="pp-link-txt">YouTube highlight reel<small>Sample link until claimed</small></span></span>' +
        '<span class="pp-link is-sample"><span class="pp-link-ic" style="background:#2e9e5b">HU</span><span class="pp-link-txt">Hudl / meet highlights<small>Sample link until claimed</small></span></span>';
    }
    var bio = d.bio || (isSample ? "Sample bio: a hard-working all-arounder who loves competing beam and floor. Families write her own recruiting bio when they claim this page." : "");
    host.innerHTML =
      '<article class="pp-profile">' +
        '<div class="pp-cover" aria-hidden="true"></div>' +
        '<div class="pp-p-head">' +
          '<div class="pp-avatar">' + avatarHtml(p.name, d.photo) + "</div>" +
          '<div class="pp-p-badges">' + badge + (isSample ? '<span class="pp-sample-tag">SAMPLE</span>' : "") + "</div>" +
          '<h2 class="pp-p-name">' + esc(p.name) + "</h2>" +
          '<div class="pp-p-sub">' + levelPill(p) + csPill(p.cs) + '<span class="pp-cs pp-cs-C" style="border-color:#2e9e5b">Class of ' + esc(d.grad || "\u2014") + "</span></div>" +
          (isSample ? '<p class="pp-sample-note">Profile details below are sample data until her family claims this page. Rankings are live.</p>' :
            claim.status === "pending" ? '<p class="pp-sample-note">Claimed by her family · waiting for your approval in the Admin Queue. Rankings are live.</p>' : "") +
        "</div>" +
        '<dl class="pp-facts">' + facts.map(function (f) { return '<div class="pp-fact"><dt>' + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("") + "</dl>" +
        '<div class="pp-sec"><h3 class="pp-sec-title">Live National Rankings</h3>' + rankingsHtml(p) + "</div>" +
        '<div class="pp-sec"><div class="pp-p-actions">' +
          '<button type="button" class="pp-btn pp-btn-pink" id="pf-studio">Open in Pro Story Studio</button>' +
          '<button type="button" class="pp-btn pp-btn-ghost" id="pf-copy">Copy Recruiting Link</button>' +
        "</div></div>" +
        '<div class="pp-sec"><h3 class="pp-sec-title">Highlight Videos &amp; Socials</h3><div class="pp-links">' + links + "</div>" +
          (bio ? '<p class="pp-bio">' + esc(bio) + "</p>" : "") + "</div>" +
        '<div class="pp-report">Is this your athlete? <button type="button" id="pf-report">Report an unauthorized claim</button></div>' +
      "</article>";
    $("pf-studio").addEventListener("click", function () { state.studio.id = p.id; pickers.studio.set(p); showTab("studio"); });
    $("pf-copy").addEventListener("click", function () {
      copyText("https://d1gymrecruits.com/athlete/" + slugTxt).then(function () { toast("Copied d1gymrecruits.com/athlete/" + slugTxt + " (sample link)"); });
    });
    $("pf-report").addEventListener("click", openReport);
  }
  function initQuickPicks() {
    var host = $("profile-quick");
    var picks = [["Level 10", findByName("Saylor Starkey", "10") || ALL.filter(function (p) { return p.level === "10"; })[0]],
      ["Level 9", findByName("Ellie Shows", "9") || ALL.filter(function (p) { return p.level === "9"; })[0]],
      ["Sr Elite", findByName("Hezly Rivera", "sr") || ALL.filter(function (p) { return p.level === "sr"; })[0]],
      ["#1 L10", ALL.filter(function (p) { return p.level === "10" && p.aa.rank === 1; })[0]]];
    picks.forEach(function (pk) {
      if (!pk[1]) return;
      var b = el("button", "pp-chip"); b.type = "button"; b.innerHTML = "<b>" + esc(pk[0]) + "</b>" + esc(pk[1].name);
      b.addEventListener("click", function () { setProfileAthlete(pk[1]); });
      host.appendChild(b);
    });
  }
  function openReport() {
    var d = $("report-dialog");
    $("report-step1").hidden = false; $("report-step2").hidden = true;
    $("report-name").value = ""; $("report-email").value = "";
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  function initReport() {
    var d = $("report-dialog");
    $("report-cancel").addEventListener("click", function () { d.close(); });
    $("report-send").addEventListener("click", function () { $("report-step1").hidden = true; $("report-step2").hidden = false; });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  }

  // ---------- Tab 2: Claim & Verify ----------
  function setClaimAthlete(p) {
    state.claimAthlete = p;
    var box = $("claim-selected");
    box.hidden = false;
    box.innerHTML = '<span class="pp-avatar" style="width:44px;height:44px;font-size:1rem;border-width:2px">' + avatarHtml(p.name, state.claimPhoto) + '</span><span class="pp-s-name">' + esc(p.name) +
      '<br><small style="font-weight:700;color:#3f7a5a">' + esc(levelOf(p).label + " · " + rankSummary(p)) + "</small></span>" + csPill(p.cs);
    ["step2", "step3"].forEach(function (s) { $(s).classList.remove("is-locked"); $(s).removeAttribute("aria-disabled"); });
    $("claim-submit").disabled = false;
    paintClaimAvatar();
  }
  function paintClaimAvatar() {
    var name = state.claimAthlete ? state.claimAthlete.name : "D1";
    $("claim-avatar").innerHTML = avatarHtml(name, state.claimPhoto);
  }
  function setMethod(m) {
    state.method = m;
    document.querySelectorAll("#step2 .pp-seg button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-method") === m ? "true" : "false"); });
    document.querySelectorAll("[data-method-panel]").forEach(function (pn) { pn.hidden = pn.getAttribute("data-method-panel") !== m; });
  }
  function claimError(msg) { var e = $("claim-error"); e.textContent = msg || ""; e.hidden = !msg; if (msg) e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  function resetClaimForm() {
    $("claim-form").reset();
    state.claimAthlete = null; state.code = ""; state.claimPhoto = ""; state.claimShot = "";
    pickers.claim.set(null);
    $("claim-selected").hidden = true; $("claim-codebox").hidden = true; $("claim-shot-preview").hidden = true;
    ["step2", "step3"].forEach(function (s) { $(s).classList.add("is-locked"); $(s).setAttribute("aria-disabled", "true"); });
    $("claim-submit").disabled = true; claimError(""); setMethod("ig"); paintClaimAvatar();
    $("claim-form").hidden = false; $("claim-success").hidden = true;
  }
  function initClaim() {
    pickers.claim = createPicker(document.querySelector('[data-picker="claim"]'), { placeholder: "Search her name", onSelect: setClaimAthlete, current: function () { return state.claimAthlete; } });
    document.querySelectorAll("#step2 .pp-seg button").forEach(function (b) { b.addEventListener("click", function () { setMethod(b.getAttribute("data-method")); }); });
    $("claim-getcode").addEventListener("click", function () {
      var h = cleanHandle($("claim-ig").value);
      if (!validHandle(h)) { claimError("Enter her Instagram handle first (letters, numbers, periods and underscores)."); return; }
      claimError(""); $("claim-ig").value = h;
      state.code = randCode();
      $("claim-code").textContent = state.code; $("claim-ig-echo").textContent = "@" + h; $("claim-codebox").hidden = false;
      $("claim-getcode").textContent = "Get a new code";
    });
    $("claim-ig").addEventListener("input", function () { var h = cleanHandle($("claim-ig").value); $("claim-ig-echo").textContent = h ? "@" + h : "her"; });
    $("claim-copycode").addEventListener("click", function () { copyText(state.code).then(function () { toast("Code " + state.code + " copied"); }); });
    $("claim-shot").addEventListener("change", function () {
      var f = this.files && this.files[0]; if (!f) return;
      fileToDataUrl(f, 520, 0.8).then(function (url) { state.claimShot = url; var i = $("claim-shot-preview"); i.src = url; i.hidden = false; }).catch(function () { toast("That file isn't an image"); });
    });
    $("claim-photo").addEventListener("change", function () {
      var f = this.files && this.files[0]; if (!f) return;
      fileToDataUrl(f, 480, 0.85).then(function (url) { state.claimPhoto = url; paintClaimAvatar(); if (state.claimAthlete) setClaimAthlete(state.claimAthlete); toast("Profile photo added"); }).catch(function () { toast("That file isn't an image"); });
    });
    $("claim-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var p = state.claimAthlete;
      if (!p) return claimError("Step 1: pick her name first.");
      if (!$("claim-guardian").checked) return claimError("Confirm you're the athlete (18+) or her parent / legal guardian.");
      var email = $("claim-email").value.trim();
      if (!validEmail(email)) return claimError("Enter a valid parent / athlete email.");
      var claim = { id: "c" + Date.now().toString(36), athleteId: p.id, name: p.name, level: p.level, status: "pending", method: state.method, email: email, submittedAt: new Date().toISOString() };
      if (state.method === "ig") {
        var h = cleanHandle($("claim-ig").value);
        if (!validHandle(h)) return claimError("Enter her gymnastics Instagram handle.");
        if (!state.code) return claimError("Tap \u201cGet my one-time code\u201d and DM it to @d1gymrecruits.");
        claim.handle = h; claim.code = state.code;
      } else {
        var usag = $("claim-usag").value.replace(/\D/g, ""), coach = $("claim-coach").value.trim();
        if (!(usag.length >= 5 && usag.length <= 10) && !validEmail(coach)) return claimError("Enter her USAG member number or her club coach's email.");
        if (usag) claim.usag = usag; if (validEmail(coach)) claim.coach = coach;
        if (state.claimShot) claim.shot = state.claimShot;
      }
      claim.profile = {
        grad: $("claim-grad").value, club: $("claim-club").value.trim(), state: $("claim-state").value.trim(), gpa: $("claim-gpa").value.trim(),
        height: $("claim-height").value.trim(), ig: cleanHandle($("claim-ig").value) || "", video: $("claim-video").value.trim(), bio: $("claim-bio").value.trim(),
        photo: state.claimPhoto || "", college: $("claim-college").value.trim()
      };
      claimError("");
      store.claims.push(claim); saveStore(); updateAdminCount();
      state.profileId = p.id; pickers.profile.set(p); state.studio.id = p.id; pickers.studio.set(p);
      $("claim-success-text").textContent = p.name + "'s claim is pending in your Admin Queue" + (claim.method === "ig" ? " (code " + claim.code + ")" : "") + ". Her customized profile is ready to preview now.";
      $("claim-form").hidden = true; $("claim-success").hidden = false; window.scrollTo(0, 0);
    });
    $("claim-view").addEventListener("click", function () { showTab("profile"); });
    $("claim-admin").addEventListener("click", function () { showTab("admin"); });
    $("claim-again").addEventListener("click", function () { resetClaimForm(); window.scrollTo(0, 0); });
  }

  // ---------- Tab 4: Admin Queue ----------
  var adminFilter = "pending";
  function renderAdmin() {
    var host = $("admin-list");
    var counts = { pending: 0, approved: 0, rejected: 0, all: store.claims.length };
    store.claims.forEach(function (c) { counts[c.status] = (counts[c.status] || 0) + 1; });
    document.querySelectorAll("#admin-filter button").forEach(function (b) {
      var f = b.getAttribute("data-filter");
      b.setAttribute("aria-pressed", f === adminFilter ? "true" : "false");
      b.textContent = f.charAt(0).toUpperCase() + f.slice(1) + " (" + (counts[f] || 0) + ")";
    });
    var list = store.claims.filter(function (c) { return adminFilter === "all" || c.status === adminFilter; })
      .sort(function (a, b) { return String(b.submittedAt).localeCompare(String(a.submittedAt)); });
    if (!list.length) { host.innerHTML = '<div class="pp-empty-box">No ' + (adminFilter === "all" ? "" : adminFilter + " ") + "claims right now.</div>"; return; }
    host.innerHTML = "";
    list.forEach(function (c) {
      var p = BY_ID[c.athleteId], lv = LEVEL_BY_KEY[c.level] || LEVEL_BY_KEY["10"];
      var method = c.method === "ig" ? "IG DM · @" + c.handle + " · Code " + c.code
        : "USAG / Coach" + (c.usag ? " · USAG #" + c.usag : "") + (c.coach ? " · Coach " + c.coach : "");
      var card = el("article", "pp-claim");
      card.innerHTML =
        '<div class="pp-claim-head"><span class="pp-avatar">' + avatarHtml(c.name, c.profile && c.profile.photo) + "</span>" +
          '<div style="min-width:0"><p class="pp-claim-name">' + esc(c.name) + "</p>" +
          '<div class="pp-claim-meta"><span class="pp-lvl">' + esc(lv.label) + "</span>" + (p ? '<span class="pp-lvl" style="background:#fff">' + esc(rankSummary(p)) + "</span>" : "") + (c.sample ? '<span class="pp-sample-tag">SAMPLE</span>' : "") + "</div></div>" +
          '<span class="pp-claim-status pp-st-' + c.status + '">' + esc(c.status) + "</span></div>" +
        "<dl><dt>Verify</dt><dd>" + esc(method) + "</dd><dt>Parent</dt><dd>" + esc(c.email) + "</dd>" +
          (c.profile && (c.profile.club || c.profile.state) ? "<dt>Club</dt><dd>" + esc([c.profile.club, c.profile.state].filter(Boolean).join(" · ")) + "</dd>" : "") +
          "<dt>Submitted</dt><dd>" + esc(fmtCT(c.submittedAt)) + "</dd>" +
          (c.decidedAt ? "<dt>" + (c.status === "approved" ? "Approved" : "Rejected") + "</dt><dd>" + esc(fmtCT(c.decidedAt)) + "</dd>" : "") + "</dl>" +
          (c.shot ? '<img class="pp-shot" style="margin:0 0 12px" src="' + esc(c.shot) + '" alt="Meet registration screenshot">' : "") +
        '<div class="pp-claim-actions"></div>';
      var act = card.querySelector(".pp-claim-actions");
      function btn(label, cls, fn) { var b = el("button", "pp-btn pp-btn-sm " + cls, label); b.type = "button"; b.addEventListener("click", fn); act.appendChild(b); }
      if (c.status === "pending") {
        btn("Approve", "pp-btn-deep", function () { decide(c, "approved"); toast("Approved \u2014 " + c.name + " now shows \u2713 Verified Profile"); });
        btn("Reject", "pp-btn-ghost", function () { decide(c, "rejected"); toast("Rejected \u2014 " + c.name + "'s claim was declined"); });
      } else {
        btn("View profile", "pp-btn-pink", function () { if (p) { setProfileAthlete(p); showTab("profile"); } });
        btn("Undo", "pp-btn-ghost", function () { decide(c, "pending"); toast("Moved back to Pending"); });
      }
      host.appendChild(card);
    });
  }
  function decide(c, status) {
    c.status = status; c.decidedAt = status === "pending" ? null : new Date().toISOString();
    saveStore(); updateAdminCount(); renderAdmin();
  }
  function initAdmin() {
    document.querySelectorAll("#admin-filter button").forEach(function (b) {
      b.addEventListener("click", function () { adminFilter = b.getAttribute("data-filter"); renderAdmin(); });
    });
    $("admin-reset").addEventListener("click", function () {
      if (!window.confirm("Reset all preview claims and approvals on this device?")) return;
      store = { claims: [] }; try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      seedSamples(); updateAdminCount(); renderAdmin(); toast("Preview data reset");
    });
  }

  // ---------- Tab 3: Pro Story Studio — canvas renderer ----------
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  function spacedWidth(ctx, text, sp) { var w = 0; for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + (i < text.length - 1 ? sp : 0); return w; }
  function spaced(ctx, text, x, y, sp, align) {
    var w = spacedWidth(ctx, text, sp), cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    ctx.textAlign = "left";
    for (var i = 0; i < text.length; i++) { ctx.fillText(text[i], cx, y); cx += ctx.measureText(text[i]).width + sp; }
    return w;
  }
  function fitFont(ctx, text, weight, family, max, min, maxWidth) {
    for (var s = max; s > min; s -= 2) { ctx.font = weight + " " + s + "px " + family; if (ctx.measureText(text).width <= maxWidth) return s; }
    ctx.font = weight + " " + min + "px " + family; return min;
  }
  function pill(ctx, text, x, y, h, o) {
    ctx.font = "800 " + o.size + "px " + BODY;
    var w = Math.round(spacedWidth(ctx, text, o.sp) + o.padX * 2);
    if (o.align === "center") x = x - w / 2;
    rrect(ctx, x, y, w, h, h / 2);
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
    if (o.stroke) { ctx.lineWidth = o.lw || 3; ctx.strokeStyle = o.stroke; ctx.stroke(); }
    ctx.fillStyle = o.color; ctx.textBaseline = "alphabetic";
    spaced(ctx, text, x + o.padX, y + h / 2 + o.size * 0.35, o.sp, "left");
    return w;
  }
  function pillWidth(ctx, text, size, sp, padX) { ctx.font = "800 " + size + "px " + BODY; return Math.round(spacedWidth(ctx, text, sp) + padX * 2); }
  function starPath(ctx, x, y, size) {
    var k = size / 24; ctx.beginPath();
    for (var i = 0; i < STAR_PTS.length; i++) { var px = x + STAR_PTS[i][0] * k, py = y + STAR_PTS[i][1] * k; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
  }
  function drawStars(ctx, x, y, size, gap, value, P) {
    var n = starNumber(value);
    for (var i = 1; i <= 5; i++) {
      var sx = x + (i - 1) * (size + gap);
      starPath(ctx, sx, y, size); ctx.fillStyle = P.starEmpty; ctx.fill();
      var f = n !== null && n >= i ? 1 : n !== null && n >= i - 0.5 ? 0.5 : 0;
      if (f) { ctx.save(); starPath(ctx, sx, y, size); ctx.clip(); ctx.fillStyle = P.accentText; ctx.fillRect(sx, y, size * f, size); ctx.restore(); }
      starPath(ctx, sx, y, size); ctx.lineWidth = Math.max(2, size * 0.075); ctx.lineJoin = "round"; ctx.strokeStyle = P.accentText; ctx.stroke();
    }
    return 5 * size + 4 * gap;
  }
  // Palette for drawing: the theme itself, or a photo-safe version of it (white text over the dark photo overlay).
  function palette(t, onPhoto) {
    if (!onPhoto) return t;
    var P = {}; for (var k in t) P[k] = t[k];
    P.ink = "#ffffff"; P.ink2 = "rgba(255,255,255,.88)"; P.panel = "rgba(255,255,255,.12)"; P.cell = "rgba(255,255,255,.10)";
    P.cellLine = "rgba(255,255,255,.40)"; P.chip = "rgba(255,255,255,.16)"; P.chipLine = "rgba(255,255,255,.36)"; P.chipInk = "#ffffff";
    P.starEmpty = "rgba(255,255,255,.14)"; P.hair = "rgba(255,255,255,.32)"; P.light = false;
    if (t.light) {
      P.sub = "#ffffff"; P.wordmark = "#ff4f7b"; P.kicker = "#ff4f7b"; P.onKicker = "#ffffff";
      if (t.photoAccent) {
        P.accentText = t.photoAccent; P.accent = t.photoAccent;
        P.onAccent = contrast(t.photoAccent, t.ink) >= 4.5 ? t.ink : "#ffffff";
        P.kicker = t.photoAccent; P.onKicker = P.onAccent;
      }
    }
    return P;
  }
  function seeded(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }

  function drawBackground(ctx, t) {
    if (t.light && t.key !== "d1") {
      // Light college combo: white card with soft primary / secondary corner tints.
      var p1 = t.sw[0], p2 = t.sw[1];
      ctx.fillStyle = t.bgA; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = mix(p2, "#ffffff", 0.72); ctx.beginPath(); ctx.moveTo(380, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 560); ctx.closePath(); ctx.fill();
      ctx.fillStyle = mix(p2, "#ffffff", 0.5); ctx.beginPath(); ctx.moveTo(720, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 250); ctx.closePath(); ctx.fill();
      ctx.fillStyle = mix(p1, "#ffffff", 0.9); ctx.beginPath(); ctx.moveTo(0, 1330); ctx.lineTo(0, H); ctx.lineTo(700, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = mix(p1, "#ffffff", 0.82); ctx.beginPath(); ctx.moveTo(0, 1700); ctx.lineTo(0, H); ctx.lineTo(300, H); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(p2, .45); ctx.beginPath(); ctx.moveTo(300, 0); ctx.lineTo(W, 640); ctx.stroke();
      ctx.strokeStyle = rgba(p1, .22); ctx.beginPath(); ctx.moveTo(0, 1250); ctx.lineTo(780, H); ctx.stroke();
      rrect(ctx, 44, 44, W - 88, H - 88, 40); ctx.lineWidth = 3; ctx.strokeStyle = mix(p2, "#ffffff", 0.35); ctx.stroke();
      rrect(ctx, 56, 56, W - 112, H - 112, 30); ctx.lineWidth = 2; ctx.strokeStyle = mix(p1, "#ffffff", 0.7); ctx.stroke();
      return;
    }
    if (t.light) {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff0f4"; ctx.beginPath(); ctx.moveTo(380, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 560); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffe3ea"; ctx.beginPath(); ctx.moveTo(720, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 250); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#edf8f1"; ctx.beginPath(); ctx.moveTo(0, 1330); ctx.lineTo(0, H); ctx.lineTo(700, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#dff2e7"; ctx.beginPath(); ctx.moveTo(0, 1700); ctx.lineTo(0, H); ctx.lineTo(300, H); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,79,123,.22)"; ctx.beginPath(); ctx.moveTo(300, 0); ctx.lineTo(W, 640); ctx.stroke();
      ctx.strokeStyle = "rgba(46,158,91,.22)"; ctx.beginPath(); ctx.moveTo(0, 1250); ctx.lineTo(780, H); ctx.stroke();
      rrect(ctx, 44, 44, W - 88, H - 88, 40); ctx.lineWidth = 3; ctx.strokeStyle = "#f6c4d1"; ctx.stroke();
      rrect(ctx, 56, 56, W - 112, H - 112, 30); ctx.lineWidth = 2; ctx.strokeStyle = "#bfe3cd"; ctx.stroke();
      return;
    }
    var g = ctx.createLinearGradient(0, 0, W * 0.35, H); g.addColorStop(0, t.bgA); g.addColorStop(1, t.bgB);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.beginPath(); ctx.moveTo(380, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.beginPath(); ctx.moveTo(0, 1330); ctx.lineTo(0, H); ctx.lineTo(700, H); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.45; ctx.lineWidth = 2; ctx.strokeStyle = t.accent;
    ctx.beginPath(); ctx.moveTo(300, 0); ctx.lineTo(W, 640); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 1250); ctx.lineTo(780, H); ctx.stroke();
    ctx.globalAlpha = 1;
    frame(ctx, t);
  }
  function frame(ctx, t) {
    rrect(ctx, 44, 44, W - 88, H - 88, 40); ctx.lineWidth = 3; ctx.strokeStyle = t.light ? "#f6c4d1" : t.accent; ctx.globalAlpha = t.light ? 1 : 0.7; ctx.stroke();
    rrect(ctx, 56, 56, W - 112, H - 112, 30); ctx.lineWidth = 2; ctx.strokeStyle = t.light ? "#bfe3cd" : "rgba(255,255,255,.35)"; ctx.globalAlpha = 1; ctx.stroke();
  }
  function drawPhoto(ctx, img, s, t, mode) {
    var sc = Math.max(W / img.naturalWidth, H / img.naturalHeight) * (s.zoom / 100);
    var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    var px = (W - dw) * (s.posx / 100), py = (H - dh) * (s.posy / 100);
    if (px > 0.5 || py > 0.5 || px + dw < W - 0.5 || py + dh < H - 0.5) drawPhotoBackdrop(ctx, t);
    ctx.drawImage(img, (W - dw) * (s.posx / 100), (H - dh) * (s.posy / 100), dw, dh);
    var o = t.overlay.join(",");
    if (mode === "commit") {
      ctx.fillStyle = "rgba(" + o + ",.55)"; ctx.fillRect(0, 0, W, H);
      var gc = ctx.createLinearGradient(0, 0, 0, H); gc.addColorStop(0, "rgba(" + o + ",.55)"); gc.addColorStop(0.45, "rgba(" + o + ",.05)"); gc.addColorStop(0.62, "rgba(" + o + ",.35)"); gc.addColorStop(1, "rgba(" + o + ",.9)");
      ctx.fillStyle = gc; ctx.fillRect(0, 0, W, H);
    } else {
      var gt = ctx.createLinearGradient(0, 0, 0, 600); gt.addColorStop(0, "rgba(" + o + ",.85)"); gt.addColorStop(1, "rgba(" + o + ",0)");
      ctx.fillStyle = gt; ctx.fillRect(0, 0, W, 600);
      var gb = ctx.createLinearGradient(0, 720, 0, H); gb.addColorStop(0, "rgba(" + o + ",0)"); gb.addColorStop(0.35, "rgba(" + o + ",.72)"); gb.addColorStop(1, "rgba(" + o + ",.96)");
      ctx.fillStyle = gb; ctx.fillRect(0, 720, W, H - 720);
    }
    frame(ctx, { light: false, accent: t.light ? "#ff4f7b" : t.accent });
  }
  // Themed gradient behind a photo that doesn't cover the whole card (zoom < 100% or dragged small).
  function drawPhotoBackdrop(ctx, t) {
    if (!t.light) { drawBackground(ctx, t); return; }
    var o = t.overlay, g = ctx.createLinearGradient(0, 0, W * 0.35, H);
    g.addColorStop(0, toHex([Math.min(255, o[0] + 34), Math.min(255, o[1] + 34), Math.min(255, o[2] + 34)]));
    g.addColorStop(1, toHex(o));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = "#ffffff";
    for (var i = -6; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 160, 0); ctx.lineTo(i * 160 + 70, 0); ctx.lineTo(i * 160 + 70 + 900, H); ctx.lineTo(i * 160 + 900, H); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  function drawPlaceholder(ctx, t, logo) {
    var o = t.overlay, g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "rgb(" + Math.min(255, o[0] + 40) + "," + Math.min(255, o[1] + 40) + "," + Math.min(255, o[2] + 40) + ")"); g.addColorStop(1, "rgb(" + o.join(",") + ")");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = "#ffffff";
    for (var i = -6; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 160, 0); ctx.lineTo(i * 160 + 70, 0); ctx.lineTo(i * 160 + 70 + 900, H); ctx.lineTo(i * 160 + 900, H); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    if (logo) { ctx.save(); ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.arc(W / 2, 760, 260, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, W / 2 - 260, 500, 520, 520); ctx.restore(); }
    frame(ctx, { light: false, accent: t.light ? "#ff4f7b" : t.accent });
  }
  function drawHeader(ctx, P, logo, onDark) {
    var L = 76, cx = L + 55, cy = 270;
    if (onDark) { ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill(); }
    if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 55, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, cx - 55, cy - 55, 110, 110); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(cx, cy, 55, 0, Math.PI * 2); ctx.fillStyle = P.accent; ctx.fill(); }
    ctx.fillStyle = P.wordmark; ctx.font = "800 50px " + DISPLAY; ctx.textAlign = "left"; ctx.fillText("D1 GYM RECRUITS", L + 135, cy + 2);
    ctx.fillStyle = P.sub; ctx.font = "800 22px " + BODY; spaced(ctx, "WOMEN\u2019S GYMNASTICS RECRUITING", L + 137, cy + 38, 3.2, "left");
  }
  function drawKicker(ctx, P, text) {
    var L = 76, CW = 928, ky = 350, kh = 72;
    rrect(ctx, L, ky, CW, kh, kh / 2); ctx.fillStyle = P.kicker; ctx.fill();
    ctx.fillStyle = P.onKicker; ctx.font = "800 33px " + BODY;
    var sp = 5.5; while (sp > 1 && spacedWidth(ctx, text, sp) > CW - 60) sp -= 0.5;
    spaced(ctx, text, L + CW / 2, ky + kh / 2 + 12, sp, "center");
  }
  function drawLevelPills(ctx, P, p, x, y, opts) {
    var ph = 54, lv = levelOf(p).word, o = opts || {};
    var lvl = { size: 25, sp: 3, padX: 26, fill: P.light ? "#edf8f1" : P.chip, stroke: P.light ? "#2e9e5b" : P.chipLine, lw: 3, color: P.light ? "#1f5c3a" : P.chipInk };
    var w = pill(ctx, lv, x, y, ph, lvl), px = x + w + 14;
    var cs = o.cs != null ? o.cs : p.cs;
    if (cs === "S") pill(ctx, "SIGNED", px, y, ph, { size: 25, sp: 3, padX: 26, fill: P.light ? "#1f5c3a" : P.accent, stroke: P.light ? "#1f5c3a" : P.accent, color: P.light ? "#ffffff" : P.onAccent });
    else if (cs === "C") pill(ctx, "VERBALLY COMMITTED", px, y, ph, { size: 25, sp: 3, padX: 26, fill: P.light ? "#ffffff" : "rgba(255,255,255,.06)", stroke: P.accent, lw: 3.5, color: P.light ? "#1f5c3a" : P.ink });
  }
  // Name, auto-fit; splits to two lines when needed. Returns { top, bottom } baselines.
  function drawName(ctx, P, name, baseline, max, min, CW, align, anchorBottom) {
    var L = 76, x = align === "center" ? L + CW / 2 : L;
    name = String(name || "").trim(); ctx.fillStyle = P.ink; ctx.textAlign = align === "center" ? "center" : "left";
    var size = fitFont(ctx, name, 800, DISPLAY, max, min, CW);
    if (ctx.measureText(name).width <= CW) { ctx.fillText(name, x, baseline); return { top: baseline - size * 0.76, bottom: baseline, size: size }; }
    var parts = name.split(/\s+/), best = 1, bd = 1e9;
    for (var i = 1; i < parts.length; i++) {
      ctx.font = "800 64px " + DISPLAY;
      var dd = Math.abs(ctx.measureText(parts.slice(0, i).join(" ")).width - ctx.measureText(parts.slice(i).join(" ")).width);
      if (dd < bd) { bd = dd; best = i; }
    }
    var l1 = parts.slice(0, best).join(" "), l2 = parts.slice(best).join(" ");
    var s2 = Math.min(fitFont(ctx, l1, 800, DISPLAY, Math.round(max * 0.8), 40, CW), fitFont(ctx, l2, 800, DISPLAY, Math.round(max * 0.8), 40, CW));
    ctx.font = "800 " + s2 + "px " + DISPLAY; ctx.textAlign = align === "center" ? "center" : "left";
    var b1 = anchorBottom ? baseline - s2 * 0.98 : baseline - s2 * 0.3, b2 = b1 + s2 * 0.98;
    ctx.fillText(l1, x, b1); ctx.fillText(l2, x, b2);
    return { top: b1 - s2 * 0.76, bottom: b2, size: s2 };
  }
  function drawFooter(ctx, P, p, fy) {
    var L = 76, R = 1004, CW = 928;
    ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.beginPath(); ctx.moveTo(L, fy); ctx.lineTo(R, fy); ctx.stroke();
    pill(ctx, "D1GYMRECRUITS.COM", L, fy + 26, 60, { size: 30, sp: 2, padX: 32, fill: P.accent, color: P.onAccent });
    ctx.fillStyle = P.ink; ctx.font = "800 32px " + BODY; ctx.textAlign = "right"; ctx.fillText("@d1gymrecruits", R, fy + 66);
    ctx.fillStyle = P.ink2; ctx.font = "600 24px " + BODY; ctx.textAlign = "center";
    var lv = levelOf(p).label;
    ctx.fillText("Updated " + formatDate(DATA.updated) + "  \u00b7  " + lv + " board", L + CW / 2, fy + 124);
  }
  // Big ranking panel: label, rank, stars, Top % (<=10%) and "of N ranked".
  function drawHero(ctx, P, row, x, y, w, h) {
    ctx.save(); if (P.light) { ctx.shadowColor = "rgba(255,79,123,.18)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10; }
    rrect(ctx, x, y, w, h, 40); ctx.fillStyle = P.panel; ctx.fill(); ctx.restore();
    rrect(ctx, x, y, w, h, 40); ctx.lineWidth = 4; ctx.strokeStyle = P.panelLine; ctx.stroke();
    ctx.fillStyle = P.ink2; ctx.font = "800 27px " + BODY;
    spaced(ctx, String(row.label).toUpperCase() + " \u00b7 NATIONAL RANKING", x + 40, y + 60, 3.4, "left");
    ctx.beginPath(); ctx.moveTo(x + 40, y + 86); ctx.lineTo(x + w - 40, y + 86); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var area = h - 86, has = row.rank != null, txt = has ? "#" + row.rank : "Not Ranked";
    ctx.fillStyle = P.accentText;
    var maxS = has ? Math.min(210, Math.round(area * 0.82)) : 92;
    var rs = fitFont(ctx, txt, 800, DISPLAY, maxS, 60, 410);
    ctx.font = "800 " + rs + "px " + DISPLAY; ctx.textAlign = "left";
    ctx.fillText(txt, x + 40, y + 86 + (area + rs * 0.72) / 2);
    var rx = x + 470, ss = area > 200 ? 74 : 62, sg = area > 200 ? 12 : 10;
    if (!has) {
      ctx.fillStyle = P.ink; ctx.font = "700 27px " + BODY;
      ctx.fillText("Complete a four-event", rx, y + 86 + area / 2 - 6); ctx.fillText("all-around to be ranked", rx, y + 86 + area / 2 + 32);
      return;
    }
    var colH = ss + 20 + 54, ct = y + 86 + (area - colH) / 2;
    drawStars(ctx, rx, ct, ss, sg, row.stars, P);
    var tp = topPercent(row.rank, row.total), tx = rx, ty = ct + ss + 20;
    if (tp) tx += 14 + pill(ctx, tp.toUpperCase(), rx, ty, 54, { size: 25, sp: 2.4, padX: 24, fill: P.second, color: P.onSecond });
    ctx.fillStyle = P.ink; ctx.font = "700 26px " + BODY; ctx.textAlign = "left";
    ctx.fillText("of " + fmtInt(row.total) + " ranked", tx, ty + 36);
  }
  // Compact event chips row (photo full card).
  function drawChips(ctx, P, p, y, h) {
    var L = 76, CW = 928, gap = 16, cw = (CW - gap * 3) / 4;
    p.events.forEach(function (e, i) {
      var x = L + i * (cw + gap), has = e.rank != null, tp = has ? topPercent(e.rank, e.total) : null;
      rrect(ctx, x, y, cw, h, 26); ctx.fillStyle = P.cell; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.cellLine; ctx.stroke();
      ctx.fillStyle = P.ink2; ctx.font = "800 21px " + BODY; spaced(ctx, e.label.toUpperCase(), x + cw / 2, y + 38, 3, "center");
      var t = has ? "#" + e.rank : e.unknown ? "\u2014" : "NR";
      ctx.fillStyle = has ? P.ink : P.accentText; fitFont(ctx, t, 800, DISPLAY, 50, 34, cw - 28); ctx.textAlign = "center"; ctx.fillText(t, x + cw / 2, y + 90);
      if (tp) pill(ctx, tp.toUpperCase(), x + cw / 2, y + h - 44, 32, { size: 17, sp: 1.2, padX: 12, fill: P.second, color: P.onSecond, align: "center" });
      else { ctx.fillStyle = P.ink2; ctx.font = "700 19px " + BODY; ctx.textAlign = "center"; ctx.fillText(has ? "of " + fmtInt(e.total) : e.unknown ? "Not available" : "No score", x + cw / 2, y + h - 20); }
    });
  }
  // Full card (live v2 rules): All-Around hero + four event cells.
  function drawFull(ctx, P, p, logo) {
    var L = 76, R = 1004, CW = 928;
    drawHeader(ctx, P, logo, !P.light); drawKicker(ctx, P, seasonLabel(DATA.updated) + "  NATIONAL RANKINGS");
    drawLevelPills(ctx, P, p, L, 450);
    var nm = drawName(ctx, P, p.name, 610, 108, 66, CW, "left", false);
    var hy = Math.max(648, nm.bottom + 38), hh = 318 - (hy - 648);
    drawHero(ctx, P, boardRow(p, "aa"), L, hy, CW, hh);
    var sy = hy + hh + 52, label = "EVENT NATIONAL RANKINGS";
    ctx.fillStyle = P.light ? "#2e9e5b" : P.accentText; ctx.font = "800 26px " + BODY;
    var lw = spacedWidth(ctx, label, 4); spaced(ctx, label, L + CW / 2, sy, 4, "center");
    ctx.lineWidth = 2; ctx.strokeStyle = P.light ? "#bfe3cd" : P.hair;
    ctx.beginPath(); ctx.moveTo(L, sy - 9); ctx.lineTo(L + CW / 2 - lw / 2 - 22, sy - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L + CW / 2 + lw / 2 + 22, sy - 9); ctx.lineTo(R, sy - 9); ctx.stroke();
    var gx = 24, gy = 24, cw = (CW - gx) / 2, ch = 228, top = sy + 30;
    p.events.forEach(function (ev, e) {
      var x0 = L + (e % 2) * (cw + gx), y0 = top + Math.floor(e / 2) * (ch + gy);
      rrect(ctx, x0, y0, cw, ch, 32); ctx.fillStyle = P.cell; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.cellLine; ctx.stroke();
      pill(ctx, ev.label.toUpperCase(), x0 + 26, y0 + 24, 42, { size: 21, sp: 3, padX: 20, fill: P.chip, stroke: P.chipLine, lw: 2, color: P.chipInk });
      var has = ev.rank != null, tp = has ? topPercent(ev.rank, ev.total) : null;
      if (tp) { var pw = pillWidth(ctx, tp.toUpperCase(), 21, 1.8, 18); pill(ctx, tp.toUpperCase(), x0 + cw - 26 - pw, y0 + 24, 42, { size: 21, sp: 1.8, padX: 18, fill: P.second, color: P.onSecond }); }
      var t = has ? "#" + ev.rank : ev.unknown ? "\u2014" : "NR";
      ctx.fillStyle = has ? P.ink : P.accentText; ctx.textAlign = "left"; fitFont(ctx, t, 800, DISPLAY, 88, 48, cw - 52); ctx.fillText(t, x0 + 26, y0 + 134);
      if (has) {
        drawStars(ctx, x0 + 26, y0 + 160, 38, 7, ev.stars, P);
        ctx.fillStyle = P.ink; ctx.font = "700 22px " + BODY; ctx.textAlign = "right"; ctx.fillText("of " + fmtInt(ev.total) + " ranked", x0 + cw - 26, y0 + 187);
      } else { ctx.fillStyle = P.ink; ctx.font = "700 24px " + BODY; ctx.textAlign = "left"; ctx.fillText(ev.unknown ? "Not available" : "No score", x0 + 26, y0 + 192); }
    });
    drawFooter(ctx, P, p, top + 2 * ch + gy + 34);
  }
  // Single-event spotlight.
  function drawSingle(ctx, P, p, logo, key) {
    var L = 76, R = 1004, CW = 928, FY = 1562, one = boardRow(p, key);
    drawHeader(ctx, P, logo, !P.light); drawKicker(ctx, P, seasonLabel(DATA.updated) + "  NATIONAL RANKINGS");
    drawLevelPills(ctx, P, p, L, 450);
    var nm = drawName(ctx, P, p.name, 610, 108, 66, CW, "left", false);
    var y0 = Math.round(nm.bottom + 52), y1 = FY - 44, h = y1 - y0, cx = L + CW / 2;
    ctx.save(); if (P.light) { ctx.shadowColor = "rgba(255,79,123,.18)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; }
    rrect(ctx, L, y0, CW, h, 48); ctx.fillStyle = P.panel; ctx.fill(); ctx.restore();
    rrect(ctx, L, y0, CW, h, 48); ctx.lineWidth = 5; ctx.strokeStyle = P.panelLine; ctx.stroke();
    rrect(ctx, L + 14, y0 + 14, CW - 28, h - 28, 36); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    ctx.fillStyle = P.ink2; ctx.font = "800 33px " + BODY; spaced(ctx, one.label.toUpperCase() + " \u00b7 NATIONAL RANKING", cx, y0 + 96, 4.2, "center");
    ctx.beginPath(); ctx.moveTo(L + 70, y0 + 132); ctx.lineTo(R - 70, y0 + 132); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var tp = topPercent(one.rank, one.total), txt = "#" + one.rank;
    var rs = fitFont(ctx, txt, 800, DISPLAY, 340, 150, CW - 120), cap = rs * 0.72, sz = 112, sg = 18, pillH = 66;
    var tot = cap + 62 + sz + 56 + (tp ? pillH + 40 : 0) + 34, top = y0 + 132 + (h - 132 - tot) / 2;
    ctx.fillStyle = P.accentText; ctx.textAlign = "center"; ctx.font = "800 " + rs + "px " + DISPLAY; ctx.fillText(txt, cx, top + cap);
    var sy = top + cap + 62; drawStars(ctx, cx - (5 * sz + 4 * sg) / 2, sy, sz, sg, one.stars, P);
    var ny = sy + sz + 56;
    if (tp) { pill(ctx, tp.toUpperCase(), cx, ny, pillH, { size: 30, sp: 3, padX: 40, fill: P.second, color: P.onSecond, align: "center" }); ny += pillH + 40; }
    ctx.fillStyle = P.ink; ctx.font = "700 34px " + BODY; ctx.textAlign = "center"; ctx.fillText("of " + fmtInt(one.total) + " ranked", cx, ny + 28);
    drawFooter(ctx, P, p, FY);
  }
  // Pro: Photo Overlay.
  function drawPhotoCard(ctx, t, p, logo, photo, s) {
    var L = 76, CW = 928, FY = 1562, P = palette(t, true);
    if (photo) drawPhoto(ctx, photo, s, t, "photo"); else drawPlaceholder(ctx, t, logo);
    drawHeader(ctx, P, logo, true); drawKicker(ctx, P, seasonLabel(DATA.updated) + "  NATIONAL RANKINGS");
    var panelTop;
    if (s.board === "full") {
      var chipY = FY - 34 - 144; drawChips(ctx, P, p, chipY, 144);
      panelTop = chipY - 24 - 254; drawHero(ctx, P, boardRow(p, "aa"), L, panelTop, CW, 254);
    } else {
      panelTop = FY - 40 - 330; drawHero(ctx, P, boardRow(p, s.board), L, panelTop, CW, 330);
    }
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0)";
    var nm = drawName(ctx, P, p.name, panelTop - 40, 120, 70, CW, "left", true);
    ctx.restore();
    drawLevelPills(ctx, P, p, L, Math.round(nm.top - 34 - 54));
    drawFooter(ctx, P, p, FY);
  }
  // Pro: Commit / Signing celebration card.
  function drawCommit(ctx, t, p, logo, photo, s) {
    var L = 76, R = 1004, CW = 928, FY = 1562, cx = L + CW / 2, usePhoto = s.commitPhoto && photo, P = palette(t, !!usePhoto);
    if (usePhoto) drawPhoto(ctx, photo, s, t, "commit"); else drawBackground(ctx, t);
    // confetti (top band only, so it never sits under the text)
    var rnd = seeded(p.name + s.status), cols = [P.accent, P.second, t.light ? "#ffd1dc" : "rgba(255,255,255,.7)", P.accentText];
    for (var i = 0; i < 46; i++) {
      var x = 70 + rnd() * (W - 140), y = 72 + rnd() * 120, r = 6 + rnd() * 9, a = rnd() * Math.PI;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.85;
      if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.7);
      ctx.restore();
    }
    drawHeader(ctx, P, logo, !P.light);
    drawKicker(ctx, P, (s.status === "S" ? "SIGNING DAY" : "COMMITMENT") + "  \u00b7  CLASS OF " + s.classYear);
    var l1 = s.status === "S" ? "OFFICIALLY" : "VERBALLY", l2 = s.status === "S" ? "SIGNED" : "COMMITTED";
    ctx.textAlign = "center"; ctx.fillStyle = P.ink; fitFont(ctx, l1, 800, DISPLAY, 104, 60, CW); ctx.fillText(l1, cx, 552);
    ctx.fillStyle = P.accentText; var s2 = fitFont(ctx, l2, 800, DISPLAY, s.status === "S" ? 200 : 158, 80, CW); ctx.fillText(l2, cx, 552 + s2 * 0.86);
    var nm = drawName(ctx, P, p.name, 828, 92, 52, CW, "center", false);
    var cy0 = Math.max(nm.bottom + 26, 856);
    ctx.fillStyle = P.light ? "#2e9e5b" : P.sub; ctx.font = "800 26px " + BODY;
    spaced(ctx, s.status === "S" ? "SIGNED WITH" : "COMMITTED TO", cx, cy0 + 26, 5, "center");
    var py = cy0 + 50, ph = 150;
    rrect(ctx, L, py, CW, ph, 40); ctx.fillStyle = P.light ? "#ffffff" : "rgba(255,255,255,.10)"; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = P.accent; ctx.stroke();
    var college = String(s.college || "").trim(), ctext = college || "Your College";
    ctx.fillStyle = P.ink; ctx.globalAlpha = college ? 1 : 0.45; ctx.textAlign = "center";
    var cs = fitFont(ctx, ctext, 800, DISPLAY, 86, 36, CW - 80); ctx.fillText(ctext, cx, py + ph / 2 + cs * 0.36); ctx.globalAlpha = 1;
    var ly = py + ph + 28, lv = levelOf(p).word, cls = "CLASS OF " + s.classYear;
    var w1 = pillWidth(ctx, lv, 25, 3, 26), w2 = pillWidth(ctx, cls, 25, 3, 26), sx = cx - (w1 + 14 + w2) / 2;
    pill(ctx, lv, sx, ly, 54, { size: 25, sp: 3, padX: 26, fill: P.light ? "#edf8f1" : P.chip, stroke: P.light ? "#2e9e5b" : P.chipLine, lw: 3, color: P.light ? "#1f5c3a" : P.chipInk });
    pill(ctx, cls, sx + w1 + 14, ly, 54, { size: 25, sp: 3, padX: 26, fill: P.light ? "#ffffff" : "rgba(255,255,255,.06)", stroke: P.accent, lw: 3.5, color: P.ink });
    var hy = ly + 54 + 34, hh = FY - 40 - hy;
    drawHero(ctx, P, boardRow(p, s.board === "full" ? bestBoard(p) : s.board), L, hy, CW, hh);
    drawFooter(ctx, P, p, FY);
  }

  var assets = { logo: null, sample: null, upload: null, uploadUrl: "" };
  function currentPhoto() { var s = state.studio; return assets.upload || (s.sample ? assets.sample : null); }
  function drawStudio(canvas) {
    var p = BY_ID[state.studio.id], s = state.studio, t = THEME_BY_KEY[s.theme] || THEMES[0];
    var ctx = canvas.getContext("2d"); ctx.textBaseline = "alphabetic"; ctx.clearRect(0, 0, W, H);
    if (!p) { drawBackground(ctx, t); return; }
    if (s.type === "photo") drawPhotoCard(ctx, t, p, assets.logo, currentPhoto(), s);
    else if (s.type === "commit") drawCommit(ctx, t, p, assets.logo, currentPhoto(), s);
    else { drawBackground(ctx, t); if (s.type === "single") drawSingle(ctx, t, p, assets.logo, s.board); else drawFull(ctx, t, p, assets.logo); }
  }
  var rafId = 0;
  function scheduleRender() {
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; if (state.tab === "studio" || window.__ppForceRender) drawStudio($("studio-canvas")); });
  }

  // ---------- Drag to move + pinch to zoom (Instagram Stories style) ----------
  var gestureActive = false, hintTimer = 0, hintSeen = false;
  function photoDims(img) {
    var z = state.studio.zoom / 100, cover = Math.max(W / img.naturalWidth, H / img.naturalHeight) * z;
    return { dw: img.naturalWidth * cover, dh: img.naturalHeight * cover };
  }
  function clampFrame() {
    var s = state.studio, img = currentPhoto();
    s.zoom = Math.min(300, Math.max(50, s.zoom));
    if (!img) { s.posx = 50; s.posy = 50; return; }
    var d = photoDims(img);
    // Photo larger than the card: keep it covering (no blank edges). Photo smaller than the card
    // (zoom below 100%): keep it fully on the card, free to move anywhere inside it.
    if (Math.abs(d.dw - W) > 0.5) s.posx = Math.min(100, Math.max(0, s.posx)); else s.posx = 50;
    if (Math.abs(d.dh - H) > 0.5) s.posy = Math.min(100, Math.max(0, s.posy)); else s.posy = 50;
  }
  function panBy(dxCss, dyCss) {
    var img = currentPhoto(), s = state.studio; if (!img) return;
    var k = W / $("studio-stage").getBoundingClientRect().width, d = photoDims(img);
    var x = (W - d.dw) * s.posx / 100 + dxCss * k, y = (H - d.dh) * s.posy / 100 + dyCss * k;
    if (Math.abs(W - d.dw) > 0.5) s.posx = x / (W - d.dw) * 100;
    if (Math.abs(H - d.dh) > 0.5) s.posy = y / (H - d.dh) * 100;
    clampFrame(); syncZoomUi();
  }
  // Zoom to a new percentage while keeping the photo point under (fx, fy) (canvas px) fixed.
  function zoomAround(fx, fy, newZoom, fx2, fy2) {
    var img = currentPhoto(), s = state.studio; if (!img) return;
    var d0 = photoDims(img), x0 = (W - d0.dw) * s.posx / 100, y0 = (H - d0.dh) * s.posy / 100;
    var u = (fx - x0) / d0.dw, v = (fy - y0) / d0.dh;
    s.zoom = Math.min(300, Math.max(50, newZoom));
    var d1 = photoDims(img), tx = fx2 == null ? fx : fx2, ty = fy2 == null ? fy : fy2;
    var x1 = tx - u * d1.dw, y1 = ty - v * d1.dh;
    if (Math.abs(W - d1.dw) > 0.5) s.posx = x1 / (W - d1.dw) * 100;
    if (Math.abs(H - d1.dh) > 0.5) s.posy = y1 / (H - d1.dh) * 100;
    clampFrame(); syncZoomUi();
  }
  function syncZoomUi() {
    var z = Math.round(state.studio.zoom);
    $("photo-zoom").value = z; $("zoom-out").textContent = z + "%"; $("frame-vals").textContent = "Zoom " + z + "%";
  }
  function resetPhotoFrame() { state.studio.zoom = 100; state.studio.posx = 50; state.studio.posy = 50; }
  function resetAndRender() { resetPhotoFrame(); renderStudioControls(); scheduleRender(); toast("Photo reset"); }
  function fadeHint() { var h = $("drag-hint"); clearTimeout(hintTimer); hintTimer = setTimeout(function () { h.classList.add("is-faded"); }, 2600); }
  function setGestureActive(on) {
    var stage = $("studio-stage"), hint = $("drag-hint");
    stage.classList.toggle("is-photo", on);
    $("frame-bar").hidden = !on; $("frame-tip").hidden = !on;
    if (on && !gestureActive) { hint.hidden = false; hint.classList.remove("is-faded"); if (!hintSeen) fadeHint(); }
    if (!on) hint.hidden = true;
    if (on) syncZoomUi();
    gestureActive = on;
  }
  function initGestures() {
    var stage = $("studio-stage"), pts = {}, order = [], drag = null, pinch = null;
    function list() { return order.map(function (id) { return pts[id]; }); }
    function cssPoint(p) { var r = stage.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top, k: W / r.width }; }
    function startPinch() {
      var l = list(); if (l.length < 2) return;
      pinch = { dist: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) || 1, zoom: state.studio.zoom }; drag = null;
    }
    function startDrag(p) { drag = { x: p.x, y: p.y }; pinch = null; }
    stage.addEventListener("pointerdown", function (e) {
      if (!gestureActive) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; order.push(e.pointerId);
      stage.classList.add("is-grabbing");
      hintSeen = true; $("drag-hint").classList.add("is-faded");
      if (order.length === 1) startDrag(pts[e.pointerId]); else if (order.length === 2) startPinch();
    });
    stage.addEventListener("pointermove", function (e) {
      if (!gestureActive || !pts[e.pointerId]) return;
      e.preventDefault();
      var p = pts[e.pointerId];
      if (order.length >= 2 && pinch) {
        var ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY;
        var l = list(), a = cssPoint(l[0]), b = cssPoint(l[1]);
        var dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        // Focal point before this move, so the pinch also pans as the midpoint moves.
        var la = l[0] === p ? { x: ox, y: oy } : l[0], lb = l[1] === p ? { x: ox, y: oy } : l[1];
        var pa = cssPoint(la), pb = cssPoint(lb);
        var prevMid = { x: (pa.x + pb.x) / 2 * a.k, y: (pa.y + pb.y) / 2 * a.k };
        var mid = { x: (a.x + b.x) / 2 * a.k, y: (a.y + b.y) / 2 * a.k };
        zoomAround(prevMid.x, prevMid.y, pinch.zoom * dist / pinch.dist, mid.x, mid.y);
      } else if (drag) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
        panBy(dx, dy);
      }
      scheduleRender();
    });
    function end(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId]; order = order.filter(function (id) { return id !== e.pointerId; });
      var l = list();
      if (l.length === 1) startDrag(l[0]); else if (l.length >= 2) startPinch(); else { drag = null; pinch = null; stage.classList.remove("is-grabbing"); }
    }
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("lostpointercapture", end);
    stage.addEventListener("wheel", function (e) {
      if (!gestureActive) return;
      e.preventDefault();
      var c = cssPoint({ x: e.clientX, y: e.clientY });
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAround(c.x * c.k, c.y * c.k, state.studio.zoom * Math.exp(-dy * 0.0018));
      scheduleRender();
    }, { passive: false });
    stage.addEventListener("dblclick", function (e) { if (gestureActive) { e.preventDefault(); resetAndRender(); } });
  }

  function revealSwatch(b) {
    var sw = $("studio-themes"), l = b.offsetLeft - sw.offsetLeft;
    if (l < sw.scrollLeft || l + b.offsetWidth > sw.scrollLeft + sw.clientWidth) sw.scrollTo({ left: Math.max(0, l - 12), behavior: "smooth" });
  }

  // ---------- Studio controls ----------
  var TYPE_BOARDS = { photo: ["full", "aa", "vault", "bars", "beam", "floor"], full: [], single: ["aa", "vault", "bars", "beam", "floor"], commit: ["aa", "vault", "bars", "beam", "floor"] };
  function boardEnabled(p, key) { if (key === "full") return true; var r = boardRow(p, key); return !!(r && r.rank != null); }
  function fixBoard() {
    var s = state.studio, p = BY_ID[s.id], list = TYPE_BOARDS[s.type];
    if (!p || !list.length) return;
    if (list.indexOf(s.board) === -1 || !boardEnabled(p, s.board)) s.board = s.type === "photo" ? "full" : bestBoard(p);
    if (!boardEnabled(p, s.board)) s.board = list[0];
  }
  function renderStudioControls() {
    var s = state.studio, p = BY_ID[s.id];
    fixBoard();
    document.querySelectorAll("#studio-type button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-type") === s.type ? "true" : "false"); });
    var list = TYPE_BOARDS[s.type], host = $("studio-board");
    $("ctl-board").hidden = !list.length;
    $("ctl-board-label").textContent = s.type === "commit" ? "Ranking on her commit card" : s.type === "photo" ? "Ranking over her photo" : "Choose her event";
    host.innerHTML = "";
    list.forEach(function (k) {
      var meta = BOARDS.filter(function (b) { return b.key === k; })[0], b = el("button", null, meta.label);
      b.type = "button"; b.setAttribute("data-board", k); b.setAttribute("aria-pressed", s.board === k ? "true" : "false");
      if (p && !boardEnabled(p, k)) { b.disabled = true; b.title = "No score on this event"; }
      b.addEventListener("click", function () { s.board = k; renderStudioControls(); scheduleRender(); });
      host.appendChild(b);
    });
    $("ctl-commit").hidden = s.type !== "commit";
    document.querySelectorAll("#commit-status button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-status") === s.status ? "true" : "false"); });
    var usesPhoto = s.type === "photo" || (s.type === "commit" && s.commitPhoto), photo = currentPhoto();
    $("ctl-photo").hidden = !usesPhoto;
    $("photo-sample").checked = s.sample;
    $("photo-clear").hidden = !assets.upload;
    $("photo-hint").hidden = !!photo;
    var active = !!(usesPhoto && photo);
    $("photo-zoom").disabled = !active; $("photo-zoom").parentNode.classList.toggle("is-off", !active);
    $("photo-reset").disabled = !active;
    $("photo-zoom").value = Math.round(s.zoom); $("zoom-out").textContent = Math.round(s.zoom) + "%";
    setGestureActive(active);
    document.querySelectorAll("#studio-themes .pp-swatch").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-theme") === s.theme ? "true" : "false"); });
    var sel2 = $("studio-school"); if (sel2 && sel2.value !== (s.school || "")) sel2.value = s.school || "";
    var t2 = THEME_BY_KEY[s.theme];
    $("school-note").textContent = s.school && t2 ? s.school + " · " + t2.name : t2 ? t2.name : "";
  }
  function setStudioAthlete(p) {
    state.studio.id = p.id; state.studio.status = p.cs === "S" ? "S" : "C";
    renderStudioControls(); scheduleRender();
  }
  function studioFile() {
    var s = state.studio, p = BY_ID[s.id];
    var part = s.type === "photo" ? "photo-" + (s.board === "full" ? "" : s.board + "-") : s.type === "commit" ? (s.status === "S" ? "signed-" : "committed-") : s.type === "single" ? s.board + "-" : "";
    return "d1gymrecruits-pro-" + part + slug(p ? p.name : "athlete") + "-" + s.theme + ".png";
  }
  function studioBlob() { return new Promise(function (res, rej) { $("studio-canvas").toBlob(function (b) { b ? res(b) : rej(new Error("toBlob failed")); }, "image/png"); }); }
  function download(blob, name) {
    var url = URL.createObjectURL(blob), a = el("a"); a.href = url; a.download = name; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function note(msg) { $("studio-note").textContent = msg || ""; }
  function initStudio() {
    pickers.studio = createPicker(document.querySelector('[data-picker="studio"]'), { placeholder: "Search any gymnast for her card", onSelect: setStudioAthlete, current: function () { return BY_ID[state.studio.id]; } });
    document.querySelectorAll("#studio-type button").forEach(function (b) {
      b.addEventListener("click", function () { state.studio.type = b.getAttribute("data-type"); renderStudioControls(); scheduleRender(); });
    });
    document.querySelectorAll("#commit-status button").forEach(function (b) {
      b.addEventListener("click", function () { state.studio.status = b.getAttribute("data-status"); renderStudioControls(); scheduleRender(); });
    });
    $("commit-college").addEventListener("input", function () { state.studio.college = this.value; scheduleRender(); });
    $("commit-class").addEventListener("change", function () { state.studio.classYear = this.value; scheduleRender(); });
    $("commit-photo").addEventListener("change", function () { state.studio.commitPhoto = this.checked; renderStudioControls(); scheduleRender(); });
    $("photo-sample").addEventListener("change", function () { state.studio.sample = this.checked; renderStudioControls(); scheduleRender(); });
    $("photo-upload").addEventListener("change", function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (!/^image\//.test(f.type || "image/")) { toast("Pick an image file"); return; }
      if (assets.uploadUrl) URL.revokeObjectURL(assets.uploadUrl);
      assets.uploadUrl = URL.createObjectURL(f);
      loadImage(assets.uploadUrl).then(function (img) {
        if (!img) { toast("Couldn't open that photo"); return; }
        assets.upload = img; resetPhotoFrame();
        if (state.studio.type === "commit") { state.studio.commitPhoto = true; $("commit-photo").checked = true; }
        renderStudioControls(); scheduleRender(); toast("Photo added — drag and pinch on the card to frame her");
      });
      this.value = "";
    });
    $("photo-clear").addEventListener("click", function () {
      if (assets.uploadUrl) URL.revokeObjectURL(assets.uploadUrl);
      assets.upload = null; assets.uploadUrl = ""; renderStudioControls(); scheduleRender();
    });
    $("photo-zoom").addEventListener("input", function () { zoomAround(W / 2, H / 2, Number(this.value)); scheduleRender(); });
    $("photo-reset").addEventListener("click", resetAndRender);
    $("frame-reset").addEventListener("click", resetAndRender);
    initGestures();
    var sw = $("studio-themes");
    THEMES.forEach(function (t) {
      var b = el("button", "pp-swatch"); b.type = "button"; b.setAttribute("data-theme", t.key); b.title = t.name;
      b.innerHTML = '<i><b style="background:' + t.sw[0] + '"></b><b style="background:' + t.sw[1] + '"></b></i>' + esc(t.name);
      b.addEventListener("click", function () { state.studio.theme = t.key; state.studio.school = ""; renderStudioControls(); scheduleRender(); revealSwatch(b); });
      sw.appendChild(b);
    });
    var sel = $("studio-school");
    SCHOOLS.slice().sort(function (a, b) { return a[0].localeCompare(b[0]); }).forEach(function (s) {
      var o = el("option", null, s[0]); o.value = s[0]; sel.appendChild(o);
    });
    sel.addEventListener("change", function () {
      var s = SCHOOLS.filter(function (x) { return x[0] === sel.value; })[0];
      state.studio.school = s ? s[0] : "";
      if (s) state.studio.theme = s[1];
      renderStudioControls(); scheduleRender();
      var on = sw.querySelector('[aria-pressed="true"]'); if (on) revealSwatch(on);
    });
    $("studio-school-search").addEventListener("input", function () {
      var q = norm(this.value), keep = sel.value;
      [].forEach.call(sel.options, function (o, i) { if (i > 0) o.hidden = !!q && norm(o.textContent).indexOf(q) === -1; });
      var first = [].filter.call(sel.options, function (o, i) { return i > 0 && !o.hidden; });
      $("school-count").textContent = q ? first.length + (first.length === 1 ? " match" : " matches") : "61 D1 schools";
    });
    $("studio-save").addEventListener("click", function () {
      studioBlob().then(function (b) { download(b, studioFile()); note("Saved! Add it to your Instagram Story and tag @d1gymrecruits."); });
    });
    $("studio-share").addEventListener("click", function () {
      var p = BY_ID[state.studio.id];
      studioBlob().then(function (blob) {
        var name = studioFile(), file = null;
        try { file = new File([blob], name, { type: "image/png" }); } catch (e) { file = null; }
        var data = file ? { files: [file], title: (p ? p.name : "") + " | D1 Gym Recruits", text: (p ? p.name : "") + " national rankings on D1 Gym Recruits. d1gymrecruits.com" } : null;
        if (data && navigator.share && navigator.canShare && navigator.canShare({ files: data.files })) {
          navigator.share(data).then(function () { note("Shared! Tag @d1gymrecruits on your story."); })
            .catch(function (err) { if (err && err.name === "AbortError") return; download(blob, name); note("Saved! Open Instagram Stories to share and tag @d1gymrecruits."); });
        } else { download(blob, name); note("Saved! Open Instagram Stories to share and tag @d1gymrecruits."); }
      });
    });
  }

  // ---------- Boot ----------
  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('800 100px "Bricolage Grotesque"', "D1 #0123456789"),
      document.fonts.load('500 30px "DM Sans"', "Top 1% of ranked"),
      document.fonts.load('700 30px "DM Sans"', "NATIONAL RANKINGS"),
      document.fonts.load('800 30px "DM Sans"', "NATIONAL RANKINGS")
    ]).then(function () { return document.fonts.ready; }).catch(function () { /* fall back to system fonts */ });
  }
  function boot() {
    initTabs(); initReport();
    Promise.all([
      fetch("/rankings.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }),
      loadFonts(), loadImage("/logo-512.png"), loadImage("./sample-photo.jpg")
    ]).then(function (res) {
      DATA = res[0]; assets.logo = res[2]; assets.sample = res[3];
      ALL = buildIndex(DATA); ALL.forEach(function (p) { BY_ID[p.id] = p; });
      loadStore(); seedSamples(); updateAdminCount();
      pickers.profile = createPicker(document.querySelector('[data-picker="profile"]'), { onSelect: setProfileAthlete, current: function () { return BY_ID[state.profileId]; } });
      initQuickPicks(); initClaim(); initStudio(); initAdmin(); paintClaimAvatar();
      var def = findByName("Saylor Starkey", "10") || ALL.filter(function (p) { return p.level === "10"; })[0] || ALL[0];
      setProfileAthlete(def); state.studio.status = def.cs === "S" ? "S" : "C";
      $("pp-loading").hidden = true;
      showTab((location.hash || "#profile").slice(1), false);
      window.__pp = { state: state, store: function () { return store; }, render: function () { drawStudio($("studio-canvas")); }, count: ALL.length,
        themes: THEMES.map(function (t) { return [t.key, t.name, t.bgA, t.bgB, t.accentText, t.ink, t.light, t.photoAccent || ""]; }), schools: SCHOOLS, levels: LEVELS.map(function (l) { return [l.key, ALL.filter(function (p) { return p.level === l.key; }).length]; }) };
    }).catch(function (err) {
      $("pp-loading").textContent = "Couldn't load the live rankings (" + (err && err.message || err) + "). Refresh to try again.";
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
