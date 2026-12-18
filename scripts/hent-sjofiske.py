"""Henter sjøfiskeplassene fra kommunens «Tur- og fiskekart for Karmøy kommune» (PDF) til
public/data/sjofiske.json. Kjør med `npm run sjo:hent` (krever Python 3 med pdfplumber og numpy).

Kartet har en tabell med 96 sjøfiskeplasser (nummer, navn, parkering/adkomst, annet) og plassene
tegnet som svarte fisk med nummer. En tynn strek går fra fisken til en rød prikk på land: prikken er
plassen. Posisjonen regnes om fra PDF-koordinater til lengde- og breddegrad med en tilpasning
(minste kvadrater) mot ferskvannene i kommunens kart, der vi har koordinater i scripts/hent-vann.mjs.
Kontrollert mot Kartverkets stedsnavn 2026-12-18: Mortholmen 17 m, Raugholmen 61 m, Stoknes 68 m.

Eieren 2026-12-18: «Det er ferskvann som er hovedfokus, men sjøfiske kan være et tilleggsvalg».
"""

import json
import math
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np
import pdfplumber

# ---------- Konstanter ----------
PDF_URL = "https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf"
ROT = Path(__file__).resolve().parent.parent
UT = ROT / "public" / "data" / "sjofiske.json"
FERSKVANN_KILDE = ROT / "scripts" / "hent-vann.mjs"
KART_SIDE = 1
# Fargene i PDF-en (RGB 0–1): svart fisk (sjø), rød fisk (ferskvann), hvite tall, strek til prikken
SVART_FISK = (0.098, 0.102, 0.102)
RØD_FISK = 0.804
STREK = (0.329, 0.396, 0.529)
# Prikken for en sjøfiskeplass er 2,8 pt bred og rød
PRIKK_BREDDE = 2.8
# Tall som står tettere enn dette (pt) hører til samme nummer («1» «1» = 11)
SIFFER_AVSTAND = 4
# En strek kobles når enden er så nær prikken (pt) og fisken (pt)
MAKS_TIL_PRIKK = 4
MAKS_TIL_FISK = 8
# Breddegrad for flat omregning (meter); kartet dekker under 40 km
LAT0 = 59.25
M_PER_GRAD = 111320
# Punkter med større avvik enn dette (m) tas ut av tilpasningen (ikoner langt fra midten av vannet)
MAKS_AVVIK_M = 150


def farge(o, nøkkel):
    c = o.get(nøkkel)
    return tuple(round(v, 3) for v in c) if isinstance(c, (list, tuple)) else c


# ---------- Tabellen ----------
# Tabellen «Sjøfiske:» står nederst til høyre på kartsiden (PDF-punkter). pdftotext -layout holder
# kolonnene på plass; pdfplumber delte opp noen rader med sperret skrift.
TABELL_RAMME = {"x": 890, "y": 1440, "W": 794, "H": 944}


def les_tabell(pdf_fil):
    """Rader i tabellen «Sjøfiske:»: {nr, navn, adkomst, annet}, kolonnene etter overskriftene."""
    r = TABELL_RAMME
    tekst = subprocess.run(["pdftotext", "-f", str(KART_SIDE + 1), "-l", str(KART_SIDE + 1), "-layout", "-x", str(r["x"]), "-y", str(r["y"]), "-W", str(r["W"]), "-H", str(r["H"]), str(pdf_fil), "-"], capture_output=True, text=True, check=True).stdout
    linjer = tekst.splitlines()
    topp = next(l for l in linjer if "Parkering/Adkomst" in l)
    k_adkomst, k_annet = topp.index("Parkering/Adkomst"), topp.index("Annet")
    rader = []
    for l in linjer:
        m = re.match(r"^\s*(\d{1,2})\)\s*(.*)$", l[:k_adkomst])
        if not m:
            continue
        rader.append({"nr": int(m.group(1)), "navn": m.group(2).strip().rstrip("."), "adkomst": l[k_adkomst:k_annet].strip(), "annet": l[k_annet:].strip()})
    return rader


