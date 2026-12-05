# Mesure des titles et descriptions en pixels, comme dans les résultats Google (Arial 20 px / 14 px).
# Usage : serveur lancé (pnpm start -p 3200), puis
#   NO_PROXY=localhost BASE_URL=http://localhost:3200 python3 scripts/serp.py [-v]
# Nécessite Pillow et la police Liberation Sans (métriques identiques à Arial).
# Code de sortie 1 si une page dépasse : title > 560 px, description > 900 px ou > 155 caractères.
import os, re, html, urllib.request, sys
from PIL import ImageFont
T = ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", 20)
D = ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", 14)
base = os.environ.get("BASE_URL", "http://localhost:3200").rstrip("/")
bad = 0
sm = urllib.request.urlopen(base + "/sitemap.xml").read().decode()
paths = [re.sub(r"https?://[^/]+", "", u) or "/" for u in re.findall(r"<loc>([^<]+)</loc>", sm)]
print(f"{'page':48} {'title':>12} {'desc':>14}")
for p in paths:
    h = urllib.request.urlopen(base + p).read().decode()
    t = html.unescape(re.search(r"<title>(.*?)</title>", h).group(1))
    d = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', h).group(1))
    tw, dw = T.getlength(t), D.getlength(d)
    flag = ("  TITRE>560" if tw > 560 else "") + ("  DESC>900" if dw > 900 else "") + ("  DESC>155c" if len(d) > 155 else "")
    bad += bool(flag)
    print(f"{p:48} {len(t):3}c {tw:5.0f}px {len(d):3}c {dw:5.0f}px{flag}")
    if "-v" in sys.argv: print("   T:", t, "\n   D:", d)
print(f"\n{len(paths)} pages, {bad} dépassement(s).")
sys.exit(1 if bad else 0)
