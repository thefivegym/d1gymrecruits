(function () {
  var form = document.getElementById('rm-form');
  var box = document.getElementById('rm-status');
  var btn = document.getElementById('rm-submit');
  var t = document.getElementById('rm-t');
  if (!form) return;
  var ENDPOINT = 'https://forms.d1gymrecruits.com/';
  t.value = String(Date.now());

  function show(kind, msg) {
    box.hidden = false;
    box.className = 'rm-status ' + kind;
    box.textContent = msg;
    box.focus();
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  var q = new URLSearchParams(location.search).get('status');
  var msgs = {
    ok: ['ok', "Thanks. Your removal request was sent. We'll follow up by email."],
    invalid: ['err', 'Please check the required fields and try again.'],
    retry: ['err', 'Please wait a moment and submit the form again.'],
    limit: ['err', 'Too many requests right now. Please try again later.'],
    error: ['err', 'Something went wrong. Please try again.']
  };
  if (q && msgs[q]) show(msgs[q][0], msgs[q][1]);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (el) {
      var ok = el.value.trim() !== '' && (el.type !== 'email' || /^\S+@\S+\.\S{2,}$/.test(el.value.trim()));
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) { show('err', 'Please fill in the required fields (a valid email is needed so we can reply).'); bad.focus(); return; }
    btn.disabled = true; btn.textContent = 'Sending...';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (res) {
        if (res.j && res.j.ok) {
          form.reset(); form.hidden = true;
          show('ok', "Thanks. Your removal request was sent. We'll follow up by email.");
        } else {
          show('err', (res.j && res.j.error) || 'Something went wrong. Please try again.');
          t.value = String(Date.now() - 4000);
          btn.disabled = false; btn.textContent = 'Send removal request';
        }
      })
      .catch(function () {
        show('err', 'We could not reach the server. Check your connection and try again.');
        btn.disabled = false; btn.textContent = 'Send removal request';
      });
  });
})();