# ---------- Kartet ----------
def tall_på_fisk(side):
    """Hvite tall i fiskeikonene, med ikonets farge og ramme: [{nr, x, y, fisk, ramme}]."""
    hvite = [c for c in side.chars if c["text"].isdigit() and isinstance(c["non_stroking_color"], (list, tuple)) and c["non_stroking_color"][0] > 0.9]
    hvite.sort(key=lambda c: (round(c["top"]), c["x0"]))
    tall = []
    for c in hvite:
        if tall and abs(tall[-1]["top"] - c["top"]) < 1 and 0 <= c["x0"] - tall[-1]["x1"] < SIFFER_AVSTAND:
            tall[-1]["tekst"] += c["text"]
            tall[-1]["x1"] = c["x1"]
        else:
            tall.append({"tekst": c["text"], "x0": c["x0"], "x1": c["x1"], "top": c["top"], "bottom": c["bottom"]})
    fylte = [k for k in side.curves if k.get("fill") and (k["x1"] - k["x0"]) < 60]
    ut = []
    for t in tall:
        cx, cy = (t["x0"] + t["x1"]) / 2, (t["top"] + t["bottom"]) / 2
        under = sorted((k for k in fylte if k["x0"] <= cx <= k["x1"] and k["top"] <= cy <= k["bottom"]), key=lambda k: (k["x1"] - k["x0"]) * (k["bottom"] - k["top"]))
        if not under:
            continue
        k = under[0]
        ut.append({"nr": int(t["tekst"]), "fisk": farge(k, "non_stroking_color"), "ramme": (k["x0"], k["top"], k["x1"], k["bottom"])})
    return ut


def avstand_ramme(p, r):
    x0, y0, x1, y1 = r
    return math.hypot(max(x0 - p[0], 0, p[0] - x1), max(y0 - p[1], 0, p[1] - y1))


def sjø_prikker(side, fisker):
    """{nr: (x, y)} i PDF-koordinater: prikken i enden av streken fra hver svart fisk."""
    prikker = [((k["x0"] + k["x1"]) / 2, (k["top"] + k["bottom"]) / 2) for k in side.curves if k.get("fill") and abs((k["x1"] - k["x0"]) - PRIKK_BREDDE) < 0.2 and isinstance(k.get("non_stroking_color"), (list, tuple)) and k["non_stroking_color"][0] > 0.7 and k["non_stroking_color"][1] < 0.3]
    svarte = [f for f in fisker if f["fisk"] == SVART_FISK]
    # Endepunktene fra «pts»: rammen (x0, top, x1, bottom) gir feil hjørner for streker som stiger
    streker = [list(l["pts"]) for l in side.lines if farge(l, "stroking_color") == STREK]
    streker += [list(k["pts"]) for k in side.curves if farge(k, "stroking_color") == STREK and not k.get("fill")]
    funnet = {}
    for s in streker:
        beste = None
        for a, b in ((s[0], s[-1]), (s[-1], s[0])):
            p = min(prikker, key=lambda q: math.hypot(q[0] - a[0], q[1] - a[1]))
            f = min(svarte, key=lambda f: avstand_ramme(b, f["ramme"]))
            dp, df = math.hypot(p[0] - a[0], p[1] - a[1]), avstand_ramme(b, f["ramme"])
            if beste is None or dp + df < beste[0]:
                beste = (dp + df, dp, df, p, f)
        _, dp, df, p, f = beste
        if dp <= MAKS_TIL_PRIKK and df <= MAKS_TIL_FISK:
            funnet.setdefault(f["nr"], []).append(p)
    # Samme nummer to ganger: tallet var delt i to (f.eks. «1» «1» for 11). Prikken som ikke er
    # brukt, hører til nummeret som mangler.
    mangler = [n for n in range(1, 97) if n not in funnet]
    for nr, liste in list(funnet.items()):
        while len(liste) > 1 and mangler:
            funnet[mangler.pop(0)] = [liste.pop()]
    return {nr: liste[0] for nr, liste in funnet.items()}


