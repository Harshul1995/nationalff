# National Foam & Fabrics – nationalrexine.in

Static site served by GitHub Pages (custom domain via `CNAME`).

## Contact + newsletter forms -> Yahoo inbox only
Enquiries are delivered ONLY to `newnational_furnishing@yahoo.com` (`js/forms.js`). The site tries, in order:
1. **Google Apps Script** (recommended, free, no activation email, no Yahoo app password) - setup below
2. **EmailJS** (optional) - fill `EMAILJS = {service, template, key}` in `js/forms.js`
3. **FormSubmit** (needs a one-time activation email to the Yahoo inbox; may be blocked by Yahoo or by ad blockers)
If all fail, the visitor gets a pre-filled WhatsApp link, so no enquiry is lost.

### Apps Script setup (5 minutes)
1. Go to script.google.com (signed in to any Google account) -> **New project**.
2. Delete the sample code, paste the contents of `tools/apps-script-mailer.gs`, click **Save**.
3. Pick the function `testSend` in the toolbar and click **Run**. Google asks for permission:
   Review permissions -> choose your account -> Advanced -> "Go to ... (unsafe)" -> Allow.
   A test email must arrive in the Yahoo inbox (check spam once; mark "Not spam").
4. **Deploy -> New deployment -> type: Web app** -> Execute as: **Me** -> Who has access: **Anyone** -> Deploy. Copy the **Web app URL** (ends in `/exec`).
5. In `js/forms.js` paste it: `var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';` then commit and push.
If you ever edit the script, use Deploy -> Manage deployments -> edit -> New version (the URL stays the same).
Limit: about 100 emails/day on a free Google account, far more than enquiries need.

### Debugging
Open the site with `?debug=1` at the end of the address (e.g. nationalrexine.in/?debug=1#contact), submit, and the
real error from each provider is printed under the form (also in the browser console, F12).

## Customer reviews ("Loved by our customers")
The Google rating panel stays solid in the middle and real customer reviews glide behind it, right to left,
continuously (desktop: one row; phones: a row above and a row below). It pauses when someone hovers or touches it,
via the small pause button, when the tab is hidden, and it respects "reduce motion" settings.
All reviews live in `data/reviews.json` (one entry per review, in the order they should appear):

    { "name": "Reviewer Name", "text": "Exactly what they wrote.", "when": "Nov 2023" }

- Keep the customer's exact words (spelling mistakes, emojis, Gujarati/Hindi all fine). Line breaks are kept.
- Only 5-star reviews are shown (add `"rating": 4` to an entry to hide it). Any number of reviews works.
- To add new ones: Google Maps -> your business -> Reviews, copy the new ones, add entries at the top of the file, commit and push.

## Instagram feed (optional)
`.github/workflows/update-live-data.yml` runs when you run it from the Actions tab and writes `data/instagram-feed.json`.
Add the repo secret `BEHOLD_FEED_URL` (behold.so feed) in GitHub -> Settings -> Secrets and variables -> Actions.
Without it the Instagram section stays hidden. The Google rating card is static text ("Rated 5 stars on Google").

## Speed and quality notes (what was done, and how to keep it that way)
- Hero photos are real `<picture>` images in WebP at 3 sizes (phones download the small one); the first one is preloaded. To add or change one: `python3 tools/optimize-image.py photo.jpg name` (instructions inside the script).
- Pages only load the scripts they use. If you add a feature that needs a library, load it on that page only.
- Keep new images small: about 1500px wide for heroes, 800px for cards, and add `width`/`height` attributes plus `loading="lazy"` below the first screen (stops the page jumping while loading).
- Colours: green text and buttons use `--green-ink` / `--green-btn` in `css/enhance.css` so text stays readable (WCAG AA). Keep the bright green for decoration only.
- Test any change with Google PageSpeed Insights (pagespeed.web.dev) on the live address, on "Mobile".

## Security
This is a static site: there is no server, database, admin login or user accounts to attack, which removes most of what hackers go after. On top of that:
- A strict **Content Security Policy** (a `<meta>` tag on every page) only lets the site run its own scripts and talk to the few services it uses (Google Fonts, Google Maps, the Google form mailer, FormSubmit/EmailJS). Injected or third-party scripts are refused. If you add a new outside service, edit `tools/csp.txt` and run `python3 tools/update-csp.py`.
- Referrer policy, a clickjacking guard (`js/frame-guard.js`) and `rel="noopener"` on outside links.
- The form mailer (`tools/apps-script-mailer.gs`) checks and size-limits everything, blocks email-header tricks and link spam, ignores double-sends, and caps emails to 5/minute, 25/hour, 80/day. After changing it: Apps Script -> Deploy -> Manage deployments -> pencil -> Version: New version -> Deploy (the address stays the same).
- No passwords, keys or tokens are stored in this repo. Keep it that way.

**What protects you most is YOUR ACCOUNTS (do these):**
1. GitHub: turn on two-factor authentication (Settings -> Password and authentication); Settings -> Pages: "Enforce HTTPS" ticked; repo Settings -> Branches: protect `main` (block force pushes).
2. GoDaddy: turn on two-step verification, enable the domain lock, keep auto-renew on.
3. The Google account that owns the form script, and the Yahoo mailbox that receives enquiries: turn on two-step verification and use unique passwords.
4. Never share these logins; remove anyone you no longer work with.
Known item: jQuery 3.2.1 / Bootstrap 4.0.0 in `lib/` are old (public weaknesses need attacker-controlled text on the page, which this site never has, and the policy blocks the rest). Upgrade them together in a test copy and check every page before publishing.

## If the contact form does not send from someone's phone
1. On that phone open `nationalrexine.in/form-test.html` and press "Run the test" (it sends up to 3 test emails named "FORM TEST"). The screenshot shows which services the phone can reach and which sending methods work.
2. On the form itself, after a failed send tap "Show details": it lists the steps that failed, anything the site security policy blocked, and a live connection test.
3. Customers whose phone cannot send automatically get two big buttons (WhatsApp and email) with their message already filled in, so the enquiry still reaches the shop.
`form-test.html` is not linked from the site and tells search engines to ignore it. You can delete it when you no longer need it.

## Notes
- Linux is case-sensitive: keep file names and links identical in case.
- `pp.htm` / `term.htm` are redirect stubs for old URLs from the previous ASP.NET site.
