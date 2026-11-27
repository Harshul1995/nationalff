#!/usr/bin/env python3
"""Re-applies the site's Content Security Policy (tools/csp.txt) to every page.
Use it when you add a NEW outside service (for example analytics or a chat widget): add its address to
tools/csp.txt (e.g. add https://www.googletagmanager.com to script-src), then run:  python3 tools/update-csp.py
Check the browser console (F12) afterwards: any line starting 'Refused to ...' names what the policy blocked."""
import glob, re
csp = open('tools/csp.txt', encoding='utf-8').read().strip()
n = 0
for p in glob.glob('*.html'):
    s = open(p, encoding='utf-8').read()
    t = re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)', lambda m: m.group(1) + csp + m.group(2), s)
    if t != s: open(p, 'w', encoding='utf-8').write(t); n += 1
print('policy updated on', n, 'page(s)')
