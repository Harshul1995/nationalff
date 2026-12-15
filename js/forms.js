/* Contact + newsletter forms (static site, no backend). Everything is delivered ONLY to TO (Yahoo).
   The site tries these in order and stops at the first that works:
     1. Google Apps Script  (recommended - see tools/apps-script-mailer.gs and README)
     2. EmailJS             (optional)
     3. FormSubmit          (needs a one-time activation email)
   Phones: some mobile browsers will not let a page READ Google's reply (a CORS rule), even though the message is delivered.
   When that happens the form sends once more in a way that does not need the reply, so a delivered message is never reported as lost.
   If the browser will not send it that way either (some iPhones), the form posts the message like a plain web form through a hidden frame.
   If everything fails the visitor gets a pre-filled WhatsApp link, a tap-to-email link and a "Show details" link, so no enquiry is lost.
   Debug: open the site with ?debug=1 at the end of the address - the real error is shown under the form. */
(function () {
  'use strict';
  var TO = 'newnational_furnishing@yahoo.com';
  var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyE_Dh7rlZxezghLY6tMvsVT_4WS6wniQgH9Q1rDjUVtNs3lk2788VrYMcR_CQhPaOVlQ/exec';                                 /* <- paste the Apps Script "Web app" URL (https://script.google.com/macros/s/.../exec) */
  var EMAILJS = { service: '', template: '', key: '' };     /* <- optional: EmailJS Service ID, Template ID, Public Key */
  var EJ_URL = 'https://api.emailjs.com/api/v1.0/email/send';
  var FS = 'https://formsubmit.co/ajax/' + TO;
  var FAIL = 'Sorry, we could not send your message. Please call us on +91 98252 90860 or +91 99989 70508.';
  var FAIL_CONTACT = 'We could not send this automatically. Please send it with one tap below (your message is already filled in), or call us on +91 98252 90860 / +91 99989 70508.';
  var VERSION = 'v7';
  var violations = [];                                       /* anything the browser blocked because of the site security policy */
  try { document.addEventListener('securitypolicyviolation', function (e) { if (violations.length < 8) violations.push((e.violatedDirective || e.effectiveDirective || '?') + ' blocked ' + String(e.blockedURI || '?').slice(0, 90)); }); } catch (x) { /* very old browser */ }
  var DEBUG = /[?&]debug=1/.test(location.search);

  function post(url, opts, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 20000);
    opts.signal = ctl ? ctl.signal : undefined;
    return fetch(url, opts).then(function (r) { clearTimeout(to); return r; }, function (e) { clearTimeout(to); throw e; });
  }
  function val(f, n) { var x = f.querySelector('[name=' + n + ']'); return x ? x.value : ''; }
  function subjectFor(isContact) { return isContact ? 'New enquiry - National Foam & Fabrics website' : 'Newsletter sign-up - National Foam & Fabrics'; }
  function fields(f, isContact) {
    return { subject: subjectFor(isContact), name: val(f, 'name') || '(newsletter sign-up)', email: val(f, 'email'), reply_to: val(f, 'email'),
             phone: val(f, 'phone') || '-', interest: val(f, 'interest') || '-', message: isContact ? val(f, 'message') : 'Newsletter sign-up' };
  }

  /* each sender returns a promise; it rejects with Error(reason) on any failure */
  /* One-tap reachability check shown under "Show details": can this phone reach each outside service at all? */
  function probe(label, url, mode) {
    return new Promise(function (resolve) {
      var t0 = new Date().getTime(), done = false;
      var to = setTimeout(function () { if (!done) { done = true; resolve(label + ': no answer in 6 seconds'); } }, 6000);
      fetch(url, { mode: mode || 'no-cors', cache: 'no-store' }).then(function () {
        if (!done) { done = true; clearTimeout(to); resolve(label + ': reachable (' + (new Date().getTime() - t0) + ' ms)'); }
      }, function (e) {
        if (!done) { done = true; clearTimeout(to); resolve(label + ': FAILED (' + (e && e.message ? e.message : e) + ')'); }
      });
    });
  }
  function sendAppsScript(f, isContact, log) {
    var p = fields(f, isContact); p.type = isContact ? 'contact' : 'newsletter';
    var body = JSON.stringify(p);
    function note(msg, e) { log.push(msg + (e && e.message ? ' (' + e.name + ': ' + e.message + ')' : '')); }
    return post(APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }, 10000)
      .then(function (r) { return r.json(); })
      .then(function (d) { if (!d || d.ok !== true) throw new Error('script said: ' + JSON.stringify(d)); })
      .catch(function (e) {
        /* A browser-level failure (network blocked, reply unreadable on this phone, no answer) gets two more tries.
           A real answer from the script ("busy", "invalid") or unreadable HTML never counts as sent. */
        if (!(e && (e.name === 'TypeError' || e.name === 'AbortError'))) throw e;
        note('step 1 failed: could not read Google\'s reply', e);
        return post(APPS_SCRIPT_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }, 8000)
          .then(function (r2) { if (r2 && (r2.type === 'opaque' || r2.ok)) return 'blind'; throw new Error('no-cors send was not accepted'); })
          .catch(function (e2) {
            note('step 2 failed: plain send', e2);
            return sendViaFrame(p, log);                       /* step 3: like a normal web form, through a hidden frame */
          });
      });
  }
  /* Posts the enquiry to the Google script exactly like a classic HTML form (no fetch, so it also works where fetch is blocked).
     The body is plain text that happens to be valid JSON (the form's name/value pair is split around the "=" sign). */
  function sendViaFrame(p, log) {
    return new Promise(function (resolve, reject) {
      var name = 'nrh-sink-' + new Date().getTime() + '-' + Math.floor(Math.random() * 1000), json = JSON.stringify(p), stage = 0, finished = false, timer;
      var ifr = document.createElement('iframe'); ifr.name = name; ifr.id = name; ifr.title = 'Message delivery'; ifr.tabIndex = -1;
      ifr.setAttribute('aria-hidden', 'true'); ifr.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      var form = document.createElement('form'); form.method = 'POST'; form.action = APPS_SCRIPT_URL; form.target = name; form.enctype = 'text/plain'; form.acceptCharset = 'UTF-8'; form.style.display = 'none';
      var inp = document.createElement('input'); inp.type = 'hidden'; inp.name = json.slice(0, -1) + ',"pad":"'; inp.value = '"}'; form.appendChild(inp);
      function end(ok, err) {
        if (finished) return; finished = true; clearTimeout(timer);
        setTimeout(function () { try { document.body.removeChild(ifr); document.body.removeChild(form); } catch (x) { /* already gone */ } }, 2000);
        if (ok) { log.push('step 3 used: hidden-frame form post (delivery cannot be confirmed)'); resolve('blind'); } else { log.push('step 3 failed: ' + err.message); reject(err); }
      }
      function go() { if (stage !== 0) return; stage = 1; timer = setTimeout(function () { end(false, new Error('hidden-frame post got no answer in 9 seconds')); }, 9000); try { form.submit(); } catch (x) { end(false, x); } }
      ifr.addEventListener('load', function () { if (stage === 0) go(); else if (stage === 1) end(true); });   /* 1st load = empty frame ready, 2nd = Google answered */
      document.body.appendChild(ifr); document.body.appendChild(form);
      setTimeout(go, 400);                                      /* some browsers never announce the empty frame */
    });
  }
  function sendEmailJS(f, isContact, log) {
    return post(EJ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service_id: EMAILJS.service, template_id: EMAILJS.template, user_id: EMAILJS.key, template_params: fields(f, isContact) }) })
      .then(function (r) { if (r.ok) return; return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t); }); });
  }
  function sendFormSubmit(f, isContact, log) {
    var g = new FormData(f);
    g.delete('bot-field'); g.delete('_next');
    g.set('_captcha', 'false'); g.set('_template', 'table'); g.set('_subject', subjectFor(isContact));
    var em = val(f, 'email'); if (em) g.set('_replyto', em);
    return post(FS, { method: 'POST', headers: { Accept: 'application/json' }, body: g }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !(d.success === true || d.success === 'true')) throw new Error('HTTP ' + r.status + ' ' + JSON.stringify(d));
      });
    });
  }

  var forms = document.querySelectorAll('form[data-nrh]');
  Array.prototype.forEach.call(forms, function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var isContact = f.getAttribute('name') === 'contact';
      var btn = f.querySelector('button[type=submit],input[type=submit]');
      var st = f.querySelector('.nrh-status');
      var label = btn ? (btn.tagName === 'INPUT' ? btn.value : btn.textContent) : '';
      function setBtn(t) { if (!btn) return; if (btn.tagName === 'INPUT') btn.value = t; else btn.textContent = t; }
      function say(ok, m) { if (!st) return; st.className = 'nrh-status ' + (ok ? 'ok' : 'err'); st.textContent = m; }
      function done() { if (btn) { btn.disabled = false; setBtn(label); } }
      var okMsg = isContact ? 'Thank you! Your message has been sent. We will get back to you shortly.' : 'Thank you for subscribing!';
      var hp = f.querySelector('[name=bot-field]');
      if (hp && hp.value) { f.reset(); say(true, okMsg); return; }          /* bot: pretend success */
      if (btn) { btn.disabled = true; setBtn('Sending\u2026'); }
      say(true, '');

      var chain = [];
      if (APPS_SCRIPT_URL) chain.push(['Google Apps Script', sendAppsScript]);
      if (EMAILJS.service && EMAILJS.template && EMAILJS.key) chain.push(['EmailJS', sendEmailJS]);
      chain.push(['FormSubmit', sendFormSubmit]);
      var errors = [];
      function run(i) {
        return chain[i][1](f, isContact, errors).then(function (how) { return { via: chain[i][0], blind: how === 'blind' }; }, function (e) {
          var msg = chain[i][0] + ': ' + (e && e.message ? e.message : e); errors.push(msg); console.error('Send failed -', msg);
          if (i + 1 < chain.length) return run(i + 1);
          throw e;
        });
      }
      run(0).then(function (res) {
          f.reset(); if (DEBUG) console.log('Sent via', res.via, res.blind ? '(unconfirmed)' : '', '- forms.js', VERSION);
          say(true, okMsg + (res.blind && isContact ? ' If you do not hear back from us soon, please call or WhatsApp us on +91 98252 90860.' : ''));
          if (st && DEBUG && res.blind) { var n = document.createElement('div'); n.style.cssText = 'font:12px/1.4 monospace;color:#444;margin-top:8px;text-align:left;white-space:pre-wrap'; n.textContent = 'DEBUG  forms.js ' + VERSION + '\nsent WITHOUT confirmation:\n' + errors.join('\n'); st.appendChild(n); }
        })
        .catch(function () {
          say(false, isContact ? FAIL_CONTACT : FAIL);
          function addDetails() {
            if (!st) return;
            var dl = document.createElement('a'); dl.href = '#'; dl.textContent = 'Show details'; dl.style.cssText = 'display:inline-block;margin-top:14px;font-size:13px;color:#666;text-decoration:underline';
            var dd = null;
            dl.addEventListener('click', function (ev2) {
              ev2.preventDefault(); if (dd) { dd.style.display = dd.style.display === 'none' ? 'block' : 'none'; return; }
              dd = document.createElement('div'); dd.style.cssText = 'font:12px/1.45 monospace;color:#444;margin-top:8px;text-align:left;white-space:pre-wrap;word-break:break-word';
              var head = 'forms.js ' + VERSION + '\n' + (navigator.userAgent || '').slice(0, 140) + '\n' + errors.join('\n') +
                         '\nsecurity-policy blocks: ' + (violations.length ? '\n  ' + violations.join('\n  ') : 'none recorded') + '\nconnection test:';
              dd.textContent = head; st.appendChild(dd);
              var lines = [];
              function show() { dd.textContent = head + '\n  ' + lines.join('\n  '); }
              [['this website', 'data/reviews.json', 'same-origin'], ['Google script site', 'https://script.google.com/'], ['Google reply host', 'https://script.googleusercontent.com/'], ['FormSubmit', 'https://formsubmit.co/']].forEach(function (t) {
                probe(t[0], t[1], t[2]).then(function (line) { lines.push(line); show(); });
              });
            });
            st.appendChild(document.createElement('br')); st.appendChild(dl);
          }
          if (st && DEBUG) { var pre = document.createElement('div'); pre.style.cssText = 'font:12px/1.4 monospace;color:#444;margin-top:8px;text-align:left;white-space:pre-wrap'; pre.textContent = 'DEBUG  forms.js ' + VERSION + '\nroutes tried: ' + chain.map(function (c) { return c[0]; }).join(' > ') + '\n' + errors.join('\n'); st.appendChild(pre); }
          if (!isContact || !st) { addDetails(); return; }
          /* Never lose a lead: offer the same enquiry, pre-filled, on WhatsApp and by email. The form is not reset, so values are intact. */
          var txt = 'Hello, I am ' + val(f, 'name') + '. ' + (val(f, 'interest') ? 'Interested in: ' + val(f, 'interest') + '. ' : '') + val(f, 'message') +
                    (val(f, 'phone') ? ' Phone: ' + val(f, 'phone') + '.' : '') + (val(f, 'email') ? ' Email: ' + val(f, 'email') : '');
          var box = document.createElement('div'); box.style.cssText = 'margin:14px auto 0;max-width:340px';
          var a = document.createElement('a');
          a.href = 'https://wa.me/919825290860?text=' + encodeURIComponent(txt);
          a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Send on WhatsApp';
          a.style.cssText = 'display:block;padding:13px 18px;border-radius:50px;background:#0f8546;color:#fff;font-weight:700;text-decoration:none;text-align:center;margin-bottom:10px';
          var m = document.createElement('a');
          m.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subjectFor(true)) + '&body=' + encodeURIComponent(txt.slice(0, 1500));
          m.textContent = 'Send by email';
          m.style.cssText = 'display:block;padding:11px 18px;border-radius:50px;border:2px solid #0f8546;background:#fff;color:#0b7a3d;font-weight:700;text-decoration:none;text-align:center';
          box.appendChild(a); box.appendChild(m); st.appendChild(box);
          addDetails();
        })
        .then(done);
    });
  });
})();
