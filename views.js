/* D1 Gym Recruits: small per-page view count in the header circle. Shows only the number.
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
      var txt = compact(j.views);
      el.textContent = txt;
      if (txt.length >= 4) el.classList.add("view-circle-long");
      el.setAttribute("aria-label", j.views.toLocaleString("en-US") + (j.views === 1 ? " page view" : " page views"));
      el.hidden = false;
    }).catch(function () {});
  };
  if (document.readyState === "complete") run(); else window.addEventListener("load", run);
})();
