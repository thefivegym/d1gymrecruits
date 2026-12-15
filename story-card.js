/* D1 Gym Recruits: athlete Instagram Story card (Dec 12, 2026).
   Click a gymnast's name in the rankings to open a 1080x1920 National Rankings story card drawn on a canvas,
   with "Share to IG Story" (native share sheet) and "Save Image" buttons. Shows only name, level, the public
   C / S status (never a school), and the All-Around and event ranks and stars. */
(function () {
  var W = 1080, H = 1920;
  var PINK = "#ff4f7b", GREEN = "#2e9e5b", DEEP = "#1f5c3a", DEEP2 = "#236b43";
  var PINK_TINT = "#fff0f4", MINT = "#edf8f1", PINK_LINE = "#f6c4d1", MINT_LINE = "#bfe3cd";
  var DISPLAY = '"Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
  var BODY = '"DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var STAR_PTS = [[12, 1.8], [14.94, 8.26], [21.82, 9.27], [16.86, 14.06], [18.04, 20.91], [12, 17.7], [5.96, 20.91], [7.14, 14.06], [2.18, 9.27], [9.06, 8.26]];
  var LEVEL_WORDS = { sr: "SENIOR ELITE", jr: "JUNIOR ELITE", "10": "LEVEL 10", "9": "LEVEL 9", "8": "LEVEL 8" };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  var logoPromise = null;
  function loadLogo() {
    if (!logoPromise) {
      logoPromise = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = "/logo-512.png";
      });
    }
    return logoPromise;
  }

  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var jobs = [
      document.fonts.load('800 100px "Bricolage Grotesque"', "D1 #0123456789"),
      document.fonts.load('500 30px "DM Sans"', "Top 1% of ranked"),
      document.fonts.load('700 30px "DM Sans"', "NATIONAL RANKINGS"),
      document.fonts.load('800 30px "DM Sans"', "NATIONAL RANKINGS")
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

  function background(ctx) {
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    // pastel pink diagonal, top right
    ctx.fillStyle = PINK_TINT;
    ctx.beginPath(); ctx.moveTo(380, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffe3ea";
    ctx.beginPath(); ctx.moveTo(720, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 250); ctx.closePath(); ctx.fill();
    // pastel mint diagonal, bottom left
    ctx.fillStyle = MINT;
    ctx.beginPath(); ctx.moveTo(0, 1330); ctx.lineTo(0, H); ctx.lineTo(700, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#dff2e7";
    ctx.beginPath(); ctx.moveTo(0, 1700); ctx.lineTo(0, H); ctx.lineTo(300, H); ctx.closePath(); ctx.fill();
    // fine diagonal hairlines
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,79,123,.22)";
    ctx.beginPath(); ctx.moveTo(300, 0); ctx.lineTo(W, 640); ctx.stroke();
    ctx.strokeStyle = "rgba(46,158,91,.22)";
    ctx.beginPath(); ctx.moveTo(0, 1250); ctx.lineTo(780, H); ctx.stroke();
    // inner frame
    rrect(ctx, 44, 44, W - 88, H - 88, 40);
    ctx.lineWidth = 3; ctx.strokeStyle = PINK_LINE; ctx.stroke();
    rrect(ctx, 56, 56, W - 112, H - 112, 30);
    ctx.lineWidth = 2; ctx.strokeStyle = MINT_LINE; ctx.stroke();
  }

  function drawFooter(ctx, profile, fy, L, R, CW) {
    // Footer (inside the story safe zone)
    ctx.lineWidth = 2; ctx.strokeStyle = PINK_LINE;
    ctx.beginPath(); ctx.moveTo(L, fy); ctx.lineTo(R, fy); ctx.stroke();
    ctx.font = "800 30px " + BODY;
    var url = "d1gymrecruits.com", uw = spacedWidth(ctx, url.toUpperCase(), 2) + 64;
    pill(ctx, url.toUpperCase(), L, fy + 26, 60, { size: 30, sp: 2, padX: 32, fill: PINK, color: "#ffffff" });
    ctx.fillStyle = DEEP; ctx.font = "800 32px " + BODY; ctx.textAlign = "right";
    ctx.fillText("@d1gymrecruits", R, fy + 66);
    ctx.fillStyle = DEEP2; ctx.font = "600 24px " + BODY; ctx.textAlign = "center";
    ctx.fillText("Updated " + formatDate(profile.updated) + "  \u00b7  " + (LEVEL_WORDS[profile.level] ? LEVEL_WORDS[profile.level].charAt(0) + LEVEL_WORDS[profile.level].slice(1).toLowerCase() : "") + " board", L + CW / 2, fy + 124);
  }

  // Rank square text (Dec 14, 2026): the # rank number is replaced by stars, the ranking label and the event.
  function rankingLabel(profile) {
    var w = LEVEL_WORDS[profile.level] || "LEVEL 10";
    return w.toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }) + " National Ranking";
  }

  function spotlightData(profile, mode) {
    var row = null;
    if (mode === "aa") row = { label: "All-Around", rank: profile.aa && profile.aa.rank, stars: profile.aa && profile.aa.stars, total: profile.aa && profile.aa.total };
    else (profile.events || []).forEach(function (ev) { if (String(ev.label).toLowerCase() === mode) row = ev; });
    return row && row.rank != null ? row : null;
  }

  // Single-board spotlight: one big centered national ranking card.
  function drawSpotlight(ctx, profile, one, nameBottom, fy, L, R, CW) {
    var y0 = Math.round(nameBottom + 52), y1 = fy - 44, h = y1 - y0;
    ctx.save();
    ctx.shadowColor = "rgba(255,79,123,.18)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    rrect(ctx, L, y0, CW, h, 48); ctx.fillStyle = PINK_TINT; ctx.fill();
    ctx.restore();
    rrect(ctx, L, y0, CW, h, 48); ctx.lineWidth = 5; ctx.strokeStyle = PINK; ctx.stroke();
    rrect(ctx, L + 14, y0 + 14, CW - 28, h - 28, 36); ctx.lineWidth = 2; ctx.strokeStyle = PINK_LINE; ctx.stroke();
    var cxm = L + CW / 2;
    ctx.fillStyle = DEEP2; ctx.font = "800 33px " + BODY;
    spaced(ctx, String(one.label).toUpperCase() + " \u00b7 NATIONAL RANKING", cxm, y0 + 96, 4.2, "center");
    ctx.beginPath(); ctx.moveTo(L + 70, y0 + 132); ctx.lineTo(R - 70, y0 + 132);
    ctx.lineWidth = 2; ctx.strokeStyle = PINK_LINE; ctx.stroke();

    var tp = topPercent(one.rank, one.total);
    var rankLabel = rankingLabel(profile), evLabel = String(one.label);
    var starSize = 112, starGap = 18, pillH = 66;
    var labS = 50, evS = 76;
    var gap1 = 50, gap2 = 34, gap3 = 60, gap4 = 40;
    var total = starSize + gap1 + labS * 0.74 + gap2 + evS * 0.74 + (tp ? gap3 + pillH : 0);
    var top = y0 + 132 + (h - 132 - total) / 2;
    stars(ctx, cxm - (5 * starSize + 4 * starGap) / 2, top, starSize, starGap, one.stars);
    var ly = top + starSize + gap1 + labS * 0.74;
    ctx.fillStyle = DEEP2; ctx.textAlign = "center";
    ctx.font = "800 " + fitFont(ctx, rankLabel, 800, BODY, labS, 32, CW - 120) + "px " + BODY;
    ctx.fillText(rankLabel, cxm, ly);
    var ey = ly + gap2 + evS * 0.74;
    ctx.fillStyle = PINK;
    ctx.font = "800 " + fitFont(ctx, evLabel, 800, DISPLAY, evS, 44, CW - 120) + "px " + DISPLAY;
    ctx.fillText(evLabel, cxm, ey);
    var ny = ey + gap3;
    if (tp) {
      ctx.font = "800 30px " + BODY;
      var tw = spacedWidth(ctx, tp.toUpperCase(), 3) + 80;
      pill(ctx, tp.toUpperCase(), cxm - tw / 2, ny, pillH, { size: 30, sp: 3, padX: 40, fill: GREEN, color: "#ffffff" });
    }
  }

  function drawCard(profile, logo, mode) {
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.textBaseline = "alphabetic";
    background(ctx);
    var L = 76, R = 1004, CW = R - L;

    // Header: logo, wordmark, tagline
    var cx = L + 55, cy = 270;
    if (logo) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 55, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
      ctx.drawImage(logo, cx - 55, cy - 55, 110, 110); ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, 55, 0, Math.PI * 2); ctx.fillStyle = PINK; ctx.fill();
    }
    ctx.fillStyle = PINK; ctx.font = "800 50px " + DISPLAY; ctx.textAlign = "left";
    ctx.fillText("D1 GYM RECRUITS", L + 135, cy + 2);
    ctx.fillStyle = GREEN; ctx.font = "800 22px " + BODY;
    spaced(ctx, "WOMEN\u2019S GYMNASTICS RECRUITING", L + 137, cy + 38, 3.2, "left");

    // Kicker banner: NATIONAL RANKINGS
    var ky = 350, kh = 72;
    rrect(ctx, L, ky, CW, kh, kh / 2);
    ctx.fillStyle = DEEP2; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 33px " + BODY;
    spaced(ctx, seasonLabel(profile.updated) + "  NATIONAL RANKINGS", L + CW / 2, ky + kh / 2 + 12, 5.5, "center");

    // Level + status pills
    var py = 450, ph = 54, px = L;
    var lw = pill(ctx, LEVEL_WORDS[profile.level] || "LEVEL 10", px, py, ph, { size: 25, sp: 3, padX: 26, fill: MINT, stroke: GREEN, lw: 3, color: DEEP });
    px += lw + 14;
    if (profile.cs === "S") {
      pill(ctx, "SIGNED", px, py, ph, { size: 25, sp: 3, padX: 26, fill: DEEP, stroke: DEEP, color: "#ffffff" });
    } else if (profile.cs === "C") {
      pill(ctx, "VERBALLY COMMITTED", px, py, ph, { size: 25, sp: 3, padX: 26, fill: "#ffffff", stroke: PINK, lw: 3.5, color: DEEP });
    }

    // Name (auto-fit, falls back to two lines)
    var name = String(profile.name || "").trim();
    ctx.fillStyle = DEEP; ctx.textAlign = "left";
    var size = fitFont(ctx, name, 800, DISPLAY, 108, 66, CW);
    ctx.font = "800 " + size + "px " + DISPLAY;
    var nameBottom;
    if (ctx.measureText(name).width <= CW) {
      ctx.fillText(name, L, 610); nameBottom = 610;
    } else {
      var parts = name.split(/\s+/), best = 1, bd = 1e9;
      for (var i = 1; i < parts.length; i++) {
        var a = parts.slice(0, i).join(" "), b = parts.slice(i).join(" ");
        ctx.font = "800 64px " + DISPLAY;
        var d = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width);
        if (d < bd) { bd = d; best = i; }
      }
      var l1 = parts.slice(0, best).join(" "), l2 = parts.slice(best).join(" ");
      var s2 = Math.min(fitFont(ctx, l1, 800, DISPLAY, 62, 40, CW), fitFont(ctx, l2, 800, DISPLAY, 62, 40, CW));
      ctx.font = "800 " + s2 + "px " + DISPLAY;
      ctx.fillText(l1, L, 580); ctx.fillText(l2, L, 580 + s2 * 0.98); nameBottom = 580 + s2 * 0.98;
    }

    var FY = 1562; // footer line, fixed so every card keeps the same safe-zone footer
    if (mode && mode !== "full") {
      var one = spotlightData(profile, mode);
      if (one) {
        drawSpotlight(ctx, profile, one, nameBottom, FY, L, R, CW);
        drawFooter(ctx, profile, FY, L, R, CW);
        return canvas;
      }
    }

    // All-Around hero card
    var hy = Math.max(648, nameBottom + 38), hh = 318 - Math.max(0, Math.max(648, nameBottom + 38) - 648);
    ctx.save();
    ctx.shadowColor = "rgba(255,79,123,.18)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
    rrect(ctx, L, hy, CW, hh, 40); ctx.fillStyle = PINK_TINT; ctx.fill();
    ctx.restore();
    rrect(ctx, L, hy, CW, hh, 40); ctx.lineWidth = 4; ctx.strokeStyle = PINK; ctx.stroke();
    ctx.fillStyle = DEEP2; ctx.font = "800 27px " + BODY;
    spaced(ctx, "ALL-AROUND \u00b7 NATIONAL RANKING", L + 44, hy + 66, 3.4, "left");
    ctx.beginPath(); ctx.moveTo(L + 44, hy + 92); ctx.lineTo(R - 44, hy + 92);
    ctx.lineWidth = 2; ctx.strokeStyle = PINK_LINE; ctx.stroke();

    var aa = profile.aa || {};
    var aaRanked = aa.rank != null;
    var rx = L + 486;
    if (aaRanked) {
      // Stars, ranking label, event (no # rank number, no "of N ranked"). With a Top % pill the stack stays left
      // and the pill sits on the right, centered vertically; without one the stack is centered in the panel.
      var aaLabel = rankingLabel(profile);
      var aaTp = topPercent(aa.rank, aa.total);
      var starW = 5 * 54 + 4 * 9;
      ctx.font = "800 " + fitFont(ctx, aaLabel, 800, BODY, 30, 22, 420) + "px " + BODY;
      var labW = ctx.measureText(aaLabel).width;
      ctx.font = "800 " + fitFont(ctx, "All-Around", 800, DISPLAY, 46, 32, 420) + "px " + DISPLAY;
      var evW = ctx.measureText("All-Around").width;
      var stackW = Math.max(starW, labW, evW);
      var sx = aaTp ? L + 44 : Math.round(L + (CW - stackW) / 2);
      stars(ctx, aaTp ? sx : Math.round(sx + (stackW - starW) / 2), hy + 112, 54, 9, aa.stars);
      ctx.fillStyle = DEEP2; ctx.textAlign = "left";
      ctx.font = "800 " + fitFont(ctx, aaLabel, 800, BODY, 30, 22, 420) + "px " + BODY;
      ctx.fillText(aaLabel, aaTp ? sx : Math.round(sx + (stackW - labW) / 2), hy + 214);
      ctx.fillStyle = PINK;
      ctx.font = "800 " + fitFont(ctx, "All-Around", 800, DISPLAY, 46, 32, 420) + "px " + DISPLAY;
      ctx.fillText("All-Around", aaTp ? sx : Math.round(sx + (stackW - evW) / 2), hy + 270);
      if (aaTp) {
        // vertically centered against the stack (stars top hy+112 to event baseline hy+270)
        pill(ctx, aaTp.toUpperCase(), rx, Math.round(hy + 191 - 28), 56, { size: 25, sp: 2.4, padX: 24, fill: GREEN, color: "#ffffff" });
      }
    } else {
      var rankText = "Not Ranked";
      ctx.fillStyle = PINK;
      var rs = fitFont(ctx, rankText, 800, DISPLAY, 100, 70, 410);
      ctx.font = "800 " + rs + "px " + DISPLAY; ctx.textAlign = "left";
      ctx.fillText(rankText, L + 44, hy + 232);
      ctx.fillStyle = DEEP; ctx.font = "700 27px " + BODY; ctx.textAlign = "left";
      ctx.fillText("Complete a four-event", rx, hy + 160);
      ctx.fillText("all-around to be ranked", rx, hy + 198);
    }

    // Event national rankings
    var sy = hy + hh + 52;
    ctx.fillStyle = GREEN; ctx.font = "800 26px " + BODY;
    var label = "EVENT NATIONAL RANKINGS";
    var lwid = spacedWidth(ctx, label, 4);
    spaced(ctx, label, L + CW / 2, sy, 4, "center");
    ctx.lineWidth = 2; ctx.strokeStyle = MINT_LINE;
    ctx.beginPath(); ctx.moveTo(L, sy - 9); ctx.lineTo(L + CW / 2 - lwid / 2 - 22, sy - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L + CW / 2 + lwid / 2 + 22, sy - 9); ctx.lineTo(R, sy - 9); ctx.stroke();

    var gx = 24, gy = 24, cw = (CW - gx) / 2, ch = 228, top = sy + 30;
    var events = profile.events || [];
    for (var e = 0; e < 4; e++) {
      var ev = events[e] || {};
      var x0 = L + (e % 2) * (cw + gx), y0 = top + Math.floor(e / 2) * (ch + gy);
      ctx.save();
      ctx.shadowColor = "rgba(46,158,91,.14)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
      rrect(ctx, x0, y0, cw, ch, 32); ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.restore();
      rrect(ctx, x0, y0, cw, ch, 32); ctx.fillStyle = "#fbfefc"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = GREEN; ctx.stroke();
      // label pill
      // label pill (left) and Top % pill (right, only inside the Top 10%)
      pill(ctx, String(ev.label || "").toUpperCase(), x0 + 26, y0 + 24, 42, { size: 21, sp: 3, padX: 20, fill: MINT, stroke: MINT_LINE, lw: 2, color: DEEP });
      var has = ev.rank != null;
      var tp2 = has ? topPercent(ev.rank, ev.total) : null;
      if (tp2) {
        ctx.font = "800 21px " + BODY;
        var pw = spacedWidth(ctx, tp2.toUpperCase(), 1.8) + 36;
        pill(ctx, tp2.toUpperCase(), x0 + cw - 26 - pw, y0 + 24, 42, { size: 21, sp: 1.8, padX: 18, fill: GREEN, color: "#ffffff" });
      }
      ctx.textAlign = "left";
      if (has) {
        // Stars, ranking label, event (no # rank number, no "of N ranked"). Pills stay.
        stars(ctx, x0 + 26, y0 + 88, 34, 6, ev.stars);
        var evRankLabel = rankingLabel(profile);
        ctx.fillStyle = DEEP2; ctx.textAlign = "left";
        ctx.font = "800 " + fitFont(ctx, evRankLabel, 800, BODY, 23, 17, cw - 52) + "px " + BODY;
        ctx.fillText(evRankLabel, x0 + 26, y0 + 158);
        var evName = String(ev.label || "");
        ctx.fillStyle = DEEP;
        ctx.font = "800 " + fitFont(ctx, evName, 800, DISPLAY, 34, 24, cw - 52) + "px " + DISPLAY;
        ctx.fillText(evName, x0 + 26, y0 + 198);
      } else {
        var text = ev.unknown ? "\u2014" : "NR";
        ctx.fillStyle = PINK;
        var fs = fitFont(ctx, text, 800, DISPLAY, 88, 48, cw - 52);
        ctx.font = "800 " + fs + "px " + DISPLAY;
        ctx.fillText(text, x0 + 26, y0 + 134);
        ctx.fillStyle = DEEP; ctx.font = "700 24px " + BODY; ctx.textAlign = "left";
        ctx.fillText(ev.unknown ? "Not available" : "No score", x0 + 26, y0 + 192);
      }
    }

    drawFooter(ctx, profile, top + 2 * ch + gy + 34, L, R, CW);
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
    ctx.fillText("D1 GYM RECRUITS", L + 135, cy + 2);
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
    pill(ctx, "D1GYMRECRUITS.COM", L, FY + 26, 60, { size: 30, sp: 2, padX: 32, fill: PRO.accent, color: PRO.onAccent });
    ctx.fillStyle = PRO.ink; ctx.font = "800 32px " + BODY; ctx.textAlign = "right"; ctx.fillText("@d1gymrecruits", R, FY + 66);
    ctx.fillStyle = PRO.ink2; ctx.font = "600 24px " + BODY; ctx.textAlign = "center";
    var lvw = LEVEL_WORDS[profile.level] || "LEVEL 10";
    ctx.fillText("Updated " + formatDate(profile.updated) + "  \u00b7  " + lvw.charAt(0) + lvw.slice(1).toLowerCase() + " board", L + CW / 2, FY + 124);
    return canvas;
  }

  function slug(name) {
    return String(name || "athlete").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "athlete";
  }

  function altText(p, mode) {
    var one = mode && mode !== "full" ? spotlightData(p, mode) : null;
    if (one) {
      return p.name + ", " + (LEVEL_WORDS[p.level] || "").toLowerCase() + " national rankings card. " + one.label + " national rank " + one.rank + " of " + fmtInt(one.total) + " ranked, " + starWord(one.stars) + ".";
    }
    var bits = [p.name + ", " + (LEVEL_WORDS[p.level] || "").toLowerCase() + " national rankings card."];
    if (p.aa && p.aa.rank != null) bits.push("All-Around national rank " + p.aa.rank + ", " + starWord(p.aa.stars) + ".");
    else bits.push("All-Around not ranked.");
    (p.events || []).forEach(function (ev) {
      bits.push(ev.label + (ev.rank != null ? " rank " + ev.rank + " of " + fmtInt(ev.total) + ", " + starWord(ev.stars) : " no score") + ".");
    });
    return bits.join(" ");
  }

  // ---- Modal ----
  var MODES = [
    { key: "full", label: "Full" }, { key: "aa", label: "All-Around" }, { key: "vault", label: "Vault" },
    { key: "bars", label: "Bars" }, { key: "beam", label: "Beam" }, { key: "floor", label: "Floor" }
  ];
  var MODE_FILE = { full: "", aa: "all-around-", vault: "vault-", bars: "bars-", beam: "beam-", floor: "floor-" };
  var dialog = null, session = null, els = {}, opener = null, current = null, objectUrl = null, token = 0;

  function build() {
    if (dialog) return;
    dialog = document.createElement("dialog");
    dialog.className = "sc-dialog";
    dialog.setAttribute("aria-labelledby", "sc-title");
    dialog.innerHTML =
      '<div class="sc-card">' +
        '<div class="sc-head"><h2 class="sc-title" id="sc-title">Instagram Story card</h2>' +
        '<a class="sc-pro-jump" href="/pro/"><span aria-hidden="true">✨</span> Photo + Colors <b>PRO</b></a>' +
        '<button type="button" class="sc-close" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>' +
        '<div class="sc-switch" role="group" aria-label="Choose a story card"></div>' +
        '<div class="sc-stage"><div class="sc-loading" role="status">Building her card…</div>' +
        '<img class="sc-img" alt="" width="1080" height="1920" hidden></div>' +
        '<div class="sc-actions">' +
          '<button type="button" class="sc-btn sc-btn-share">Share to IG Story</button>' +
          '<button type="button" class="sc-btn sc-btn-save">Save Image</button>' +
        '</div>' +
        '<p class="sc-note" role="status" aria-live="polite"></p>' +
        '<section class="sc-pro" aria-labelledby="sc-pro-title">' +
          '<div class="sc-pro-row">' +
            '<button type="button" class="sc-pro-thumb" aria-label="See an example PRO card for this gymnast, larger">' +
              '<canvas class="sc-pro-thumb-cv" width="270" height="480" aria-hidden="true"></canvas>' +
              '<span class="sc-pro-thumb-tag" aria-hidden="true">PRO</span>' +
              '<span class="sc-pro-thumb-zoom" aria-hidden="true">Tap to enlarge</span>' +
            '</button>' +
            '<div class="sc-pro-copy">' +
              '<span class="sc-pro-top"><span class="sc-pro-badge">MAKE IT PRO</span><span class="sc-pro-first">Limited free spots: code <b>FIRST100</b></span></span>' +
              '<span class="sc-pro-title" id="sc-pro-title">Put her own photo &amp; college colors on this card</span>' +
              '<ul class="sc-pro-list">' +
                '<li>Add her own action photo</li>' +
                '<li>61 college color themes</li>' +
                '<li>Committed &amp; Signed badges</li>' +
              '</ul>' +
            '</div>' +
          '</div>' +
          '<a class="sc-pro-cta" href="/pro/">Try PRO →</a>' +
        '</section>' +
        '<div class="sc-pro-zoom-layer" hidden>' +
          '<div class="sc-pro-zoom-box" role="dialog" aria-modal="true" aria-labelledby="sc-pro-zoom-title">' +
            '<div class="sc-pro-zoom-head"><span class="sc-pro-zoom-title" id="sc-pro-zoom-title">Example PRO card</span>' +
            '<button type="button" class="sc-close sc-pro-zoom-close" aria-label="Close example"><span aria-hidden="true">&times;</span></button></div>' +
            '<canvas class="sc-pro-zoom-cv" width="1080" height="1920" role="img" aria-label=""></canvas>' +
            '<p class="sc-pro-zoom-note">Example with the sample photo and a college color theme. With PRO, she adds her own photo.</p>' +
            '<a class="sc-pro-cta sc-pro-zoom-cta" href="/pro/">Try PRO →</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dialog);
    els.title = dialog.querySelector(".sc-title");
    els.img = dialog.querySelector(".sc-img");
    els.loading = dialog.querySelector(".sc-loading");
    els.share = dialog.querySelector(".sc-btn-share");
    els.save = dialog.querySelector(".sc-btn-save");
    els.sw = dialog.querySelector(".sc-switch");
    MODES.forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sc-pill"; b.setAttribute("data-mode", m.key); b.textContent = m.label;
      b.addEventListener("click", function () { if (!b.disabled) showMode(m.key); });
      els.sw.appendChild(b);
    });
    els.note = dialog.querySelector(".sc-note");
    els.pro = dialog.querySelector(".sc-pro");
    els.proThumb = dialog.querySelector(".sc-pro-thumb");
    els.proThumbCv = dialog.querySelector(".sc-pro-thumb-cv");
    els.zoom = dialog.querySelector(".sc-pro-zoom-layer");
    els.zoomCv = dialog.querySelector(".sc-pro-zoom-cv");
    els.zoomClose = dialog.querySelector(".sc-pro-zoom-close");
    els.zoomCta = dialog.querySelector(".sc-pro-zoom-cta");
    els.proJump = dialog.querySelector(".sc-pro-jump");
    els.proCta = dialog.querySelector(".sc-pro > .sc-pro-cta");
    dialog.querySelector(".sc-head .sc-close").addEventListener("click", close);
    els.proThumb.addEventListener("click", openZoom);
    els.zoomClose.addEventListener("click", closeZoom);
    els.zoom.addEventListener("click", function (e) { if (e.target === els.zoom) closeZoom(); });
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
      note("Saved! Open Instagram Stories, add it from your camera roll and tag @d1gymrecruits.");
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
    var one = current.mode !== "full" ? spotlightData(p, current.mode) : null;
    var text = p.name + (one ? " " + one.label + " national ranking" : " national rankings") + " on D1 Gym Recruits. d1gymrecruits.com";
    var data = file ? { files: [file], title: p.name + " | D1 Gym Recruits National Rankings", text: text } : null;
    if (data && navigator.share && navigator.canShare && navigator.canShare({ files: data.files })) {
      navigator.share(data).then(function () {
        note("Shared! Tag @d1gymrecruits on your story.");
      }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        download(current.blob, current.filename);
        note("Saved! Open Instagram Stories to share and tag @d1gymrecruits");
      });
    } else {
      download(current.blob, current.filename);
      note("Saved! Open Instagram Stories to share and tag @d1gymrecruits");
    }
  }

  function close() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
  }

  function modeAvailable(profile, key) {
    return key === "full" || !!spotlightData(profile, key);
  }

  function showMode(key) {
    if (!session || !modeAvailable(session.profile, key)) return;
    var mine = ++token;
    session.mode = key;
    var profile = session.profile;
    renderProExampleFor(profile, key);
    els.sw.querySelectorAll(".sc-pill").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === key ? "true" : "false");
    });
    note("");
    current = null;
    els.share.disabled = true; els.save.disabled = true;
    var cached = session.cache[key];
    var ready = cached ? Promise.resolve(cached) : render(profile, key).then(function (res) { session.cache[key] = res; return res; });
    if (!cached) { els.loading.hidden = false; els.loading.textContent = "Building her card…"; els.img.hidden = true; }
    ready.then(function (res) {
      if (mine !== token || !dialog.open) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(res.blob);
      current = { blob: res.blob, profile: profile, mode: key, filename: "d1gymrecruits-" + slug(profile.name) + "-" + MODE_FILE[key] + "story.png" };
      els.img.src = objectUrl; els.img.alt = altText(profile, key);
      els.img.hidden = false; els.loading.hidden = true;
      els.share.disabled = false; els.save.disabled = false;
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

  // Pro Story Studio links: carry her name (and level) so /pro/ can preselect her.
  function setProLinks(profile) {
    var name = String(profile && profile.name || "").trim();
    var href = "/pro/";
    if (name) {
      href += "?athlete=" + encodeURIComponent(name);
      if (profile.level) href += "&level=" + encodeURIComponent(profile.level);
    }
    els.proCta.href = href; els.proJump.href = href; els.zoomCta.href = href;
    els.proCta.setAttribute("aria-label", "Try PRO" + (name ? " with " + name + " preselected" : "") + ": Pro Story Studio, her own photo, 61 college color themes, Committed and Signed badges. $4.99 a month or $39 a year.");
  }

  function open(profile, from) {
    build();
    opener = from || document.activeElement;
    var start = profile.defaultMode && modeAvailable(profile, profile.defaultMode) ? profile.defaultMode : "full";
    session = { profile: profile, mode: start, cache: {} };
    proCanvas = null; proKey = "";
    if (els.proThumb) els.proThumb.classList.remove("is-ready");
    if (els.proThumbCv) els.proThumbCv.getContext("2d").clearRect(0, 0, 270, 480);
    if (els.zoom) els.zoom.hidden = true;
    els.title.textContent = profile.name;
    setProLinks(profile);
    els.sw.querySelectorAll(".sc-pill").forEach(function (b) {
      var ok = modeAvailable(profile, b.getAttribute("data-mode"));
      b.disabled = !ok;
      b.title = ok ? "" : "No score on this board yet";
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