def tilpasning(side, fisker):
    """Omregning PDF-koordinater → (lat, lng) fra ferskvannene i hent-vann.mjs (minste kvadrater)."""
    kilde = FERSKVANN_KILDE.read_text(encoding="utf-8")
    kjent = {int(m.group(1)): (float(m.group(2)), float(m.group(3))) for m in re.finditer(r"\{ nr: (\d+), navn: \"[^\"]+\",[^}]*?punkt: \[([\d.]+), ([\d.]+)\]", kilde)}
    røde = [f for f in fisker if isinstance(f["fisk"], tuple) and abs(f["fisk"][0] - RØD_FISK) < 0.01 and f["nr"] in kjent]
    A = np.array([[(f["ramme"][0] + f["ramme"][2]) / 2, (f["ramme"][1] + f["ramme"][3]) / 2, 1] for f in røde])
    cos0 = math.cos(math.radians(LAT0))
    M = np.array([[kjent[f["nr"]][1] * cos0 * M_PER_GRAD, kjent[f["nr"]][0] * M_PER_GRAD] for f in røde])
    bruk = np.arange(len(røde))
    for _ in range(3):
        cx = np.linalg.lstsq(A[bruk], M[bruk, 0], rcond=None)[0]
        cy = np.linalg.lstsq(A[bruk], M[bruk, 1], rcond=None)[0]
        avvik = np.hypot(A @ cx - M[:, 0], A @ cy - M[:, 1])
        bruk = np.array([i for i in bruk if avvik[i] < max(MAKS_AVVIK_M, np.percentile(avvik[bruk], 80) * 2)])
    print(f"Tilpasning: {len(bruk)} av {len(røde)} ferskvann, median avvik {np.median(avvik[bruk]):.0f} m, {math.hypot(cx[0], cy[0]):.2f} m per pt", file=sys.stderr)

    def til_lat_lng(x, y):
        return (float(cy @ [x, y, 1]) / M_PER_GRAD, float(cx @ [x, y, 1]) / (cos0 * M_PER_GRAD))

    return til_lat_lng


def main():
    pdf_fil = ROT / "node_modules" / ".cache" / "tur-og-fiskekart.pdf"
    pdf_fil.parent.mkdir(parents=True, exist_ok=True)
    if not pdf_fil.exists():
        urllib.request.urlretrieve(PDF_URL, pdf_fil)
    side = pdfplumber.open(pdf_fil).pages[KART_SIDE]
    rader = les_tabell(pdf_fil)
    fisker = tall_på_fisk(side)
    prikker = sjø_prikker(side, fisker)
    til_lat_lng = tilpasning(side, fisker)
    plasser, uten = [], []
    brukt = set()
    for r in rader:
        if r["nr"] not in prikker or r["nr"] in brukt:
            uten.append(f'{r["nr"]}) {r["navn"]}')
            continue
        brukt.add(r["nr"])
        lat, lng = til_lat_lng(*prikker[r["nr"]])
        plasser.append({"id": f"sjo-{r['nr']}", "nr": r["nr"], "navn": r["navn"], "adkomst": r["adkomst"], "annet": r["annet"], "lat": round(lat, 6), "lng": round(lng, 6)})
    UT.write_text(json.dumps({"kilde": PDF_URL, "plasser": plasser}, ensure_ascii=False, indent="\t") + "\n", encoding="utf-8")
    print(f"{len(plasser)} sjøfiskeplasser til {UT.relative_to(ROT)}", file=sys.stderr)
    if uten:
        print(f"Uten plass i kartet (eller nummeret står to ganger i tabellen): {', '.join(uten)}", file=sys.stderr)


if __name__ == "__main__":
    main()
