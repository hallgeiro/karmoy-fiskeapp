"""Henter sjøfiskeplassene fra kommunens «Tur- og fiskekart for Karmøy kommune» (PDF) til
public/data/karmoy/sjofiske.json. Kjør med `npm run sjo:hent` (krever Python 3 med pdfplumber og numpy).

Kartet har en tabell med 96 sjøfiskeplasser (nummer, navn, parkering/adkomst, annet) og plassene
tegnet som svarte fisk med nummer. En tynn strek går fra fisken til en rød prikk på land: prikken er
plassen. Posisjonen regnes om fra PDF-koordinater til lengde- og breddegrad med en tilpasning
(minste kvadrater) mot ferskvannene i kommunens kart, der vi har koordinater i scripts/hent-vann.mjs.
Deretter rettes hver plass lokalt ved å legge kysten i kommunekartet over Kartverkets (se
rett_lokalt).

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
from PIL import Image

# ---------- Konstanter ----------
PDF_URL = "https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf"
ROT = Path(__file__).resolve().parent.parent
UT = ROT / "public" / "data" / "karmoy" / "sjofiske.json"
FERSKVANN_KILDE = ROT / "scripts" / "kommuner" / "karmoy.mjs"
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

    invers = np.linalg.inv(np.array([[cx[0], cx[1]], [cy[0], cy[1]]]))

    def til_pt(lat, lng):
        """Motsatt vei: (lat, lng) → PDF-punkter (x, y); virker på tabeller."""
        e = lng * cos0 * M_PER_GRAD - cx[2]
        n = lat * M_PER_GRAD - cy[2]
        return invers[0, 0] * e + invers[0, 1] * n, invers[1, 0] * e + invers[1, 1] * n

    return til_lat_lng, til_pt


# ---------- Lokal retting mot Kartverkets kystlinje ----------
# Omregningen over bommet jevnt, opptil om lag 120 m mot nord (eieren 2026-12-18: Mortholmen Ytre lå i
# sjøen ved siden av holmen; i kommunens kart står prikken på sørvestspissen). Rundt hver plass legges
# kommunekartets kyst (lyseblått hav, gjengitt fra PDF-en) over Kartverkets kyst (topografisk kart,
# zoom 15), og forskyvningen der de passer best (krysskorrelasjon) flyttes plassen med. Skiller en
# plass seg ut fra naboene (lite kyst å kjenne igjen), brukes nabolagets median.
KART_DPI = 150
KV_ZOOM = 15
KV_URL = "https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png"
KV_MAPPE = ROT / "node_modules" / ".cache" / "kartverket"
VINDU_M = 500  # halv side i området rundt plassen
RUTE_M = 4.0  # rutenett for sammenligningen
MAKS_FLYTT_M = 160
NABO_M = 3000
MAKS_NABOAVVIK_M = 30
# Havner en plass i sjøen etter rettingen, flyttes den til nærmeste land innen så mange meter
# (plassene er fiske fra land: molo, nes, svaberg)
TIL_LAND_M = 30


def pdf_hav(bilde, px, py):
    """Om punktene (piksler i PDF-gjengivelsen) er hav i kommunens kart (lyseblått, ca. 236,246,252)."""
    h, w = bilde.shape[:2]
    ok = (px >= 0) & (py >= 0) & (px < w) & (py < h)
    ut = np.zeros(px.shape, bool)
    p = bilde[py[ok], px[ok]]
    ut[ok] = (p[:, 2] >= 240) & (p[:, 1] >= 232) & (p[:, 0] >= 215) & (p[:, 0] < p[:, 2])
    return ut


_fliser = {}


def kv_flis(x, y):
    nøkkel = (x, y)
    if nøkkel not in _fliser:
        fil = KV_MAPPE / f"{KV_ZOOM}-{x}-{y}.png"
        if not fil.exists():
            KV_MAPPE.mkdir(parents=True, exist_ok=True)
            subprocess.run(["curl", "-s", "-f", "-o", str(fil), KV_URL.format(z=KV_ZOOM, x=x, y=y)], check=True)
        _fliser[nøkkel] = np.asarray(Image.open(fil).convert("RGB")).astype(np.int16)
    return _fliser[nøkkel]


def kv_vann(lat, lng):
    """Om punktene er vann i Kartverkets kart (samme farger som erVannFarge i public/vannkart.js)."""
    n = 2**KV_ZOOM
    fx = (lng + 180) / 360 * n
    fy = (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / math.pi) / 2 * n
    tx, ty = np.floor(fx).astype(int), np.floor(fy).astype(int)
    px, py = ((fx - tx) * 256).astype(int), ((fy - ty) * 256).astype(int)
    ut = np.zeros(lat.shape, bool)
    for a, b in set(zip(tx.ravel().tolist(), ty.ravel().tolist())):
        m = (tx == a) & (ty == b)
        p = kv_flis(a, b)[py[m], px[m]]
        r, g, bl = p[:, 0], p[:, 1], p[:, 2]
        ut[m] = ((bl >= 245) & (g >= 220) & (bl - r >= 18) & (r <= 235)) | ((bl >= 235) & (abs(g - bl) <= 3) & (bl - r >= 15) & (r <= 230))
    return ut


def lokal_forskyvning(bilde, til_pt, lat, lng):
    """(øst, nord) i meter som plassen skal flyttes for at kysten i kommunekartet passer Kartverkets."""
    k = np.arange(-VINDU_M, VINDU_M + RUTE_M, RUTE_M)
    øst, nord = np.meshgrid(k, -k)
    cos0 = math.cos(math.radians(LAT0))
    la, lo = lat + nord / M_PER_GRAD, lng + øst / (cos0 * M_PER_GRAD)
    kv = kv_vann(la, lo)
    x, y = til_pt(la, lo)
    skala = KART_DPI / 72
    pdf = pdf_hav(bilde, (x * skala).astype(int), (y * skala).astype(int))
    a, b = kv - kv.mean(), pdf - pdf.mean()
    kor = np.fft.fftshift(np.fft.ifft2(np.fft.fft2(a) * np.conj(np.fft.fft2(b))).real)
    c, r = np.array(kor.shape) // 2, int(MAKS_FLYTT_M / RUTE_M)
    vindu = kor[c[0] - r : c[0] + r + 1, c[1] - r : c[1] + r + 1]
    i = np.unravel_index(np.argmax(vindu), vindu.shape)
    # Rader øker mot sør: rad +1 betyr at kysten egentlig ligger lenger sør
    return (i[1] - r) * RUTE_M, -(i[0] - r) * RUTE_M


def til_land(lat, lng):
    """Nærmeste punkt som ikke er vann i Kartverkets kart, innen TIL_LAND_M; ellers punktet selv."""
    if not kv_vann(np.array([lat]), np.array([lng]))[0]:
        return lat, lng
    cos0 = math.cos(math.radians(LAT0))
    k = np.arange(-TIL_LAND_M, TIL_LAND_M + 2, 2.0)
    øst, nord = np.meshgrid(k, k)
    avstand = np.hypot(øst, nord)
    la, lo = lat + nord / M_PER_GRAD, lng + øst / (cos0 * M_PER_GRAD)
    land = ~kv_vann(la, lo) & (avstand <= TIL_LAND_M)
    if not land.any():
        return lat, lng
    i = np.unravel_index(np.argmin(np.where(land, avstand, np.inf)), avstand.shape)
    return float(la[i]), float(lo[i])


def rett_lokalt(pdf_fil, til_pt, plasser):
    """Flytter plassene etter lokal_forskyvning; plasser som skiller seg ut fra naboene får medianen."""
    png = KV_MAPPE.parent / f"fiskekart-{KART_DPI}"
    subprocess.run(["pdftoppm", "-f", str(KART_SIDE + 1), "-l", str(KART_SIDE + 1), "-r", str(KART_DPI), "-singlefile", "-png", str(pdf_fil), str(png)], check=True)
    bilde = np.asarray(Image.open(f"{png}.png").convert("RGB")).astype(np.int16)
    flytt = {p["nr"]: lokal_forskyvning(bilde, til_pt, p["lat"], p["lng"]) for p in plasser}
    cos0 = math.cos(math.radians(LAT0))
    avstand = lambda p, q: math.hypot((p["lat"] - q["lat"]) * M_PER_GRAD, (p["lng"] - q["lng"]) * M_PER_GRAD * cos0)
    nabo_median = 0
    for p in plasser:
        naboer = [flytt[q["nr"]] for q in plasser if q is not p and avstand(p, q) < NABO_M]
        dx, dn = flytt[p["nr"]]
        if naboer:
            mx, mn = float(np.median([n[0] for n in naboer])), float(np.median([n[1] for n in naboer]))
            if math.hypot(dx - mx, dn - mn) > MAKS_NABOAVVIK_M:
                dx, dn = mx, mn
                nabo_median += 1
        lat, lng = p["lat"] + dn / M_PER_GRAD, p["lng"] + dx / (cos0 * M_PER_GRAD)
        lat, lng = til_land(lat, lng)
        p["lat"], p["lng"] = round(lat, 6), round(lng, 6)
    snitt = np.mean([math.hypot(*v) for v in flytt.values()])
    print(f"Lokal retting: flyttet i snitt {snitt:.0f} m; {nabo_median} plasser fikk nabolagets median", file=sys.stderr)


def main():
    pdf_fil = ROT / "node_modules" / ".cache" / "tur-og-fiskekart.pdf"
    pdf_fil.parent.mkdir(parents=True, exist_ok=True)
    if not pdf_fil.exists():
        urllib.request.urlretrieve(PDF_URL, pdf_fil)
    side = pdfplumber.open(pdf_fil).pages[KART_SIDE]
    rader = les_tabell(pdf_fil)
    fisker = tall_på_fisk(side)
    prikker = sjø_prikker(side, fisker)
    til_lat_lng, til_pt = tilpasning(side, fisker)
    plasser, uten = [], []
    brukt = set()
    for r in rader:
        if r["nr"] not in prikker or r["nr"] in brukt:
            uten.append(f'{r["nr"]}) {r["navn"]}')
            continue
        brukt.add(r["nr"])
        lat, lng = til_lat_lng(*prikker[r["nr"]])
        plasser.append({"id": f"sjo-{r['nr']}", "nr": r["nr"], "navn": r["navn"], "adkomst": r["adkomst"], "annet": r["annet"], "lat": round(lat, 6), "lng": round(lng, 6)})
    rett_lokalt(pdf_fil, til_pt, plasser)
    UT.write_text(json.dumps({"kilde": PDF_URL, "plasser": plasser}, ensure_ascii=False, indent="\t") + "\n", encoding="utf-8")
    print(f"{len(plasser)} sjøfiskeplasser til {UT.relative_to(ROT)}", file=sys.stderr)
    if uten:
        print(f"Uten plass i kartet (eller nummeret står to ganger i tabellen): {', '.join(uten)}", file=sys.stderr)


if __name__ == "__main__":
    main()
