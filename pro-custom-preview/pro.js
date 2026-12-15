/* D1 Gym Recruits — Pro Story Studio (d1gymrecruits.com/pro/).
   Connected to https://api.d1gymrecruits.com. Reads the public /rankings.json. Pro Story Studio is locked to the ONE
   gymnast on the signed-in subscription; photos never leave this device. */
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
    { key: "9", label: "Level 9", short: "Level 9", word: "LEVEL 9" },
    { key: "8", label: "Level 8", short: "Level 8", word: "LEVEL 8" }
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
  // ---------- Solid colors (Dec 14, 2026, preview): plain one-color backgrounds next to the D1 school combos ----------
  // The background stays exactly the named color. Text is picked automatically: white on dark solids, dark green on white,
  // deep navy on mid-tone solids (never black). No black solids (brand rule).
  var SOLID_NAVY = "#0b1a30", SOLID_GREEN = "#1f5c3a";
  function solidTheme(key, name, bg, mode) {
    var dark = mode === "white";            // white text on a dark background
    var ink = dark ? "#ffffff" : mode === "green" ? SOLID_GREEN : SOLID_NAVY;
    var soft = function (a) { return dark ? "rgba(255,255,255," + a + ")" : rgba(ink, a); };
    var pinkOk = contrast("#ff4f7b", bg) >= 1.9;
    var acc = pinkOk ? "#ff4f7b" : ink;
    var accText = contrast("#ff4f7b", bg) >= 3 ? "#ff4f7b" : ink;
    if (key === "solid-pink") { acc = "#ffffff"; accText = ink; }
    var second = dark ? "#ffffff" : ink;
    if (key === "solid-white") { acc = "#ff4f7b"; accText = "#e63966"; second = "#2e9e5b"; }
    // Photo scrim: a deep version of the solid (dark green for white), dark enough for white text over the photo.
    var ov = key === "solid-white" ? "#1f5c3a" : bg;
    while (contrast(ov, "#ffffff") < 8) ov = mix(ov, SOLID_NAVY, 0.12);
    return {
      key: key, name: name, sw: [bg, bg], solid: true, solidMode: mode, light: key === "solid-white",
      accent: acc, accentText: accText, onAccent: contrast(acc, "#ffffff") >= 3.2 ? "#ffffff" : ink,
      second: second, onSecond: dark ? SOLID_NAVY : "#ffffff",
      kicker: key === "solid-white" ? "#236b43" : dark ? "rgba(255,255,255,.16)" : ink,
      onKicker: key === "solid-white" ? "#ffffff" : dark ? "#ffffff" : bg,
      ink: ink, ink2: dark ? "rgba(255,255,255,.88)" : mix(ink, bg, 0.12),
      panel: soft(dark ? ".10" : ".07"), panelLine: dark ? "rgba(255,255,255,.75)" : ink,
      cell: soft(dark ? ".08" : ".06"), cellLine: soft(dark ? ".55" : ".55"),
      chip: soft(dark ? ".14" : ".08"), chipLine: soft(dark ? ".45" : ".55"), chipInk: ink,
      starEmpty: dark ? "rgba(255,255,255,.16)" : rgba(ink, .16),
      wordmark: key === "solid-white" ? "#ff4f7b" : ink, sub: key === "solid-white" ? "#2e9e5b" : ink,
      hair: soft(dark ? ".35" : ".35"), overlay: hx(ov), bgA: bg, bgB: bg,
      frameLine: dark ? "rgba(255,255,255,.55)" : rgba(ink, .45)
    };
  }
  var SOLIDS = [
    solidTheme("solid-white", "White", "#ffffff", "green"),
    solidTheme("solid-pink", "Pink", "#ff4f7b", "navy"),
    solidTheme("solid-green", "Green", "#2e9e5b", "navy"),
    solidTheme("solid-navy", "Navy", "#13294b", "white"),
    solidTheme("solid-royal", "Royal Blue", "#1d4ed8", "white"),
    solidTheme("solid-red", "Red", "#c8102e", "white"),
    solidTheme("solid-purple", "Purple", "#5b2a86", "white"),
    solidTheme("solid-orange", "Orange", "#f28c28", "navy"),
    solidTheme("solid-gold", "Gold", "#d4a93a", "navy"),
    solidTheme("solid-maroon", "Maroon", "#7a1f3d", "white"),
    solidTheme("solid-teal", "Teal", "#0e7c7b", "white"),
    solidTheme("solid-gray", "Gray", "#5f6873", "white")
  ];
  var THEME_BY_KEY = {}; THEMES.concat(SOLIDS).forEach(function (t) { THEME_BY_KEY[t.key] = t; });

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
  function sectionFor(d, key) { return key === "sr" ? d.senior_elite : key === "jr" ? d.junior_elite : key === "9" ? d.level9 : key === "8" ? d.level8 : d; }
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
  function levelOf(p) { if (p && p.custom) return p.lv; return LEVEL_BY_KEY[p.level] || LEVEL_BY_KEY["10"]; }
  // ---------- Custom (unranked) gymnasts (preview, Dec 14, 2026) ----------
  // A parent types her name, level and gym. Custom cards show only what the parent typed: no stars, no rank,
  // no ranking wording, no Top %, no event ranking boxes. Stored by the API as athlete_id "custom-<uuid>".
  var CUSTOM_LEVELS = ["Level 1", "Level 2", "Level 3", "Level 4", "Level 5", "Level 6", "Level 7", "Level 8", "Level 9", "Level 10", "Elite", "Other"];
  function isCustom(p) { return !!(p && p.custom); }
  function uuid4() { if (crypto.randomUUID) return crypto.randomUUID(); var a = new Uint8Array(16); crypto.getRandomValues(a); a[6] = (a[6] & 15) | 64; a[8] = (a[8] & 63) | 128; var h = [].map.call(a, function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join(""); return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20); }
  function makeCustom(o) {
    var name = String(o.name || "").trim().replace(/\s+/g, " ").slice(0, 60), level = CUSTOM_LEVELS.indexOf(o.level) >= 0 ? o.level : "Other", gym = String(o.gym || "").trim().replace(/\s+/g, " ").slice(0, 60);
    var other = level === "Other";
    return {
      id: o.id || "custom-" + uuid4(), custom: true, name: name, n: norm(name), level: "custom", gym: gym, cs: "",
      lv: { key: "custom", label: other ? "" : level, apiLabel: level, short: other ? "" : level, word: other ? "" : level.toUpperCase() },
      aa: { rank: null, stars: "NR", total: 0 },
      events: EVENTS.map(function (e) { return { key: e.key, label: e.label, abbr: e.abbr, rank: null, stars: "NR", total: 0, unknown: false }; })
    };
  }
  function apiLevel(p) { return isCustom(p) ? p.lv.apiLabel : levelOf(p).label; }
  function nextLevelWord(p) {
    var l = levelOf(p).label, m = /^Level (\d+)$/.exec(l || "");
    if (m) return +m[1] >= 10 ? "ELITE" : "LEVEL " + (+m[1] + 1);
    if (/Junior Elite/.test(l)) return "SENIOR ELITE";
    return "NEXT LEVEL";
  }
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
  // Level order, lowest first. A gymnast who moves up (8 -> 9 -> 10 -> Junior -> Senior Elite) keeps her PRO.
  var LEVEL_ORDER = ["8", "9", "10", "jr", "sr"];
  function isMoveUp(toKey, fromKey) {
    var a = LEVEL_ORDER.indexOf(toKey), b = LEVEL_ORDER.indexOf(fromKey);
    return a >= 0 && b >= 0 && a >= b;
  }
  // Her own level first, then the levels above it, nearest first.
  function findMovedUp(name, levelKey) {
    var start = LEVEL_ORDER.indexOf(levelKey);
    if (start < 0) return null;
    for (var i = start; i < LEVEL_ORDER.length; i++) { var p = findByName(name, LEVEL_ORDER[i]); if (p) return p; }
    return null;
  }
  // Master preview account only: a fictional sample gymnast (not from rankings.json, never searchable).
  var MASTER_SAMPLE_ID = "master-sample-maya-collins";
  function masterSample() {
    var ev = function (key, label, abbr, rank, total) { return { key: key, label: label, abbr: abbr, rank: rank, stars: { vault: 4.5, bars: 4, beam: 5, floor: 4.5 }[key], total: total, unknown: false }; };
    return {
      id: MASTER_SAMPLE_ID, name: "Maya Collins", n: "maya collins", level: "10", cs: "C", masterSample: true,
      aa: { rank: 12, stars: 5, total: 1712 },
      events: [ev("vault", "Vault", "VT", 8, 1694), ev("bars", "Bars", "UB", 19, 1703), ev("beam", "Beam", "BB", 14, 1708), ev("floor", "Floor", "FX", 11, 1699)]
    };
  }
  function isMaster(s) { return !!(s && s.plan === "master"); }
  function isFree(s) { return !!(s && typeof s.plan === "string" && s.plan.indexOf("free_") === 0); }
  function freeCodeName(s) { return isFree(s) ? s.plan.slice(5).toUpperCase() : ""; }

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
  var state = { tab: "studio", profileId: null, claimAthlete: null, method: "ig", code: "", claimPhoto: "", claimShot: "",
    studio: { id: null, type: "only", board: "full", theme: "d1", school: "", sample: true, zoom: 100, posy: 50, posx: 50, status: "C", college: "", classYear: "2028", commitPhoto: false, crest: "off", crestPos: "left", collegeCustom: false, layout: "bottom", crestAt: null, crestSize: "m", crestScale: 1, crestStyle: "badge" } };
  var pickers = {};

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
  // white = PRO star panel (Dec 14, 2026): filled stars solid white, unfilled part / empty stars faint white (30%).
  function drawStars(ctx, x, y, size, gap, value, P, white) {
    var n = starNumber(value), on = white ? "#ffffff" : P.accentText, off = white ? "rgba(255,255,255,.3)" : P.starEmpty;
    for (var i = 1; i <= 5; i++) {
      var sx = x + (i - 1) * (size + gap);
      starPath(ctx, sx, y, size); ctx.fillStyle = off; ctx.fill();
      var f = n !== null && n >= i ? 1 : n !== null && n >= i - 0.5 ? 0.5 : 0;
      if (f) { ctx.save(); starPath(ctx, sx, y, size); ctx.clip(); ctx.fillStyle = on; ctx.fillRect(sx, y, size * f, size); ctx.restore(); }
      starPath(ctx, sx, y, size); ctx.lineWidth = Math.max(2, size * 0.075); ctx.lineJoin = "round"; ctx.strokeStyle = white ? (f ? "#ffffff" : "rgba(255,255,255,.3)") : P.accentText; ctx.stroke();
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

  function drawSolidBackground(ctx, t) {
    ctx.fillStyle = t.bgA; ctx.fillRect(0, 0, W, H);
    rrect(ctx, 44, 44, W - 88, H - 88, 40); ctx.lineWidth = 3; ctx.strokeStyle = t.frameLine; ctx.stroke();
    rrect(ctx, 56, 56, W - 112, H - 112, 30); ctx.lineWidth = 1.5; ctx.globalAlpha = 0.6; ctx.strokeStyle = t.frameLine; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function drawBackground(ctx, t) {
    if (t.solid) { drawSolidBackground(ctx, t); return; }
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
  function imgW(img) { return img.naturalWidth || img.width; }
  function imgH(img) { return img.naturalHeight || img.height; }
  // Draw img at (x, y, w, h) on a cw x ch canvas. Any photo edge that lands inside the canvas is feathered to
  // transparent on an offscreen canvas, so a zoomed-out / fitted photo melts into the card background (no hard box edges).
  var featherCache = {};
  function drawFeathered(ctx, img, x, y, w, h, cw, ch, fw) {
    var inL = x > 0.5, inT = y > 0.5, inR = x + w < cw - 0.5, inB = y + h < ch - 0.5;
    if (!inL && !inT && !inR && !inB) { ctx.drawImage(img, x, y, w, h); return; }
    var key = cw + "x" + ch, cv = featherCache[key];
    if (!cv) { cv = featherCache[key] = document.createElement("canvas"); cv.width = cw; cv.height = ch; }
    var f = cv.getContext("2d");
    f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, cw, ch);
    f.drawImage(img, x, y, w, h);
    f.globalCompositeOperation = "destination-in";
    fw = Math.max(6, Math.min(fw, w * 0.42, h * 0.42));
    function ramp(x0, y0, x1, y1) {
      var g = f.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.3, "rgba(255,255,255,.2)"); g.addColorStop(0.65, "rgba(255,255,255,.66)"); g.addColorStop(1, "rgba(255,255,255,1)");
      f.fillStyle = g; f.fillRect(0, 0, cw, ch);
    }
    if (inL) ramp(x, 0, x + fw, 0);
    if (inR) ramp(x + w, 0, x + w - fw, 0);
    if (inT) ramp(0, y, 0, y + fw);
    if (inB) ramp(0, y + h, 0, y + h - fw);
    f.globalCompositeOperation = "source-over";
    ctx.drawImage(cv, 0, 0);
  }
  function drawPhoto(ctx, img, s, t, mode) {
    var iw = imgW(img), ih = imgH(img), sc = Math.max(W / iw, H / ih) * (s.zoom / 100);
    var dw = iw * sc, dh = ih * sc;
    var px = photoLeft(s, dw), py = photoTop(s, dh);
    if (img.__soft || px > 0.5 || py > 0.5 || px + dw < W - 0.5 || py + dh < H - 0.5) drawPhotoBackdrop(ctx, t);
    drawFeathered(ctx, img, px, py, dw, dh, W, H, Math.min(dw, dh) * 0.16);
    var o = t.overlay.join(",");
    if (mode === "commit") {
      ctx.fillStyle = "rgba(" + o + ",.55)"; ctx.fillRect(0, 0, W, H);
      var gc = ctx.createLinearGradient(0, 0, 0, H); gc.addColorStop(0, "rgba(" + o + ",.55)"); gc.addColorStop(0.45, "rgba(" + o + ",.05)"); gc.addColorStop(0.62, "rgba(" + o + ",.35)"); gc.addColorStop(1, "rgba(" + o + ",.9)");
      ctx.fillStyle = gc; ctx.fillRect(0, 0, W, H);
    } else if (s.layout === "top") {
      // Top Stats: strong scrim behind the stats in the upper section, light footer scrim, wide-open lower photo.
      var tt = ctx.createLinearGradient(0, 0, 0, 1240); tt.addColorStop(0, "rgba(" + o + ",.9)"); tt.addColorStop(0.5, "rgba(" + o + ",.8)"); tt.addColorStop(0.8, "rgba(" + o + ",.34)"); tt.addColorStop(1, "rgba(" + o + ",0)");
      ctx.fillStyle = tt; ctx.fillRect(0, 0, W, 1240);
      var tb = ctx.createLinearGradient(0, 1450, 0, H); tb.addColorStop(0, "rgba(" + o + ",0)"); tb.addColorStop(0.4, "rgba(" + o + ",.7)"); tb.addColorStop(1, "rgba(" + o + ",.95)");
      ctx.fillStyle = tb; ctx.fillRect(0, 1450, W, H - 1450);
    } else if (s.layout === "minimal") {
      // Minimal: header scrim + a compact bottom scrim, so most of the card is open photo.
      var mt = ctx.createLinearGradient(0, 0, 0, 560); mt.addColorStop(0, "rgba(" + o + ",.8)"); mt.addColorStop(1, "rgba(" + o + ",0)");
      ctx.fillStyle = mt; ctx.fillRect(0, 0, W, 560);
      var mb = ctx.createLinearGradient(0, 1180, 0, H); mb.addColorStop(0, "rgba(" + o + ",0)"); mb.addColorStop(0.42, "rgba(" + o + ",.78)"); mb.addColorStop(1, "rgba(" + o + ",.96)");
      ctx.fillStyle = mb; ctx.fillRect(0, 1180, W, H - 1180);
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
    if (t.solid) { ctx.fillStyle = t.bgA; ctx.fillRect(0, 0, W, H); return; }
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
    // PRO cards carry no D1 logo / "D1 GYM RECRUITS" wordmark header (Dec 14, 2026): only a small label above the kicker.
    var L = 76;
    ctx.fillStyle = P.sub; ctx.font = "800 22px " + BODY; spaced(ctx, "WOMEN\u2019S GYMNASTICS RECRUITING", L, 300, 3.2, "left");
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
    if (!lv) return;
    var lite = P.light && !P.solid; // solid colors carry their own pill colors
    var lvl = { size: 25, sp: 3, padX: 26, fill: lite ? "#edf8f1" : P.chip, stroke: lite ? "#2e9e5b" : P.chipLine, lw: 3, color: lite ? "#1f5c3a" : P.chipInk };
    var w = pill(ctx, lv, x, y, ph, lvl), px = x + w + 14;
    var cs = o.cs != null ? o.cs : p.cs;
    if (cs === "S") pill(ctx, "SIGNED", px, y, ph, { size: 25, sp: 3, padX: 26, fill: P.light ? "#1f5c3a" : P.accent, stroke: P.light ? "#1f5c3a" : P.accent, color: P.light ? "#ffffff" : P.onAccent });
    else if (cs === "C") pill(ctx, "VERBALLY COMMITTED", px, y, ph, { size: 25, sp: 3, padX: 26, fill: P.light ? "#ffffff" : "rgba(255,255,255,.06)", stroke: P.accent, lw: 3.5, color: P.light ? "#1f5c3a" : P.ink });
    return (cs === "S" || cs === "C") ? px + pillWidth(ctx, cs === "S" ? "SIGNED" : "VERBALLY COMMITTED", 25, 3, 26) - x : w;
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
    // No @handle on PRO cards (Dec 14, 2026): the site pill sits centred.
    var pw = pillWidth(ctx, "D1GYMRECRUITS.COM", 30, 2, 32);
    pill(ctx, "D1GYMRECRUITS.COM", L + (CW - pw) / 2, fy + 26, 60, { size: 30, sp: 2, padX: 32, fill: P.accent, color: P.onAccent });
    ctx.fillStyle = P.ink2; ctx.font = "600 24px " + BODY; ctx.textAlign = "center";
    var lv = levelOf(p).label;
    if (isCustom(p)) { var ln = [p.gym, lv].filter(Boolean).join("  \u00b7  "); if (ln) ctx.fillText(ln, L + CW / 2, fy + 124); return; }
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
  // Rank square text (Dec 14, 2026): on the standard Full Card and Single Event cards the # rank number is
  // replaced by stars, the ranking label and the event.
  function rankingLabel(p) { return levelOf(p).label + " National Ranking"; }

  // Full card (live v2 rules): All-Around hero + four event cells.
  function drawFull(ctx, P, p, logo) {
    var L = 76, R = 1004, CW = 928;
    drawHeader(ctx, P, logo, !P.light); drawKicker(ctx, P, seasonLabel(DATA.updated) + "  NATIONAL RANKINGS");
    drawLevelPills(ctx, P, p, L, 450);
    var nm = drawName(ctx, P, p.name, 610, 108, 66, CW, "left", false);
    var hy = Math.max(648, nm.bottom + 38), hh = 318 - (hy - 648);
    drawFullHero(ctx, P, p, L, hy, CW, hh);
    var sy = hy + hh + 52, label = "EVENT NATIONAL RANKINGS";
    ctx.fillStyle = P.light && !P.solid ? "#2e9e5b" : P.accentText; ctx.font = "800 26px " + BODY;
    var lw = spacedWidth(ctx, label, 4); spaced(ctx, label, L + CW / 2, sy, 4, "center");
    ctx.lineWidth = 2; ctx.strokeStyle = P.light && !P.solid ? "#bfe3cd" : P.hair;
    ctx.beginPath(); ctx.moveTo(L, sy - 9); ctx.lineTo(L + CW / 2 - lw / 2 - 22, sy - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L + CW / 2 + lw / 2 + 22, sy - 9); ctx.lineTo(R, sy - 9); ctx.stroke();
    var gx = 24, gy = 24, cw = (CW - gx) / 2, ch = 228, top = sy + 30;
    p.events.forEach(function (ev, e) {
      var x0 = L + (e % 2) * (cw + gx), y0 = top + Math.floor(e / 2) * (ch + gy);
      rrect(ctx, x0, y0, cw, ch, 32); ctx.fillStyle = P.cell; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.cellLine; ctx.stroke();
      pill(ctx, ev.label.toUpperCase(), x0 + 26, y0 + 24, 42, { size: 21, sp: 3, padX: 20, fill: P.chip, stroke: P.chipLine, lw: 2, color: P.chipInk });
      var has = ev.rank != null, tp = has ? topPercent(ev.rank, ev.total) : null;
      if (tp) { var pw = pillWidth(ctx, tp.toUpperCase(), 21, 1.8, 18); pill(ctx, tp.toUpperCase(), x0 + cw - 26 - pw, y0 + 24, 42, { size: 21, sp: 1.8, padX: 18, fill: P.second, color: P.onSecond }); }
      if (has) {
        // Stars, ranking label, event (no # rank number, no "of N ranked"). Pills stay.
        drawStars(ctx, x0 + 26, y0 + 88, 34, 6, ev.stars, P);
        var evRankLabel = rankingLabel(p);
        ctx.fillStyle = P.ink2; ctx.textAlign = "left";
        ctx.font = "800 " + fitFont(ctx, evRankLabel, 800, BODY, 23, 17, cw - 52) + "px " + BODY;
        ctx.fillText(evRankLabel, x0 + 26, y0 + 158);
        ctx.fillStyle = P.ink;
        ctx.font = "800 " + fitFont(ctx, ev.label, 800, DISPLAY, 34, 24, cw - 52) + "px " + DISPLAY;
        ctx.fillText(ev.label, x0 + 26, y0 + 198);
      } else {
        var t = ev.unknown ? "\u2014" : "NR";
        ctx.fillStyle = P.accentText; ctx.textAlign = "left"; fitFont(ctx, t, 800, DISPLAY, 88, 48, cw - 52); ctx.fillText(t, x0 + 26, y0 + 134);
        ctx.fillStyle = P.ink; ctx.font = "700 24px " + BODY; ctx.textAlign = "left"; ctx.fillText(ev.unknown ? "Not available" : "No score", x0 + 26, y0 + 192);
      }
    });
    drawFooter(ctx, P, p, top + 2 * ch + gy + 34);
  }
  // Full card All-Around panel: header stays; stars, ranking label and event replace the # rank (no rank number).
  function drawFullHero(ctx, P, p, x, y, w, h) {
    var row = boardRow(p, "aa");
    ctx.save(); if (P.light) { ctx.shadowColor = "rgba(255,79,123,.18)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10; }
    rrect(ctx, x, y, w, h, 40); ctx.fillStyle = P.panel; ctx.fill(); ctx.restore();
    rrect(ctx, x, y, w, h, 40); ctx.lineWidth = 4; ctx.strokeStyle = P.panelLine; ctx.stroke();
    ctx.fillStyle = P.ink2; ctx.font = "800 27px " + BODY;
    spaced(ctx, "ALL-AROUND \u00b7 NATIONAL RANKING", x + 40, y + 60, 3.4, "left");
    ctx.beginPath(); ctx.moveTo(x + 40, y + 86); ctx.lineTo(x + w - 40, y + 86); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var has = row.rank != null, rx = x + 486;
    if (!has) {
      // Unranked All-Around: same "Not Ranked" panel as before.
      var txt = "Not Ranked";
      ctx.fillStyle = P.accentText;
      var rs = fitFont(ctx, txt, 800, DISPLAY, 92, 60, 410);
      ctx.font = "800 " + rs + "px " + DISPLAY; ctx.textAlign = "left";
      ctx.fillText(txt, x + 40, y + 86 + (h - 86 + rs * 0.72) / 2);
      ctx.fillStyle = P.ink; ctx.font = "700 27px " + BODY;
      ctx.fillText("Complete a four-event", rx, y + 86 + (h - 86) / 2 - 6); ctx.fillText("all-around to be ranked", rx, y + 86 + (h - 86) / 2 + 32);
      return;
    }
    // With a Top % pill the stack stays left and the pill sits on the right, centered vertically;
    // without one the stack is centered in the panel.
    var tp = topPercent(row.rank, row.total);
    var lab = rankingLabel(p), starW = 5 * 54 + 4 * 9;
    ctx.font = "800 " + fitFont(ctx, lab, 800, BODY, 30, 22, 420) + "px " + BODY;
    var labW = ctx.measureText(lab).width;
    ctx.font = "800 " + fitFont(ctx, "All-Around", 800, DISPLAY, 46, 32, 420) + "px " + DISPLAY;
    var evW = ctx.measureText("All-Around").width;
    var stackW = Math.max(starW, labW, evW);
    var sx = tp ? x + 44 : Math.round(x + (w - stackW) / 2);
    drawStars(ctx, tp ? sx : Math.round(sx + (stackW - starW) / 2), y + 112, 54, 9, row.stars, P);
    ctx.fillStyle = P.ink2; ctx.textAlign = "left";
    ctx.font = "800 " + fitFont(ctx, lab, 800, BODY, 30, 22, 420) + "px " + BODY;
    ctx.fillText(lab, tp ? sx : Math.round(sx + (stackW - labW) / 2), y + 214);
    ctx.fillStyle = P.accentText;
    ctx.font = "800 " + fitFont(ctx, "All-Around", 800, DISPLAY, 46, 32, 420) + "px " + DISPLAY;
    ctx.fillText("All-Around", tp ? sx : Math.round(sx + (stackW - evW) / 2), y + 270);
    if (tp) pill(ctx, tp.toUpperCase(), rx, Math.round(y + 191 - 28), 56, { size: 25, sp: 2.4, padX: 24, fill: P.second, color: P.onSecond });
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
    var tp = topPercent(one.rank, one.total);
    if (one.rank == null) {
      ctx.fillStyle = P.accentText; ctx.textAlign = "center"; ctx.font = "800 120px " + DISPLAY; ctx.fillText("Not Ranked", cx, y0 + 132 + (h - 132) / 2 + 40);
      drawFooter(ctx, P, p, FY);
      return;
    }
    var rankLabel = rankingLabel(p), sz = 112, sg = 18, pillH = 66, labS = 50, evS = 76;
    var tot = sz + 50 + labS * 0.74 + 34 + evS * 0.74 + (tp ? 60 + pillH : 0), top = y0 + 132 + (h - 132 - tot) / 2;
    drawStars(ctx, cx - (5 * sz + 4 * sg) / 2, top, sz, sg, one.stars, P);
    var ly = top + sz + 50 + labS * 0.74;
    ctx.fillStyle = P.ink2; ctx.textAlign = "center";
    ctx.font = "800 " + fitFont(ctx, rankLabel, 800, BODY, labS, 32, CW - 120) + "px " + BODY;
    ctx.fillText(rankLabel, cx, ly);
    var ey = ly + 34 + evS * 0.74;
    ctx.fillStyle = P.accentText;
    ctx.font = "800 " + fitFont(ctx, one.label, 800, DISPLAY, evS, 44, CW - 120) + "px " + DISPLAY;
    ctx.fillText(one.label, cx, ey);
    var ny = ey + 60;
    if (tp) { pill(ctx, tp.toUpperCase(), cx, ny, pillH, { size: 30, sp: 3, padX: 40, fill: P.second, color: P.onSecond, align: "center" }); }
    drawFooter(ctx, P, p, FY);
  }
  // Pro: Photo Overlay (3 Story Board layouts: Bottom Stats, Top Stats, Minimal).
  var topStatsEnd = 1100, photoStatsTop = 860;
  // Compact bottom bar: rank + stars + Top % for one board row (Minimal layout).
  function drawCompactBar(ctx, P, row, x, y, w, h) {
    rrect(ctx, x, y, w, h, 36); ctx.fillStyle = P.panel; ctx.fill();
    rrect(ctx, x, y, w, h, 36); ctx.lineWidth = 3.5; ctx.strokeStyle = P.panelLine; ctx.stroke();
    var has = row.rank != null;
    ctx.fillStyle = P.ink2; ctx.font = "800 22px " + BODY;
    spaced(ctx, String(row.label).toUpperCase() + " \u00b7 NATIONAL RANK", x + 38, y + 44, 3, "left");
    var txt = has ? "#" + row.rank : "Not Ranked";
    ctx.fillStyle = P.accentText; fitFont(ctx, txt, 800, DISPLAY, has ? 96 : 60, 44, 340); ctx.textAlign = "left";
    ctx.fillText(txt, x + 38, y + h - 26);
    if (!has) return;
    var ss = 52, sg = 8, sx = x + w - 38 - (5 * ss + 4 * sg), sy = y + 26;
    drawStars(ctx, sx, sy, ss, sg, row.stars, P);
    var tp = topPercent(row.rank, row.total), py = sy + ss + 14, ph = 40, tx = sx;
    if (tp) tx += 12 + pill(ctx, tp.toUpperCase(), sx, py, ph, { size: 20, sp: 2, padX: 18, fill: P.second, color: P.onSecond });
    ctx.fillStyle = P.ink; ctx.font = "700 22px " + BODY; ctx.textAlign = "left"; ctx.fillText("of " + fmtInt(row.total) + " ranked", tx, py + 28);
  }
  // ---------- Custom gymnast Photo Overlay: her own typed meet scores fill the space the ranking panel uses ----------
  var MY_EVENTS = [{ k: "aa", label: "All-Around" }, { k: "vault", label: "Vault" }, { k: "bars", label: "Bars" }, { k: "beam", label: "Beam" }, { k: "floor", label: "Floor" }];
  function myOf(s) { if (!s.my) s.my = { meet: "", feat: "aa", aa: "", vault: "", bars: "", beam: "", floor: "", note: "", medals: {}, aaAuto: false }; if (!s.my.medals) s.my.medals = {}; return s.my; }
  // All-Around auto-fill: sum of Vault + Bars + Beam + Floor, only when all four are valid scores (3 decimals).
  function aaAutoValue(my) {
    var sum = 0, ev = ["vault", "bars", "beam", "floor"];
    for (var i = 0; i < 4; i++) { var v = String(my[ev[i]] || "").trim(); if (!/^\d{1,2}(\.\d{0,3})?$/.test(v) || !isFinite(parseFloat(v))) return ""; sum += Math.round(parseFloat(v) * 1000); }
    return (sum / 1000).toFixed(3);
  }
  function syncAutoAA(my) { if (my.aaAuto || !String(my.aa || "").trim()) { my.aa = aaAutoValue(my); my.aaAuto = true; } }
  function myHasContent(s) { var my = myOf(s); return ["meet", "aa", "vault", "bars", "beam", "floor"].some(function (k) { return String(my[k] || "").trim(); }) || Object.keys(my.medals).some(function (k) { return my.medals[k]; }); }
  function meetScoreMode(s, p) { return !!p && (isCustom(p) || (s.type === "photo" && myHasContent(s))); }
  // Meet Score quick start, preview only: until she types any score, the preview shows a clearly fictional sample of entered meet scores.
  // Never drawn while exporting, so the sample is never in a saved image (empty score panels still never appear there).
  var SAMPLE_MY = { meet: "Sample Meet", feat: "aa", aa: "38.000", vault: "9.500", bars: "9.500", beam: "9.500", floor: "9.500", note: "", medals: {}, aaAuto: false };
  function sampleScoresOn(s) {
    if (exporting || s.type !== "only" || s.preset !== "meet" || !addOf(s).scores) return false;
    var my = myOf(s);
    return !MY_EVENTS.some(function (e) { return String(my[e.k] || "").trim(); }) && !Object.keys(my.medals).some(function (k) { return my.medals[k]; });
  }
  function drawSampleTag(ctx, x, y, w) { // small pink "SAMPLE" pill at the top-right of the sample panel
    var tw = 150, th = 46, tx = x + w - 24 - tw, ty = y + 24;
    rrect(ctx, tx, ty, tw, th, 23); ctx.fillStyle = "#ff4f7b"; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 24px " + BODY; ctx.textBaseline = "middle"; spaced(ctx, "SAMPLE", tx + tw / 2, ty + th / 2 + 1, 3, "center"); ctx.textBaseline = "alphabetic";
  }
  // ---------- Medal stickers (1st gold, 2nd silver, 3rd bronze) on the meet-score tiles ----------
  var MEDAL = { 1: { t: "1st", hi: "#fff4c2", mid: "#e9bd4a", lo: "#b8860b", edge: "#8a6410", ink: "#6b4a08", rib: "#ff4f7b" },
    2: { t: "2nd", hi: "#ffffff", mid: "#cfd6dd", lo: "#98a3ad", edge: "#6f7a84", ink: "#3f4a54", rib: "#2e9e5b" },
    3: { t: "3rd", hi: "#f8dcc4", mid: "#d9915a", lo: "#a5622f", edge: "#7a4520", ink: "#5e3416", rib: "#2e9e5b" } };
  var medalBoxes = []; // last rendered medal boxes + the score number boxes they must not cover (tests)
  function drawMedal(ctx, cx, cy, r, place) {
    var M = MEDAL[place]; if (!M) return;
    ctx.save();
    // ribbons
    ctx.fillStyle = M.rib; var rw = r * 0.42;
    [[-1], [1]].forEach(function (sg) { var k = sg[0]; ctx.beginPath(); ctx.moveTo(cx + k * r * 0.12, cy - r * 0.2); ctx.lineTo(cx + k * (r * 0.12 + rw), cy - r * 1.55); ctx.lineTo(cx + k * (r * 0.12 + rw * 1.9), cy - r * 1.55); ctx.lineTo(cx + k * (r * 0.12 + rw * 0.9), cy - r * 0.05); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = "rgba(255,255,255,.35)";
    var g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, M.hi); g.addColorStop(0.55, M.mid); g.addColorStop(1, M.lo);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.08); ctx.strokeStyle = M.edge; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.lineWidth = Math.max(1.5, r * 0.05); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.stroke();
    ctx.fillStyle = M.ink; ctx.font = "800 " + Math.round(r * 0.78) + "px " + DISPLAY; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(M.t, cx, cy + r * 0.04); ctx.textBaseline = "alphabetic";
    ctx.restore();
  }
  function textBoxOf(ctx, t, x, y, align) { var m = ctx.measureText(t), w = m.width, asc = m.actualBoundingBoxAscent || 40, l = align === "center" ? x - w / 2 : x; return { l: l, r: l + w, t: y - asc, b: y + (m.actualBoundingBoxDescent || 4) }; }
  // medal on the top-right corner of a tile; shrinks if needed so it never covers the score number
  function medalOnTile(ctx, place, tile, numBox, r) {
    if (!place) return;
    var cx = tile.r - r - 8, cy = tile.t + r * 1.6 + 4; // inside the tile, ribbons included
    var box = function () { return { l: cx - r, r: cx + r, t: cy - r, b: cy + r }; };
    var hit = function (b) { return numBox && b.l < numBox.r + 6 && b.r > numBox.l - 6 && b.t < numBox.b + 6 && b.b > numBox.t - 6; };
    while (hit(box()) && r > 18) { r -= 2; cx = tile.r - r - 8; cy = tile.t + r * 1.6 + 4; }
    drawMedal(ctx, cx, cy, r, place);
    medalBoxes.push({ place: place, l: cx - r, t: cy - r * 1.6, r: cx + r, b: cy + r, num: numBox, tile: tile });
  }
  function myLabel(k) { for (var i = 0; i < MY_EVENTS.length; i++) if (MY_EVENTS[i].k === k) return MY_EVENTS[i].label; return "All-Around"; }
  function drawMyPanel(ctx, P, x, y, w, h) {
    ctx.save(); if (P.light) { ctx.shadowColor = "rgba(255,79,123,.18)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10; }
    rrect(ctx, x, y, w, h, 40); ctx.fillStyle = P.panel; ctx.fill(); ctx.restore();
    rrect(ctx, x, y, w, h, 40); ctx.lineWidth = 4; ctx.strokeStyle = P.panelLine; ctx.stroke();
  }
  function drawMyHero(ctx, P, p, s, x, y, w, h) {
    var my = myOf(s), lab = myLabel(my.feat), meet = String(my.meet || "").trim(), sc = String(my[my.feat] || "").trim();
    drawMyPanel(ctx, P, x, y, w, h);
    ctx.fillStyle = P.ink2; ctx.font = "800 27px " + BODY;
    var head = (lab + " \u00b7 " + (meet || "Meet Score")).toUpperCase(), hs = 3.4; while (hs > 1 && spacedWidth(ctx, head, hs) > w - 80) hs -= 0.4;
    if (spacedWidth(ctx, head, hs) > w - 80) { ctx.font = "800 " + fitFont(ctx, head, 800, BODY, 27, 18, w - 80) + "px " + BODY; }
    spaced(ctx, head, x + 40, y + 60, hs, "left");
    ctx.beginPath(); ctx.moveTo(x + 40, y + 86); ctx.lineTo(x + w - 40, y + 86); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var area = h - 86, txt = sc || "\u2014";
    ctx.fillStyle = "#ffffff"; var rs = fitFont(ctx, txt, 800, DISPLAY, Math.min(200, Math.round(area * 0.78)), 60, 430);
    ctx.font = "800 " + rs + "px " + DISPLAY; ctx.textAlign = "left"; var sby = y + 86 + (area + rs * 0.72) / 2; ctx.fillText(txt, x + 40, sby);
    medalOnTile(ctx, my.medals[my.feat], { l: x, t: y, r: x + w, b: y + h }, sc ? textBoxOf(ctx, txt, x + 40, sby, "left") : null, 46);
    var rx = x + 500, cw = x + w - 40 - rx, ph = 54, colH = ph + (p.gym ? 20 + 30 : 0), ct = y + 86 + (area - colH) / 2;
    pill(ctx, lab.toUpperCase(), rx, ct, ph, { size: 24, sp: 2.4, padX: 24, fill: P.second, color: P.onSecond });
    var ty = ct + ph;
    if (p.gym) { ctx.fillStyle = P.ink2; ctx.font = "700 " + fitFont(ctx, p.gym, 700, BODY, 27, 18, cw) + "px " + BODY; ctx.textAlign = "left"; ty += 20 + 26; ctx.fillText(p.gym, rx, ty); }
  }
  function drawMyChips(ctx, P, s, y, h) {
    var L = 76, CW = 928, gap = 16, cw = (CW - gap * 3) / 4, my = myOf(s);
    MY_EVENTS.slice(1).forEach(function (e, i) {
      var x = L + i * (cw + gap), v = String(my[e.k] || "").trim();
      rrect(ctx, x, y, cw, h, 26); ctx.fillStyle = P.cell; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.cellLine; ctx.stroke();
      ctx.fillStyle = P.ink2; ctx.font = "800 21px " + BODY; spaced(ctx, e.label.toUpperCase(), x + cw / 2, y + 40, 3, "center");
      var t = v || "\u2014"; ctx.fillStyle = v ? ("#ffffff") : P.ink2; fitFont(ctx, t, 800, DISPLAY, 54, 30, cw - 24); ctx.textAlign = "center"; ctx.fillText(t, x + cw / 2, y + h / 2 + 44);
      if (e.k !== my.feat) medalOnTile(ctx, my.medals[e.k], { l: x, t: y, r: x + cw, b: y + h }, v ? textBoxOf(ctx, t, x + cw / 2, y + h / 2 + 44, "center") : null, 32);
    });
  }
  function drawMyBar(ctx, P, p, s, x, y, w, h) {
    var my = myOf(s), lab = myLabel(my.feat), meet = String(my.meet || "").trim(), sc = String(my[my.feat] || "").trim();
    drawMyPanel(ctx, P, x, y, w, h);
    ctx.fillStyle = P.ink2; ctx.font = "800 22px " + BODY; var head = (lab + " \u00b7 " + (meet || "Meet Score")).toUpperCase();
    ctx.font = "800 " + fitFont(ctx, head, 800, BODY, 22, 15, w - 80) + "px " + BODY; spaced(ctx, head, x + 38, y + 44, 2.6, "left");
    var txt = sc || "\u2014"; ctx.fillStyle = "#ffffff"; fitFont(ctx, txt, 800, DISPLAY, 96, 44, 360); ctx.textAlign = "left"; ctx.fillText(txt, x + 38, y + h - 26);
    medalOnTile(ctx, my.medals[my.feat], { l: x, t: y, r: x + w, b: y + h }, sc ? textBoxOf(ctx, txt, x + 38, y + h - 26, "left") : null, 36);
    var px = x + 450; pill(ctx, lab.toUpperCase(), px, y + 62, 46, { size: 21, sp: 2, padX: 20, fill: P.second, color: P.onSecond });
    var sub = p.gym; if (sub) { ctx.fillStyle = P.ink; ctx.font = "800 " + fitFont(ctx, sub, 800, BODY, 28, 18, x + w - 38 - px) + "px " + BODY; ctx.textAlign = "left"; ctx.fillText(sub, px, y + 146); }
  }
  function drawPhotoCardCustom(ctx, t, p, logo, photo, s) {
    medalBoxes = [];
    var L = 76, CW = 928, FY = 1562, P = palette(t, true), lay = s.layout === "top" || s.layout === "minimal" ? s.layout : "bottom";
    if (photo) drawPhoto(ctx, photo, s, t, "photo"); else drawPlaceholder(ctx, t, logo);
    drawHeader(ctx, P, logo, true); drawKicker(ctx, P, seasonLabel(DATA.updated) + "  SEASON");
    if (lay === "top") {
      drawLevelPills(ctx, P, p, L, 450);
      var tn = drawName(ctx, P, p.name, levelOf(p).word ? 610 : 560, 108, 66, CW, "left", false);
      var hy = Math.max(levelOf(p).word ? 648 : 598, tn.bottom + 38);
      drawMyHero(ctx, P, p, s, L, hy, CW, 260); drawMyChips(ctx, P, s, hy + 260 + 22, 138); topStatsEnd = hy + 260 + 22 + 138;
      drawFooter(ctx, P, p, FY); return;
    }
    if (lay === "minimal") {
      var bh = 164, by = FY - 40 - bh;
      drawMyBar(ctx, P, p, s, L, by, CW, bh);
      var mn = drawName(ctx, P, p.name, by - 38, 104, 64, CW, "left", true);
      photoStatsTop = Math.round(mn.top - 30 - 54); drawLevelPills(ctx, P, p, L, photoStatsTop); if (!levelOf(p).word) photoStatsTop = Math.round(mn.top - 20);
      drawFooter(ctx, P, p, FY); return;
    }
    var chipY = FY - 34 - 144; drawMyChips(ctx, P, s, chipY, 144);
    var panelTop = chipY - 24 - 260; drawMyHero(ctx, P, p, s, L, panelTop, CW, 260);
    var nm = drawName(ctx, P, p.name, panelTop - 40, 120, 70, CW, "left", true);
    photoStatsTop = Math.round(nm.top - 34 - 54); drawLevelPills(ctx, P, p, L, photoStatsTop); if (!levelOf(p).word) photoStatsTop = Math.round(nm.top - 20);
    drawFooter(ctx, P, p, FY);
  }
  function drawPhotoCard(ctx, t, p, logo, photo, s) {
    if (meetScoreMode(s, p)) { drawPhotoCardCustom(ctx, t, p, logo, photo, s); return; } // custom gymnasts, or ranked gymnasts who typed meet scores
    medalBoxes = [];
    var L = 76, CW = 928, FY = 1562, P = palette(t, true), lay = s.layout === "top" || s.layout === "minimal" ? s.layout : "bottom";
    if (photo) drawPhoto(ctx, photo, s, t, "photo"); else drawPlaceholder(ctx, t, logo);
    drawHeader(ctx, P, logo, true); drawKicker(ctx, P, seasonLabel(DATA.updated) + "  NATIONAL RANKINGS");
    if (lay === "top") {
      drawLevelPills(ctx, P, p, L, 450);
      var tn = drawName(ctx, P, p.name, 610, 108, 66, CW, "left", false);
      var hy = Math.max(648, tn.bottom + 38);
      if (s.board === "full") {
        drawHero(ctx, P, boardRow(p, "aa"), L, hy, CW, 250); drawChips(ctx, P, p, hy + 250 + 22, 138); topStatsEnd = hy + 250 + 22 + 138;
      } else { drawHero(ctx, P, boardRow(p, s.board), L, hy, CW, 310); topStatsEnd = hy + 310; }
      drawFooter(ctx, P, p, FY);
      return;
    }
    if (lay === "minimal") {
      var bh = 164, by = FY - 40 - bh;
      drawCompactBar(ctx, P, boardRow(p, s.board === "full" ? "aa" : s.board), L, by, CW, bh);
      var mn = drawName(ctx, P, p.name, by - 38, 104, 64, CW, "left", true);
      drawLevelPills(ctx, P, p, L, Math.round(mn.top - 30 - 54)); photoStatsTop = Math.round(mn.top - 30 - 54);
      drawFooter(ctx, P, p, FY);
      return;
    }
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
    drawLevelPills(ctx, P, p, L, Math.round(nm.top - 34 - 54)); photoStatsTop = Math.round(nm.top - 34 - 54);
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
    drawKicker(ctx, P, (s.status === "S" ? "SIGNING DAY" : "COMMITMENT"));
    var l1 = s.status === "S" ? "OFFICIALLY" : "VERBALLY", l2 = s.status === "S" ? "SIGNED" : "COMMITTED";
    ctx.textAlign = "center"; ctx.fillStyle = P.ink; fitFont(ctx, l1, 800, DISPLAY, 104, 60, CW); ctx.fillText(l1, cx, 552);
    ctx.fillStyle = P.accentText; var s2 = fitFont(ctx, l2, 800, DISPLAY, s.status === "S" ? 200 : 158, 80, CW); ctx.fillText(l2, cx, 552 + s2 * 0.86);
    var nm = drawName(ctx, P, p.name, 828, 92, 52, CW, "center", false);
    var cy0 = Math.max(nm.bottom + 26, 856);
    ctx.fillStyle = P.light && !P.solid ? "#2e9e5b" : P.sub; ctx.font = "800 26px " + BODY;
    spaced(ctx, s.status === "S" ? "SIGNED WITH" : "COMMITTED TO", cx, cy0 + 26, 5, "center");
    var py = cy0 + 50, ph = 150;
    rrect(ctx, L, py, CW, ph, 40); ctx.fillStyle = P.light ? (P.solid ? "rgba(255,255,255,.55)" : "#ffffff") : "rgba(255,255,255,.10)"; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = P.accent; ctx.stroke();
    var college = s.collegeCustom ? String(s.college || "").trim() : crestCollege(s), ctext = college || "Your College";
    ctx.fillStyle = P.ink; ctx.globalAlpha = college ? 1 : 0.45; ctx.textAlign = "center";
    var cs = fitFont(ctx, ctext, 800, DISPLAY, 86, 36, CW - 80); ctx.fillText(ctext, cx, py + ph / 2 + cs * 0.36); ctx.globalAlpha = 1;
    var ly = py + ph + 28, lv = levelOf(p).word;
    var w1 = pillWidth(ctx, lv, 25, 3, 26), sx = cx - w1 / 2;
    pill(ctx, lv, sx, ly, 54, { size: 25, sp: 3, padX: 26, fill: P.light && !P.solid ? "#edf8f1" : P.chip, stroke: P.light && !P.solid ? "#2e9e5b" : P.chipLine, lw: 3, color: P.light && !P.solid ? "#1f5c3a" : P.chipInk });
    var hy = ly + 54 + 34, hh = FY - 40 - hy;
    drawHero(ctx, P, boardRow(p, s.board === "full" ? bestBoard(p) : s.board), L, hy, CW, hh);
    drawFooter(ctx, P, p, FY);
  }

  // ---------- Commit / Signed Graphic crest (add-on for Photo Overlay, Full Card, Single Event) ----------
  function crestHx(c) { c = String(c).trim(); if (c[0] === "#") { if (c.length === 4) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; } var m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; }
  function crestLum(c) { return crestHx(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function crestContrast(a, b) { var x = crestLum(a), y = crestLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function crestReadable(c, bg, min) { var g = c, i = 0; while (crestContrast(g, bg) < min && i++ < 20) g = mix(g, "#ffffff", 0.08); return g; }
  function crestShield(ctx, x, y, w, h, r) {
    var cx = x + w / 2, sh = y + h * 0.62;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, sh);
    ctx.bezierCurveTo(x + w, y + h * 0.84, x + w * 0.78, y + h * 0.95, cx, y + h);
    ctx.bezierCurveTo(x + w * 0.22, y + h * 0.95, x, y + h * 0.84, x, sh);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function crestStar(ctx, cx, cy, R, r) { ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); }
  function crestMetal(ctx, x0, x1, base) {
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, mix(base, "#ffffff", 0.15)); g.addColorStop(0.28, mix(base, "#ffffff", 0.62));
    g.addColorStop(0.5, base); g.addColorStop(0.72, mix(base, "#ffffff", 0.5)); g.addColorStop(1, mix(base, "#14261c", 0.18));
    return g;
  }
  // Design size: shield 296x340 at (x, y); ribbon tails reach 44px past each side; "CLASS OF" sits ~46px below the shield tip.
  var CREST_W = 296, CREST_H = 340, CREST_TAIL = 44;
  function crestCollege(s) { return String(s.college || "").trim() || String(s.school || "").trim(); }
  function crestColors(t) {
    var primary = t.sw[0], secondary = t.sw[1];
    var bodyTop, bodyBot, metalBase, banner, onBanner;
    if (t.key === "d1") { bodyTop = "#2a7a4c"; bodyBot = "#1b4f34"; metalBase = "#ff4f7b"; banner = "#ff4f7b"; onBanner = "#ffffff"; }
    else {
      bodyTop = mix(primary, "#ffffff", 0.04); bodyBot = mix(primary, "#14261c", 0.42);
      while (crestContrast(bodyTop, "#ffffff") < 5.2) { bodyTop = mix(bodyTop, "#14261c", 0.08); bodyBot = mix(bodyBot, "#14261c", 0.08); }
      metalBase = secondary;
      if (crestContrast(metalBase, bodyTop) < 2.2) metalBase = mix(metalBase, "#ffffff", 0.35);
      if (crestLum(metalBase) < 0.25) metalBase = mix(metalBase, "#ffffff", 0.35);
      banner = secondary; if (crestContrast(banner, bodyTop) < 1.6) banner = mix(banner, "#ffffff", 0.25);
      onBanner = crestContrast(banner, "#ffffff") >= crestContrast(banner, "#14261c") ? "#ffffff" : "#14261c";
    }
    return { bodyTop: bodyTop, bodyBot: bodyBot, metal: metalBase, banner: banner, onBanner: onBanner, accentTxt: crestReadable(metalBase, bodyBot, 3.4) };
  }
  // Bar style: a sleek horizontal banner (emblem + VERBALLY COMMITTED / OFFICIALLY SIGNED + school + class pill).
  var BAR_W = 840, BAR_H = 172, BAR_MAXK = 968 / 840;
  function drawCommitBar(ctx, t, o) {
    var c = crestColors(t), signed = o.status === "S", k = o.scale || 1, w = BAR_W, h = BAR_H, R = 30;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(k, k);
    ctx.save(); ctx.shadowColor = rgba(c.metal, .5); ctx.shadowBlur = 30; ctx.shadowOffsetY = 6;
    rrect(ctx, 0, 0, w, h, R); var g = ctx.createLinearGradient(0, 0, w * 0.3, h); g.addColorStop(0, c.bodyTop); g.addColorStop(1, c.bodyBot); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save(); rrect(ctx, 0, 0, w, h, R); ctx.clip();
    ctx.globalAlpha = 0.07; ctx.fillStyle = "#ffffff";
    for (var i = 0; i < 9; i++) { var sx = 200 + i * 86; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 34, 0); ctx.lineTo(sx - 26, h); ctx.lineTo(sx - 60, h); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(148, 0); ctx.lineTo(116, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fillStyle = crestMetal(ctx, 0, 148, c.metal); ctx.fill();
    ctx.beginPath(); ctx.moveTo(156, 0); ctx.lineTo(166, 0); ctx.lineTo(134, h); ctx.lineTo(124, h); ctx.closePath(); ctx.fillStyle = rgba(c.metal, .8); ctx.fill();
    ctx.restore();
    var ex = 62, ey = h / 2;
    ctx.beginPath(); ctx.arc(ex, ey, 44, 0, Math.PI * 2); ctx.fillStyle = c.bodyBot; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    if (signed) { crestStar(ctx, ex, ey + 1, 27, 11.5); ctx.fillStyle = "#ffffff"; ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(ex - 20, ey + 1); ctx.lineTo(ex - 5, ey + 16); ctx.lineTo(ex + 21, ey - 14); ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#ffffff"; ctx.stroke(); }
    rrect(ctx, 0, 0, w, h, R); ctx.lineWidth = 5; ctx.strokeStyle = crestMetal(ctx, 0, w, c.metal); ctx.stroke();
    rrect(ctx, 11, 11, w - 22, h - 22, R - 9); ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,255,255,.32)"; ctx.stroke();
    var tx = 184, right = w - 34, yr = String(o.classYear == null ? "" : o.classYear).trim();
    if (yr) {
      var pw = 150, ph = h - 56, pxl = w - 26 - pw, pyt = 28;
      rrect(ctx, pxl, pyt, pw, ph, 22); ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = c.accentTxt; ctx.stroke();
      ctx.fillStyle = c.accentTxt; ctx.font = "800 19px " + BODY; spaced(ctx, "CLASS OF", pxl + pw / 2, pyt + 38, 3, "center");
      ctx.fillStyle = "#ffffff"; ctx.font = "800 50px " + DISPLAY; ctx.textAlign = "center"; ctx.fillText(yr, pxl + pw / 2, pyt + ph - 18, pw - 20);
      right = pxl - 22;
    }
    ctx.fillStyle = c.accentTxt; ctx.font = "800 25px " + BODY;
    spaced(ctx, signed ? "OFFICIALLY SIGNED" : "VERBALLY COMMITTED", tx, 62, 4, "left");
    var name = String(o.college || "").trim(), nm = name || "Your College";
    ctx.fillStyle = "#ffffff"; ctx.globalAlpha = name ? 1 : 0.55; ctx.textAlign = "left";
    var fs = fitFont(ctx, nm, 800, DISPLAY, 74, 38, right - tx);
    ctx.fillText(nm, tx, h - 34 - (74 - fs) * 0.32, right - tx); ctx.globalAlpha = 1;
    ctx.restore();
  }
  function drawCommitCrest(ctx, t, o) {
    var signed = o.status === "S";
    var x = o.x, y = o.y, w = CREST_W, h = CREST_H, cx = x + w / 2;
    var cc0 = crestColors(t), bodyTop = cc0.bodyTop, bodyBot = cc0.bodyBot, metalBase = cc0.metal, banner = cc0.banner, onBanner = cc0.onBanner;
    var accentTxt = cc0.accentTxt;
    var k = o.scale || 1;
    ctx.save();
    if (k !== 1) { ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); }

    // ribbon tails behind the shield
    var ry = y + h * 0.70, rh = 74, tailW = 58, notch = 22;
    [[x - tailW + 14, -1], [x + w - 14, 1]].forEach(function (q) {
      var tx = q[0], dir = q[1];
      ctx.save(); ctx.shadowColor = "rgba(20,38,28,.35)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      ctx.beginPath();
      if (dir < 0) { ctx.moveTo(tx, ry); ctx.lineTo(tx + tailW, ry); ctx.lineTo(tx + tailW, ry + rh); ctx.lineTo(tx, ry + rh); ctx.lineTo(tx + notch, ry + rh / 2); }
      else { ctx.moveTo(tx + tailW, ry); ctx.lineTo(tx, ry); ctx.lineTo(tx, ry + rh); ctx.lineTo(tx + tailW, ry + rh); ctx.lineTo(tx + tailW - notch, ry + rh / 2); }
      ctx.closePath(); ctx.fillStyle = mix(banner, "#14261c", 0.22); ctx.fill(); ctx.restore();
    });

    // shield body + glow
    ctx.save(); ctx.shadowColor = rgba(metalBase, .55); ctx.shadowBlur = 34;
    crestShield(ctx, x, y, w, h, 26); var bg = ctx.createLinearGradient(x, y, x + w * 0.4, y + h); bg.addColorStop(0, bodyTop); bg.addColorStop(1, bodyBot); ctx.fillStyle = bg; ctx.fill(); ctx.restore();
    ctx.save(); crestShield(ctx, x, y, w, h, 26); ctx.clip();
    var gl = ctx.createLinearGradient(x, y, x, y + h * 0.5); gl.addColorStop(0, "rgba(255,255,255,.16)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gl; ctx.fillRect(x, y, w, h * 0.5);
    ctx.restore();
    crestShield(ctx, x, y, w, h, 26); ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.strokeStyle = crestMetal(ctx, x, x + w, metalBase); ctx.stroke();
    crestShield(ctx, x + 14, y + 14, w - 28, h - 27, 18); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.stroke();

    // medallion with icon
    var my = y + 70, mr = 40;
    ctx.save(); ctx.shadowColor = rgba(metalBase, .6); ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(cx, my, mr, 0, Math.PI * 2); ctx.fillStyle = crestMetal(ctx, cx - mr, cx + mr, metalBase); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(cx, my, mr - 7, 0, Math.PI * 2); ctx.fillStyle = bodyBot; ctx.fill();
    if (!signed) {
      ctx.beginPath(); ctx.moveTo(cx - 17, my + 1); ctx.lineTo(cx - 5, my + 13); ctx.lineTo(cx + 18, my - 12);
      ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    } else {
      ctx.save(); ctx.translate(cx, my); ctx.rotate(-Math.PI * 0.75);
      ctx.beginPath(); ctx.moveTo(0, -25); ctx.bezierCurveTo(12, -13, 13, 2, 8, 12); ctx.lineTo(-8, 12); ctx.bezierCurveTo(-13, 2, -12, -13, 0, -25); ctx.closePath();
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -3, 3.4, 0, Math.PI * 2); ctx.fillStyle = bodyBot; ctx.fill();
      ctx.fillRect(-1.2, -25, 2.4, 22);
      ctx.fillStyle = crestMetal(ctx, -9, 9, metalBase); ctx.fillRect(-9, 12, 18, 7);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(cx - 22, my + 24); ctx.quadraticCurveTo(cx - 6, my + 16, cx + 4, my + 24); ctx.quadraticCurveTo(cx + 12, my + 30, cx + 23, my + 20);
      ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.strokeStyle = accentTxt; ctx.stroke();
    }

    // status text (SIGNED is nudged up 7px so it keeps the same gap above the ribbon as COMMITTED)
    var l1 = signed ? "OFFICIALLY" : "VERBALLY", l2 = signed ? "SIGNED" : "COMMITTED";
    ctx.textAlign = "center"; ctx.fillStyle = accentTxt; ctx.font = "800 30px " + BODY;
    spaced(ctx, l1, cx, y + 156, 7, "center");
    ctx.fillStyle = "#ffffff"; var s2 = fitFont(ctx, l2, 800, DISPLAY, signed ? 78 : 62, 40, w - 64); ctx.textAlign = "center";
    ctx.fillText(l2, cx, y + 156 + 16 + s2 * 0.78 - (signed ? 7 : 0));

    // college banner across the shield
    var by = y + h * 0.64, bh = 96, bx = x - 18, bw = w + 36;
    ctx.save(); ctx.shadowColor = "rgba(20,38,28,.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    rrect(ctx, bx, by, bw, bh, 14); ctx.fillStyle = banner; ctx.fill(); ctx.restore();
    rrect(ctx, bx, by, bw, bh, 14); ctx.lineWidth = 3; ctx.strokeStyle = crestMetal(ctx, bx, bx + bw, mix(metalBase, "#ffffff", 0.25)); ctx.stroke();
    var college = String(o.college || "").trim(), ctext = (college || "Your College").toUpperCase();
    ctx.fillStyle = onBanner; ctx.globalAlpha = college ? 1 : 0.6;
    var cs = fitFont(ctx, ctext, 800, DISPLAY, 50, 22, bw - 48);
    ctx.textAlign = "center"; ctx.fillText(ctext, cx, by + bh / 2 + cs * 0.35); ctx.globalAlpha = 1;

    ctx.restore();
  }
  // Where the crest goes on each card type. Returns the shield's top-left in design units + scale.
  // Crest bounding box, relative to the shield top-left (x, y), at scale k: ribbon tails reach 44px past each side.
  var CREST_SIZES = { s: 0.78, m: 1, l: 1.18 };
  var crestBox = null; // last rendered crest bounding box in canvas px {l,t,r,b}; null when the crest is off
  function crestOffB(s) { return 346; } // no class year line under the crest
  var CREST_MIN = 0.55, CREST_MAX = 1.65;
  function crestScaleMax(s) { return CREST_MAX; }
  function crestScaleOf(s) { var v = Number(s.crestScale); if (!(v > 0)) v = CREST_SIZES[s.crestSize] || 1; return Math.min(crestScaleMax(s), Math.max(CREST_MIN, v)); }
  function clampBox(x, y, w, h) { return { x: Math.min(1024 - w, Math.max(56, x)), y: Math.min(1760 - h, Math.max(120, y)) }; }
  // Crest (Dec 14, 2026, rule change): the Committed / Signed crest is an optional add-on. When it is on it starts in the empty
  // top-right corner (inside the frame, beside the D1 Gym Recruits header) and can be dragged anywhere on the card and pinched
  // to resize, like the stickers. Position is stored as a fraction of the card (fx, fy) plus a scale k in s.mov.crest.
  var CREST_DEF = { right: 1008, top: 68, k: 0.56 };
  function crestPlacement(ctx, t, p, s) {
    var o = movOf(s).crest, k, cx, cy;
    if (o) { movClamp("crest", o); k = o.k; cx = o.fx * W; cy = o.fy * H; }
    else { k = CREST_DEF.k; cx = CREST_DEF.right - (CREST_W + 2 * CREST_TAIL) * k / 2; cy = CREST_DEF.top + (crestOffB(s) + 6) * k / 2; }
    var w = (CREST_W + 2 * CREST_TAIL) * k, h = (crestOffB(s) + 6) * k, l = cx - w / 2, tp = cy - h / 2;
    return { x: l + CREST_TAIL * k, y: tp + 6 * k, scale: k, w: w, h: h, ox: -CREST_TAIL * k, oy: -6 * k, cx: cx, cy: cy, box: { l: l, t: tp, r: l + w, b: tp + h } };
  }
  function drawCrestAddon(ctx, t, p, s) {
    crestBox = null;
    if (!s.crest || s.crest === "off" || s.type === "commit" || s.type === "score" || isCustom(p)) return;
    var pl = crestPlacement(ctx, t, p, s);
    var classInk = null;
    crestBox = pl.box;
    movBoxes.push({ id: "crest", kind: "crest", cx: pl.cx, cy: pl.cy, k: pl.scale, l: pl.box.l, t: pl.box.t, r: pl.box.r, b: pl.box.b });
    if (s.type !== "photo" && t.light) classInk = t.key === "d1" ? "#1f5c3a" : t.ink;
    drawCommitCrest(ctx, t, { status: s.crest === "S" ? "S" : "C", college: crestCollege(s), classYear: s.classYear, x: pl.x, y: pl.y, scale: pl.scale, classInk: classInk });
  }

  var assets = { logo: null, sample: null, upload: null, uploadUrl: "", cropped: null, cropFor: null, cropState: null };
  function sourcePhoto() { var s = state.studio; return assets.upload || (s.sample ? assets.sample : null); }
  function currentPhoto() { var src = sourcePhoto(); return src && assets.cropped && assets.cropFor === src ? assets.cropped : src; }
  // Photo + Score card: drawn by score-card.js (user-typed score, badges, free text). Photo uses this studio's drag / pinch / crop frame.
  var exporting = false;
  function scoreTheme(t) { return { name: t.name, p: (t.sw && t.sw[0]) || "#ff4f7b", s: (t.sw && t.sw[1]) || "#2e9e5b", group: t.key === "d1" ? "D1" : "" }; }
  function drawScorePhoto(ctx, t) {
    var img = currentPhoto(), s = state.studio; if (!img) return false;
    var iw = imgW(img), ih = imgH(img), sc = Math.max(W / iw, H / ih) * (s.zoom / 100), dw = iw * sc, dh = ih * sc;
    var px = photoLeft(s, dw), py = photoTop(s, dh);
    if (img.__soft || px > 0.5 || py > 0.5 || px + dw < W - 0.5 || py + dh < H - 0.5) drawPhotoBackdrop(ctx, t);
    ctx.drawImage(img, px, py, dw, dh); return true;
  }
  function drawScoreCard(ctx, t, p) {
    var D = window.D1Score; crestBox = null;
    D.setTheme(scoreTheme(t)); D.setLogo(assets.logo);
    D.hook.photo = function (c) { return drawScorePhoto(c, t); };
    if (D.setExt) D.setExt(false);
    if (D.setPlace) { var pcs = plc(state.studio); D.setPlace(pcs.v ? "v" : "h", pcs.place, pcs.vy); }
    D.drawCard(ctx, !exporting);
    if (!exporting) D.afterDraw();
  }
  // ---------- Stickers (preview, Dec 14, 2026): 1-2 per card, starburst or ribbon, snapped to safe open spots ----------
  // Spots come from each layout's open zone (between the header / season pill and her name + stats), so a sticker never
  // covers the name, stats, the D1 header or the top-right crest. Available on Photo Overlay and Photo + Score.
  var STICKERS = [
    { key: "level", g: "Level", name: "Her Level" },
    { key: "state_q", g: "Achievements", name: "State Qualifier", t: ["", "STATE", "QUALIFIER"] },
    { key: "regional_q", g: "Achievements", name: "Regional Qualifier", t: ["", "REGIONAL", "QUALIFIER"] },
    { key: "state_champ", g: "Achievements", name: "State Champion", t: ["", "STATE", "CHAMPION"] },
    { key: "meet_champ", g: "Achievements", name: "Meet Champion", t: ["", "MEET", "CHAMPION"] },
    { key: "first_aa", g: "Achievements", name: "1st All-Around", t: ["ALL-AROUND", "1ST", "PLACE"] },
    { key: "gold_vt", g: "Achievements", name: "Gold on Vault", t: ["GOLD ON", "VAULT", "1ST PLACE"] },
    { key: "gold_ub", g: "Achievements", name: "Gold on Bars", t: ["GOLD ON", "BARS", "1ST PLACE"] },
    { key: "gold_bb", g: "Achievements", name: "Gold on Beam", t: ["GOLD ON", "BEAM", "1ST PLACE"] },
    { key: "gold_fx", g: "Achievements", name: "Gold on Floor", t: ["GOLD ON", "FLOOR", "1ST PLACE"] },
    { key: "team_champ", g: "Achievements", name: "Team Champions", t: ["", "TEAM", "CHAMPIONS"] },
    { key: "medal_1", g: "Medals", name: "1st Place Medal", medal: 1, t: ["", "1ST", "PLACE"] },
    { key: "medal_2", g: "Medals", name: "2nd Place Medal", medal: 2, t: ["", "2ND", "PLACE"] },
    { key: "medal_3", g: "Medals", name: "3rd Place Medal", medal: 3, t: ["", "3RD", "PLACE"] },
    { key: "pb", g: "Milestones", name: "Personal Best", t: ["PERSONAL", "BEST", ""] },
    { key: "new_skill", g: "Milestones", name: "New Skill", t: ["", "NEW", "SKILL"] },
    { key: "first_meet", g: "Milestones", name: "First Meet", t: ["MY", "FIRST", "MEET"] },
    { key: "moving_up", g: "Milestones", name: "Moving Up" },
    { key: "opener", g: "Milestones", name: "Season Opener", t: ["SEASON", "OPENER", ""] },
    { key: "meet_day", g: "Extras", name: "Meet Day", t: ["", "MEET", "DAY"] },
    { key: "comp_season", g: "Extras", name: "Competition Season", t: ["COMPETITION", "SEASON", ""] },
    { key: "gym", g: "Extras", name: "Gym Name Ribbon" },
    { key: "season", g: "Extras", name: "Season Tag" }
  ];
  var STICKER_BY = {}; STICKERS.forEach(function (x) { STICKER_BY[x.key] = x; });
  var STK_MAX = 3, STK_DARK = "#123d27";
  // Per-sticker style (Dec 15, 2026 preview): each sticker stores its own style; older state with only the global s.stkStyle applies that style to every sticker.
  function editKey(list) { if (stkEdit && list.some(function (x) { return x.key === stkEdit; })) return stkEdit; for (var i = list.length - 1; i >= 0; i--) if (stkStyleable(list[i].key)) return list[i].key; return list.length ? list[list.length - 1].key : null; }
  function stkStyleOf(st, s) { var v = st.style || s.stkStyle; return v === "ribbon" ? "ribbon" : "burst"; }
  function stkStyleable(key) { return key !== "gym" && !(STICKER_BY[key] && STICKER_BY[key].medal); }
  var stkEdit = null; // sticker key whose style the Style buttons change
  function stkOf(s) { if (!s.stickers) s.stickers = []; return s.stickers; }
  function stickerOn(s) { return s.type === "photo" || s.type === "score" || s.type === "only"; }
  // Variable stickers (Dec 14, 2026): gym, season, Moving Up and Her Level carry text the parent can edit.
  // The sticker always draws: typed text first, then what we know, then a sensible default.
  var STK_VARS = {
    gym: { label: "Gym name", max: 40, ph: "Her gym's name" },
    season: { label: "Season", max: 14, ph: "2026\u201327" },
    moving_up: { label: "Moving up to", max: 16, ph: "Level 9" },
    level: { label: "Level on the sticker", max: 16, ph: "Level 8" }
  };
  function stkVarTyped(s, key) { return s && s.stkVar && s.stkVar[key] != null ? String(s.stkVar[key]).trim() : null; }
  function stkVarDefault(key, p) {
    if (key === "gym") return String((p && p.gym) || "").trim();
    if (key === "season") return seasonLabel(DATA.updated);
    if (key === "moving_up") { var w = nextLevelWord(p); return w === "NEXT LEVEL" ? "" : w.replace(/\b(\w)(\w*)/g, function (m, a, b) { return a + b.toLowerCase(); }); }
    if (key === "level") return (p && levelOf(p).label) || "";
    return "";
  }
  function stkVarValue(key, p, s) { var t = stkVarTyped(s, key); if (t) return t; if (key === "gym" && s && s.stkGym) return String(s.stkGym).trim(); return stkVarDefault(key, p); }
  function levelLines(txt) {
    var l = String(txt || "").trim(), m = /^(?:level\s*)?(\d+)$/i.exec(l);
    if (m) return ["LEVEL", m[1], ""];
    if (/^senior\s*elite$/i.test(l)) return ["SENIOR", "ELITE", ""];
    if (/^junior\s*elite$/i.test(l)) return ["JUNIOR", "ELITE", ""];
    if (/^elite$/i.test(l)) return ["", "ELITE", ""];
    var parts = l.toUpperCase().split(/\s+/);
    if (parts.length === 2) return [parts[0], parts[1], ""];
    return ["", l.toUpperCase(), ""];
  }
  function stickerLines(key, p, s) {
    var d = STICKER_BY[key]; if (!d) return null;
    if (STK_VARS[key]) {
      var v = stkVarValue(key, p, s);
      if (key === "gym") return ["", (v || "YOUR GYM").toUpperCase(), ""];
      if (key === "season") { var sm = /^(\d{4})\s*[\u2013\u2014-]\s*(\d{2,4})$/.exec(v); return sm ? ["", sm[1] + "\u2013" + sm[2].slice(-2), "SEASON"] : (v ? ["", v.toUpperCase(), "SEASON"] : ["", seasonLabel(DATA.updated), "SEASON"]); }
      if (key === "moving_up") return ["MOVING UP", (v || "NEXT LEVEL").toUpperCase(), ""];
      if (key === "level") return levelLines(v || "LEVEL");
    }
    if (d.t) return d.t;
    if (key === "level") {
      var l = levelOf(p).label || "", m = /^Level (\d+)$/.exec(l);
      if (m) return ["LEVEL", m[1], ""];
      if (/^Senior Elite$/.test(l)) return ["SENIOR", "ELITE", ""];
      if (/^Junior Elite$/.test(l)) return ["JUNIOR", "ELITE", ""];
      if (l) return ["", l.toUpperCase(), ""];
      return null;
    }
    if (key === "moving_up") return ["MOVING UP", nextLevelWord(p), ""];
    if (key === "season") return ["", seasonLabel(DATA.updated), "SEASON"];
    if (key === "gym") { var g = String((s.stkGym != null && s.stkGym !== "" ? s.stkGym : p.gym) || "").trim(); return g ? ["", g.toUpperCase(), ""] : null; }
    return null;
  }
  function stkColors(t, s) {
    var base, trim;
    if (s.stkColor === "pink") { base = "#ff4f7b"; trim = "#ffffff"; }
    else if (s.stkColor === "green") { base = "#1f5c3a"; trim = "#ff4f7b"; }
    else { base = (t.sw && t.sw[0]) || "#ff4f7b"; trim = (t.sw && t.sw[1]) || "#2e9e5b"; if (t.key === "d1") { base = "#ff4f7b"; trim = "#2e9e5b"; } }
    var trimText = contrast(trim, base) >= 2.6 ? trim : "#ffffff";
    var onBase = contrast("#ffffff", base) >= 2.2 ? "#ffffff" : "#1f5c3a";
    return { base: base, trim: trim, trimText: trimText, onBase: onBase };
  }
  function stkMetal(ctx, c, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, mix(c, "#ffffff", 0.45)); g.addColorStop(0.35, c); g.addColorStop(0.55, mix(c, "#ffffff", 0.3)); g.addColorStop(0.8, mix(c, STK_DARK, 0.18)); g.addColorStop(1, mix(c, "#ffffff", 0.15));
    return g;
  }
  function stkDeep(ctx, c, y0, y1) { var g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mix(c, "#ffffff", 0.14)); g.addColorStop(1, mix(c, STK_DARK, 0.28)); return g; }
  function stkShadow(ctx, on) { ctx.shadowColor = on ? "rgba(18,61,39,.45)" : "transparent"; ctx.shadowBlur = on ? 22 : 0; ctx.shadowOffsetY = on ? 8 : 0; }
  function stkSparkle(ctx, x, y, r, color) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fillStyle = color; ctx.fill(); }
  function stkText(ctx, lines, cx, cy, maxW, bigMax, C) {
    var top = lines[0], big = lines[1], bot = lines[2], items = [];
    if (top) items.push({ t: top, big: false, size: 22 }); items.push({ t: big, big: true }); if (bot) items.push({ t: bot, big: false, size: 24 });
    items.forEach(function (it) {
      if (it.big) { it.px = fitFont(ctx, it.t, 800, DISPLAY, bigMax, 22, maxW); it.cap = it.px * 0.72; }
      else { ctx.font = "800 " + it.size + "px " + BODY; var px = it.size; while (px > 12 && spacedWidth(ctx, it.t, 2.6 * px / it.size) > maxW) { px--; ctx.font = "800 " + px + "px " + BODY; } it.px = px; it.cap = px * 0.72; }
    });
    var gap = 12, tot = items.reduce(function (a, it) { return a + it.cap; }, 0) + gap * (items.length - 1), y = cy - tot / 2;
    items.forEach(function (it) {
      y += it.cap;
      if (it.big) { ctx.fillStyle = C.onBase; ctx.font = "800 " + it.px + "px " + DISPLAY; ctx.textAlign = "center"; ctx.fillText(it.t, cx, y); }
      else { ctx.fillStyle = C.trimText; ctx.font = "800 " + it.px + "px " + BODY; spaced(ctx, it.t, cx, y, 2.6 * it.px / it.size, "center"); }
      y += gap;
    });
  }
  function drawStarburst(ctx, cx, cy, k, C, lines) {
    var R = 120 * k, n = 28;
    ctx.save(); stkShadow(ctx, true);
    ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? R * 0.88 : R; var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); ctx.fillStyle = stkMetal(ctx, C.trim, cx - R, cy - R, cx + R, cy + R); ctx.fill(); stkShadow(ctx, false);
    var r0 = R * 0.8; ctx.beginPath(); ctx.arc(cx, cy, r0, 0, Math.PI * 2); ctx.fillStyle = stkDeep(ctx, C.base, cy - r0, cy + r0); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r0 - 8 * k, 0, Math.PI * 2); ctx.lineWidth = 2.5 * k; ctx.strokeStyle = rgba(C.trimText === "#ffffff" ? "#ffffff" : C.trimText, 0.85); ctx.stroke();
    var gl = ctx.createLinearGradient(0, cy - r0, 0, cy); gl.addColorStop(0, "rgba(255,255,255,.18)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.beginPath(); ctx.arc(cx, cy, r0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = gl; ctx.fill();
    stkSparkle(ctx, cx - r0 + 22 * k, cy, 7 * k, C.trimText); stkSparkle(ctx, cx + r0 - 22 * k, cy, 7 * k, C.trimText);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); stkText(ctx, lines, 0, 0, 132, 64, C); ctx.restore();
    ctx.restore();
  }
  function drawRibbon(ctx, cx, cy, k, C, lines) {
    var w = 340 * k, h = 112 * k, tail = 46 * k, x0 = cx - w / 2, x1 = cx + w / 2, t = cy - h / 2, dk = mix(C.base, STK_DARK, 0.3), dk2 = mix(C.base, STK_DARK, 0.55), drop = 18 * k;
    ctx.save(); stkShadow(ctx, true); ctx.fillStyle = dk;
    ctx.beginPath(); ctx.moveTo(x0 + 14 * k, t + drop); ctx.lineTo(x0 - tail, t + drop); ctx.lineTo(x0 - tail + 20 * k, cy + drop); ctx.lineTo(x0 - tail, t + h + drop); ctx.lineTo(x0 + 14 * k, t + h + drop); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x1 - 14 * k, t + drop); ctx.lineTo(x1 + tail, t + drop); ctx.lineTo(x1 + tail - 20 * k, cy + drop); ctx.lineTo(x1 + tail, t + h + drop); ctx.lineTo(x1 - 14 * k, t + h + drop); ctx.closePath(); ctx.fill();
    stkShadow(ctx, false); ctx.fillStyle = dk2;
    ctx.beginPath(); ctx.moveTo(x0, t + h); ctx.lineTo(x0 + 14 * k, t + h + drop); ctx.lineTo(x0 + 14 * k, t + h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x1, t + h); ctx.lineTo(x1 - 14 * k, t + h + drop); ctx.lineTo(x1 - 14 * k, t + h); ctx.closePath(); ctx.fill();
    stkShadow(ctx, true); rrect(ctx, x0, t, w, h, 10 * k); ctx.fillStyle = stkDeep(ctx, C.base, t, t + h); ctx.fill(); stkShadow(ctx, false);
    rrect(ctx, x0 + 9 * k, t + 9 * k, w - 18 * k, h - 18 * k, 6 * k); ctx.lineWidth = 3 * k; ctx.strokeStyle = stkMetal(ctx, C.trim, x0, t, x1, t + h); ctx.stroke();
    stkSparkle(ctx, x0 + 30 * k, cy, 7 * k, C.trimText); stkSparkle(ctx, x1 - 30 * k, cy, 7 * k, C.trimText);
    var main = [lines[1], lines[2]].filter(Boolean).join(" ");
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); stkText(ctx, [lines[0], main, ""], 0, 0, 240, lines[0] ? 44 : 52, C); ctx.restore();
    ctx.restore();
  }
  // Standalone medal sticker: the per-event medal design, larger, with a ribbon banner underneath.
  function drawMedalSticker(ctx, cx, cy, k, place) {
    var M = MEDAL[place]; if (!M) return;
    var kk = k * 0.76, r = 84 * kk, my = cy - 16 * kk; // ribbons reach ~1.55r above the disc: keep the whole sticker inside its slot
    ctx.save(); stkShadow(ctx, true);
    drawMedal(ctx, cx, my, r, place);
    stkShadow(ctx, false);
    var bw = 236 * kk, bh = 62 * kk, by = my + r * 0.62, bx = cx - bw / 2, dk = mix(M.rib, STK_DARK, 0.35);
    ctx.fillStyle = dk;
    ctx.beginPath(); ctx.moveTo(bx + 10 * kk, by + 12 * kk); ctx.lineTo(bx - 30 * kk, by + 12 * kk); ctx.lineTo(bx - 16 * kk, by + bh / 2 + 12 * kk); ctx.lineTo(bx - 30 * kk, by + bh + 12 * kk); ctx.lineTo(bx + 10 * kk, by + bh + 12 * kk); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx + bw - 10 * kk, by + 12 * kk); ctx.lineTo(bx + bw + 30 * kk, by + 12 * kk); ctx.lineTo(bx + bw + 16 * kk, by + bh / 2 + 12 * kk); ctx.lineTo(bx + bw + 30 * kk, by + bh + 12 * kk); ctx.lineTo(bx + bw - 10 * kk, by + bh + 12 * kk); ctx.closePath(); ctx.fill();
    rrect(ctx, bx, by, bw, bh, 8 * kk); ctx.fillStyle = stkDeep(ctx, M.rib, by, by + bh); ctx.fill();
    rrect(ctx, bx + 6 * kk, by + 6 * kk, bw - 12 * kk, bh - 12 * kk, 5 * kk); ctx.lineWidth = 2.5 * kk; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 " + Math.round(34 * kk) + "px " + BODY; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    spaced(ctx, M.t.toUpperCase() + " PLACE", cx, by + bh / 2 + 1, 3 * kk, "center"); ctx.textBaseline = "alphabetic";
    ctx.restore();
  }
  // Photo Only: optional name, remembered per card
  var poZoneBottom = 1690;
  function poStickers(s, p) { }
  // ---------- ONE PRO flow (Dec 14, 2026 preview): start from her photo, add things as you go ----------
  function addOf(s) { if (!s.add) s.add = { name: false, level: false, gym: false, scores: false, top100: false, stars: false, crest: false }; return s.add; }
  function csOK(p) { return !!p && !isCustom(p) && (p.cs === "C" || p.cs === "S"); }
  var builderTop = 1690, top100Box = null;
  function rgbaArr(o, a) { o = o || [20, 60, 40]; return "rgba(" + o[0] + "," + o[1] + "," + o[2] + "," + a + ")"; }
  // Star ratings only (never the # rank or "of N ranked")
  function drawStarPanel(ctx, P, p, x, y, w, h) {
    drawMyPanel(ctx, P, x, y, w, h);
    ctx.fillStyle = P.ink2; ctx.font = "800 25px " + BODY; spaced(ctx, "STAR RATING · D1 GYM RECRUITS", x + 40, y + 54, 3, "left");
    ctx.beginPath(); ctx.moveTo(x + 40, y + 76); ctx.lineTo(x + w - 40, y + 76); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var aa = p.aa || {}, has = starNumber(aa.stars) !== null;
    ctx.fillStyle = P.ink; ctx.font = "800 30px " + DISPLAY; ctx.textAlign = "left"; ctx.fillText("ALL-AROUND", x + 40, y + 124);
    if (has) drawStars(ctx, x + 40, y + 142, 60, 10, aa.stars, P, true); else { ctx.fillStyle = P.ink2; ctx.font = "700 26px " + BODY; ctx.fillText("No all-around rating yet", x + 40, y + 182); }
    var gx = x + 470, cw = (x + w - 40 - gx) / 2;
    (p.events || []).forEach(function (e, i) {
      var cx = gx + (i % 2) * cw, cy = y + 112 + Math.floor(i / 2) * 76;
      ctx.fillStyle = P.ink2; ctx.font = "800 20px " + BODY; spaced(ctx, String(e.label).toUpperCase(), cx, cy, 2.4, "left");
      if (starNumber(e.stars) !== null) drawStars(ctx, cx, cy + 12, 28, 5, e.stars, P, true); else { ctx.fillStyle = P.ink2; ctx.font = "700 22px " + BODY; ctx.fillText("—", cx, cy + 36); }
    });
  }
  function drawGymText(ctx, P, gym, x, baseline, maxW) {
    ctx.save(); ctx.fillStyle = P.ink2; ctx.font = "800 " + fitFont(ctx, gym, 800, BODY, 30, 18, maxW) + "px " + BODY; ctx.textAlign = "left"; ctx.fillText(gym, x, baseline); ctx.restore();
  }
  // Meet-score panel without placeholders: big number = All-Around when typed, otherwise the featured event if typed, otherwise the first typed event. No pill, no dash.
  function heroKey(my) {
    var has = function (k) { return !!String(my[k] || "").trim(); };
    if (has("aa")) return "aa";
    if (has(my.feat)) return my.feat;
    for (var i = 1; i < MY_EVENTS.length; i++) if (has(MY_EVENTS[i].k)) return MY_EVENTS[i].k;
    return "aa";
  }
  function drawMyHeroClean(ctx, P, p, s, x, y, w, h) {
    var my = myOf(s), k = heroKey(my), lab = myLabel(k), meet = String(my.meet || "").trim(), sc = String(my[k] || "").trim();
    drawMyPanel(ctx, P, x, y, w, h);
    ctx.fillStyle = P.ink2; ctx.font = "800 27px " + BODY;
    var head = (lab + " \u00b7 " + (meet || "Meet Score")).toUpperCase(), hs = 3.4; while (hs > 1 && spacedWidth(ctx, head, hs) > w - 80) hs -= 0.4;
    if (spacedWidth(ctx, head, hs) > w - 80) { ctx.font = "800 " + fitFont(ctx, head, 800, BODY, 27, 18, w - 80) + "px " + BODY; }
    spaced(ctx, head, x + 40, y + 60, hs, "left");
    ctx.beginPath(); ctx.moveTo(x + 40, y + 86); ctx.lineTo(x + w - 40, y + 86); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var area = h - 86;
    if (!sc) { // only a meet name typed: editor-only hint
      if (!exporting) { ctx.fillStyle = P.ink2; ctx.globalAlpha = 0.75; ctx.font = "700 34px " + BODY; ctx.textAlign = "left"; ctx.fillText("Tap to add scores", x + 40, y + 86 + area / 2 + 12); ctx.globalAlpha = 1; }
      return;
    }
    ctx.fillStyle = "#ffffff"; var rs = fitFont(ctx, sc, 800, DISPLAY, Math.min(200, Math.round(area * 0.78)), 60, w - 80);
    ctx.font = "800 " + rs + "px " + DISPLAY; ctx.textAlign = "left"; var sby = y + 86 + (area + rs * 0.72) / 2; ctx.fillText(sc, x + 40, sby);
    medalOnTile(ctx, my.medals[k], { l: x, t: y, r: x + w, b: y + h }, textBoxOf(ctx, sc, x + 40, sby, "left"), 46);
  }
  // Only events that have a score get a tile; tiles share the row width.
  function drawMyChipsClean(ctx, P, s, y, h, keys) {
    var L = 76, CW = 928, gap = 16, n = keys.length, cw = n === 1 ? 440 : (CW - gap * (n - 1)) / n, my = myOf(s);
    var hk = heroKey(my);
    keys.forEach(function (k, i) {
      var x = L + i * (cw + gap), v = String(my[k] || "").trim();
      rrect(ctx, x, y, cw, h, 26); ctx.fillStyle = P.cell; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.cellLine; ctx.stroke();
      ctx.fillStyle = P.ink2; ctx.font = "800 21px " + BODY; spaced(ctx, myLabel(k).toUpperCase(), x + cw / 2, y + 40, 3, "center");
      ctx.fillStyle = "#ffffff"; fitFont(ctx, v, 800, DISPLAY, 54, 30, cw - 24); ctx.textAlign = "center"; ctx.fillText(v, x + cw / 2, y + h / 2 + 44);
      if (k !== hk) medalOnTile(ctx, my.medals[k], { l: x, t: y, r: x + cw, b: y + h }, textBoxOf(ctx, v, x + cw / 2, y + h / 2 + 44, "center"), 32);
    });
  }
  function drawScoreHint(ctx, P, x, y, w, h) {
    ctx.save(); ctx.setLineDash([18, 14]); rrect(ctx, x, y, w, h, 40); ctx.lineWidth = 4; ctx.strokeStyle = P.panelLine; ctx.globalAlpha = 0.7; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = P.ink2; ctx.globalAlpha = 0.8; ctx.font = "800 36px " + BODY; ctx.textAlign = "center"; ctx.fillText("Tap to add scores", x + w / 2, y + h / 2 + 12); ctx.restore();
  }
  // Star data (Dec 15, 2026 preview fix): a gymnast saved as "My gymnast isn't ranked" (custom id) can still be on this week's rankings,
  // e.g. a Level 8 who claimed FIRST100 before Level 8 was ranked. Match her by name + level and use her real stars.
  var SAMPLE_STARS = { aa: { stars: 4.5 }, events: [{ label: "Vault", stars: 4 }, { label: "Bars", stars: 4.5 }, { label: "Beam", stars: 5 }, { label: "Floor", stars: 4.5 }] };
  function rankedMatch(p) {
    if (!p || !isCustom(p)) return null;
    var key = levelKeyFromLabel(p.lv && p.lv.apiLabel), hits = ALL.filter(function (a) { return a.n === p.n && (!key || a.level === key); });
    if (hits.length !== 1 && key) return null;
    if (hits.length !== 1) { hits = ALL.filter(function (a) { return a.n === p.n; }); if (hits.length !== 1) return null; }
    return hits[0];
  }
  function starGymnast(p) { return isCustom(p) ? rankedMatch(p) : p; }
  function hasStarData(q) { return !!q && (starNumber(q.aa && q.aa.stars) !== null || (q.events || []).some(function (e) { return starNumber(e.stars) !== null; })); }
  // Returns the gymnast whose stars to draw, or null when the preview should show the sample (never while exporting).
  function starPanelSource(p) { var q = starGymnast(p); return hasStarData(q) ? q : null; }
  function starsShown(s, p) { if (!addOf(s).stars) return false; if (starPanelSource(p)) return true; return !exporting && s.preset === "overlay"; }
  function builderPlan(s, p) {
    var A = addOf(s), cust = isCustom(p), h = 0, items = [];
    var my = myOf(s), typed = MY_EVENTS.filter(function (e) { return String(my[e.k] || "").trim(); }).map(function (e) { return e.k; });
    var sample = sampleScoresOn(s);
    if (sample) typed = ["aa", "vault", "bars", "beam", "floor"];
    var evs = typed.filter(function (k) { return k !== "aa"; });
    var showScores = A.scores && (typed.length > 0 || !exporting);
    if (showScores) { items.push("scores"); h += (evs.length || !typed.length ? 140 + 20 : 0) + 230 + 26; }
    if (starsShown(s, p)) { items.push("stars"); h += 250 + 26; }
    if (A.name) { items.push("name"); h += 128; }
    var gymInRow = A.level && levelOf(p).word;
    if (gymInRow) { items.push("level"); h += 54 + 26; }
    if (A.gym && p.gym && !gymInRow && !A.name) { items.push("gym"); h += 40 + 20; }
    return { items: items, h: h, evs: evs, typed: typed, showScores: showScores, sample: sample };
  }
  var scoreHintBox = null; // editor-only "Tap to add scores" hint; tapping it opens the Scores step
  // ---------- Direction + Placement (Dec 15, 2026 preview) ----------
  // Horizontal: the info panel is a full-width stack at the Top, Middle or Bottom (Bottom = the original look).
  // Vertical: the same info is restacked into a tall, narrow column on the Left or Right side of the photo.
  var COLW = 330, builderBot = 0, builderSide = null;
  function hasPanel(s) { if (s.type === "score") return true; if (s.type !== "only") return false; var A = addOf(s); return !!(A.name || A.level || A.gym || A.stars || A.scores); }
  function plc(s) { var v = s.orient === "v"; return { v: v, place: v ? (s.pV === "right" ? "right" : "left") : (s.pH === "top" || s.pH === "middle" ? s.pH : "bottom"), vy: s.pVY === "top" || s.pVY === "bottom" ? s.pVY : "middle" }; }
  // Vertical column top edge: Middle = centred (the original vertical look), Top = pinned near the top (below the crest / Top 100 row when the column is on the right), Bottom = pinned near the bottom, above the footer pill.
  function vColTop(s, ch, right) {
    var vy = plc(s).vy, lo = vy === "top" ? vTopMin(s, right) : 300, hi = 1690;
    if (vy === "top") return Math.min(lo, Math.max(300, hi - ch));
    if (vy === "bottom") return Math.max(300, hi - ch);
    return Math.max(300, Math.min(hi - ch, Math.round(960 - ch / 2)));
  }
  function vTopMin(s, right) {
    if (!right) return 300;
    var A = addOf(s), crest = s.type === "only" && A.crest && csOK(BY_ID[s.id]);
    if (crest) { var o = movOf(s).crest; if (o) return 300; return 318; } // crest default bottom ~265
    return A.top100 && !movOf(s).top100 ? 312 : 300;
  }
  var scratchC = null; function scratchCtx() { if (!scratchC) scratchC = document.createElement("canvas").getContext("2d"); return scratchC; }
  function clipText(ctx, text, maxW) { if (ctx.measureText(text).width <= maxW) return text; var t = text; while (t.length > 1 && ctx.measureText(t + "\u2026").width > maxW) t = t.slice(0, -1); return t.replace(/\s+$/, "") + "\u2026"; }
  // Horizontal stack, drawn upward from yStart (its bottom edge). Returns the new top edge.
  function stackH(ctx, P, p, s, A, pl, yStart) {
    var L = 76, CW = 928, y = yStart;
    if (pl.showScores) {
      if (!pl.typed.length) { drawScoreHint(ctx, P, L, y - 160, CW, 160); scoreHintBox = exporting ? null : { l: L, t: y - 160, r: L + CW, b: y }; y -= 160 + 26; }
      else {
        var sd = s;
        if (pl.sample) { // draw the sample values without touching her real (empty) entries
          var realMeet = String(myOf(s).meet || "").trim(); sd = { my: Object.assign({}, SAMPLE_MY, { meet: realMeet || SAMPLE_MY.meet }) };
        }
        var blockTop = y;
        if (pl.evs.length) { drawMyChipsClean(ctx, P, sd, y - 140, 140, pl.evs); y -= 140 + 20; }
        drawMyHeroClean(ctx, P, p, sd, L, y - 230, CW, 230); y -= 230 + 26;
        if (pl.sample) { drawSampleTag(ctx, L, y + 26, CW); scoreHintBox = { l: L, t: y + 26, r: L + CW, b: blockTop }; } // tapping the sample opens Meet Score, like the hint
      }
    }
    if (starsShown(s, p)) { var sp1 = starPanelSource(p); drawStarPanel(ctx, P, sp1 || SAMPLE_STARS, L, y - 250, CW, 250); if (!sp1) drawSampleTag(ctx, L, y - 250, CW); y -= 250 + 26; }
    if (A.name) { var nm = drawName(ctx, P, p.name, y - 14, 112, 64, CW, "left", true); y = nm.top - 30; }
    if (A.level && levelOf(p).word) { var lw = drawLevelPills(ctx, P, p, L, y - 54, { cs: "" }) || 0; if (A.gym && p.gym) drawGymText(ctx, P, p.gym, L + lw + 22, y - 54 + 36, 1004 - (L + lw + 22)); y -= 54 + 26; }
    else if (A.gym && p.gym && !A.name) { drawGymText(ctx, P, p.gym, L, y - 6, CW); y -= 40 + 20; }
    return y;
  }
  // ----- vertical column pieces (330 px wide) -----
  function nameStackV(ctx, P, name, x, y, w, draw) {
    name = String(name || "").trim(); var parts = name.split(/\s+/).filter(Boolean); if (!parts.length) return 0;
    var lines = parts.length <= 3 ? parts : [parts[0], parts.slice(1, -1).join(" "), parts[parts.length - 1]], size = 100;
    lines.forEach(function (l) { size = Math.min(size, fitFont(ctx, l, 800, DISPLAY, 100, 36, w)); });
    ctx.font = "800 " + size + "px " + DISPLAY; ctx.fillStyle = P.ink; ctx.textAlign = "left";
    var lh = Math.round(size * 0.98), base = y + size * 0.76;
    if (draw) lines.forEach(function (l, i) { ctx.fillText(l, x, base + i * lh); });
    return Math.round(size * 0.76 + (lines.length - 1) * lh + size * 0.22);
  }
  function drawStarPanelV(ctx, P, p, x, y, w) {
    var evs = p.events || [], rows = Math.ceil(evs.length / 2), h = 196 + (rows ? rows * 76 + 2 : 0);
    drawMyPanel(ctx, P, x, y, w, h);
    ctx.fillStyle = P.ink2; ctx.font = "800 22px " + BODY; spaced(ctx, "STAR RATING", x + 28, y + 48, 3, "left");
    ctx.beginPath(); ctx.moveTo(x + 28, y + 66); ctx.lineTo(x + w - 28, y + 66); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var aa = p.aa || {}, has = starNumber(aa.stars) !== null;
    ctx.fillStyle = P.ink; ctx.font = "800 26px " + DISPLAY; ctx.textAlign = "left"; ctx.fillText("ALL-AROUND", x + 28, y + 106);
    if (has) drawStars(ctx, x + 28, y + 122, 46, 8, aa.stars, P, true); else { ctx.fillStyle = P.ink2; ctx.font = "700 22px " + BODY; ctx.fillText("No rating yet", x + 28, y + 156); }
    evs.forEach(function (e, i) {
      var cx = x + 28 + (i % 2) * 139, cy = y + 222 + Math.floor(i / 2) * 76;
      ctx.fillStyle = P.ink2; ctx.font = "800 18px " + BODY; spaced(ctx, String(e.label).toUpperCase(), cx, cy, 2, "left");
      if (starNumber(e.stars) !== null) drawStars(ctx, cx, cy + 12, 20, 3, e.stars, P, true); else { ctx.fillStyle = P.ink2; ctx.font = "700 20px " + BODY; ctx.fillText("\u2014", cx, cy + 32); }
    });
    return h;
  }
  function drawMyHeroV(ctx, P, p, s, x, y, w, h) {
    var my = myOf(s), k = heroKey(my), lab = myLabel(k), meet = String(my.meet || "").trim(), sc = String(my[k] || "").trim();
    drawMyPanel(ctx, P, x, y, w, h);
    ctx.fillStyle = P.ink2; ctx.textAlign = "left"; ctx.font = "800 21px " + BODY; spaced(ctx, lab.toUpperCase(), x + 28, y + 46, 3, "left");
    var ms = (meet || "Meet Score").toUpperCase(), mw = w - 56 - (my.medals[k] ? 70 : 0);
    ctx.font = "800 " + fitFont(ctx, ms, 800, BODY, 21, 15, mw) + "px " + BODY; ctx.fillText(clipText(ctx, ms, mw), x + 28, y + 76);
    ctx.beginPath(); ctx.moveTo(x + 28, y + 94); ctx.lineTo(x + w - 28, y + 94); ctx.lineWidth = 2; ctx.strokeStyle = P.hair; ctx.stroke();
    var area = h - 94;
    if (!sc) {
      if (!exporting) { ctx.fillStyle = P.ink2; ctx.globalAlpha = 0.8; ctx.font = "700 28px " + BODY; ctx.fillText("Tap to add", x + 28, y + 94 + area / 2 - 4); ctx.fillText("scores", x + 28, y + 94 + area / 2 + 32); ctx.globalAlpha = 1; }
      return;
    }
    ctx.fillStyle = "#ffffff"; var rs = fitFont(ctx, sc, 800, DISPLAY, Math.min(130, Math.round(area * 0.8)), 44, w - 56);
    ctx.font = "800 " + rs + "px " + DISPLAY; ctx.textAlign = "left"; var sby = y + 94 + (area + rs * 0.72) / 2; ctx.fillText(sc, x + 28, sby);
    medalOnTile(ctx, my.medals[k], { l: x, t: y, r: x + w, b: y + h }, textBoxOf(ctx, sc, x + 28, sby, "left"), 34);
  }
  function drawMyChipsV(ctx, P, s, x, y, w, keys) {
    var gap = 14, th = 104, my = myOf(s), hk = heroKey(my), cw = (w - gap) / 2;
    keys.forEach(function (k, i) {
      var last = i === keys.length - 1 && keys.length % 2 === 1, tw = last ? w : cw, tx = x + (last ? 0 : (i % 2) * (cw + gap)), ty = y + Math.floor(i / 2) * (th + gap), v = String(my[k] || "").trim();
      rrect(ctx, tx, ty, tw, th, 24); ctx.fillStyle = P.cell; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.cellLine; ctx.stroke();
      var hasMedal = k !== hk && !!my.medals[k]; // a medal sits top-right, so that tile's label moves left
      ctx.fillStyle = P.ink2; ctx.font = "800 19px " + BODY; if (hasMedal) spaced(ctx, myLabel(k).toUpperCase(), tx + 18, ty + 34, 2.4, "left"); else spaced(ctx, myLabel(k).toUpperCase(), tx + tw / 2, ty + 34, 2.4, "center");
      ctx.fillStyle = "#ffffff"; fitFont(ctx, v, 800, DISPLAY, 50, 28, tw - 24); ctx.textAlign = "center"; ctx.fillText(v, tx + tw / 2, ty + th - 22);
      if (k !== hk) medalOnTile(ctx, my.medals[k], { l: tx, t: ty, r: tx + tw, b: ty + th }, textBoxOf(ctx, v, tx + tw / 2, ty + th - 22, "center"), 24);
    });
    return Math.ceil(keys.length / 2) * (th + gap) - gap;
  }
  function drawScoreHintV(ctx, P, x, y, w, h) {
    ctx.save(); ctx.setLineDash([16, 12]); rrect(ctx, x, y, w, h, 36); ctx.lineWidth = 4; ctx.strokeStyle = P.panelLine; ctx.globalAlpha = 0.7; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = P.ink2; ctx.globalAlpha = 0.85; ctx.font = "800 30px " + BODY; ctx.textAlign = "center"; ctx.fillText("Tap to add", x + w / 2, y + h / 2 - 2); ctx.fillText("scores", x + w / 2, y + h / 2 + 36); ctx.restore();
  }
  // Vertical stack, drawn downward from y0 at column x0. Returns its height.
  function colStack(ctx, P, p, s, A, pl, x0, y0) {
    var w = COLW, y = y0, gap = 26, wrote = false;
    function sep() { if (wrote) y += gap; wrote = true; }
    if (A.level && levelOf(p).word) { sep(); drawLevelPills(ctx, P, p, x0, y, { cs: "" }); y += 54; if (A.gym && p.gym) { drawGymText(ctx, P, p.gym, x0, y + 38, w); y += 48; } }
    else if (A.gym && p.gym && !A.name) { sep(); drawGymText(ctx, P, p.gym, x0, y + 30, w); y += 40; }
    if (A.name) { sep(); y += nameStackV(ctx, P, p.name, x0, y, w, true); }
    if (starsShown(s, p)) { sep(); var sp2 = starPanelSource(p), sh = drawStarPanelV(ctx, P, sp2 || SAMPLE_STARS, x0, y, w); if (!sp2) drawSampleTagV(ctx, x0, y, w); y += sh; }
    if (pl.showScores) {
      sep();
      if (!pl.typed.length) { drawScoreHintV(ctx, P, x0, y, w, 150); scoreHintBox = exporting ? null : { l: x0, t: y, r: x0 + w, b: y + 150 }; y += 150; }
      else {
        var sd = s, top0 = y;
        if (pl.sample) { var realMeet = String(myOf(s).meet || "").trim(); sd = { my: Object.assign({}, SAMPLE_MY, { meet: realMeet || SAMPLE_MY.meet }) }; }
        drawMyHeroV(ctx, P, p, sd, x0, y, w, 190); y += 190;
        if (pl.evs.length) { y += 14; y += drawMyChipsV(ctx, P, sd, x0, y, w, pl.evs); }
        if (pl.sample) { drawSampleTagV(ctx, x0, top0, w); scoreHintBox = { l: x0, t: top0, r: x0 + w, b: y }; }
      }
    }
    return y - y0;
  }
  function drawSampleTagV(ctx, x, y, w) { // small pink "SAMPLE" pill on the top edge of the sample panel
    var tw = 124, th = 38, tx = x + w - 18 - tw, ty = y - th / 2;
    rrect(ctx, tx, ty, tw, th, th / 2); ctx.fillStyle = "#ff4f7b"; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 20px " + BODY; ctx.textBaseline = "middle"; spaced(ctx, "SAMPLE", tx + tw / 2, ty + th / 2 + 1, 2.6, "center"); ctx.textBaseline = "alphabetic";
  }
  function drawBuilder(ctx, t, p, s) {
    var A = addOf(s), P = palette(t, true), pl = builderPlan(s, p), pc = plc(s), y = 1690;
    medalBoxes = []; top100Box = null; scoreHintBox = null; builderBot = 0; builderSide = null;
    if (pl.h && pc.v) {
      var cx0 = pc.place === "right" ? 1004 - COLW : 76, ch = colStack(scratchCtx(), P, p, s, A, pl, cx0, 0);
      medalBoxes = []; scoreHintBox = null; // measuring pass only
      var right = pc.place === "right", ct = vColTop(s, ch, right);
      var gs = ctx.createLinearGradient(right ? W : 0, 0, right ? W - 580 : 580, 0);
      gs.addColorStop(0, rgbaArr(t.overlay, 0.84)); gs.addColorStop(0.62, rgbaArr(t.overlay, 0.66)); gs.addColorStop(1, rgbaArr(t.overlay, 0));
      ctx.fillStyle = gs; ctx.fillRect(right ? W - 580 : 0, 0, 580, H);
      colStack(ctx, P, p, s, A, pl, cx0, ct);
      y = ct; builderBot = ct + ch; builderSide = pc.place;
    } else if (pl.h && pc.place !== "bottom") {
      var tp0 = stackH(scratchCtx(), P, p, s, A, pl, 1690), hh = 1690 - tp0; medalBoxes = []; scoreHintBox = null; // measuring pass only
      var ys, g;
      if (pc.place === "top") {
        ys = 274 + hh; var tt = 274, bt = ys, gEnd = bt + 260;
        g = ctx.createLinearGradient(0, 0, 0, gEnd); g.addColorStop(0, rgbaArr(t.overlay, 0.5)); g.addColorStop(Math.min(0.9, (tt + 20) / gEnd), rgbaArr(t.overlay, 0.74)); g.addColorStop(Math.min(0.97, (bt - 20) / gEnd), rgbaArr(t.overlay, 0.7)); g.addColorStop(1, rgbaArr(t.overlay, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, gEnd);
      } else {
        ys = Math.min(1690, Math.round(960 + hh / 2 - 26)); var mt = ys - hh, g0 = Math.max(0, mt - 260), g1 = Math.min(1712, ys + 260), T = g1 - g0;
        g = ctx.createLinearGradient(0, g0, 0, g1); g.addColorStop(0, rgbaArr(t.overlay, 0)); g.addColorStop((mt - g0 + 20) / T, rgbaArr(t.overlay, 0.72)); g.addColorStop((ys - g0 - 10) / T, rgbaArr(t.overlay, 0.72)); g.addColorStop(1, rgbaArr(t.overlay, 0));
        ctx.fillStyle = g; ctx.fillRect(0, g0, W, T);
      }
      y = stackH(ctx, P, p, s, A, pl, ys); builderBot = ys;
    } else {
      if (pl.h) {
        var g0b = Math.max(240, y - pl.h - 220), gb = ctx.createLinearGradient(0, g0b, 0, 1712);
        gb.addColorStop(0, rgbaArr(t.overlay, 0)); gb.addColorStop(0.4, rgbaArr(t.overlay, 0.6)); gb.addColorStop(0.82, rgbaArr(t.overlay, 0.78)); gb.addColorStop(1, rgbaArr(t.overlay, 0.3));
        ctx.fillStyle = gb; ctx.fillRect(0, g0b, W, 1712 - g0b);
      }
      y = stackH(ctx, P, p, s, A, pl, y);
    }
    builderTop = y;
    // Committed / Signed crest: ranked + committed/signed only, locked top-right at its fixed size
    s.crest = A.crest && csOK(p) ? (s.crest === "S" || s.crest === "C" ? s.crest : p.cs) : "off";
    drawCrestAddon(ctx, t, p, s);
    if (A.top100) {
      // Default spot: top area, near the top-right, clear of the logo header (left) and the locked crest (top-right corner).
      var C = stkColors(t, s), o = movOf(s).top100 || { fx: (crestBox ? 690 : 896) / W, fy: 185 / H, k: crestBox ? 0.6 : 0.7 };
      var te = movClamp("burst", o), tcx = o.fx * W, tcy = o.fy * H;
      drawStarburst(ctx, tcx, tcy, o.k, C, ["TOP", "100", ""]);
      top100Box = { l: tcx - te.hw, t: tcy - te.hh, r: tcx + te.hw, b: tcy + te.hh };
      movBoxes.push({ id: "top100", kind: "burst", cx: tcx, cy: tcy, k: o.k, l: top100Box.l, t: top100Box.t, r: top100Box.r, b: top100Box.b });
    }
  }
  function drawPhotoOnly(ctx, t, p) {
    var D = window.D1Score; crestBox = null;
    D.setTheme(scoreTheme(t)); D.setLogo(assets.logo);
    D.hook.photo = function (c) { return drawScorePhoto(c, t); };
    if (D.setExt) D.setExt(badgesFlow(state.studio));
    if (D.setPlace) { var pco = badgesFlow(state.studio) ? plc(state.studio) : { v: false, place: "bottom", vy: "middle" }; D.setPlace(pco.v ? "v" : "h", pco.place, pco.vy); }
    if (D.setPhotoOnly) D.setPhotoOnly(true, false); // name and scores are drawn by the add-ons below
    var keepScore = D.S ? D.S.score : null; if (D.S) D.S.score = "";
    try { D.drawCard(ctx, !exporting); } finally { if (D.S) D.S.score = keepScore; }
    if (!exporting) D.afterDraw();
  }
  // ---------- Movable stickers + Top 100 badge (Dec 14, 2026 preview) ----------
  // Every sticker and the Top 100 badge can be dragged anywhere on the card and pinched to resize. Each item stores its centre as a
  // fraction of the card (fx, fy) plus a scale k, so the exported 1080x1920 image matches the preview exactly. The selected outline
  // is a DOM overlay (#mov-sel), so it can never appear in a saved image. Quick starts reset the positions.
  var MOV_KMIN = 0.45, MOV_KMAX = 2.2, movBoxes = [], movSel = null;
  function movOf(s) { if (!s.mov) s.mov = {}; return s.mov; }
  function movExt(kind, k) { if (kind === "crest") return { hw: (CREST_W + 2 * CREST_TAIL) * k / 2, hh: (crestOffB(state.studio) + 6) * k / 2 }; if (kind === "ribbon") return { hw: 216 * k, hh: 74 * k }; if (kind === "medal") return { hw: 150 * k, hh: 124 * k }; return { hw: 124 * k, hh: 124 * k }; }
  function movClamp(kind, o) {
    o.k = kind === "crest" ? Math.max(0.3, Math.min(1.3, o.k)) : Math.max(MOV_KMIN, Math.min(MOV_KMAX, o.k));
    var e = movExt(kind, o.k), cx = Math.max(e.hw, Math.min(W - e.hw, o.fx * W)), cy = Math.max(e.hh, Math.min(H - e.hh, o.fy * H));
    o.fx = cx / W; o.fy = cy / H; return e;
  }
  function movItem(id) { for (var i = 0; i < movBoxes.length; i++) if (movBoxes[i].id === id) return movBoxes[i]; return null; }
  function movRec(id, b) { var m = movOf(state.studio); if (!m[id]) m[id] = { fx: b.cx / W, fy: b.cy / H, k: b.k }; return m[id]; }
  function movBy(id, dx, dy) { var b = movItem(id); if (!b) return; var o = movRec(id, b); o.fx += dx / W; o.fy += dy / H; movClamp(b.kind, o); }
  function movScale(id, r) { var b = movItem(id); if (!b) return; var o = movRec(id, b); o.k *= r; movClamp(b.kind, o); }
  function movHit(x, y, pad) { for (var i = movBoxes.length - 1; i >= 0; i--) { var b = movBoxes[i]; if (x >= b.l - pad && x <= b.r + pad && y >= b.t - pad && y <= b.b + pad) return b.id; } return null; }
  function syncMovUi() {
    var el0 = $("mov-sel"); if (!el0) return;
    var b = movSel ? movItem(movSel) : null;
    if (!b) { el0.hidden = true; return; }
    var pad = 10, l = Math.max(0, b.l - pad), t = Math.max(0, b.t - pad), r = Math.min(W, b.r + pad), bt = Math.min(H, b.b + pad);
    el0.hidden = false; el0.style.left = (l / W * 100) + "%"; el0.style.top = (t / H * 100) + "%"; el0.style.width = ((r - l) / W * 100) + "%"; el0.style.height = ((bt - t) / H * 100) + "%";
  }
  function selectMov(id) { movSel = id; syncMovUi(); }
  var stickerSlots = []; // last rendered spots (canvas px) for tests
  function stickerZone(s, p) {
    if (s.type === "photo") {
      var lay = s.layout === "top" || s.layout === "minimal" ? s.layout : "bottom";
      if (lay === "top") return [topStatsEnd + 34, 1562 - 34];
      return [452, photoStatsTop - 28];
    }
    if (s.type === "only") {
      var zt = Math.max(300, crestBox && !movOf(s).crest ? crestBox.b + 20 : 0);
      if (builderSide) return [zt, 1690];
      if (builderBot) { var up = [zt, builderTop - 24], dn = [builderBot + 24, 1690]; return up[1] - up[0] >= dn[1] - dn[0] ? up : dn; } // Top / Middle: the larger open band
      return [zt, builderTop - 24];
    }
    if (s.type === "score" && window.D1Score && D1Score.textBox) {
      var tb = D1Score.textBox;
      if (tb.pos === "left" || tb.pos === "right") return [300, 1690];
      if (tb.pos === "middle") { var up2 = [290, tb.top - 36], dn2 = [tb.bottom + 40, 1690]; return up2[1] - up2[0] >= dn2[1] - dn2[0] ? up2 : dn2; }
      return tb.pos === "top" ? [tb.bottom + 40, 1690] : [290, tb.top - 36];
    }
    return null;
  }
  function vStickerPos(s) { return plc(s).vy; }
  function stickerSide(s) { if (s.type === "only") return builderSide; if (s.type === "score" && window.D1Score && D1Score.textBox && (D1Score.textBox.pos === "left" || D1Score.textBox.pos === "right")) return D1Score.textBox.pos; return null; }
  // Badges on: search for 3 default sticker spots. Each spot reserves room for the widest (ribbon) and tallest (starburst) sticker,
  // so mixed styles never overlap. Uses the largest scale (down to 0.5) where 3 spots fit, preferring the usual sticker area.
  function badgeStickerSpots(s, side) {
    var obs = [];
    movBoxes.forEach(function (m) { if (m.id.indexOf("stk:") !== 0) obs.push(m); });
    if (window.D1Score && D1Score.badgeBoxes) D1Score.badgeBoxes().forEach(function (b) { obs.push(b); });
    if (builderSide) obs.push({ l: builderSide === "left" ? 56 : 654, r: builderSide === "left" ? 426 : 1024, t: builderTop - 12, b: builderBot + 12 });
    else obs.push({ l: 0, r: W, t: builderTop - 12, b: (builderBot || 1690) + 12 });
    obs.push({ l: 0, r: W, t: 1700, b: H });
    var pad = 8, pc = plc(s), pref;
    if (side) { var vx = side === "left" ? 705 : 375; pref = [{ x: vx, y: 1300 }, { x: vx, y: 1560 }, { x: vx, y: 1040 }]; }
    else if (pc.place === "bottom") pref = [{ x: 244, y: 905 }, { x: 836, y: 905 }, { x: 540, y: 905 }];
    else if (pc.place === "middle") pref = [{ x: 244, y: 1440 }, { x: 836, y: 1440 }, { x: 540, y: 1440 }];
    else pref = [{ x: 244, y: 1470 }, { x: 836, y: 1470 }, { x: 540, y: 1470 }];
    var hit = function (a, b) { return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad; };
    for (var k = 1; k >= 0.49; k -= 0.05) {
      var hw = 216 * k, hh = 124 * k, cands = [];
      for (var y = 110 + hh; y <= 1690 - hh; y += 20) for (var x = 16 + hw; x <= W - 16 - hw; x += 20) {
        var bx = { l: x - hw, r: x + hw, t: y - hh, b: y + hh }, ok = true;
        for (var i = 0; i < obs.length; i++) if (hit(bx, obs[i])) { ok = false; break; }
        if (!ok) continue;
        var d = 1e9; pref.forEach(function (q) { d = Math.min(d, Math.hypot(x - q.x, y - q.y)); });
        cands.push({ x: x, y: y, d: d });
      }
      cands.sort(function (a, b) { return a.d - b.d; });
      var pick = [];
      for (var c = 0; c < cands.length && pick.length < 3; c++) {
        var q = cands[c], good = true;
        for (var j = 0; j < pick.length; j++) if (Math.abs(q.x - pick[j].x) < 2 * hw + pad && Math.abs(q.y - pick[j].y) < 2 * hh + pad) { good = false; break; }
        if (good) pick.push(q);
      }
      if (pick.length === 3) return pick.map(function (q) { return { x: q.x, y: q.y, k: Math.round(k * 100) / 100 }; });
    }
    return null;
  }
  function stickerSpots(s, p, style) {
    var side = stickerSide(s), nb = badgesFlow(s) && window.D1Score && D1Score.badgeBoxes ? D1Score.badgeBoxes().length : 0;
    if (nb) { // badges on the card: find 3 spots clear of the badges, info panel, crest, Top 100, pill and each other (Dec 15, 2026)
      var dyn = badgeStickerSpots(s, side); if (dyn) return dyn;
    }
    // Spots are the same for every style, so mixed starburst / ribbon stickers never land on each other (Dec 15, 2026).
    if (side) { var vx = side === "left" ? 705 : 375, vy0 = vStickerPos(s), ys = vy0 === "top" ? [1300, 760, 1030] : vy0 === "bottom" ? [660, 1200, 930] : [700, 1250, 975]; return [[vx, ys[0], 1], [vx, ys[1], 1], [vx, ys[2], 0.8]].map(function (q) { return { x: q[0], y: q[1], k: q[2] }; }); } // vertical: the open half of the photo
    var z = stickerZone(s, p); if (!z || !(z[1] - z[0] >= 110)) z = [560, 1120]; // always a spot: stickers can be dragged anywhere anyway
    var y0 = z[0], y1 = z[1], span = y1 - y0, k1 = Math.min(1, Math.max(0.6, span / 250)), out = [];
    if (span >= 480) { // two rows at full size: left + right on top, one centred below
      out = [{ x: 244, y: y0 + 125, k: 1 }, { x: 836, y: y0 + 125, k: 1 }, { x: 540, y: y1 - 125, k: 1 }];
    } else if (span >= 400) { // two rows, slightly smaller
      var k2 = Math.min(1, span / 500);
      out = [{ x: 244, y: y0 + 125 * k2, k: k2 }, { x: 836, y: y0 + 125 * k2, k: k2 }, { x: 540, y: y1 - 125 * k2, k: k2 }];
    } else { // one row: three smaller stickers side by side
      var k3 = Math.min(0.68, k1);
      out = [{ x: 190, y: y0 + span / 2, k: k3 }, { x: 540, y: y0 + span / 2, k: k3 }, { x: 890, y: y0 + span / 2, k: k3 }];
    }
    return out;
  }

  function drawStickers(ctx, t, p, s) {
    stickerSlots = [];
    if (!p || !stickerOn(s)) return;
    if (s.type === "only") poStickers(s, p);
    var list = stkOf(s).filter(function (x) { return stickerLines(x.key, p, s); }).slice(0, STK_MAX); if (!list.length) return;
    var used = {}, mv = movOf(s);
    list.forEach(function (st) {
      var style = st.key === "gym" ? "ribbon" : stkStyleOf(st, s), isMedal = !!(STICKER_BY[st.key] && STICKER_BY[st.key].medal), kind = isMedal ? "medal" : style;
      var id = "stk:" + st.key, ov = mv[id], cx, cy, k, nsp = 0;
      if (ov) { movClamp(kind, ov); cx = ov.fx * W; cy = ov.fy * H; k = ov.k; }
      else {
        var spots = stickerSpots(s, p, style); nsp = spots.length;
        if (!spots.length) spots = [{ x: style === "ribbon" ? 298 : 244, y: 700, k: 1 }];
        var i0 = (st.spot || 0) % spots.length, j = 0, idx = i0;
        while (j < spots.length) { idx = (i0 + j) % spots.length; var key = Math.round(spots[idx].x / 300) + ":" + Math.round(spots[idx].y); if (!used[key]) { used[key] = 1; break; } j++; }
        if (j >= spots.length) idx = i0; // every spot taken by another sticker: share the spot (drag to separate)
        cx = spots[idx].x; cy = spots[idx].y; k = spots[idx].k;
      }
      var C = stkColors(t, s), lines = stickerLines(st.key, p, s);
      if (isMedal) drawMedalSticker(ctx, cx, cy, k, STICKER_BY[st.key].medal);
      else if (style === "ribbon") drawRibbon(ctx, cx, cy, k, C, lines); else drawStarburst(ctx, cx, cy, k, C, lines);
      var e = movExt(kind, k);
      stickerSlots.push({ key: st.key, style: kind, l: cx - e.hw, t: cy - e.hh, r: cx + e.hw, b: cy + e.hh, spots: nsp });
      movBoxes.push({ id: id, kind: kind, cx: cx, cy: cy, k: k, l: cx - e.hw, t: cy - e.hh, r: cx + e.hw, b: cy + e.hh });
    });
  }
  function drawStudio(canvas) { drawStudio0(canvas); if (!exporting) syncMovUi(); }
  // Badges step for Star Card and Meet Score (Dec 15, 2026): the same Photo + Score badges, drawn by the score engine on top of the photo card.
  function badgesFlow(s) { return s.type === "only" && (s.preset === "overlay" || s.preset === "meet"); }
  function drawExtBadges(ctx, s) {
    var D = window.D1Score; if (!D || !D.S || !D.drawBadge) return;
    var on = badgesFlow(s); if (D.setExt) D.setExt(on); if (!on) return;
    var S = D.S;
    D.BADGES.forEach(function (bd) { var b = S.badges[bd.key]; if (!b.on || (S.custom && bd.key === "top100")) return; ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.s, b.s); D.drawBadge(ctx, bd.key); ctx.restore(); });
    if (!exporting && D.hook.frameOn && D.hook.frameOn() && S.sel && D.S.badges[S.sel] && D.S.badges[S.sel].on) {
      var bx = D.box(S.sel); ctx.save(); ctx.setLineDash([16, 12]); ctx.lineWidth = 5; ctx.strokeStyle = "#ffffff"; ctx.shadowColor = "rgba(14,40,26,.6)"; ctx.shadowBlur = 8;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx.l, bx.t, bx.r - bx.l, bx.b - bx.t, 18); else ctx.rect(bx.l, bx.t, bx.r - bx.l, bx.b - bx.t); ctx.stroke(); ctx.setLineDash([]);
      [[bx.l, bx.t], [bx.r, bx.t], [bx.l, bx.b], [bx.r, bx.b]].forEach(function (pt) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 14, 0, Math.PI * 2); ctx.fillStyle = "#ff4f7b"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke(); });
      ctx.restore();
    }
  }
  function drawStudio0(canvas) {
    var p = BY_ID[state.studio.id], s = state.studio, t = THEME_BY_KEY[s.theme] || THEMES[0];
    var ctx = canvas.getContext("2d"); ctx.textBaseline = "alphabetic"; ctx.clearRect(0, 0, W, H);
    crestBox = null; movBoxes = [];
    if (!p) { drawBackground(ctx, t); updateCrestHandle(); return; }
    if (s.type === "score" && window.D1Score) { if (D1Score.setPhotoOnly) D1Score.setPhotoOnly(false); drawScoreCard(ctx, t, p); drawStickers(ctx, t, p, s); updateCrestHandle(); return; }
    if (s.type === "only" && window.D1Score) { drawPhotoOnly(ctx, t, p); drawBuilder(ctx, t, p, s); drawExtBadges(ctx, s); drawStickers(ctx, t, p, s); updateCrestHandle(); return; }
    if (s.type === "photo") drawPhotoCard(ctx, t, p, assets.logo, currentPhoto(), s);
    else if (s.type === "commit") drawCommit(ctx, t, p, assets.logo, currentPhoto(), s);
    else { drawBackground(ctx, t); if (s.type === "single") drawSingle(ctx, t, p, assets.logo, s.board); else drawFull(ctx, t, p, assets.logo); }
    drawCrestAddon(ctx, t, p, s);
    drawStickers(ctx, t, p, s);
    updateCrestHandle();
  }
  // Invisible drag handle laid over the crest (hit area = crest box + 24px touch padding). The dashed ring is DOM-only, so exported PNGs stay clean.
  function updateCrestHandle() {
    var h = $("crest-handle"); if (!h) return;
    h.hidden = true; return; // crest is locked in place: no drag handle
    var b = crestBox; if (!b) { h.hidden = true; return; }
    var pad = 24, l = Math.max(0, b.l - pad), tp = Math.max(0, b.t - pad), r = Math.min(W, b.r + pad), bt = Math.min(H, b.b + pad);
    h.hidden = false;
    h.style.left = (l / W * 100) + "%"; h.style.top = (tp / H * 100) + "%"; h.style.width = ((r - l) / W * 100) + "%"; h.style.height = ((bt - tp) / H * 100) + "%";
    var ring = $("crest-ring");
    ring.style.left = ((b.l - l) / (r - l) * 100) + "%"; ring.style.top = ((b.t - tp) / (bt - tp) * 100) + "%";
    ring.style.width = ((b.r - b.l) / (r - l) * 100) + "%"; ring.style.height = ((b.b - b.t) / (bt - tp) * 100) + "%";
  }
  function setCrestCenter(cx, cy) {
    var s = state.studio, b = crestBox; if (!b) return;
    var hw = (b.r - b.l) / 2, hh = (b.b - b.t) / 2;
    cx = Math.min(1024 - hw, Math.max(56 + hw, cx)); cy = Math.min(1760 - hh, Math.max(120 + hh, cy));
    var first = !s.crestAt; s.crestAt = { x: cx, y: cy };
    if (first) renderStudioControls();
  }
  var wheelUiT = 0;
  function crestCenter() { var s = state.studio; return s.crestAt ? { x: s.crestAt.x, y: s.crestAt.y } : crestBox ? { x: (crestBox.l + crestBox.r) / 2, y: (crestBox.t + crestBox.b) / 2 } : null; }
  function ensureCrestAt() { var c = crestCenter(); if (c && !state.studio.crestAt) state.studio.crestAt = c; }
  function moveCrestBy(dx, dy) { var c = crestCenter(); if (c) setCrestCenter(c.x + dx, c.y + dy); }
  // Pinch / wheel resize: continuous scale (0.55 - 1.65) around the crest center, while the pinch midpoint also moves it.
  function scaleCrestBy(r, dx, dy) {
    var s = state.studio, c = crestCenter(); if (!c || !crestBox) return;
    var old = crestScaleOf(s), nw = Math.min(crestScaleMax(s), Math.max(CREST_MIN, old * r)), q = nw / old;
    s.crestScale = nw;
    var hw = (crestBox.r - crestBox.l) / 2 * q, hh = (crestBox.b - crestBox.t) / 2 * q, x = c.x + (dx || 0), y = c.y + (dy || 0);
    s.crestAt = { x: Math.min(1024 - hw, Math.max(56 + hw, x)), y: Math.min(1760 - hh, Math.max(120 + hh, y)) };
  }
  function initCrestDrag() {
    var h = $("crest-handle"), stage = $("studio-stage"), drag = null;
    var grip = $("crest-grip"), rs = null;
    grip.addEventListener("pointerdown", function (e) {
      if (!crestBox || e.pointerType !== "mouse" || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var r = stage.getBoundingClientRect(), k = r.width / W, cx = r.left + (crestBox.l + crestBox.r) / 2 * k, cy = r.top + (crestBox.t + crestBox.b) / 2 * k;
      rs = { id: e.pointerId, cx: cx, cy: cy, d: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, sc: crestScaleOf(state.studio) };
      ensureCrestAt(); h.classList.add("is-dragging"); stage.classList.add("is-crest-drag");
    });
    grip.addEventListener("pointermove", function (e) {
      if (!rs || e.pointerId !== rs.id) return; e.preventDefault(); e.stopPropagation();
      var s = state.studio; s.crestScale = Math.min(crestScaleMax(s), Math.max(CREST_MIN, rs.sc * (Math.hypot(e.clientX - rs.cx, e.clientY - rs.cy) || 1) / rs.d));
      scheduleRender();
    });
    function gripEnd(e) { if (!rs || e.pointerId !== rs.id) return; rs = null; h.classList.remove("is-dragging"); stage.classList.remove("is-crest-drag"); renderStudioControls(); }
    grip.addEventListener("pointerup", gripEnd); grip.addEventListener("pointercancel", gripEnd); grip.addEventListener("lostpointercapture", gripEnd);
    h.addEventListener("wheel", function (e) {
      if (!crestBox) return;
      e.preventDefault(); e.stopPropagation();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      scaleCrestBy(Math.exp(-dy * 0.0016), 0, 0); scheduleRender();
      clearTimeout(wheelUiT); wheelUiT = setTimeout(renderStudioControls, 220);
    }, { passive: false });
    h.addEventListener("pointerdown", function (e) {
      if (!crestBox || drag) return;
      if (e.pointerType !== "mouse" || e.button !== 0) return; // touch: handled by the stage touch gestures (drag + pinch-resize)
      e.preventDefault(); e.stopPropagation();
      try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: (crestBox.l + crestBox.r) / 2, cy: (crestBox.t + crestBox.b) / 2 };
      h.classList.add("is-dragging"); stage.classList.add("is-crest-drag");
      hintSeen = true; $("drag-hint").classList.add("is-faded");
    });
    h.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      var k = W / stage.getBoundingClientRect().width;
      setCrestCenter(drag.cx + (e.clientX - drag.x) * k, drag.cy + (e.clientY - drag.y) * k);
      scheduleRender();
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; h.classList.remove("is-dragging"); stage.classList.remove("is-crest-drag");
    }
    h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end); h.addEventListener("lostpointercapture", end);
    h.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 48 : 12, dx = 0, dy = 0;
      if (e.key === "ArrowLeft") dx = -step; else if (e.key === "ArrowRight") dx = step; else if (e.key === "ArrowUp") dy = -step; else if (e.key === "ArrowDown") dy = step; else return;
      e.preventDefault(); if (!crestBox) return;
      setCrestCenter((crestBox.l + crestBox.r) / 2 + dx, (crestBox.t + crestBox.b) / 2 + dy); scheduleRender();
    });
    h.addEventListener("dblclick", function (e) { e.stopPropagation(); });
  }
  var rafId = 0;
  function scheduleRender() {
    schedulePrepareSave();
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; if (state.tab === "studio" || window.__ppForceRender) drawStudio($("studio-canvas")); });
  }

  // ---------- Drag to move + pinch to zoom (Instagram Stories style) ----------
  var gestureActive = false, hintTimer = 0, hintSeen = false;
  function photoDims(img) {
    var z = state.studio.zoom / 100, iw = imgW(img), ih = imgH(img), cover = Math.max(W / iw, H / ih) * z;
    return { dw: iw * cover, dh: ih * cover };
  }
  // Photo position: s.ox / s.oy are pixel offsets from the centered position, so the photo can move even when it is exactly
  // card-sized. Legacy posx / posy (percent of the overflow) are still read for older in-memory state.
  function photoLeft(s, dw) { var ox = s.ox != null ? s.ox : (Math.abs(W - dw) > 0.5 ? (W - dw) * (s.posx / 100 - 0.5) : 0); return (W - dw) / 2 + ox; }
  function photoTop(s, dh) { var oy = s.oy != null ? s.oy : (Math.abs(H - dh) > 0.5 ? (H - dh) * (s.posy / 100 - 0.5) : 0); return (H - dh) / 2 + oy; }
  // Free range (Dec 14, 2026): the photo may be dragged / pinched so far in any direction that only PHOTO_KEEP px of it stays
  // on the card, so the athlete can be moved clear of the stats in every layout. Exposed areas show the theme backdrop.
  var PHOTO_KEEP = 170;
  function clampFrame() {
    var s = state.studio, img = currentPhoto();
    s.zoom = Math.min(300, Math.max(50, s.zoom));
    if (!img) { s.ox = 0; s.oy = 0; s.posx = 50; s.posy = 50; return; }
    var d = photoDims(img), px = photoLeft(s, d.dw), py = photoTop(s, d.dh);
    var kx = Math.min(PHOTO_KEEP, d.dw), ky = Math.min(PHOTO_KEEP, d.dh);
    px = Math.min(W - kx, Math.max(kx - d.dw, px)); py = Math.min(H - ky, Math.max(ky - d.dh, py));
    s.ox = px - (W - d.dw) / 2; s.oy = py - (H - d.dh) / 2;
  }
  function panBy(dxCss, dyCss) {
    var img = currentPhoto(), s = state.studio; if (!img) return;
    var k = W / $("studio-stage").getBoundingClientRect().width, d = photoDims(img);
    s.ox = photoLeft(s, d.dw) + dxCss * k - (W - d.dw) / 2; s.oy = photoTop(s, d.dh) + dyCss * k - (H - d.dh) / 2;
    clampFrame(); syncZoomUi();
  }
  // Zoom to a new percentage while keeping the photo point under (fx, fy) (canvas px) fixed.
  function zoomAround(fx, fy, newZoom, fx2, fy2) {
    var img = currentPhoto(), s = state.studio; if (!img) return;
    var d0 = photoDims(img), x0 = photoLeft(s, d0.dw), y0 = photoTop(s, d0.dh);
    var u = (fx - x0) / d0.dw, v = (fy - y0) / d0.dh;
    s.zoom = Math.min(300, Math.max(50, newZoom));
    var d1 = photoDims(img), tx = fx2 == null ? fx : fx2, ty = fy2 == null ? fy : fy2;
    s.ox = (tx - u * d1.dw) - (W - d1.dw) / 2; s.oy = (ty - v * d1.dh) - (H - d1.dh) / 2;
    clampFrame(); syncZoomUi();
  }
  function syncZoomUi() {
    var z = Math.round(state.studio.zoom);
    $("photo-zoom").value = z; $("zoom-out").textContent = z + "%"; $("frame-vals").textContent = "Zoom " + z + "%";
  }
  function resetPhotoFrame() { state.studio.zoom = 100; state.studio.posx = 50; state.studio.posy = 50; state.studio.ox = 0; state.studio.oy = 0; }
  function resetAndRender() { var had = !!(assets.cropped && assets.cropFor === sourcePhoto()); assets.cropped = null; assets.cropFor = null; assets.cropState = null; resetPhotoFrame(); renderStudioControls(); scheduleRender(); toast(had ? "Photo reset to the original" : "Photo reset"); }
  function fadeHint() { var h = $("drag-hint"); clearTimeout(hintTimer); hintTimer = setTimeout(function () { h.classList.add("is-faded"); }, 2600); }
  function setGestureActive(on) {
    var stage = $("studio-stage"), hint = $("drag-hint");
    stage.classList.toggle("is-photo", on);
    $("frame-bar").hidden = !on; $("frame-tip").hidden = !on;
    if (on && !gestureActive) { hint.hidden = false; if (hintSeen) hint.classList.add("is-faded"); else { hint.classList.remove("is-faded"); fadeHint(); } }
    if (!on) hint.hidden = true;
    if (on) syncZoomUi();
    gestureActive = on;
  }
  // Shared iOS-safe touch gestures: non-passive touch listeners that preventDefault, 1-finger pan, 2-finger pinch
  // around the midpoint. Every finger change re-baselines, so going from 2 fingers to 1 never jumps.
  // Pointer Events gestures (touch + pen): 1 pointer = pan, 2 = pinch around the midpoint. Every pointer change re-baselines,
  // so going from 2 fingers to 1 never jumps. Mouse uses the separate pointer handlers below. One input model, no touch events.
  function bindTouch(el, h) {
    var ptrs = {}, active = false, last = null;
    function snap() {
      var ids = Object.keys(ptrs); if (!ids.length) return null; var a = ptrs[ids[0]];
      if (ids.length === 1) return { n: 1, x: a.x, y: a.y, d: 0 };
      var b = ptrs[ids[1]]; return { n: 2, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
    }
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      if (Object.keys(ptrs).length >= 2) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; var cur = snap();
      if (!active) { if (!h.start(e, cur)) return; active = true; } else if (h.more) h.more(e, cur);
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      last = cur;
    });
    el.addEventListener("pointermove", function (e) {
      if (!ptrs[e.pointerId]) return; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (!active) return; e.preventDefault();
      var cur = snap(); if (!cur) return;
      if (!last || cur.n !== last.n) { last = cur; return; }
      if (cur.n === 1) h.pan(cur.x - last.x, cur.y - last.y, cur); else h.pinch(cur.d / last.d, last, cur);
      last = cur;
    });
    function end(e) {
      if (!ptrs[e.pointerId]) return; delete ptrs[e.pointerId];
      var cur = snap();
      if (!cur) { var was = active; active = false; last = null; if (was && h.end) h.end(); } else last = cur;
    }
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end); el.addEventListener("lostpointercapture", end);
    ["gesturestart", "gesturechange", "gestureend"].forEach(function (n) {
      el.addEventListener(n, function (e) { if (active || (h.block && h.block())) e.preventDefault(); });
    });
    el.addEventListener("contextmenu", function (e) { if (active) e.preventDefault(); });
  }
  function initGestures() {
    var stage = $("studio-stage"), handle = $("crest-handle"), mode = null, mouse = null, itemKey = null, movId = null;
    function movAt(cx, cy, pad) { var q = toCanvas(cx, cy); return movHit(q.x, q.y, pad); }
    function scoreHit(cur, pad) { if ((state.studio.type !== "score" && state.studio.type !== "only") || !window.D1Score) return null; var p = toCanvas(cur.x, cur.y); return D1Score.hit(p.x, p.y, pad); }
    function cssK() { return W / stage.getBoundingClientRect().width; }
    function toCanvas(x, y) { var r = stage.getBoundingClientRect(), k = W / r.width; return { x: (x - r.left) * k, y: (y - r.top) * k }; }
    function nearCrest(cur) {
      return false; // crest is locked: touches on it move the photo
      if (!crestBox || handle.hidden) return false;
      var p = toCanvas(cur.x, cur.y), pad = 90;
      return p.x >= crestBox.l - pad && p.x <= crestBox.r + pad && p.y >= crestBox.t - pad && p.y <= crestBox.b + pad;
    }
    function begin() {
      if (mode === "crest") { handle.classList.add("is-dragging"); stage.classList.add("is-crest-drag"); stage.classList.remove("is-grabbing"); ensureCrestAt(); }
      else stage.classList.add("is-grabbing");
      hintSeen = true; $("drag-hint").classList.add("is-faded");
    }
    bindTouch(stage, {
      start: function (e, cur) {
        var mk = movAt(cur.x, cur.y, 36);
        if (mk) { mode = "mov"; movId = mk; selectMov(mk); stage.classList.add("is-grabbing"); return true; }
        if (movSel) { movSel = null; syncMovUi(); }
        var k = scoreHit(cur, 60);
        if (k) { mode = "item"; itemKey = k; D1Score.pick(k); stage.classList.add("is-grabbing"); return true; }
        var onHandle = !!(crestBox && !handle.hidden && handle.contains(e.target));
        if (onHandle || (cur.n === 2 && nearCrest(cur))) mode = "crest"; else if (gestureActive) mode = "photo"; else return false;
        begin(); return true;
      },
      more: function (e, cur) { if (mode === "photo") { var mk2 = movAt(cur.x, cur.y, 36); if (mk2) { mode = "mov"; movId = mk2; selectMov(mk2); return; } } var k2 = mode === "photo" ? scoreHit(cur, 60) : null; if (k2) { mode = "item"; itemKey = k2; D1Score.pick(k2); return; } if (mode === "photo" && cur.n === 2 && (nearCrest(cur) || handle.contains(e.target))) { mode = "crest"; begin(); } },
      pan: function (dx, dy) { if (mode === "mov") { var km = cssK(); movBy(movId, dx * km, dy * km); } else if (mode === "item") { var kk = cssK(); D1Score.moveBy(itemKey, dx * kk, dy * kk); } else if (mode === "photo") panBy(dx, dy); else { var k = cssK(); moveCrestBy(dx * k, dy * k); } scheduleRender(); },
      pinch: function (r, a, b) {
        if (mode === "mov") { var kv = cssK(); movBy(movId, (b.x - a.x) * kv, (b.y - a.y) * kv); movScale(movId, r); }
        else if (mode === "item") { var ki = cssK(); D1Score.moveBy(itemKey, (b.x - a.x) * ki, (b.y - a.y) * ki); D1Score.scaleBy(itemKey, r); }
        else if (mode === "photo") { var p0 = toCanvas(a.x, a.y), p1 = toCanvas(b.x, b.y); zoomAround(p0.x, p0.y, state.studio.zoom * r, p1.x, p1.y); }
        else { var k = cssK(); scaleCrestBy(r, (b.x - a.x) * k, (b.y - a.y) * k); }
        scheduleRender();
      },
      end: function () {
        var was = mode; mode = null;
        handle.classList.remove("is-dragging"); stage.classList.remove("is-crest-drag"); stage.classList.remove("is-grabbing");
        if (was === "crest") renderStudioControls();
      },
      block: function () { return gestureActive; }
    });
    // Mouse: drag to pan (touch is handled above).
    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button === 0 && !(e.target.closest && e.target.closest("#crest-handle"))) {
        var mvk = movAt(e.clientX, e.clientY, 16);
        if (mvk) { e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } selectMov(mvk); mouse = { id: e.pointerId, x: e.clientX, y: e.clientY, mov: mvk }; stage.classList.add("is-grabbing"); return; }
        var mk = scoreHit({ x: e.clientX, y: e.clientY }, 20);
        if (mk) { e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } D1Score.pick(mk); mouse = { id: e.pointerId, x: e.clientX, y: e.clientY, item: mk }; stage.classList.add("is-grabbing"); return; }
      }
      if (!gestureActive || e.pointerType !== "mouse" || e.button !== 0) return;
      e.preventDefault();
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      mouse = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stage.classList.add("is-grabbing"); hintSeen = true; $("drag-hint").classList.add("is-faded");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!mouse || e.pointerId !== mouse.id) return;
      e.preventDefault();
      var dx = e.clientX - mouse.x, dy = e.clientY - mouse.y; mouse.x = e.clientX; mouse.y = e.clientY;
      if (mouse.mov) { var mvk2 = cssK(); movBy(mouse.mov, dx * mvk2, dy * mvk2); scheduleRender(); return; }
      if (mouse.item) { var mkk = cssK(); D1Score.moveBy(mouse.item, dx * mkk, dy * mkk); scheduleRender(); return; }
      panBy(dx, dy); scheduleRender();
    });
    function mend(e) { if (!mouse || e.pointerId !== mouse.id) return; mouse = null; stage.classList.remove("is-grabbing"); }
    stage.addEventListener("pointerup", mend); stage.addEventListener("pointercancel", mend); stage.addEventListener("lostpointercapture", mend);
    stage.addEventListener("wheel", function (e) {
      var wm = movAt(e.clientX, e.clientY, 16);
      if (wm) { e.preventDefault(); selectMov(wm); movScale(wm, Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0015)); scheduleRender(); return; }
      var wk = scoreHit({ x: e.clientX, y: e.clientY }, 20);
      if (wk) { e.preventDefault(); D1Score.pick(wk); D1Score.scaleBy(wk, Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0015)); scheduleRender(); return; }
      if (!gestureActive) return;
      e.preventDefault();
      var c = toCanvas(e.clientX, e.clientY);
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAround(c.x, c.y, state.studio.zoom * Math.exp(-dy * 0.0018));
      scheduleRender();
    }, { passive: false });
    stage.addEventListener("dblclick", function (e) { if (gestureActive && !(e.target.closest && e.target.closest("#crest-handle"))) { e.preventDefault(); resetAndRender(); } });
  }

  // ---------- Crop Photo modal (9:16 Story frame, layout guides, drag / pinch / rotate / fill-fit) ----------
  var crop = { src: null, work: null, rot: 0, mode: "fill", zoom: 1, ox: 0, oy: 0, raf: 0, last: null };
  var CROP_MIN = 0.5, CROP_MAX = 4;
  function cropWork() {
    // Downscaled (max 3000px) + rotated working copy of the original photo.
    var src = crop.src, iw = imgW(src), ih = imgH(src), sc = Math.min(1, 3000 / Math.max(iw, ih)), r = crop.rot % 180 !== 0;
    if (sc === 1 && crop.rot === 0) return src;
    var cv = document.createElement("canvas"), w = Math.round(iw * sc), hh = Math.round(ih * sc);
    cv.width = r ? hh : w; cv.height = r ? w : hh;
    var c = cv.getContext("2d"); c.translate(cv.width / 2, cv.height / 2); c.rotate(crop.rot * Math.PI / 180); c.drawImage(src, -w / 2, -hh / 2, w, hh);
    return cv;
  }
  function cropDims() {
    var iw = imgW(crop.work), ih = imgH(crop.work);
    var base = crop.mode === "fit" ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih), sc = base * crop.zoom;
    return { dw: iw * sc, dh: ih * sc };
  }
  function cropClamp() {
    crop.zoom = Math.min(CROP_MAX, Math.max(CROP_MIN, crop.zoom));
    var d = cropDims(), mx = Math.abs(d.dw - W) / 2, my = Math.abs(d.dh - H) / 2;
    crop.ox = Math.min(mx, Math.max(-mx, crop.ox)); crop.oy = Math.min(my, Math.max(-my, crop.oy));
  }
  function cropZoomAround(fx, fy, z, tx, ty) {
    var d0 = cropDims(), u = (fx - (W / 2 + crop.ox)) / d0.dw, v = (fy - (H / 2 + crop.oy)) / d0.dh;
    crop.zoom = Math.min(CROP_MAX, Math.max(CROP_MIN, z));
    var d1 = cropDims(), ax = tx == null ? fx : tx, ay = ty == null ? fy : ty;
    crop.ox = ax - W / 2 - u * d1.dw; crop.oy = ay - H / 2 - v * d1.dh;
    cropClamp(); syncCropUi(); paintCropSoon();
  }
  function syncCropUi() {
    var z = Math.round(crop.zoom * 100);
    $("crop-zoom").value = z; $("crop-zoom-out").textContent = z + "%";
    document.querySelectorAll("#crop-mode button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-mode") === crop.mode ? "true" : "false"); });
  }
  function paintCropSoon() { if (crop.raf) return; crop.raf = requestAnimationFrame(function () { crop.raf = 0; paintCrop(); }); }
  function cropPlace(cw) {
    var f = cw / W, d = cropDims();
    return { x: (W / 2 + crop.ox - d.dw / 2) * f, y: (H / 2 + crop.oy - d.dh / 2) * f, w: d.dw * f, h: d.dh * f };
  }
  // Translucent guides for where the card's header, stats and footer sit in the selected layout.
  function cropGuides(c) {
    var s = state.studio, lay = s.layout === "top" || s.layout === "minimal" ? s.layout : "bottom", zones;
    if (s.type === "commit") zones = [[0, 330, "Header"], [430, 1562, "Commit text & stats"], [1562, H, "Footer"]];
    else if (lay === "top") zones = [[0, 330, "Header"], [400, Math.max(900, topStatsEnd + 10), "Stats"], [1562, H, "Footer"]];
    else zones = [[0, 330, "Header"], [Math.min(1400, photoStatsTop - 10), 1562, "Stats"], [1562, H, "Footer"]];
    zones.forEach(function (z) {
      var big = z[2] !== "Header" && z[2] !== "Footer";
      c.fillStyle = big ? "rgba(31,92,58,.42)" : "rgba(31,92,58,.26)"; c.fillRect(0, z[0], W, z[1] - z[0]);
      c.save(); c.setLineDash([22, 16]); c.lineWidth = 5; c.strokeStyle = "rgba(255,79,123,.95)";
      c.beginPath(); if (z[0] > 0) { c.moveTo(0, z[0]); c.lineTo(W, z[0]); } if (z[1] < H) { c.moveTo(0, z[1]); c.lineTo(W, z[1]); } c.stroke(); c.restore();
      c.font = "800 " + (big ? 44 : 34) + "px " + BODY; var label = z[2].toUpperCase(), tw = c.measureText(label).width + 48, ty = big ? z[0] + 40 : z[0] + (z[1] - z[0]) / 2 - 28;
      rrect(c, (W - tw) / 2, ty, tw, big ? 66 : 56, 28); c.fillStyle = "rgba(255,255,255,.88)"; c.fill();
      c.fillStyle = "#1f5c3a"; c.textAlign = "center"; c.fillText(label, W / 2, ty + (big ? 48 : 41));
    });
    if (crestBox) { c.save(); c.setLineDash([16, 12]); c.lineWidth = 5; c.strokeStyle = "rgba(255,255,255,.9)"; rrect(c, crestBox.l, crestBox.t, crestBox.r - crestBox.l, crestBox.b - crestBox.t, 22); c.stroke(); c.restore(); }
    rrect(c, 56, 56, W - 112, H - 112, 30); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke();
  }
  function paintCrop() {
    var cv = $("crop-canvas"), c = cv.getContext("2d"), t = THEME_BY_KEY[state.studio.theme] || THEMES[0], f = cv.width / W;
    c.setTransform(f, 0, 0, f, 0, 0); c.clearRect(0, 0, W, H); drawPhotoBackdrop(c, t);
    c.setTransform(1, 0, 0, 1, 0, 0);
    var p = cropPlace(cv.width); drawFeathered(c, crop.work, p.x, p.y, p.w, p.h, cv.width, cv.height, Math.min(p.w, p.h) * 0.16);
    c.setTransform(f, 0, 0, f, 0, 0); cropGuides(c); c.setTransform(1, 0, 0, 1, 0, 0);
  }
  function openCrop() {
    var src = sourcePhoto(); if (!src) { toast("Add a photo first"); return; }
    crop.src = src;
    var st = assets.cropFor === src && assets.cropState;
    crop.rot = st ? st.rot : 0; crop.mode = st ? st.mode : "fill"; crop.zoom = st ? st.zoom : 1; crop.ox = st ? st.ox : 0; crop.oy = st ? st.oy : 0;
    crop.work = cropWork(); cropClamp();
    var names = { bottom: "Bottom Stats", top: "Top Stats", minimal: "Minimal" };
    $("crop-tag").textContent = state.studio.type === "commit" ? "Commit card guides" : (names[state.studio.layout] || "Bottom Stats") + " guides";
    crop.last = document.activeElement;
    $("crop-modal").hidden = false; document.body.classList.add("pp-modal-open");
    syncCropUi(); paintCrop();
    setTimeout(function () { $("crop-close").focus(); }, 0);
  }
  function closeCrop() {
    if ($("crop-modal").hidden) return;
    $("crop-modal").hidden = true; document.body.classList.remove("pp-modal-open");
    if (crop.last && crop.last.focus) { try { crop.last.focus(); } catch (e) { /* ignore */ } }
  }
  function applyCrop() {
    var S = 1.5, out = document.createElement("canvas"); out.width = W * S; out.height = H * S;
    var p = cropPlace(out.width), oc = out.getContext("2d");
    drawFeathered(oc, crop.work, p.x, p.y, p.w, p.h, out.width, out.height, Math.min(p.w, p.h) * 0.16);
    out.__soft = p.x > 0.5 || p.y > 0.5 || p.x + p.w < out.width - 0.5 || p.y + p.h < out.height - 0.5;
    delete featherCache[out.width + "x" + out.height]; // free the big offscreen buffer
    assets.cropped = out; assets.cropFor = crop.src; assets.cropState = { rot: crop.rot, mode: crop.mode, zoom: crop.zoom, ox: crop.ox, oy: crop.oy };
    resetPhotoFrame(); closeCrop(); renderStudioControls(); scheduleRender();
    toast("Crop applied \u2014 Reset Photo restores the original");
  }
  function initCrop() {
    var stage = $("crop-stage"), mouse = null;
    function k() { return W / stage.getBoundingClientRect().width; }
    function toC(x, y) { var r = stage.getBoundingClientRect(), kk = W / r.width; return { x: (x - r.left) * kk, y: (y - r.top) * kk }; }
    bindTouch(stage, {
      start: function () { stage.classList.add("is-grabbing"); return true; },
      pan: function (dx, dy) { var kk = k(); crop.ox += dx * kk; crop.oy += dy * kk; cropClamp(); paintCropSoon(); },
      pinch: function (r, a, b) { var p0 = toC(a.x, a.y), p1 = toC(b.x, b.y); cropZoomAround(p0.x, p0.y, crop.zoom * r, p1.x, p1.y); },
      end: function () { stage.classList.remove("is-grabbing"); },
      block: function () { return true; }
    });
    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      mouse = { id: e.pointerId, x: e.clientX, y: e.clientY }; stage.classList.add("is-grabbing");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!mouse || e.pointerId !== mouse.id) return;
      var kk = k(); crop.ox += (e.clientX - mouse.x) * kk; crop.oy += (e.clientY - mouse.y) * kk; mouse.x = e.clientX; mouse.y = e.clientY;
      cropClamp(); paintCropSoon();
    });
    function mend(e) { if (!mouse || e.pointerId !== mouse.id) return; mouse = null; stage.classList.remove("is-grabbing"); }
    stage.addEventListener("pointerup", mend); stage.addEventListener("pointercancel", mend); stage.addEventListener("lostpointercapture", mend);
    stage.addEventListener("wheel", function (e) {
      e.preventDefault(); var c = toC(e.clientX, e.clientY), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      cropZoomAround(c.x, c.y, crop.zoom * Math.exp(-dy * 0.0018));
    }, { passive: false });
    $("crop-zoom").addEventListener("input", function () { cropZoomAround(W / 2, H / 2, Number(this.value) / 100); });
    document.querySelectorAll("#crop-mode button").forEach(function (b) {
      b.addEventListener("click", function () { crop.mode = b.getAttribute("data-mode"); crop.zoom = 1; crop.ox = 0; crop.oy = 0; cropClamp(); syncCropUi(); paintCrop(); });
    });
    $("crop-rotate").addEventListener("click", function () { crop.rot = (crop.rot + 90) % 360; crop.work = cropWork(); crop.zoom = 1; crop.ox = 0; crop.oy = 0; cropClamp(); syncCropUi(); paintCrop(); });
    $("crop-reset").addEventListener("click", function () { crop.rot = 0; crop.mode = "fill"; crop.zoom = 1; crop.ox = 0; crop.oy = 0; crop.work = cropWork(); cropClamp(); syncCropUi(); paintCrop(); });
    $("crop-apply").addEventListener("click", applyCrop);
    $("crop-cancel").addEventListener("click", closeCrop);
    $("crop-close").addEventListener("click", closeCrop);
    $("crop-backdrop").addEventListener("click", closeCrop);
    $("photo-crop").addEventListener("click", openCrop);
    $("frame-crop").addEventListener("click", openCrop);
    document.addEventListener("keydown", function (e) {
      if ($("crop-modal").hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeCrop(); }
      else if (e.key === "Tab") {
        var f = [].filter.call($("crop-modal").querySelectorAll("button, input"), function (n) { return !n.disabled; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  function revealSwatch(b) {
    var sw = b.parentNode && b.parentNode.classList.contains("pp-swatches") ? b.parentNode : $("studio-themes"), l = b.offsetLeft - sw.offsetLeft;
    if (l < sw.scrollLeft || l + b.offsetWidth > sw.scrollLeft + sw.clientWidth) sw.scrollTo({ left: Math.max(0, l - 12), behavior: "smooth" });
  }


  // ---------- Step-by-step editor: pinned preview on top, one step at a time, Back / Next + dots ----------
  var STEPS = [{ k: "card", n: "Start" }, { k: "place", n: "Placement" }, { k: "photo", n: "Photo" }, { k: "addons", n: "Add-ons" }, { k: "score", n: "Score" }, { k: "badges", n: "Badges" }, { k: "text", n: "Text" }, { k: "myscores", n: "Meet Score" }, { k: "crest", n: "Crest" }, { k: "stickers", n: "Stickers" }, { k: "colors", n: "Colors" }, { k: "save", n: "Save" }];
  var stepKey = "card", stepsReady = false, stepEls = null;
  function stepOn(k) {
    var t = state.studio.type;
    if (k === "photo") return !$("ctl-photo").hidden;
    if (k === "place") return hasPanel(state.studio); // Just her photo has no info panel to place, so the step is skipped
    if (k === "addons") return t === "only";
    if (k === "score") return t === "score";
    if (k === "text") return t === "score" || t === "only";
    if (k === "badges") return t === "score" || badgesFlow(state.studio);
    if (k === "crest") return t === "only" ? !!(addOf(state.studio).crest && csOK(BY_ID[state.studio.id])) : !$("ctl-crest").hidden;
    if (k === "myscores") return (t === "photo" || (t === "only" && addOf(state.studio).scores)) && !!BY_ID[state.studio.id]; // custom + ranked Photo Overlay
    if (k === "stickers") return stickerOn(state.studio);
    return true;
  }
  function liveSteps() { // Star Card / Meet Score: Badges sits right before Stickers (Photo + Score keeps its own order)
    var l = STEPS.filter(function (x) { return stepOn(x.k); });
    if (badgesFlow(state.studio)) { var bi = l.findIndex(function (x) { return x.k === "badges"; }), si = l.findIndex(function (x) { return x.k === "stickers"; }); if (bi >= 0 && si >= 0 && bi !== si - 1) { var bb = l.splice(bi, 1)[0]; si = l.findIndex(function (x) { return x.k === "stickers"; }); l.splice(si, 0, bb); } }
    return l;
  }
  function navSync(list) {
    list = list || liveSteps(); var keys = list.map(function (x) { return x.k; }), i = keys.indexOf(stepKey);
    if (i < 0) { stepKey = "card"; goStep("card"); return; } // the current step is gone (e.g. signed back in as another kind of gymnast)
    $("ps-title").textContent = (i + 1) + " \u00b7 " + list[i].n;
    $("ps-back").disabled = i <= 0; $("ps-next").disabled = i >= list.length - 1;
    $("ps-next").textContent = keys[i + 1] === "save" ? "Save \u203a" : "Next \u203a";
    var dh = $("ps-dots");
    if (dh.getAttribute("data-keys") !== keys.join(",")) {
      dh.innerHTML = ""; dh.setAttribute("data-keys", keys.join(","));
      list.forEach(function (st) { var d = el("button", "ps-dot"); d.type = "button"; d.setAttribute("data-step", st.k); d.setAttribute("aria-label", "Step: " + st.n); d.addEventListener("click", function () { goStep(st.k); }); dh.appendChild(d); });
    }
    [].forEach.call(dh.children, function (d, j) { if (j === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); d.classList.toggle("done", j < i); });
  }
  function goStep(k) {
    var list = liveSteps(), keys = list.map(function (x) { return x.k; });
    if (keys.indexOf(k) < 0) k = keys.indexOf(stepKey) >= 0 ? stepKey : "card";
    var prev = stepKey; stepKey = k;
    if (!stepEls) stepEls = [].slice.call(document.querySelectorAll(".ps-step"));
    stepEls.forEach(function (sec) { sec.hidden = sec.getAttribute("data-step") !== k; });
    if ((state.studio.type === "score" || state.studio.type === "only") && window.D1Score && D1Score.ready) { D1Score.refresh(k); if (k === "text") D1Score.loadFonts(); }
    navSync(list);
    if (prev !== k) $("ps-body").scrollTop = 0;
    scheduleRender();
  }
  function stepBy(d) { var keys = liveSteps().map(function (x) { return x.k; }), i = keys.indexOf(stepKey); goStep(keys[Math.max(0, Math.min(keys.length - 1, i + d))]); }
  function stepsSync() { if (!stepsReady) return; if (liveSteps().map(function (x) { return x.k; }).indexOf(stepKey) < 0) goStep(stepKey); else navSync(); }
  function initSteps() {
    $("ps-back").addEventListener("click", function () { stepBy(-1); });
    $("ps-next").addEventListener("click", function () { stepBy(1); });
    (function () { // tapping the editor-only "Tap to add scores" hint jumps to Scores (the preset itself never changes the step)
      var st = $("studio-stage"), sx = 0, sy = 0, moved = false;
      st.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; moved = false; }, true);
      st.addEventListener("pointermove", function (e) { if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) moved = true; }, true);
      st.addEventListener("pointerup", function (e) {
        if (moved || !scoreHintBox || exporting) return;
        var s = state.studio; if (s.type !== "only" || !BY_ID[s.id]) return;
        var r = st.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, b = scoreHintBox;
        if (x >= b.l && x <= b.r && y >= b.t && y <= b.b && liveSteps().map(function (q) { return q.k; }).indexOf("myscores") >= 0) goStep("myscores");
      });
    })();
    $("pp-flash").addEventListener("click", function () { if (document.body.classList.contains("ps-mode")) this.hidden = true; });
    if (window.D1Score) {
      var H0 = D1Score.hook;
      H0.render = scheduleRender; H0.note = note; H0.jump = function () { /* picking a badge or text never changes the step; only Back, Next, the dots and the Tap-to-add-scores hint do */ };
      H0.stepKey = function () { return stepKey; };
      H0.frameOn = function () { return !exporting && (stepKey === "badges" || stepKey === "text"); };
      D1Score.init();
      var p = BY_ID[state.studio.id]; if (p) { D1Score.setAthlete(p.name, levelOf(p).label); if (D1Score.setCustom) D1Score.setCustom(isCustom(p)); }
    }
    stepsReady = true; goStep("card"); initViewport();
    window.__ppSteps = { builder: function () { return { top: builderTop, bot: builderBot, side: builderSide }; }, place: function () { return plc(state.studio); }, crestBox: function () { return crestBox; }, stickers: function () { return stickerSlots; }, mov: function () { return movBoxes; }, movSel: function () { return movSel; }, medals: function () { return medalBoxes; }, add: function () { return addOf(state.studio); }, top100: function () { return top100Box; }, builderTop: function () { return builderTop; }, my: function () { return myOf(state.studio); }, zone: function () { return stickerZone(state.studio, BY_ID[state.studio.id]); }, go: goStep, key: function () { return stepKey; }, list: function () { return liveSteps().map(function (x) { return x.k; }); }, exportCanvas: exportCanvas, state: state };
  }
  // Studio mode: fixed full-height app while the unlocked studio is on screen; billing + account move into the Save step.
  function layoutSync() {
    var on = !$("panel-studio").hidden && !$("ps-app").hidden;
    document.documentElement.classList.toggle("ps-mode", on); document.body.classList.toggle("ps-mode", on);
    var acc = $("ps-account"), home = $("ps-billing-home"), bill = $("billing"), fn = $("studio-free-note"), bar = $("acct-bar");
    if (on && bill.parentNode !== acc) { acc.appendChild(bar); acc.appendChild(bill); acc.appendChild(fn); }
    else if (!on && bill.parentNode === acc) { home.appendChild(bill); home.appendChild(fn); document.querySelector(".pp-header").appendChild(bar); }
    if (on && stepsReady) { navSync(); vpApply(); }
  }
  // Viewport: body is position:fixed (top/bottom 0) in studio mode; if the visual viewport disagrees (keyboard, in-app browser bars)
  // it is pinned into the visible band. Document scrolling is locked.
  var vpApply = function () { };
  function isTextField(t) { return !!t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && /^(text|search|email|tel|url|number)$/i.test(t.type || "text"))); }
  function initViewport() {
    var root = document.documentElement, body = document.body, v = window.visualViewport, kb = false, pend = 0;
    function lock() { if (!root.classList.contains("ps-mode")) return; if (window.scrollY || window.scrollX) window.scrollTo(0, 0); if (document.scrollingElement && document.scrollingElement.scrollTop) document.scrollingElement.scrollTop = 0; }
    function apply() {
      pend = 0; if (!root.classList.contains("ps-mode")) { body.style.removeProperty("--app-top"); body.style.removeProperty("--app-bottom"); root.classList.remove("kb"); return; }
      lock();
      var layoutH = window.innerHeight, vh = v ? v.height : layoutH, vt = v ? v.offsetTop : 0, scale = v ? v.scale : 1;
      var want = isTextField(document.activeElement) && scale < 1.05 && layoutH - vh > 120;
      if (want !== kb) { kb = want; root.classList.toggle("kb", kb); }
      var top = 0, bottom = 0;
      if (v && scale < 1.05 && (kb || layoutH - vh > 8 || vt > 24)) { top = Math.max(0, vt); bottom = Math.max(0, layoutH - (vt + vh)); }
      body.style.setProperty("--app-top", top + "px"); body.style.setProperty("--app-bottom", bottom + "px");
    }
    vpApply = apply;
    function soon() { if (!pend) pend = requestAnimationFrame(apply); }
    ["resize", "orientationchange", "pageshow", "scroll"].forEach(function (n) { window.addEventListener(n, function () { lock(); soon(); if (n === "orientationchange" || n === "pageshow") setTimeout(apply, 300); }); });
    if (v) { v.addEventListener("resize", soon); v.addEventListener("scroll", soon); }
    document.addEventListener("focusin", function (e) { if (!isTextField(e.target) || !root.classList.contains("ps-mode")) return; var t = e.target; setTimeout(function () { apply(); try { t.scrollIntoView({ block: "nearest" }); } catch (x) { /* ignore */ } lock(); }, 320); });
    document.addEventListener("focusout", function (e) { if (isTextField(e.target)) { lock(); setTimeout(function () { apply(); lock(); }, 60); } });
    [100, 400, 1000, 2500].forEach(function (ms) { setTimeout(apply, ms); });
    apply();
  }

  // ---------- Studio controls ----------
  var TYPE_BOARDS = { only: [], score: [], photo: ["full", "aa", "vault", "bars", "beam", "floor"], full: [], single: ["aa", "vault", "bars", "beam", "floor"], commit: ["aa", "vault", "bars", "beam", "floor"] };
  function boardEnabled(p, key) { if (key === "full") return true; var r = boardRow(p, key); return !!(r && r.rank != null); }
  function fixBoard() {
    var s = state.studio, p = BY_ID[s.id], list = TYPE_BOARDS[s.type];
    if (!p || p.custom || !list.length) return;
    if (list.indexOf(s.board) === -1 || !boardEnabled(p, s.board)) s.board = s.type === "photo" ? "full" : bestBoard(p);
    if (!boardEnabled(p, s.board)) s.board = list[0];
  }
  function cleanScore(v) { return String(v || "").replace(/[^0-9.]/g, "").slice(0, 6); }
  function renderMyUI(p) {
    var my = myOf(state.studio);
    syncAutoAA(my);
    ["meet", "aa", "vault", "bars", "beam", "floor"].forEach(function (k) { var n = $("my-" + k); if (n && document.activeElement !== n && n.value !== my[k]) n.value = my[k]; });
    var ah = $("my-aa-auto"); if (ah) ah.hidden = !(my.aaAuto && my.aa);
    document.querySelectorAll("#my-feat button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-feat") === my.feat ? "true" : "false"); });
    document.querySelectorAll("[data-medal]").forEach(function (b) { b.setAttribute("aria-pressed", String(my.medals[b.getAttribute("data-medal")] === +b.getAttribute("data-place"))); });
    var rk = $("my-ranked-hint"); if (rk) rk.hidden = isCustom(p);
  }
  function initMyUI() {
    ["meet"].forEach(function (k) { $("my-" + k).addEventListener("input", function () { myOf(state.studio)[k] = this.value; scheduleRender(); }); });
    ["aa", "vault", "bars", "beam", "floor"].forEach(function (k) { $("my-" + k).addEventListener("input", function () {
      this.value = cleanScore(this.value); var my = myOf(state.studio); my[k] = this.value;
      if (k === "aa") my.aaAuto = !this.value.trim(); // typing over the All-Around overrides it; clearing it goes back to automatic
      syncAutoAA(my);
      if (k !== "aa" || (my.aaAuto && my.aa)) $("my-aa").value = my.aa; // a cleared override shows the automatic sum right away
      var ah = $("my-aa-auto"); if (ah) ah.hidden = !(my.aaAuto && my.aa);
      renderStudioControls(); scheduleRender();
    }); });
    document.querySelectorAll("[data-medal]").forEach(function (b) { b.addEventListener("click", function () {
      var my = myOf(state.studio), k = b.getAttribute("data-medal"), v = +b.getAttribute("data-place");
      my.medals[k] = my.medals[k] === v ? 0 : v; renderStudioControls(); scheduleRender();
    }); });
    document.querySelectorAll("#my-feat button").forEach(function (b) { b.addEventListener("click", function () { myOf(state.studio).feat = b.getAttribute("data-feat"); renderMyUI(); scheduleRender(); }); });
  }
  function stickerChipName(d, p) {
    if (d.key === "level") { var l = p && levelOf(p).label; return l ? l : "Her Level"; }
    if (d.key === "moving_up") return "Moving Up" + (p ? " \u00b7 " + nextLevelWord(p).replace(/\b(\w)(\w*)/g, function (m, a, b) { return a + b.toLowerCase(); }) : "");
    if (d.key === "season") return seasonLabel(DATA.updated) + " Season";
    return d.name;
  }
  function toggleSticker(key) {
    var s = state.studio, list = stkOf(s), i = -1;
    list.forEach(function (x, j) { if (x.key === key) i = j; });
    if (i >= 0) { list.splice(i, 1); delete movOf(s)["stk:" + key]; if (stkEdit === key) stkEdit = null; }
    else {
      if (list.length >= STK_MAX) { toast("Up to 3 stickers \u2014 remove one to add another."); return; }
      stkFocus = STK_VARS[key] ? key : null;
      var taken = list.map(function (x) { return x.spot || 0; }), sp = 0; while (taken.indexOf(sp) >= 0) sp++;
      list.push({ key: key, spot: sp, style: s.stkLastStyle === "ribbon" ? "ribbon" : (s.stkLastStyle === "burst" ? "burst" : (s.stkStyle === "ribbon" ? "ribbon" : "burst")) });
      stkEdit = key;
    }
    renderStudioControls(); scheduleRender();
  }
  function renderAddons(p) {
    var host = $("addons"); if (!host || !p) return;
    var s = state.studio, A = addOf(s), cust = isCustom(p);
    host.querySelectorAll("[data-add]").forEach(function (c) { c.checked = !!A[c.getAttribute("data-add")]; });
    $("addon-name-sub").textContent = p.name || "";
    $("addon-level-row").hidden = !levelOf(p).word;
    var gr = $("addon-gym-row"); if (gr) { gr.hidden = !p.gym; $("addon-gym-sub").textContent = p.gym || ""; } $("addon-level-sub").textContent = levelOf(p).label || "";
    $("addons-ranked").hidden = cust;
    $("addon-crest-row").hidden = !csOK(p);
    var cn = $("addon-crest-note"); if (cn) cn.hidden = csOK(p);
    $("addon-crest-sub").textContent = p.cs === "S" ? "Signed · starts in the top-right corner, drag and pinch to move or resize" : "Verbally Committed · starts in the top-right corner, drag and pinch to move or resize";
    document.querySelectorAll("#studio-presets [data-preset]").forEach(function (b) {
      var k = b.getAttribute("data-preset"); b.hidden = (k === "commit" && !csOK(p));
      b.setAttribute("aria-pressed", String(s.preset === k && (k === "score" ? s.type === "score" : s.type === "only")));
    });
  }
  function applyPreset(k) {
    var s = state.studio, p = BY_ID[s.id], cust = isCustom(p), A = addOf(s);
    s.preset = k; s.crestAt = null; s.orient = "h"; s.pH = "bottom"; s.pV = "left"; s.pVY = "middle"; // every quick start returns to the original horizontal / bottom look
    // Each quick start sets a complete, distinct add-on set: everything it doesn't use is switched off (stickers and added text too).
    s.add = { name: false, level: false, gym: false, scores: false, top100: false, stars: false, crest: false }; A = s.add;
    s.crest = "off"; stkOf(s).length = 0; s.mov = {}; movSel = null;
    if (window.D1Score && D1Score.S && Array.isArray(D1Score.S.texts)) D1Score.S.texts.length = 0;
    if (window.D1Score && D1Score.clearBadges) D1Score.clearBadges(); // quick starts switch badges off too
    if (k === "score") { s.type = "score"; renderStudioControls(); scheduleRender(); return; } // quick starts never change the step
    s.type = "only";
    var on = { plain: [], overlay: ["name", "level", "gym", "stars"], meet: ["name", "level", "scores"], stats: ["name", "level", "gym", "stars", "top100"], commit: ["name", "level", "stars", "crest"] }[k] || [];
    on.forEach(function (x) { A[x] = true; });
    if (A.crest && csOK(p)) s.crest = p.cs === "S" ? "S" : "C"; else { A.crest = false; s.crest = "off"; }
    renderStudioControls(); scheduleRender();
  }
  var stkFocus = null;
  function renderStickerUI(p) {
    var s = state.studio, list = stkOf(s), host = $("stk-groups"); if (!host || !p) return;
    if (host.getAttribute("data-for") !== p.id) {
      host.innerHTML = ""; host.setAttribute("data-for", p.id);
      ["Level", "Medals", "Achievements", "Milestones", "Extras"].forEach(function (g) {
        var lab = el("p", "pp-stk-group", g); host.appendChild(lab);
        var row = el("div", "pp-pills pp-pills-sm pp-stk-row");
        STICKERS.filter(function (d) { return d.g === g; }).forEach(function (d) {
          var b = el("button", "pp-stk-chip", stickerChipName(d, p)); b.type = "button"; b.setAttribute("data-stk", d.key);
          b.addEventListener("click", function () { toggleSticker(d.key); }); row.appendChild(b);
        });
        host.appendChild(row);
      });
    }
    var on = {}; list.forEach(function (x) { on[x.key] = 1; });
    host.querySelectorAll("button[data-stk]").forEach(function (b) {
      var k = b.getAttribute("data-stk");
      b.setAttribute("aria-pressed", on[k] ? "true" : "false"); b.disabled = false; b.title = "";
    });
    var ch = $("stk-chosen"); ch.innerHTML = "";
    if (!list.length) ch.appendChild(el("p", "pp-hint pp-stk-empty", "No stickers yet. Tap one below."));
    list.forEach(function (x) {
      var d = STICKER_BY[x.key], row = el("div", "pp-stk-pick");
      var nm = el("button", "pp-btn pp-btn-text pp-stk-name", stickerChipName(d, p)); nm.type = "button"; nm.setAttribute("data-stk-edit", x.key); nm.setAttribute("aria-pressed", String(editKey(list) === x.key));
      nm.addEventListener("click", function () { stkEdit = x.key; renderStudioControls(); }); row.appendChild(nm); // picking which sticker to style never changes the step
      var mv = el("button", "pp-btn pp-btn-ghost pp-btn-sm", "Next spot"); mv.type = "button"; mv.setAttribute("data-stk-move", x.key);
      mv.addEventListener("click", function () { delete movOf(state.studio)["stk:" + x.key]; x.spot = (x.spot || 0) + 1; scheduleRender(); });
      var rm = el("button", "pp-btn pp-btn-text pp-btn-sm", "Remove"); rm.type = "button"; rm.setAttribute("data-stk-remove", x.key);
      rm.addEventListener("click", function () { toggleSticker(x.key); });
      row.appendChild(mv); row.appendChild(rm);
      var V = STK_VARS[x.key];
      if (V) {
        var wrap = el("label", "pp-field pp-stk-var"); wrap.appendChild(el("span", null, V.label));
        var inp = el("input"); inp.type = "text"; inp.maxLength = V.max; inp.autocomplete = "off"; inp.placeholder = V.ph; inp.setAttribute("data-stk-var", x.key);
        var tv = stkVarTyped(s, x.key); inp.value = tv != null ? s.stkVar[x.key] : (x.key === "gym" && s.stkGym ? s.stkGym : stkVarDefault(x.key, p));
        inp.addEventListener("input", function () { var st = state.studio; if (!st.stkVar) st.stkVar = {}; st.stkVar[x.key] = this.value; if (x.key === "gym") st.stkGym = this.value; scheduleRender(); });
        wrap.appendChild(inp); row.appendChild(wrap);
      }
      ch.appendChild(row);
    });
    if (stkFocus) { var fi = ch.querySelector('input[data-stk-var="' + stkFocus + '"]'); stkFocus = null; if (fi) setTimeout(function () { try { fi.scrollIntoView({ block: "center" }); if (!fi.value) fi.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 60); }
    var ek = editKey(list), es = ek ? list.filter(function (x) { return x.key === ek; })[0] : null;
    document.querySelectorAll("#stk-style button").forEach(function (b) { b.setAttribute("aria-pressed", es && stkStyleable(ek) ? (b.getAttribute("data-stk-style") === stkStyleOf(es, s) ? "true" : "false") : "false"); });
    var sl = $("stk-style-for"); if (sl) sl.textContent = !list.length ? "Style (add a sticker first)" : !es ? "Style" : !stkStyleable(ek) ? stickerChipName(STICKER_BY[ek], p) + " has its own design" : "Style for " + stickerChipName(STICKER_BY[ek], p);
    var lf = $("stk-limit"); if (lf) { lf.hidden = list.length < STK_MAX; lf.textContent = "Up to 3 stickers \u2014 remove one to add another."; }
    document.querySelectorAll("#stk-color button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-stk-color") === (s.stkColor || "theme") ? "true" : "false"); });
    var gymOn = !!on.gym; $("stk-gym-wrap").hidden = true; // replaced by the inline input in the chosen-sticker row
    var gi = $("stk-gym"), gv = s.stkGym != null ? s.stkGym : (p.gym || ""); if (document.activeElement !== gi && gi.value !== gv) gi.value = gv;
    var noRoom = list.length && stickerOn(s) && !stickerSpots(s, p, s.stkStyle === "ribbon" ? "ribbon" : "burst").length && !stickerSpots(s, p, "ribbon").length;
    var nt = $("stk-note");
    var gymMissing = gymOn && !stkVarValue("gym", p, s);
    nt.hidden = !gymMissing;
    nt.textContent = "Type her gym's name in the Gym name box. Until then the ribbon says YOUR GYM.";
  }
  function initStickerUI() {
    document.querySelectorAll("#stk-style button").forEach(function (b) { b.addEventListener("click", function () {
        var st = state.studio, l = stkOf(st), k = editKey(l), v = b.getAttribute("data-stk-style") === "ribbon" ? "ribbon" : "burst";
        if (!l.length) { toast("Add a sticker first, then pick its style."); return; }
        if (!stkStyleable(k)) { toast(stickerChipName(STICKER_BY[k], BY_ID[st.id]) + " has its own design. Tap another sticker's name above to change its style."); return; }
        l.forEach(function (x) { if (x.key === k) x.style = v; }); st.stkLastStyle = v; // only this sticker changes
        renderStudioControls(); scheduleRender();
      }); });
    document.querySelectorAll("#stk-color button").forEach(function (b) { b.addEventListener("click", function () { state.studio.stkColor = b.getAttribute("data-stk-color"); renderStudioControls(); scheduleRender(); }); });
    $("stk-gym").addEventListener("input", function () { state.studio.stkGym = this.value; scheduleRender(); });
  }
  var PLACE_H = [["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]], PLACE_V = [["left", "Left"], ["right", "Right"]];
  function renderPlaceUI(s) {
    var on = hasPanel(s), pc = plc(s), host = $("studio-place"); if (!host) return;
    document.querySelectorAll("[data-orient]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-orient") === (pc.v ? "v" : "h") ? "true" : "false"); });
    $("orient-start").hidden = !on; $("orient-none").hidden = on;
    host.innerHTML = "";
    (pc.v ? PLACE_V : PLACE_H).forEach(function (o) {
      var b = el("button", null, o[1]); b.type = "button"; b.setAttribute("data-place", o[0]); b.setAttribute("aria-pressed", pc.place === o[0] ? "true" : "false");
      b.addEventListener("click", function () { var st = state.studio; if (pc.v) st.pV = o[0]; else st.pH = o[0]; renderStudioControls(); scheduleRender(); }); // picking never changes the step
      host.appendChild(b);
    });
    var vh = $("studio-vpos");
    if (vh) {
      $("vpos-wrap").hidden = !pc.v; vh.innerHTML = "";
      PLACE_H.forEach(function (o) {
        var b = el("button", null, o[1]); b.type = "button"; b.setAttribute("data-vpos", o[0]); b.setAttribute("aria-pressed", pc.vy === o[0] ? "true" : "false");
        b.addEventListener("click", function () { state.studio.pVY = o[0]; renderStudioControls(); scheduleRender(); }); // picking never changes the step
        vh.appendChild(b);
      });
    }
    $("place-hint").textContent = pc.v ? "Pick which side of her photo the tall info column sits on, and how high it sits." : "Pick where her info sits so it never covers the action in her photo.";
    if ($("place-label")) $("place-label").textContent = pc.v ? "Side" : "Position";
  }
  function initPlaceUI() {
    document.querySelectorAll("[data-orient]").forEach(function (b) { b.addEventListener("click", function () { state.studio.orient = b.getAttribute("data-orient") === "v" ? "v" : "h"; renderStudioControls(); scheduleRender(); }); });
  }
  var CUSTOM_TYPES = ["score", "photo", "only"];
  function renderStudioControls() {
    var s = state.studio, p = BY_ID[s.id], cust = isCustom(p);
    if (cust && CUSTOM_TYPES.indexOf(s.type) < 0) s.type = "only";
    if (cust) s.crest = "off";
    fixBoard();
    renderAddons(p);
    document.querySelectorAll("#studio-type button").forEach(function (b) { var ty = b.getAttribute("data-type"); b.hidden = true; b.setAttribute("aria-pressed", ty === s.type ? "true" : "false"); });
    var list = cust ? [] : TYPE_BOARDS[s.type], host = $("studio-board");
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
    $("ctl-layout").hidden = s.type !== "photo";
    document.querySelectorAll("#studio-layout button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-layout") === (s.layout || "bottom") ? "true" : "false"); });
    $("ctl-commit").hidden = s.type !== "commit";
    $("ctl-crest").hidden = s.type === "only" ? !(addOf(s).crest && csOK(p)) : (s.type === "commit" || s.type === "score" || cust);
    var po = $("po-ctl"); if (po) po.hidden = true;
    document.querySelectorAll('[data-step="score"] .sc-subtabs, [data-step="score"] .sub[data-sub="details"]').forEach(function () { });
    var sd = document.querySelector('[data-step="score"]'); if (sd) sd.classList.toggle("po-mode", s.type === "only");
    $("layout-hint").textContent = cust ? "Pick where her name and scores sit so they never cover the action in her photo." : "Pick where her stats sit so they never cover the action in her photo.";
    renderMyUI(p); renderStickerUI(p); renderPlaceUI(s);
    $("sc-border-ctl").hidden = s.type !== "score" && s.type !== "only";
    document.querySelectorAll("#crest-status button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-crest") === (s.crest || "off") ? "true" : "false"); });
    $("crest-options").hidden = !s.crest || s.crest === "off";
    if ($("po-name") && !$("po-name").getAttribute("data-wired")) { $("po-name").setAttribute("data-wired", "1"); $("po-name").addEventListener("change", function () { state.studio.poName = this.checked; scheduleRender(); }); }
    var cc = $("crest-college"), shown = s.collegeCustom ? s.college : crestCollege(s);
    if (document.activeElement !== cc && cc.value !== shown) cc.value = shown;
    var ccl = $("commit-college"); if (document.activeElement !== ccl && ccl.value !== s.college) ccl.value = s.college;
    $("crest-class").value = s.classYear; $("commit-class").value = s.classYear;
    $("crest-hint").textContent = "The crest always sits in the top-right corner of the card, beside the D1 Gym Recruits header.";
    document.querySelectorAll("#commit-status button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-status") === s.status ? "true" : "false"); });
    var usesPhoto = s.type === "photo" || s.type === "score" || s.type === "only" || (s.type === "commit" && s.commitPhoto), photo = currentPhoto();
    $("ctl-photo").hidden = !usesPhoto;
    $("photo-sample").checked = s.sample;
    $("photo-clear").hidden = !assets.upload;
    $("photo-hint").hidden = !!photo;
    var active = !!(usesPhoto && photo);
    $("photo-zoom").disabled = !active; $("photo-zoom").parentNode.classList.toggle("is-off", !active);
    $("photo-reset").disabled = !active; $("photo-crop").disabled = !active; $("frame-crop").disabled = !active;
    $("photo-zoom").value = Math.round(s.zoom); $("zoom-out").textContent = Math.round(s.zoom) + "%";
    setGestureActive(active);
    var crestOn = !!(s.crest && s.crest !== "off" && s.type !== "commit" && s.type !== "score"), tip = $("frame-tip");
    tip.hidden = !(active || crestOn);
    tip.textContent = "Drag the photo to move it \u00b7 pinch or scroll to zoom";
    document.querySelectorAll("#studio-themes .pp-swatch, #studio-solids .pp-swatch").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-theme") === s.theme ? "true" : "false"); });
    var sel2 = $("studio-school"); if (sel2 && sel2.value !== (s.school || "")) sel2.value = s.school || "";
    var t2 = THEME_BY_KEY[s.theme];
    $("school-note").textContent = s.school && t2 ? s.school + " · " + t2.name : t2 ? (t2.solid ? "Solid " + t2.name : t2.name) : "";
    stepsSync();
  }
  function setStudioAthlete(p) {
    state.studio.id = p.id; state.studio.status = p.cs === "S" ? "S" : "C";
    if (isCustom(p)) { state.studio.crest = "off"; if (CUSTOM_TYPES.indexOf(state.studio.type) < 0) state.studio.type = "only"; }
    if (!isCustom(p) && state.studio.add && state.studio.add.crest && !csOK(p)) { state.studio.add.crest = false; state.studio.crest = "off"; }
    if (window.D1Score && D1Score.ready) { D1Score.setAthlete(p.name, levelOf(p).label); if (D1Score.setCustom) D1Score.setCustom(isCustom(p)); } // name is always the locked gymnast; not editable
    renderStudioControls(); scheduleRender();
  }
  function studioFile() {
    var s = state.studio, p = BY_ID[s.id];
    var part = s.type === "only" ? "photo-only-" : s.type === "score" ? "score-" : s.type === "photo" ? "photo-" + (s.layout === "top" || s.layout === "minimal" ? s.layout + "-" : "") + (s.board === "full" ? "" : s.board + "-") : s.type === "commit" ? (s.status === "S" ? "signed-" : "committed-") : s.type === "single" ? s.board + "-" : "";
    return "d1gymrecruits-pro-" + part + slug(p ? p.name : "athlete") + "-" + s.theme + ".png";
  }
  // Export from a clean offscreen render (no selection frame / handles), then repaint the preview.
  function exportCanvas() { var c = el("canvas"); c.width = W; c.height = H; exporting = true; try { drawStudio(c); } finally { exporting = false; } scheduleRender(); return c; }
  function studioBlob() { var c = exportCanvas(); return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error("toBlob failed")); }, "image/png"); }); }
  function download(blob, name) {
    var url = URL.createObjectURL(blob), a = el("a"); a.href = url; a.download = name; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function note(msg) { $("studio-note").textContent = msg || ""; }

  // ---------- Save to Camera Roll (Dec 14, 2026, preview) ----------
  // On phones/tablets that can share image files, Save opens the share sheet (iPhone: "Save Image" puts it in Photos;
  // Android: Save to device / Photos). The PNG is rendered ahead of time so navigator.share() runs inside the tap itself,
  // which iOS Safari requires. Desktop and browsers without file sharing keep the normal download.
  var savePrep = { blob: null, key: "", busy: false, again: false, timer: 0, seq: 0 };
  function isTouchDevice() {
    var ua = navigator.userAgent || "";
    if (/Android|iPhone|iPad|iPod/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return true; // iPadOS reports itself as a Mac
    return false;
  }
  function canShareFiles() {
    if (!navigator.share || !navigator.canShare || typeof File !== "function") return false;
    try { return !!navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" })] }); } catch (e) { return false; }
  }
  function cameraRollOK() { return isTouchDevice() && canShareFiles(); }
  function saveStateKey() {
    var s = state.studio, sc = "";
    try { if (window.D1Score && D1Score.S) sc = JSON.stringify(D1Score.S); } catch (e) { sc = String(Date.now()); }
    return [s.id, s.type, s.board, s.theme, s.layout, s.status, s.college, s.classYear, s.commitPhoto, s.crest, s.zoom, s.posx, s.posy, s.ox, s.oy, s.crestAt ? s.crestAt.join(",") : "", s.crestScale, s.sample,
      assets.uploadUrl, assets.cropFor === sourcePhoto() ? "c" : "", sc, JSON.stringify([s.stickers || [], s.my || null, s.add || null, s.preset || "", s.stickerPos || null])].join("|");
  }
  function syncBlob() {
    // Synchronous PNG encode, used only if the prepared copy is missing or stale when the button is tapped.
    var c = exportCanvas(), url = c.toDataURL("image/png"), bin = atob(url.split(",")[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: "image/png" });
  }
  function prepareSave() {
    if (!cameraRollOK()) return;
    if (savePrep.busy) { savePrep.again = true; return; }
    var key = saveStateKey(); if (savePrep.blob && key === savePrep.key) return;
    savePrep.busy = true; var seq = ++savePrep.seq;
    studioBlob().then(function (b) { if (seq === savePrep.seq) { savePrep.blob = b; savePrep.key = key; } })
      .catch(function () { /* tap will encode synchronously */ })
      .then(function () { savePrep.busy = false; if (savePrep.again) { savePrep.again = false; schedulePrepareSave(); } });
  }
  function schedulePrepareSave() { clearTimeout(savePrep.timer); savePrep.timer = setTimeout(prepareSave, 350); }
  function saveLabel() {
    var b = $("studio-save"); if (!b) return;
    var cr = cameraRollOK(); b.textContent = cr ? "Save to Camera Roll" : "Save Image"; b.classList.toggle("is-camera-roll", cr);
  }
  function initStudio() {
    initMyUI(); initStickerUI(); initPlaceUI();
    document.querySelectorAll("#studio-type button").forEach(function (b) {
      b.addEventListener("click", function () { state.studio.type = b.getAttribute("data-type"); state.studio.crestAt = null; renderStudioControls(); scheduleRender(); });
    });
    document.querySelectorAll("#studio-presets [data-preset]").forEach(function (b) { b.addEventListener("click", function () { applyPreset(b.getAttribute("data-preset")); }); });
    document.querySelectorAll("#addons [data-add]").forEach(function (c) {
      c.addEventListener("change", function () {
        var s = state.studio, k = c.getAttribute("data-add"), A = addOf(s); A[k] = c.checked; s.preset = "";
        if (k === "crest") { var p = BY_ID[s.id]; s.crest = c.checked && csOK(p) ? (p.cs === "S" ? "S" : "C") : "off"; s.crestAt = null; delete movOf(s).crest; }
        renderStudioControls(); scheduleRender();
      });
    });
    document.querySelectorAll("#studio-layout button").forEach(function (b) {
      b.addEventListener("click", function () { state.studio.layout = b.getAttribute("data-layout"); state.studio.crestAt = null; renderStudioControls(); scheduleRender(); });
    });
    document.querySelectorAll("#commit-status button").forEach(function (b) {
      b.addEventListener("click", function () { state.studio.status = b.getAttribute("data-status"); renderStudioControls(); scheduleRender(); });
    });
    $("commit-college").addEventListener("input", function () { state.studio.college = this.value; state.studio.collegeCustom = true; renderStudioControls(); scheduleRender(); });
    $("commit-class").addEventListener("change", function () { state.studio.classYear = this.value; renderStudioControls(); scheduleRender(); });
    document.querySelectorAll("#crest-status button").forEach(function (b) {
      b.addEventListener("click", function () { state.studio.crest = b.getAttribute("data-crest"); renderStudioControls(); scheduleRender(); });
    });
    $("crest-college").addEventListener("input", function () { state.studio.college = this.value; state.studio.collegeCustom = true; renderStudioControls(); scheduleRender(); });
    $("crest-class").addEventListener("change", function () { state.studio.classYear = this.value; renderStudioControls(); scheduleRender(); });
    $("commit-photo").addEventListener("change", function () { state.studio.commitPhoto = this.checked; renderStudioControls(); scheduleRender(); });
    $("photo-sample").addEventListener("change", function () { state.studio.sample = this.checked; renderStudioControls(); scheduleRender(); });
    $("photo-upload").addEventListener("change", function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (!/^image\//.test(f.type || "image/")) { toast("Pick an image file"); return; }
      if (assets.uploadUrl) URL.revokeObjectURL(assets.uploadUrl);
      assets.uploadUrl = URL.createObjectURL(f);
      loadImage(assets.uploadUrl).then(function (img) {
        if (!img) { toast("Couldn't open that photo"); return; }
        assets.upload = img; assets.cropped = null; assets.cropFor = null; assets.cropState = null; resetPhotoFrame();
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
    initGestures(); initCrestDrag(); initHowTo(); initCrop(); initSteps();
    var sw = $("studio-themes"), swSolid = $("studio-solids") || sw;
    THEMES.forEach(function (t) {
      var b = el("button", "pp-swatch"); b.type = "button"; b.setAttribute("data-theme", t.key); b.title = t.name;
      b.innerHTML = '<i><b style="background:' + t.sw[0] + '"></b><b style="background:' + t.sw[1] + '"></b></i>' + esc(t.name);
      b.addEventListener("click", function () { state.studio.theme = t.key; state.studio.school = ""; renderStudioControls(); scheduleRender(); revealSwatch(b); });
      sw.appendChild(b);
    });
    SOLIDS.forEach(function (t) {
      var b = el("button", "pp-swatch pp-swatch-solid"); b.type = "button"; b.setAttribute("data-theme", t.key); b.title = "Solid " + t.name;
      b.innerHTML = '<i style="background:' + t.bgA + '"></i>' + esc(t.name);
      b.addEventListener("click", function () { state.studio.theme = t.key; state.studio.school = ""; renderStudioControls(); scheduleRender(); revealSwatch(b); });
      swSolid.appendChild(b);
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
    saveLabel();
    $("studio-save").addEventListener("click", function () {
      var name = studioFile();
      if (cameraRollOK()) {
        var blob = null;
        try { blob = savePrep.blob && savePrep.key === saveStateKey() ? savePrep.blob : syncBlob(); } catch (e) { blob = savePrep.blob; }
        var file = null;
        try { file = blob ? new File([blob], name, { type: "image/png" }) : null; } catch (e) { file = null; }
        if (file && navigator.canShare({ files: [file] })) {
          // Called straight from the tap (no await before it), so iOS treats it as a user gesture.
          navigator.share({ files: [file] }).then(function () {
            note("Done! If you chose Save Image, it's in your camera roll. Add it to your Instagram Story and tag @d1gymrecruits.");
          }).catch(function (err) {
            if (err && err.name === "AbortError") { note(""); return; } // closed the share sheet: say nothing
            download(blob, name); note("Saved! Add it to your Instagram Story and tag @d1gymrecruits.");
          });
          return;
        }
        if (blob) { download(blob, name); note("Saved! Add it to your Instagram Story and tag @d1gymrecruits."); return; }
      }
      studioBlob().then(function (b) { download(b, studioFile()); note("Saved! Add it to your Instagram Story and tag @d1gymrecruits."); });
    });
    $("studio-share").addEventListener("click", function () {
      var p = BY_ID[state.studio.id];
      studioBlob().then(function (blob) {
        var name = studioFile(), file = null;
        try { file = new File([blob], name, { type: "image/png" }); } catch (e) { file = null; }
        var data = file ? { files: [file], title: (p ? p.name : "") + " | D1 Gym Recruits", text: (p ? p.name : "") + (isCustom(p) ? " on D1 Gym Recruits. d1gymrecruits.com" : " national rankings on D1 Gym Recruits. d1gymrecruits.com") } : null;
        if (data && navigator.share && navigator.canShare && navigator.canShare({ files: data.files })) {
          navigator.share(data).then(function () { note("Shared! Tag @d1gymrecruits on your story."); })
            .catch(function (err) { if (err && err.name === "AbortError") return; download(blob, name); note("Saved! Open Instagram Stories to share and tag @d1gymrecruits."); });
        } else { download(blob, name); note("Saved! Open Instagram Stories to share and tag @d1gymrecruits."); }
      });
    });
  }


  // ---------- How to use (ⓘ) modal with the walkthrough video ----------
  function initHowTo() {
    var modal = $("howto-modal"), video = $("howto-video"), last = null;
    function open(from) {
      last = from || document.activeElement; modal.hidden = false; document.body.classList.add("pp-modal-open");
      setTimeout(function () { $("howto-close").focus(); }, 0);
    }
    function close() {
      if (modal.hidden) return;
      try { video.pause(); } catch (e) { /* ignore */ }
      modal.hidden = true; document.body.classList.remove("pp-modal-open");
      if (last && last.focus) { try { last.focus(); } catch (e) { /* ignore */ } }
    }
    document.querySelectorAll("[data-howto]").forEach(function (b) { b.addEventListener("click", function () { open(b); }); });
    $("howto-close").addEventListener("click", close);
    $("howto-backdrop").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Tab") {
        var f = [].filter.call(modal.querySelectorAll("button, video[controls]"), function (n) { return !n.disabled; });
        if (!f.length) return;
        var first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ---------- Pro account: auth, subscribe (1-athlete lock), billing ----------
  var API = "https://d1gr-pro-api-preview.thefivegym.workers.dev", TOKEN_KEY = "d1gr_pro_token";
  var SITE = "https://d1gymrecruits.com/pro/";
  var acct = { me: null, pick: null, plan: "annual", email: "", studioReady: false, busy: false };
  var ERRORS = {
    invalid_email: "Enter a valid email address.", too_many_requests: "Too many codes requested. Wait a few minutes and try again.",
    invalid_input: "Enter the 6-digit code from your email.", code_expired: "That code expired. Tap Send a new code.",
    invalid_code: "That code doesn't match. Check it and try again.", too_many_attempts: "Too many tries. Tap Send a new code.",
    email_unavailable: "Email login isn't available yet. Try again soon.", unauthorized: "Your sign-in expired. Please sign in again.",
    invalid_plan: "Choose Monthly or Annual.", athlete_required: "Choose your gymnast first.", invalid_return_url: "Something went wrong with the return link.",
    subscription_exists: "You already have a Pro subscription on this account.", no_billing_account: "No billing account yet.",
    no_active_subscription: "No active subscription found.", invalid_months: "Choose 1, 2 or 3 months.", cancel_scheduled: "Your cancellation is scheduled, so a pause isn't available. Tap Keep My Subscription first.", billing_error: "Stripe had a problem. Try again in a moment.",
    invalid_promo_code: "That code isn't valid. Check the spelling (FIRST100 ends in one-zero-zero). Free codes work only in this box, not on the Stripe payment page.",
    promo_sold_out: "All free spots have been claimed. You can still get PRO for $4.99/mo or $39/yr: choose a plan above and continue to Stripe Checkout.",
    already_redeemed: "This account has already used that free code.", already_pro: "This account already has PRO, so it can't also use a free code.",
    athlete_claimed: "That gymnast has already been claimed with a free code. Each gymnast can be claimed once. If she's your gymnast, DM us on Instagram @d1gymrecruits.",
    athlete_not_found: "We couldn't find that gymnast on this week's rankings. Choose her from the search list in step 1.",
    rankings_unavailable: "The rankings didn't load. Try again in a moment.",
    code_ranked_only: "That code is only for gymnasts on our rankings. Use code FIRST100 instead.",
    code_custom_only: "MYSTORY100 is for gymnasts who aren't on our rankings. Your gymnast is ranked, so use code FIRST100 instead.",
    custom_invalid: "Check her name, level and gym, then try again.",
    preview_checkout_disabled: "This is a test preview, so checkout is turned off. To try PRO, use the code box above: MYSTORY100 for a gymnast who isn't ranked, FIRST100 for a ranked one.",
    server_error: "Something went wrong. Try again.", network: "Couldn't reach D1 Gym Recruits. Check your connection and try again."
  };
  function token() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } }
  function setToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) { /* private mode */ } }
  function api(method, path, body) {
    var h = { "Accept": "application/json" }, t = token();
    if (t) h.Authorization = "Bearer " + t;
    if (body !== undefined) h["Content-Type"] = "application/json";
    return fetch(API + path, { method: method, headers: h, credentials: "include", cache: "no-store", body: body !== undefined ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, ok: r.ok, data: d || {} }; }); },
        function () { return { status: 0, ok: false, data: { error: "network" } }; });
  }
  function errText(res) { var e = res && res.data && res.data.error; return ERRORS[e] || (e ? "Error: " + e : ERRORS.server_error); }
  function showErr(id, msg) { var e = $(id); e.textContent = msg || ""; e.hidden = !msg; }
  function flash(msg, kind) { var f = $("pp-flash"); f.textContent = msg || ""; f.className = "pp-flash" + (kind ? " is-" + kind : ""); f.hidden = !msg; }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || "Working…"; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }
  function fmtUnix(s) { if (!s) return "—"; var d = new Date(s * 1000); return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }
  function levelKeyFromLabel(label) {
    var n = norm(label);
    for (var i = 0; i < LEVELS.length; i++) if (norm(LEVELS[i].label) === n || LEVELS[i].key === String(label)) return LEVELS[i].key;
    return null;
  }
  function showPanel(name) {
    ["signin", "subscribe", "studio"].forEach(function (k) { $("panel-" + k).hidden = k !== name; });
    layoutSync();
  }

  function refreshMe() {
    return api("GET", "/me").then(function (res) {
      if (!res.ok) { if (res.status === 0) flash(ERRORS.network, "warn"); if (!acct.me) renderAccount(); return null; }
      acct.me = res.data;
      if (!res.data.authenticated && token()) setToken("");
      renderAccount();
      return res.data;
    });
  }
  function renderAccount() {
    var me = acct.me;
    $("pp-loading").hidden = true;
    $("hdr-logout").hidden = !(me && me.authenticated);
    if (!me || !me.authenticated) { $("acct-bar").hidden = true; showPanel("signin"); return; }
    $("acct-bar").hidden = false; $("acct-email").textContent = me.user.email;
    var s = me.subscription || {};
    if (s.pro_active) { showPanel("studio"); lockStudio(s); renderBilling(s); checkOtherAthlete(s); return; }
    showPanel("subscribe");
    applyPendingAthlete();
    applyPromoPrefill();
    var note = "Unlock Pro Story Studio for your gymnast in three quick steps.";
    if (s.status === "canceled") note = "Your Pro subscription for " + (s.athlete_name || "your gymnast") + " has ended. Subscribe again to unlock Pro Story Studio.";
    else if (s.status === "past_due" || s.status === "unpaid") note = "Your last payment didn't go through. Update your card in Stripe to keep Pro.";
    else if (s.status && s.pause_resumes_at) note = "Your subscription is paused until " + fmtUnix(s.pause_resumes_at) + ".";
    $("sub-status-note").textContent = note;
    renderPlans();
  }

  // Sign in
  function initSignin() {
    var form = $("signin-form");
    function send() {
      var email = $("signin-email").value.trim();
      showErr("signin-error", "");
      if (!validEmail(email)) { showErr("signin-error", ERRORS.invalid_email); return; }
      var btn = $("signin-send"); busy(btn, true, "Sending…");
      api("POST", "/auth/request-code", { email: email }).then(function (res) {
        busy(btn, false);
        if (!res.ok) { showErr("signin-error", errText(res)); return; }
        acct.email = email;
        $("signin-step2").hidden = false;
        if (res.data && res.data.test_code) { $("signin-sent").textContent = "TEST PREVIEW: no email is sent. Your code is " + res.data.test_code + ". It is filled in below. Tap Verify & Sign In."; btn.textContent = "Code ready"; btn.disabled = true; $("signin-code").value = String(res.data.test_code); return; } /* PREVIEW ONLY */
        $("signin-sent").textContent = "We emailed a 6-digit code to " + email + ". Check spam or promotions if you don't see it within a minute.";
        btn.textContent = "Code sent"; btn.disabled = true;
        $("signin-code").value = ""; $("signin-code").focus();
      });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); send(); });
    $("signin-resend").addEventListener("click", function () { $("signin-send").disabled = false; send(); });
    $("signin-email").addEventListener("input", function () { $("signin-send").disabled = false; $("signin-send").textContent = "Send 6-Digit Code"; });
    $("signin-code").addEventListener("input", function () { this.value = this.value.replace(/\D/g, "").slice(0, 6); });
    $("signin-code").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("signin-verify").click(); } });
    $("signin-verify").addEventListener("click", function () {
      var code = $("signin-code").value.trim();
      showErr("signin-error", "");
      if (!/^\d{6}$/.test(code)) { showErr("signin-error", ERRORS.invalid_input); return; }
      var btn = this; busy(btn, true, "Verifying…");
      api("POST", "/auth/verify-code", { email: acct.email || $("signin-email").value.trim(), code: code }).then(function (res) {
        busy(btn, false);
        if (!res.ok || !res.data.token) { showErr("signin-error", errText(res)); return; }
        setToken(res.data.token);
        $("signin-step2").hidden = true; $("signin-send").disabled = false; $("signin-send").textContent = "Send 6-Digit Code";
        refreshMe().then(function () { toast("Signed in"); });
      });
    });
    function doSignOut(btn) {
      busy(btn, true, "Signing out…");
      api("POST", "/auth/logout", {}).then(function () {
        busy(btn, false); setToken(""); acct.me = null; acct.studioReady = false; state.studio.id = null; flash("");
        renderAccount(); toast("Signed out");
      });
    }
    $("acct-signout").addEventListener("click", function () { doSignOut(this); });
    $("acct-reset").addEventListener("click", function () { var b = this; busy(b, true, "Resetting…"); api("POST", "/preview/reset", {}).then(function () { try { sessionStorage.clear(); } catch (e) { /* ignore */ } location.reload(); }); }); /* PREVIEW ONLY */
    $("hdr-logout").addEventListener("click", function () { doSignOut(this); }); // always-visible Log Out in the header (studio mode hides the account bar)
  }

  // Subscribe
  // ---------- FIRST100 free-forever code (locked to one gymnast) ----------
  var PROMO_KEY = "d1gr_promo_code", promo = { status: null, confirmFor: null };
  function promoCodeFromUrl() {
    var q = new URLSearchParams(location.search), c = (q.get("code") || "").trim().slice(0, 40);
    if (c) { try { sessionStorage.setItem(PROMO_KEY, c.toUpperCase()); } catch (e) { /* private mode */ } }
  }
  function savedPromo() { try { return sessionStorage.getItem(PROMO_KEY) || ""; } catch (e) { return ""; } }
  // Free spot count (Dec 15, 2026): the API cap can drop to a lower real number, so we only ever show spots LEFT (never "of 100").
  function promoLeftText(st) { if (!(st && st.ok && st.active)) return ""; return st.remaining <= 0 ? "All free spots have been claimed" : st.remaining + (st.remaining === 1 ? " free spot left" : " free spots left"); }
  function renderPromoStatus() {
    var st = promo.status, st2 = promo.status2, pickC = isCustom(acct.pick);
    document.querySelectorAll("[data-promo-left2]").forEach(function (n) { n.textContent = ""; }); // MYSTORY100 count no longer shown: FIRST100 covers everyone
    var inl = document.querySelector(".pp-promo-left-inline"); if (inl) { inl.removeAttribute("data-promo-left"); inl.textContent = promoLeftText(st) ? "FIRST100: " + promoLeftText(st) : ""; }
    var text = "", sold = false;
    if (st && st.ok && st.active) { sold = st.remaining <= 0; text = promoLeftText(st); }
    document.querySelectorAll("[data-promo-left]").forEach(function (n) { n.textContent = text; n.classList.toggle("pp-promo-soldout", sold); });
    document.querySelectorAll("[data-promo-banner]").forEach(function (n) { n.hidden = !(st && st.ok && st.active && !sold); });
  }
  function loadPromoStatus() {
    return Promise.all([api("GET", "/promo/status?code=FIRST100"), api("GET", "/promo/status?code=MYSTORY100")]).then(function (r) { promo.status = r[0].ok ? r[0].data : null; promo.status2 = r[1].ok ? r[1].data : null; renderPromoStatus(); });
  }
  function openPromo(focus) {
    $("promo-box").hidden = false; $("promo-toggle").setAttribute("aria-expanded", "true");
    if (focus) { try { $("promo-code").focus(); } catch (e) { /* ignore */ } }
  }
  function applyPromoPrefill() {
    var c = savedPromo();
    if (c && !$("promo-code").value) { $("promo-code").value = c; openPromo(false); }
  }
  function resetPromoConfirm() {
    promo.confirmFor = null;
    var n = $("promo-lock-note"); n.classList.remove("is-confirm");
    n.textContent = "Free PRO from a code is locked to the one gymnast you choose in step 1, forever. It covers only your own gymnast. FIRST100 works for ranked gymnasts and for gymnasts who aren't ranked.";
    $("promo-redeem").textContent = "Redeem Free PRO"; $("promo-cancel").hidden = true;
  }
  function initPromo() {
    $("promo-toggle").addEventListener("click", function () {
      var open = $("promo-box").hidden; $("promo-box").hidden = !open; this.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { try { $("promo-code").focus(); } catch (e) { /* ignore */ } }
    });
    $("promo-code").addEventListener("input", function () { showErr("promo-error", ""); resetPromoConfirm(); });
    $("promo-code").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("promo-redeem").click(); } });
    $("promo-cancel").addEventListener("click", resetPromoConfirm);
    $("promo-redeem").addEventListener("click", function () {
      var code = $("promo-code").value.trim().toUpperCase(), p = acct.pick, btn = this;
      showErr("promo-error", "");
      if (!code) { showErr("promo-error", "Enter your code."); return; }
      if (!p) { showErr("promo-error", "Choose your gymnast in step 1 first. Free PRO locks to her."); try { document.querySelector('[data-picker="subscribe"] input').focus(); } catch (e) { /* ignore */ } return; }
      if (code === "MYSTORY100" && !isCustom(p)) { showErr("promo-error", ERRORS.code_custom_only); return; }
      if (promo.confirmFor !== p.id + "|" + code) {
        promo.confirmFor = p.id + "|" + code;
        var n = $("promo-lock-note"); n.classList.add("is-confirm");
        n.textContent = "This locks your free PRO to " + p.name + (levelOf(p).label ? " (" + levelOf(p).label + ")" : "") + " forever. It can't be moved to another gymnast later. Is she your gymnast?";
        btn.textContent = "Yes, Lock Free PRO to " + p.name.split(" ")[0]; $("promo-cancel").hidden = false;
        return;
      }
      busy(btn, true, "Redeeming…");
      api("POST", "/promo/redeem", { code: code, athlete_id: p.id, athlete_name: p.name, athlete_level: apiLevel(p), athlete_gym: p.gym || undefined, custom: isCustom(p) || undefined }).then(function (res) {
        busy(btn, false);
        if (res.status === 401) { setToken(""); refreshMe(); return; }
        if (!res.ok) {
          resetPromoConfirm();
          var e = res.data.error, msg = errText(res);
          if (e === "already_redeemed" && res.data.athlete_name) msg += " It's locked to " + res.data.athlete_name + ".";
          if (e === "already_pro" && res.data.athlete_name) msg += " It's locked to " + res.data.athlete_name + ".";
          if (e === "athlete_claimed") msg = (res.data.athlete_name || "That gymnast") + " has already been claimed with a free code. Each gymnast can be claimed once. If she's your gymnast, DM us on Instagram @d1gymrecruits.";
          showErr("promo-error", msg);
          if (e === "promo_sold_out") loadPromoStatus();
          return;
        }
        try { sessionStorage.removeItem(PROMO_KEY); } catch (err) { /* ignore */ }
        resetPromoConfirm(); $("promo-code").value = ""; $("promo-box").hidden = true;
        loadPromoStatus();
        refreshMe().then(function () { flash("Code redeemed! PRO is free forever for " + res.data.athlete_name + ". No card needed.", "ok"); try { window.scrollTo(0, 0); } catch (err) { /* ignore */ } });
      });
    });
  }
  // A PRO account arriving with ?athlete= for a different gymnast: explain the 1-gymnast lock (checked by the API).
  function checkOtherAthlete(s) {
    if (!pendingAthlete || isMaster(s)) { pendingAthlete = null; return; }
    var p = pendingAthlete; pendingAthlete = null;
    if (p.id === s.athlete_id || (p.name === s.athlete_name && (levelOf(p).label === s.athlete_level || isMoveUp(p.level, levelKeyFromLabel(s.athlete_level))))) return;
    api("POST", "/pro/check-athlete", { athlete_id: p.id, athlete_name: p.name, athlete_level: levelOf(p).label }).then(function (res) {
      if (res.ok || res.data.error !== "athlete_locked") return;
      var locked = res.data.locked_to || s.athlete_name || "your gymnast";
      if (res.data.free) flash("Your free " + (freeCodeName(s) || "FIRST100") + " PRO covers only your own gymnast, " + locked + ". To make PRO cards for " + p.name + ", upgrade with a paid PRO subscription for her ($4.99/mo or $39/yr) using a different email.", "warn");
      else flash("Your PRO subscription is locked to " + locked + ". To make PRO cards for " + p.name + ", subscribe to PRO for her ($4.99/mo or $39/yr) using a different email.", "warn");
    });
  }

  function renderPlans() {
    document.querySelectorAll(".pp-plan").forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-plan") === acct.plan ? "true" : "false"); });
    $("sub-checkout").disabled = !acct.pick;
  }
  function setSubAthlete(p) {
    acct.pick = p;
    if ($("promo-error")) { showErr("promo-error", ""); resetPromoConfirm(); }
    var box = $("sub-selected"); box.hidden = false;
    renderPromoStatus();
    if (isCustom(p)) {
      box.innerHTML = '<span class="pp-avatar" style="width:44px;height:44px;font-size:1rem;border-width:2px">' + esc(initials(p.name)) + '</span><span class="pp-s-name">' + esc(p.name) +
        '<br><small style="font-weight:700;color:#3f7a5a">' + esc([levelOf(p).label, p.gym, "Custom PRO cards"].filter(Boolean).join(" \u00b7 ")) + '</small></span><button type="button" class="pp-btn pp-btn-text pp-btn-sm" id="custom-edit">Edit</button>';
      $("custom-edit").addEventListener("click", function () { openCustom(true); });
      renderPlans(); return;
    }
    box.innerHTML = '<span class="pp-avatar" style="width:44px;height:44px;font-size:1rem;border-width:2px">' + esc(initials(p.name)) + '</span><span class="pp-s-name">' + esc(p.name) +
      '<br><small style="font-weight:700;color:#3f7a5a">' + esc(levelOf(p).label + " · " + (p.aa.rank != null ? "AA #" + p.aa.rank + " of " + fmtInt(p.aa.total) : rankSummary(p))) + "</small></span>" + csPill(p.cs);
    renderPlans();
  }
  function openCustom(focus) {
    var f = $("custom-form"); f.hidden = false; $("custom-toggle").setAttribute("aria-expanded", "true");
    var p = acct.pick; if (isCustom(p)) { $("custom-name").value = p.name; $("custom-level").value = p.lv.apiLabel; $("custom-gym").value = p.gym; }
    if (focus) { try { $("custom-name").focus(); } catch (e) { /* ignore */ } }
  }
  function initCustom() {
    var sel = $("custom-level"); sel.innerHTML = '<option value="">Choose her level</option>';
    CUSTOM_LEVELS.forEach(function (l) { var o = el("option", null, l); o.value = l; sel.appendChild(o); });
    $("custom-toggle").addEventListener("click", function () { if ($("custom-form").hidden) openCustom(true); else { $("custom-form").hidden = true; this.setAttribute("aria-expanded", "false"); } });
    $("custom-use").addEventListener("click", function () {
      var name = $("custom-name").value.trim().replace(/\s+/g, " "), level = $("custom-level").value, gym = $("custom-gym").value.trim().replace(/\s+/g, " ");
      showErr("custom-error", "");
      if (name.length < 2 || !/[A-Za-z\u00c0-\u024f]/.test(name)) { showErr("custom-error", "Type her first and last name."); $("custom-name").focus(); return; }
      if (!level) { showErr("custom-error", "Choose her level."); $("custom-level").focus(); return; }
      if (gym.length < 2) { showErr("custom-error", "Type her gym's name."); $("custom-gym").focus(); return; }
      var prev = acct.pick, p = makeCustom({ id: isCustom(prev) ? prev.id : null, name: name, level: level, gym: gym });
      BY_ID[p.id] = p; if (pickers.subscribe) pickers.subscribe.set(null);
      $("custom-form").hidden = true; $("custom-toggle").setAttribute("aria-expanded", "false");
      setSubAthlete(p);
    });
    ["custom-name", "custom-level", "custom-gym"].forEach(function (id) { $(id).addEventListener(id === "custom-level" ? "change" : "input", function () { showErr("custom-error", ""); }); });
    var q = new URLSearchParams(location.search); if ((q.get("code") || "").trim().toUpperCase() === "MYSTORY100") openCustom(false);
  }
  function initSubscribe() {
    initCustom();
    pickers.subscribe = createPicker(document.querySelector('[data-picker="subscribe"]'), { placeholder: "Search her name — Senior Elite, Junior Elite, Level 10, Level 9 or Level 8", onSelect: setSubAthlete, current: function () { return acct.pick; } });
    document.querySelectorAll(".pp-plan").forEach(function (b) {
      b.addEventListener("click", function () { acct.plan = b.getAttribute("data-plan"); renderPlans(); });
    });
    $("sub-checkout").addEventListener("click", function () {
      var p = acct.pick; showErr("sub-error", "");
      if (!p) { showErr("sub-error", ERRORS.athlete_required); return; }
      // A free code typed (or brought in with ?code=) skips Stripe entirely: redeem it on the site instead.
      if ($("promo-code").value.trim()) { openPromo(false); try { $("free-code-block").scrollIntoView({ block: "center" }); } catch (e) { /* ignore */ } $("promo-redeem").click(); return; }
      var btn = this; busy(btn, true, "Opening Stripe Checkout…");
      api("POST", "/checkout", { plan: acct.plan, athlete_id: p.id, athlete_name: p.name, athlete_level: apiLevel(p), athlete_gym: p.gym || undefined, custom: isCustom(p) || undefined,
        success_url: SITE + "?checkout=success", cancel_url: SITE + "?checkout=canceled" }).then(function (res) {
        if (res.ok && res.data.url) { location.href = res.data.url; return; }
        busy(btn, false);
        if (res.status === 401) { setToken(""); refreshMe(); }
        if (res.data.error === "subscription_exists") { showErr("sub-error", ERRORS.subscription_exists + (res.data.athlete_name ? " It's locked to " + res.data.athlete_name + "." : "")); refreshMe(); return; }
        showErr("sub-error", errText(res));
      });
    });
  }

  // Locked studio + billing
  var masterSwitchReady = false;
  function masterPick(p) {
    BY_ID[p.id] = p;
    acct.studioReady = true;
    $("studio-missing").hidden = true; $("panel-studio").querySelector(".pp-studio").hidden = false; layoutSync();
    $("master-current").textContent = p.masterSample ? "Showing the fictional sample gymnast Maya Collins." : isCustom(p) ? "Showing a custom (unranked) sample gymnast: " + p.name + (levelOf(p).label ? ", " + levelOf(p).label : "") + "." : "Testing " + p.name + " (" + levelOf(p).label + ").";
    $("master-sample-btn").hidden = !!p.masterSample;
    setStudioAthlete(p);
  }
  function initMasterSwitch() {
    if (masterSwitchReady) return;
    masterSwitchReady = true;
    pickers.master = createPicker($("master-picker"), { placeholder: "Switch gymnast — search any ranked gymnast", current: function () { return BY_ID[state.studio.id]; },
      onSelect: function (p) { masterPick(p); pickers.master.set(null); } });
    $("master-sample-btn").addEventListener("click", function () { masterPick(BY_ID[MASTER_SAMPLE_ID] || masterSample()); });
    $("master-custom-btn").addEventListener("click", function () { masterPick(BY_ID["custom-sample"] || makeCustom({ id: "custom-sample", name: "Your Name Here", level: "Level 7", gym: "Summit Gymnastics" })); });
  }
  function lockStudio(s) {
    var master = isMaster(s);
    $("master-switch").hidden = !master;
    if (master) {
      if (!BY_ID[MASTER_SAMPLE_ID]) BY_ID[MASTER_SAMPLE_ID] = masterSample();
      initMasterSwitch();
      $("studio-lockbadge").innerHTML = "<b>Master Preview · Free</b> · switch to any gymnast anytime";
      if (!acct.studioReady || !BY_ID[state.studio.id]) masterPick(BY_ID[MASTER_SAMPLE_ID]);
      else { renderStudioControls(); scheduleRender(); }
      return;
    }
    var p = BY_ID[s.athlete_id] || findMovedUp(s.athlete_name, levelKeyFromLabel(s.athlete_level)) || findByName(s.athlete_name);
    // Moved up a level: tell the API, which carries free PRO over to her new-level athlete id (Dec 14, 2026).
    if (p && !BY_ID[s.athlete_id] && p.name === s.athlete_name && isMoveUp(p.level, levelKeyFromLabel(s.athlete_level)) && p.level !== levelKeyFromLabel(s.athlete_level) && !s._carryTried) {
      s._carryTried = true;
      api("POST", "/pro/check-athlete", { athlete_id: p.id, athlete_name: p.name, athlete_level: levelOf(p).label }).then(function (res) {
        if (res.ok && res.data && res.data.moved_up) { s.athlete_id = res.data.athlete_id; s.athlete_level = res.data.athlete_level; }
      });
    }
    if (String(s.athlete_id || "").indexOf("custom-") === 0) { p = BY_ID[s.athlete_id] || makeCustom({ id: s.athlete_id, name: s.athlete_name, level: s.athlete_level, gym: s.athlete_gym }); BY_ID[p.id] = p; }
    var lvShow = s.athlete_level && s.athlete_level !== "Other" ? " (" + esc(s.athlete_level) + ")" : "";
    $("studio-lockbadge").innerHTML = isFree(s)
      ? "<b>Free PRO for " + esc(s.athlete_name || "your gymnast") + lvShow + "</b> · " + esc(freeCodeName(s)) + " · free forever, locked to your gymnast"
      : "<b>Pro unlocked for " + esc(s.athlete_name || "your gymnast") + lvShow + "</b> · 1-athlete lock active";
    var miss = $("studio-missing");
    if (!p) {
      miss.hidden = false; miss.textContent = (s.athlete_name || "Your gymnast") + " isn't on this week's rankings yet, so her stat cards can't load. Her Pro access is still active.";
      $("panel-studio").querySelector(".pp-studio").hidden = true; layoutSync();
      return;
    }
    miss.hidden = true; $("panel-studio").querySelector(".pp-studio").hidden = false; layoutSync();
    if (state.studio.id !== p.id || !acct.studioReady) { acct.studioReady = true; setStudioAthlete(p); }
    else { renderStudioControls(); scheduleRender(); }
  }
  function renderBilling(s) {
    var master = isMaster(s), free = isFree(s);
    $("billing-normal").hidden = master || free; $("billing-master").hidden = !master; $("billing-free").hidden = !free; $("studio-free-note").hidden = master;
    if (free) { $("free-athlete").textContent = s.athlete_name || "your gymnast"; $("free-code-name").textContent = freeCodeName(s); }
    if (master || free) { showErr("bill-error", ""); return; }
    $("bill-plan").textContent = s.plan === "annual" ? "Annual · $39/yr" : s.plan === "monthly" ? "Monthly · $4.99/mo" : "Pro";
    var paused = !!s.pause_resumes_at, canceling = !!s.cancel_at_period_end;
    $("bill-status").textContent = canceling ? "Canceling at period end" : paused ? "Paused at period end" : s.status === "trialing" ? "Trial" : "Active";
    $("bill-status").className = canceling || paused ? "is-warn" : "is-ok";
    $("bill-date-label").textContent = canceling ? "Pro access through" : paused ? "Pause starts" : "Renews";
    $("bill-date").textContent = canceling ? fmtUnix(s.current_period_end) : paused ? fmtUnix(s.pause_starts_at || s.current_period_end) + " · resumes " + fmtUnix(s.pause_resumes_at) : fmtUnix(s.current_period_end);
    $("bill-pause-box").hidden = paused || canceling;
    if (!(paused || canceling)) { $("bill-confirm").hidden = true; }
    $("bill-resume-box").hidden = !paused || canceling;
    $("bill-keep-box").hidden = !canceling;
    $("bill-keep-text").textContent = "Your cancellation is scheduled, so you can't pause. Pro stays on through " + fmtUnix(s.current_period_end) + ". Changed your mind?";
    showErr("bill-error", "");
  }
  function initBilling() {
    var pendingMonths = 0;
    function closeConfirm() { pendingMonths = 0; $("bill-confirm").hidden = true; document.querySelectorAll("#bill-pause button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); }); }
    document.querySelectorAll("#bill-pause button").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = Number(b.getAttribute("data-months")), s = (acct.me && acct.me.subscription) || {};
        showErr("bill-error", "");
        pendingMonths = m;
        document.querySelectorAll("#bill-pause button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        $("bill-confirm-text").textContent = "Pause for " + m + (m === 1 ? " month" : " months") + " at the end of your current billing cycle (" + fmtUnix(s.current_period_end) + ")? You keep Pro until then, nothing is charged while paused, and Pro turns back on automatically.";
        $("bill-confirm").hidden = false;
        try { $("bill-confirm").scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* ignore */ }
      });
    });
    $("bill-confirm-no").addEventListener("click", closeConfirm);
    $("bill-confirm-yes").addEventListener("click", function () {
      var m = pendingMonths, btn = this; if (!m) return;
      showErr("bill-error", ""); busy(btn, true, "Pausing…");
      api("POST", "/billing/pause", { months: m }).then(function (res) {
        busy(btn, false);
        if (res.status === 401) { setToken(""); refreshMe(); return; }
        if (!res.ok) { showErr("bill-error", errText(res)); return; }
        closeConfirm();
        refreshMe().then(function () { toast("Pause scheduled — resumes " + fmtUnix(res.data.pause_resumes_at)); });
      });
    });
    $("bill-keep").addEventListener("click", function () {
      var btn = this; showErr("bill-error", ""); busy(btn, true, "Updating…");
      api("POST", "/billing/reactivate", {}).then(function (res) {
        busy(btn, false);
        if (!res.ok) { showErr("bill-error", errText(res)); return; }
        refreshMe().then(function () { toast("Subscription kept — cancellation removed"); });
      });
    });
    $("bill-resume").addEventListener("click", function () {
      var btn = this; busy(btn, true, "Resuming…");
      api("POST", "/billing/resume", {}).then(function (res) {
        busy(btn, false);
        if (!res.ok) { showErr("bill-error", errText(res)); return; }
        refreshMe().then(function () { toast("Subscription resumed"); });
      });
    });
    $("bill-portal").addEventListener("click", function () {
      var btn = this; busy(btn, true, "Opening Stripe…");
      api("POST", "/billing/portal", { return_url: SITE }).then(function (res) {
        if (res.ok && res.data.url) { location.href = res.data.url; return; }
        busy(btn, false); showErr("bill-error", errText(res));
      });
    });
  }
  function handleCheckoutReturn() {
    var q = new URLSearchParams(location.search), c = q.get("checkout");
    if (!c) return refreshMe();
    if (history.replaceState) history.replaceState(null, "", location.pathname);
    if (c === "canceled") { flash("Checkout canceled — you weren't charged.", "warn"); return refreshMe(); }
    flash("Payment received! Unlocking Pro Story Studio…", "ok");
    var tries = 0;
    function poll() {
      return refreshMe().then(function (me) {
        var s = me && me.subscription;
        if (s && s.pro_active) { flash("You're Pro! Pro Story Studio is unlocked for " + (s.athlete_name || "your gymnast") + ".", "ok"); return; }
        if (++tries < 8) return new Promise(function (r) { setTimeout(r, 1300); }).then(poll);
        flash("Payment received. Pro is still activating — refresh in a minute if the studio isn't unlocked yet.", "warn");
      });
    }
    return poll();
  }

  // ---------- Preselect from ?athlete= (Story card modal links here) ----------
  var pendingAthlete = null;
  function findPendingAthlete() {
    var q = new URLSearchParams(location.search);
    var name = (q.get("athlete") || "").trim().slice(0, 80);
    if (!name) return null;
    var level = (q.get("level") || "").trim();
    if (!LEVEL_BY_KEY[level]) level = "";
    var nn = norm(name);
    var hits = ALL.filter(function (p) { return p.name === name || p.n === nn; });
    if (level) { var lv = hits.filter(function (p) { return p.level === level; }); if (lv.length) hits = lv; }
    return hits[0] || null;
  }
  function applyPendingAthlete() {
    if (!pendingAthlete || acct.pick) return;
    var p = pendingAthlete; pendingAthlete = null;
    setSubAthlete(p);
    if (pickers.subscribe) pickers.subscribe.set(p);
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
    Promise.all([
      fetch("/rankings.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }),
      loadFonts(), loadImage("/logo-512.png"), loadImage("/pro/sample-photo.jpg"),
      // Level 8 lives in its own file; if it can't load, the other levels still work.
      fetch("/rankings-l8.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (res) {
      DATA = res[0]; if (DATA && res[4] && res[4].athletes) DATA.level8 = res[4]; assets.logo = res[2]; assets.sample = res[3];
      ALL = buildIndex(DATA); ALL.forEach(function (p) { BY_ID[p.id] = p; });
      pendingAthlete = findPendingAthlete();
      initStudio(); initSignin(); initSubscribe(); initBilling(); initPromo();
      promoCodeFromUrl(); loadPromoStatus();
      // keep the free-spot count true if the page stays open (refresh when the tab comes back into view)
      document.addEventListener("visibilitychange", function () { if (!document.hidden) loadPromoStatus(); });
      return handleCheckoutReturn();
    }).catch(function (err) {
      $("pp-loading").hidden = false;
      $("pp-loading").textContent = "Couldn't load the live rankings (" + (err && err.message || err) + "). Refresh to try again.";
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
