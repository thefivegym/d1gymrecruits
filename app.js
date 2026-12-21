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
  var LEVEL_LABELS = { sr: "Senior Elite", jr: "Junior Elite", h1314: "HOPES 13\u201314", h1112: "HOPES 11\u201312", "10": "Level 10", "9": "Level 9", "8": "Level 8" };
  // Level 8 (Dec 14, 2026): its own file, rankings-l8.json, loaded only when the Level 8 tab is opened.
  var level8 = null;
  var level8Loading = null;
  // Dec 15, 2026: career personal bests under each name, one small file per level tab.
  // Dec 16, 2026: club under each name, per-row PB lines (name + club) for names shared on a board, and search by club.
  // Dec 17, 2026: per-level clubs/clubs-*.json files, in-place PB & club patching, chunked row rendering, and debounced search.
  var pbRows = {};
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
    "10": "Level 10", "9": "Level 9", "8": "Level 8"
  };
  var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SUBMIT_URL = "https://d1gymrecruits-submissions.thefivegym.workers.dev/api/submit";

  function loadPb(lv) {
    if (pbData[lv]) return Promise.resolve(pbData[lv]);
    if (pbLoading[lv]) return pbLoading[lv];
    pbLoading[lv] = fetch("/pb/pb-" + lv + ".json?v=" + encodeURIComponent((data && data.updated) || "20261215pb2"), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        pbData[lv] = (json && json.pb) || {};
        pbRows[lv] = (json && json.rows) || {};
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
    if (meetData[lv] || meetLoading[lv]) return meetLoading[lv] || Promise.resolve();
    meetLoading[lv] = fetch("/meets/meets-" + lv + ".json?v=20261221meets1", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        meetData[lv] = (json && json.meets) || {};
        if (profileAthlete && lv === level) fillProfile(profileAthlete);
      })
      .catch(function () { meetLoading[lv] = null; meetData[lv] = {}; });
    return meetLoading[lv];
  }

  function loadClubs(lv) {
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

  function cleanLevel(value) {
    value = String(value || "").toLowerCase();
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
    document.body.classList.toggle("rk-level9", level === "9");
    document.body.classList.toggle("rk-level8", level === "8");
    document.body.classList.toggle("rk-senior", level === "sr");
    document.body.classList.toggle("rk-junior", level === "jr");
    document.body.classList.toggle("rk-h1314", level === "h1314");
    document.body.classList.toggle("rk-h1112", level === "h1112");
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
    if (eventBoard && select.value === "NR") select.value = "all";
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
    if (level === "8") return ""; // Level 8 has no C/S marks (Dec 14, 2026)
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

  function fillProfile(athlete) {
    var club = athlete._club || clubOf(athlete) || "";
    var rec = pbRecord(athlete) || {};
    var rankText = athlete.rank == null ? "NR" : "#" + athlete.rank;
    document.getElementById("mp-profile-name").textContent = athlete.name;
    document.getElementById("mp-profile-meta").textContent =
      LEVEL_LABELS[level] + (club ? " · " + club : "");
    document.getElementById("mp-profile-rank").textContent = rankText;
    document.getElementById("mp-profile-stars").textContent = starGlyphs(athlete.stars);
    var pbBits = [["aa", "AA"], ["vt", "VT"], ["ub", "UB"], ["bb", "BB"], ["fx", "FX"]].map(function (pair) {
      var raw = rec[pair[0]];
      var val = Array.isArray(raw) ? raw[0] : raw;
      var text = pbScore(val) || "—";
      return '<div class="mp-pb' + (pair[0] === "aa" ? " mp-pb-aa" : "") + '"><span class="ev">' + pair[1] +
        '</span><span class="val">' + escapeText(text) + "</span></div>";
    }).join("");
    document.getElementById("mp-pb-grid").innerHTML = pbBits;

    var meets = athleteMeets(athlete);
    var current = meets.filter(function (m) { return m.season === 2026; });
    var title = document.getElementById("mp-meets-title");
    var count = document.getElementById("mp-meets-count");
    var list = document.getElementById("mp-meets-list");
    var empty = document.getElementById("mp-meets-empty");
    var shown = current;
    if (current.length) {
      title.textContent = "2026–27 Meets Counted";
      empty.hidden = true;
      empty.textContent = "";
    } else {
      var seasons = {};
      meets.forEach(function (m) { if (m.season) seasons[m.season] = true; });
      var latest = Object.keys(seasons).map(Number).sort(function (a, b) { return b - a; })[0];
      shown = latest ? meets.filter(function (m) { return m.season === latest; }) : [];
      title.textContent = latest ? seasonLabel(latest) + " Meets Counted" : "Meets Counted";
      empty.hidden = false;
      empty.textContent = "No 2026–27 meets on file yet";
    }
    count.textContent = shown.length + (shown.length === 1 ? " Meet" : " Meets");
    list.innerHTML = shown.map(function (m) {
      return '<div class="mp-meet"><span class="mp-meet-name">' + escapeText(m.meet) +
        '</span><span class="mp-meet-date">' + escapeText(formatShortDate(m.date)) + "</span></div>";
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

  function openProfile(athlete, opener) {
    profileAthlete = athlete;
    athlete._club = athlete._club || clubOf(athlete);
    loadPb(level);
    loadMeets(level);
    fillProfile(athlete);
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

  function openAddForm() {
    closeMobileMenu();
    var dialog = document.getElementById("mp-add");
    var form = document.getElementById("mp-add-form");
    resetForm(form);
    document.getElementById("add-level").value = defaultFormLevel();
    openDialog(dialog);
    document.getElementById("add-name").focus({ preventScroll: true });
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
          ? "Correct a Personal Best. Include the meet name and date where that PB was set, then upload proof."
          : "Add a meet that is missing from Meets Counted. Enter the meet name, date, and proof.";
    }
    if (meetLabel) meetLabel.innerHTML = (pb ? "Meet where this PB was set" : "Meet name") + ' <span class="mp-req">required</span>';
    if (dateLabel) dateLabel.innerHTML = (pb ? "Date of that meet" : "Meet date") + ' <span class="mp-req">required</span>';
    if (clubRow) clubRow.hidden = info;
    if (meetFields) meetFields.hidden = info;
    if (infoFields) infoFields.hidden = !info;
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
    card.innerHTML = "<h3>Submitted for verification</h3>" +
      "<p>Thanks! We'll review your submission and update the board once verified. Uploaded proof is used only for private verification and deleted after review.</p>" +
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
      var required = [name, club, state, lv, meet, date];
      for (var i = 0; i < required.length; i++) {
        if (!required[i].value.trim()) {
          showFormError(form, "Please fill in every required field.", required[i]);
          return;
        }
      }
      if (!proof.files || !proof.files[0]) {
        showFormError(form, "Please upload a photo, PDF, or screenshot for private verification.", proof);
        return;
      }
      var body = new FormData();
      body.append("kind", "add_gymnast");
      body.append("website", document.getElementById("add-website").value);
      body.append("gymnast_name", name.value.trim());
      body.append("club", club.value.trim());
      body.append("state", state.value.trim());
      body.append("level", lv.value);
      body.append("grad_year", document.getElementById("add-year").value.trim());
      body.append("meet_name", meet.value.trim());
      body.append("meet_date", date.value);
      body.append("proof", proof.files[0], proof.files[0].name);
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
        if (year.value.trim()) {
          var y = Number(year.value);
          if (!isFinite(y) || y < 2026 || y > 2040) {
            showFormError(form, "Please enter a graduation year from 2026 to 2040.", year);
            return;
          }
        }
        body.append("kind", "update_info");
        body.append("club", club.value.trim());
        body.append("state", state.value.trim());
        body.append("grad_year", year.value.trim());
        body.append("commitment", commit.value.trim());
        if (infoProof.files && infoProof.files[0]) body.append("info_proof", infoProof.files[0], infoProof.files[0].name);
        postSubmission(form, document.getElementById("mp-fix"), body);
        return;
      }
      var meet = document.getElementById("fix-meet");
      var date = document.getElementById("fix-date");
      var proof = document.getElementById("fix-proof");
      if (!meet.value.trim() || !date.value) {
        showFormError(form, fixKind === "fix" ? "Please fill in the meet where this PB was set and the meet date." : "Please fill in the meet name and meet date.", !meet.value.trim() ? meet : date);
        return;
      }
      if (!proof.files || !proof.files[0]) {
        showFormError(form, "Please upload a photo, PDF, or screenshot for private verification.", proof);
        return;
      }
      body.append("kind", fixKind === "fix" ? "fix_pb" : "missing_meet");
      body.append("club", document.getElementById("fix-club").value.trim());
      body.append("meet_name", meet.value.trim());
      body.append("meet_date", date.value);
      body.append("proof", proof.files[0], proof.files[0].name);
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
        openAddForm();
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

  function buildRow(athlete) {
    var club = clubOf(athlete);
    athlete._club = club;
    var nameEsc = escapeText(athlete.name);
    var clubHtml = club ? '<span class="rk-club" title="' + escapeText(club) + '">' + escapeText(club) + "</span>" : "";
    var pb = pbHtml(athlete);
    var tr = document.createElement("tr");
    tr._athlete = athlete;
    tr.innerHTML =
      '<td class="rk-rank">' + (athlete.rank == null ? "\u2014" : athlete.rank) + "</td>" +
      '<td class="rk-name' + (pb ? " rk-has-pb" : "") + '">' +
        '<button type="button" class="rk-name-btn" aria-label="Open profile for ' + nameEsc + '" aria-haspopup="dialog">' + nameEsc + "</button>" +
        statusBadgeHtml(athlete.cs) + clubHtml + pb +
      "</td>" +
      "<td>" + starHtml(athlete.stars) + "</td>";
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
    var query = document.getElementById("rk-search").value.trim().toLowerCase();
    var star = document.getElementById("rk-stars").value;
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

    document.getElementById("rk-empty").hidden = rows.length !== 0;
    // Sponsor banners (Dec 13, 2026): place visible ads right away (and remaining tier ads as rows load on scroll).
    decorateAds(body, rows, query, star);

    var countEl = document.getElementById("rk-count");
    if (countEl) {
      countEl.textContent = "";
      countEl.hidden = true;
    }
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
      var btn = e.target.closest && e.target.closest(".rk-name-btn");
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

  bindProfileChrome();

  var searchTimer = 0;
  document.getElementById("rk-search").addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { renderTable(false); }, 140);
  });
  document.getElementById("rk-stars").addEventListener("change", function () { renderTable(false); });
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
  window.addEventListener("popstate", function () {
    level = levelFromUrl();
    paintLevels();
    if (data) selectBoard(boardFromUrl(), false);
    if (data && level === "8" && !level8) showLevel8();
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
        "8": true
      };
      var count = 0;
      document.querySelectorAll("#rk-level-tabs button").forEach(function (btn) {
        var ok = !!present[btn.getAttribute("data-level")];
        btn.hidden = !ok;
        if (ok) count += 1;
      });
      if (switcher) {
        switcher.hidden = count < 2;
        switcher.style.gridTemplateColumns = "repeat(" + Math.max(count, 1) + ", 1fr)";
        switcher.classList.toggle("rk-level-tabs-4", count >= 4);
        switcher.classList.toggle("rk-level-tabs-5", count >= 5);
        switcher.classList.toggle("rk-level-tabs-7", count >= 7);
      }
      if (!present[level]) { level = "10"; paintLevels(); }
      renderTable(true);
      renderMethod();
      if (level === "8") showLevel8();
    })
    .catch(function () {
      var countEl = document.getElementById("rk-count"); if (countEl) { countEl.hidden = false; countEl.textContent = "The rankings could not be loaded."; }
    });
})();
