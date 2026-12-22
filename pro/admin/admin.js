/* National Gymnastics Rankings — Free PRO codes admin (FIRST100). Admin login = the same one-time email link as the advertising admin. */
(function () {
  "use strict";
  var API = "https://api.d1gymrecruits.com", TK = "d1gr_ads_token";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var data = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function token() { try { return localStorage.getItem(TK) || localStorage.getItem("d1gr_pro_token"); } catch (e) { return null; } }
  function setToken(t) { try { if (t) localStorage.setItem(TK, t); else localStorage.removeItem(TK); } catch (e) { /* ignore */ } }
  function call(method, path, body) {
    var h = { "Accept": "application/json" }, t = token();
    if (t) h.Authorization = "Bearer " + t;
    if (body) h["Content-Type"] = "application/json";
    return fetch(API + path, { method: method, headers: h, credentials: "omit", cache: "no-store", body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d = d || {}; d.status = r.status; return d; }); }, function () { return { ok: false, error: "network", status: 0 }; });
  }
  function flash(msg, kind) { var f = $("pa-flash"); f.textContent = msg || ""; f.className = "pp-flash" + (kind ? " is-" + kind : ""); f.hidden = !msg; }
  function fmt(s) {
    if (!s) return "—";
    var d = new Date(s * 1000);
    try {
      var p = {}; new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return MONTHS[+p.month - 1] + " " + p.day + ", " + p.year + " · " + p.hour + ":" + p.minute + " " + p.dayPeriod + " CT";
    } catch (e) { return d.toLocaleString(); }
  }
  function showLogin(msg) {
    $("pa-login").hidden = false; $("pa-dash").hidden = true;
    if (msg) flash(msg, "warn");
  }
  function render() {
    $("pa-login").hidden = true; $("pa-dash").hidden = false;
    $("pa-codes").innerHTML = (data.codes || []).map(function (c) {
      var pct = c.max_redemptions ? Math.round(100 * c.claimed / c.max_redemptions) : 0;
      return '<div class="pa-code"><b>' + esc(c.code) + '</b><p>' + c.claimed + (c.limited ? " claimed (spots were limited to " + c.max_redemptions + " total) · " : " of " + c.max_redemptions + " claimed · ") + c.remaining + (c.remaining === 1 ? " free spot left" : " free spots left") + (c.active ? "" : " · code turned off") + '</p><div class="pa-bar"><span style="width:' + pct + '%"></span></div></div>';
    }).join("");
    var showRev = $("pa-show-revoked").checked;
    var rows = (data.redemptions || []).filter(function (r) { return showRev || r.status === "active"; });
    $("pa-list").innerHTML = rows.length ? rows.map(function (r) {
      var rev = r.status !== "active";
      return '<div class="pa-row' + (rev ? " is-revoked" : "") + '"><h3>' + esc(r.athlete_name) + '<span class="pa-status ' + (rev ? "is-revoked" : "is-active") + '">' + (rev ? "Revoked" : "Active") + "</span></h3>" +
        '<p class="pa-meta">' + esc(r.athlete_level || "") + " · " + esc(r.code) + "<br>" + esc(r.email) + "<br>Redeemed " + esc(fmt(r.created_at)) + (rev ? "<br>Revoked " + esc(fmt(r.revoked_at)) + (r.revoked_reason ? " · " + esc(r.revoked_reason) : "") : "") + "</p>" +
        (rev ? "" : '<div class="pa-actions"><button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-revoke="' + esc(r.id) + '">Revoke</button><button type="button" class="pp-btn pp-btn-text" data-retry="' + esc(r.id) + '">Revoke &amp; let them redeem again</button></div>') + "</div>";
    }).join("") : '<p class="pa-empty">No redemptions yet.</p>';
  }
  function load() {
    return call("GET", "/promo/admin/redemptions").then(function (d) {
      if (d.status === 401) { setToken(""); return showLogin(); }
      if (d.status === 403) return showLogin("That login isn't the admin account. Request an admin login link below.");
      if (!d.ok) { flash("Couldn't load redemptions (" + (d.error || "error") + "). Try Refresh.", "warn"); return; }
      data = d; flash(""); render();
    });
  }
  function revoke(id, retry) {
    var r = (data.redemptions || []).filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var q = retry ? "Revoke free PRO for " + r.athlete_name + " (" + r.email + ") and let that account redeem again? Their PRO turns off now and the spot and gymnast open back up."
      : "Revoke free PRO for " + r.athlete_name + " (" + r.email + ")? Their PRO turns off now, the spot and gymnast open back up, and that account can't use the code again.";
    if (!window.confirm(q)) return;
    var reason = retry ? "" : (window.prompt("Reason (optional, only you see this):", "") || "");
    call("POST", "/promo/admin/revoke", { id: id, allow_retry: !!retry, reason: reason }).then(function (d) {
      if (!d.ok) { flash("Revoke failed (" + (d.error || "error") + ").", "warn"); return; }
      flash(retry ? "Revoked. That account can redeem again." : "Revoked.", "ok"); load();
    });
  }
  function init() {
    $("pa-login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var email = $("pa-email").value.trim(), msg = $("pa-login-msg");
      call("POST", "/ads/auth/request-link", { email: email, scope: "admin", next: "pro" }).then(function (d) {
        msg.textContent = d.ok ? "If that's the admin email, a login link is on its way. Check your inbox (and spam)." : "Couldn't send the link (" + (d.error || "error") + ").";
      });
    });
    $("pa-refresh").addEventListener("click", load);
    $("pa-show-revoked").addEventListener("change", function () { if (data) render(); });
    $("pa-signout").addEventListener("click", function () { setToken(""); try { localStorage.removeItem("d1gr_pro_token"); } catch (e) { /* ignore */ } showLogin(); });
    $("pa-list").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-revoke")) revoke(b.getAttribute("data-revoke"), false);
      if (b.hasAttribute("data-retry")) revoke(b.getAttribute("data-retry"), true);
    });
    var p = new URLSearchParams(location.search), t = p.get("login");
    var start = Promise.resolve();
    if (t) {
      if (history.replaceState) history.replaceState(null, "", location.pathname);
      start = call("POST", "/ads/auth/verify-link", { token: t }).then(function (d) {
        if (d.ok && d.token) setToken(d.token); else flash("That login link has expired or was already used. Request a new one.", "warn");
      });
    }
    start.then(function () { if (token()) load(); else showLogin(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
