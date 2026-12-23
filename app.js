(function () {
  var data = null;
  var sortKey = "rank";
  var sortDir = "asc";
  // Board tabs (Dec 7, 2026). ?event=vt|ub|bb|fx picks an event board; anything else is All-Around.
  var BOARDS = {
    aa: { label: "All-Around", key: null },
    vt: { label: "Vault", key: "vault" },
    ub: { label: "Bars", key: "bars" },
    bb: { label: "Beam", key: "beam" },
    fx: { label: "Floor", key: "floor_exercise" }
  };
  var board = "aa";
  // Level switch (Dec 8, 2026): ?level=9 shows the separate Level 9 boards.
  // Dec 9, 2026: four tabs, left to right Sr Elite, Jr Elite, Level 10, Level 9.
  // ?level=sr, ?level=jr, ?level=10, ?level=9; no ?level= opens Level 10 (the main board).
  var level = "10";
  var LEVEL_LABELS = { sr: "Senior Elite", jr: "Junior Elite", h1314: "HOPES 13\u201314", h1112: "HOPES 11\u201312", "10": "Level 10", "9": "Level 9", "8": "Level 8", "7": "Level 7", "6": "Level 6", "5": "Level 5", "4": "Level 4", "3": "Level 3" };
  // Levels 3-7 (Dec 22, 2026 demo): launch-ready boards in rankings-l3.json ... rankings-l7.json, loaded when the tab is opened.
  var LOWER = ["7", "6", "5", "4", "3"];
  var lowerData = {};
  var lowerLoading = {};
  function isLower(lv) { return LOWER.indexOf(lv) !== -1; }
  // Stars + Star Card for Level 10 and up (Level 10, HOPES 11-12, HOPES 13-14, Jr Elite, Sr Elite); Levels 3-9 are pure score rankings.
  var STAR_LEVELS = ["10", "h1112", "h1314", "jr", "sr"];
  function starsOn() { return STAR_LEVELS.indexOf(level) !== -1; }
  // Level 8 (Dec 14, 2026): its own file, rankings-l8.json, loaded only when the Level 8 tab is opened.
  var level8 = null;
  var level8Loading = null;
  // Dec 15, 2026: career personal bests under each name, one small file per level tab.
  // Dec 16, 2026: club under each name, per-row PB lines (name + club) for names shared on a board, and search by club.
  // Dec 17, 2026: per-level clubs/clubs-*.json files, in-place PB & club patching, chunked row rendering, and debounced search.
  var pbRows = {};
  var pbSpb = {};
  var pbSrows = {};
  var clubMaps = {};
  var clubLoaded = {};
  var clubLoading = {};
  var pbData = {};
  var pbLoading = {};
  var PB_EVENTS = [["vt", "VT", "vt"], ["ub", "UB", "ub"], ["bb", "BB", "bb"], ["fx", "FX", "fx"], ["aa", "AA", "aa"]];

  var renderGen = 0;
  var prevRender = null;
  var currentRows = [];
  var renderedCount = 0;
  var currentQuery = "";
  var currentStar = "all";
  var INITIAL_CHUNK = 120;
  var MORE_CHUNK = 150;
  var sentinel = null;
  var sentinelIO = null;
  var profileAthlete = null;
  var fixKind = "missing";
  var meetData = {};
  var meetLoading = {};
  var FORM_LEVEL = {
    sr: "Elite", jr: "Elite", h1314: "HOPES", h1112: "HOPES",
    "10": "Level 10", "9": "Level 9", "8": "Level 8",
    "7": "Level 7", "6": "Level 6", "5": "Level 5", "4": "Level 4", "3": "Level 3"
  };
  var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SUBMIT_URL = "https://d1gymrecruits-submissions.thefivegym.workers.dev/api/submit";

  function loadPb(lv) {
    if (isLower(lv)) return Promise.resolve(null);
    if (pbData[lv]) return Promise.resolve(pbData[lv]);
    if (pbLoading[lv]) return pbLoading[lv];
    pbLoading[lv] = fetch("/pb/pb-" + lv + ".json?v=" + encodeURIComponent((data && data.updated) || "20261215pb2"), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        pbData[lv] = (json && json.pb) || {};
        pbRows[lv] = (json && json.rows) || {};
        // Seasonal personal bests (Dec 23, 2026): spb by name, srows for names shared on a board.
        pbSpb[lv] = (json && json.spb) || {};
        pbSrows[lv] = (json && json.srows) || {};
        if (lv === level) {
          patchPbsInPlace();
          if (profileAthlete) fillProfile(profileAthlete);
        }
        return pbData[lv];
      })
      .catch(function () { pbLoading[lv] = null; });
    return pbLoading[lv];
  }

  function loadMeets(lv) {
    if (isLower(lv)) return Promise.resolve();
    if (meetData[lv] || meetLoading[lv]) return meetLoading[lv] || Promise.resolve();
    meetLoading[lv] = fetch("/meets/meets-" + lv + ".json?v=20261221meets1", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        meetData[lv] = (json && json.meets) || {};
        if (lv === level) { patchMeetsInPlace(); if (profileAthlete) fillProfile(profileAthlete); }
      })
      .catch(function () { meetLoading[lv] = null; meetData[lv] = {}; });
    return meetLoading[lv];
  }

  function loadClubs(lv) {
    if (isLower(lv)) return;
    if (clubLoaded[lv] || clubLoading[lv]) return;
    var ver = encodeURIComponent((data && data.updated) || "20261217club");
    clubLoading[lv] = fetch("/clubs/clubs-" + lv + ".json?v=" + ver, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        var boards = (json && json.boards) || {};
        Object.keys(boards).forEach(function (k) {
          var m = {};
          boards[k].forEach(function (row) { m[row[0] + "|" + row[1] + "|" + row[2]] = row[3] || ""; });
          clubMaps[k] = m;
        });
        clubLoaded[lv] = true;
        if (lv === level) {
          var q = document.getElementById("rk-search").value.trim();
          if (q) renderTable(true);
          else patchClubsInPlace();
          if (profileAthlete) {
            profileAthlete._club = clubOf(profileAthlete) || profileAthlete._club || "";
            fillProfile(profileAthlete);
          }
        }
      })
      .catch(function () { clubLoading[lv] = null; });
  }

  function clubOf(athlete) {
    // Levels 3-7 (Dec 22, 2026 demo): club, personal bests and meets are written on each row of rankings-l3..l7.json.
    if (isLower(level) && athlete && typeof athlete.club === "string") return athlete.club;
    // Levels 8-9 (Dec 23, 2026): ranked by Personal Best, so tied gymnasts can share a rank; each row carries her
    // own club, which keeps same-name gymnasts apart where name + rank + stars would not.
    if ((level === "8" || level === "9") && athlete && typeof athlete.club === "string") return athlete.club;
    var m = clubMaps[level + "|" + (board === "aa" ? "aa" : BOARDS[board].key)];
    if (!m) return "";
    return m[athlete.name + "|" + athlete.rank + "|" + athlete.stars] || "";
  }

  function pbScore(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    var t = String(Math.round(n * 1000) / 1000);
    return t.indexOf(".") === -1 ? t + ".0" : t;
  }

  function pbRecord(athlete) {
    if (isLower(level)) return (athlete && athlete.pb) || null;
    var map = pbData[level];
    var rec = map && map[athlete.name];
    // Shared names: her own line, keyed by name + club (then by her row if the club is missing).
    var rows = pbRows[level];
    if (rows) {
      var club = athlete._club || "";
      var own = (club && rows[athlete.name + "|" + club]) || rows[athlete.name + "|#" + athlete.rank + "|" + athlete.stars];
      if (own) rec = own;
    }
    return rec || null;
  }

  // Seasonal personal bests (Dec 23, 2026): { "2026-27": {vt..aa}, "2025-26": {...} } at her current level,
  // within the rolling two-season window. Same lookup order as pbRecord.
  function spbRecord(athlete, lowerEventRow) {
    if (!athlete) return null;
    if (isLower(level)) {
      if (athlete.spb) return athlete.spb;
      return (lowerEventRow && lowerEventRow.spb) || null;
    }
    var map = pbSpb[level];
    var rec = map && map[athlete.name];
    var rows = pbRows[level];
    var srows = pbSrows[level];
    if (rows && srows) {
      var club = athlete._club || "";
      var key = (club && rows[athlete.name + "|" + club]) ? athlete.name + "|" + club
        : (rows[athlete.name + "|#" + athlete.rank + "|" + athlete.stars] ? athlete.name + "|#" + athlete.rank + "|" + athlete.stars : "");
      if (key && srows[key]) rec = srows[key];
    }
    return rec || null;
  }
  function seasonShort(key) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(key || ""));
    return m ? m[1].slice(2) + "\u2013" + m[2] : String(key || "");
  }
  function seasonLong(key) {
    return String(key || "").replace("-", "\u2013");
  }
  function spbVal(seasonRec, ev) {
    if (!seasonRec) return null;
    var raw = seasonRec[ev];
    var val = Array.isArray(raw) ? raw[0] : raw;
    return pbScore(val);
  }

  function pbHtml(athlete) {
    var rec = pbRecord(athlete);
    if (!rec) return "";
    var evHtml = "";
    var aaHtml = "";
    var spoken = [];
    for (var i = 0; i < PB_EVENTS.length; i++) {
      var ev = PB_EVENTS[i];
      var raw = rec[ev[0]];
      if (raw == null) continue;
      var val = Array.isArray(raw) ? raw[0] : raw;
      var tag = Array.isArray(raw) ? raw[1] : null;
      var text = pbScore(val);
      if (!text) continue;
      var onCls = ev[0] === board ? " rk-pb-on" : "";
      var tagHtml = tag ? '<span class="rk-pb-tag">' + escapeText(tag) + "</span>" : "";
      if (ev[0] === "aa") {
        aaHtml = '<span class="rk-pb-item rk-pb-aa' + onCls + '"><span class="rk-pb-ev">' + ev[1] + "</span> " + text + tagHtml + "</span>";
      } else {
        evHtml += '<span class="rk-pb-item' + onCls + '"><span class="rk-pb-ev">' + ev[1] + "</span> " + text + tagHtml + "</span>";
      }
      spoken.push(ev[1] + " " + text + (tag ? " at " + tag : ""));
    }
    if (!evHtml && !aaHtml) return "";
    var listHtml = (evHtml ? '<span class="rk-pb-events">' + evHtml + "</span>" : "") + aaHtml;
    return '<span class="rk-pb" aria-label="Personal bests: ' + escapeText(spoken.join(", ")) + '">' +
      '<span class="rk-pb-lbl"><span class="rk-pb-long">Personal bests</span><span class="rk-pb-short" aria-hidden="true">PB</span></span>' +
      '<span class="rk-pb-vals"><span class="rk-pb-list">' + listHtml + "</span></span></span>";
  }

  function pbElement(athlete) {
    var h = pbHtml(athlete);
    if (!h) return null;
    var tmp = document.createElement("span");
    tmp.innerHTML = h;
    return tmp.firstChild;
  }

  function patchPbsInPlace() {
    var body = document.getElementById("rk-body");
    if (!body) return;
    var trs = body.children;
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      var athlete = tr._athlete;
      if (!athlete) continue;
      var nameTd = tr.children[1];
      if (!nameTd) continue;
      var pb = pbElement(athlete);
      if (!pb) continue;
      var existing = nameTd.querySelector(".rk-pb");
      if (existing) nameTd.replaceChild(pb, existing);
      else nameTd.appendChild(pb);
      nameTd.classList.add("rk-has-pb");
      patchBestCell(tr, athlete);
    }
  }

  function patchBestCell(tr, athlete) {
    if (starsOn() || !tr.children[2]) return;
    tr.children[2].innerHTML = bestScoreHtml(athlete);
  }

  function patchMeetsInPlace() {
    var body = document.getElementById("rk-body");
    if (!body) return;
    var trs = body.children;
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      var athlete = tr._athlete;
      if (!athlete || !tr.children[2]) continue;
      var lbl = tr.children[2].querySelector(".rk-best-meets");
      if (!lbl) continue;
      var subText = meetsSubText(athlete);
      lbl.innerHTML = subText + ' <span class="rk-best-chev" aria-hidden="true">&#8250;</span>';
      var wrap = tr.children[2].querySelector(".rk-best-wrap");
      if (wrap) {
        var base = wrap.getAttribute("data-aria-base");
        if (base) wrap.setAttribute("aria-label", base + ", " + subText);
      }
    }
  }

  function patchClubsInPlace() {
    var body = document.getElementById("rk-body");
    if (!body) return;
    var rowsMap = pbRows[level];
    var trs = body.children;
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      var athlete = tr._athlete;
      if (!athlete) continue;
      var club = clubOf(athlete);
      athlete._club = club;
      if (!club) continue;
      var nameTd = tr.children[1];
      if (!nameTd) continue;
      var existingClub = nameTd.querySelector(".rk-club");
      if (!existingClub) {
        var clubEl = document.createElement("span");
        clubEl.className = "rk-club";
        clubEl.textContent = club;
        clubEl.title = club;
        var pbEl = nameTd.querySelector(".rk-pb");
        if (pbEl) nameTd.insertBefore(clubEl, pbEl);
        else nameTd.appendChild(clubEl);
      } else if (existingClub.textContent !== club) {
        existingClub.textContent = club;
        existingClub.title = club;
      }
      // Shared names: refresh PB line if club disambiguates a per-row PB.
      if (rowsMap && rowsMap[athlete.name + "|" + club]) {
        var updatedPb = pbElement(athlete);
        if (updatedPb) {
          var curPb = nameTd.querySelector(".rk-pb");
          if (curPb) nameTd.replaceChild(updatedPb, curPb);
          else nameTd.appendChild(updatedPb);
          nameTd.classList.add("rk-has-pb");
        }
      }
      patchBestCell(tr, athlete);
    }
  }

  function loadLevel8() {
    if (level8) return Promise.resolve(level8);
    if (level8Loading) return level8Loading;
    var v = (data && data.updated) ? "?v=" + encodeURIComponent(data.updated) : "";
    level8Loading = fetch("/rankings-l8.json" + v, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) { level8 = json; return json; })
      .catch(function (e) { level8Loading = null; throw e; });
    return level8Loading;
  }

  function loadLower(lv) {
    if (lowerData[lv]) return Promise.resolve(lowerData[lv]);
    if (lowerLoading[lv]) return lowerLoading[lv];
    lowerLoading[lv] = fetch("/rankings-l" + lv + ".json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) { lowerData[lv] = json; return json; })
      .catch(function () { lowerLoading[lv] = null; lowerData[lv] = { athletes: [], event_boards: {} }; return lowerData[lv]; });
    return lowerLoading[lv];
  }

  function cleanLevel(value) {
    value = String(value || "").toLowerCase();
    if (isLower(value)) return value;
    return value === "h1314" || value === "h1112" || value === "9" || value === "8" || value === "sr" || value === "jr" ? value : "10";
  }

  function levelFromUrl() {
    try {
      return cleanLevel(new URLSearchParams(window.location.search).get("level"));
    } catch (e) {
      return "10";
    }
  }

  function section() {
    var empty = { athletes: [], event_boards: {} };
    if (level === "9") return (data && data.level9) || empty;
    if (level === "8") return level8 || empty;
    if (isLower(level)) return lowerData[level] || empty;
    if (level === "sr") return (data && data.senior_elite) || empty;
    if (level === "jr") return (data && data.junior_elite) || empty;
    if (level === "h1314") return (data && data.hopes_1314) || empty;
    if (level === "h1112") return (data && data.hopes_1112) || empty;
    return data || empty;
  }

  function paintLevels() {
    document.querySelectorAll("#rk-level-tabs button").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-level") === level ? "true" : "false");
    });
    var levelSelect = document.getElementById("rk-level-select");
    if (levelSelect && levelSelect.value !== level) levelSelect.value = level;
    document.body.classList.toggle("rk-level9", level === "9");
    document.body.classList.toggle("rk-level8", level === "8");
    document.body.classList.toggle("rk-senior", level === "sr");
    document.body.classList.toggle("rk-junior", level === "jr");
    document.body.classList.toggle("rk-h1314", level === "h1314");
    document.body.classList.toggle("rk-h1112", level === "h1112");
    LOWER.forEach(function (lv) { document.body.classList.toggle("rk-level" + lv, level === lv); });
    document.body.classList.toggle("rk-lower", isLower(level));
    document.body.classList.toggle("rk-nostars", !starsOn());
    paintStarsUi();
  }

  // Stars only on Level 10 (Dec 22, 2026 demo). Other boards show her best score instead.
  function paintStarsUi() {
    var filter = document.getElementById("rk-stars-filter");
    if (filter) filter.hidden = !starsOn();
    var sel = document.getElementById("rk-stars");
    if (!starsOn() && sel && sel.value !== "all") sel.value = "all";
    if (!starsOn() && sortKey === "stars" && sortDir === "desc") { /* keep */ }
    var col = document.getElementById("rk-col3");
    if (col) col.textContent = starsOn() ? "Stars" : (board === "aa" ? "Best AA" : "Best Score");
    var ps = document.getElementById("mp-profile-stars");
    if (ps) ps.hidden = !starsOn();
  }

  function bestScoreValue(athlete) {
    var rec = pbRecord(athlete);
    if (!rec) return null;
    var raw = rec[board === "aa" ? "aa" : board];
    var val = Array.isArray(raw) ? raw[0] : raw;
    var n = Number(val);
    return isFinite(n) && n > 0 ? n : null;
  }

  function meetsSubText(athlete) {
    var mCount = athleteMeets(athlete).length;
    return mCount > 0 ? (mCount === 1 ? "1 meet" : mCount + " meets") : "View meets";
  }

  function bestScoreHtml(athlete) {
    var n = bestScoreValue(athlete);
    var text = n === null ? "\u2014" : pbScore(n);
    var label = board === "aa" ? "Best all-around" : "Best " + BOARDS[board].label.toLowerCase() + " score";
    var base = label + " " + text;
    var subText = meetsSubText(athlete);
    return '<button type="button" class="rk-best-wrap" data-aria-base="' + escapeText(base) + '" aria-label="' + escapeText(base + ", " + subText) + '">' +
      '<span class="rk-best">' + text + '</span>' +
      '<span class="rk-best-meets">' + subText + ' <span class="rk-best-chev" aria-hidden="true">&#8250;</span></span>' +
      '</button>';
  }

  function starCellHtml(athlete) {
    var subText = meetsSubText(athlete);
    var n = starNumber(athlete.stars);
    if (n === null) {
      return '<div class="rk-star-cell"><div class="rk-nr-row">' + starHtml(athlete.stars) + '</div>' +
        '<button type="button" class="rk-best-wrap rk-star-meets-btn" data-aria-base="Not Ranked" aria-label="Not Ranked, ' + subText + '">' +
        '<span class="rk-best-meets">' + subText + ' <span class="rk-best-chev" aria-hidden="true">&#8250;</span></span>' +
        '</button></div>';
    }
    var base = starLabel(n);
    return '<button type="button" class="rk-best-wrap rk-star-wrap" data-aria-base="' + escapeText(base) + '" aria-label="' + escapeText(base + ", " + subText) + '">' +
      starHtml(athlete.stars) +
      '<span class="rk-best-meets">' + subText + ' <span class="rk-best-chev" aria-hidden="true">&#8250;</span></span>' +
      '</button>';
  }

  function paintLaunch() {
    var box = document.getElementById("rk-launch");
    if (!box) return;
    var sec = section();
    var show = isLower(level) && !((sec.athletes && sec.athletes.length) || false);
    box.hidden = !show;
    var wrap = document.getElementById("rk-board");
    if (wrap) wrap.hidden = show;
    var hint = document.querySelector(".rk-name-hint");
    if (hint) hint.hidden = show;
    if (!show) return;
    var label = LEVEL_LABELS[level];
    document.getElementById("rk-launch-kicker").textContent = label + " \u00b7 National score rankings";
    document.getElementById("rk-launch-title").textContent = "The " + label + " board is ready for scores";
    document.getElementById("rk-launch-copy").textContent = "No " + label + " results are on the board yet. Parents and coaches (18+) can add a " + label + " meet directly, and gymnasts will be ranked here by score as results come in.";
    var btn = document.getElementById("rk-launch-btn");
    btn.setAttribute("data-level-pick", label);
    btn.innerHTML = "Missing a score? Submit a " + label + " meet <span aria-hidden=\"true\">&rarr;</span>";
  }

  function selectLevel(next, push) {
    level = cleanLevel(next);
    if (push && window.history && window.history.pushState) {
      var url = new URL(window.location.href);
      if (level !== "10") url.searchParams.set("level", level);
      else url.searchParams.delete("level");
      window.history.pushState({ level: level }, "", url.pathname + url.search + url.hash);
    }
    paintLevels();
    renderTable(true);
    if (level === "8" && !level8 && data) showLevel8();
    if (isLower(level) && !lowerData[level] && data) loadLower(level).then(function () { if (isLower(level)) renderTable(true); });
  }

  function showLevel8() {
    var countEl = document.getElementById("rk-count");
    if (countEl) { countEl.hidden = false; countEl.textContent = "Loading Level 8\u2026"; }
    loadLevel8().then(function () {
      if (level === "8") { renderTable(true); renderMethod(); }
    }).catch(function () {
      var btn = document.querySelector('#rk-level-tabs button[data-level="8"]');
      if (btn) btn.hidden = true;
      if (level === "8") selectLevel("10", true);
    });
  }

  function boardFromUrl() {
    try {
      var value = (new URLSearchParams(window.location.search).get("event") || "").toLowerCase();
      return BOARDS[value] ? value : "aa";
    } catch (e) {
      return "aa";
    }
  }

  function boardRows() {
    var src = section();
    if (board !== "aa" && src.event_boards && src.event_boards[BOARDS[board].key]) {
      return src.event_boards[BOARDS[board].key];
    }
    return src.athletes || [];
  }

  function paintTabs() {
    document.querySelectorAll("#rk-board-tabs button").forEach(function (btn) {
      var on = btn.getAttribute("data-board") === board;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });
    var panel = document.getElementById("rk-board");
    if (panel) panel.setAttribute("aria-labelledby", "rk-tab-" + board);
  }

  function selectBoard(next, push) {
    if (!BOARDS[next]) next = "aa";
    board = next;
    if (push && window.history && window.history.pushState) {
      var url = new URL(window.location.href);
      if (board === "aa") url.searchParams.delete("event");
      else url.searchParams.set("event", board);
      window.history.pushState({ board: board }, "", url.pathname + url.search + url.hash);
    }
    paintTabs();
    syncStarFilter();
    renderTable(true);
  }

  // Event boards have no Not Ranked entries, so hide that option there.
  // If it was selected, fall back to All ratings.
  function syncStarFilter() {
    var nr = document.getElementById("rk-stars-nr");
    if (!nr) return;
    var eventBoard = board !== "aa";
    nr.hidden = eventBoard;
    nr.disabled = eventBoard;
    var select = document.getElementById("rk-stars");
    if (eventBoard && select && select.value === "NR") select.value = "all";
  }

  // Stars come in half steps (5, 4.5, 4 ... 1). "NR" or null means Not Ranked.
  function starNumber(stars) {
    if (stars === "NR" || stars == null || stars === "") return null;
    var n = Math.round(Number(stars) * 2) / 2;
    if (!isFinite(n) || n <= 0) return null;
    return Math.min(5, n);
  }

  function starLabel(stars) {
    var n = starNumber(stars);
    if (n === null) return "Not Ranked";
    return n + (n === 1 ? " star" : " stars");
  }

  var STAR_CACHE = {};
  function starHtml(stars) {
    var n = starNumber(stars);
    if (n === null) {
      return '<span class="rk-nr">Not Ranked</span>' +
        '<button type="button" class="rk-info-btn rk-nr-info" aria-label="What does Not Ranked mean?" aria-haspopup="dialog" aria-controls="nr-dialog"><span aria-hidden="true">i</span></button>';
    }
    var key = Math.round(n * 10);
    if (!STAR_CACHE[key]) {
      var lbl = starLabel(n);
      STAR_CACHE[key] = '<span class="rk-stars" role="img" aria-label="' + lbl + '" title="' + lbl + '">' +
        '<svg class="rk-stars-svg" viewBox="0 0 130 24" aria-hidden="true" focusable="false"><use href="#rk-sr-' + key + '"/></svg></span>';
    }
    return STAR_CACHE[key];
  }

  function matches(athlete, query, star) {
    if (!starsOn()) star = "all";
    if (star === "NR" && starNumber(athlete.stars) !== null) return false;
    if (star !== "all" && star !== "NR" && starNumber(athlete.stars) !== Number(star)) return false;
    if (!query) return true;
    if (athlete.name.toLowerCase().indexOf(query) !== -1) return true;
    // Dec 16, 2026: a search can also match the gymnast's club (partial, any case).
    var c = clubOf(athlete);
    return !!c && c.toLowerCase().indexOf(query) !== -1;
  }

  function starValue(stars) {
    var n = starNumber(stars);
    return n === null ? 0 : n;
  }

  function compare(a, b) {
    var dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "name") return dir * a.name.localeCompare(b.name);
    if (sortKey === "stars" && !starsOn()) {
      var av = bestScoreValue(a), bv = bestScoreValue(b);
      var ds = (bv === null ? -1 : bv) - (av === null ? -1 : av);
      if (sortDir === "asc") ds = -ds;
      if (ds) return ds;
      return a.name.localeCompare(b.name);
    }
    if (sortKey === "stars") {
      var d = starValue(a.stars) - starValue(b.stars);
      if (d) return dir * d;
      return a.name.localeCompare(b.name);
    }
    var ar = a.rank == null ? 99999 : a.rank;
    var br = b.rank == null ? 99999 : b.rank;
    if (ar !== br) return dir * (ar - br);
    return a.name.localeCompare(b.name);
  }

  // Commitment badges (Dec 7, 2026): C = verbally committed, S = signed. The public file
  // carries only the letter; school and source stay in the private list.
  var STATUS = {
    C: "Committed: verbally committed to a college program",
    S: "Signed: signed with a college program"
  };

  function statusBadgeHtml(cs) {
    if (level === "8" || isLower(level)) return ""; // Level 8 and Levels 3-7 have no C/S marks
    if (cs !== "C" && cs !== "S") return "";
    return '<span class="rk-cs rk-cs-' + cs.toLowerCase() + '" role="img" aria-label="' + STATUS[cs] + '" title="' + STATUS[cs] + '">' + cs + "</span>";
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];

  // rankings.json "updated" is a YYYY-MM-DD date written in US Central time.
  function formatDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!m) return String(value || "");
    var month = MONTHS[Number(m[2]) - 1];
    if (!month) return String(value);
    return month + " " + Number(m[3]) + ", " + m[1];
  }

  // Instagram Story card (Dec 12, 2026): clicking a name builds her national rankings card from the
  // published file only: All-Around plus the four event boards of her own level tab.
  var EVENT_ORDER = [["vault", "Vault"], ["bars", "Bars"], ["beam", "Beam"], ["floor_exercise", "Floor"]];

  function pickRow(list, athlete) {
    if (!list) return { row: null, unknown: false };
    if (list.indexOf(athlete) !== -1) return { row: athlete, unknown: false };
    var same = list.filter(function (a) { return a.name === athlete.name; });
    if (same.length > 1) same = same.filter(function (a) { return (a.cs || "") === (athlete.cs || ""); });
    if (same.length === 1) return { row: same[0], unknown: false };
    return { row: null, unknown: same.length > 1 };
  }

  function profileFor(athlete) {
    var src = section();
    var aaList = src.athletes || [];
    var aaPick = pickRow(aaList, athlete);
    var aaRow = aaPick.row;
    var total = aaList.filter(function (a) { return a.rank != null; }).length;
    var events = EVENT_ORDER.map(function (pair) {
      var list = (src.event_boards && src.event_boards[pair[0]]) || [];
      var pick = pickRow(list, athlete);
      return {
        label: pair[1],
        rank: pick.row && pick.row.rank != null ? pick.row.rank : null,
        stars: pick.row ? pick.row.stars : "NR",
        total: list.filter(function (a) { return a.rank != null; }).length,
        unknown: pick.unknown
      };
    });
    var rec = pbRecord(athlete) || {};
    return {
      name: athlete.name,
      cs: athlete.cs === "C" || athlete.cs === "S" ? athlete.cs : "",
      level: level,
      updated: data && data.updated,
      // Dec 16, 2026: the gym exactly as the tapped row shows it (per board and per row, so same-name girls keep their own gym), for the story card.
      club: clubOf(athlete) || athlete._club || "",
      aa: { rank: aaRow ? aaRow.rank : null, stars: aaRow ? aaRow.stars : athlete.stars, total: total },
      events: events,
      pb: { vt: rec.vt, ub: rec.ub, bb: rec.bb, fx: rec.fx, aa: rec.aa },
      // Clicked from an event tab: open that event's single-board card; from All-Around: open the full card.
      defaultMode: board === "aa" ? "full" : ({ vt: "vault", ub: "bars", bb: "beam", fx: "floor" })[board] || "full"
    };
  }

  function openStoryCard(athlete, opener) {
    if (!data || !window.D1StoryCard) return;
    Promise.resolve(loadPb(level)).then(function () {
      window.D1StoryCard.open(profileFor(athlete), opener);
    });
  }

  function formatShortDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!m) return String(value || "");
    return SHORT_MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function seasonStart(date) {
    var m = /^(\d{4})-(\d{2})/.exec(String(date || ""));
    if (!m) return null;
    var y = Number(m[1]);
    var mo = Number(m[2]);
    return mo >= 8 ? y : y - 1;
  }

  function seasonLabel(start) {
    if (!start) return "";
    return start + "–" + String(start + 1).slice(2);
  }

  function athleteMeets(athlete) {
    if (isLower(level)) {
      return ((athlete && athlete.meets) || []).map(function (row) {
        return { date: row[0], meet: row[1], season: seasonStart(row[0]) };
      }).filter(function (row) { return row.date && row.meet; });
    }
    var map = meetData[level] || {};
    var club = athlete._club || clubOf(athlete) || "";
    var rows = (club && map[athlete.name + "|" + club]) || map[athlete.name] || [];
    return rows.map(function (row) {
      return { date: row[0], meet: row[1], season: seasonStart(row[0]) };
    }).filter(function (row) { return row.date && row.meet; });
  }

  function starGlyphs(stars) {
    var n = starNumber(stars);
    if (n === null) return "Not Ranked";
    var out = "";
    for (var i = 1; i <= 5; i++) {
      if (n >= i) out += "★";
      else if (n >= i - 0.5) out += "½";
      else out += "☆";
    }
    return out + " (" + n + "★)";
  }

  // Event rank switcher inside the athlete pop-up (Dec 23, 2026): the rank shown is read straight from the
  // published board for that event (the same rows and precomputed ranks the main table displays), so it
  // matches the table 1-for-1 for every level, including ties.
  var profileEvent = "aa";
  var profileBoard = "aa";
  function rowsForBoard(b) {
    var src = section();
    if (b !== "aa" && src.event_boards && src.event_boards[BOARDS[b].key]) return src.event_boards[BOARDS[b].key];
    return src.athletes || [];
  }
  function clubOnBoard(row, b) {
    if (!row) return "";
    if (typeof row.club === "string") return row.club;
    var m = clubMaps[level + "|" + (b === "aa" ? "aa" : BOARDS[b].key)];
    if (!m) return "";
    return m[row.name + "|" + row.rank + "|" + row.stars] || "";
  }
  function rowOnBoard(athlete, b) {
    var list = rowsForBoard(b);
    if (b === profileBoard && list.indexOf(athlete) !== -1) return athlete;
    var same = list.filter(function (a) { return a.name === athlete.name; });
    if (same.length === 1) return same[0];
    if (!same.length) return null;
    var club = athlete._club || clubOnBoard(athlete, profileBoard) || "";
    if (club) {
      var byClub = same.filter(function (a) { return clubOnBoard(a, b) === club; });
      if (byClub.length === 1) return byClub[0];
      if (byClub.length > 1) same = byClub;
    }
    var byCs = same.filter(function (a) { return (a.cs || "") === (athlete.cs || ""); });
    if (byCs.length === 1) return byCs[0];
    return null;
  }
  function paintProfileRank(athlete) {
    var b = profileEvent;
    var row = rowOnBoard(athlete, b);
    var rank = row && row.rank != null && isFinite(Number(row.rank)) ? row.rank : null;
    var total = rowsForBoard(b).filter(function (a) { return a.rank != null && isFinite(Number(a.rank)); }).length;
    var short = b === "aa" ? "AA" : b.toUpperCase();
    document.getElementById("mp-profile-rank").textContent = rank == null ? "\u2014" : "#" + rank;
    var rankOf = document.getElementById("mp-profile-rank-of");
    if (rankOf) {
      rankOf.hidden = total <= 0;
      rankOf.textContent = total > 0 ? "of " + fmtInt(total) + " ranked \u00b7 " + short : "";
      if (rank == null && total > 0) rankOf.textContent = "Unranked \u00b7 of " + fmtInt(total) + " ranked \u00b7 " + short;
    }
  }
  var pbGrid = document.getElementById("mp-pb-grid");
  if (pbGrid) {
    pbGrid.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("button[data-event]");
      if (!btn || !profileAthlete) return;
      var ev = btn.getAttribute("data-event");
      if (!BOARDS[ev]) return;
      profileEvent = ev;
      Array.prototype.forEach.call(pbGrid.querySelectorAll("button[data-event]"), function (x) {
        var on = x === btn;
        x.classList.toggle("mp-pb-on", on);
        x.setAttribute("aria-pressed", on ? "true" : "false");
      });
      paintProfileRank(profileAthlete);
    });
  }

  function fillProfile(athlete) {
    var club = athlete._club || clubOf(athlete) || "";
    var rec = pbRecord(athlete) || {};
    // Levels 3-7 event-board rows carry no pb; use her All-Around row so the boxes show her scores there too.
    var lowerEventRow = null;
    if (isLower(level) && profileBoard !== "aa" && (!athlete.pb || !athlete.meets)) {
      lowerEventRow = rowOnBoard(athlete, "aa");
      if (!athlete.pb && lowerEventRow && lowerEventRow.pb) rec = lowerEventRow.pb;
    }
    document.getElementById("mp-profile-name").textContent = athlete.name;
    document.getElementById("mp-profile-meta").textContent = club || "";
    document.getElementById("mp-profile-meta").hidden = !club;
    var lvlBadge = document.getElementById("mp-profile-level");
    if (lvlBadge) lvlBadge.textContent = LEVEL_LABELS[level] || "";
    document.getElementById("mp-profile-stars").textContent = starGlyphs(athlete.stars);
    document.getElementById("mp-profile-stars").hidden = !starsOn();
    // Event rank switcher (Dec 23, 2026): each PB box is a button; the tapped event's rank shows top-right.
    var spb = spbRecord(athlete, lowerEventRow) || {};
    var seasons = Object.keys(spb).filter(function (k) { return spb[k] && typeof spb[k] === "object"; }).sort().reverse();
    var both = seasons.length >= 2;
    var pbBits = [["vt", "VT"], ["ub", "UB"], ["bb", "BB"], ["fx", "FX"], ["aa", "AA"]].map(function (pair) {
      var raw = rec[pair[0]];
      var val = Array.isArray(raw) ? raw[0] : raw;
      var text = pbScore(val) || "\u2014";
      var on = pair[0] === profileEvent;
      var inner;
      var spoken = BOARDS[pair[0]].label + " personal best " + text;
      if (both) {
        // Both seasons at her current level: newest season on top, prior season muted underneath, same button.
        var cur = spbVal(spb[seasons[0]], pair[0]) || "\u2014";
        var prev = spbVal(spb[seasons[1]], pair[0]) || "\u2014";
        inner = '<span class="ev">' + pair[1] + '</span>' +
          '<span class="spb-cur"><span class="spb-yr">' + escapeText(seasonShort(seasons[0])) + '</span><span class="val">' + escapeText(cur) + '</span></span>' +
          '<span class="spb-prev"><span class="spb-yr">' + escapeText(seasonShort(seasons[1])) + '</span><span class="spb-pval">' + escapeText(prev) + '</span></span>';
        spoken = BOARDS[pair[0]].label + " season best " + seasonLong(seasons[0]) + " " + cur + ", " + seasonLong(seasons[1]) + " " + prev;
      } else {
        inner = '<span class="ev">' + pair[1] + '</span><span class="val">' + escapeText(text) + "</span>";
      }
      return '<button type="button" class="mp-pb' + (pair[0] === "aa" ? " mp-pb-aa" : "") + (on ? " mp-pb-on" : "") + (both ? " mp-pb-cmp" : "") +
        '" data-event="' + pair[0] + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' +
        escapeText(spoken + ". Show her " + BOARDS[pair[0]].label + " rank") +
        '">' + inner + "</button>";
    }).join("");
    document.getElementById("mp-pb-grid").innerHTML = pbBits;
    var pbHead = document.querySelector("#mp-profile .mp-pb-head span");
    if (pbHead) {
      pbHead.textContent = both ? "Season bests \u00b7 " + seasonLong(seasons[0]) + " vs " + seasonLong(seasons[1])
        : (seasons.length === 1 ? seasonLong(seasons[0]) + " Season Best \u00b7 At her current level" : "Personal bests");
    }
    document.getElementById("mp-pb-grid").classList.toggle("mp-pb-grid-cmp", both);
    paintProfileRank(athlete);

    // Meets Counted (Dec 23, 2026): every counted season, grouped by season, newest season first and newest meet
    // first inside each season, so earlier seasons stay visible once a new season starts. The total matches
    // the "X meets" count on her row.
    var meets = athleteMeets(lowerEventRow && !athlete.meets && lowerEventRow.meets ? lowerEventRow : athlete).slice().sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });
    var title = document.getElementById("mp-meets-title");
    var count = document.getElementById("mp-meets-count");
    var list = document.getElementById("mp-meets-list");
    var empty = document.getElementById("mp-meets-empty");
    var groups = [];
    var bySeason = {};
    meets.forEach(function (m) {
      var s = m.season || 0;
      if (!bySeason[s]) { bySeason[s] = []; groups.push(s); }
      bySeason[s].push(m);
    });
    groups.sort(function (a, b) { return b - a; });
    title.textContent = meets.length ? "Meets Counted (" + meets.length + ")" : "Meets Counted";
    count.textContent = meets.length + (meets.length === 1 ? " Meet" : " Meets");
    empty.hidden = meets.length > 0;
    empty.textContent = meets.length ? "" : "No meets on file yet";
    list.innerHTML = groups.map(function (s) {
      var head = s ? '<div class="mp-season">' + escapeText(seasonLabel(s)) + " Season</div>" : "";
      return '<div class="mp-season-group">' + head + bySeason[s].map(function (m) {
        return '<div class="mp-meet"><span class="mp-meet-name">' + escapeText(m.meet) +
          '</span><span class="mp-meet-date">' + escapeText(formatShortDate(m.date)) + "</span></div>";
      }).join("") + "</div>";
    }).join("");
  }

  function openDialog(dialog) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    document.documentElement.classList.add("hwr-modal-open");
  }

  function closeDialog(dialog) {
    if (!dialog.open) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  // Marquee Advertising footer inside the athlete pop-up (Dec 23, 2026): the $499/mo "Every Search" spot
  // moved from the search results row into the bottom of her profile card, so search results stay clean.
  function fillProfileAd(tries) {
    var box = document.getElementById("mp-profile-ad");
    if (!box) return;
    var html = "";
    if (window.D1Ads && typeof window.D1Ads.searchSpotHtml === "function") {
      try { html = window.D1Ads.searchSpotHtml(board) || ""; } catch (e) { html = ""; }
    }
    if (!html && !(window.D1Ads && window.D1Ads.searchSpotHtml) && (tries || 0) < 20) {
      setTimeout(function () { fillProfileAd((tries || 0) + 1); }, 150);
    }
    if (box.innerHTML !== html) box.innerHTML = html;
    box.hidden = !html;
    if (html && window.D1Ads && typeof window.D1Ads.watchNode === "function") {
      try { window.D1Ads.watchNode(box); } catch (e) {}
    }
  }

  function openProfile(athlete, opener) {
    profileAthlete = athlete;
    profileBoard = board;
    profileEvent = BOARDS[board] ? board : "aa";
    athlete._club = athlete._club || clubOf(athlete);
    loadPb(level);
    loadMeets(level);
    fillProfile(athlete);
    fillProfileAd();
    var dialog = document.getElementById("mp-profile");
    dialog._opener = opener || document.activeElement;
    openDialog(dialog);
    document.getElementById("mp-profile-close").focus({ preventScroll: true });
  }

  function openStoryFromProfile() {
    if (!profileAthlete || !window.D1StoryCard) return;
    var athlete = profileAthlete;
    var opener = document.getElementById("mp-profile")._opener;
    closeDialog(document.getElementById("mp-profile"));
    Promise.resolve(loadPb(level)).then(function () {
      window.D1StoryCard.open(profileFor(athlete), opener);
    });
  }

  function defaultFormLevel() {
    return FORM_LEVEL[level] || "Level 10";
  }

  function resetForm(form) {
    form.reset();
    form.hidden = false;
    Array.prototype.forEach.call(form.querySelectorAll("[aria-invalid]"), function (el) {
      el.setAttribute("aria-invalid", "false");
    });
    var err = form.querySelector(".mp-error");
    if (err) { err.hidden = true; err.textContent = ""; }
    var fileName = form.querySelector(".mp-file-name");
    if (fileName) fileName.textContent = "No file selected";
    var submit = form.querySelector(".mp-submit");
    if (submit) { submit.disabled = false; submit.textContent = "Submit"; }
    var confirm = form.parentNode.querySelector(".mp-confirm");
    if (confirm) confirm.remove();
  }

  function closeMobileMenu() {
    var panel = document.getElementById("nav-menu-panel");
    var btn = document.getElementById("nav-menu-btn");
    if (panel && !panel.hidden) {
      panel.hidden = true;
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
  }

  function openAddForm(prefillName) {
    closeMobileMenu();
    var dialog = document.getElementById("mp-add");
    var form = document.getElementById("mp-add-form");
    resetForm(form);
    document.getElementById("add-level").value = defaultFormLevel();
    paintRecruitFields();
    var nameInput = document.getElementById("add-name");
    if (prefillName && nameInput) nameInput.value = prefillName;
    openDialog(dialog);
    (prefillName ? document.getElementById("add-club") : nameInput).focus({ preventScroll: true });
  }

  function openFixForm() {
    if (!profileAthlete) return;
    var dialog = document.getElementById("mp-fix");
    var form = document.getElementById("mp-fix-form");
    resetForm(form);
    fixKind = "missing";
    paintFixToggle();
    paintFixMode();
    var club = profileAthlete._club || clubOf(profileAthlete) || "";
    document.getElementById("fix-name").value = profileAthlete.name;
    document.getElementById("fix-club").value = club;
    document.getElementById("fix-level").value = defaultFormLevel();
    paintRecruitFields();
    document.getElementById("info-club").placeholder = club || "Current gym or club";
    document.getElementById("info-state").placeholder = "TX";
    closeDialog(document.getElementById("mp-profile"));
    openDialog(dialog);
    document.getElementById("fix-meet").focus({ preventScroll: true });
  }

  function paintFixToggle() {
    document.querySelectorAll("#mp-fix-toggle button").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-kind") === fixKind ? "true" : "false");
    });
  }

  function paintFixMode() {
    var pb = fixKind === "fix";
    var info = fixKind === "info";
    var help = document.getElementById("mp-fix-help");
    var meetLabel = document.getElementById("fix-meet-label");
    var dateLabel = document.getElementById("fix-date-label");
    var clubRow = document.getElementById("fix-club-row");
    var meetFields = document.getElementById("mp-fix-meet-fields");
    var infoFields = document.getElementById("mp-fix-info-fields");
    if (help) {
      help.textContent = info
        ? "Only fill in the fields that need to be updated."
        : pb
          ? "Correct a Personal Best. Include the meet name and the month and year where that PB was set."
          : "Add a meet that is missing from Meets Counted. Enter the meet name, month and year, and her scores.";
    }
    if (meetLabel) meetLabel.innerHTML = (pb ? "Meet where this PB was set" : "Meet name") + ' <span class="mp-req">required</span>';
    if (dateLabel) dateLabel.innerHTML = (pb ? "Month & year of that meet" : "Meet month & year") + ' <span class="mp-req">required</span>';
    if (clubRow) clubRow.hidden = info;
    if (meetFields) meetFields.hidden = info;
    if (infoFields) infoFields.hidden = !info;
    paintRecruitFields();
  }

  function showFormError(form, msg, field) {
    var err = form.querySelector(".mp-error");
    err.hidden = false;
    err.textContent = msg;
    if (field) {
      field.setAttribute("aria-invalid", "true");
      field.focus();
    }
  }

  function showConfirm(form, dialog) {
    form.hidden = true;
    var card = document.createElement("div");
    card.className = "mp-confirm";
    card.setAttribute("role", "status");
    card.tabIndex = -1;
    card.innerHTML = "<h3>Thanks, we got your submission</h3>" +
      "<p>Meet scores are easily verifiable against official posted results, and any ranking with false scores or fabricated data will be flagged for removal.</p>" +
      '<button type="button" class="mp-confirm-close">Close</button>';
    form.parentNode.appendChild(card);
    card.querySelector(".mp-confirm-close").addEventListener("click", function () { closeDialog(dialog); });
    card.focus();
  }

  function setSubmitting(form, on) {
    var submit = form.querySelector(".mp-submit");
    if (!submit) return;
    submit.disabled = !!on;
    submit.textContent = on ? "Submitting..." : "Submit";
  }

  function postSubmission(form, dialog, body) {
    setSubmitting(form, true);
    var err = form.querySelector(".mp-error");
    if (err) { err.hidden = true; err.textContent = ""; }
    return fetch(SUBMIT_URL, { method: "POST", body: body })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (json) {
          return { okHttp: r.ok, status: r.status, json: json || {} };
        });
      })
      .then(function (res) {
        if (res.okHttp && res.json && res.json.ok === true) {
          showConfirm(form, dialog);
          return;
        }
        setSubmitting(form, false);
        showFormError(form, (res.json && res.json.error) || "Could not submit. Please try again.");
      })
      .catch(function () {
        setSubmitting(form, false);
        showFormError(form, "Could not submit. Please try again.");
      });
  }

  function bindFileName(inputId, labelId) {
    var input = document.getElementById(inputId);
    var label = document.getElementById(labelId);
    input.addEventListener("change", function () {
      label.textContent = input.files && input.files[0] ? input.files[0].name : "No file selected";
    });
  }


  // Month + Year meet date (Dec 22, 2026 demo): parents often don't remember the exact day.
  function syncMonthYear(prefix, form) {
    var m = document.getElementById(prefix + "-month");
    var y = document.getElementById(prefix + "-year");
    var hidden = document.getElementById(prefix + "-date");
    if (!m || !y || !hidden) return true;
    if (!m.value || !y.value) {
      hidden.value = "";
      showFormError(form, "Please choose the meet month and year.", !m.value ? m : y);
      return false;
    }
    hidden.value = y.value + "-" + m.value;
    return true;
  }

  function appendScores(body, prefix) {
    ["vt", "ub", "bb", "fx", "aa"].forEach(function (k) {
      var el = document.getElementById(prefix + "-score-" + k);
      if (el && el.value.trim()) body.append("score_" + k, el.value.trim());
    });
  }

  // Graduating class and college commitment only apply to recruiting-age levels.
  function recruitLevel(value) {
    return /Level 9|Level 10|HOPES|Elite/i.test(String(value || ""));
  }

  function paintRecruitFields() {
    var addLv = document.getElementById("add-level");
    var addRow = document.getElementById("add-year-row");
    if (addLv && addRow) addRow.hidden = !recruitLevel(addLv.value);
    var fixLv = document.getElementById("fix-level");
    var show = !fixLv || recruitLevel(fixLv.value);
    ["info-year-row", "info-commit-row"].forEach(function (id) {
      var row = document.getElementById(id);
      if (row) row.hidden = !show;
    });
  }

  var EMAIL_RE = /^[^\s@<>()\[\],;:"]+@[^\s@<>()\[\],;:"]+\.[A-Za-z]{2,}$/;
  function checkEmail(form, id) {
    var el = document.getElementById(id);
    if (!el) return true;
    var v = el.value.trim();
    if (!v) { showFormError(form, "Please enter your email address so we can follow up if needed.", el); return false; }
    if (v.length > 254 || !EMAIL_RE.test(v)) { showFormError(form, "Please enter a valid email address, like name@example.com.", el); return false; }
    return true;
  }

  function bindAddForm() {
    var form = document.getElementById("mp-add-form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("add-name");
      var club = document.getElementById("add-club");
      var state = document.getElementById("add-state");
      var lv = document.getElementById("add-level");
      var meet = document.getElementById("add-meet");
      var date = document.getElementById("add-date");
      var proof = document.getElementById("add-proof");
      var required = [name, club, state, lv, meet];
      for (var i = 0; i < required.length; i++) {
        if (!required[i].value.trim()) {
          showFormError(form, "Please fill in every required field.", required[i]);
          return;
        }
      }
      if (!syncMonthYear("add", form)) return;
      if (!checkEmail(form, "add-email")) return;
      var ageOk = document.getElementById("add-age-ok");
      if (ageOk && !ageOk.checked) {
        showFormError(form, "Please confirm you are a parent, guardian, coach, or adult (18+).", ageOk);
        return;
      }
      var body = new FormData();
      body.append("kind", "add_gymnast");
      body.append("website", document.getElementById("add-website").value);
      body.append("gymnast_name", name.value.trim());
      body.append("club", club.value.trim());
      body.append("state", state.value.trim());
      body.append("level", lv.value);
      var gyEl = document.getElementById("add-grad-year");
      body.append("grad_year", gyEl ? gyEl.value.trim() : "");
      body.append("meet_name", meet.value.trim());
      body.append("meet_date", date.value);
      if (proof.files && proof.files[0]) body.append("proof", proof.files[0], proof.files[0].name);
      appendScores(body, "add");
      body.append("submitter_email", document.getElementById("add-email").value.trim());
      postSubmission(form, document.getElementById("mp-add"), body);
    });
  }

  function bindFixForm() {
    var form = document.getElementById("mp-fix-form");
    document.querySelectorAll("#mp-fix-toggle button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        fixKind = btn.getAttribute("data-kind");
        paintFixToggle();
        paintFixMode();
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var body = new FormData();
      body.append("website", document.getElementById("fix-website").value);
      body.append("gymnast_name", document.getElementById("fix-name").value.trim());
      body.append("level", document.getElementById("fix-level").value);
      if (fixKind === "info") {
        var club = document.getElementById("info-club");
        var state = document.getElementById("info-state");
        var year = document.getElementById("info-year");
        var commit = document.getElementById("info-commit");
        var infoProof = document.getElementById("info-proof");
        var filled = [club, state, year, commit].some(function (el) { return el.value.trim() !== ""; });
        if (!filled) {
          showFormError(form, "Please fill in at least one field that needs to be updated.", club);
          return;
        }
        if (!checkEmail(form, "fix-email")) return;
        if (year.value.trim()) {
          var y = Number(year.value);
          if (!isFinite(y) || y < 2026 || y > 2040) {
            showFormError(form, "Please enter a graduation year from 2026 to 2040.", year);
            return;
          }
        }
        var infoName = document.getElementById("info-name");
        if (infoName && infoName.value.trim()) body.append("info_name", infoName.value.trim());
        if (!recruitLevel(document.getElementById("fix-level").value)) { year.value = ""; commit.value = ""; }
        body.append("kind", "update_info");
        body.append("club", club.value.trim());
        body.append("state", state.value.trim());
        body.append("grad_year", year.value.trim());
        body.append("commitment", commit.value.trim());
        if (infoProof.files && infoProof.files[0]) body.append("info_proof", infoProof.files[0], infoProof.files[0].name);
        body.append("submitter_email", document.getElementById("fix-email").value.trim());
        postSubmission(form, document.getElementById("mp-fix"), body);
        return;
      }
      var meet = document.getElementById("fix-meet");
      var date = document.getElementById("fix-date");
      var proof = document.getElementById("fix-proof");
      if (!meet.value.trim()) {
        showFormError(form, fixKind === "fix" ? "Please fill in the meet where this PB was set." : "Please fill in the meet name.", meet);
        return;
      }
      if (!syncMonthYear("fix", form)) return;
      if (!checkEmail(form, "fix-email")) return;
      body.append("kind", fixKind === "fix" ? "fix_pb" : "missing_meet");
      body.append("club", document.getElementById("fix-club").value.trim());
      body.append("meet_name", meet.value.trim());
      body.append("meet_date", date.value);
      if (proof.files && proof.files[0]) body.append("proof", proof.files[0], proof.files[0].name);
      appendScores(body, "fix");
      body.append("submitter_email", document.getElementById("fix-email").value.trim());
      postSubmission(form, document.getElementById("mp-fix"), body);
    });
  }

  function bindProfileChrome() {
    ["mp-profile", "mp-add", "mp-fix"].forEach(function (id) {
      var dialog = document.getElementById(id);
      dialog.addEventListener("cancel", function (e) { e.preventDefault(); closeDialog(dialog); });
      dialog.addEventListener("click", function (e) {
        if (e.target !== dialog) return;
        var r = dialog.getBoundingClientRect();
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) closeDialog(dialog);
      });
      dialog.addEventListener("close", function () {
        document.documentElement.classList.remove("hwr-modal-open");
        if (dialog._opener && dialog._opener.isConnected && typeof dialog._opener.focus === "function") {
          dialog._opener.focus({ preventScroll: true });
        }
      });
    });
    document.getElementById("mp-profile-close").addEventListener("click", function () {
      closeDialog(document.getElementById("mp-profile"));
    });
    document.getElementById("mp-add-close").addEventListener("click", function () {
      closeDialog(document.getElementById("mp-add"));
    });
    document.getElementById("mp-fix-close").addEventListener("click", function () {
      closeDialog(document.getElementById("mp-fix"));
    });
    document.querySelectorAll("[data-mp-add]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var prefill = "";
        if (el.hasAttribute("data-prefill-search")) {
          var qEl = document.getElementById("rk-search");
          if (qEl && qEl.value.trim()) prefill = qEl.value.trim();
        }
        openAddForm(prefill);
      });
    });
    document.getElementById("mp-fix-open").addEventListener("click", openFixForm);
    document.getElementById("mp-story-free").addEventListener("click", openStoryFromProfile);
    bindFileName("add-proof", "add-file-name");
    bindFileName("fix-proof", "fix-file-name");
    bindFileName("info-proof", "info-file-name");
    bindAddForm();
    bindFixForm();
  }

  // "Out of X" context (Dec 23, 2026): X = gymnasts with a numeric rank on the active level + board.
  var currentRankedTotal = 0;
  function rankedTotalOnBoard() {
    return boardRows().filter(function (a) { return a.rank != null && isFinite(Number(a.rank)); }).length;
  }
  function fmtInt(n) { return Number(n).toLocaleString("en-US"); }
  function boardStillLoading() {
    return (level === "8" && !level8) || (isLower(level) && !lowerData[level]);
  }
  function paintRankedCount(rows, query, star) {
    var countEl = document.getElementById("rk-count");
    if (!countEl) return;
    if (boardStillLoading()) {
      countEl.hidden = false;
      countEl.textContent = "Loading " + LEVEL_LABELS[level] + "\u2026";
      return;
    }
    var all = boardRows();
    if (!all.length) { countEl.textContent = ""; countEl.hidden = true; return; }
    var total = currentRankedTotal;
    var label = LEVEL_LABELS[level];
    var boardBit = board === "aa" ? "" : " on " + BOARDS[board].label;
    var noun = total === 1 ? " gymnast currently ranked" : " gymnasts currently ranked";
    var filtered = !!query || (starsOn() && star && star !== "all");
    var text;
    if (filtered) {
      var shown = rows.filter(function (a) { return a.rank != null && isFinite(Number(a.rank)); }).length;
      text = "Showing " + fmtInt(shown) + " of " + fmtInt(total) + " " + label + noun + boardBit;
    } else {
      text = fmtInt(total) + " " + label + noun + boardBit;
    }
    countEl.textContent = text;
    countEl.hidden = false;
  }

  function buildRow(athlete) {
    var club = clubOf(athlete);
    athlete._club = club;
    var nameEsc = escapeText(athlete.name);
    var clubHtml = club ? '<span class="rk-club" title="' + escapeText(club) + '">' + escapeText(club) + "</span>" : "";
    var pb = pbHtml(athlete);
    var tr = document.createElement("tr");
    tr._athlete = athlete;
    tr.innerHTML =
      '<td class="rk-rank">' + (athlete.rank == null ? "\u2014" : athlete.rank +
        (currentRankedTotal > 0 ? '<span class="rk-rank-of">of ' + fmtInt(currentRankedTotal) + "</span>" : "")) + "</td>" +
      '<td class="rk-name' + (pb ? " rk-has-pb" : "") + '">' +
        '<button type="button" class="rk-name-btn" aria-label="Open profile for ' + nameEsc + '" aria-haspopup="dialog">' + nameEsc + "</button>" +
        statusBadgeHtml(athlete.cs) + clubHtml + pb +
      "</td>" +
      "<td>" + (starsOn() ? starCellHtml(athlete) : bestScoreHtml(athlete)) + "</td>";
    return tr;
  }

  function rowsSame(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function decorateAds(body, rows, query, star) {
    if (window.D1Ads && typeof window.D1Ads.decorateTable === "function") {
      try {
        window.D1Ads.decorateTable({
          board: board,
          rows: query ? rows.slice(0, renderedCount) : rows,
          tbody: body,
          sortKey: sortKey,
          sortDir: sortDir,
          query: query,
          star: star
        });
      } catch (e) {}
    }
  }

  function ensureSentinel(body) {
    if (sentinel) return sentinel;
    var wrap = body.closest ? body.closest(".rk-table-wrap") : body.parentNode.parentNode;
    sentinel = document.createElement("div");
    sentinel.id = "rk-more-sentinel";
    sentinel.style.height = "1px";
    sentinel.setAttribute("aria-hidden", "true");
    if (wrap && wrap.parentNode) wrap.parentNode.insertBefore(sentinel, wrap.nextSibling);
    else document.body.appendChild(sentinel);
    if ("IntersectionObserver" in window) {
      sentinelIO = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) appendMoreRows();
      }, { rootMargin: "1400px 0px" });
      sentinelIO.observe(sentinel);
    }
    return sentinel;
  }

  function appendMoreRows() {
    if (renderedCount >= currentRows.length) {
      if (sentinel) sentinel.hidden = true;
      return;
    }
    var body = document.getElementById("rk-body");
    if (!body) return;
    var nextEnd = Math.min(currentRows.length, renderedCount + MORE_CHUNK);
    var frag = document.createDocumentFragment();
    for (var i = renderedCount; i < nextEnd; i++) frag.appendChild(buildRow(currentRows[i]));
    body.appendChild(frag);
    renderedCount = nextEnd;
    decorateAds(body, currentRows, currentQuery, currentStar);
    if (sentinel) sentinel.hidden = renderedCount >= currentRows.length;
  }

  // Expose a helper so ad browse mode or tests can render all rows when jumping to a lower slot.
  window.D1RenderAllRows = function () {
    while (renderedCount < currentRows.length) appendMoreRows();
  };

  function renderTable(force) {
    if (!data) return;
    loadPb(level);
    loadClubs(level);
    loadMeets(level);
    var query = document.getElementById("rk-search").value.trim().toLowerCase();
    var starEl = document.getElementById("rk-stars");
    var star = starEl ? starEl.value : "all";
    var rows = boardRows().filter(function (a) { return matches(a, query, star); });
    rows.sort(compare);

    if (!force && prevRender &&
        prevRender.level === level &&
        prevRender.board === board &&
        prevRender.hasQuery === Boolean(query) &&
        prevRender.sortKey === sortKey &&
        prevRender.sortDir === sortDir &&
        rowsSame(prevRender.rows, rows)) {
      return;
    }

    renderGen++;
    prevRender = { level: level, board: board, hasQuery: Boolean(query), sortKey: sortKey, sortDir: sortDir, rows: rows };
    currentRows = rows;
    currentQuery = query;
    currentStar = star;
    currentRankedTotal = boardStillLoading() ? 0 : rankedTotalOnBoard();

    var body = document.getElementById("rk-body");
    body.innerHTML = "";

    var browseMode = document.body.classList.contains("ad-browse");
    var firstEnd = browseMode ? rows.length : Math.min(rows.length, INITIAL_CHUNK);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < firstEnd; i++) frag.appendChild(buildRow(rows[i]));
    body.appendChild(frag);
    renderedCount = firstEnd;

    ensureSentinel(body);
    if (sentinel) sentinel.hidden = renderedCount >= rows.length;

    document.getElementById("rk-empty").hidden = rows.length !== 0 || (isLower(level) && !query);
    paintLaunch();
    paintStarsUi();
    // Sponsor banners (Dec 13, 2026): place visible ads right away (and remaining tier ads as rows load on scroll).
    decorateAds(body, rows, query, star);

    paintRankedCount(rows, query, star);
    paintAllLevels();
    if (pendingJump) finishJump();
    else restoreJumpHighlight();
    document.querySelectorAll(".rk-table th").forEach(function (th) {
      var key = th.querySelector("button").getAttribute("data-sort");
      th.setAttribute("aria-sort", key === sortKey ? (sortDir === "asc" ? "ascending" : "descending") : "none");
    });
  }

  // Delegated click handler for athlete Story Card buttons and Not Ranked info buttons.
  var rkBody = document.getElementById("rk-body");
  if (rkBody) {
    rkBody.addEventListener("click", function (e) {
      var info = e.target.closest && e.target.closest(".rk-nr-info");
      if (info) {
        e.preventDefault();
        e.stopPropagation();
        openNotRankedInfo(info);
        return;
      }
      var btn = e.target.closest && e.target.closest(".rk-name-btn, .rk-best-wrap");
      if (btn) {
        var tr = btn.closest("tr");
        if (tr && tr._athlete) openProfile(tr._athlete, btn);
      }
    });
  }

  // Dec 9, 2026: the old Methodology / "Where this comes from" texts are no longer published.
  // The "How we rank" popup is static HTML in index.html.
  function renderMethod() {
    var updated = document.getElementById("rk-updated");
    if (updated && data.updated) updated.textContent = "Updated weekly on Mondays · Last updated " + formatDate(data.updated);
  }

  // "How we rank" popup (Dec 9, 2026): the small i button by the level tabs, the footer link,
  // /?info=1 and the old #methodology / #how-we-rank links all open it.
  (function setupHowWeRank() {
    var dialog = document.getElementById("hwr-dialog");
    if (!dialog) return;
    var opener = null;

    function openPopup(from) {
      if (dialog.open) return;
      opener = from || document.activeElement;
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      document.documentElement.classList.add("hwr-modal-open");
      var close = document.getElementById("hwr-close");
      if (close) close.focus({ preventScroll: true });
      var body = dialog.querySelector(".hwr-body");
      if (body) body.scrollTop = 0;
    }

    function closePopup() {
      if (!dialog.open) return;
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }

    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("hwr-modal-open");
      if (opener && typeof opener.focus === "function") opener.focus({ preventScroll: true });
      opener = null;
      // Drop the info flag / old anchors from the address bar without jumping the page.
      try {
        var url = new URL(location.href);
        var changed = false;
        if (url.searchParams.get("info") === "1") { url.searchParams.delete("info"); changed = true; }
        var h = url.hash.toLowerCase();
        if (h === "#methodology" || h === "#how-we-rank") { url.hash = ""; changed = true; }
        if (changed) history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      } catch (e) {}
    });

    // Esc: the dialog fires "cancel"; make sure it closes even where it does not.
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); closePopup(); });

    // Backdrop tap: a click whose target is the dialog element itself (outside the card).
    dialog.addEventListener("click", function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closePopup();
    });

    var closeBtn = document.getElementById("hwr-close");
    if (closeBtn) closeBtn.addEventListener("click", closePopup);

    var openBtn = document.getElementById("hwr-open");
    if (openBtn) openBtn.addEventListener("click", function () { openPopup(openBtn); });

    document.querySelectorAll("[data-hwr-link]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        openPopup(a);
      });
    });

    function wantsOpen() {
      var h = (location.hash || "").toLowerCase();
      if (h === "#methodology" || h === "#how-we-rank") return true;
      try { return new URL(location.href).searchParams.get("info") === "1"; } catch (e) { return false; }
    }
    if (wantsOpen()) openPopup(openBtn);
    window.addEventListener("hashchange", function () { if (wantsOpen()) openPopup(openBtn); });
  })();

  // Not Ranked info popup (Dec 13, 2026): the small i circle next to "Not Ranked" in the Stars column.
  var openNotRankedInfo = function () {};
  (function setupNotRankedInfo() {
    var dialog = document.getElementById("nr-dialog");
    if (!dialog) return;
    var opener = null;
    var text = document.getElementById("nr-text");
    var AA_TEXT = '<strong class="nr-strong">Not Ranked</strong> on All-Around means an athlete hasn\u2019t posted a complete four-event all-around score yet. Check the Vault, Bars, Beam and Floor tabs to see her individual event rankings.';

    openNotRankedInfo = function (from) {
      if (dialog.open) return;
      opener = from || document.activeElement;
      if (text) {
        if (board === "aa") text.innerHTML = AA_TEXT;
        else text.innerHTML = '<strong class="nr-strong">Not Ranked</strong> on ' + BOARDS[board].label + ' means an athlete hasn\u2019t posted a score on this event yet.';
      }
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      document.documentElement.classList.add("hwr-modal-open");
      var close = document.getElementById("nr-close");
      if (close) close.focus({ preventScroll: true });
    };

    function closePopup() {
      if (!dialog.open) return;
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }

    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("hwr-modal-open");
      if (opener && opener.isConnected && typeof opener.focus === "function") opener.focus({ preventScroll: true });
      opener = null;
    });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); closePopup(); });
    dialog.addEventListener("click", function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closePopup();
    });
    var closeBtn = document.getElementById("nr-close");
    if (closeBtn) closeBtn.addEventListener("click", closePopup);
  })();

  function escapeText(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  ["add-level", "fix-level"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("change", paintRecruitFields);
  });
  ["add", "fix"].forEach(function (prefix) {
    ["-month", "-year"].forEach(function (suffix) {
      var el = document.getElementById(prefix + suffix);
      if (el) el.addEventListener("change", function () {
        var m = document.getElementById(prefix + "-month"), y = document.getElementById(prefix + "-year"), h = document.getElementById(prefix + "-date");
        if (h) h.value = m.value && y.value ? y.value + "-" + m.value : "";
      });
    });
  });
  paintRecruitFields();

  bindProfileChrome();

  // Official Results Partners card hides while the search box has text (Dec 23, 2026), so matches sit
  // right under the search box; it comes back as soon as the search is cleared.
  function syncSearching() {
    var el = document.getElementById("rk-search");
    document.body.classList.toggle("rk-searching", !!(el && el.value.trim()));
  }
  ["input", "search", "change"].forEach(function (evt) {
    document.getElementById("rk-search").addEventListener(evt, syncSearching);
  });
  syncSearching();

  var searchTimer = 0;
  document.getElementById("rk-search").addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { renderTable(false); paintAllLevels(); }, 140);
  });
  // All-levels search: fetch the compact index the first time someone uses the search box.
  ["focus", "input"].forEach(function (evt) {
    document.getElementById("rk-search").addEventListener(evt, function () { loadAllIndex(); }, { passive: true });
  });
  var rkStarsEl = document.getElementById("rk-stars");
  if (rkStarsEl) rkStarsEl.addEventListener("change", function () { renderTable(false); });
  document.querySelectorAll(".rk-table th button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-sort");
      if (sortKey === key) sortDir = sortDir === "asc" ? "desc" : "asc";
      else {
        sortKey = key;
        sortDir = key === "name" ? "asc" : (key === "stars" ? "desc" : "asc");
      }
      renderTable(false);
    });
  });

  var tabButtons = Array.prototype.slice.call(document.querySelectorAll("#rk-board-tabs button"));
  tabButtons.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      selectBoard(btn.getAttribute("data-board"), true);
    });
    btn.addEventListener("keydown", function (event) {
      var step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      var target = tabButtons[(index + step + tabButtons.length) % tabButtons.length];
      target.focus();
      selectBoard(target.getAttribute("data-board"), true);
    });
  });
  document.querySelectorAll("#rk-level-tabs button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectLevel(btn.getAttribute("data-level"), true);
    });
  });
  // Unified filter bar (Dec 22, 2026 demo): the Level dropdown drives the same level switch as the old tabs.
  var levelSelectEl = document.getElementById("rk-level-select");
  if (levelSelectEl) {
    levelSelectEl.addEventListener("change", function () {
      selectLevel(levelSelectEl.value, true);
    });
  }
  window.addEventListener("popstate", function () {
    level = levelFromUrl();
    paintLevels();
    if (data) selectBoard(boardFromUrl(), false);
    if (data && level === "8" && !level8) showLevel8();
    if (data && isLower(level) && !lowerData[level]) loadLower(level).then(function () { renderTable(true); });
  });
  level = levelFromUrl();
  paintLevels();
  board = boardFromUrl();
  paintTabs();
  syncStarFilter();

  fetch("/rankings.json", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then(function (json) {
      data = json;
      // Never show an empty tab: each button is hidden until its board is published, and the whole
      // switch is hidden if Level 9 is not published (the original two-tab rule).
      var switcher = document.getElementById("rk-level-tabs");
      var present = {
        "10": true,
        "9": !!(data.level9 && data.level9.athletes && data.level9.athletes.length),
        sr: !!(data.senior_elite && data.senior_elite.athletes && data.senior_elite.athletes.length),
        jr: !!(data.junior_elite && data.junior_elite.athletes && data.junior_elite.athletes.length),
        h1314: !!(data.hopes_1314 && data.hopes_1314.athletes && data.hopes_1314.athletes.length),
        h1112: !!(data.hopes_1112 && data.hopes_1112.athletes && data.hopes_1112.athletes.length),
        "8": true,
        "7": true, "6": true, "5": true, "4": true, "3": true
      };
      var count = 0;
      document.querySelectorAll("#rk-level-tabs button").forEach(function (btn) {
        var ok = !!present[btn.getAttribute("data-level")];
        btn.hidden = !ok;
        if (ok) count += 1;
      });
      document.querySelectorAll("#rk-level-select option").forEach(function (opt) {
        var ok = !!present[opt.value];
        opt.hidden = !ok;
        opt.disabled = !ok;
      });
      document.querySelectorAll("#rk-level-select optgroup").forEach(function (g) {
        g.hidden = !Array.prototype.some.call(g.querySelectorAll("option"), function (o) { return !o.hidden; });
      });
      if (switcher) {
        switcher.hidden = count < 2;
        switcher.style.gridTemplateColumns = "repeat(" + Math.max(count, 1) + ", 1fr)";
        switcher.classList.toggle("rk-level-tabs-4", count >= 4);
        switcher.classList.toggle("rk-level-tabs-5", count >= 5);
        switcher.classList.toggle("rk-level-tabs-7", count >= 7 && count < 12);
        switcher.classList.toggle("rk-level-tabs-12", count >= 12);
      }
      if (!present[level]) { level = "10"; paintLevels(); }
      renderTable(true);
      renderMethod();
      if (level === "8") showLevel8();
      if (isLower(level)) loadLower(level).then(function () { renderTable(true); });
    })
    .catch(function () {
      var countEl = document.getElementById("rk-count"); if (countEl) { countEl.hidden = false; countEl.textContent = "The rankings could not be loaded."; }
    });

  // All-levels gymnast search (Dec 23, 2026): the search box also looks across every level, Level 3 through
  // Senior Elite, using the compact data/search-index.json (rebuilt every Monday by the rankings refresh).
  // The index is loaded only when someone first focuses or types in the search box, so page load stays instant.
  var allIndex = null;
  var allIndexLoading = null;
  var ALL_MIN_CHARS = 2;
  var ALL_MAX_SHOWN = 12;
  var ALL_LEVEL_ORDER = ["sr", "jr", "h1314", "h1112", "10", "9", "8", "7", "6", "5", "4", "3"];
  var pendingJump = null;
  var allPanel = null;

  function foldText(s) {
    s = String(s == null ? "" : s).toLowerCase();
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    return s.replace(/[\u2019']/g, "").replace(/\s+/g, " ").trim();
  }

  function loadAllIndex() {
    if (allIndex) return Promise.resolve(allIndex);
    if (allIndexLoading) return allIndexLoading;
    var ver = encodeURIComponent((data && data.updated) || "20261223") + "-allsearch1";
    allIndexLoading = fetch("/data/search-index.json?v=" + ver)
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        var levels = (json && json.levels) || ALL_LEVEL_ORDER;
        var clubs = (json && json.clubs) || [""];
        var rows = ((json && json.rows) || []).map(function (r) {
          var name = String(r[0] || "");
          var club = String(clubs[r[1]] || "");
          return {
            name: name, club: club, level: String(levels[r[2]]), rank: typeof r[3] === "number" ? r[3] : null,
            n: foldText(name), c: foldText(club)
          };
        });
        allIndex = rows;
        return rows;
      })
      .catch(function () { allIndexLoading = null; return null; });
    return allIndexLoading;
  }

  function levelRankedCount(lv) {
    var saved = level;
    level = lv;
    var rows = (section().athletes) || [];
    var n = 0;
    for (var i = 0; i < rows.length; i++) if (rows[i].rank != null) n++;
    level = saved;
    return n;
  }

  function searchOtherLevels(query) {
    if (!allIndex) return { hits: [], total: 0 };
    var q = foldText(query);
    if (q.length < ALL_MIN_CHARS) return { hits: [], total: 0 };
    var tokens = q.split(" ");
    var hits = [];
    for (var i = 0; i < allIndex.length; i++) {
      var e = allIndex[i];
      if (e.level === level) continue;
      var tier = -1;
      if (e.n === q) tier = 0;
      else if (e.n.indexOf(q) === 0) tier = 1;
      else if ((" " + e.n).indexOf(" " + q) !== -1) tier = 2;
      else if (e.n.indexOf(q) !== -1) tier = 3;
      else if (tokens.length > 1 && tokens.every(function (t) { return (" " + e.n).indexOf(" " + t) !== -1; })) tier = 3;
      else if (e.c && e.c.indexOf(q) !== -1) tier = 4;
      if (tier === -1) continue;
      hits.push({ e: e, tier: tier });
    }
    hits.sort(function (a, b) {
      if (a.tier !== b.tier) return a.tier - b.tier;
      var ar = a.e.rank == null ? Infinity : a.e.rank, br = b.e.rank == null ? Infinity : b.e.rank;
      if (a.tier < 4 && ar !== br) return ar - br;
      var byName = a.e.name.localeCompare(b.e.name);
      if (byName) return byName;
      return ALL_LEVEL_ORDER.indexOf(a.e.level) - ALL_LEVEL_ORDER.indexOf(b.e.level);
    });
    return { hits: hits.map(function (h) { return h.e; }), total: hits.length };
  }

  function ensureAllPanel() {
    if (allPanel) return allPanel;
    allPanel = document.createElement("section");
    allPanel.id = "rk-all-levels";
    allPanel.className = "rk-all";
    allPanel.hidden = true;
    allPanel.setAttribute("aria-live", "polite");
    allPanel.setAttribute("aria-label", "Matches on other levels");
    // Right under the search box (before the Official Results Partners strip), so matches are never missed.
    var tools = document.querySelector(".rk-tools");
    var anchor = tools ? tools.closest("section") : null;
    var count = document.getElementById("rk-count");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(allPanel, anchor.nextSibling);
    else if (count && count.parentNode) count.parentNode.insertBefore(allPanel, count);
    else {
      var boardEl = document.getElementById("rk-board");
      boardEl.parentNode.insertBefore(allPanel, boardEl);
    }
    allPanel.addEventListener("click", function (ev) {
      var btn = ev.target.closest && ev.target.closest(".rk-all-hit");
      if (!btn) return;
      jumpToHit({
        name: btn.getAttribute("data-name"),
        club: btn.getAttribute("data-club") || "",
        level: btn.getAttribute("data-level"),
        rank: btn.getAttribute("data-rank") === "" ? null : Number(btn.getAttribute("data-rank"))
      });
    });
    return allPanel;
  }

  function attrEsc(v) {
    return escapeText(v).replace(/"/g, "&quot;");
  }


  // Club search (Dec 23, 2026): typing a club brings up every gymnast in that club across all 12 levels,
  // Senior Elite down to Level 3, grouped by level and ordered by All-Around rank inside each level.
  var clubNames = null;
  function clubMatchKind(club, q) {
    // 3 = club is exactly the query, 2 = club starts with it, 1 = a word in the club starts with it, 0 = no
    if (!club) return 0;
    if (club === q) return 3;
    if (club.indexOf(q) === 0) return 2;
    if ((" " + club.replace(/[-\/]+/g, " ")).indexOf(" " + q) !== -1) return 1;
    return 0;
  }

  function clubSearch(query) {
    if (!allIndex) return null;
    var q = foldText(query);
    if (q.length < ALL_MIN_CHARS) return null;
    if (!clubNames) {
      var seen = {};
      clubNames = [];
      allIndex.forEach(function (e) { if (e.c && !seen[e.c]) { seen[e.c] = true; clubNames.push(e.c); } });
    }
    var exact = false, prefix = false;
    for (var i = 0; i < clubNames.length; i++) {
      var k = clubMatchKind(clubNames[i], q);
      if (k === 3) exact = true;
      if (k >= 1) prefix = true;
    }
    // Clear club intent: the query starts a club name or a word in it ("WOGA", "Orlando Metro", "metro").
    // Two-letter queries only count when they are a whole club name ("DC"), so short name searches stay name searches.
    if (!(exact || (prefix && q.length >= 3))) return null;
    var members = allIndex.filter(function (e) { return clubMatchKind(e.c, q) >= 1; });
    if (!members.length) return null;
    var clubsHit = {};
    members.forEach(function (e) { clubsHit[e.club] = true; });
    var clubs = Object.keys(clubsHit);
    members.sort(function (a, b) {
      var la = ALL_LEVEL_ORDER.indexOf(a.level), lb = ALL_LEVEL_ORDER.indexOf(b.level);
      if (la !== lb) return la - lb;
      var ar = a.rank == null, br = b.rank == null;
      if (ar !== br) return ar ? 1 : -1;
      if (!ar && a.rank !== b.rank) return a.rank - b.rank;
      return a.name.localeCompare(b.name);
    });
    // Name matches anywhere (any level), so a query that is also a gymnast name keeps those easy to reach.
    var tokens = q.split(" ");
    var names = allIndex.filter(function (e) {
      if (e.n === q || e.n.indexOf(q) === 0 || (" " + e.n).indexOf(" " + q) !== -1 || e.n.indexOf(q) !== -1) return true;
      return tokens.length > 1 && tokens.every(function (t) { return (" " + e.n).indexOf(" " + t) !== -1; });
    });
    names.sort(function (a, b) {
      function tier(e) { return e.n === q ? 0 : (e.n.indexOf(q) === 0 ? 1 : ((" " + e.n).indexOf(" " + q) !== -1 ? 2 : 3)); }
      var d = tier(a) - tier(b);
      if (d) return d;
      var ar = a.rank == null ? Infinity : a.rank, br = b.rank == null ? Infinity : b.rank;
      if (ar !== br) return ar - br;
      return ALL_LEVEL_ORDER.indexOf(a.level) - ALL_LEVEL_ORDER.indexOf(b.level);
    });
    return { members: members, clubs: clubs, names: names, exact: exact };
  }

  function hitButtonHtml(e, showClub) {
    var rankText = e.rank == null ? "NR" : "#" + fmtInt(e.rank);
    var label = LEVEL_LABELS[e.level] || e.level;
    return '<li><button type="button" class="rk-all-hit" data-name="' + attrEsc(e.name) + '" data-club="' + attrEsc(e.club) +
      '" data-level="' + attrEsc(e.level) + '" data-rank="' + (e.rank == null ? "" : e.rank) + '"' +
      ' aria-label="' + attrEsc(e.name + (e.club ? ", " + e.club : "") + ", " + label + ", " + (e.rank == null ? "Not Ranked" : "rank " + e.rank) + ". Go to her level.") + '">' +
      '<span class="rk-all-rank">' + escapeText(rankText) + '</span>' +
      '<span class="rk-all-who"><span class="rk-all-name">' + escapeText(e.name) + '</span>' +
      (showClub && e.club ? '<span class="rk-all-club">' + escapeText(e.club) + '</span>' : "") + '</span>' +
      '<span class="rk-all-badge">' + escapeText(label) + '</span>' +
      '<span class="rk-all-go" aria-hidden="true">\u203a</span>' +
      '</button></li>';
  }

  function paintClubRoster(panel, empty, query, club) {
    var n = club.members.length;
    var groups = [];
    var byLevel = {};
    club.members.forEach(function (e) {
      if (!byLevel[e.level]) { byLevel[e.level] = []; groups.push(e.level); }
      byLevel[e.level].push(e);
    });
    var title = club.clubs.length === 1 ? club.clubs[0] : "Clubs matching \u201c" + query.trim() + "\u201d";
    var sub = "Club roster \u00b7 " + fmtInt(n) + (n === 1 ? " gymnast" : " gymnasts") + " across " +
      groups.length + (groups.length === 1 ? " level" : " levels") + ", Senior Elite down to Level 3. Tap a gymnast to go to her row.";
    if (club.clubs.length > 1) {
      var listed = club.clubs.slice().sort(function (a, b) {
        var ca = club.members.filter(function (e) { return e.club === a; }).length;
        var cb = club.members.filter(function (e) { return e.club === b; }).length;
        return cb - ca || a.localeCompare(b);
      });
      sub = "Club roster \u00b7 " + fmtInt(n) + (n === 1 ? " gymnast" : " gymnasts") + " across " +
        groups.length + (groups.length === 1 ? " level" : " levels") + " \u00b7 " +
        listed.slice(0, 4).join(", ") + (listed.length > 4 ? " + " + (listed.length - 4) + " more club names" : "") +
        ". Senior Elite down to Level 3; tap a gymnast to go to her row.";
    }
    var html = "";
    var showNames = club.names.length > 0 && !club.exact;
    if (showNames) {
      html += '<div class="rk-all-head"><p class="rk-all-title">Gymnasts matching \u201c' + escapeText(query.trim()) + '\u201d</p>' +
        '<p class="rk-all-sub">' + (club.names.length === 1 ? "1 gymnast" : fmtInt(club.names.length) + " gymnasts") + ' by name, all levels.</p></div>' +
        '<ul class="rk-all-list rk-all-names">';
      club.names.slice(0, 6).forEach(function (e) { html += hitButtonHtml(e, true); });
      html += "</ul>";
      if (club.names.length > 6) html += '<p class="rk-all-more">+ ' + fmtInt(club.names.length - 6) + ' more name matches in the level boards.</p>';
    }
    html += '<div class="rk-all-head' + (showNames ? " rk-all-head-split" : "") + '"><p class="rk-all-title">' + escapeText(title) + '</p>' +
      '<p class="rk-all-sub">' + escapeText(sub) + '</p></div>';
    html += '<div class="rk-club-scroll" tabindex="0" role="region" aria-label="' + attrEsc(title + " roster") + '">';
    groups.forEach(function (lv) {
      var rows = byLevel[lv];
      html += '<p class="rk-club-level">' + escapeText(LEVEL_LABELS[lv] || lv) + ' <span class="rk-club-level-n">\u00b7 ' + fmtInt(rows.length) + '</span></p>';
      html += '<ul class="rk-all-list">';
      rows.forEach(function (e) { html += hitButtonHtml(e, club.clubs.length > 1); });
      html += "</ul>";
    });
    html += "</div>";
    panel.innerHTML = html;
    panel.hidden = false;
    panel.classList.add("rk-all-club");
    panel.classList.toggle("rk-all-primary", currentRows.length === 0);
    if (empty) empty.classList.toggle("rk-empty-soft", currentRows.length === 0);
  }

  function paintAllLevels() {
    var panel = ensureAllPanel();
    var empty = document.getElementById("rk-empty");
    var input = document.getElementById("rk-search");
    var query = input ? input.value.trim() : "";
    var hide = function () {
      panel.hidden = true;
      panel.innerHTML = "";
      if (empty) empty.classList.remove("rk-empty-soft");
    };
    if (!data || foldText(query).length < ALL_MIN_CHARS) { hide(); return; }
    if (!allIndex) {
      loadAllIndex().then(function (rows) { if (rows) paintAllLevels(); });
      hide();
      return;
    }
    panel.classList.remove("rk-all-club");
    var club = clubSearch(query);
    if (club) {
      paintClubRoster(panel, empty, query, club);
      return;
    }
    var found = searchOtherLevels(query);
    var currentCount = currentRows.length;
    if (!found.total) {
      hide();
      return;
    }
    var here = LEVEL_LABELS[level] || "";
    var title, sub;
    if (currentCount === 0) {
      title = "Matches across all levels";
      sub = "No " + here + " gymnast matches \u201c" + query + "\u201d, but " +
        (found.total === 1 ? "1 gymnast does" : fmtInt(found.total) + " gymnasts do") + " on other levels. Tap one to go straight to her.";
    } else {
      title = "Also found on other levels";
      sub = (found.total === 1 ? "1 more match" : fmtInt(found.total) + " more matches") +
        " outside " + here + ". Tap one to jump to her level.";
    }
    var html = '<div class="rk-all-head"><p class="rk-all-title">' + escapeText(title) + '</p>' +
      '<p class="rk-all-sub">' + escapeText(sub) + '</p></div><ul class="rk-all-list">';
    found.hits.slice(0, ALL_MAX_SHOWN).forEach(function (e) {
      var rankText = e.rank == null ? "NR" : "#" + fmtInt(e.rank);
      var label = LEVEL_LABELS[e.level] || e.level;
      html += '<li><button type="button" class="rk-all-hit" data-name="' + attrEsc(e.name) + '" data-club="' + attrEsc(e.club) +
        '" data-level="' + attrEsc(e.level) + '" data-rank="' + (e.rank == null ? "" : e.rank) + '"' +
        ' aria-label="' + attrEsc(e.name + (e.club ? ", " + e.club : "") + ", " + label + ", " + (e.rank == null ? "Not Ranked" : "rank " + e.rank) + ". Go to her level.") + '">' +
        '<span class="rk-all-rank">' + escapeText(rankText) + '</span>' +
        '<span class="rk-all-who"><span class="rk-all-name">' + escapeText(e.name) + '</span>' +
        (e.club ? '<span class="rk-all-club">' + escapeText(e.club) + '</span>' : "") + '</span>' +
        '<span class="rk-all-badge">' + escapeText(label) + '</span>' +
        '<span class="rk-all-go" aria-hidden="true">\u203a</span>' +
        '</button></li>';
    });
    html += "</ul>";
    if (found.total > ALL_MAX_SHOWN) {
      html += '<p class="rk-all-more">+ ' + fmtInt(found.total - ALL_MAX_SHOWN) + ' more. Type more of her name to narrow it down.</p>';
    }
    panel.innerHTML = html;
    panel.hidden = false;
    panel.classList.toggle("rk-all-primary", currentCount === 0);
    // Current tab has nothing: lead with the other-level matches instead of a "No gymnasts found" dead end.
    if (empty) empty.classList.toggle("rk-empty-soft", currentCount === 0);
  }

  var jumpHighlight = null;
  function restoreJumpHighlight() {
    if (!jumpHighlight || Date.now() > jumpHighlight.until) return;
    var tr = findHitRow(jumpHighlight.hit);
    if (tr && !tr.classList.contains("rk-jump-hit")) tr.classList.add("rk-jump-hit");
  }

  function findHitRow(hit) {
    var trs = document.querySelectorAll("#rk-body tr");
    var want = foldText(hit.name), wantClub = foldText(hit.club);
    var fallback = null;
    for (var i = 0; i < trs.length; i++) {
      var a = trs[i]._athlete;
      if (!a || foldText(a.name) !== want) continue;
      var club = foldText(a._club || clubOf(a) || "");
      var rankOk = hit.rank == null ? a.rank == null : a.rank === hit.rank;
      if (rankOk && (!wantClub || !club || club === wantClub)) return trs[i];
      if (!fallback) fallback = trs[i];
    }
    return fallback;
  }

  function finishJump() {
    if (!pendingJump) return;
    var hit = pendingJump;
    if (level !== hit.level) return;
    if (level === "8" && !level8) return;
    if (isLower(level) && !lowerData[level]) return;
    var tr = findHitRow(hit);
    if (!tr) {
      // Not in the first rendered chunk: render the rest, then look again.
      if (renderedCount < currentRows.length && typeof window.D1RenderAllRows === "function") {
        window.D1RenderAllRows();
        tr = findHitRow(hit);
      }
    }
    if (!tr) {
      // Her name may be filtered out by the star filter or an event board; fall back to showing the level.
      pendingJump = null;
      return;
    }
    pendingJump = null;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { tr.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); } catch (e) { tr.scrollIntoView(); }
    tr.classList.remove("rk-jump-hit");
    void tr.offsetWidth;
    tr.classList.add("rk-jump-hit");
    jumpHighlight = { hit: hit, until: Date.now() + 3200 };
    setTimeout(function () { tr.classList.remove("rk-jump-hit"); jumpHighlight = null; }, 3200);
    var btn = tr.querySelector(".rk-name-btn");
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } }
    if (tr._athlete && hit.openProfile !== false) {
      var row = tr, opener = btn || tr;
      Promise.all([Promise.resolve(loadPb(level)), Promise.resolve(loadMeets(level))]).catch(function () {}).then(function () {
        if (row._athlete && !document.getElementById("mp-profile").open) openProfile(row._athlete, opener);
      });
    }
  }

  function jumpToHit(hit) {
    var input = document.getElementById("rk-search");
    if (input) input.value = hit.name;
    var stars = document.getElementById("rk-stars");
    if (stars && stars.value !== "all") stars.value = "all";
    pendingJump = hit;
    syncSearching();
    if (board !== "aa") selectBoard("aa", false);
    if (level !== hit.level) selectLevel(hit.level, true);
    else renderTable(true);
    // Levels 8 and 3-7 load their file first; renderTable calls finishJump once rows are on the page.
    setTimeout(finishJump, 60);
  }

  // iPhone keyboard (Dec 23, 2026): while an input, select or textarea is focused on a touch / small screen,
  // hide the fixed bottom ad bar (body.rk-kbd-open), which otherwise floats mid-screen above the keyboard.
  (function keyboardAdBar() {
    var SKIP = { button: 1, submit: 1, checkbox: 1, radio: 1, file: 1, reset: 1, image: 1, range: 1, color: 1, hidden: 1 };
    function isField(el) {
      if (!el || !el.tagName) return false;
      var tag = el.tagName.toLowerCase();
      if (tag === "textarea" || tag === "select") return true;
      if (tag === "input") return !SKIP[(el.type || "text").toLowerCase()];
      return !!el.isContentEditable;
    }
    function smallScreen() {
      try { return window.matchMedia("(max-width: 820px), (pointer: coarse)").matches; } catch (e) { return window.innerWidth <= 820; }
    }
    function sync() {
      var on = isField(document.activeElement) && smallScreen();
      document.body.classList.toggle("rk-kbd-open", on);
    }
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", function () { setTimeout(sync, 80); });
    window.addEventListener("resize", sync);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", sync);
  })();
})();
