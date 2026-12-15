/* D1 Gym Recruits — Pro Story Studio · Photo + Score card engine (badges, free text, borders). All stats are typed by the user; nothing is fetched. */
(function () {
  "use strict";
  var API = window.D1Score = {}, HOOK = API.hook = {};
  function render() { if (HOOK.render) HOOK.render(); }
  var W = 1080, H = 1920;
  var DISPLAY = '"Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
  var BODY = '"DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var STAR_PTS = [[12, 1.8], [14.94, 8.26], [21.82, 9.27], [16.86, 14.06], [18.04, 20.91], [12, 17.7], [5.96, 20.91], [7.14, 14.06], [2.18, 9.27], [9.06, 8.26]];

  // ---------- color helpers (same as pro.js) ----------
  function hx(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function toHex(c) { return "#" + c.map(function (v) { v = Math.round(Math.min(255, Math.max(0, v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function mix(a, b, t) { var A = hx(a), B = hx(b); return toHex([0, 1, 2].map(function (i) { return A[i] + (B[i] - A[i]) * t; })); }
  function lumOf(c) { var v = hx(c).map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function contrast(a, b) { var x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rgba(c, a) { return "rgba(" + hx(c).join(",") + "," + a + ")"; }
  var WHITE = "#ffffff", SHADE = "#000000"; // SHADE only used for mixing deeper tones of a color

  // ---------- color combos (badges + borders share these) ----------
  var COMBOS = [
    { key: "d1", name: "D1 Pink & Green", p: "#ff4f7b", s: "#2e9e5b", group: "D1" },
    { key: "d1-green", name: "D1 Green & Pink", p: "#1f5c3a", s: "#ff4f7b", group: "D1" },
    { key: "pink-white", name: "Pink & White", p: "#ff4f7b", s: "#ffffff", group: "D1" },
    { key: "green-white-d1", name: "D1 Green & White", p: "#2e9e5b", s: "#ffffff", group: "D1" },
    { key: "gold", name: "Champagne Gold", p: "#a87b22", s: "#fff1c9", group: "Metal" },
    { key: "silver", name: "Platinum", p: "#6f7a86", s: "#ffffff", group: "Metal" },
    { key: "rose", name: "Rose Gold", p: "#b0646f", s: "#fde3dc", group: "Metal" },
    { key: "crimson-cream", name: "Crimson & Cream", p: "#841617", s: "#fdf9d8" },
    { key: "crimson-white", name: "Crimson & White", p: "#9e1b32", s: "#ffffff" },
    { key: "purple-gold", name: "Purple & Gold", p: "#4f2683", s: "#fdd023" },
    { key: "blue-orange", name: "Blue & Orange", p: "#0021a5", s: "#fa4616" },
    { key: "maize-blue", name: "Maize & Blue", p: "#00274c", s: "#ffcb05" },
    { key: "ucla", name: "UCLA Blue & Gold", p: "#2774ae", s: "#ffd100" },
    { key: "navy-gold", name: "Navy & Gold", p: "#13294b", s: "#e8b923" },
    { key: "navy-orange", name: "Navy & Orange", p: "#0c2340", s: "#f26522" },
    { key: "orange-purple", name: "Orange & Purple", p: "#522d80", s: "#f66733" },
    { key: "cardinal-gold", name: "Cardinal & Gold", p: "#8c1515", s: "#d2c295" },
    { key: "maroon-gold", name: "Maroon & Gold", p: "#7a0019", s: "#ffcc33" },
    { key: "scarlet-gray", name: "Scarlet & Gray", p: "#ba0c2f", s: "#d0d3d4" },
    { key: "garnet-gold", name: "Garnet & Gold", p: "#73000a", s: "#ceb888" },
    { key: "carolina", name: "Carolina Blue & Navy", p: "#13294b", s: "#7bafd4" },
    { key: "royal-white", name: "Royal & White", p: "#0033a0", s: "#ffffff" },
    { key: "green-white", name: "Green & White", p: "#18453b", s: "#ffffff" },
    { key: "red-white", name: "Red & White", p: "#c8102e", s: "#ffffff" },
    { key: "red-charcoal", name: "Red & Charcoal", p: "#3a3d40", s: "#ba0c2f" },
    { key: "orange-charcoal", name: "Orange & Charcoal", p: "#3d3d3d", s: "#dc4405" },
    { key: "gold-charcoal", name: "Gold & Charcoal", p: "#2f2f2f", s: "#f1b82d" },
    { key: "burnt-orange", name: "Burnt Orange & White", p: "#bf5700", s: "#ffffff" },
    { key: "green-gold", name: "Green & Gold", p: "#115740", s: "#c9973f" }
  ];
  var COMBO = {}; COMBOS.forEach(function (c) { COMBO[c.key] = c; });
  COMBO.theme = { key: "theme", name: "Card colors", p: "#ff4f7b", s: "#2e9e5b", group: "D1" };
  // The same 61 D1 programs -> color combo map used in Pro Story Studio.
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

  var EVENTS = [{ k: "VT", label: "Vault" }, { k: "UB", label: "Bars" }, { k: "BB", label: "Beam" }, { k: "FX", label: "Floor" }, { k: "AA", label: "All-Around" }];
  var EVENT = {}; EVENTS.forEach(function (e) { EVENT[e.k] = e; });
  var BADGES = [
    { key: "top100", name: "Top 100", pre: "TOP", big: "100", ring: "NATIONAL TOP 100", slot: [800, 540] },
    { key: "perfect10", name: "Perfect 10", pre: "PERFECT", big: "10", ring: "PERFECT SCORE", slot: [290, 540] },
    { key: "club38", name: "38.0 Club", big: "38.0", post: "CLUB", ring: "38.0 CLUB · ALL-AROUND", slot: [800, 930] },
    { key: "club39", name: "39.0 Club", big: "39.0", post: "CLUB", ring: "39.0 CLUB · ALL-AROUND", slot: [290, 930] }
  ];
  var BADGE = {}; BADGES.forEach(function (b) { BADGE[b.key] = b; });
  var DESIGNS = [
    { key: "seal", name: "Seal", sub: "Medallion", w: 470, h: 380 },
    { key: "banner", name: "Banner", sub: "Ribbon", w: 580, h: 240 },
    { key: "shield", name: "Shield", sub: "Modern", w: 310, h: 400 }
  ];
  var DESIGN = {}; DESIGNS.forEach(function (d) { DESIGN[d.key] = d; });
  var BORDERS = [
    { key: "classic", name: "Classic", sub: "Double inset line" },
    { key: "bold", name: "Bold Frame", sub: "Solid color frame" },
    { key: "editorial", name: "Editorial", sub: "Corner brackets" },
    { key: "none", name: "No Border", sub: "Photo only" }
  ];
  var MIN_S = 0.3, MAX_S = 2.2, TMIN = 0.3, TMAX = 4;
  var FONTS = [
    { key: "bricolage", name: "Bricolage", fam: '"Bricolage Grotesque"', w: 800 },
    { key: "dmsans", name: "DM Sans", fam: '"DM Sans"', w: 800 },
    { key: "bebas", name: "Bebas Neue", fam: '"Bebas Neue"', w: 400 },
    { key: "anton", name: "Anton", fam: '"Anton"', w: 400 },
    { key: "oswald", name: "Oswald", fam: '"Oswald"', w: 600 },
    { key: "montserrat", name: "Montserrat", fam: '"Montserrat"', w: 800 },
    { key: "poppins", name: "Poppins", fam: '"Poppins"', w: 700 },
    { key: "archivo", name: "Archivo Black", fam: '"Archivo Black"', w: 400 },
    { key: "playfair", name: "Playfair Display", fam: '"Playfair Display"', w: 700 },
    { key: "marker", name: "Permanent Marker", fam: '"Permanent Marker"', w: 400 },
    { key: "pacifico", name: "Pacifico", fam: '"Pacifico"', w: 400 },
    { key: "dancing", name: "Dancing Script", fam: '"Dancing Script"', w: 700 },
    { key: "caveat", name: "Caveat", fam: '"Caveat"', w: 700 },
    { key: "vibes", name: "Great Vibes", fam: '"Great Vibes"', w: 400 }
  ];
  var FONT = {}; FONTS.forEach(function (f) { FONT[f.key] = f; });
  function fontCss(f, px) { return f.w + " " + Math.round(px) + "px " + f.fam + ", system-ui, sans-serif"; }
  // Single text colors: white + every color in the combo palette (deduped).
  var TCOLORS = ["#ffffff"]; COMBOS.forEach(function (c) { [c.p, c.s].forEach(function (v) { if (TCOLORS.indexOf(v) < 0) TCOLORS.push(v); }); });
  var EFFECTS = [{ key: "none", name: "None" }, { key: "outline", name: "Outline" }, { key: "shadow", name: "Shadow" }, { key: "both", name: "Both" }];
  var MAX_TEXTS = 6, textSeq = 0;
  function newText(txt) { textSeq++; return { id: "t" + textSeq, text: txt || "Your text", font: "bebas", color: "#ffffff", effect: "shadow", x: W / 2, y: 760 + (S.texts.length % 4) * 150, s: 1 }; }

  // Score overlay (drawn straight over the photo; no box). Fonts are the ones already loaded on the site.
  var SFONTS = [
    { key: "bricolage", name: "Bricolage", k: 1 },
    { key: "montserrat", name: "Montserrat", k: 0.92 },
    { key: "bebas", name: "Bebas Neue", k: 1.3 },
    { key: "anton", name: "Anton", k: 1.1 },
    { key: "oswald", name: "Oswald", k: 1.18 },
    { key: "poppins", name: "Poppins", k: 0.95 }
  ];
  var SFONT = {}; SFONTS.forEach(function (f) { SFONT[f.key] = f; });
  var SCOLORS = [{ key: "#ffffff", name: "White" }, { key: "#ff4f7b", name: "Pink" }, { key: "#2e9e5b", name: "Green" }, { key: "acc", name: "Card accent" }];
  var SC_BASE = 240, SC_MIN = 0.5, SC_MAX = 1.5, SC_AMIN = 0.4;

  var S = {
    sc: { font: "bricolage", a: 1, s: 1, color: "#ffffff", effect: "shadow", placed: false, x: 540, y: 1500, auto: { left: 72, base: 1616 } },
    name: "", event: "BB", score: "", level: "", meet: "", date: "", textPos: "bottom", orient: "h", vSide: "left", vPos: "middle", ext: false,
    border: "classic", borderCombo: "theme", step: 0, sample: true, photo: null, zoom: 1, ox: 0, oy: 0, sel: "top100",
    badges: {}, texts: []
  };
  BADGES.forEach(function (b) { S.badges[b.key] = { on: false, design: "seal", combo: "d1", x: b.slot[0], y: b.slot[1], s: 0.8, sub: "", showSub: true }; });

  var LOGO = null, SAMPLE = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function loadImage(src) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "")); return m ? MONTHS[+m[2] - 1] + " " + (+m[3]) + ", " + m[1] : ""; }

  // ---------- canvas primitives ----------
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  function rrectSub(ctx, x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x, y, x, y + r, r); ctx.lineTo(x, y + h - r); ctx.arcTo(x, y + h, x + r, y + h, r); ctx.lineTo(x + w - r, y + h); ctx.arcTo(x + w, y + h, x + w, y + h - r, r); ctx.lineTo(x + w, y + r); ctx.arcTo(x + w, y, x + w - r, y, r); ctx.closePath(); }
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
  function fitSpaced(ctx, text, weight, max, min, sp, maxW) {
    for (var s = max; s > min; s -= 1) { ctx.font = weight + " " + s + "px " + BODY; if (spacedWidth(ctx, text, sp * s / max) <= maxW) return s; }
    ctx.font = weight + " " + min + "px " + BODY; return min;
  }
  function starPath(ctx, x, y, size) {
    var k = size / 24; ctx.beginPath();
    for (var i = 0; i < STAR_PTS.length; i++) { var px = x + STAR_PTS[i][0] * k, py = y + STAR_PTS[i][1] * k; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
  }
  function metal(ctx, c, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, mix(c, WHITE, 0.42)); g.addColorStop(0.32, c); g.addColorStop(0.5, mix(c, WHITE, 0.3));
    g.addColorStop(0.72, mix(c, SHADE, 0.2)); g.addColorStop(1, mix(c, WHITE, 0.12));
    return g;
  }
  function deep(ctx, c, y0, y1) { var g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mix(c, WHITE, 0.14)); g.addColorStop(1, mix(c, SHADE, 0.3)); return g; }
  function shadowOn(ctx, k) { ctx.shadowColor = "rgba(14,40,26,.42)"; ctx.shadowBlur = 26 * k; ctx.shadowOffsetY = 10 * k; }
  function shadowOff(ctx) { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  function cols(c) {
    var base = c.p, trim = c.s;
    var trimText = contrast(trim, base) >= 2.8 ? trim : (contrast(mix(trim, WHITE, 0.6), base) >= 2.8 ? mix(trim, WHITE, 0.6) : WHITE);
    var onBase = contrast(WHITE, base) >= 2.2 ? WHITE : mix(base, SHADE, 0.65);
    var dk = mix(base, SHADE, 0.25), onTrim = contrast(WHITE, trim) >= contrast(dk, trim) ? WHITE : dk;
    return { base: base, trim: trim, trimText: trimText, onBase: onBase, onTrim: onTrim };
  }
  // Stacked centered text: lines [{t, kind:"big"|"small", color}]
  function stack(ctx, lines, cx, cy, maxW, bigMax) {
    var items = lines.filter(function (l) { return l.t; }).map(function (l) {
      var size, cap;
      if (l.kind === "big") { size = fitFont(ctx, l.t, 800, DISPLAY, bigMax, 30, maxW); cap = size * 0.72; }
      else { size = fitSpaced(ctx, l.t, 800, l.size || 28, 14, 5, maxW); cap = size * 0.72; }
      return { l: l, size: size, cap: cap };
    });
    var gap = 16, tot = items.reduce(function (s, it) { return s + it.cap; }, 0) + gap * (items.length - 1), y = cy - tot / 2;
    items.forEach(function (it) {
      y += it.cap; ctx.fillStyle = it.l.color; ctx.textBaseline = "alphabetic";
      if (it.l.kind === "big") { ctx.font = "800 " + it.size + "px " + DISPLAY; ctx.textAlign = "center"; ctx.fillText(it.l.t, cx, y); }
      else { ctx.font = "800 " + it.size + "px " + BODY; spaced(ctx, it.l.t, cx, y, 5 * it.size / (it.l.size || 28), "center"); }
      y += gap;
    });
  }
  function arcText(ctx, text, r, size, sp, top, color) {
    ctx.font = "800 " + size + "px " + BODY; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var tot = spacedWidth(ctx, text, sp), span = tot / r, a = top ? -Math.PI / 2 - span / 2 : Math.PI / 2 + span / 2;
    for (var i = 0; i < text.length; i++) {
      var cw = ctx.measureText(text[i]).width, step = (cw + (i < text.length - 1 ? sp : 0)) / r, mid = top ? a + cw / 2 / r : a - cw / 2 / r;
      ctx.save(); ctx.rotate(mid); ctx.translate(r, 0); ctx.rotate(top ? Math.PI / 2 : -Math.PI / 2); ctx.fillText(text[i], 0, 0); ctx.restore();
      a += top ? step : -step;
    }
    ctx.textBaseline = "alphabetic";
  }
  function sparkle(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fillStyle = color; ctx.fill();
  }

  // ---------- badge content ----------
  function autoSub(key) {
    var ev = EVENT[S.event] ? EVENT[S.event].label : "";
    if (key === "top100") return ["National", S.level, ev].filter(Boolean).join(" · ");
    if (key === "perfect10") return ev;
    return "All-Around";
  }
  function subFor(key) { var b = S.badges[key]; if (!b.showSub) return ""; return (b.sub || "").trim() || autoSub(key); }

  // ---------- 3 badge designs (drawn centered at 0,0) ----------
  function drawSeal(ctx, def, c, sub) {
    var C = cols(c), R = 184, n = 44;
    shadowOn(ctx, 1);
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? R - 11 : R; if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = metal(ctx, C.trim, -R, -R, R, R); ctx.fill();
    shadowOff(ctx);
    ctx.beginPath(); ctx.arc(0, 0, 164, 0, Math.PI * 2); ctx.fillStyle = deep(ctx, C.base, -164, 164); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 154, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = C.trimText; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = C.trimText; ctx.stroke();
    arcText(ctx, def.ring, 132, 21, 3.2, true, C.trimText);
    if (!sub) arcText(ctx, "D1 GYM RECRUITS", 132, 18, 3, false, C.trimText);
    sparkle(ctx, -132, 0, 10, C.trimText); sparkle(ctx, 132, 0, 10, C.trimText);
    stack(ctx, [{ t: def.pre, kind: "small", size: 26, color: C.trimText }, { t: def.big, kind: "big", color: C.onBase }, { t: def.post, kind: "small", size: 30, color: C.trimText }], 0, sub ? -12 : 0, 186, def.pre || def.post ? 92 : 110);
    if (sub) band(ctx, 98, 410, 56, C, sub);
  }
  function band(ctx, cy, w, h, C, text) {
    var x0 = -w / 2, x1 = w / 2, t = cy - h / 2, b = cy + h / 2, dk = mix(C.trim, SHADE, 0.32), dk2 = mix(C.trim, SHADE, 0.5);
    shadowOn(ctx, 0.6);
    ctx.fillStyle = dk;
    ctx.beginPath(); ctx.moveTo(x0 + 16, t + 16); ctx.lineTo(x0 - 40, t + 16); ctx.lineTo(x0 - 22, cy + 16); ctx.lineTo(x0 - 40, b + 16); ctx.lineTo(x0 + 16, b + 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x1 - 16, t + 16); ctx.lineTo(x1 + 40, t + 16); ctx.lineTo(x1 + 22, cy + 16); ctx.lineTo(x1 + 40, b + 16); ctx.lineTo(x1 - 16, b + 16); ctx.closePath(); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = dk2;
    ctx.beginPath(); ctx.moveTo(x0, b); ctx.lineTo(x0 + 16, b + 16); ctx.lineTo(x0 + 16, b); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x1, b); ctx.lineTo(x1 - 16, b + 16); ctx.lineTo(x1 - 16, b); ctx.closePath(); ctx.fill();
    ctx.fillStyle = metal(ctx, C.trim, 0, t, 0, b); ctx.fillRect(x0, t, w, h);
    ctx.fillStyle = C.onTrim; var size = fitSpaced(ctx, text.toUpperCase(), 800, 24, 13, 2.6, w - 44);
    ctx.font = "800 " + size + "px " + BODY; spaced(ctx, text.toUpperCase(), 0, cy + size * 0.36, 2.6 * size / 24, "center");
  }
  function drawBanner(ctx, def, c, sub) {
    var C = cols(c), dk = mix(C.base, SHADE, 0.28), dk2 = mix(C.base, SHADE, 0.55), pt = -112, pb = 44;
    shadowOn(ctx, 1);
    ctx.fillStyle = dk;
    ctx.beginPath(); ctx.moveTo(-200, -70); ctx.lineTo(-288, -70); ctx.lineTo(-256, -2); ctx.lineTo(-288, 66); ctx.lineTo(-200, 66); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(200, -70); ctx.lineTo(288, -70); ctx.lineTo(256, -2); ctx.lineTo(288, 66); ctx.lineTo(200, 66); ctx.closePath(); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = dk2;
    ctx.beginPath(); ctx.moveTo(-222, pb); ctx.lineTo(-200, 66); ctx.lineTo(-200, pb); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(222, pb); ctx.lineTo(200, 66); ctx.lineTo(200, pb); ctx.closePath(); ctx.fill();
    // tail trim lines
    ctx.strokeStyle = rgba(C.trimText, 0.7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-226, -60); ctx.lineTo(-276, -60); ctx.moveTo(-226, 56); ctx.lineTo(-276, 56); ctx.moveTo(226, -60); ctx.lineTo(276, -60); ctx.moveTo(226, 56); ctx.lineTo(276, 56); ctx.stroke();
    shadowOn(ctx, 1);
    ctx.fillStyle = deep(ctx, C.base, pt, pb); ctx.fillRect(-222, pt, 444, pb - pt);
    shadowOff(ctx);
    ctx.strokeStyle = metal(ctx, C.trim, -222, pt, 222, pb); ctx.lineWidth = 4; ctx.strokeRect(-210, pt + 12, 420, pb - pt - 24);
    sparkle(ctx, -186, (pt + pb) / 2, 9, C.trimText); sparkle(ctx, 186, (pt + pb) / 2, 9, C.trimText);
    var big = def.post ? def.big + " " + def.post : def.big;
    stack(ctx, [{ t: def.pre || "", kind: "small", size: 25, color: C.trimText }, { t: big, kind: "big", color: C.onBase }], 0, (pt + pb) / 2, 320, def.pre ? 78 : 92);
    if (sub) {
      var up = sub.toUpperCase(); ctx.font = "800 22px " + BODY; var tw = Math.min(470, Math.max(220, spacedWidth(ctx, up, 2.4) + 64));
      shadowOn(ctx, 0.5); rrect(ctx, -tw / 2, 70, tw, 44, 22); ctx.fillStyle = metal(ctx, C.trim, 0, 70, 0, 114); ctx.fill(); shadowOff(ctx);
      ctx.fillStyle = C.onTrim; var sz = fitSpaced(ctx, up, 800, 22, 12, 2.4, tw - 40); ctx.font = "800 " + sz + "px " + BODY; spaced(ctx, up, 0, 92 + sz * 0.36, 2.4 * sz / 22, "center");
    }
  }
  function shieldPath(ctx, w, h) {
    var hw = w / 2, t = -h / 2, b = h / 2, r = 22;
    ctx.beginPath(); ctx.moveTo(-hw, t + r); ctx.quadraticCurveTo(-hw, t, -hw + r, t); ctx.lineTo(-14, t); ctx.lineTo(0, t + 10); ctx.lineTo(14, t); ctx.lineTo(hw - r, t); ctx.quadraticCurveTo(hw, t, hw, t + r);
    ctx.lineTo(hw, t + h * 0.5); ctx.bezierCurveTo(hw, t + h * 0.78, hw * 0.5, b - h * 0.07, 0, b);
    ctx.bezierCurveTo(-hw * 0.5, b - h * 0.07, -hw, t + h * 0.78, -hw, t + h * 0.5); ctx.closePath();
  }
  function drawShield(ctx, def, c, sub) {
    var C = cols(c);
    shadowOn(ctx, 1); shieldPath(ctx, 300, 392); ctx.fillStyle = metal(ctx, C.trim, -150, -196, 150, 196); ctx.fill(); shadowOff(ctx);
    shieldPath(ctx, 274, 362); ctx.fillStyle = deep(ctx, C.base, -181, 181); ctx.fill();
    shieldPath(ctx, 246, 330); ctx.lineWidth = 2; ctx.strokeStyle = rgba(C.trimText, 0.85); ctx.stroke();
    for (var i = -1; i <= 1; i++) { var ss = i ? 20 : 28; starPath(ctx, i * 34 - ss / 2, -138 - ss / 2 + (i ? 4 : 0), ss); ctx.fillStyle = C.trimText; ctx.fill(); }
    var lines = [{ t: def.pre, kind: "small", size: 25, color: C.trimText }, { t: def.big, kind: "big", color: C.onBase }, { t: def.post, kind: "small", size: 28, color: C.trimText }];
    stack(ctx, lines, 0, sub ? -36 : -14, 196, def.pre || def.post ? 92 : 104);
    if (sub) {
      ctx.strokeStyle = C.trimText; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-64, 46); ctx.lineTo(64, 46); ctx.stroke();
      var up = sub.toUpperCase(), parts = up.split(" · "), rows = [up];
      ctx.font = "800 19px " + BODY;
      if (spacedWidth(ctx, up, 2) > 186 && parts.length > 1) { var h = Math.ceil(parts.length / 2); rows = [parts.slice(0, h).join(" · "), parts.slice(h).join(" · ")]; }
      ctx.fillStyle = C.trimText;
      rows.forEach(function (row, j) { var sz = fitSpaced(ctx, row, 800, 19, 12, 2, j ? 150 : 186); ctx.font = "800 " + sz + "px " + BODY; spaced(ctx, row, 0, 84 + j * 28, 2 * sz / 19, "center"); });
    }
  }
  function drawBadge(ctx, key) {
    var b = S.badges[key], def = BADGE[key], c = COMBO[b.combo] || COMBOS[0], sub = subFor(key);
    if (b.design === "banner") drawBanner(ctx, def, c, sub); else if (b.design === "shield") drawShield(ctx, def, c, sub); else drawSeal(ctx, def, c, sub);
  }

  // ---------- card ----------
  function cardPal() {
    var c = COMBO[S.borderCombo] || COMBOS[0], brand = c.group === "D1";
    var ov = brand ? "#123d27" : c.p; var g = 0; while (contrast(ov, WHITE) < 10 && g++ < 30) ov = mix(ov, SHADE, 0.08);
    var acc = contrast(c.p, ov) >= 3 ? c.p : c.s; if (contrast(acc, ov) < 3) acc = mix(acc, WHITE, 0.4);
    var onAcc = contrast(acc, WHITE) >= 2.8 ? WHITE : ov;
    return { c: c, ov: ov, acc: acc, onAcc: onAcc };
  }
  function photoImg() { return S.sample ? SAMPLE : S.photo; }
  function photoGeom(img) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sc = Math.max(W / iw, H / ih) * S.zoom, dw = iw * sc, dh = ih * sc;
    var mx = (dw - W) / 2, my = (dh - H) / 2;
    S.ox = Math.max(-mx, Math.min(mx, S.ox)); S.oy = Math.max(-my, Math.min(my, S.oy));
    return { x: (W - dw) / 2 + S.ox, y: (H - dh) / 2 + S.oy, w: dw, h: dh };
  }
  function pill(ctx, text, x, y, h, size, sp, fill, color, align) {
    ctx.font = "800 " + size + "px " + BODY; var w = Math.round(spacedWidth(ctx, text, sp) + h * 0.9);
    if (align === "right") x -= w; else if (align === "center") x -= w / 2;
    rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill();
    ctx.fillStyle = color; spaced(ctx, text, x + h * 0.45, y + h / 2 + size * 0.36, sp, "left"); return w;
  }
  function drawName(ctx, name, baseline, max, min, CW, anchorBottom) {
    var L = 76; name = String(name || "").trim() || "Her Name"; ctx.fillStyle = WHITE; ctx.textAlign = "left";
    var size = fitFont(ctx, name, 800, DISPLAY, max, min, CW);
    if (ctx.measureText(name).width <= CW) { ctx.fillText(name, L, baseline); return { top: baseline - size * 0.76, bottom: baseline }; }
    var parts = name.split(/\s+/), best = 1, bd = 1e9;
    for (var i = 1; i < parts.length; i++) { ctx.font = "800 64px " + DISPLAY; var dd = Math.abs(ctx.measureText(parts.slice(0, i).join(" ")).width - ctx.measureText(parts.slice(i).join(" ")).width); if (dd < bd) { bd = dd; best = i; } }
    var l1 = parts.slice(0, best).join(" "), l2 = parts.slice(best).join(" ");
    var s2 = Math.min(fitFont(ctx, l1, 800, DISPLAY, Math.round(max * 0.8), 40, CW), fitFont(ctx, l2, 800, DISPLAY, Math.round(max * 0.8), 40, CW));
    ctx.font = "800 " + s2 + "px " + DISPLAY;
    var b1 = anchorBottom ? baseline - s2 * 0.98 : baseline, b2 = b1 + s2 * 0.98;
    ctx.fillText(l1, L, b1); ctx.fillText(l2, L, b2); return { top: b1 - s2 * 0.76, bottom: b2 };
  }
  // Top layout with a default badge in the top-right: keep the name left of the badge. Shrink a little first, then wrap to two lines.
  // Placement (Dec 15, 2026 preview): horizontal = top / middle / bottom (S.textPos), vertical = a tall column on the left or right (S.vSide).
  function isVert() { return S.orient === "v" && (!S.photoOnly || S.ext); }
  function isTopPos() { return !isVert() && S.textPos === "top"; }
  var VCOL = 330;
  function nameStackV(ctx, name, x, y, w, draw) {
    name = String(name || "").trim() || "Her Name"; var parts = name.split(/\s+/).filter(Boolean), lines = parts.length <= 3 ? parts : [parts[0], parts.slice(1, -1).join(" "), parts[parts.length - 1]], size = 100;
    lines.forEach(function (l) { size = Math.min(size, fitFont(ctx, l, 800, DISPLAY, 100, 36, w)); });
    ctx.font = "800 " + size + "px " + DISPLAY; ctx.fillStyle = WHITE; ctx.textAlign = "left";
    var lh = Math.round(size * 0.98), base = y + size * 0.76;
    if (draw) lines.forEach(function (l, i) { ctx.fillText(l, x, base + i * lh); });
    return Math.round(size * 0.76 + (lines.length - 1) * lh + size * 0.22);
  }
  function meetLinesV(ctx, meet) { // meet name wrapped to at most 2 lines inside the column
    ctx.font = "800 24px " + BODY; var words = String(meet).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (cur && spacedWidth(ctx, t, 2.8) > VCOL) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    if (lines.length > 2) { lines = [lines[0], lines.slice(1).join(" ")]; }
    if (lines.length === 2) { while (lines[1].length > 1 && spacedWidth(ctx, lines[1], 2.8) > VCOL) lines[1] = lines[1].slice(0, -1).replace(/\s+$/, "") + "\u2026"; lines[1] = lines[1].replace(/\u2026\u2026/g, "\u2026"); }
    return lines;
  }
  function nameLimit() {
    if (!isTopPos()) return 0;
    var lim = 0;
    BADGES.forEach(function (bd) { var b = S.badges[bd.key]; if (b.on && b.auto && b.slotIdx === 0) { var d = DESIGN[b.design] || DESIGN.seal; var left = b.x - d.w * b.s / 2 - 26; lim = lim ? Math.min(lim, left) : left; } });
    return lim ? lim - 76 : 0;
  }
  function drawNameTop(ctx, name, baseline, maxW) {
    var L = 76; name = String(name || "").trim() || "Her Name"; ctx.fillStyle = WHITE; ctx.textAlign = "left";
    var size = fitFont(ctx, name, 800, DISPLAY, 112, 84, maxW);
    if (ctx.measureText(name).width <= maxW) { ctx.font = "800 " + size + "px " + DISPLAY; ctx.fillText(name, L, baseline); return { top: baseline - size * 0.76, bottom: baseline }; }
    var parts = name.split(/\s+/), cands = [];
    for (var i = 1; i < parts.length; i++) cands.push([parts.slice(0, i).join(" "), parts.slice(i).join(" ")]);
    for (var j = 0; j < parts.length; j++) { var h = parts[j].indexOf("-"); if (h > 0 && h < parts[j].length - 1) { var a = parts.slice(0, j).concat([parts[j].slice(0, h + 1)]).join(" "), bq = [parts[j].slice(h + 1)].concat(parts.slice(j + 1)).join(" "); cands.push([a, bq]); } }
    if (!cands.length) { var half = Math.ceil(name.length / 2); cands.push([name.slice(0, half), name.slice(half)]); }
    var best = null;
    cands.forEach(function (c) {
      var sz = 84;
      for (; sz > 40; sz -= 2) { ctx.font = "800 " + sz + "px " + DISPLAY; if (Math.max(ctx.measureText(c[0]).width, ctx.measureText(c[1]).width) <= maxW) break; }
      var bal = Math.abs(c[0].length - c[1].length);
      if (!best || sz > best.sz || (sz === best.sz && bal < best.bal)) best = { c: c, sz: sz, bal: bal };
    });
    ctx.font = "800 " + best.sz + "px " + DISPLAY;
    var b2 = baseline + best.sz * 0.98;
    ctx.fillText(best.c[0], L, baseline); ctx.fillText(best.c[1], L, b2);
    return { top: baseline - best.sz * 0.76, bottom: b2 };
  }
  function drawCard(ctx, preview) {
    placeDefaults(); // keep default badges in their layout/design spots (e.g. after a design change)
    var P = cardPal(), L = 76, R = 1004, CW = 928, img = photoImg(), o = P.ov;
    ctx.save(); ctx.textBaseline = "alphabetic";
    if (HOOK.photo && HOOK.photo(ctx)) { /* photo drawn by the studio (its own drag / pinch / crop frame) */ }
    else { var gb = ctx.createLinearGradient(0, 0, W * 0.4, H); gb.addColorStop(0, mix(P.c.p, WHITE, 0.1)); gb.addColorStop(1, o); ctx.fillStyle = gb; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "700 34px " + BODY; ctx.textAlign = "center"; ctx.fillText("Upload her photo", W / 2, H * 0.36); }
    var PO = !!S.photoOnly, vert = isVert(), vleft = vert && S.vSide !== "right", top = PO ? S.textPos === "top" : isTopPos(), mid = !PO && !vert && S.textPos === "middle";
    var ga = ctx.createLinearGradient(0, 0, 0, top ? 1220 : 440);
    if (top) { ga.addColorStop(0, rgba(o, 0.9)); ga.addColorStop(0.55, rgba(o, 0.72)); ga.addColorStop(1, rgba(o, 0)); }
    else { ga.addColorStop(0, rgba(o, 0.62)); ga.addColorStop(1, rgba(o, 0)); }
    ctx.fillStyle = ga; ctx.fillRect(0, 0, W, PO ? 330 : top ? 1220 : 440);
    var y0 = top ? 1500 : 960, gz = ctx.createLinearGradient(0, y0, 0, H);
    if (top) { gz.addColorStop(0, rgba(o, 0)); gz.addColorStop(1, rgba(o, 0.85)); }
    else { gz.addColorStop(0, rgba(o, 0)); gz.addColorStop(0.42, rgba(o, 0.66)); gz.addColorStop(1, rgba(o, 0.95)); }
    if (PO) { y0 = 1560; gz = ctx.createLinearGradient(0, y0, 0, H); gz.addColorStop(0, rgba(o, 0)); gz.addColorStop(1, rgba(o, 0.7)); }
    if (vert) { y0 = 1560; gz = ctx.createLinearGradient(0, y0, 0, H); gz.addColorStop(0, rgba(o, 0)); gz.addColorStop(1, rgba(o, 0.7)); }
    if (mid) { y0 = 380; gz = ctx.createLinearGradient(0, y0, 0, 1330); gz.addColorStop(0, rgba(o, 0)); gz.addColorStop(0.2, rgba(o, 0.6)); gz.addColorStop(0.55, rgba(o, 0.74)); gz.addColorStop(0.85, rgba(o, 0.6)); gz.addColorStop(1, rgba(o, 0)); }
    ctx.fillStyle = gz; ctx.fillRect(0, y0, W, (mid ? 1330 : H) - y0);
    if (mid) { var gf = ctx.createLinearGradient(0, 1560, 0, H); gf.addColorStop(0, rgba(o, 0)); gf.addColorStop(1, rgba(o, 0.7)); ctx.fillStyle = gf; ctx.fillRect(0, 1560, W, H - 1560); }
    if (vert) { var gs = ctx.createLinearGradient(vleft ? 0 : W, 0, vleft ? 580 : W - 580, 0); gs.addColorStop(0, rgba(o, 0.88)); gs.addColorStop(0.6, rgba(o, 0.66)); gs.addColorStop(1, rgba(o, 0)); ctx.fillStyle = gs; ctx.fillRect(vleft ? 0 : W - 580, 0, 580, H); }
    // header
    // PRO cards carry no D1 logo / wordmark header (Dec 14, 2026); the Photo + Score card keeps a small top label only.
    var hy = 176;
    ctx.fillStyle = rgba(WHITE, 0.86); ctx.font = "800 22px " + BODY; if (!PO) spaced(ctx, "MEET SCORE SPOTLIGHT", L, hy, 3.6, "left");
    // footer
    var fy = 1716;
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.32)"; ctx.beginPath(); ctx.moveTo(L, fy); ctx.lineTo(R, fy); ctx.stroke();
    pill(ctx, "D1GYMRECRUITS.COM", L + CW / 2, fy + 26, 58, 28, 2, P.acc, P.onAcc, "center"); // no @handle on PRO cards (Dec 14, 2026)
    // info block. The score is NOT part of the block: it is drawn straight over the photo (see drawScoreItem).
    var txt = String(S.score || "").trim(), ghost = !txt && preview && !PO;
    var meta = [S.level, fmtDate(S.date)].filter(Boolean).join("  \u00b7  ").toUpperCase(), meet = String(S.meet || "").trim().toUpperCase();
    var m = scoreMetrics(txt || "9.950"), autoScore = (!!txt || ghost) && !S.sc.placed, blockH = autoScore ? m.cap + 70 : 0;
    function kicker(y) { if (!meet) return; ctx.fillStyle = P.acc; ctx.fillRect(L, y - 25, 52, 9); ctx.font = "800 34px " + BODY; ctx.fillStyle = WHITE; var sz = fitSpaced(ctx, meet, 800, 34, 18, 4, CW - 70); ctx.font = "800 " + sz + "px " + BODY; spaced(ctx, meet, L + 70, y - 8, 4 * sz / 34, "left"); }
    if (PO) {
      // Photo Only: photo, logo header and footer; name and score only when the parent turns them on
      var poBottom = 1690;
      if (S.poName) { var pn = drawName(ctx, S.name, 1600, 104, 60, CW, true); poBottom = pn.top - 16; }
      if (meta && S.poName) { }
      S.sc.auto = { left: L - 4, base: S.poName ? poBottom - 70 : 1600 };
      if (top) S.sc.auto = { left: L - 4, base: 330 + 64 + m.cap };
      API.textBox = top ? { pos: "top", top: 300, bottom: 330 + 64 + m.cap + 30 } : { pos: "bottom", top: 1690, bottom: poBottom };
      if (top && S.poName) { }
    } else if (vert) {
      var vx = vleft ? 76 : 1004 - VCOL, lvl = String(S.level || "").trim().toUpperCase(), dt = fmtDate(S.date).toUpperCase(), mls = [lvl, dt].filter(Boolean);
      var nH = nameStackV(ctx, S.name, vx, 0, VCOL, false), ml = meet ? meetLinesV(ctx, meet) : [], kH = ml.length ? 44 + (ml.length - 1) * 32 + 20 : 0, sH = (autoScore || ghost) ? (ghost ? 0 : 64) + m.cap + 36 : 0, mH = mls.length ? mls.length * 44 + 4 : 0;
      var totH = kH + nH + 34 + sH + mH, vy = S.vPos === "top" ? 320 : S.vPos === "bottom" ? Math.max(320, 1690 - totH) : Math.max(330, Math.min(1690 - totH, Math.round(960 - totH / 2))), vtop = vy;
      if (ml.length) { ctx.fillStyle = P.acc; ctx.fillRect(vx, vy + 4, 52, 9); ctx.font = "800 24px " + BODY; ctx.fillStyle = WHITE; ml.forEach(function (ln, i) { spaced(ctx, ln, vx, vy + 44 + i * 32, 2.8, "left"); }); vy += kH; }
      ctx.fillStyle = WHITE; vy += 0; nameStackV(ctx, S.name, vx, vy, VCOL, true); vy += nH + 34;
      S.sc.auto = { left: vx - 4, base: vy + ((autoScore && !ghost) ? 64 : 0) + m.cap }; vy += sH;
      ctx.fillStyle = rgba(WHITE, 0.92); ctx.font = "800 27px " + BODY; mls.forEach(function (ln, i) { spaced(ctx, ln, vx, vy + 30 + i * 44, 3, "left"); });
      API.textBox = { pos: vleft ? "left" : "right", top: vtop, bottom: vy + mH, l: vx, r: vx + VCOL };
    } else if (!top) {
      var bb = mid ? 1150 : fy, metaY = bb - 38, sb = meta ? metaY - 62 : bb - 50;
      if (meta) { ctx.fillStyle = rgba(WHITE, 0.92); ctx.font = "800 31px " + BODY; spaced(ctx, meta, L, metaY, 3, "left"); }
      // ghost score (preview only, no score typed yet) has no "EVENT SCORE" line, so drop the name by that line's space
      var nm = drawName(ctx, S.name, autoScore ? sb - blockH - 40 + (ghost ? 62 : 0) : sb - 8, 112, 64, CW, true);
      kicker(nm.top - 34);
      API.textBox = { pos: mid ? "middle" : "bottom", top: meet ? nm.top - 34 - 34 : nm.top, bottom: bb };
      S.sc.auto = { left: L - 4, base: sb };
    } else {
      var ky = 330; if (meet) kicker(ky + 8); else ky = 280;
      var nlim = nameLimit();
      var nm2 = nlim ? drawNameTop(ctx, S.name, ky + 120, nlim) : drawName(ctx, S.name, ky + 120, 112, 64, CW, false);
      // caption top is ~64px above the score baseline minus cap; put it CAP_GAP below the name
      var sb2 = ghost ? nm2.bottom + 50 + m.cap : autoScore ? nm2.bottom + 50 + 64 + m.cap : nm2.bottom + m.cap;
      S.sc.auto = { left: L - 4, base: sb2 };
      if (meta) { ctx.fillStyle = rgba(WHITE, 0.92); ctx.font = "800 31px " + BODY; spaced(ctx, meta, L, (autoScore ? sb2 : nm2.bottom - 4) + 66, 3, "left"); }
      API.textBox = { pos: "top", top: ky - 40, bottom: meta ? (autoScore ? sb2 : nm2.bottom - 4) + 66 + 14 : autoScore ? sb2 + 16 : nm2.bottom + 10 };
    }
    if (ghost) drawScoreItem(ctx, true);
    drawBorder(ctx);
    order().forEach(function (k) { if (k === "t0") { drawScoreItem(ctx, false); return; } if (PO && !isText(k)) return; if (isText(k)) { drawText(ctx, item(k)); return; } var b = S.badges[k]; ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.s, b.s); drawBadge(ctx, k); ctx.restore(); });
    if (preview && HOOK.frameOn && HOOK.frameOn() && S.sel && itemOn(S.sel)) {
      var bx = box(S.sel); ctx.save(); ctx.setLineDash([16, 12]); ctx.lineWidth = 5; ctx.strokeStyle = WHITE; ctx.shadowColor = "rgba(14,40,26,.6)"; ctx.shadowBlur = 8;
      rrect(ctx, bx.l, bx.t, bx.r - bx.l, bx.b - bx.t, 18); ctx.stroke(); ctx.setLineDash([]);
      [[bx.l, bx.t], [bx.r, bx.t], [bx.l, bx.b], [bx.r, bx.b]].forEach(function (pt) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 14, 0, Math.PI * 2); ctx.fillStyle = "#ff4f7b"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = WHITE; ctx.stroke(); });
      ctx.restore();
    }
    ctx.restore();
  }
  function drawBorder(ctx) {
    var c = COMBO[S.borderCombo] || COMBOS[0], C = cols(c);
    if (S.border === "classic") {
      rrect(ctx, 34, 34, W - 68, H - 68, 46); ctx.lineWidth = 10; ctx.strokeStyle = metal(ctx, c.p, 0, 0, W, H); ctx.stroke();
      rrect(ctx, 56, 56, W - 112, H - 112, 30); ctx.lineWidth = 4; ctx.strokeStyle = metal(ctx, c.s, 0, 0, W, H); ctx.stroke();
    } else if (S.border === "bold") {
      var t = 40; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); rrectSub(ctx, t, t, W - 2 * t, H - 2 * t, 40);
      var g = ctx.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, mix(c.p, WHITE, 0.12)); g.addColorStop(0.5, c.p); g.addColorStop(1, mix(c.p, SHADE, 0.25));
      ctx.fillStyle = g; ctx.fill("evenodd"); ctx.restore();
      rrect(ctx, t, t, W - 2 * t, H - 2 * t, 40); ctx.lineWidth = 6; ctx.strokeStyle = metal(ctx, c.s, 0, 0, W, H); ctx.stroke();
      rrect(ctx, 14, 14, W - 28, H - 28, 30); ctx.lineWidth = 2; ctx.strokeStyle = rgba(C.trimText, 0.7); ctx.stroke();
    } else if (S.border === "editorial") {
      ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(c.s === WHITE ? WHITE : mix(c.s, WHITE, 0.2), 0.8); ctx.strokeRect(52, 52, W - 104, H - 104);
      var Lg = 170, th = 14, i0 = 34; ctx.fillStyle = metal(ctx, c.p, 0, 0, W, H);
      [[i0, i0, 1, 1], [W - i0, i0, -1, 1], [i0, H - i0, 1, -1], [W - i0, H - i0, -1, -1]].forEach(function (q) {
        var x = q[0], y = q[1], sx = q[2], sy = q[3];
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx * Lg, y); ctx.lineTo(x + sx * Lg, y + sy * th); ctx.lineTo(x + sx * th, y + sy * th); ctx.lineTo(x + sx * th, y + sy * Lg); ctx.lineTo(x, y + sy * Lg); ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = c.s; [[i0, i0, 1, 1], [W - i0, i0, -1, 1], [i0, H - i0, 1, -1], [W - i0, H - i0, -1, -1]].forEach(function (q) { ctx.fillRect(q[0] + q[2] * (Lg + 14) - (q[2] < 0 ? 10 : 0), q[1] - (q[3] < 0 ? 10 : 0) + q[3] * 2, 10, 10); });
    }
  }
  function isText(k) { return /^t[1-9]\d*$/.test(String(k)); }
  function scoreTxt() { return String(S.score || "").trim(); }
  function scoreMetrics(txt) {
    var sf = SFONT[S.sc.font] || SFONTS[0], f = FONT[sf.key], px = Math.round(SC_BASE * sf.k * S.sc.s);
    mctx.font = fontCss(f, px); var w = mctx.measureText(txt).width;
    var fw = isVert() ? VCOL : 928;
    if (!S.sc.placed && w > fw) { px = Math.floor(px * fw / w); mctx.font = fontCss(f, px); w = mctx.measureText(txt).width; }
    var cap = mctx.measureText("0").actualBoundingBoxAscent || px * 0.72;
    return { f: f, px: px, w: w, cap: cap, txt: txt };
  }
  function scorePos(m) { return S.sc.placed ? { left: S.sc.x - m.w / 2, base: S.sc.y + m.cap / 2 } : { left: S.sc.auto.left, base: S.sc.auto.base }; }
  function scoreColor() { return S.sc.color === "acc" ? cardPal().acc : S.sc.color; }
  function drawScoreItem(ctx, ghost) {
    var txt = ghost ? "9.950" : scoreTxt(); if (!txt) return;
    var m = scoreMetrics(txt), ps = scorePos(m), P = cardPal(), evl = EVENT[S.event] ? EVENT[S.event].label.toUpperCase() + " SCORE" : "SCORE";
    ctx.save(); ctx.globalAlpha = S.sc.a * (ghost ? 0.22 : 1); ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.lineJoin = "round";
    if (!ghost) {
      var cy = ps.base - m.cap - 40; ctx.fillStyle = P.acc; ctx.fillRect(ps.left + 4, cy - 22, 46, 9);
      ctx.fillStyle = WHITE; ctx.font = "800 32px " + BODY; var sz = fitSpaced(ctx, evl, 800, 32, 16, 4.5, Math.max(260, m.w - 66)); ctx.font = "800 " + sz + "px " + BODY;
      if (S.sc.effect === "shadow") { ctx.shadowColor = "rgba(14,40,26,.55)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; }
      spaced(ctx, evl, ps.left + 66, cy, 4.5 * sz / 32, "left"); shadowOff(ctx);
    }
    ctx.font = fontCss(m.f, m.px);
    if (S.sc.effect === "shadow") { ctx.shadowColor = "rgba(14,40,26,.55)"; ctx.shadowBlur = Math.round(m.px * 0.1); ctx.shadowOffsetY = Math.round(m.px * 0.035); }
    ctx.fillStyle = scoreColor(); ctx.fillText(txt, ps.left, ps.base); ctx.restore();
  }
  function scoreDetach() { if (S.sc.placed) return; var m = scoreMetrics(scoreTxt() || "9.950"), ps = scorePos(m); S.sc.x = ps.left + m.w / 2; S.sc.y = ps.base - m.cap / 2; S.sc.placed = true; }
  function item(k) { if (k === "t0") return S.sc; if (isText(k)) { for (var i = 0; i < S.texts.length; i++) if (S.texts[i].id === k) return S.texts[i]; return null; } return S.badges[k] || null; }
  function itemOn(k) { if (k === "t0") return !!scoreTxt(); var it = item(k); return !!it && (isText(k) || it.on); }
  function order() { var on = (scoreTxt() ? ["t0"] : []).concat(BADGES.map(function (b) { return b.key; }).filter(function (k) { return S.badges[k].on && !(S.custom && k === "top100"); })).concat(S.texts.map(function (t) { return t.id; })); if (S.sel && on.indexOf(S.sel) >= 0) { on.splice(on.indexOf(S.sel), 1); on.push(S.sel); } return on; }
  var mctx = document.createElement("canvas").getContext("2d");
  function textLines(t) { var l = String(t.text || "").split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); return l.length ? l : [" "]; }
  function textMetrics(t) { var px = 100 * t.s, f = FONT[t.font] || FONTS[0], lines = textLines(t); mctx.font = fontCss(f, px); var w = 0; lines.forEach(function (l) { w = Math.max(w, mctx.measureText(l).width); }); return { px: px, f: f, lines: lines, w: Math.max(w, px * 0.6), lh: px * 1.12, h: lines.length * px * 1.12 }; }
  function box(k) {
    if (k === "t0") { var m = scoreMetrics(scoreTxt() || "9.950"), ps = scorePos(m); return { l: ps.left - 14, r: ps.left + m.w + 14, t: ps.base - m.cap - 84, b: ps.base + 24 }; }
    if (isText(k)) { var t = item(k), m = textMetrics(t), pad = 14; return { l: t.x - m.w / 2 - pad, r: t.x + m.w / 2 + pad, t: t.y - m.h / 2 - pad, b: t.y + m.h / 2 + pad }; }
    var b = S.badges[k], d = DESIGN[b.design], hw = d.w * b.s / 2, hh = d.h * b.s / 2; return { l: b.x - hw, r: b.x + hw, t: b.y - hh, b: b.y + hh };
  }
  function drawText(ctx, t) {
    var m = textMetrics(t); ctx.save(); ctx.font = fontCss(m.f, m.px); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    var dark = "#123d27", oc = contrast(t.color, WHITE) >= 3 ? WHITE : dark; if (t.color === WHITE || contrast(t.color, dark) >= 4.5) oc = dark;
    m.lines.forEach(function (l, i) {
      var y = t.y - m.h / 2 + m.lh * (i + 0.5);
      if (t.effect === "shadow" || t.effect === "both") { ctx.shadowColor = "rgba(14,40,26,.7)"; ctx.shadowBlur = m.px * 0.18; ctx.shadowOffsetY = m.px * 0.05; }
      if (t.effect === "outline" || t.effect === "both") { ctx.lineWidth = Math.max(4, m.px * 0.09); ctx.strokeStyle = oc; ctx.strokeText(l, t.x, y); shadowOff(ctx); }
      ctx.fillStyle = t.color; ctx.fillText(l, t.x, y); shadowOff(ctx);
    });
    ctx.restore();
  }
  function hit(x, y, pad) { var o = order(), inScore = !!(HOOK.stepKey && HOOK.stepKey() === "score"); for (var i = o.length - 1; i >= 0; i--) { if (o[i] === "t0" && !inScore) continue; var bx = box(o[i]); if (x >= bx.l - pad && x <= bx.r + pad && y >= bx.t - pad && y <= bx.b + pad) return o[i]; } return null; }
  function clampBadge(b) { var tx = b && b.id && isText(b.id); if (!tx) { b.placed = true; b.auto = false; } b.s = Math.max(tx ? TMIN : MIN_S, Math.min(tx ? TMAX : MAX_S, b.s)); b.x = Math.max(40, Math.min(W - 40, b.x)); b.y = Math.max(40, Math.min(H - 40, b.y)); }

  // ---------- UI ----------
  function seg(host, items, cur, onPick, cls) {
    host.innerHTML = "";
    items.forEach(function (it) {
      var b = el("button", cls || ""); b.type = "button"; b.setAttribute("aria-pressed", String(it.key === cur));
      b.innerHTML = "<span>" + it.name + "</span>" + (it.sub ? "<em>" + it.sub + "</em>" : "");
      b.addEventListener("click", function () { onPick(it.key); }); host.appendChild(b);
    });
  }
  function swatches(host, cur, onPick) {
    host.innerHTML = "";
    COMBOS.forEach(function (c) {
      var b = el("button", "sw"); b.type = "button"; b.title = c.name; b.setAttribute("aria-label", c.name); b.setAttribute("aria-pressed", String(c.key === cur));
      b.style.background = "linear-gradient(135deg," + c.p + " 0 50%," + c.s + " 50% 100%)";
      b.addEventListener("click", function () { onPick(c.key); }); host.appendChild(b);
    });
  }
  function schoolSelect(sel, onPick) {
    sel.innerHTML = '<option value="">Match my college…</option>';
    SCHOOLS.forEach(function (s) { var o = el("option", null, s[0]); o.value = s[1]; sel.appendChild(o); });
    sel.addEventListener("change", function () { if (sel.value) { onPick(sel.value); } });
  }
  function thumb(key, design, combo) {
    var c = document.createElement("canvas"), d = DESIGN[design], k = Math.min(150 / d.w, 150 / d.h) * 0.92; c.width = 150; c.height = 150;
    var x = c.getContext("2d"), saved = S.badges[key].design, savedC = S.badges[key].combo;
    S.badges[key].design = design; S.badges[key].combo = combo;
    x.translate(75, 75); x.scale(k, k); drawBadge(x, key);
    S.badges[key].design = saved; S.badges[key].combo = savedC; return c;
  }
  function select(k) { if (S.sel === k) return; S.sel = k; buildBadgeUI(); buildTextUI(); render(); }
  function syncSize() {
    if (S.sel === "t0") { $("sc-sel-bar").hidden = true; return; }
    var b = item(S.sel), on = itemOn(S.sel), bar = $("sc-sel-bar"), tx = isText(S.sel);
    bar.hidden = !on || tx; if (!on) return;
    $("sc-sel-name").textContent = tx ? "Text: " + (textLines(b)[0] || "").slice(0, 18) : BADGE[S.sel].name;
    $("sc-sel-size-lbl").textContent = tx ? "Text size" : "Badge size";
    $("sc-size-range").min = String(tx ? TMIN * 100 : MIN_S * 100); $("sc-size-range").max = String(tx ? TMAX * 100 : MAX_S * 100);
    $("sc-size-range").setAttribute("aria-label", tx ? "Text size" : "Badge size");
    $("sc-size-hide").textContent = tx ? "Delete text" : "Remove badge"; $("sc-size-reset").textContent = tx ? "Reset text" : "Reset badge";
    var pct = Math.round(b.s / (tx ? 1 : 0.8) * 100);
    $("sc-size-range").value = String(Math.round(b.s * 100)); $("sc-size-val").textContent = pct + "%";
    if (tx && $("sc-text-size")) { $("sc-text-size").value = String(Math.round(b.s * 100)); $("sc-text-size-val").textContent = pct + "%"; }
  }
  function syncZoomUI() { }
  function buildBadgeUI() {
    var host = $("sc-badge-toggles"); host.innerHTML = "";
    BADGES.forEach(function (bd) {
      if (S.custom && bd.key === "top100") return; // custom (unranked) gymnasts: no national ranking badge
      var b = S.badges[bd.key], chip = el("button", "bchip" + (b.on ? " on" : "") + (b.on && S.sel === bd.key ? " is-sel" : "")); chip.type = "button";
      chip.innerHTML = "<span>" + bd.name + "</span><em>" + (b.on ? "\u2713 On" : "+ Add") + "</em>";
      chip.setAttribute("aria-pressed", String(b.on)); chip.setAttribute("data-badge", bd.key);
      chip.setAttribute("aria-label", bd.name + " badge: " + (b.on ? "on, tap to remove" : "off, tap to add"));
      chip.addEventListener("click", function () { toggleBadge(bd.key); });
      host.appendChild(chip);
    });
    var onKeys = BADGES.filter(function (x) { return S.badges[x.key].on; }), ep = $("sc-edit-pills");
    ep.innerHTML = ""; $("sc-editing").hidden = onKeys.length < 2;
    onKeys.forEach(function (x) { var pb = el("button", "epill", x.name); pb.type = "button"; pb.setAttribute("aria-pressed", String(S.sel === x.key)); pb.addEventListener("click", function () { S.sel = x.key; buildBadgeUI(); render(); }); ep.appendChild(pb); });
    if (S.sel && !isText(S.sel) && S.sel !== "t0") lastBadge = S.sel; if (!lastBadge || !BADGE[lastBadge]) lastBadge = "top100"; var k = lastBadge, b = S.badges[k];
    $("sc-edit-title").textContent = BADGE[k].name + (b.on ? "" : " (off)");
    $("sc-badge-hint").textContent = b.on ? "Drag it on the card, pinch to resize. Tap the chip again or Remove to take it off." : "Tap " + BADGE[k].name + " above to add it.";
    var dh = $("sc-design-pick"); dh.innerHTML = "";
    if (SUBS.badge === "design") DESIGNS.forEach(function (d) {
      var btn = el("button", "dp"); btn.type = "button"; btn.setAttribute("aria-pressed", String(b.design === d.key));
      btn.appendChild(thumb(k, d.key, b.combo)); btn.appendChild(el("span", null, d.name)); btn.appendChild(el("em", null, d.sub));
      btn.addEventListener("click", function () { b.design = d.key; if (!b.on) { b.on = true; b.placed = true; b.auto = true; placeDefaults(); S.sel = k; } buildBadgeUI(); render(); }); dh.appendChild(btn);
    });
    if (SUBS.badge === "color") swatches($("sc-badge-swatches"), b.combo, function (key) { b.combo = key; buildBadgeUI(); render(); });
    $("sc-badge-combo-name").textContent = (COMBO[b.combo] || {}).name || "";
    $("sc-badge-sub").value = b.sub; $("sc-badge-sub").placeholder = autoSub(k); $("sc-badge-showsub").checked = b.showSub;
    $("sc-sub-label").textContent = k === "top100" ? "Subline (e.g. National · Level 10 · Beam)" : "Subline";
    syncSize();
  }
  function buildBorderUI() {
    seg($("sc-border-pick"), BORDERS, S.border, function (k) { S.border = k; buildBorderUI(); render(); }, "segb");
  }
  function buildEventUI() { seg($("sc-event-pick"), EVENTS.map(function (e) { return { key: e.k, name: e.label }; }), S.event, function (k) { S.event = k; buildEventUI(); buildBadgeUI(); suggest(); render(); }, "sege"); }
  var lastBadge = "top100";
  // Top layout: badges that are still at their default spot sit higher, in the empty top-right photo area, clear of the score.
  // Top layout default badge spots. Slot 0: top-right photo area, at 75% of the normal size, with the name kept to its left.
  // Slots 1-3: lower photo area (below the text block), so extra default badges never stack on the same spot.
  var TOP_S = 0.6, TOP_SPOTS = [[856, 335], [826, 1080], [262, 1080], [544, 1430]];
  function isDefaultSpot(k) { var b = S.badges[k]; return !!b.auto; }
  var MID_SPOTS = [[856, 335], [830, 1400], [250, 1400], [540, 1470]], V_SPOTS = [[810, 430], [560, 430], [810, 1500], [560, 1500]];
  function vSpotsNow() { return S.vPos === "top" ? [[810, 420], [560, 420], [810, 970], [560, 970]] : S.vPos === "bottom" ? [[810, 960], [560, 960], [810, 430], [560, 430]] : V_SPOTS; }
  function vSpot(i) { var q = vSpotsNow()[Math.min(i, V_SPOTS.length - 1)]; return S.vSide === "right" ? [W - q[0], q[1]] : q; }
  function defaultSpot(k) { var bd = BADGE[k]; return isVert() ? vSpot(0) : isTopPos() ? TOP_SPOTS[0] : bd.slot; }
  function placeDefaults() {
    // Slot = order among all badges that are on, so a badge the user dragged away keeps its slot reserved
    // and the other default badges stay put; Reset then returns it to its own slot without stacking.
    var top = isTopPos(), vt = isVert(), md = !vt && S.textPos === "middle" && !S.photoOnly, i = 0;
    BADGES.forEach(function (bd) {
      var b = S.badges[bd.key]; if (!b.on) return;
      if (!b.auto) { b.slotIdx = -1; i++; return; }
      if (S.ext) { var ep = extSpot(i); b.x = ep[0]; b.y = ep[1]; b.slotIdx = i; if (!b.sUser) b.s = TOP_S; i++; }
      else if (vt) { var vp = vSpot(i); b.x = vp[0]; b.y = vp[1]; b.slotIdx = i; if (!b.sUser) b.s = TOP_S; i++; }
      else if (md) { var mp = MID_SPOTS[Math.min(i, MID_SPOTS.length - 1)]; b.x = mp[0]; b.y = mp[1]; b.slotIdx = i; if (!b.sUser) b.s = TOP_S; i++; }
      else if (top) { var p = TOP_SPOTS[Math.min(i, TOP_SPOTS.length - 1)]; b.x = p[0]; b.y = p[1]; if (i === 0 && b.design === "banner") b.x = p[0] - 18; b.slotIdx = i; if (!b.sUser) b.s = TOP_S; i++; }
      else { b.x = bd.slot[0]; b.y = bd.slot[1]; b.slotIdx = -1; if (!b.sUser) b.s = 0.8; }
    });
  }
  function toggleBadge(k) {
    var b = S.badges[k], bd = BADGE[k];
    if (!b.on) { b.on = true; if (!b.placed) { b.placed = true; b.auto = true; } placeDefaults(); S.sel = k; } else { b.on = false; if (S.sel === k) { var next = BADGES.filter(function (x) { return S.badges[x.key].on; })[0]; S.sel = next ? next.key : k; } placeDefaults(); }
   
    buildBadgeUI(); render();
  }
  API.toggleBadge = toggleBadge; API.box = box;
  function buildTextUI() {
    var host = $("sc-text-list"); host.innerHTML = "";
    S.texts.forEach(function (t, i) {
      var row = el("div", "bt" + (S.sel === t.id ? " is-sel" : ""));
      var lab = el("button", "tl-name", (i + 1) + ". " + (textLines(t)[0] || "Text").slice(0, 22)); lab.type = "button";
      lab.addEventListener("click", function () { S.sel = t.id; buildTextUI(); buildBadgeUI(); render(); });
      var del = el("button", "bt-del", "Delete"); del.type = "button"; del.setAttribute("aria-label", "Delete text " + (i + 1));
      del.addEventListener("click", function () { deleteText(t.id); });
      row.appendChild(lab); row.appendChild(del); host.appendChild(row);
    });
    $("sc-text-empty").hidden = S.texts.length > 0;
    $("sc-text-add").disabled = S.texts.length >= MAX_TEXTS;
    $("sc-text-add").textContent = S.texts.length >= MAX_TEXTS ? "Max 6" : "+ Add Text";
    var t = isText(S.sel) ? item(S.sel) : null, ed = $("sc-text-editor"); ed.hidden = !t; if (!t) return;
    if (document.activeElement !== $("sc-text-input")) $("sc-text-input").value = t.text;
    var fh = $("sc-font-pick"); fh.innerHTML = "";
    FONTS.forEach(function (f) { var b = el("button", "fp", f.name); b.type = "button"; b.style.fontFamily = f.fam + ", sans-serif"; b.style.fontWeight = String(f.w); b.setAttribute("aria-pressed", String(t.font === f.key)); b.addEventListener("click", function () { t.font = f.key; buildTextUI(); render(); }); fh.appendChild(b); });
    var ch = $("sc-text-colors"); ch.innerHTML = "";
    TCOLORS.forEach(function (c) { var b = el("button", "sw sw1"); b.type = "button"; b.style.background = c; b.title = c; b.setAttribute("aria-label", "Text color " + c); b.setAttribute("aria-pressed", String(t.color === c)); b.addEventListener("click", function () { t.color = c; buildTextUI(); render(); }); ch.appendChild(b); });
    seg($("sc-text-effect"), EFFECTS, t.effect, function (k) { t.effect = k; buildTextUI(); render(); }, "sege");
    syncSize();
  }
  function addText() { if (S.texts.length >= MAX_TEXTS) return; setSub("text", "text"); var t = newText(S.texts.length ? "Your text" : "So proud of you!"); S.texts.push(t); S.sel = t.id; buildTextUI(); buildBadgeUI(); render(); setTimeout(function () { try { $("sc-text-input").focus(); $("sc-text-input").select(); } catch (e) { } }, 30); }
  function deleteText(id) { S.texts = S.texts.filter(function (t) { return t.id !== id; }); if (S.sel === id) S.sel = S.texts.length ? S.texts[S.texts.length - 1].id : lastBadge; buildTextUI(); buildBadgeUI(); render(); }
  API.addText = function (o) { var t = newText(); for (var k in o) t[k] = o[k]; S.texts.push(t); S.sel = t.id; buildAll(); render(); return t.id; };
  function buildAll() { buildEventUI(); buildBadgeUI(); buildBorderUI(); buildTextUI(); buildScoreUI(); syncZoomUI(); }
  function suggest() {
    var v = parseFloat(S.score), t = "";
    if (S.event === "AA" && v >= 39 && !S.badges.club39.on) t = "39.0+ all-around! Turn on the 39.0 Club badge?";
    else if (S.event === "AA" && v >= 38 && v < 39 && !S.badges.club38.on) t = "38.0+ all-around! Turn on the 38.0 Club badge?";
    else if (S.event !== "AA" && v === 10 && !S.badges.perfect10.on) t = "A perfect 10! Turn on the Perfect 10 badge?";
    $("sc-suggest").textContent = t; $("sc-suggest").hidden = !t;
  }

  // ---------- score overlay form (Font / Style tabs) ----------
  function buildScoreUI() {
    var fh = $("sc-score-fonts"); fh.innerHTML = "";
    SFONTS.forEach(function (sf) {
      var f = FONT[sf.key], b = el("button", "fp", sf.name); b.type = "button"; b.style.fontFamily = f.fam + ", sans-serif"; b.style.fontWeight = String(f.w);
      b.setAttribute("aria-pressed", String(S.sc.font === sf.key)); b.addEventListener("click", function () { S.sc.font = sf.key; buildScoreUI(); render(); }); fh.appendChild(b);
    });
    var ch = $("sc-score-colors"); ch.innerHTML = "";
    SCOLORS.forEach(function (c) {
      if (c.key === "acc" && SCOLORS.some(function (o) { return o.key !== "acc" && o.key.toLowerCase() === cardPal().acc.toLowerCase(); })) return;
      var b = el("button", "sw sw1"); b.type = "button"; b.style.background = c.key === "acc" ? cardPal().acc : c.key; b.title = c.name; b.setAttribute("aria-label", "Score color " + c.name);
      b.setAttribute("aria-pressed", String(S.sc.color === c.key)); b.addEventListener("click", function () { S.sc.color = c.key; buildScoreUI(); render(); }); ch.appendChild(b);
    });
    $("sc-score-shadow").checked = S.sc.effect === "shadow";
    syncScoreUI();
  }
  function syncScoreUI() {
    var a = Math.round(S.sc.a * 100), z = Math.round(S.sc.s * 100);
    $("sc-score-alpha").value = String(a); $("sc-score-alpha-val").textContent = a + "%";
    $("sc-score-size").value = String(z); $("sc-score-size-val").textContent = z + "%";
    $("sc-score-auto").hidden = !S.sc.placed;
  }

  function note(t) { if (HOOK.note) HOOK.note(t); }
  var SUBS = { score: "score", badge: "size", text: "size" };
  function setSub(group, name) {
    var was = SUBS[group]; SUBS[group] = name;
    var rebuild = group === "badge" && was !== name && (name === "design" || name === "color") && HOOK.stepKey && HOOK.stepKey() === "badges";
    Array.prototype.forEach.call(document.querySelectorAll('[data-subgroup="' + group + '"]'), function (n) {
      if (n.classList.contains("sub")) n.hidden = n.getAttribute("data-sub") !== name;
      else Array.prototype.forEach.call(n.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-sub") === name)); });
    });
    if (rebuild) buildBadgeUI();
  }

  // ---------- wiring (Pro Story Studio DOM, ids prefixed sc-) ----------
  function jumpFor(k) {
    if (k === "t0") { if (SUBS.score !== "font" && SUBS.score !== "style") setSub("score", "style"); return; }
    setSub(isText(k) ? "text" : "badge", "size");
  }
  API.S = S; API.W = W; API.H = H; API.BADGES = BADGES; API.COMBOS = COMBOS; API.FONTS = FONTS; API.isText = isText; API.item = item; API.itemOn = itemOn; API.box = box;
  API.drawCard = drawCard; API.drawBadge = drawBadge; API.afterDraw = function () { syncSize(); };
  API.hit = function (x, y, pad) { return hit(x, y, pad); };
  API.pick = function (k) { S.sel = k; buildBadgeUI(); buildTextUI(); jumpFor(k); render(); };
  API.moveBy = function (k, dx, dy) { if (k === "t0") { scoreDetach(); S.sc.x = Math.max(120, Math.min(W - 120, S.sc.x + dx)); S.sc.y = Math.max(160, Math.min(H - 160, S.sc.y + dy)); syncScoreUI(); return; } var b = item(k); if (!b) return; b.x += dx; b.y += dy; clampBadge(b); };
  API.scaleBy = function (k, r) { if (k === "t0") { S.sc.s = Math.max(SC_MIN, Math.min(SC_MAX, S.sc.s * r)); syncScoreUI(); return; } var b = item(k); if (!b) return; b.s *= r; clampBadge(b); };
  API.setLogo = function (img) { LOGO = img; };
  API.setTheme = function (c) { COMBO.theme = { key: "theme", name: c.name || "Card colors", p: c.p, s: c.s, group: c.group || "" }; if (S.borderCombo === "theme" || !COMBO[S.borderCombo]) S.borderCombo = "theme"; };
  API.setAthlete = function (name, level) {
    S.name = name || ""; var lv = $("sc-level"), keep = S.level;
    lv.innerHTML = ""; [level, ""].forEach(function (v) { var o = el("option", null, v || "Hide level"); o.value = v; lv.appendChild(o); });
    S.level = keep === "" && API._levelTouched ? "" : (level || ""); lv.value = S.level; $("sc-name").textContent = S.name || "Your gymnast";
    buildBadgeUI(); suggest();
  };
  API.refresh = function (stepKey) { if (stepKey === "score") { buildScoreUI(); API.loadFonts(); } if (stepKey === "badges") buildBadgeUI(); else if (stepKey === "text") buildTextUI(); else if (stepKey === "colors") buildBorderUI(); else if (stepKey === "score") buildEventUI(); };
  API.addText = function (o) { var t = newText(); for (var k in o) t[k] = o[k]; S.texts.push(t); S.sel = t.id; buildAll(); render(); return t.id; };
  API.toggleBadge = function (k) { toggleBadge(k); };
  // Star Card / Meet Score badges: default spots per Direction + Placement (open photo area, clear of the info panel, crest / Top 100 row and footer pill)
  var EXT_SPOTS = {
    "h-bottom": [[826, 660], [254, 660], [826, 990], [254, 990]],
    "h-top": [[826, 1110], [254, 1110], [826, 1420], [254, 1420]],
    "h-middle": [[826, 330], [254, 330], [826, 1450], [254, 1450]],
    "v-left-middle": [[720, 480], [720, 800], [720, 1120], [720, 1440]],
    "v-right-middle": [[360, 480], [360, 800], [360, 1120], [360, 1440]],
    "v-left-top": [[720, 470], [720, 790], [720, 1110], [720, 1430]],
    "v-right-top": [[360, 470], [360, 790], [360, 1110], [360, 1430]],
    "v-left-bottom": [[720, 450], [720, 770], [720, 1090], [540, 450]],
    "v-right-bottom": [[360, 450], [360, 770], [360, 1090], [540, 450]]
  };
  function extSpot(i) { var pc = isVert() ? "v-" + (S.vSide === "right" ? "right" : "left") + "-" + (S.vPos === "top" || S.vPos === "bottom" ? S.vPos : "middle") : "h-" + (S.textPos === "top" || S.textPos === "middle" ? S.textPos : "bottom"); var L = EXT_SPOTS[pc]; return L[Math.min(i, L.length - 1)]; }
  API.setExt = function (on) { on = !!on; if (S.ext !== on) { S.ext = on; placeDefaults(); } };
  API.clearBadges = function () { BADGES.forEach(function (bd) { S.badges[bd.key] = { on: false, design: "seal", combo: "d1", x: bd.slot[0], y: bd.slot[1], s: 0.8, sub: "", showSub: true }; }); S.sel = null; buildBadgeUI(); };
  API.badgeBoxes = function () { return BADGES.filter(function (bd) { return S.badges[bd.key].on; }).map(function (bd) { var b = box(bd.key); return { id: "badge:" + bd.key, l: b.l, t: b.t, r: b.r, b: b.b }; }); };
  API.setPlace = function (orient, place, vpos) { var vp = vpos === "top" || vpos === "bottom" ? vpos : "middle"; if (S.vPos !== vp) { S.vPos = vp; placeDefaults(); } var o = orient === "v" ? "v" : "h", ch = false; if (S.orient !== o) { S.orient = o; ch = true; } if (o === "v") { var v = place === "right" ? "right" : "left"; if (S.vSide !== v) { S.vSide = v; ch = true; } } else { var t = place === "top" || place === "middle" ? place : "bottom"; if (S.textPos !== t) { S.textPos = t; ch = true; } } if (ch) placeDefaults(); };
  API.setPhotoOnly = function (on, showName) { S.photoOnly = !!on; S.poName = !!showName; if (S.photoOnly && S.sel && !isText(S.sel) && S.sel !== "t0") S.sel = null; render(); };
  API.setCustom = function (on) {
    S.custom = !!on;
    if (S.custom) { S.badges.top100.on = false; if (S.sel === "top100") S.sel = "perfect10"; }
    if (API.ready) buildBadgeUI(); render();
  };
  var fontsAsked = false;
  API.loadFonts = function () {
    if (fontsAsked || !document.fonts || !document.fonts.load) return; fontsAsked = true;
    FONTS.forEach(function (f) { document.fonts.load(fontCss(f, 60), "Abc 123").then(function () { render(); }).catch(function () { }); });
  };
  API.init = function () {
    if (API.ready) return; API.ready = true;
    $("sc-score").value = S.score; $("sc-meet").value = S.meet; $("sc-date").value = S.date;
    $("sc-score").addEventListener("input", function () { this.value = this.value.replace(/[^0-9.]/g, "").slice(0, 6); S.score = this.value; suggest(); render(); });
    $("sc-meet").addEventListener("input", function () { S.meet = this.value; render(); });
    $("sc-date").addEventListener("input", function () { S.date = this.value; render(); });
    $("sc-level").addEventListener("change", function () { S.level = this.value; API._levelTouched = true; buildBadgeUI(); render(); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-sc-pos]"), function (b) {
      b.addEventListener("click", function () { S.textPos = b.getAttribute("data-sc-pos"); placeDefaults(); Array.prototype.forEach.call(document.querySelectorAll("[data-sc-pos]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); }); render(); });
    });
    $("sc-score-alpha").addEventListener("input", function () { S.sc.a = Math.max(SC_AMIN, Math.min(1, +this.value / 100)); syncScoreUI(); render(); });
    function scz(fn) { return function () { fn.call(this); S.sc.s = Math.max(SC_MIN, Math.min(SC_MAX, S.sc.s)); syncScoreUI(); render(); }; }
    $("sc-score-size").addEventListener("input", scz(function () { S.sc.s = +this.value / 100; }));
    $("sc-score-minus").addEventListener("click", scz(function () { S.sc.s /= 1.1; }));
    $("sc-score-plus").addEventListener("click", scz(function () { S.sc.s *= 1.1; }));
    $("sc-score-shadow").addEventListener("change", function () { S.sc.effect = this.checked ? "shadow" : "none"; render(); });
    $("sc-score-auto").addEventListener("click", function () { S.sc.placed = false; syncScoreUI(); render(); });
    $("sc-badge-sub").addEventListener("input", function () { S.badges[lastBadge].sub = this.value; render(); });
    $("sc-badge-showsub").addEventListener("change", function () { S.badges[lastBadge].showSub = this.checked; render(); });
    $("sc-badge-all").addEventListener("click", function () { var c = S.badges[lastBadge].combo; BADGES.forEach(function (b) { S.badges[b.key].combo = c; }); note("Applied " + (COMBO[c] || {}).name + " to all badges."); render(); });
    $("sc-badge-match-border").addEventListener("click", function () { S.badges[lastBadge].combo = "theme"; buildBadgeUI(); render(); });
    schoolSelect($("sc-badge-school"), function (k) { S.badges[lastBadge].combo = k; buildBadgeUI(); render(); });
    function sz(fn) { return function () { var b = item(S.sel); if (!b) return; fn.call(this, b); clampBadge(b); syncSize(); render(); }; }
    $("sc-size-range").addEventListener("input", sz(function (b) { b.s = +this.value / 100; if (!isText(S.sel)) b.sUser = true; }));
    $("sc-size-minus").addEventListener("click", sz(function (b) { b.s /= 1.1; if (!isText(S.sel)) b.sUser = true; }));
    $("sc-size-plus").addEventListener("click", sz(function (b) { b.s *= 1.1; if (!isText(S.sel)) b.sUser = true; }));
    $("sc-text-size").addEventListener("input", sz(function (b) { b.s = +this.value / 100; }));
    $("sc-text-minus").addEventListener("click", sz(function (b) { b.s /= 1.1; }));
    $("sc-text-plus").addEventListener("click", sz(function (b) { b.s *= 1.1; }));
    $("sc-size-reset").addEventListener("click", function () { var rb = item(S.sel), wasBadge = rb && !isText(S.sel); sz(function (b) { if (isText(S.sel)) { b.s = 1; b.x = W / 2; b.y = 860; } else { b.sUser = false; b.auto = true; b.s = 0.8; placeDefaults(); } })();
      // clampBadge (called by sz) marks a badge as user-moved; a reset badge is back at its default, so restore that after it.
      if (wasBadge) { rb.auto = true; placeDefaults(); render(); }
    });
    $("sc-size-hide").addEventListener("click", function () { if (isText(S.sel)) deleteText(S.sel); else { S.badges[S.sel].on = false; buildBadgeUI(); render(); } });
    $("sc-text-add").addEventListener("click", function () { API.loadFonts(); addText(); });
    $("sc-text-delete").addEventListener("click", function () { if (isText(S.sel)) deleteText(S.sel); });
    $("sc-text-input").addEventListener("input", function () { var t = item(S.sel); if (!t || !isText(S.sel)) return; t.text = this.value.slice(0, 80); var rows = $("sc-text-list").querySelectorAll(".tl-name"), i = S.texts.indexOf(t); if (rows[i]) rows[i].textContent = (i + 1) + ". " + (textLines(t)[0] || "Text").slice(0, 22); syncSize(); render(); });
    Array.prototype.forEach.call(document.querySelectorAll(".sc-subtabs"), function (tabs) {
      var g = tabs.getAttribute("data-subgroup");
      Array.prototype.forEach.call(tabs.querySelectorAll("button"), function (b) { b.addEventListener("click", function () { setSub(g, b.getAttribute("data-sub")); }); });
    });
    setSub("score", "score"); setSub("badge", "size"); setSub("text", "size");
    buildAll(); suggest();
  };
})();
