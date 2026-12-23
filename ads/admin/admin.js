/* Ad Admin Dashboard (Dec 13, 2026) — admin email only; every endpoint is also checked server-side. */
(function () {
  "use strict";
  var API = "https://api.d1gymrecruits.com";
  var TK = "d1gr_ads_token";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dollars(c) { var d = c / 100; return "$" + (d % 1 ? d.toFixed(2) : d.toLocaleString("en-US")); }
  function fmtDate(t) { return t ? new Date(t * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—"; }
  function token() { try { return localStorage.getItem(TK); } catch (e) { return null; } }
  function setToken(t) { try { if (t) localStorage.setItem(TK, t); else localStorage.removeItem(TK); } catch (e) {} }
  function call(method, path, data) {
    var h = { "Content-Type": "application/json" }, t = token();
    if (t) h.Authorization = "Bearer " + t;
    return fetch(API + path, { method: method, headers: h, credentials: "omit", body: data ? JSON.stringify(data) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d = d || {}; d._status = r.status; return d; }); });
  }
  function notice(msg, bad) { var n = $("ap-notice"); n.innerHTML = msg; n.className = "ap-notice" + (bad ? " ap-bad" : ""); n.hidden = false; }
  function stripParams(keys) {
    try { var u = new URL(location.href); keys.forEach(function (k) { u.searchParams.delete(k); }); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) {}
  }
  function statusBadge(a) {
    if (a.status === "active" && a.cancel_at_period_end) return '<span class="ap-badge b-canceling">Canceling at period end</span>';
    var m = { active: ["b-active", "Live"], pending_approval: ["b-pending", "Pending approval"], declined: ["", "Declined"], ended: ["", "Ended"], withdrawn: ["", "Withdrawn"], conflict: ["", "Spot taken"] }[a.status] || ["", a.status];
    return '<span class="ap-badge ' + m[0] + '">' + esc(m[1]) + (a.status === "active" && a.sub_status === "past_due" ? " · payment issue" : "") + "</span>";
  }
  function setupLogin(scope, after) {
    $("ap-login").hidden = false; $("ap-dash").hidden = true;
    var f = $("ap-login-form");
    if (f._wired) return; f._wired = true;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = f.querySelector("button"), msg = $("ap-login-msg"), email = $("ap-email").value.trim();
      btn.disabled = true; msg.textContent = "Sending…";
      call("POST", "/ads/auth/request-link", { email: email, scope: scope }).then(function (d) {
        btn.disabled = false;
        if (d.ok) msg.textContent = scope === "admin" ? "If that's the admin email, a login link is on its way. Check your inbox (and spam)." : "If that email has an ad with us, a login link is on its way. Check your inbox (and spam).";
        else msg.textContent = d.error === "too_many_requests" ? "Too many requests. Please wait a few minutes." : "Couldn't send the link. Please try again.";
      }).catch(function () { btn.disabled = false; msg.textContent = "Network error. Please try again."; });
    });
  }
  function handleLoginParam() {
    var p = new URLSearchParams(location.search), t = p.get("login");
    if (!t) return Promise.resolve();
    stripParams(["login"]);
    return call("POST", "/ads/auth/verify-link", { token: t }).then(function (d) {
      if (d.ok && d.token) setToken(d.token);
      else notice("That login link has expired or was already used. Please request a new one.", true);
    });
  }

  var GROUPS = [["specialty", "Site-Wide & Specialty"], ["aa", "All-Around Board"], ["events", "4-Event Bundle (Vault, Bars, Beam & Floor)"]];
  var data = null;
  function trialEndTs(a) { var t = a.trial_ends_at ? Math.floor(Date.parse(a.trial_ends_at) / 1000) : 0; return t || a.current_period_end; }
  function trialEligible(a) { if (!a) return false; if (typeof a.trial_eligible === "boolean") return a.trial_eligible; return /^(aa|events)_top(10|25|50|75|100)$/.test(String(a.slot_id || "")); }
  function inTrial(a) { return !!a && !!a.trial && a.status === "active" && (a.sub_status === "trialing" || trialEndTs(a) > Date.now() / 1000); }
  function slotStatus(s) {
    var m = { available: ["b-available", "Available"], held: ["b-held", "Held (checkout open)"], pending: ["b-pending", "Pending Approval"], active: ["b-active", "Active"], canceling: ["b-canceling", "Canceling at Period End"] }[s.status];
    return '<span class="ap-badge ' + m[0] + '">' + m[1] + "</span>";
  }
  function pendingCard(a) {
    var upd = a.type === "update";
    var img = upd ? (a.pending_update.image || a.image) : a.image;
    var url = upd ? (a.pending_update.url || a.url) : a.url;
    return '<article class="ap-card" data-id="' + esc(a.id) + '"><div class="ap-ad-head"><div><h3>' + esc(a.slot_name) + '</h3><p class="ap-small">' + esc(a.placement) + "</p></div>"
      + '<span class="ap-badge ' + (upd ? "b-canceling" : "b-pending") + '">' + (upd ? "Creative Update" : "New Ad") + "</span>" + (!upd && a.trial_requested ? '<span class="ap-badge" style="background:#2e9e5b;color:#fff;margin-left:6px">Requested 3-month free trial</span>' : "") + "</div>"
      + '<div class="ap-preview"><img src="' + esc(img) + '" alt="Submitted banner"><span class="ad-pill">Advertisement</span></div>'
      + (upd && a.pending_update.image ? '<p class="ap-small">Currently live:</p><div class="ap-preview" style="max-width:360px"><img src="' + esc(a.image) + '" alt="Current banner"></div>' : "")
      + '<div class="ap-meta"><div><b>Advertiser</b>' + esc(a.sponsor_name) + '</div><div><b>Email</b><a href="mailto:' + esc(a.email) + '">' + esc(a.email) + "</a></div>"
      + '<div><b>Destination</b><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url) + "</a>" + (upd && a.pending_update.url ? " (new)" : "") + "</div>"
      + "<div><b>Plan</b>" + (a.plan === "yearly" ? "Yearly " + dollars(a.price_cents) + "/yr" : "Monthly " + dollars(a.price_cents) + "/mo") + "</div>"
      + "<div><b>Submitted</b>" + fmtDate(upd ? a.pending_update.at : a.submitted_at) + "</div></div>"
      + (a.note ? '<p class="ap-small"><strong>Note:</strong> ' + esc(a.note) + "</p>" : "")
      + '<input class="ap-note" data-note maxlength="500" placeholder="Optional note to the advertiser (sent if you decline)">'
      + '<div class="ap-actions"><button type="button" class="ap-btn ap-btn-green" data-act="approve">' + (upd ? "Approve update" : "Approve &amp; charge card") + "</button>"
      + (upd || !trialEligible(a) ? "" : '<button type="button" class="ap-btn ap-btn-sm" style="background:#2e9e5b;color:#fff;border-color:#2e9e5b" data-act="approve-trial" title="Free 3-month (90-day) trial: $0 now, billing starts after 90 days unless they cancel">Approve 3-Month Trial</button>')
      + (upd ? "" : '<button type="button" class="ap-btn ap-btn-sm" style="background:#ff4f7b;color:#fff;border-color:#ff4f7b" data-act="approve-free" title="Complimentary: $0 forever, card never charged">Approve Free</button>')
      + '<button type="button" class="ap-btn ap-btn-danger" data-act="decline">Decline' + (upd ? " update" : " ($0 charged)") + "</button></div>"
      + '<p class="ap-msg" data-msg role="status"></p></article>';
  }
  // CTR = clicks / impressions, one decimal (e.g. 31.9%); "—" when there are no impressions yet.
  function ctr(clicks, imps) { clicks = clicks || 0; imps = imps || 0; return imps > 0 ? (clicks / imps * 100).toFixed(1) + "%" : "—"; }
  function render() {
    var d = data;
    var active = d.slots.filter(function (s) { return s.ad && s.ad.status === "active"; });
    var mrr = active.reduce(function (t, s) { if (s.ad.comped || inTrial(s.ad)) return t; return t + (s.ad.plan === "yearly" ? s.ad.price_cents / 12 : s.ad.price_cents); }, 0);
    var full = d.slots.reduce(function (t, s) { return t + s.monthly_cents; }, 0);
    var clicks = active.reduce(function (t, s) { return t + (s.ad.clicks || 0); }, 0);
    var imps = active.reduce(function (t, s) { return t + (s.ad.impressions || 0); }, 0);
    $("ap-stats").innerHTML = [["" + d.pending.length, "Pending approvals"], [active.length + " / " + d.slots.length, "Slots live"], [dollars(Math.round(mrr)), "Monthly revenue"], [dollars(full), "Full sell-out / month"], [imps.toLocaleString("en-US"), "Impressions on live ads"], ["" + clicks, "Clicks on live ads"], [ctr(clicks, imps), "Avg CTR"]]
      .map(function (x) { return '<div class="ap-stat"><b>' + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("");
    $("ap-pending").innerHTML = d.pending.length ? d.pending.map(pendingCard).join("") : '<p class="ap-empty">Nothing waiting for approval. 🎉</p>';
    $("ap-slots").innerHTML = GROUPS.map(function (g) {
      var rows = d.slots.filter(function (s) { return g[0] === "specialty" ? (s.event === "search" || s.event === "marquee" || s.event === "camps" || s.event === "tickets") : s.event === g[0]; });
      return '<div class="ap-group"><h3>' + g[1] + '</h3><div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>Slot</th><th>Status</th><th>Advertiser</th><th>Impressions</th><th>Clicks</th><th>CTR</th><th>Monthly</th><th></th></tr></thead><tbody>'
        + rows.map(function (s) {
          var ad = s.ad;
          return '<tr data-slot="' + esc(s.id) + '"><td>' + esc(s.name.split(" · ")[0]) + "</td><td>" + slotStatus(s)
            + (ad && ad.cancel_at_period_end ? '<div class="ap-small">ends ' + fmtDate(ad.current_period_end) + "</div>" : "") + (ad && ad.status === "active" && !ad.cancel_at_period_end && !inTrial(ad) ? '<div class="ap-small">renews ' + fmtDate(ad.current_period_end) + "</div>" : "") + (ad && inTrial(ad) ? '<div class="ap-small">trial ends ' + fmtDate(trialEndTs(ad)) + (ad.cancel_at_period_end ? " (canceled)" : "") + "</div>" : "") + "</td>"
            + "<td>" + (ad ? esc(ad.sponsor_name) + (ad.comped ? '<span class="ap-badge" style="background:#ff4f7b;color:#fff;margin-left:6px">Free</span>' : "") + (inTrial(ad) ? '<span class="ap-badge" style="background:#2e9e5b;color:#fff;margin-left:6px">3-Month Free Trial</span>' : "") + (ad.status === "pending_approval" && ad.trial_requested ? '<span class="ap-badge" style="background:#2e9e5b;color:#fff;margin-left:6px">Requested 3-month free trial</span>' : "") + '<div class="ap-small">' + esc(ad.email) + "</div>" : "—") + "</td><td>" + (ad && ad.status === "active" ? (ad.impressions || 0) : "—") + "</td><td>" + (ad && ad.status === "active" ? (ad.clicks || 0) : "—") + "</td><td>" + (ad && ad.status === "active" ? ctr(ad.clicks, ad.impressions) : "—") + "</td>"
            + '<td>$<input class="ap-price" data-m type="number" min="1" step="1" value="' + s.monthly_cents / 100 + '"></td>'
            
            + '<td><button type="button" class="ap-btn ap-btn-sm ap-btn-ghost" data-act="price">Save price</button>'
            + (ad && (ad.status === "active" || ad.status === "pending_approval") ? ' <button type="button" class="ap-btn ap-btn-sm ap-btn-danger" data-act="takedown" data-ad="' + esc(ad.id) + '">Take down</button>' : "")
            + '<span class="ap-small" data-msg></span></td></tr>';
        }).join("") + "</tbody></table></div></div>";
    }).join("");
    $("ap-recent").innerHTML = d.recent.length ? '<div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>Slot</th><th>Advertiser</th><th>Status</th><th>Updated</th><th>Note</th></tr></thead><tbody>'
      + d.recent.map(function (a) { return "<tr><td>" + esc(a.slot_name) + "</td><td>" + esc(a.sponsor_name) + '<div class="ap-small">' + esc(a.email) + "</div></td><td>" + statusBadge(a) + (a.comped ? '<span class="ap-badge" style="background:#ff4f7b;color:#fff;margin-left:6px">Free</span>' : "") + "</td><td>" + fmtDate(a.ended_at || a.created_at) + "</td><td>" + esc(a.note || "") + "</td></tr>"; }).join("")
      + "</tbody></table></div>" : '<p class="ap-empty">No history yet.</p>';
  }
  function load() {
    return call("GET", "/ads/admin/overview").then(function (d) {
      if (d._status === 401) { setToken(null); setupLogin("admin"); return; }
      if (d._status === 403) { setToken(null); notice("This account isn't the admin. Please log in with the admin email.", true); setupLogin("admin"); return; }
      if (!d.ok) { notice("Couldn't load the dashboard. Please refresh.", true); return; }
      data = d; $("ap-login").hidden = true; $("ap-dash").hidden = false;
      $("ap-who").textContent = "Admin";
      render();
    });
  }
  document.addEventListener("input", function (e) {
    if (e.target.matches && e.target.matches("[data-m]")) { var y = e.target.closest("tr").querySelector("[data-y]"); y.value = Math.round(Number(e.target.value || 0) * 10); }
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act");
    if (act === "approve" || act === "approve-free" || act === "approve-trial" || act === "decline") {
      var free = act === "approve-free"; var trial = act === "approve-trial"; if (free || trial) act = "approve";
      var card = b.closest("[data-id]"), id = card.getAttribute("data-id"), msg = card.querySelector("[data-msg]");
      if (trial && !confirm("Approve this ad with a FREE 3-MONTH (90-DAY) TRIAL?\n\nIt goes live now. $0 is charged today; billing at the spot's rate starts 90 days after approval unless the advertiser cancels before then. The advertiser is emailed the trial end date.")) return;
      if (free && !confirm("Approve this ad for FREE?\n\nIt goes live now as a complimentary ad: $0 forever, their card is never charged. The advertiser is emailed that it is complimentary.")) return;
      if (act === "approve" && !free && !confirm("Approve this ad?" + (card.querySelector(".b-pending") ? " This charges their card now and puts the ad live." : " The new version goes live right away."))) return;
      if (act === "decline" && !confirm("Decline this " + (card.querySelector(".b-pending") ? "ad? $0 is charged and the spot reopens." : "update? The current ad stays live."))) return;
      card.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
      msg.textContent = act === "approve" ? "Approving…" : "Declining…";
      call("POST", "/ads/admin/" + act, { ad_id: id, free: free, trial: trial, note: card.querySelector("[data-note]").value.trim() }).then(function (d) {
        if (d.ok) { notice(act === "approve" ? (free ? "Approved FREE — it's live ($0, never charged) and the advertiser was emailed." : trial ? "Approved with 3-month free trial — it's live, trial ends " + fmtDate(d.trial_ends_at ? Math.floor(Date.parse(d.trial_ends_at) / 1000) : 0) + ", and the advertiser was emailed." : "Approved — it's live and the advertiser was emailed.") : "Declined — the advertiser was emailed."); load(); }
        else { card.querySelectorAll("button").forEach(function (x) { x.disabled = false; }); msg.textContent = (d.error === "charge_failed" ? "Card charge failed: " : "Error: ") + (d.message || d.error || "unknown"); }
      });
    } else if (act === "price") {
      var tr = b.closest("tr"), m = Math.round(Number(tr.querySelector("[data-m]").value) * 100), y = Math.round(Number(tr.querySelector("[data-y]").value) * 100), sm = tr.querySelector("[data-msg]");
      if (!(m >= 100) || !(y >= 100)) { sm.textContent = " Enter prices of at least $1."; return; }
      b.disabled = true;
      call("POST", "/ads/admin/price", { slot_id: tr.getAttribute("data-slot"), monthly_cents: m, yearly_cents: y }).then(function (d) {
        b.disabled = false; sm.textContent = d.ok ? " Saved ✓" : " Error"; if (d.ok) data.slots.forEach(function (s) { if (s.id === tr.getAttribute("data-slot")) { s.monthly_cents = m; s.yearly_cents = y; } });
      });
    } else if (act === "takedown") {
      if (!confirm("Take this ad down now? This cancels their Stripe subscription immediately (no refund is issued automatically) and reopens the spot.")) return;
      b.disabled = true;
      call("POST", "/ads/admin/takedown", { ad_id: b.getAttribute("data-ad") }).then(function (d) { if (d.ok) { notice("Taken down — the spot is open again."); load(); } else { b.disabled = false; alert("Error: " + (d.message || d.error)); } });
    }
  });
  $("ap-logout").addEventListener("click", function () { call("POST", "/auth/logout").finally(function () { setToken(null); location.href = "/ads/admin/"; }); });
  $("ap-refresh").addEventListener("click", function () { load(); });
  handleLoginParam().then(function () { if (token()) load(); else setupLogin("admin"); });
})();
