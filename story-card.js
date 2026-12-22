/* National Gymnastics Rankings: athlete Instagram Story card (Dec 12, 2026).
   Click a gymnast's name in the rankings to open a 1080x1920 National Rankings story card drawn on a canvas,
   with "Share to IG Story" (native share sheet) and "Save Image" buttons. Shows only name, level, the public
   C / S status (never a school), and the All-Around and event ranks and stars.
   Dec 16, 2026 (approved by Zachary): Adds her gym under her name, drops the "Updated" line
   and the small @d1gymrecruits handle, and centers the nationalgymnasticsrankings.com pill.
   Dec 21, 2026: Two free cards the gymnast can toggle — Star Card (rank + stars) and PB Card
   (personal bests). PRO example drawing below is unchanged. */
(function () {
  var W = 1080, H = 1920;
  var PINK = "#ff4f7b", GREEN = "#2e9e5b", DEEP = "#1f5c3a", DEEP2 = "#236b43";
  var PINK_TINT = "#fff0f4", MINT = "#edf8f1", PINK_LINE = "#f6c4d1", MINT_LINE = "#bfe3cd";
  var CREAM = "#fff7f4", INK = "#123d28", LIME = "#d9f6e4", HOT = "#ff2f6d";
  var DISPLAY = '"Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
  var BODY = '"DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var STAR_PTS = [[12, 1.8], [14.94, 8.26], [21.82, 9.27], [16.86, 14.06], [18.04, 20.91], [12, 17.7], [5.96, 20.91], [7.14, 14.06], [2.18, 9.27], [9.06, 8.26]];
  var LEVEL_WORDS = { sr: "SENIOR ELITE", jr: "JUNIOR ELITE", h1314: "HOPES 13\u201314", h1112: "HOPES 11\u201312", "10": "LEVEL 10", "9": "LEVEL 9", "8": "LEVEL 8", "7": "LEVEL 7", "6": "LEVEL 6", "5": "LEVEL 5", "4": "LEVEL 4", "3": "LEVEL 3" };
  var EVENT_KEY = { aa: "aa", vault: "vt", bars: "ub", beam: "bb", floor: "fx" };
  var EVENT_SHORT = { aa: "AA", vault: "VT", bars: "UB", beam: "BB", floor: "FX" };
  var PB_KEYS = { Vault: "vt", Bars: "ub", Beam: "bb", Floor: "fx", "All-Around": "aa" };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  var logoPromise = null;
  function loadLogo() {
    if (!logoPromise) {
      logoPromise = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = "/logo-shield.png";
      });
    }
    return logoPromise;
  }

  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var jobs = [
      document.fonts.load('800 100px "Bricolage Grotesque"', "D1 #0123456789"),
      document.fonts.load('800 120px "Bricolage Grotesque"', "D1 #0123456789"),
      document.fonts.load('500 30px "DM Sans"', "Top 1% of ranked"),
      document.fonts.load('700 30px "DM Sans"', "NATIONAL RANKINGS"),
      document.fonts.load('800 30px "DM Sans"', "NATIONAL RANKINGS PERSONAL BEST")
    ];
    return Promise.all(jobs).then(function () { return document.fonts.ready; }).catch(function () {});
  }

  function starNumber(stars) {
    if (stars === "NR" || stars == null || stars === "") return null;
    var n = Math.round(Number(stars) * 2) / 2;
    if (!isFinite(n) || n <= 0) return null;
    return Math.min(5, n);
  }

  function starWord(stars) {
    var n = starNumber(stars);
    if (n === null) return "not ranked";
    return n + (n === 1 ? " star" : " stars");
  }

  function formatDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!m || !MONTHS[Number(m[2]) - 1]) return String(value || "");
    return MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function seasonLabel(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    var now = new Date();
    var y = m ? Number(m[1]) : now.getFullYear();
    var mo = m ? Number(m[2]) : now.getMonth() + 1;
    var start = mo >= 8 ? y : y - 1;
    return start + "\u2013" + String(start + 1).slice(2);
  }

  // Top X%: honest share of the board, rounded up. Shown only inside the Top 10% (pct <= 10).
  function topPercent(rank, total) {
    if (!rank || !total || rank > total) return null;
    var pct = rank / total * 100;
    if (pct > 10) return null;
    if (pct <= 1) return "Top 1%";
    if (pct < 10) return "Top " + (Math.ceil(pct * 10) / 10).toString().replace(/\.0$/, "") + "%";
    return "Top " + Math.ceil(pct) + "%";
  }

  function fmtInt(n) { return Number(n).toLocaleString("en-US"); }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // Manual letter spacing so it renders the same in every browser.
  function spacedWidth(ctx, text, sp) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + (i < text.length - 1 ? sp : 0);
    return w;
  }
  function spaced(ctx, text, x, y, sp, align) {
    var w = spacedWidth(ctx, text, sp);
    var cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    ctx.textAlign = "left";
    for (var i = 0; i < text.length; i++) {
      ctx.fillText(text[i], cx, y);
      cx += ctx.measureText(text[i]).width + sp;
    }
    return w;
  }

  function fitFont(ctx, text, weight, family, max, min, maxWidth) {
    var size = max;
    for (; size > min; size -= 2) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxWidth) return size;
    }
    ctx.font = weight + " " + min + "px " + family;
    return min;
  }

  function pill(ctx, text, x, y, h, opts) {
    ctx.font = "800 " + opts.size + "px " + BODY;
    var tw = spacedWidth(ctx, text, opts.sp);
    var w = Math.round(tw + opts.padX * 2);
    if (opts.align === "center") x = Math.round(x - w / 2);
    rrect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = opts.fill; ctx.fill();
    if (opts.stroke) { ctx.lineWidth = opts.lw || 3; ctx.strokeStyle = opts.stroke; ctx.stroke(); }
    ctx.fillStyle = opts.color;
    ctx.textBaseline = "alphabetic";
    if (opts.align === "center") { spaced(ctx, text, x + w / 2, y + h / 2 + opts.size * 0.35, opts.sp, "center"); return w; }
    spaced(ctx, text, x + opts.padX, y + h / 2 + opts.size * 0.35, opts.sp, "left");
    return w;
  }

  function starPath(ctx, x, y, size) {
    var k = size / 24;
    ctx.beginPath();
    for (var i = 0; i < STAR_PTS.length; i++) {
      var px = x + STAR_PTS[i][0] * k, py = y + STAR_PTS[i][1] * k;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // Five vector stars: full, half (left half filled) and empty (outline only).
  function stars(ctx, x, y, size, gap, value) {
    var n = starNumber(value);
    for (var i = 1; i <= 5; i++) {
      var sx = x + (i - 1) * (size + gap);
      starPath(ctx, sx, y, size);
      ctx.fillStyle = "#ffffff"; ctx.fill();
      var fill = n !== null && n >= i ? "full" : (n !== null && n >= i - 0.5 ? "half" : "none");
      if (fill !== "none") {
        ctx.save();
        starPath(ctx, sx, y, size); ctx.clip();
        ctx.fillStyle = PINK;
        ctx.fillRect(sx, y, fill === "full" ? size : size * 0.5, size);
        ctx.restore();
      }
      starPath(ctx, sx, y, size);
      ctx.lineWidth = Math.max(2, size * 0.075); ctx.lineJoin = "round"; ctx.strokeStyle = PINK; ctx.stroke();
    }
    return 5 * size + 4 * gap;
  }

  function parallelogram(ctx, x, y, w, h, skew) {
    ctx.beginPath();
    ctx.moveTo(x + skew, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - skew, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  }

  function pbScore(profile, key) {
    var rec = profile && profile.pb;
    if (!rec || !key) return null;
    var raw = rec[key];
    if (raw == null) return null;
    var n = Number(Array.isArray(raw) ? raw[0] : raw);
    if (!isFinite(n) || n <= 0) return null;
    var t = String(Math.round(n * 1000) / 1000);
    return t.indexOf(".") === -1 ? t + ".0" : t;
  }

  function hasAnyPb(profile) {
    return ["aa", "vt", "ub", "bb", "fx"].some(function (k) { return !!pbScore(profile, k); });
  }

  function starLabel(stars) {
    var n = starNumber(stars);
    if (n === null) return "NOT RANKED";
    return (n % 1 ? n.toFixed(1) : String(n)) + (n === 1 ? " STAR" : " STARS");
  }

  function rankText(rank) {
    return rank == null ? "NR" : "#" + fmtInt(rank);
  }

  function gradLabel(profile) {
    var g = profile && (profile.grad || profile.classYear || profile.year);
    var m = /^(\d{4})$/.exec(String(g || "").trim());
    return m ? "CLASS OF " + m[1] : "";
  }

  function background(ctx, kind) {
    var pb = kind === "pb";
    ctx.fillStyle = pb ? "#f4fbf6" : CREAM; ctx.fillRect(0, 0, W, H);

    // Deep green crown, cut on a sharp diagonal so the story opens with brand energy.
    ctx.fillStyle = DEEP;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 188); ctx.lineTo(0, 248); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pb ? GREEN : HOT;
    ctx.beginPath(); ctx.moveTo(0, 228); ctx.lineTo(W, 168); ctx.lineTo(W, 196); ctx.lineTo(0, 256); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pb ? HOT : GREEN;
    ctx.beginPath(); ctx.moveTo(0, 248); ctx.lineTo(W, 188); ctx.lineTo(W, 204); ctx.lineTo(0, 264); ctx.closePath(); ctx.fill();

    ctx.fillStyle = pb ? "rgba(46,158,91,.16)" : "rgba(255,79,123,.16)";
    ctx.beginPath(); ctx.moveTo(620, 264); ctx.lineTo(W, 204); ctx.lineTo(W, 620); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pb ? "rgba(255,79,123,.10)" : "rgba(255,47,109,.10)";
    ctx.beginPath(); ctx.moveTo(860, 204); ctx.lineTo(W, 204); ctx.lineTo(W, 430); ctx.closePath(); ctx.fill();

    ctx.fillStyle = LIME;
    ctx.beginPath(); ctx.moveTo(0, 1710); ctx.lineTo(W, 1638); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = GREEN;
    ctx.beginPath(); ctx.moveTo(0, 1788); ctx.lineTo(W, 1724); ctx.lineTo(W, 1752); ctx.lineTo(0, 1816); ctx.closePath(); ctx.fill();
    ctx.fillStyle = DEEP;
    ctx.beginPath(); ctx.moveTo(0, 1810); ctx.lineTo(W, 1746); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    ctx.save();
    ctx.strokeStyle = pb ? "rgba(46,158,91,.32)" : "rgba(255,79,123,.28)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(48, 318); ctx.lineTo(210, 268); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48, 338); ctx.lineTo(168, 300); ctx.stroke();
    ctx.strokeStyle = pb ? "rgba(255,79,123,.28)" : "rgba(46,158,91,.30)";
    ctx.beginPath(); ctx.moveTo(870, 1488); ctx.lineTo(1032, 1438); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(912, 1508); ctx.lineTo(1032, 1470); ctx.stroke();
    ctx.restore();
  }

  function drawFooter(ctx, profile, fy, L, R, CW) {
    ctx.lineWidth = 3; ctx.strokeStyle = PINK_LINE;
    ctx.beginPath(); ctx.moveTo(L, fy); ctx.lineTo(R, fy); ctx.stroke();
    pill(ctx, "NATIONALGYMNASTICSRANKINGS.COM", L, fy + 22, 62, { size: 28, sp: 1.8, padX: 28, fill: PINK, color: "#ffffff" });
    ctx.fillStyle = DEEP; ctx.font = "800 32px " + BODY; ctx.textAlign = "right";
  }

  function glowCard(ctx, x, y, w, h, r, fill, stroke, glow) {
    ctx.save();
    ctx.shadowColor = glow; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
    rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    ctx.restore();
    rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = stroke; ctx.stroke();
  }

  function rankBadge(ctx, rank, x, y, w, h) {
    ctx.save();
    ctx.shadowColor = "rgba(255,47,109,.38)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    rrect(ctx, x, y, w, h, 22); ctx.fillStyle = HOT; ctx.fill();
    ctx.restore();
    rrect(ctx, x, y, w, h, 22); ctx.fillStyle = HOT; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    var label = rankText(rank);
    var size = fitFont(ctx, label, 800, DISPLAY, Math.min(64, h * 0.52), 28, w - 20);
    ctx.font = "800 " + size + "px " + DISPLAY;
    ctx.fillText(label, x + w / 2, y + h * 0.46);
    ctx.font = "800 16px " + BODY;
    spaced(ctx, rank == null ? "UNRANKED" : "RANK", x + w / 2, y + h * 0.78, 2.2, "center");
  }

  // Rank square text (Dec 14, 2026): the # rank number is replaced by stars, the ranking label and the event.
  function rankingLabel(profile) {
    var w = LEVEL_WORDS[profile.level] || "LEVEL 10";
    return w.toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }) + " National Ranking";
  }

  function spotlightData(profile, mode) {
    if (!mode || mode === "star" || mode === "full") mode = "aa";
    if (mode === "aa") return { mode: "aa", key: "aa", label: "All-Around", rank: profile.aa ? profile.aa.rank : null, stars: profile.aa && profile.aa.stars, total: profile.aa && profile.aa.total };
    var found = null;
    (profile.events || []).forEach(function (ev) { if (String(ev.label).toLowerCase() === mode) found = ev; });
    return { mode: mode, key: EVENT_KEY[mode], label: found ? found.label : mode.charAt(0).toUpperCase() + mode.slice(1), rank: found ? found.rank : null, stars: found ? found.stars : null, total: found ? found.total : null, unknown: found ? found.unknown : false };
  }

  // Rank Card (Dec 22, 2026 demo): her Level + # National Rank for the chosen event, prominent.
  // Stars only on Level 10 and up; Levels 3-9 show her best score instead, with zero stars.
  function drawSpotlight(ctx, profile, one, nameBottom, fy, L, R, CW) {
    var withStars = starsForLevel(profile.level);
    var y0 = Math.round(Math.max(nameBottom + 36, 690)), y1 = fy - 28, h = y1 - y0;
    var cxm = L + CW / 2;
    glowCard(ctx, L, y0, CW, h, 40, "#ffffff", PINK, "rgba(255,79,123,.28)");
    parallelogram(ctx, L, y0, CW, 84, 28);
    ctx.fillStyle = DEEP; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 32px " + BODY;
    spaced(ctx, String(one.label).toUpperCase() + "  \u00b7  NATIONAL RANK", cxm, y0 + 54, 3.6, "center");

    var ranked = one.rank != null;
    // Level line
    var lvl = LEVEL_WORDS[profile.level] || ("LEVEL " + profile.level);
    ctx.fillStyle = GREEN; ctx.font = "800 44px " + BODY; ctx.textAlign = "center";
    spaced(ctx, lvl, cxm, y0 + 176, 6, "center");
    ctx.fillStyle = DEEP2; ctx.font = "800 28px " + BODY;
    spaced(ctx, "NATIONAL RANK", cxm, y0 + 226, 5, "center");

    // Big # rank
    var label = ranked ? "#" + fmtInt(one.rank) : "NR";
    var size = fitFont(ctx, label, 800, DISPLAY, 250, 90, CW - 160);
    ctx.font = "800 " + size + "px " + DISPLAY;
    ctx.fillStyle = ranked ? HOT : PINK;
    ctx.textAlign = "center";
    ctx.fillText(label, cxm, y0 + 226 + size * 0.92 + 14);
    var afterRank = y0 + 226 + size * 0.92 + 14;
    ctx.fillStyle = DEEP2; ctx.font = "700 30px " + BODY;
    var sub = ranked ? (one.total ? "of " + fmtInt(one.total) + " ranked" : "") : (one.unknown ? "Not available" : "Not ranked on " + one.label);
    if (sub) ctx.fillText(sub, cxm, afterRank + 52);

    // Bottom block: stars (Level 10+) or best score (Levels 3-9)
    var by = y1 - 250;
    ctx.lineWidth = 3; ctx.strokeStyle = PINK_LINE;
    ctx.beginPath(); ctx.moveTo(L + 90, by); ctx.lineTo(R - 90, by); ctx.stroke();
    if (withStars) {
      var starSize = 92, starGap = 16;
      var starW = 5 * starSize + 4 * starGap;
      stars(ctx, cxm - starW / 2, by + 44, starSize, starGap, ranked ? one.stars : null);
      ctx.fillStyle = PINK; ctx.textAlign = "center"; ctx.font = "800 38px " + BODY;
      ctx.fillText(ranked ? starLabel(one.stars) : "NOT RANKED", cxm, by + 196);
    } else {
      var sc = pbScore(profile, one.key);
      ctx.fillStyle = DEEP2; ctx.textAlign = "center"; ctx.font = "800 26px " + BODY;
      spaced(ctx, one.mode === "aa" ? "BEST ALL-AROUND" : "BEST " + String(one.label).toUpperCase() + " SCORE", cxm, by + 56, 4, "center");
      ctx.fillStyle = sc ? DEEP : PINK;
      ctx.font = "800 112px " + DISPLAY;
      ctx.fillText(sc || "\u2014", cxm, by + 176);
    }
  }

  // Preview (Dec 16, 2026): her gym under her name, in the muted green club style of the rankings row.
  // Shrinks to fit one line, then wraps to two lines; very long names shrink again and are trimmed only as a last resort.
  function clubLines(ctx, club, maxW) {
    club = String(club || "").replace(/\s+/g, " ").trim();
    if (!club) return null;
    var size = fitFont(ctx, club, 600, BODY, 42, 30, maxW);
    ctx.font = "600 " + size + "px " + BODY;
    if (ctx.measureText(club).width <= maxW) return { lines: [club], size: size };
    var words = club.split(" "), best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
      var d = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width);
      if (!best || d < best.d) best = { d: d, a: a, b: b };
    }
    if (!best) return { lines: [club], size: size };
    var s2 = Math.min(fitFont(ctx, best.a, 600, BODY, 36, 24, maxW), fitFont(ctx, best.b, 600, BODY, 36, 24, maxW));
    ctx.font = "600 " + s2 + "px " + BODY;
    function trim(t) {
      if (ctx.measureText(t).width <= maxW) return t;
      while (t.length > 1 && ctx.measureText(t + "\u2026").width > maxW) t = t.slice(0, -1);
      return t.replace(/\s+$/, "") + "\u2026";
    }
    return { lines: [trim(best.a), trim(best.b)], size: s2 };
  }

  // Draws the gym line(s) and returns the baseline the content below should measure from (unchanged when there is no gym).
  function drawClub(ctx, profile, nameBottom, L, CW) {
    var c = clubLines(ctx, profile.club, CW);
    if (!c) return nameBottom;
    ctx.fillStyle = DEEP2; ctx.textAlign = "left";
    ctx.font = "600 " + c.size + "px " + BODY;
    var y = nameBottom + Math.round(c.size * 1.25) + 6;
    ctx.fillText(c.lines[0], L, y);
    if (c.lines.length > 1) { y += Math.round(c.size * 1.2); ctx.fillText(c.lines[1], L, y); }
    return y;
  }

  function drawName(ctx, name, L, CW) {
    ctx.fillStyle = INK; ctx.textAlign = "left";
    var size = fitFont(ctx, name, 800, DISPLAY, 96, 58, CW);
    ctx.font = "800 " + size + "px " + DISPLAY;
    if (ctx.measureText(name).width <= CW) {
      ctx.fillText(name, L, 618);
      return 618;
    }
    var parts = name.split(/\s+/), best = 1, bd = 1e9;
    for (var i = 1; i < parts.length; i++) {
      var a = parts.slice(0, i).join(" "), b = parts.slice(i).join(" ");
      ctx.font = "800 60px " + DISPLAY;
      var d = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width);
      if (d < bd) { bd = d; best = i; }
    }
    var l1 = parts.slice(0, best).join(" "), l2 = parts.slice(best).join(" ");
    var s2 = Math.min(fitFont(ctx, l1, 800, DISPLAY, 60, 36, CW), fitFont(ctx, l2, 800, DISPLAY, 60, 36, CW));
    ctx.font = "800 " + s2 + "px " + DISPLAY;
    ctx.fillText(l1, L, 592);
    ctx.fillText(l2, L, 592 + s2 * 0.98);
    return 592 + s2 * 0.98;
  }

  function drawIdentity(ctx, profile, logo, banner) {
    var L = 72, R = 1008, CW = R - L;
    var cx = L + 52, cy = 292;
    ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
    if (logo) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
      ctx.drawImage(logo, cx - 52, cy - 52, 104, 104); ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fillStyle = PINK; ctx.fill();
    }
    ctx.fillStyle = PINK; ctx.font = "800 46px " + DISPLAY; ctx.textAlign = "left";
    ctx.fillText("NATIONAL GYMNASTICS RANKINGS", L + 128, cy - 2);
    ctx.fillStyle = GREEN; ctx.font = "800 20px " + BODY;
    spaced(ctx, "WOMEN\u2019S GYMNASTICS RECRUITING", L + 130, cy + 32, 2.8, "left");
    ctx.fillStyle = DEEP; ctx.font = "800 22px " + BODY; ctx.textAlign = "right";

    var ky = 368, kh = 68;
    parallelogram(ctx, L, ky, CW, kh, 26);
    ctx.fillStyle = DEEP; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 30px " + BODY;
    spaced(ctx, banner, L + CW / 2, ky + kh / 2 + 11, 4.2, "center");

    var py = 460, ph = 52, px = L;
    px += pill(ctx, LEVEL_WORDS[profile.level] || "LEVEL 10", px, py, ph, { size: 23, sp: 2.4, padX: 22, fill: MINT, stroke: GREEN, lw: 3, color: DEEP }) + 12;
    if (profile.level !== "8" && profile.cs === "S") {
      px += pill(ctx, "SIGNED", px, py, ph, { size: 23, sp: 2.4, padX: 22, fill: DEEP, stroke: DEEP, color: "#ffffff" }) + 12;
    } else if (profile.level !== "8" && profile.cs === "C") {
      px += pill(ctx, "VERBALLY COMMITTED", px, py, ph, { size: 23, sp: 2.4, padX: 22, fill: "#ffffff", stroke: PINK, lw: 3.5, color: DEEP }) + 12;
    }
    var klass = gradLabel(profile);
    if (klass && px < R - 180) pill(ctx, klass, px, py, ph, { size: 22, sp: 2, padX: 20, fill: PINK_TINT, stroke: PINK, lw: 3, color: DEEP });

    var nameBottom = drawName(ctx, String(profile.name || "").trim(), L, CW);
    nameBottom = drawClub(ctx, profile, nameBottom, L, CW);
    return { L: L, R: R, CW: CW, nameBottom: nameBottom };
  }

  function drawStarBody(ctx, profile, box, FY) {
    var L = box.L, R = box.R, CW = box.CW;
    var hy = Math.max(700, box.nameBottom + 28);
    var hh = 248;
    glowCard(ctx, L, hy, CW, hh, 32, "#ffffff", PINK, "rgba(255,79,123,.26)");
    parallelogram(ctx, L, hy, 292, 54, 18);
    ctx.fillStyle = PINK; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 22px " + BODY;
    spaced(ctx, "ALL-AROUND", L + 28, hy + 36, 2.6, "left");

    var aa = profile.aa || {};
    rankBadge(ctx, aa.rank, L + 28, hy + 72, 196, 148);
    if (aa.rank != null) {
      stars(ctx, L + 252, hy + 92, 54, 10, aa.stars);
      ctx.fillStyle = PINK; ctx.textAlign = "left";
      ctx.font = "800 30px " + BODY;
      ctx.fillText(starLabel(aa.stars), L + 252, hy + 186);
      ctx.fillStyle = DEEP2; ctx.font = "700 22px " + BODY;
      ctx.fillText("National rank  \u00b7  Star rating", L + 252, hy + 222);
    } else {
      ctx.fillStyle = PINK; ctx.textAlign = "left";
      ctx.font = "800 40px " + DISPLAY;
      ctx.fillText("Not Ranked", L + 252, hy + 148);
      ctx.fillStyle = DEEP; ctx.font = "700 24px " + BODY;
      ctx.fillText("Needs a four-event all-around", L + 252, hy + 196);
    }

    var sy = hy + hh + 40;
    ctx.fillStyle = GREEN; ctx.font = "800 24px " + BODY;
    var section = "EVENT RANKS  \u00b7  STAR RATINGS";
    var lwid = spacedWidth(ctx, section, 2.4);
    spaced(ctx, section, L + CW / 2, sy, 2.4, "center");
    ctx.lineWidth = 3; ctx.strokeStyle = MINT_LINE;
    ctx.beginPath(); ctx.moveTo(L, sy - 8); ctx.lineTo(L + CW / 2 - lwid / 2 - 18, sy - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L + CW / 2 + lwid / 2 + 18, sy - 8); ctx.lineTo(R, sy - 8); ctx.stroke();

    var gx = 20, gy = 18, cw = (CW - gx) / 2;
    var top = sy + 22;
    var ch = Math.max(168, Math.floor((FY - 24 - top - gy) / 2));
    var events = profile.events || [];
    for (var e = 0; e < 4; e++) {
      var ev = events[e] || {};
      var x0 = L + (e % 2) * (cw + gx), y0 = top + Math.floor(e / 2) * (ch + gy);
      glowCard(ctx, x0, y0, cw, ch, 28, "#ffffff", GREEN, "rgba(46,158,91,.20)");
      pill(ctx, String(ev.label || "").toUpperCase(), x0 + 20, y0 + 18, 38, { size: 18, sp: 2.2, padX: 16, fill: MINT, stroke: GREEN, lw: 2, color: DEEP });
      if (ev.rank != null) {
        var badgeH = Math.min(112, ch - 92);
        var badgeY = y0 + Math.round((ch - badgeH) / 2) + 10;
        rankBadge(ctx, ev.rank, x0 + 20, badgeY, 140, badgeH);
        stars(ctx, x0 + 180, badgeY + 8, 36, 6, ev.stars);
        ctx.fillStyle = PINK; ctx.textAlign = "left";
        ctx.font = "800 22px " + BODY;
        ctx.fillText(starLabel(ev.stars), x0 + 180, badgeY + 76);
      } else {
        ctx.fillStyle = PINK; ctx.textAlign = "left";
        ctx.font = "800 52px " + DISPLAY;
        ctx.fillText(ev.unknown ? "\u2014" : "NR", x0 + 24, y0 + 128);
        ctx.fillStyle = DEEP; ctx.font = "700 22px " + BODY;
        ctx.fillText(ev.unknown ? "Not available" : "No score", x0 + 24, y0 + 168);
      }
    }
  }

  function drawPbBody(ctx, profile, box, FY) {
    var L = box.L, R = box.R, CW = box.CW;
    var hy = Math.max(700, box.nameBottom + 28);
    var hh = 268;
    glowCard(ctx, L, hy, CW, hh, 32, "#ffffff", GREEN, "rgba(46,158,91,.24)");
    parallelogram(ctx, L, hy, 360, 54, 18);
    ctx.fillStyle = GREEN; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 22px " + BODY;
    spaced(ctx, "ALL-AROUND PB", L + 28, hy + 36, 2.4, "left");

    var aaPb = pbScore(profile, "aa");
    ctx.textAlign = "center";
    ctx.fillStyle = aaPb ? DEEP : PINK;
    ctx.font = "800 " + (aaPb ? 108 : 72) + "px " + DISPLAY;
    ctx.fillText(aaPb || "\u2014", L + CW / 2, hy + 168);
    ctx.fillStyle = DEEP2; ctx.font = "800 24px " + BODY;
    ctx.fillText(aaPb ? "CAREER PERSONAL BEST" : "NO ALL-AROUND PB ON FILE", L + CW / 2, hy + 222);

    var sy = hy + hh + 40;
    ctx.fillStyle = PINK; ctx.font = "800 24px " + BODY;
    var section = hasAnyPb(profile) ? "EVENT PERSONAL BESTS" : "NO PERSONAL BESTS ON FILE YET";
    var lwid = spacedWidth(ctx, section, 2.4);
    spaced(ctx, section, L + CW / 2, sy, 2.4, "center");
    ctx.lineWidth = 3; ctx.strokeStyle = PINK_LINE;
    ctx.beginPath(); ctx.moveTo(L, sy - 8); ctx.lineTo(L + CW / 2 - lwid / 2 - 18, sy - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L + CW / 2 + lwid / 2 + 18, sy - 8); ctx.lineTo(R, sy - 8); ctx.stroke();

    var labels = [["Vault", "vt"], ["Bars", "ub"], ["Beam", "bb"], ["Floor", "fx"]];
    var gx = 20, gy = 18, cw = (CW - gx) / 2;
    var top = sy + 22;
    var ch = Math.max(168, Math.floor((FY - 24 - top - gy) / 2));
    for (var e = 0; e < 4; e++) {
      var x0 = L + (e % 2) * (cw + gx), y0 = top + Math.floor(e / 2) * (ch + gy);
      var score = pbScore(profile, labels[e][1]);
      glowCard(ctx, x0, y0, cw, ch, 28, "#ffffff", score ? GREEN : PINK_LINE, score ? "rgba(46,158,91,.20)" : "rgba(255,79,123,.12)");
      pill(ctx, labels[e][0].toUpperCase(), x0 + 20, y0 + 20, 38, { size: 18, sp: 2.2, padX: 16, fill: score ? MINT : PINK_TINT, stroke: score ? GREEN : PINK, lw: 2, color: DEEP });
      ctx.textAlign = "center";
      ctx.fillStyle = score ? DEEP : PINK;
      ctx.font = "800 " + fitFont(ctx, score || "\u2014", 800, DISPLAY, 78, 48, cw - 48) + "px " + DISPLAY;
      ctx.fillText(score || "\u2014", x0 + cw / 2, y0 + ch / 2 + 28);
      ctx.fillStyle = DEEP2; ctx.font = "700 20px " + BODY;
      ctx.fillText(score ? "Personal best" : "No score on file", x0 + cw / 2, y0 + ch - 28);
    }
  }

  function drawCard(profile, logo, mode) {
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.textBaseline = "alphabetic";
    var pbMode = mode === "pb";
    background(ctx, pbMode ? "pb" : "star");
    var banner = pbMode
      ? seasonLabel(profile.updated) + "   PERSONAL BESTS"
      : seasonLabel(profile.updated) + (starsForLevel(profile.level) ? "   NATIONAL RANKINGS & STARS" : "   NATIONAL RANKINGS");
    var box = drawIdentity(ctx, profile, logo, banner);
    var FY = 1562; // footer line stays inside the story safe zone

    if (!pbMode) {
      // Every rank view is the Level + # National Rank card for the chosen event (AA by default).
      drawSpotlight(ctx, profile, spotlightData(profile, mode), box.nameBottom, FY, box.L, box.R, box.CW);
      drawFooter(ctx, profile, FY, box.L, box.R, box.CW);
      return canvas;
    }

    drawPbBody(ctx, profile, box, FY);
    drawFooter(ctx, profile, FY, box.L, box.R, box.CW);
    return canvas;
  }

  function render(profile, mode) {
    return Promise.all([loadFonts(), loadLogo()]).then(function (res) {
      var canvas = drawCard(profile, res[1], mode || "full");
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) { blob ? resolve({ blob: blob, canvas: canvas }) : reject(new Error("toBlob failed")); }, "image/png");
      });
    });
  }


  // ---- PRO example card (Dec 14, 2026): a Photo Overlay style PRO card for THIS gymnast, shown in the popup's
  // "Make it PRO" section. Uses the Pro Story Studio sample action photo and a college color theme (Purple & Gold).
  // Rank boxes follow the Dec 14 rule: stars, "<Level> National Ranking", event. No # rank number, no "of N ranked".
  var samplePromise = null;
  function loadSamplePhoto() {
    if (!samplePromise) {
      samplePromise = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = "/pro/sample-photo.jpg";
      });
    }
    return samplePromise;
  }
  var PRO = {
    bgA: "#4f2683", bgB: "#371a5c", overlay: "55,26,92", accent: "#fdd023", onAccent: "#371a5c",
    ink: "#ffffff", ink2: "rgba(255,255,255,.88)", panel: "rgba(255,255,255,.12)", panelLine: "#fdd023",
    cell: "rgba(255,255,255,.10)", cellLine: "rgba(255,255,255,.40)", chip: "rgba(255,255,255,.16)",
    chipLine: "rgba(255,255,255,.36)", hair: "rgba(255,255,255,.32)", starEmpty: "rgba(255,255,255,.14)"
  };

  function proStars(ctx, x, y, size, gap, value) {
    var n = starNumber(value);
    for (var i = 1; i <= 5; i++) {
      var sx = x + (i - 1) * (size + gap);
      starPath(ctx, sx, y, size); ctx.fillStyle = PRO.starEmpty; ctx.fill();
      var f = n !== null && n >= i ? 1 : n !== null && n >= i - 0.5 ? 0.5 : 0;
      if (f) { ctx.save(); starPath(ctx, sx, y, size); ctx.clip(); ctx.fillStyle = PRO.accent; ctx.fillRect(sx, y, size * f, size); ctx.restore(); }
      starPath(ctx, sx, y, size); ctx.lineWidth = Math.max(2, size * 0.075); ctx.lineJoin = "round"; ctx.strokeStyle = PRO.accent; ctx.stroke();
    }
    return 5 * size + 4 * gap;
  }

  function proPhoto(ctx, img) {
    var o = PRO.overlay;
    if (img) {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      var sc = Math.max(W / iw, H / ih), dw = iw * sc, dh = ih * sc;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      var g0 = ctx.createLinearGradient(0, 0, W, H); g0.addColorStop(0, PRO.bgA); g0.addColorStop(1, PRO.bgB);
      ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
    }
    var gt = ctx.createLinearGradient(0, 0, 0, 600); gt.addColorStop(0, "rgba(" + o + ",.85)"); gt.addColorStop(1, "rgba(" + o + ",0)");
    ctx.fillStyle = gt; ctx.fillRect(0, 0, W, 600);
    var gb = ctx.createLinearGradient(0, 720, 0, H); gb.addColorStop(0, "rgba(" + o + ",0)"); gb.addColorStop(0.35, "rgba(" + o + ",.72)"); gb.addColorStop(1, "rgba(" + o + ",.96)");
    ctx.fillStyle = gb; ctx.fillRect(0, 720, W, H - 720);
    rrect(ctx, 44, 44, W - 88, H - 88, 40); ctx.lineWidth = 3; ctx.strokeStyle = PRO.accent; ctx.globalAlpha = 0.7; ctx.stroke();
    rrect(ctx, 56, 56, W - 112, H - 112, 30); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.globalAlpha = 1; ctx.stroke();
  }

  // Big ranking panel: stars, ranking label, event (no # rank number, no "of N ranked").
  function proHero(ctx, profile, row, label, x, y, w, h) {
    rrect(ctx, x, y, w, h, 40); ctx.fillStyle = PRO.panel; ctx.fill();
    rrect(ctx, x, y, w, h, 40); ctx.lineWidth = 4; ctx.strokeStyle = PRO.panelLine; ctx.stroke();
    ctx.fillStyle = PRO.ink2; ctx.font = "800 27px " + BODY;
    spaced(ctx, String(label).toUpperCase() + " \u00b7 NATIONAL RANKING", x + 40, y + 60, 3.4, "left");
    ctx.beginPath(); ctx.moveTo(x + 40, y + 86); ctx.lineTo(x + w - 40, y + 86); ctx.lineWidth = 2; ctx.strokeStyle = PRO.hair; ctx.stroke();
    var has = row && row.rank != null, rx = x + 486;
    if (!has) {
      ctx.fillStyle = PRO.accent; ctx.font = "800 84px " + DISPLAY; ctx.textAlign = "left";
      ctx.fillText("Not Ranked", x + 40, y + 86 + (h - 86) / 2 + 30);
      return;
    }
    var tp = topPercent(row.rank, row.total), lab = rankingLabel(profile);
    var starW = 5 * 54 + 4 * 9;
    ctx.font = "800 " + fitFont(ctx, lab, 800, BODY, 30, 22, 420) + "px " + BODY;
    var labW = ctx.measureText(lab).width;
    ctx.font = "800 " + fitFont(ctx, label, 800, DISPLAY, 46, 32, 420) + "px " + DISPLAY;
    var evW = ctx.measureText(label).width;
    var stackW = Math.max(starW, labW, evW);
    var sx = tp ? x + 44 : Math.round(x + (w - stackW) / 2);
    var dy = Math.round((h - 318) / 2); // panel shorter than the free card's: keep the same offsets, shifted
    proStars(ctx, tp ? sx : Math.round(sx + (stackW - starW) / 2), y + 112 + dy, 54, 9, row.stars);
    ctx.fillStyle = PRO.ink2; ctx.textAlign = "left";
    ctx.font = "800 " + fitFont(ctx, lab, 800, BODY, 30, 22, 420) + "px " + BODY;
    ctx.fillText(lab, tp ? sx : Math.round(sx + (stackW - labW) / 2), y + 214 + dy);
    ctx.fillStyle = PRO.accent;
    ctx.font = "800 " + fitFont(ctx, label, 800, DISPLAY, 46, 32, 420) + "px " + DISPLAY;
    ctx.fillText(label, tp ? sx : Math.round(sx + (stackW - evW) / 2), y + 270 + dy);
    if (tp) pill(ctx, tp.toUpperCase(), rx, Math.round(y + 191 - 28 + dy), 56, { size: 25, sp: 2.4, padX: 24, fill: PRO.accent, color: PRO.onAccent });
  }

  function drawProExample(profile, logo, photo, mode) {
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.textBaseline = "alphabetic";
    var L = 76, R = 1004, CW = R - L, FY = 1562;
    proPhoto(ctx, photo);

    // Header
    var cx = L + 55, cy = 270;
    ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
    if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 55, 0, Math.PI * 2); ctx.closePath(); ctx.clip(); ctx.drawImage(logo, cx - 55, cy - 55, 110, 110); ctx.restore(); }
    ctx.fillStyle = "#ffffff"; ctx.font = "800 50px " + DISPLAY; ctx.textAlign = "left";
    ctx.fillText("NATIONAL GYMNASTICS RANKINGS", L + 135, cy + 2);
    ctx.fillStyle = PRO.accent; ctx.font = "800 22px " + BODY;
    spaced(ctx, "WOMEN\u2019S GYMNASTICS RECRUITING", L + 137, cy + 38, 3.2, "left");

    // Kicker
    var ky = 350, kh = 72;
    rrect(ctx, L, ky, CW, kh, kh / 2); ctx.fillStyle = PRO.accent; ctx.fill();
    ctx.fillStyle = PRO.onAccent; ctx.font = "800 33px " + BODY;
    spaced(ctx, seasonLabel(profile.updated) + "  NATIONAL RANKINGS", L + CW / 2, ky + kh / 2 + 12, 5.5, "center");

    var one = mode && mode !== "full" ? spotlightData(profile, mode) : null;
    var row, label;
    if (one) { row = one; label = String(one.label); } else { row = profile.aa || {}; label = "All-Around"; }

    // Bottom stats (Photo Overlay, Bottom Stats layout)
    var panelTop, heroH;
    if (one) { heroH = 330; panelTop = FY - 40 - heroH; }
    else {
      var chipH = 150, chipY = FY - 34 - chipH;
      heroH = 270; panelTop = chipY - 24 - heroH;
      var events = profile.events || [], gap = 16, cw = (CW - gap * 3) / 4;
      for (var e = 0; e < 4; e++) {
        var ev = events[e] || {}, x0 = L + e * (cw + gap), has = ev.rank != null;
        rrect(ctx, x0, chipY, cw, chipH, 26); ctx.fillStyle = PRO.cell; ctx.fill();
        rrect(ctx, x0, chipY, cw, chipH, 26); ctx.lineWidth = 3; ctx.strokeStyle = PRO.cellLine; ctx.stroke();
        ctx.fillStyle = PRO.ink2; ctx.font = "800 21px " + BODY;
        spaced(ctx, String(ev.label || "").toUpperCase(), x0 + cw / 2, chipY + 38, 3, "center");
        if (has) {
          var ss = 28, sg = 5;
          proStars(ctx, x0 + cw / 2 - (5 * ss + 4 * sg) / 2, chipY + 54, ss, sg, ev.stars);
          var tp2 = topPercent(ev.rank, ev.total);
          if (tp2) {
            ctx.font = "800 17px " + BODY;
            pill(ctx, tp2.toUpperCase(), x0 + cw / 2, chipY + chipH - 48, 32, { size: 17, sp: 1.2, padX: 12, fill: PRO.accent, color: PRO.onAccent, align: "center" });
          }
        } else {
          ctx.fillStyle = PRO.accent; ctx.font = "800 44px " + DISPLAY; ctx.textAlign = "center";
          ctx.fillText(ev.unknown ? "\u2014" : "NR", x0 + cw / 2, chipY + 100);
        }
      }
    }
    proHero(ctx, profile, row, label, L, panelTop, CW, heroH);

    // Name + level pills above the stats
    var name = String(profile.name || "").trim();
    ctx.fillStyle = PRO.ink; ctx.textAlign = "left";
    var size = fitFont(ctx, name, 800, DISPLAY, 120, 70, CW), nameTop;
    ctx.font = "800 " + size + "px " + DISPLAY;
    if (ctx.measureText(name).width <= CW) {
      ctx.fillText(name, L, panelTop - 40); nameTop = panelTop - 40 - size * 0.76;
    } else {
      var parts = name.split(/\s+/), best = 1, bd = 1e9;
      for (var i = 1; i < parts.length; i++) {
        ctx.font = "800 64px " + DISPLAY;
        var d = Math.abs(ctx.measureText(parts.slice(0, i).join(" ")).width - ctx.measureText(parts.slice(i).join(" ")).width);
        if (d < bd) { bd = d; best = i; }
      }
      var l1 = parts.slice(0, best).join(" "), l2 = parts.slice(best).join(" ");
      var s2 = Math.min(fitFont(ctx, l1, 800, DISPLAY, 96, 40, CW), fitFont(ctx, l2, 800, DISPLAY, 96, 40, CW));
      ctx.font = "800 " + s2 + "px " + DISPLAY;
      var b2 = panelTop - 40, b1 = b2 - s2 * 0.98;
      ctx.fillText(l1, L, b1); ctx.fillText(l2, L, b2); nameTop = b1 - s2 * 0.76;
    }
    var py = Math.round(nameTop - 34 - 54), ph = 54;
    var lw = pill(ctx, LEVEL_WORDS[profile.level] || "LEVEL 10", L, py, ph, { size: 25, sp: 3, padX: 26, fill: PRO.chip, stroke: PRO.chipLine, lw: 3, color: "#ffffff" });
    if (profile.cs === "S") pill(ctx, "SIGNED", L + lw + 14, py, ph, { size: 25, sp: 3, padX: 26, fill: PRO.accent, stroke: PRO.accent, color: PRO.onAccent });
    else if (profile.cs === "C") pill(ctx, "VERBALLY COMMITTED", L + lw + 14, py, ph, { size: 25, sp: 3, padX: 26, fill: "rgba(255,255,255,.06)", stroke: PRO.accent, lw: 3.5, color: "#ffffff" });

    // Footer
    ctx.lineWidth = 2; ctx.strokeStyle = PRO.hair; ctx.beginPath(); ctx.moveTo(L, FY); ctx.lineTo(R, FY); ctx.stroke();
    pill(ctx, "NATIONALGYMNASTICSRANKINGS.COM", L, FY + 26, 60, { size: 30, sp: 2, padX: 32, fill: PRO.accent, color: PRO.onAccent });
    ctx.fillStyle = PRO.ink; ctx.font = "800 32px " + BODY; ctx.textAlign = "right";
    ctx.fillStyle = PRO.ink2; ctx.font = "600 24px " + BODY; ctx.textAlign = "center";
    var lvw = LEVEL_WORDS[profile.level] || "LEVEL 10";
    ctx.fillText("Updated " + formatDate(profile.updated) + "  \u00b7  " + lvw.charAt(0) + lvw.slice(1).toLowerCase() + " board", L + CW / 2, FY + 124);
    return canvas;
  }

  function slug(name) {
    return String(name || "athlete").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "athlete";
  }

  function altText(p, mode) {
    var lvl = (LEVEL_WORDS[p.level] || "").toLowerCase();
    var who = p.name + (String(p.club || "").trim() ? ", " + String(p.club).trim() : "");
    if (mode === "pb") {
      var bitsPb = [who + ", " + lvl + " personal bests card."];
      [["All-Around", "aa"], ["Vault", "vt"], ["Bars", "ub"], ["Beam", "bb"], ["Floor", "fx"]].forEach(function (pair) {
        bitsPb.push(pair[0] + " " + (pbScore(p, pair[1]) || "no personal best") + ".");
      });
      return bitsPb.join(" ");
    }
    var one = spotlightData(p, mode);
    var bits = [who + ", " + lvl + " rank card. " + one.label + " national rank " + (one.rank != null ? one.rank + (one.total ? " of " + one.total : "") : "not ranked") + "."];
    if (starsForLevel(p.level)) bits.push(one.rank != null ? starWord(one.stars) + "." : "");
    else { var sc = pbScore(p, one.key); bits.push(sc ? "Best score " + sc + "." : ""); }
    return bits.filter(Boolean).join(" ");
  }


  // ---- Modal ----
  var MODES = [
    { key: "star", label: "Rank Card" }, { key: "pb", label: "PB Card" },
    { key: "aa", label: "AA" }, { key: "vault", label: "VT" },
    { key: "bars", label: "UB" }, { key: "beam", label: "BB" }, { key: "floor", label: "FX" }
  ];
  var EVENT_FULL = { aa: "All-Around", vault: "Vault", bars: "Bars", beam: "Beam", floor: "Floor" };
  var MODE_FILE = { star: "star-", full: "star-", pb: "pb-", aa: "all-around-", vault: "vault-", bars: "bars-", beam: "beam-", floor: "floor-" };
  var dialog = null, session = null, els = {}, opener = null, current = null, objectUrl = null, token = 0;

  function build() {
    if (dialog) return;
    dialog = document.createElement("dialog");
    dialog.className = "sc-dialog";
    dialog.setAttribute("aria-labelledby", "sc-title");
    dialog.innerHTML =
      '<div class="sc-card">' +
        '<div class="sc-head"><h2 class="sc-title" id="sc-title">Instagram Story card</h2>' +
        '<button type="button" class="sc-close" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>' +
        '<div class="sc-switch sc-switch-design" role="group" aria-label="Choose Rank Card or PB Card"></div>' +
        '<div class="sc-events-wrap"><p class="sc-events-label">Choose Event</p><div class="sc-switch sc-switch-events" role="group" aria-label="Choose Event"></div></div>' +
        '<div class="sc-stage"><div class="sc-loading" role="status">Building her card…</div>' +
        '<img class="sc-img" alt="" width="1080" height="1920" hidden></div>' +
        '<div class="sc-actions">' +
          '<button type="button" class="sc-btn sc-btn-share">Share to IG Story</button>' +
          '<button type="button" class="sc-btn sc-btn-save">Save Image</button>' +
        '</div>' +
        '<p class="sc-note" role="status" aria-live="polite"></p>' +
        '<section class="sc-app sc-app-launch" aria-labelledby="sc-app-title">' +
          '<h3 class="sc-app-title" id="sc-app-title">Want more customization options?</h3>' +
          '<p class="sc-app-text">Make Meet Score, <span class="sc-app-starcard">Star Card, </span>Photo + Score, Season Recap and Personal Best cards with her own photo, 25 custom colors, Seal badges, Starburst stickers and Story videos in the Stick It iPhone app.</p>' +
          '<ul class="sc-app-row" aria-label="Example Stick It cards"><li><img src="/app-samples/meet-score.webp" width="540" height="960" loading="lazy" alt="Meet Score story card example, sample gymnast Maya Collins"><span>Meet Score</span></li><li><img src="/app-samples/star-card.webp" width="540" height="960" loading="lazy" alt="Star Card story card example, sample gymnast Maya Collins"><span>Star Card</span></li><li><img src="/app-samples/photo-score.webp" width="540" height="960" loading="lazy" alt="Photo + Score story card example, sample gymnast Maya Collins"><span>Photo + Score</span></li><li><img src="/app-samples/season-recap.webp" width="540" height="960" loading="lazy" alt="Season Recap story card example, sample gymnast Maya Collins"><span>Season Recap</span></li><li><img src="/app-samples/personal-best.webp" width="540" height="960" loading="lazy" alt="Personal Best story card example, sample gymnast Maya Collins"><span>Personal Best</span></li><li><img src="/app-samples/just-her-photo.webp" width="540" height="960" loading="lazy" alt="Just her photo story card example, sample gymnast Maya Collins"><span>Just her photo</span></li></ul>' +
          '<a class="sc-app-btn" href="https://apps.apple.com/us/app/stick-it-gym-photo-editor/id6848215471">Get Stick It on the App Store</a>' +
          '<a class="sc-app-more" href="https://apps.apple.com/us/app/stick-it-gym-photo-editor/id6848215471">See all the card styles</a>' +
          '<p class="sc-app-credit">Brought to you by National Gymnastics Rankings</p>' +
          '<p class="sc-app-family"><b>One subscription</b> &mdash; share across your family with Apple Family Sharing (up to 6 people).</p>' +
          '<p class="sc-app-pro"><b>Signed up for PRO on the website?</b> Reach out to us at <a href="mailto:support@nationalgymnasticsrankings.com">support@nationalgymnasticsrankings.com</a> or DM us on <a href="https://www.instagram.com/d1gymrecruits/" target="_blank" rel="noopener">Instagram</a>. Once we confirm your account, we’ll send you a code for your first year of Stick It PRO free.</p>' +
        '</section>' +
      '</div>';
    document.body.appendChild(dialog);
    els.title = dialog.querySelector(".sc-title");
    els.img = dialog.querySelector(".sc-img");
    els.loading = dialog.querySelector(".sc-loading");
    els.share = dialog.querySelector(".sc-btn-share");
    els.save = dialog.querySelector(".sc-btn-save");
    els.sw = dialog.querySelector(".sc-switch-design");
    els.swEvents = dialog.querySelector(".sc-switch-events");
    MODES.forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sc-pill"; b.setAttribute("data-mode", m.key); b.textContent = m.label;
      if (EVENT_FULL[m.key]) { b.setAttribute("aria-label", EVENT_FULL[m.key]); b.title = EVENT_FULL[m.key]; }
      b.addEventListener("click", function () { if (!b.disabled) showMode(m.key); });
      (m.key === "star" || m.key === "pb" ? els.sw : els.swEvents).appendChild(b);
    });
    els.note = dialog.querySelector(".sc-note");
    // No-PRO preview: no PRO box, example card or links.
    els.pro = els.proThumb = els.proThumbCv = els.zoom = els.zoomCv = els.zoomClose = els.zoomCta = els.proJump = els.proCta = null;
    dialog.querySelector(".sc-head .sc-close").addEventListener("click", close);
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); if (zoomOpen()) closeZoom(); else close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) close();
    });
    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("sc-modal-open");
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      if (opener && typeof opener.focus === "function") opener.focus({ preventScroll: true });
      if (els.zoom) els.zoom.hidden = true;
      opener = null; current = null; session = null; token++; proToken++;
    });
    els.save.addEventListener("click", function () {
      if (!current) return;
      download(current.blob, current.filename);
      note("Saved! Open Instagram Stories, add it from your camera roll and tag us on Instagram.");
    });
    els.share.addEventListener("click", share);
  }

  function note(msg) { if (els.note) els.note.textContent = msg || ""; }

  function download(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function share() {
    if (!current) return;
    var p = current.profile;
    var file;
    try { file = new File([current.blob], current.filename, { type: "image/png" }); } catch (e) { file = null; }
    var one = current.mode !== "star" && current.mode !== "full" && current.mode !== "pb" ? spotlightData(p, current.mode) : null;
    var kind = current.mode === "pb" ? " personal bests" : " " + (one ? one.label : "All-Around") + " national ranking";
    var text = p.name + (String(p.club || "").trim() ? " (" + String(p.club).trim() + ")" : "") + kind + " on National Gymnastics Rankings. nationalgymnasticsrankings.com";
    var data = file ? { files: [file], title: p.name + " | National Gymnastics Rankings " + (current.mode === "pb" ? "Personal Bests" : "National Rankings"), text: text } : null;
    if (data && navigator.share && navigator.canShare && navigator.canShare({ files: data.files })) {
      navigator.share(data).then(function () {
        note("Shared! Tag us on your story.");
      }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        download(current.blob, current.filename);
        note("Saved! Open Instagram Stories to share and tag us on Instagram");
      });
    } else {
      download(current.blob, current.filename);
      note("Saved! Open Instagram Stories to share and tag us on Instagram");
    }
  }

  function close() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
  }

  // Stars only on Level 10 and up (Level 10, HOPES 11-12, HOPES 13-14, Jr Elite, Sr Elite).
  // Levels 3-9 Rank Cards show Level + # National Rank + best score, with zero stars (Dec 22, 2026 demo).
  var STAR_LEVELS = ["10", "h1112", "h1314", "jr", "sr"];
  function starsForLevel(lv) { return STAR_LEVELS.indexOf(String(lv)) !== -1; }
  function isEventMode(key) { return key === "aa" || key === "vault" || key === "bars" || key === "beam" || key === "floor"; }

  function modeAvailable(profile, key) {
    return key === "full" || key === "star" || key === "pb" || isEventMode(key);
  }

  function showMode(key) {
    if (!session || !modeAvailable(session.profile, key)) return;
    var mine = ++token;
    session.mode = key;
    var profile = session.profile;
    var rankView = key !== "pb";
    var evKey = isEventMode(key) ? key : (session.event || "aa");
    if (rankView) { session.event = evKey; if (!isEventMode(key)) key = evKey; session.mode = key; }
    dialog.querySelectorAll(".sc-pill").forEach(function (b) {
      var m = b.getAttribute("data-mode");
      var on = m === "pb" ? !rankView : m === "star" ? rankView : (rankView && m === evKey);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var wrap = els.swEvents && els.swEvents.parentNode;
    if (wrap && wrap.classList.contains("sc-events-wrap")) wrap.hidden = !rankView;
    else if (els.swEvents) els.swEvents.hidden = !rankView;
    note(key === "pb" && !hasAnyPb(profile) ? "No personal bests on file yet. Missing scores show as —." : "");
    current = null;
    els.share.disabled = true; els.save.disabled = true;
    var cached = session.cache[key];
    var ready = cached ? Promise.resolve(cached) : render(profile, key).then(function (res) { session.cache[key] = res; return res; });
    if (!cached) { els.loading.hidden = false; els.loading.textContent = "Building her card…"; els.img.hidden = true; }
    ready.then(function (res) {
      if (mine !== token || !dialog.open) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(res.blob);
      current = { blob: res.blob, profile: profile, mode: key, filename: "nationalgymnasticsrankings-" + slug(profile.name) + "-" + (MODE_FILE[key] || "") + "story.png" };
      els.img.src = objectUrl; els.img.alt = altText(profile, key);
      els.img.hidden = false; els.loading.hidden = true;
      els.share.disabled = false; els.save.disabled = false;
      if (key === "pb" && !hasAnyPb(profile)) note("No personal bests on file yet. Missing scores show as —.");
    }).catch(function () {
      if (mine !== token) return;
      els.loading.hidden = false; els.img.hidden = true;
      els.loading.textContent = "Sorry, the card could not be built. Please try again.";
    });
  }


  // ---- PRO example in the popup (Dec 14, 2026) ----
  var proToken = 0, proCanvas = null, proKey = "";
  function renderProExampleFor(profile, mode) {
    var key = profile.name + "|" + profile.level + "|" + mode;
    var mine = ++proToken;
    if (proCanvas && proKey === key) { paintProThumb(); return; }
    Promise.all([loadFonts(), loadLogo(), loadSamplePhoto()]).then(function (res) {
      if (mine !== proToken || !dialog || !dialog.open) return;
      proCanvas = drawProExample(profile, res[1], res[2], mode);
      proKey = key;
      paintProThumb();
    }).catch(function () { /* the upsell text still works without the example image */ });
  }
  function paintProThumb() {
    if (!proCanvas || !els.proThumbCv) return;
    var c = els.proThumbCv.getContext("2d");
    c.clearRect(0, 0, els.proThumbCv.width, els.proThumbCv.height);
    c.drawImage(proCanvas, 0, 0, els.proThumbCv.width, els.proThumbCv.height);
    els.proThumb.classList.add("is-ready");
  }
  function zoomOpen() { return !!(els.zoom && !els.zoom.hidden); }
  function openZoom() {
    if (!proCanvas || !els.zoom) return;
    var c = els.zoomCv.getContext("2d");
    c.clearRect(0, 0, W, H); c.drawImage(proCanvas, 0, 0);
    var p = session && session.profile;
    els.zoomCv.setAttribute("aria-label", "Example PRO Photo Overlay card" + (p ? " for " + p.name : "") + ", with the sample photo and a college color theme.");
    els.zoom.hidden = false;
    els.zoomClose.focus({ preventScroll: true });
  }
  function closeZoom() {
    if (!zoomOpen()) return;
    els.zoom.hidden = true;
    if (els.proThumb) els.proThumb.focus({ preventScroll: true });
  }

  // Stick It links: point straight at the App Store.
  function setProLinks(profile) {
    var name = String(profile && profile.name || "").trim();
    var href = "https://apps.apple.com/us/app/stick-it-gym-photo-editor/id6848215471";
    els.proCta.href = href; els.proJump.href = href; els.zoomCta.href = href;
    els.proCta.setAttribute("aria-label", "Try PRO" + (name ? " with " + name + " preselected" : "") + ": Stick It - Gym Photo Editor iPhone app, her own photo, 25 custom colors, Seal badges and Starburst stickers.");
  }

  function open(profile, from) {
    build();
    opener = from || document.activeElement;
    var noStars = !starsForLevel(profile.level);
    // Open on the Rank Card for the board she was tapped from (AA by default), all 12 levels.
    var start = profile.defaultMode && isEventMode(profile.defaultMode) ? profile.defaultMode : "aa";
    if (profile.defaultMode === "pb") start = "pb";
    // Levels 3-9: leave "Star Card" out of the Stick It app blurb (Dec 22, 2026 demo).
    var starMention = dialog.querySelector(".sc-app-starcard");
    if (starMention) starMention.hidden = noStars;
    session = { profile: profile, mode: start, event: isEventMode(start) ? start : "aa", cache: {} };
    var rankPill = dialog.querySelector('.sc-pill[data-mode="star"]');
    if (rankPill) rankPill.textContent = noStars ? "Rank Card" : "Rank & Star Card";
    proCanvas = null; proKey = "";
    if (els.proThumb) els.proThumb.classList.remove("is-ready");
    if (els.proThumbCv) els.proThumbCv.getContext("2d").clearRect(0, 0, 270, 480);
    if (els.zoom) els.zoom.hidden = true;
    els.title.textContent = profile.name;
    dialog.querySelectorAll(".sc-pill").forEach(function (b) {
      var ok = modeAvailable(profile, b.getAttribute("data-mode"));
      b.disabled = !ok;
      var mk = b.getAttribute("data-mode");
      b.title = ok ? (EVENT_FULL[mk] || "") : "No score on this board yet";
      b.hidden = false;
      if (b.getAttribute("data-mode") === "star" || b.getAttribute("data-mode") === "pb") b.classList.add("sc-pill-design");
    });
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
      document.documentElement.classList.add("sc-modal-open");
    }
    dialog.focus({ preventScroll: true });
    showMode(start);
  }

  window.D1StoryCard = { open: open, render: render, close: close };
})();
