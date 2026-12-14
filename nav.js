/* Site header Menu dropdown (Dec 14, 2026). Phones/small tablets (<=700px): the Menu button opens a panel of site links.
   Closes on outside tap, Escape, focus leaving, picking a link, or the screen growing past 700px. */
(function () {
  "use strict";
  var btn = document.getElementById("nav-menu-btn");
  var panel = document.getElementById("nav-menu-panel");
  if (!btn || !panel) return;
  var mq = window.matchMedia ? window.matchMedia("(max-width: 700px)") : null;

  function links() { return Array.prototype.slice.call(panel.querySelectorAll("a[href]")); }
  function isOpen() { return !panel.hidden; }

  function open() {
    if (isOpen()) return;
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    var cur = panel.querySelector('a[aria-current="page"]') || links()[0];
    if (cur && cur.focus) cur.focus({ preventScroll: true });
  }

  function close(returnFocus) {
    if (!isOpen()) return;
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (returnFocus) btn.focus({ preventScroll: true });
  }

  btn.addEventListener("click", function () { if (isOpen()) close(true); else open(); });

  // Picking a link closes the panel. Wait a tick so other handlers (Advertise Here, How We Rank) still see a visible link.
  panel.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (a) setTimeout(function () { close(false); }, 0);
  });

  // Outside tap / click.
  document.addEventListener("click", function (e) {
    if (!isOpen()) return;
    if (panel.contains(e.target) || btn.contains(e.target)) return;
    close(false);
  });

  // Escape closes and returns focus to the Menu button; arrows / Home / End move between links.
  document.addEventListener("keydown", function (e) {
    if (!isOpen()) return;
    if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); close(true); return; }
    if (!panel.contains(document.activeElement) && document.activeElement !== btn) return;
    var list = links();
    var i = list.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    else if (e.key === "Home") { e.preventDefault(); list[0].focus(); }
    else if (e.key === "End") { e.preventDefault(); list[list.length - 1].focus(); }
  });

  // Tabbing out of the panel closes it.
  panel.addEventListener("focusout", function (e) {
    var to = e.relatedTarget;
    if (!to) return;
    if (panel.contains(to) || to === btn) return;
    close(false);
  });

  if (mq) {
    var onChange = function () { if (!mq.matches) close(false); };
    if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
  }
})();
