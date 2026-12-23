/* Advertiser Portal (Dec 13, 2026) */
(function () {
  "use strict";
  var API = "https://api.d1gymrecruits.com";
  // Forgiving link entry: trim, upgrade http:// to https://, add https:// when no scheme was typed.
  function normLink(v) {
    v = String(v || "").trim();
    if (!v) return v;
    if (/^http:\/\//i.test(v)) return "https://" + v.slice(7);
    if (/^\/\//.test(v)) return "https:" + v;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) return "https://" + v;
    return v;
  }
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
  function trialEndTs(a) { var t = a.trial_ends_at ? Math.floor(Date.parse(a.trial_ends_at) / 1000) : 0; return t || a.current_period_end; }
  function inTrial(a) { return !!a.trial && a.status === "active" && (a.sub_status === "trialing" || trialEndTs(a) > Date.now() / 1000); }
  function statusBadge(a) {
    if (a.status === "active" && a.cancel_at_period_end) return '<span class="ap-badge b-canceling">Canceling at period end</span>' + (inTrial(a) ? '<span class="ap-badge" style="background:#2e9e5b;color:#fff;margin-left:6px">3-Month Free Trial</span>' : "") + (a.comped ? '<span class="ap-badge" style="background:#ff4f7b;color:#fff;margin-left:6px">Free</span>' : "");
    var m = { active: ["b-active", "Live"], pending_approval: ["b-pending", "Pending approval"], declined: ["", "Declined"], ended: ["", "Ended"], withdrawn: ["", "Withdrawn"], conflict: ["", "Spot taken"] }[a.status] || ["", a.status];
    return '<span class="ap-badge ' + m[0] + '">' + esc(m[1]) + (a.status === "active" && a.sub_status === "past_due" ? " · payment issue" : "") + "</span>" + (inTrial(a) && a.status === "active" ? '<span class="ap-badge" style="background:#2e9e5b;color:#fff;margin-left:6px">3-Month Free Trial</span>' : "") + (a.comped && a.status === "active" ? '<span class="ap-badge" style="background:#ff4f7b;color:#fff;margin-left:6px">Free</span>' : "");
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

  function handleSetupParams() {
    var p = new URLSearchParams(location.search), setup = p.get("setup"), sub = p.get("submission"), sid = p.get("session_id");
    if (!setup) return Promise.resolve();
    stripParams(["setup", "submission", "session_id"]);
    if (setup === "success" && sub && sid) {
      notice("Saving your card and sending your ad for review…");
      return call("POST", "/ads/setup/confirm", { submission: sub, session_id: sid }).then(function (d) {
        if (d.ok) notice("<strong>Your ad was received! 🎉</strong> <strong>$0 has been charged.</strong> Your card is saved on file through Stripe. If your ad is approved for the free 3-month (90-day) trial, billing starts only after the 90 days, unless you cancel anytime before then in the Advertiser Portal. We'll email you as soon as it's reviewed. Cancel anytime — your subscription ends at the end of your current billing cycle (no pausing).");
        else if (d.error === "slot_taken") notice("Sorry — that spot was taken while your checkout was open. <strong>$0 was charged.</strong> <a href=\"/?advertise=1\">Pick another open spot →</a>", true);
        else notice("We couldn't confirm your card setup yet. If you finished Stripe checkout, it will process automatically in a moment — check your email for confirmation.", true);
      });
    }
    if (setup === "canceled" && sub) {
      return call("POST", "/ads/release", { submission: sub }).then(function () {
        notice("Checkout canceled — nothing was saved or charged, and the spot was released. <a href=\"/?advertise=1\">Browse open advertising spots →</a>", true);
      });
    }
    return Promise.resolve();
  }

  function adCard(a) {
    var live = a.status === "active";
    var trialLive = live && inTrial(a);
    var end = trialLive ? (a.cancel_at_period_end ? "Trial ends " + fmtDate(trialEndTs(a)) + " — canceled, you won't be charged" : "Trial ends " + fmtDate(trialEndTs(a)) + " (cancel anytime before then)") : a.cancel_at_period_end ? "Ends " + fmtDate(a.current_period_end) : (live ? "Renews " + fmtDate(a.current_period_end) : "—");
    var h = '<article class="ap-card" data-id="' + esc(a.id) + '"><div class="ap-ad-head"><div><h3>' + esc(a.slot_name.split(" · ")[0]) + "</h3>"
      + '<p class="ap-small">' + esc(a.placement) + "</p></div>" + statusBadge(a) + "</div>"
      + '<div class="ap-preview"><img src="' + esc(a.image) + '" alt="Your banner"><span class="ad-pill">Advertisement</span></div>'
      + '<div class="ap-meta"><div><b>Advertiser</b>' + esc(a.sponsor_name) + '</div><div><b>Link</b><a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.url) + "</a></div>"
      + "<div><b>Plan</b>" + (a.comped ? "Complimentary — $0, never charged" : a.plan === "yearly" ? "Yearly " + dollars(a.price_cents) + "/yr" : "Monthly " + dollars(a.price_cents) + "/mo") + "</div>"
      + "<div><b>Billing</b>" + esc(end) + "</div><div><b>Clicks</b>" + (a.clicks || 0) + "</div><div><b>Impressions</b>" + (a.impressions || 0) + "</div><div><b>CTR</b>" + ((a.impressions || 0) > 0 ? ((a.clicks || 0) / a.impressions * 100).toFixed(1) + "%" : "—") + "</div></div>";
    if (trialLive && !a.cancel_at_period_end) h += '<p class="ap-small"><strong>You’re on the 3-month free trial.</strong> $0 is charged during the trial. Billing at ' + (a.plan === "yearly" ? dollars(a.price_cents) + "/yr" : dollars(a.price_cents) + "/mo") + ' starts when the trial ends on ' + esc(fmtDate(trialEndTs(a))) + ', unless you cancel anytime before then.</p>';
    if (a.comped && live && !a.cancel_at_period_end) h += '<p class="ap-small"><strong>This advertising spot is complimentary — you will not be charged.</strong> You can still update the graphic or link, or cancel anytime.</p>';
    if (a.status === "pending_approval") h += '<p class="ap-small"><strong>$0 charged so far.</strong> Your card is only charged once we approve your ad.</p>';
    if (a.status === "declined" && a.note) h += '<p class="ap-small"><strong>Note:</strong> ' + esc(a.note) + "</p>";
    if (a.cancel_at_period_end && live) h += '<p class="ap-small"><strong>Your ad will stay live through ' + esc(fmtDate(a.current_period_end)) + ", then end automatically and the spot will reopen.</strong></p>";
    if (a.pending_update) h += '<div class="ap-sub-card"><strong>Update pending review</strong> — your current ad stays live until it\'s approved.'
      + (a.pending_update.image ? '<div class="ap-preview"><img src="' + esc(a.pending_update.image) + '" alt="Pending banner"></div>' : "")
      + (a.pending_update.url ? '<p class="ap-small">New link: ' + esc(a.pending_update.url) + "</p>" : "") + "</div>";
    h += '<div class="ap-actions">';
    if (live) {
      h += '<button type="button" class="ap-btn ap-btn-ghost ap-btn-sm" data-act="update">Update graphic / link</button>';
      h += '<button type="button" class="ap-btn ap-btn-ghost ap-btn-sm" data-act="billing">Update payment method / invoices</button>';
      if (!a.cancel_at_period_end) h += '<button type="button" class="ap-btn ap-btn-danger ap-btn-sm" data-act="cancel">Cancel subscription</button>';
    }
    if (a.status === "pending_approval") h += '<button type="button" class="ap-btn ap-btn-danger ap-btn-sm" data-act="withdraw">Withdraw request</button>';
    h += '</div><div class="ap-sub-card" data-form hidden></div><p class="ap-msg" data-msg role="status"></p></article>';
    return h;
  }

  var ads = [];
  function load() {
    return call("GET", "/ads/me").then(function (d) {
      if (d._status === 401) { setToken(null); setupLogin("advertiser"); return; }
      if (!d.ok) { notice("Couldn't load your ads. Please refresh.", true); return; }
      $("ap-login").hidden = true; $("ap-dash").hidden = false;
      $("ap-who").textContent = "Logged in as " + d.email;
      ads = d.ads || [];
      $("ap-ads").innerHTML = ads.length ? ads.map(adCard).join("") : '<div class="ap-card"><p>No advertisements on this email yet. <a href="/?advertise=1">Browse open advertising spots →</a></p></div>';
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-act]");
    if (!b) return;
    var card = b.closest("[data-id]"), id = card.getAttribute("data-id"), msg = card.querySelector("[data-msg]");
    var a = ads.filter(function (x) { return x.id === id; })[0];
    var act = b.getAttribute("data-act");
    if (act === "cancel") {
      if (!confirm("Cancel this ad?\n\nYour ad will stay live through " + fmtDate(a.current_period_end) + ", then end automatically and the spot will reopen. You won't be charged again. (Ads can't be paused.)")) return;
      b.disabled = true; msg.textContent = "Canceling…";
      call("POST", "/ads/cancel", { ad_id: id }).then(function (d) {
        if (d.ok) { notice("Canceled. Your ad will stay live through <strong>" + esc(fmtDate(d.current_period_end)) + "</strong>, then end automatically and the spot will reopen."); load(); }
        else { b.disabled = false; msg.textContent = "Couldn't cancel: " + (d.message || d.error || "error"); }
      });
    } else if (act === "withdraw") {
      if (!confirm("Withdraw this ad request? Nothing has been charged, and the spot will reopen for others.")) return;
      call("POST", "/ads/cancel", { ad_id: id }).then(function (d) { if (d.ok) { notice("Request withdrawn. Nothing was charged."); load(); } else msg.textContent = "Couldn't withdraw. Please try again."; });
    } else if (act === "billing") {
      b.disabled = true; msg.textContent = "Opening secure billing…";
      call("POST", "/ads/billing-portal", { ad_id: id }).then(function (d) { if (d.ok && d.url) location.href = d.url; else { b.disabled = false; msg.textContent = "Couldn't open billing. Please try again."; } });
    } else if (act === "update") {
      var box = card.querySelector("[data-form]");
      if (!box.hidden) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<p class="ap-small"><strong>Submit an update.</strong> Your current ad stays live until we approve the new version.</p>'
        + '<label class="ad-field">Click-through link<input class="ap-input" name="url" type="text" inputmode="url" value="' + esc(a.url) + '"></label>'
        + '<div class="ad-field" style="margin-top:8px">New banner graphic (optional)<div class="ap-crop"></div></div>'
        + '<div class="ap-actions"><button type="button" class="ap-btn ap-btn-sm" data-submit>Submit update for review</button></div>';
      var tool = window.D1Ads.CropTool(box.querySelector(".ap-crop"));
      var urlEl0 = box.querySelector("input[name=url]");
      urlEl0.addEventListener("blur", function () { urlEl0.value = normLink(urlEl0.value); });
      box.querySelector("[data-submit]").addEventListener("click", function () {
        var urlEl = box.querySelector("input[name=url]");
        var url = normLink(urlEl.value), payload = { ad_id: id };
        urlEl.value = url;
        if (url && url !== a.url) { if (!/^https:\/\/[^\s.]+\.[^\s]+$/i.test(url)) { msg.textContent = "Your link must start with https://"; return; } payload.url = url; }
        if (tool.hasImage()) { var img = tool.export(); if (!img) { msg.textContent = "That image couldn't be compressed under 350 KB."; return; } payload.image = img; }
        if (!payload.url && !payload.image) { msg.textContent = "Change the link or upload a new graphic first."; return; }
        msg.textContent = "Submitting…";
        call("POST", "/ads/update", payload).then(function (d) {
          if (d.ok) { notice("Update submitted! Your current ad stays live until we approve it — we'll email you."); load(); }
          else msg.textContent = "Couldn't submit: " + (d.error || "error");
        });
      });
    }
  });
  $("ap-logout").addEventListener("click", function () { call("POST", "/auth/logout").finally(function () { setToken(null); location.href = "/ads/"; }); });


  // ---------- Public 14-spot advertising directory on /ads/ ----------
  var CAT_GROUPS = [
    ["specialty", "Site-Wide & Specialty (4 spots)", "Flagship placements across search, rankings, camps & tickets"],
    ["aa", "All-Around Board (6 spots)", "Covers all levels (Level 3 through Elite)"],
    ["events", "4-Event Bundle — Vault, Bars, Beam & Floor (6 spots)", "One monthly buy covers all 4 event tabs across all levels (Level 3 through Elite)"]
  ];
  function catMatch(gKey, s) {
    if (gKey === "specialty") return s.event === "search" || s.event === "marquee" || s.event === "camps" || s.event === "tickets";
    return s.event === gKey;
  }
  function catHref(s) {
    if (s.id === "page_camps") return "/college-camps/?advertise=1&focus=page_camps";
    if (s.id === "page_tickets") return "/college-tickets/?advertise=1&focus=page_tickets";
    if (s.event === "events") return "/?event=vt&advertise=1&focus=" + encodeURIComponent(s.id);
    return "/?advertise=1&focus=" + encodeURIComponent(s.id);
  }
  function renderCatalog() {
    var host = $("ap-catalog-list");
    if (!host) return;
    fetch(API + "/ads/slots", { credentials: "omit", cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var list = (d.slots || []).slice().sort(function (a, b) { return a.sort - b.sort; });
        if (!list.length) { host.innerHTML = '<p class="ap-small">No spots found right now.</p>'; return; }
        host.innerHTML = CAT_GROUPS.map(function (g) {
          var rows = list.filter(function (s) { return catMatch(g[0], s); });
          if (!rows.length) return "";
          return '<div class="ap-cat-group"><h3>' + esc(g[1]) + '</h3><p class="ap-cat-sub">' + esc(g[2]) + '</p><div class="ap-cat-grid">'
            + rows.map(function (s) {
              var avail = s.status === "available";
              var badge = avail ? '<span class="ap-badge b-available">Available</span>' : '<span class="ap-badge b-active">' + (s.status === "pending" ? "Pending" : s.status === "held" ? "Reserved" : "Taken") + '</span>';
              var trial = s.trial_eligible ? '<span class="ap-cat-trial">3-mo free trial</span>' : "";
              var title = s.id === "scroll_marquee" ? "Sticky Bottom Bar (Always Showing)" : s.name.split(" · ")[0];
              return '<a class="ap-cat-item' + (avail ? "" : " is-taken") + '" href="' + catHref(s) + '">'
                + '<div class="ap-cat-main"><strong>' + esc(title) + '</strong><p>' + esc(s.placement) + '</p><div class="ap-cat-badges">' + badge + trial + '</div></div>'
                + '<div class="ap-cat-right"><span class="ap-cat-price"><b>' + dollars(s.monthly_cents) + '</b>/mo</span><span class="ap-cat-cta">' + (avail ? "View &amp; Claim →" : "View in Place →") + '</span></div>'
                + '</a>';
            }).join("")
            + '</div></div>';
        }).join("");
      })
      .catch(function () { host.innerHTML = '<p class="ap-small">Could not load live spot availability right now. <a href="/?advertise=1">Browse spots on the site →</a></p>'; });
  }
  renderCatalog();

  Promise.all([handleLoginParam(), handleSetupParams()]).then(function () {
    if (token()) load(); else setupLogin("advertiser");
  });
})();
