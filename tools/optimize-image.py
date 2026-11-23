#!/usr/bin/env python3
"""Make the fast, responsive versions of a hero photo for this site.

  python3 tools/optimize-image.py my-photo.jpg showroom
  -> img/hero/showroom-750.webp, -1100.webp, -1500.webp  (phones get the small one, big screens the large one)

Then, in the hero slide, use this markup (see index.html for a working example):
  <div class="carousel-background"><picture>
    <source type="image/webp" srcset="img/hero/showroom-750.webp 750w, img/hero/showroom-1100.webp 1100w, img/hero/showroom-1500.webp 1500w" sizes="100vw">
    <img src="img/my-photo.jpg" alt="" width="1500" height="843" decoding="async">
  </picture></div>
Needs: pip install pillow. Best source: a LANDSCAPE photo at least 1500px wide."""
import sys, os
from PIL import Image
if len(sys.argv) != 3: sys.exit(__doc__)
src, name = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); os.makedirs('img/hero', exist_ok=True)
for w in (750, 1100, 1500):
    r = im if im.size[0] <= w else im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS)
    out = f'img/hero/{name}-{w}.webp'; r.save(out, 'WEBP', quality=60, method=6); print(out, round(os.path.getsize(out) / 1024), 'KB')
print('original size:', im.size)
