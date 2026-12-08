/* 2027 NCAA D1 women's gymnastics ticket and camp links.
   Program records (URLs, kinds, prices, dates, confirmed flags) live in /tickets-camps/programs.json.
   ticketsConfirmed and campsConfirmed are independent. Set one to true
   after that program confirms that tab's link. */
let PROGRAMS = [];

const CONFERENCES = ["SEC", "Big Ten", "Big 12", "ACC", "Pac-12", "Mountain West", "MAC", "EAGL", "MPSF", "GEC", "MIC"];

const state = { tab: "tickets", query: "", conference: "All", sort: "conference" };

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function matchesQuery(program, q) {
  if (!q) return true;
  return program.school.toLowerCase().includes(q) || program.conference.toLowerCase().includes(q);
}

function visible() {
  const q = state.query.trim().toLowerCase();
  return PROGRAMS.filter((program) => {
    if (state.conference !== "All" && program.conference !== state.conference) return false;
    return matchesQuery(program, q);
  });
}

function counts() {
  const q = state.query.trim().toLowerCase();
  const tally = { All: 0 };
  for (const name of CONFERENCES) tally[name] = 0;
  for (const program of PROGRAMS) {
    if (!matchesQuery(program, q)) continue;
    tally.All += 1;
    if (tally[program.conference] != null) tally[program.conference] += 1;
  }
  return tally;
}

function groups() {
  const list = visible();
  if (state.sort === "az") {
    const sorted = list.slice().sort((a, b) => a.school.localeCompare(b.school, "en"));
    const map = new Map();
    for (const program of sorted) {
      const letter = program.school.charAt(0).toUpperCase();
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter).push(program);
    }
    return Array.from(map, ([label, items]) => ({ id: "letter-" + label, label, items }));
  }
  return CONFERENCES.filter((name) => list.some((program) => program.conference === name)).map((name) => ({
    id: "conf-" + slug(name),
    label: name,
    items: list.filter((program) => program.conference === name)
  }));
}

function cardHtml(program) {
  const tickets = state.tab === "tickets";
  const head = '<article class="tc-card">' +
    '<div class="tc-card-top"><h3>' + esc(program.school) + '</h3>' +
    '<span class="tc-conf">' + esc(program.conference) + '</span></div>';
  const live = tickets ? program.ticketsConfirmed : program.campsConfirmed;
  if (!live) {
    return head +
      '<div class="tc-card-meta"></div>' +
      '<button type="button" class="tc-go is-disabled" disabled aria-disabled="true">Coming soon<span class="tc-sr"> for ' + esc(program.school) + '</span></button>' +
      '</article>';
  }
  const href = tickets ? program.ticketUrl : program.campUrl;
  const kind = tickets ? program.ticketKind : program.campKind;
  const detail = tickets ? program.price : program.campDates;
  const free = tickets && /^free admission\b/i.test(program.price);
  const info = tickets && (kind === "General page" || kind === "Ticket info");
  const labeled = tickets && (kind === "Season Tickets" || kind === "Tickets");
  const noCamps = !tickets && kind === "No camps";
  const campLabel = !tickets && kind === "Camp info";
  const action = free ? "Free admission" : ((info || labeled) ? kind : (noCamps ? "No camps" : (campLabel ? kind : (tickets ? "Buy tickets" : "Camp sign-up"))));
  const general = info || campLabel || noCamps;
  const control = noCamps
    ? '<button type="button" class="tc-go is-disabled" disabled aria-disabled="true">No camps<span class="tc-sr"> for ' + esc(program.school) + '</span></button>'
    : '<a class="tc-go" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + action +
      '<span class="tc-sr"> for ' + esc(program.school) + ' (opens in a new tab)</span></a>';
  return head +
    (detail ? '<p class="tc-detail">' + esc(detail) + '</p>' : '') +
    '<div class="tc-card-meta"><span class="tc-kind' + (general ? ' is-general' : '') + '">' + esc(kind) + '</span></div>' +
    control + '</article>';
}

function listHtml(grouped) {
  if (!grouped.length) {
    return '<div class="tc-empty"><h2>No programs match</h2><p>Try another conference or clear the search.</p></div>';
  }
  return grouped.map((group) =>
    '<section class="tc-group"><h2 id="' + esc(group.id) + '">' + esc(group.label) + '</h2>' +
    '<div class="tc-grid">' + group.items.map(cardHtml).join("") + '</div></section>'
  ).join("");
}

