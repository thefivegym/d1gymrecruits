/* D1 Gym Recruits: small sitewide view count (total across all tracked pages) in a small fixed circle in the bottom-left corner (moved from the top-right header on Dec 21, 2026). Shows only the number.
   Dec 18, 2026: shows site_views (sum of every tracked page) instead of the per-page count; falls back to views for older responses.
   Counts once per page per browser session (sessionStorage); later loads in the same session just read the total.
   If the count cannot be loaded, the circle stays hidden. */
(function () {
  var el = document.getElementById("view-circle");
  if (!el || !window.fetch) return;

  function normalizePage(path) {
    var p = String(path || "/").split("#")[0].split("?")[0].toLowerCase();
    if (!p || p.charAt(0) !== "/") p = "/" + p;
    p = p.replace(/\/{2,}/g, "/");
    if (p.slice(-11) === "/index.html") p = p.slice(0, -10);
    if (p.charAt(p.length - 1) !== "/") p += "/";
    if (p === "/tickets-camps/") p = "/college-camps/";
    return p;
  }

  function compact(n) {
    if (n < 1000) return String(n);
    if (n < 1000000) {
      var k = n / 1000;
      return (k < 10 ? (Math.floor(k * 10) / 10).toFixed(1).replace(/\.0$/, "") : String(Math.floor(k))) + "k";
    }
    var m = n / 1000000;
    return (m < 10 ? (Math.floor(m * 10) / 10).toFixed(1).replace(/\.0$/, "") : String(Math.floor(m))) + "m";
  }

  var page = normalizePage(location.pathname);
  var key = "d1gr-viewed:" + page;
  var seen = false;
  try { seen = sessionStorage.getItem(key) === "1"; } catch (e) {}

  var run = function () {
    fetch("https://forms.d1gymrecruits.com/views?p=" + encodeURIComponent(page), {
      method: seen ? "GET" : "POST",
      keepalive: true
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.ok || typeof j.views !== "number") return;
      if (!seen) { try { sessionStorage.setItem(key, "1"); } catch (e) {} }
      var total = typeof j.site_views === "number" ? j.site_views : j.views;
      var txt = compact(total);
      el.textContent = txt;
      if (txt.length >= 4) el.classList.add("view-circle-long");
      el.setAttribute("aria-label", total.toLocaleString("en-US") + (total === 1 ? " site page view" : " site page views"));
      el.hidden = false;
    }).catch(function () {});
  };
  if (document.readyState === "complete") run(); else window.addEventListener("load", run);
})();

/* Back-to-top button (Dec 9, 2026): appears after about one screen of scrolling; smooth-scrolls to the top
   (instant when the visitor prefers reduced motion). Sits above the iOS safe-area inset, and lifts above the
   footer when the footer is on screen so it never covers the footer links. */
(function () {
  if (!document.body) return;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "back-to-top";
  btn.setAttribute("aria-label", "Back to top");
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(btn);

  var footer = document.querySelector(".site-footer");
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var ticking = false;

  function place() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var show = y > window.innerHeight * 0.9;
    btn.classList.toggle("is-visible", show);
    btn.setAttribute("aria-hidden", show ? "false" : "true");
    btn.tabIndex = show ? 0 : -1;
    var lift = 0;
    if (footer) {
      var top = footer.getBoundingClientRect().top;
      if (top < window.innerHeight) lift = window.innerHeight - top;
    }
    // Dec 13, 2026: on phones sit a little higher (20px) so Safari's bottom bar never covers the button.
    var base = window.innerWidth <= 560 ? 20 : 12;
    btn.style.bottom = "calc(" + Math.round(lift) + "px + " + base + "px + env(safe-area-inset-bottom, 0px))";
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(place);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  btn.addEventListener("click", function () {
    var instant = reduce && reduce.matches;
    try { window.scrollTo({ top: 0, behavior: instant ? "auto" : "smooth" }); }
    catch (e) { window.scrollTo(0, 0); }
    var brand = document.querySelector(".brand-link");
    if (brand) { brand.setAttribute("tabindex", "-1"); brand.focus({ preventScroll: true }); }
  });
  place();
})();

/* Bottom-left placement (Dec 21, 2026): move the circle out of the header to <body>, fix it to the bottom-left
   corner, and lift it above the sticky bottom ad bar (#ad-marquee-bar) when that bar is showing, and above the
   footer when the footer is on screen so it never covers the footer text or links. */
(function () {
  var el = document.getElementById("view-circle");
  if (!el || !document.body) return;
  document.body.appendChild(el);
  el.classList.add("view-circle-corner");
  var footer = document.querySelector(".site-footer");
  var ticking = false;
  function place() {
    ticking = false;
    if (mo) mo.disconnect();
    var vh = window.innerHeight;
    var lift = 0, safe = true;
    var bar = document.getElementById("ad-marquee-bar");
    if (bar && !bar.hidden) {
      var br = bar.getBoundingClientRect();
      if (br.height > 0 && br.top < vh) { lift = Math.max(lift, vh - br.top); safe = false; }
    }
    if (footer) {
      var ft = footer.getBoundingClientRect().top;
      if (ft < vh) { lift = Math.max(lift, vh - ft); safe = false; }
    }
    var base = window.innerWidth <= 560 ? 6 : 8;
    var val = "calc(" + Math.round(lift + base) + "px" + (safe ? " + env(safe-area-inset-bottom, 0px)" : "") + ")";
    if (el.style.bottom !== val) el.style.bottom = val;
    observe();
  }
  var mo = null;
  function observe() {
    if (mo) mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(place);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", onScroll);
  if (window.MutationObserver) { mo = new MutationObserver(onScroll); observe(); }
  if (window.ResizeObserver && footer) new ResizeObserver(onScroll).observe(document.body);
  place();
})();
