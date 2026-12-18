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
  var pbRows = {};
  var clubBoards = null;
  var clubsLoading = null;
  var pbData = {};
  var pbLoading = {};
  var PB_EVENTS = [["vt", "VT", "vt"], ["ub", "UB", "ub"], ["bb", "BB", "bb"], ["fx", "FX", "fx"], ["aa", "AA", "aa"]];
  function loadPb(lv) {
    if (pbData[lv] || pbLoading[lv]) return;
    var pbBase = (lv === "h1314" || lv === "h1112") ? "/hopes-preview/pb-" : "/pb/pb-";
    pbLoading[lv] = fetch(pbBase + lv + ".json?v=" + encodeURIComponent((data && data.updated) || "20261217hopes1"), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        pbData[lv] = (json && json.pb) || {};
        pbRows[lv] = (json && json.rows) || {};
        if (lv === level) renderTable();
      })
      .catch(function () { pbLoading[lv] = null; });
  }
  function loadClubs() {
    if (clubBoards || clubsLoading) return;
    clubsLoading = fetch("/hopes-preview/clubs.json?v=" + encodeURIComponent((data && data.updated) || "20261217hopes1"), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (json) {
        var boards = (json && json.boards) || {};
        var maps = {};
        Object.keys(boards).forEach(function (k) {
          var m = {};
          boards[k].forEach(function (row) { m[row[0] + "|" + row[1] + "|" + row[2]] = row[3] || ""; });
          maps[k] = m;
        });
        clubBoards = maps;
        renderTable();
      })
      .catch(function () { clubsLoading = null; });
  }
  function clubOf(athlete) {
    if (!clubBoards) return "";
    var m = clubBoards[level + "|" + (board === "aa" ? "aa" : BOARDS[board].key)];
    if (!m) return "";
    return m[athlete.name + "|" + athlete.rank + "|" + athlete.stars] || "";
  }
  function pbScore(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    var t = String(Math.round(n * 1000) / 1000);
    return t.indexOf(".") === -1 ? t + ".0" : t;
  }
  function pbLine(athlete) {
    var map = pbData[level];
    var rec = map && map[athlete.name];
    // Shared names: her own line, keyed by name + club (then by her row if the club is missing).
    var rows = pbRows[level];
    if (rows) {
      var club = athlete._club || "";
      var own = (club && rows[athlete.name + "|" + club]) || rows[athlete.name + "|#" + athlete.rank + "|" + athlete.stars];
      if (own) rec = own;
    }
    if (!rec) return null;
    var items = [];
    PB_EVENTS.forEach(function (ev) {
      var raw = rec[ev[0]];
      if (raw == null) return;
      var val = Array.isArray(raw) ? raw[0] : raw;
      var tag = Array.isArray(raw) ? raw[1] : null;
      var text = pbScore(val);
      if (!text) return;
      items.push({ key: ev[0], label: ev[1], text: text, tag: tag });
    });
    if (!items.length) return null;
    var line = document.createElement("span");
    line.className = "rk-pb";
    var lbl = document.createElement("span");
    lbl.className = "rk-pb-lbl";
    lbl.innerHTML = '<span class="rk-pb-long">Personal bests</span><span class="rk-pb-short" aria-hidden="true">PB</span>';
    line.appendChild(lbl);
    var vals = document.createElement("span");
    vals.className = "rk-pb-vals";
    var list = document.createElement("span");
    list.className = "rk-pb-list";
    vals.appendChild(list);
    line.appendChild(vals);
    var spoken = [];
    // Dec 16, 2026: VT, UB, BB and FX stay together on the first line; AA goes on its own line below.
    var evGroup = document.createElement("span");
    evGroup.className = "rk-pb-events";
    items.forEach(function (it) {
      var item = document.createElement("span");
      item.className = "rk-pb-item" + (it.key === board ? " rk-pb-on" : "");
      var ev = document.createElement("span");
      ev.className = "rk-pb-ev";
      ev.textContent = it.label;
      item.appendChild(ev);
      item.appendChild(document.createTextNode(" " + it.text));
      if (it.tag) {
        var t = document.createElement("span");
        t.className = "rk-pb-tag";
        t.textContent = it.tag;
        item.appendChild(t);
      }
      if (it.key === "aa") {
        item.classList.add("rk-pb-aa");
        if (evGroup.childNodes.length) list.appendChild(evGroup);
        list.appendChild(item);
      } else {
        evGroup.appendChild(item);
      }
      spoken.push(it.label + " " + it.text + (it.tag ? " at " + it.tag : ""));
    });
    if (evGroup.childNodes.length && !evGroup.parentNode) list.appendChild(evGroup);
    line.setAttribute("aria-label", "Personal bests: " + spoken.join(", "));
    return line;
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
    return value === "h1314" || value === "h1112" || value === "10" || value === "9" || value === "8" || value === "sr" || value === "jr" ? value : "h1314";
  }

  function levelFromUrl() {
    try {
      return cleanLevel(new URLSearchParams(window.location.search).get("level"));
    } catch (e) {
      return "h1314";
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
      if (level !== "h1314") url.searchParams.set("level", level);
      else url.searchParams.delete("level");
      window.history.pushState({ level: level }, "", url.pathname + url.search + url.hash);
    }
    paintLevels();
    renderTable();
    if (level === "8" && !level8 && data) showLevel8();
  }

  function showLevel8() {
    var countEl = document.getElementById("rk-count");
    if (countEl) { countEl.hidden = false; countEl.textContent = "Loading Level 8\u2026"; }
    loadLevel8().then(function () {
      if (level === "8") { renderTable(); renderMethod(); }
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
    renderTable();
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

  var STAR_PTS = "12,1.8 14.94,8.26 21.82,9.27 16.86,14.06 18.04,20.91 12,17.7 5.96,20.91 7.14,14.06 2.18,9.27 9.06,8.26";
  var HALF_PTS = "12,1.8 9.06,8.26 2.18,9.27 7.14,14.06 5.96,20.91 12,17.7";

  function starSvg(kind) {
    var svg = '<svg class="rk-star rk-star-' + kind + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">';
    svg += '<polygon class="rk-star-bg" points="' + STAR_PTS + '"/>';
    if (kind === "full") svg += '<polygon class="rk-star-fg" points="' + STAR_PTS + '"/>';
    if (kind === "half") svg += '<polygon class="rk-star-fg" points="' + HALF_PTS + '"/>';
    svg += '<polygon class="rk-star-outline" points="' + STAR_PTS + '"/>';
    return svg + "</svg>";
  }

  function starHtml(stars) {
    var n = starNumber(stars);
    if (n === null) return '<span class="rk-nr">Not Ranked</span>';
    var icons = "";
    for (var i = 1; i <= 5; i++) {
      icons += starSvg(n >= i ? "full" : (n >= i - 0.5 ? "half" : "empty"));
    }
    return '<span class="rk-stars" role="img" aria-label="' + starLabel(n) + '" title="' + starLabel(n) + '">' + icons + "</span>";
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

  function statusBadge(cs) {
    if (level === "8") return null; // Level 8 has no C/S marks (Dec 14, 2026)
    if (cs !== "C" && cs !== "S") return null;
    var badge = document.createElement("span");
    badge.className = "rk-cs rk-cs-" + cs.toLowerCase();
    badge.textContent = cs;
    badge.setAttribute("role", "img");
    badge.setAttribute("aria-label", STATUS[cs]);
    badge.title = STATUS[cs];
    return badge;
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
    return {
      name: athlete.name,
      cs: athlete.cs === "C" || athlete.cs === "S" ? athlete.cs : "",
      level: level,
      updated: data && data.updated,
      // Dec 16, 2026: the gym exactly as the tapped row shows it (per board and per row, so same-name girls keep their own gym), for the story card.
      club: clubOf(athlete) || athlete._club || "",
      aa: { rank: aaRow ? aaRow.rank : null, stars: aaRow ? aaRow.stars : athlete.stars, total: total },
      events: events,
      // Clicked from an event tab: open that event's single-board card; from All-Around: open the full card.
      defaultMode: board === "aa" ? "full" : ({ vt: "vault", ub: "bars", bb: "beam", fx: "floor" })[board] || "full"
    };
  }

  function openStoryCard(athlete, opener) {
    if (!data || !window.D1StoryCard) return;
    window.D1StoryCard.open(profileFor(athlete), opener);
  }

  function renderTable() {
    if (!data) return;
    loadPb(level);
    loadClubs();
    var query = document.getElementById("rk-search").value.trim().toLowerCase();
    var star = document.getElementById("rk-stars").value;
    var rows = boardRows().filter(function (a) { return matches(a, query, star); });
    rows.sort(compare);
    var body = document.getElementById("rk-body");
    body.innerHTML = "";
    rows.forEach(function (athlete) {
      var tr = document.createElement("tr");
      var rank = document.createElement("td");
      rank.className = "rk-rank";
      rank.textContent = athlete.rank == null ? "—" : String(athlete.rank);
      var name = document.createElement("td");
      name.className = "rk-name";
      var nameBtn = document.createElement("button");
      nameBtn.type = "button";
      nameBtn.className = "rk-name-btn";
      nameBtn.textContent = athlete.name;
      nameBtn.setAttribute("aria-label", "Open Instagram Story card for " + athlete.name);
      nameBtn.setAttribute("aria-haspopup", "dialog");
      nameBtn.addEventListener("click", openStoryCard.bind(null, athlete, nameBtn));
      name.appendChild(nameBtn);
      // Dec 16, 2026: the C/S badge goes right after her name, before the club line, so it stays inline beside the name.
      var badge = statusBadge(athlete.cs);
      if (badge) name.appendChild(badge);
      var club = clubOf(athlete);
      athlete._club = club;
      if (club) {
        var clubEl = document.createElement("span");
        clubEl.className = "rk-club";
        clubEl.textContent = club;
        clubEl.title = club;
        name.appendChild(clubEl);
      }
      var pb = pbLine(athlete);
      if (pb) { name.appendChild(pb); name.classList.add("rk-has-pb"); }
      var stars = document.createElement("td");
      stars.innerHTML = starHtml(athlete.stars);
      // Dec 13, 2026: small i circle next to "Not Ranked" explains it (replaces the old box above the table).
      if (starNumber(athlete.stars) === null) {
        var info = document.createElement("button");
        info.type = "button";
        info.className = "rk-info-btn rk-nr-info";
        info.setAttribute("aria-label", "What does Not Ranked mean?");
        info.setAttribute("aria-haspopup", "dialog");
        info.setAttribute("aria-controls", "nr-dialog");
        info.innerHTML = '<span aria-hidden="true">i</span>';
        info.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          openNotRankedInfo(info);
        });
        stars.appendChild(info);
      }
      tr.appendChild(rank);
      tr.appendChild(name);
      tr.appendChild(stars);
      body.appendChild(tr);
    });
    document.getElementById("rk-empty").hidden = rows.length !== 0;
    // Sponsor banners (Dec 13, 2026): ads.js places sold banners (and open spots in Ad Browse Mode) between rows.
    if (window.D1Ads && typeof window.D1Ads.decorateTable === "function") {
      try { window.D1Ads.decorateTable({ board: board, rows: rows, tbody: body, sortKey: sortKey, sortDir: sortDir, query: query, star: star }); } catch (e) {}
    }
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

  // Dec 9, 2026: the old Methodology / "Where this comes from" texts are no longer published.
  // The "How we rank" popup is static HTML in index.html.
  function renderMethod() {
    var updated = document.getElementById("rk-updated");
    if (updated && data.updated) updated.textContent = "Updated daily · Last updated " + formatDate(data.updated);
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
      .replace(/>/g, "&gt;");
  }

  document.getElementById("rk-search").addEventListener("input", renderTable);
  document.getElementById("rk-stars").addEventListener("change", renderTable);
  document.querySelectorAll(".rk-table th button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-sort");
      if (sortKey === key) sortDir = sortDir === "asc" ? "desc" : "asc";
      else {
        sortKey = key;
        sortDir = key === "name" ? "asc" : (key === "stars" ? "desc" : "asc");
      }
      renderTable();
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

  fetch("/hopes-preview/rankings.json?v=20261217hopes1", { cache: "no-cache" })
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
      renderTable();
      renderMethod();
      if (level === "8") showLevel8();
    })
    .catch(function () {
      var countEl = document.getElementById("rk-count"); if (countEl) { countEl.hidden = false; countEl.textContent = "The rankings could not be loaded."; }
    });
})();