function render(opts) {
  const scroll = opts && opts.scrollTop;
  const tally = counts();
  const grouped = groups();
  const chips = document.getElementById("tc-chips");
  const names = ["All"].concat(CONFERENCES);
  const restoreConf = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-conf");
  chips.innerHTML = names.map((name) =>
    '<button type="button" class="tc-pill" data-conf="' + esc(name) + '" aria-pressed="' +
    (state.conference === name ? "true" : "false") + '">' + esc(name) + " " + tally[name] + "</button>"
  ).join("");
  if (restoreConf) {
    const again = chips.querySelector('[data-conf="' + restoreConf.replace(/"/g, "") + '"]');
    if (again) again.focus();
  }

  document.getElementById("tc-tab-tickets").setAttribute("aria-selected", state.tab === "tickets" ? "true" : "false");
  document.getElementById("tc-tab-camps").setAttribute("aria-selected", state.tab === "camps" ? "true" : "false");
  document.getElementById("tc-tab-tickets").tabIndex = state.tab === "tickets" ? 0 : -1;
  document.getElementById("tc-tab-camps").tabIndex = state.tab === "camps" ? 0 : -1;
  document.getElementById("tc-sort-conf").setAttribute("aria-pressed", state.sort === "conference" ? "true" : "false");
  document.getElementById("tc-sort-az").setAttribute("aria-pressed", state.sort === "az" ? "true" : "false");

  const jump = document.getElementById("tc-jump");
  const jumpLabel = document.getElementById("tc-jump-label");
  if (grouped.length > 1) {
    jumpLabel.hidden = false;
    jump.innerHTML = '<option value="">Jump to\u2026</option>' + grouped.map((group) =>
      '<option value="' + esc(group.id) + '">' + esc(group.label) + "</option>"
    ).join("");
  } else {
    jumpLabel.hidden = true;
    jump.innerHTML = '<option value="">Jump to\u2026</option>';
  }

  const shown = visible().length;
  const anyConfirmed = PROGRAMS.some((program) =>
    (program.ticketsConfirmed && program.price) || (program.campsConfirmed && program.campDates)
  );
  const caution = anyConfirmed
    ? " Prices and camp dates are listed only when the official page stated them. Confirm details on the school\u2019s site before you buy or register."
    : "";
  document.getElementById("tc-note").textContent =
    "Links are added as each program confirms them. " +
    shown + " of " + PROGRAMS.length + " programs." + caution +
    " Iowa State discontinued women\u2019s gymnastics in 2026 and is not listed.";
  document.getElementById("tc-list").innerHTML = listHtml(grouped);

  if (scroll) document.getElementById("tc-scroll").scrollTop = 0;
}

function setTab(tab) {
  if (state.tab === tab) return;
  state.tab = tab;
  render();
  document.getElementById(tab === "tickets" ? "tc-tab-tickets" : "tc-tab-camps").focus();
}

function jumpTo(id) {
  const node = document.getElementById(id);
  const scroller = document.getElementById("tc-scroll");
  if (!node || !scroller) return;
  // Narrow screens: the page itself scrolls (header and tools bar are not pinned).
  if (scroller.scrollHeight <= scroller.clientHeight + 1) {
    const top = node.getBoundingClientRect().top + window.scrollY - 8;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    return;
  }
  const top = node.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 8;
  scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

document.getElementById("tc-tab-tickets").addEventListener("click", () => setTab("tickets"));
document.getElementById("tc-tab-camps").addEventListener("click", () => setTab("camps"));
document.querySelector(".tc-tabs").addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  setTab(state.tab === "tickets" ? "camps" : "tickets");
});
document.getElementById("tc-search").addEventListener("input", (event) => {
  state.query = event.target.value;
  render({ scrollTop: true });
});
document.getElementById("tc-chips").addEventListener("click", (event) => {
  const button = event.target.closest("[data-conf]");
  if (!button) return;
  state.conference = button.getAttribute("data-conf");
  render({ scrollTop: true });
});
document.getElementById("tc-sort-conf").addEventListener("click", () => {
  if (state.sort === "conference") return;
  state.sort = "conference";
  render({ scrollTop: true });
});
document.getElementById("tc-sort-az").addEventListener("click", () => {
  if (state.sort === "az") return;
  state.sort = "az";
  render({ scrollTop: true });
});
document.getElementById("tc-jump").addEventListener("change", (event) => {
  const id = event.target.value;
  event.target.value = "";
  if (id) jumpTo(id);
});

fetch("/tickets-camps/programs.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
  .then((data) => { PROGRAMS = data; render(); })
  .catch(() => { document.getElementById("tc-note").textContent = "The ticket and camp links could not be loaded. Please try again."; });
