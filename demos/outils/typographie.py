"""Typographie française des textes d'une démonstration.

    python3 outils/typographie.py restaurant            corrige les sources
    python3 outils/typographie.py restaurant --verifie  contrôle les pages construites (dist)

Espace fine insécable avant ? ! ; — espace insécable avant : et à l'intérieur des guillemets « ».
N'agit que sur les textes : ni le code, ni les styles.
"""
import html, pathlib, re, sys

FINE, INSEC = "\u202f", "\u00a0"
CODE = re.compile(r"[={}]|&&|\|\||=>")

def corrige(t):
    t = re.sub(r"(?<=\S) (?=[?!;])", FINE, t)
    t = re.sub(r"(?<=[\w»)’]) :(?=\s|$)", INSEC + ":", t)
    return t.replace("« ", "«" + INSEC).replace(" »", INSEC + "»")

def redige(t):
    return bool(re.search(r"[A-Za-zÀ-ÿ’]{2,}[ ,]+[A-Za-zÀ-ÿ’]{1,}", t)) and not CODE.search(t)

def chaines(src):
    return re.sub(r'"([^"\\\n]{6,})"', lambda m: f'"{corrige(m[1]) if redige(m[1]) else m[1]}"', src)

def texte(src):
    # Texte entre deux balises ou accolades, une fois les chaînes traitées.
    return re.sub(r"(?<=[>}])([^<>{}]+)(?=[<{])", lambda m: corrige(m[1]) if re.search(r"[A-Za-zÀ-ÿ]{2}", m[1]) and '"' not in m[1] and "`" not in m[1] and "?." not in m[1] else m[1], src)

site = pathlib.Path(__file__).resolve().parent.parent / sys.argv[1]
if "--verifie" in sys.argv:
    fautes = 0
    for p in sorted((site / "dist").rglob("*.html")):
        t = re.sub(r"<(script|style)\b.*?</\1>", "", p.read_text(), flags=re.S)
        t = html.unescape(re.sub(r"<[^>]+>", "\n", t) + "\n" + "\n".join(re.findall(r'(?:alt|content|placeholder|aria-label)="([^"]*)"', t)))
        for l in t.split("\n"):
            if re.search(r" [?!;:»](?:\s|$)|« |[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]|\w[?!»]|\.\.\.", l) and "http" not in l and "script-src" not in l:
                fautes += 1
                print(f"{p.name}: {l.strip()[:110]}")
    print(fautes, "ligne(s) à revoir")
    sys.exit(bool(fautes))

for p in sorted([*(site / "src").rglob("*.astro"), *(site / "src").rglob("*.ts")]):
    s = p.read_text()
    if p.suffix == ".ts":
        n = chaines(s)
    else:
        morceaux = re.split(r"(<style\b.*?</style>|<script\b.*?</script>|\A---.*?\n---)", s, flags=re.S)
        n = "".join(m if m.startswith("<style") else chaines(m) if m.startswith(("<script", "---")) else texte(chaines(m)) for m in morceaux)
    if n != s:
        p.write_text(n)
        print("corrigé :", p.relative_to(site))
