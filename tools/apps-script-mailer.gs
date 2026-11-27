/* National Foam & Fabrics - website form mailer (Google Apps Script), hardened.
   Receives the website's enquiry and emails it ONLY to the Yahoo address below.
   Protections: strict input checks and size caps, blocks header-injection tricks, link-spam filter,
   ignores accidental double-sends, and caps how many emails can be sent per minute / hour / day so the
   form cannot be used to flood your inbox or burn your Google email quota. */
var TO = 'newnational_furnishing@yahoo.com';
var LIMIT_PER_MINUTE = 5, LIMIT_PER_HOUR = 25, LIMIT_PER_DAY = 80;

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents || e.postData.contents.length > 8000) return out({ ok: false, error: 'bad request' });
    var d = JSON.parse(e.postData.contents);
    if (!d || typeof d !== 'object') return out({ ok: false, error: 'bad request' });
    var type = d.type === 'contact' ? 'contact' : (d.type === 'newsletter' ? 'newsletter' : '');
    if (!type) return out({ ok: false, error: 'bad request' });

    var email = clean(d.email, 120).replace(/^\s+|\s+$/g, '');
    if (!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(email)) return out({ ok: false, error: 'invalid email' });
    var name = clean(d.name, 100), phone = clean(d.phone, 40), interest = clean(d.interest, 100), message = clean(d.message, 3000);
    if (type === 'contact') {
      if (message.replace(/\s/g, '').length < 5) return out({ ok: false, error: 'message too short' });
      if ((message.match(/https?:\/\//gi) || []).length > 2) return out({ ok: false, error: 'too many links' });   // typical spam
    }

    var lock = LockService.getScriptLock(); lock.waitLock(8000);
    try {
      var cache = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
      var dup = 'dup_' + digest(type + '|' + email + '|' + message);
      if (cache.get(dup)) return out({ ok: true });                                   // same message sent twice (double click): do not email twice
      if (!allow(cache, 'min', 60, LIMIT_PER_MINUTE) || !allow(cache, 'hr', 3600, LIMIT_PER_HOUR)) return out({ ok: false, error: 'busy' });
      var today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd');
      var count = props.getProperty('dayKey') === today ? Number(props.getProperty('dayCount') || 0) : 0;
      if (count >= LIMIT_PER_DAY) return out({ ok: false, error: 'busy' });
      props.setProperties({ dayKey: today, dayCount: String(count + 1) });
      cache.put(dup, '1', 600);

      var subject = type === 'contact' ? 'New enquiry - National Foam & Fabrics website' : 'Newsletter sign-up - National Foam & Fabrics';
      var body = (type === 'contact'
        ? 'Name: ' + name + '\nEmail: ' + email + '\nPhone: ' + phone + '\nInterested in: ' + interest + '\n\nMessage:\n' + message
        : 'New newsletter sign-up\nEmail: ' + email) + '\n\n-- sent from nationalrexine.in';
      MailApp.sendEmail({ to: TO, subject: subject, body: body, replyTo: email, name: 'National Foam & Fabrics website' });
    } finally { lock.releaseLock(); }
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: 'error' });                                         // never reveal internal details
  }
}
function allow(cache, name, ttl, limit) { var k = 'rl_' + name, n = Number(cache.get(k) || 0); if (n >= limit) return false; cache.put(k, String(n + 1), ttl); return true; }
function digest(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)); }
function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, n); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Run this once from the editor (Run button) to grant permission and to send yourself a test email. */
function testSend() { MailApp.sendEmail(TO, 'Test from website mailer', 'If you can read this, the mailer works.'); }
