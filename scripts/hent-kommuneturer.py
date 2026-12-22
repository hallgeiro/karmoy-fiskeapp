"""Henter turene Vindafjord kommune beskriver på nettsiden sin, og leser traseene ut av kommunens turkart.
Skriver public/data/vindafjord/kommuneturer.json. Kjør med `npm run kommunetur:hent` (krever Python 3 med
numpy, Pillow, scipy og scikit-image, og programmet tesseract med norsk språkpakke).

Eieren 2026-12-22: «turene her kan de legges inn? Og anta at start er nærmest vei» og «Bruk gjerne samme
inndeling som dem med nedtrekk». Kildene:

- Kommunens side «Turar og kart» med én underside per bygd. Hver tur har navn, lengde, tid og vanskegrad,
  og de fleste en lenke «Digitalt kart» som åpner turkartet midt på turen. Bare disse opplysningene brukes;
  beskrivelsene og bildene kopieres ikke, appen lenker til siden.
- Kommunens turkart (kommunekart.com/klient/vindafjord/turkart), som er kartbilder fra Norkart GISLINE WMS,
  samme slags tjeneste som Karmøys turkart («Kommunens turkart kan brukes», eieren 2026-12-18). Tjenesten
  oppgir «Fees: none, AccessConstraints: none». Den gir bare bilder: stiene som røde stiplede streker,
  symboler (P for parkering, bok for turkasse, stjerne for utsiktspunkt) og navnet på turmålene som tekst.
- Kartverkets stedsnavn (SSR, CC BY 4.0) når turmålet ikke står som tekst i turkartet.

Slik blir en tur til en linje:
1. Stibildene settes sammen, strekene bindes sammen og tynnes til én piksel (4 m), og pikslene blir et nett.
2. Turmålet er navnet fra tittelen slik det står i turkartet (lest med tesseract) eller i SSR.
3. Starten er et P-merke i turkartet. Blant P-merkene som har sti til målet, velges det der veien langs
   stiene stemmer best med lengden kommunen oppgir. Uten P-merke brukes en stiende med P-merke like ved.
4. Bare turer der lengden avviker høyst 15 % fra kommunens, tas med. Resten står i loggen og i plans/.

Starten og traseen er altså appens beste lesning av kartet, ikke kommunens eget spor; appen sier det.
"""

import argparse
import csv
import difflib
import html
import io
import json
import math
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from skimage.morphology import disk, skeletonize

# ---------- Konstanter ----------
ROT = Path(__file__).resolve().parent.parent
UT = ROT / "public" / "data" / "vindafjord" / "kommuneturer.json"
KOMMUNENR = 1160
TURSIDE = "https://www.vindafjord.kommune.no/kultur-og-fritid/tur-og-friluftsliv/turar-og-kart/"
TURKART = "https://kommunekart.com/klient/vindafjord/turkart"
KARTPUNKT_URL = "https://kommunekart.com/api/Share/GetUrl?id={id}&appId=-VindafjordApp-Turkart-"
WMS = "https://wms.gisline.no/wms-vindafjord"
SSR_URL = "https://ws.geonorge.no/stedsnavn/v1/navn"
# Bygdene i den rekkefølgen kommunen har dem: adressedelen og navnet
BYGDER = [("olen", "Ølen"), ("olensvag", "Ølensvåg"), ("bjoa", "Bjoa"), ("vikebygd", "Vikebygd"), ("skjold", "Skjold"),
          ("vats", "Vats"), ("sandeid", "Sandeid"), ("vikedal", "Vikedal"), ("imsland", "Imsland")]

# Kartlagene i WMS-tjenesten og utsnittet som dekker kommunen (UTM sone 32, meter)
LAG_STI = "1160_TURSTI_K"
LAG_SYMBOL = "1160_TURSTI_SYM_13_15"
LAG_TEKST = "1160_TURMAL_TEKST_13_15"
VEST, SØR, ØST, NORD = 299000, 6590000, 341000, 6626000
FLIS_PX = 3000
STI_MPP = 4  # meter per piksel i stibildene
SYMBOL_MPP = 2  # symboler og tekst tegnes like store uansett, så de hentes skarpere
SYMBOL_PX = 35
# Stiene er stiplet; strekene bindes sammen ved å gjøre dem så mye tykkere før de tynnes
STREK_RADIUS_PX = 5

# Fargene symbolene tegnes med (RGB)
BLÅ, ROSA = (0, 0, 255), (216, 0, 198)
FARGE_SLINGRING = 40
# Et blått symbol er et P-merke når høyst så stor del av pikslene avviker fra malen under
P_MAKS_AVVIK = 0.18
P_MAL = """
###################################
###################################
########................###########
########..................#########
########....................#######
########....................#######
########.....................######
########....############.....######
########....#############.....#####
########....##############....#####
########....##############....#####
########....##############....#####
########....#############.....#####
########....#############.....#####
########....###########......######
########.....................######
########....................#######
########...................########
########..................#########
########...............############
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
########....#######################
###################################
###################################
"""

# Avstander i meter
P_TIL_STI = 200  # et P-merke hører til stinettet når det står så nær en sti
MÅL_TIL_STI = 120
NAVN_TIL_SYMBOL = 220  # teksten i kartet står like ved symbolet for turmålet
NAVN_TIL_STI = 300
SSR_TIL_STI = 350
ENDE_TIL_P = 350  # en stiende kan være start når et P-merke står så nær
KORTESTE_TUR, LENGSTE_TUR = 150, 14000
UTEN_KARTPUNKT_RADIUS = 14000  # fra midten av bygda, når turen ikke har «Digitalt kart»
SSR_UTEN_KARTPUNKT_RADIUS = 10000
# Likhet mellom navnet i tittelen og navnet i kartet (0–1); kommunen og kartet skriver ofte ulikt
NAVN_LIKHET_KART, NAVN_LIKHET_SSR = 0.8, 0.88
# Størst avvik mellom lengden langs stiene og lengden kommunen oppgir
MAKS_AVVIK = 0.15
# En rundtur går tilbake en annen vei: stiene på veien ut gjøres så mye dyrere, og rundturen godtas
# bare når høyst denne delen av veien ut brukes om igjen
RUNDTUR_STRAFF, RUNDTUR_FELLES = 30, 0.85
FORENKLE_M = 6
DESIMALER = 5

# Navn tittelen og turkartet (eller SSR) skriver så ulikt at de må kobles for hånd
ALIAS = {
    "Trodlanibbå": ["Trollanipa"],
    "Longåsdalshytta": ["Longåsdalen"],
    "Rundtur til Baslifjell": ["Nordre Bastlifjellet"],
    "Vikestølen - Trodlafjell": ["Trollafjellet"],
    "Skomakarnibba": ["Skomakernibba"],
    "Rundtur Ospehompen - Imslandsjøen": ["Ospehumpen"],
    "Kløyvahumpen": ["Kleivahumpen"],
    "Anndalsvatn": ["Anndalsvatnet"],
    "Rundtur Utsikten - Sønnanåheia": ["Sønnanåheia"],
    "Arquebus-hytta": ["Arquebushytta"],
    "Hytta på Gråhorgja": ["Hytta"],
    "Stemmetjødnå (rundtur)": ["Stemmetjørna"],
}
# Turer der kontrollen mot kartet (2026-12-22) viste at start eller mål ble feil: tas ikke med
UTELATT = {"Brua over Dalselva i Baslia", "Friarane & Hovda", "Tur over Litløynå og Storøynå"}
# Turer der stienden som er valgt som start, er sett over mot Kartverkets kart og ligger ved vei
ENDE_GODKJENT = {"Juten"}
# Stedsnavntyper som sjelden er et turmål (garden turen går fra, bygda …): velges sist
SSR_SVAKE_TYPER = {"Adressenavn", "Gard", "Tettsted", "Bygdelag (bygd)", "Kommune", "Bruk", "Navnegard", "Grend", "Kirke", "Bru"}
# Ord foran turmålet i tittelen
FORAN_MÅLET = r"^(Rundtur( til)?|Rundt|Hytta på|Brua over|Tur over|Postvegen til|Vegen mot|Rasteplass søraust for|Kulturstien på) "
ETTER_MÅLET = r" [-–] |[/&(]| og | frå | via | med | på | i "
STOPPORD = {"rundtur", "rundt", "tur", "turar", "over", "langs", "ei", "på", "i", "frå", "fra", "via", "til", "med", "og", "som",
            "tilleggstur", "obs", "ny", "parkering", "sentrum", "kultursti", "kulturstien", "dagsturhytta", "hytta", "brua",
            "vegen", "mot", "rasteplass", "søraust", "for", "fire", "ein", "dag", "fiske", "fritid", "kyrkja", "gamle",
            "øvre", "nedre", "badeplass"}
GRADBILDER = (("gron-mann", "G"), ("bla-mann", "B"), ("rod-mann", "R"), ("raud-mann", "R"))
GRADORD = (("tilrettelagt", "G"), ("grøn", "G"), ("enkel", "G"), ("lett", "G"), ("middels", "B"), ("blå", "B"),
           ("krevjande", "R"), ("raud", "R"), ("rød", "R"))


# ---------- Koordinater: UTM sone 32 (EUREF89) og bredde/lengde, Krüger-rekker ----------
_A, _F, _K0, _L0, _E0 = 6378137.0, 1 / 298.257222101, 0.9996, math.radians(9), 500000
_N = _F / (2 - _F)
_AA = _A / (1 + _N) * (1 + _N**2 / 4 + _N**4 / 64)
_ALFA = [_N / 2 - 2 * _N**2 / 3 + 5 * _N**3 / 16, 13 * _N**2 / 48 - 3 * _N**3 / 5, 61 * _N**3 / 240]
_BETA = [_N / 2 - 2 * _N**2 / 3 + 37 * _N**3 / 96, _N**2 / 48 + _N**3 / 15, 17 * _N**3 / 480]
_DELTA = [2 * _N - 2 * _N**2 / 3 - 2 * _N**3, 7 * _N**2 / 3 - 8 * _N**3 / 5, 56 * _N**3 / 15]


def til_utm(lat, lng):
    """Bredde og lengde (grader) til øst og nord i UTM sone 32."""
    fi, lam = math.radians(lat), math.radians(lng) - _L0
    e = math.sqrt(_F * (2 - _F))
    t = math.sinh(math.atanh(math.sin(fi)) - e * math.atanh(e * math.sin(fi)))
    xi, eta = math.atan2(t, math.cos(lam)), math.atanh(math.sin(lam) / math.sqrt(1 + t * t))
    x = _E0 + _K0 * _AA * (eta + sum(_ALFA[j] * math.cos(2 * (j + 1) * xi) * math.sinh(2 * (j + 1) * eta) for j in range(3)))
    y = _K0 * _AA * (xi + sum(_ALFA[j] * math.sin(2 * (j + 1) * xi) * math.cosh(2 * (j + 1) * eta) for j in range(3)))
    return x, y


def fra_utm(x, y):
    """Øst og nord i UTM sone 32 til bredde og lengde (grader)."""
    xi, eta = y / (_K0 * _AA), (x - _E0) / (_K0 * _AA)
    xi1 = xi - sum(_BETA[j] * math.sin(2 * (j + 1) * xi) * math.cosh(2 * (j + 1) * eta) for j in range(3))
    eta1 = eta - sum(_BETA[j] * math.cos(2 * (j + 1) * xi) * math.sinh(2 * (j + 1) * eta) for j in range(3))
    chi = math.asin(math.sin(xi1) / math.cosh(eta1))
    fi = chi + sum(_DELTA[j] * math.sin(2 * (j + 1) * chi) for j in range(3))
    return math.degrees(fi), math.degrees(_L0 + math.atan2(math.sinh(eta1), math.cos(xi1)))


# ---------- Henting med mellomlager ----------
class Lager:
    """Filer hentet fra nettet legges i en mappe, så skriptet kan kjøres om igjen uten å hente alt på nytt."""

    def __init__(self, mappe):
        self.mappe = Path(mappe)
        self.mappe.mkdir(parents=True, exist_ok=True)

    def hent(self, navn, url, forsøk=4):
        fil = self.mappe / navn
        if fil.exists() and fil.stat().st_size > 0:
            return fil.read_bytes()
        feil = None
        for _ in range(forsøk):
            try:
                data = urllib.request.urlopen(url, timeout=120).read()
                fil.write_bytes(data)
                return data
            except OSError as e:
                feil = e
        raise SystemExit(f"Fikk ikke hentet {url}: {feil}")


# ---------- Kommunens sider: turene med navn, lengde, tid og vanskegrad ----------
def ren_tekst(biter):
    """HTML til tekst, med «## » foran overskrifter og uthevet tekst (feltnavnene på kommunens sider)."""
    t = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", "", biter)
    t = re.sub(r"<(h[1-6]|strong|b)[^>]*>", "\n## ", t)
    t = re.sub(r"</(h[1-6]|strong|b)>", "\n", t)
    t = re.sub(r"<(p|li|div|tr|br)[^>]*>", "\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).replace("\xa0", " ").replace("\u200b", "")
    return re.sub(r"\n\s*\n+", "\n", re.sub(r"[ \t]+", " ", t)).strip()


def tall(s):
    return float(s.replace(",", "."))


def seksjon(tekst, navn):
    """Teksten under feltet `navn` («Avstand», «Tidsbruk» …) fram til neste felt."""
    m = re.search(rf"## (?:{navn})[^\n]*\n([\s\S]*?)(?=\n## (?:Tidsbruk|Tidsforbruk|Vanskegrad|Avstand|Terreng|Om turen|Tilkomst|Fottøy|Anna)|\Z)", tekst)
    return m.group(1) if m else ""


def les_lengder(avstand):
    """Lengdene i feltet «Avstand»: [(km, "tr" | "rundtur" | "ukjent")]. Flere når turen har flere starter."""
    lengder = []
    for linje in avstand.split("\n"):
        for m in re.finditer(r"(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?\s*(?:km|kilomet)", linje):
            km = tall(m.group(1)) if not m.group(2) else (tall(m.group(1)) + tall(m.group(2))) / 2
            hale, hele = linje[m.end():m.end() + 40].lower(), linje.lower()
            if "rundtur" in hale or ("rundtur" in hele and "retur" not in hale):
                slag = "rundtur"
            elif re.search(r"tur/retur|t/r|tur-retur|fram og tilbake|tur og retur", hele):
                slag = "tr"
            else:
                slag = "ukjent"
            lengder.append((km, slag))
    return lengder


def les_tid(tidsbruk):
    """Tiden kommunen oppgir, som «2–2,5 timer», når feltet har nøyaktig én tid; ellers None."""
    funn = re.findall(r"(\d+(?:[.,]\d+)?)(?:\s*(?:[-–]|til)\s*(\d+(?:[.,]\d+)?))?\s*(tim|minut)", tidsbruk.lower())
    if len(funn) != 1:
        return None
    fra, til, enhet = funn[0]
    tall = lambda t: re.sub(r",0$", "", t.replace(".", ","))
    mengde = f"{tall(fra)}–{tall(til)}" if til else tall(fra)
    if enhet == "minut":
        return f"{mengde} minutter"
    return f"{mengde} time" if mengde == "1" else f"{mengde} timer"


def les_turer(lager):
    """Alle turene på de ni bygdesidene, i kommunens rekkefølge."""
    turer = []
    for bygd, _ in BYGDER:
        side = lager.hent(f"side-{bygd}.html", f"{TURSIDE}{bygd}/").decode("utf-8", errors="replace")
        deler = re.split(r'<div data-id="faqsporsmal-(\d+)" class="faq">', side)
        for i in range(1, len(deler), 2):
            nr, del_ = deler[i], deler[i + 1]
            tittel = ren_tekst(re.search(r"<button[^>]*>([\s\S]*?)</button>", del_).group(1)).replace("## ", "").replace("\n", " ").strip()
            kropp = del_[del_.find("</button>"):]
            slutt = kropp.find("Sist endra")
            if slutt > 0:
                kropp = kropp[:slutt]
            tekst = ren_tekst(kropp)
            vanskegrad = seksjon(tekst, "Vanskegrad").lower()
            grad = next((g for nøkkel, g in GRADBILDER if nøkkel in kropp), None) or next((g for o, g in GRADORD if o in vanskegrad), None)
            moh = re.search(r"(\d{1,4})\s*m\.?\s?o\.?\s?h", tittel)
            navn = re.sub(r"\(?(?:ca\.?\s*)?\d{1,4}\s*m\.?\s?o\.?\s?h\.?\)?", "", tittel)
            navn = re.sub(r"\s*[-–]\s*(Årets (tilrettelagte )?tur \d+|Ut på tur \d+|tilrettelagt tur)\s*$", "", navn, flags=re.I)
            navn = re.sub(r"\s+", " ", navn).strip(" .-–")
            kart = next((h for h in re.findall(r'<a [^>]*href="([^"]*)"', kropp) if "urlid=" in h), None)
            turer.append({
                "bygd": bygd, "nr": nr, "navn": navn, "moh": int(moh.group(1)) if moh else None, "grad": grad,
                "tilrettelagt": "tilrettelagt" in vanskegrad or "tilrettelagt" in tittel.lower(),
                "tid": les_tid(seksjon(tekst, "Tidsbruk|Tidsforbruk")), "lengder": les_lengder(seksjon(tekst, "Avstand")),
                "kart": html.unescape(kart) if kart else None,
            })
    return turer


def hent_kartpunkt(lager, tur):
    """Punktet og zoomen «Digitalt kart» åpner turkartet på: (øst, nord, radius i meter), eller None."""
    if not tur["kart"]:
        return None
    kart_id = tur["kart"].split("urlid=")[1]
    svar = json.loads(lager.hent(f"kartpunkt-{kart_id}.json", KARTPUNKT_URL.format(id=kart_id)))
    m = re.search(r"x=([\d.]+)&y=([\d.]+)(?:&zoom=([\d.]+))?", (svar.get("StartupConfigReceived") or {}).get("StartupFunction", ""))
    if not m:
        return None
    zoom = float(m.group(3) or 14)
    # Kartet viser omtrent 1,5 km til hver side på zoom 15, og dobbelt så mye for hvert trinn utover
    return (*til_utm(float(m.group(1)), float(m.group(2))), min(5000, max(900, 1500 * 2 ** (15 - zoom))))


def ssr_treff(lager, ordet):
    """Stedsnavn i kommunen som ligner `ordet`: [{navn, type, x, y}]. Skrivemåten kan avvike litt (fuzzy)."""
    for fuzzy in ("false", "true"):
        spørring = urllib.parse.urlencode({"sok": ordet, "knr": KOMMUNENR, "utkoordsys": 25832, "treffPerSide": 30, "fuzzy": fuzzy})
        svar = json.loads(lager.hent(f"ssr-{urllib.parse.quote(ordet, safe='')}-{fuzzy}.json", f"{SSR_URL}?{spørring}"))
        treff = [{"navn": n["skrivemåte"], "type": n["navneobjekttype"], "x": n["representasjonspunkt"]["øst"], "y": n["representasjonspunkt"]["nord"]} for n in svar["navn"]]
        if treff:
            return treff
    return []


# ---------- Kartbildene: stier, symboler og navn ----------
def hent_fliser(lager, lag, mpp, overlapp=0):
    """Kartbildene for et lag: [(kolonne, rad fra sør, bilde)]. `overlapp` piksler ekstra på hver kant."""
    fliser = []
    for rad, sør in enumerate(range(SØR, NORD, FLIS_PX * mpp)):
        for kol, vest in enumerate(range(VEST, ØST, FLIS_PX * mpp)):
            kant = overlapp * mpp
            bbox = f"{vest - kant},{sør - kant},{vest + FLIS_PX * mpp + kant},{sør + FLIS_PX * mpp + kant}"
            px = FLIS_PX + 2 * overlapp
            url = f"{WMS}?service=WMS&version=1.1.1&request=GetMap&srs=EPSG:32632&bbox={bbox}&width={px}&height={px}&format=image/png&TRANSPARENT=true&layers={lag}&styles="
            fliser.append((kol, rad, Image.open(io.BytesIO(lager.hent(f"flis-{lag}-{mpp}-{kol}-{rad}.png", url))).convert("RGBA")))
    return fliser


def les_stinett(fliser):
    """
    Stinettet fra stibildene: (kanter som glissen matrise, øst og nord for hver node). Nodene er pikslene
    i de tynnede stiene, og en kant går mellom nabopiksler med avstanden i meter.
    """
    bredde, høyde = (ØST - VEST) // STI_MPP, (NORD - SØR) // STI_MPP
    rødt = np.zeros((høyde, bredde), bool)
    for kol, rad, bilde in fliser:
        a = np.array(bilde)
        sti = (a[..., 3] > 50) & (a[..., 0] > 180) & (a[..., 1] < 90) & (a[..., 2] < 90)
        topp = høyde - (rad + 1) * FLIS_PX
        if topp < 0:
            sti, topp = sti[-topp:], 0
        b = min(FLIS_PX, bredde - kol * FLIS_PX)
        rødt[topp:topp + sti.shape[0], kol * FLIS_PX:kol * FLIS_PX + b] = sti[:, :b]
    tynn = skeletonize(ndi.binary_dilation(rødt, structure=disk(STREK_RADIUS_PX)))
    ys, xs = np.nonzero(tynn)
    antall = len(ys)
    nummer = -np.ones(tynn.shape, np.int32)
    nummer[ys, xs] = np.arange(antall)
    fra, til, vekt = [], [], []
    for dy, dx in ((0, 1), (1, -1), (1, 0), (1, 1)):
        y2, x2 = ys + dy, xs + dx
        inne = (y2 < høyde) & (x2 >= 0) & (x2 < bredde)
        nabo = nummer[y2[inne], x2[inne]]
        har = nabo >= 0
        fra.append(np.arange(antall)[inne][har])
        til.append(nabo[har])
        vekt.append(np.full(har.sum(), STI_MPP * math.hypot(dy, dx)))
    fra, til, vekt = np.concatenate(fra), np.concatenate(til), np.concatenate(vekt)
    nett = csr_matrix((np.r_[vekt, vekt], (np.r_[fra, til], np.r_[til, fra])), shape=(antall, antall))
    return nett, VEST + xs * STI_MPP + STI_MPP / 2, NORD - ys * STI_MPP - STI_MPP / 2


def les_symboler(fliser, overlapp):
    """P-merkene og symbolene for turmål (turkasse, hytte, utsiktspunkt) i symbolbildene: ([{x, y}], [{x, y}])."""
    mal = np.array([[tegn == "#" for tegn in linje] for linje in P_MAL.strip().split("\n")])
    halv = SYMBOL_PX // 2
    parkering, mål = [], []
    for kol, rad, bilde in fliser:
        a = np.array(bilde)
        rgb, tett = a[..., :3].astype(int), a[..., 3] > 200
        for farge in (BLÅ, ROSA):
            maske = tett & (np.abs(rgb - np.array(farge)).sum(-1) < FARGE_SLINGRING)
            if not maske.any():
                continue
            merket, _ = ndi.label(ndi.binary_closing(maske, structure=np.ones((9, 9))))
            for utsnitt in ndi.find_objects(merket):
                h, b = utsnitt[0].stop - utsnitt[0].start, utsnitt[1].stop - utsnitt[1].start
                if h < 25 or b < 25:
                    continue
                # Symboler som står inntil hverandre, blir én flekk: del den i ruter
                ny, nx = max(1, round(h / 37)), max(1, round(b / 37))
                for j in range(ny):
                    for i in range(nx):
                        cy = utsnitt[0].start + round(j * h / ny) + h / ny / 2
                        cx = utsnitt[1].start + round(i * b / nx) + b / nx / 2
                        if not (overlapp <= cx < overlapp + FLIS_PX and overlapp <= cy < overlapp + FLIS_PX):
                            continue
                        rute = maske[int(cy) - halv:int(cy) + halv + 1, int(cx) - halv:int(cx) + halv + 1]
                        if rute.shape != mal.shape or rute.mean() < 0.3:
                            continue
                        punkt = {"x": round(VEST + kol * FLIS_PX * SYMBOL_MPP + (cx - overlapp) * SYMBOL_MPP),
                                 "y": round(SØR + rad * FLIS_PX * SYMBOL_MPP + (FLIS_PX + overlapp - cy) * SYMBOL_MPP)}
                        avvik = min((np.roll(np.roll(rute, dy, 0), dx, 1) != mal).mean() for dy in range(-2, 3) for dx in range(-2, 3))
                        (parkering if farge == BLÅ and avvik < P_MAKS_AVVIK else mål).append(punkt)
    return parkering, mål


def les_navn(fliser, overlapp, arbeidsmappe):
    """Navnene på turmålene i tekstbildene, lest med tesseract: [{tekst, x, y}] (midten av teksten)."""
    navn = []
    for kol, rad, bilde in fliser:
        if not bilde.getchannel("A").getbbox():
            continue
        hvit = Image.new("RGB", bilde.size, "white")
        hvit.paste(bilde, (0, 0), bilde)
        fil = Path(arbeidsmappe) / "tekst.png"
        hvit.save(fil)
        tsv = subprocess.run(["tesseract", str(fil), "-", "-l", "nor", "--psm", "11", "tsv"], capture_output=True, text=True, check=True).stdout
        linjer = {}
        for r in csv.DictReader(io.StringIO(tsv), delimiter="\t", quoting=csv.QUOTE_NONE):
            if r["level"] == "5" and r["text"].strip():
                linjer.setdefault((r["block_num"], r["par_num"], r["line_num"]), []).append(r)
        for ord_ in linjer.values():
            x0, x1 = min(int(r["left"]) for r in ord_), max(int(r["left"]) + int(r["width"]) for r in ord_)
            y0, y1 = min(int(r["top"]) for r in ord_), max(int(r["top"]) + int(r["height"]) for r in ord_)
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            if not (overlapp <= cx < overlapp + FLIS_PX and overlapp <= cy < overlapp + FLIS_PX):
                continue
            navn.append({"tekst": " ".join(r["text"] for r in ord_),
                         "x": round(VEST + kol * FLIS_PX * SYMBOL_MPP + (cx - overlapp) * SYMBOL_MPP),
                         "y": round(SØR + rad * FLIS_PX * SYMBOL_MPP + (FLIS_PX + overlapp - cy) * SYMBOL_MPP)})
    return navn


# ---------- Veien langs stiene ----------
class Stinett:
    """Stinettet med oppslag: nærmeste node, korteste vei og rundtur."""

    def __init__(self, nett, x, y):
        self.nett, self.x, self.y = nett, x, y
        self.tre = cKDTree(np.c_[x, y])
        self.lagret = {}
        self.ender = np.nonzero(np.asarray((nett > 0).sum(1)).ravel() == 1)[0]

    def nærmeste(self, x, y, maks):
        """Noden nærmest punktet og avstanden dit, eller (None, avstand) når den er lenger unna enn `maks`."""
        d, i = self.tre.query([x, y])
        return (int(i), float(d)) if d <= maks else (None, float(d))

    def fra(self, node):
        """Avstand og forgjenger for alle noder regnet fra `node` (Dijkstra), husket per node."""
        if node not in self.lagret:
            self.lagret[node] = dijkstra(self.nett, indices=node, return_predecessors=True)
        return self.lagret[node]

    @staticmethod
    def vei(forgjengere, fra, til):
        """Nodene fra `fra` til `til` etter forgjengerne fra Dijkstra, eller None når det ikke er vei."""
        noder = [til]
        while noder[-1] != fra:
            forrige = forgjengere[noder[-1]]
            if forrige < 0:
                return None
            noder.append(int(forrige))
        return noder[::-1]

    def lengde(self, noder):
        return float(np.hypot(np.diff(self.x[noder]), np.diff(self.y[noder])).sum())

    def tilbake_en_annen_vei(self, start, mål, ut):
        """Veien fra målet tilbake til start når stiene på veien ut er gjort dyre: (noder, andel felles med veien ut)."""
        u, v = np.array(ut[:-1]), np.array(ut[1:])
        ekstra = np.hypot(self.x[u] - self.x[v], self.y[u] - self.y[v]) * (RUNDTUR_STRAFF - 1)
        dyrt = self.nett + csr_matrix((np.r_[ekstra, ekstra], (np.r_[u, v], np.r_[v, u])), shape=self.nett.shape)
        _, forgjengere = dijkstra(dyrt, indices=mål, return_predecessors=True)
        tilbake = self.vei(forgjengere, mål, start)
        return (tilbake, len(set(tilbake) & set(ut)) / len(ut)) if tilbake else (None, 0)


def lik(a, b):
    return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio()


def finn_mål(tur, midt, radius, har_kartpunkt, stinett, målsymboler, kartnavn, lager):
    """
    Mulige turmål: [(forhåndsstraff, navn, node)]. Navnet fra tittelen letes opp blant navnene i turkartet
    (da er målet symbolet ved navnet) og i SSR. Lav straff = mest trolig.
    """
    hovednavn = re.split(ETTER_MÅLET, re.sub(FORAN_MÅLET, "", tur["navn"]))[0].strip()
    navnene = ALIAS.get(tur["navn"]) or [hovednavn]
    mål = []
    for n in kartnavn:
        likhet = max(lik(n["tekst"], navn) for navn in navnene)
        if likhet < NAVN_LIKHET_KART or math.hypot(n["x"] - midt[0], n["y"] - midt[1]) > radius:
            continue
        nære = [s for s in målsymboler if s["node"] is not None and math.hypot(s["x"] - n["x"], s["y"] - n["y"]) < NAVN_TIL_SYMBOL]
        node = min(nære, key=lambda s: math.hypot(s["x"] - n["x"], s["y"] - n["y"]))["node"] if nære else stinett.nærmeste(n["x"], n["y"], NAVN_TIL_STI)[0]
        if node is not None:
            mål.append(((1 - likhet) * 0.5 - 0.2, n["tekst"], node))
    ordene = [o for o in re.split(r"[^A-Za-zÆØÅæøåé]+", tur["navn"]) if o and o.lower() not in STOPPORD and o[0].isupper() and len(o) > 3]
    for rang, ordet in enumerate(ordene):
        for treff in ssr_treff(lager, ordet):
            likhet = max(lik(treff["navn"], navn) for navn in navnene)
            node, avstand = stinett.nærmeste(treff["x"], treff["y"], SSR_TIL_STI)
            grense = radius if har_kartpunkt else SSR_UTEN_KARTPUNKT_RADIUS
            if likhet < NAVN_LIKHET_SSR or node is None or math.hypot(treff["x"] - midt[0], treff["y"] - midt[1]) > grense:
                continue
            mål.append((rang * 0.1 + (0.15 if treff["type"] in SSR_SVAKE_TYPER else 0) + avstand / 2000 + (1 - likhet) * 0.5, treff["navn"], node))
    return mål


def avvik_fra_oppgitt(meter_en_vei, km, slag):
    """Hvor langt veien til målet er fra lengden kommunen oppgir (0 = stemmer), før en rundtur er regnet ut."""
    oppgitt = km * 1000
    if slag == "tr":
        return abs(2 * meter_en_vei / oppgitt - 1)
    if slag == "rundtur":
        # Målet ligger et sted på runden: runden er mellom 1,1 og 2,6 ganger veien dit
        if 1.1 * meter_en_vei <= oppgitt <= 2.6 * meter_en_vei:
            return 0.03
        return 0.03 + min(abs(1.1 * meter_en_vei / oppgitt - 1), abs(2.6 * meter_en_vei / oppgitt - 1))
    return min(abs(2 * meter_en_vei / oppgitt - 1), abs(meter_en_vei / oppgitt - 1))


def regn_tur(tur, kartpunkt, bygdmidt, stinett, starter, målsymboler, kartnavn, lager):
    """
    Finner start, mål og vei for én tur. Gir { km, rundtur, oppgitt, mål, start, noder, avvik } eller
    { feil } når turen ikke lar seg plassere.
    """
    midt = kartpunkt[:2] if kartpunkt else bygdmidt
    radius = 1.4 * kartpunkt[2] if kartpunkt else UTEN_KARTPUNKT_RADIUS
    start_radius = 1.5 * kartpunkt[2] if kartpunkt else UTEN_KARTPUNKT_RADIUS
    mål = finn_mål(tur, midt, radius, bool(kartpunkt), stinett, målsymboler, kartnavn, lager)
    if not mål:
        return {"feil": "fant ikke turmålet i kartet"}
    lengder = [(km, "rundtur" if slag == "ukjent" and "rundt" in tur["navn"].lower() else slag) for km, slag in tur["lengder"]]
    valg = []
    for straff_mål, målnavn, målnode in mål:
        avstand, _ = stinett.fra(målnode)
        for s in starter:
            if s["ende"] and not s["ved_p"] and tur["navn"] not in ENDE_GODKJENT:
                continue
            meter = avstand[s["node"]]
            if not np.isfinite(meter) or not KORTESTE_TUR <= meter <= LENGSTE_TUR:
                continue
            utenfor = math.hypot(s["x"] - midt[0], s["y"] - midt[1]) >= start_radius
            straff = straff_mål + (0.06 if s["ende"] else 0) + (0.5 if utenfor else 0) + meter / 200000
            if not lengder:
                valg.append((straff + meter / 20000, meter, s, None, målnode, målnavn))
            for km, slag in lengder:
                valg.append((avvik_fra_oppgitt(meter, km, slag) + straff, meter, s, (km, slag), målnode, målnavn))
    if not valg:
        return {"feil": "fant ingen start med sti til målet"}
    valg.sort(key=lambda v: v[0])
    beste = None
    for poeng, meter, s, oppgitt, målnode, målnavn in valg[:6]:
        _, forgjengere = stinett.fra(målnode)
        noder = stinett.vei(forgjengere, målnode, s["node"])[::-1]
        km, rundtur = meter / 1000, False
        if oppgitt and oppgitt[1] == "rundtur":
            tilbake, felles = stinett.tilbake_en_annen_vei(s["node"], målnode, noder)
            if tilbake and felles < RUNDTUR_FELLES:
                noder, rundtur = noder + tilbake[1:], True
                km = stinett.lengde(noder) / 1000
                if poeng < 0.5:
                    poeng = poeng - 0.03 + abs(km / oppgitt[0] - 1)
            else:
                poeng += 0.5
        if beste is None or poeng < beste[0]:
            beste = (poeng, km, s, oppgitt, målnavn, noder, rundtur)
        if not (oppgitt and oppgitt[1] == "rundtur"):
            break
    _, km, s, oppgitt, målnavn, noder, rundtur = beste
    if not oppgitt:
        return {"feil": "kommunen oppgir ingen lengde å kontrollere mot"}
    oppgitt_km, slag = oppgitt
    if slag == "ukjent":
        avvik = min(abs(2 * km / oppgitt_km - 1), abs(km / oppgitt_km - 1))
        slag = "tr" if abs(2 * km / oppgitt_km - 1) < abs(km / oppgitt_km - 1) else "en_vei"
    else:
        avvik = abs((2 * km if slag == "tr" else km) / oppgitt_km - 1)
    if slag == "rundtur" and not rundtur:
        return {"feil": "fant ingen rundtur langs stiene"}
    if avvik > MAKS_AVVIK:
        return {"feil": f"lengden avviker {round(avvik * 100)} % fra kommunens ({round(km, 1)} km mot {oppgitt_km} km {slag})"}
    return {"km": km, "rundtur": rundtur, "oppgitt": {"km": oppgitt_km, "slag": slag}, "mål": målnavn, "noder": noder, "avvik": avvik}


# ---------- Ut: linje og JSON ----------
def forenkle(punkter, toleranse):
    """Douglas–Peucker: fjerner punkter som ligger nærmere streken mellom naboene enn toleransen (meter)."""
    behold = np.zeros(len(punkter), bool)
    behold[[0, -1]] = True
    stakk = [(0, len(punkter) - 1)]
    while stakk:
        a, b = stakk.pop()
        if b - a < 2:
            continue
        p, q = punkter[a], punkter[b]
        retning = q - p
        lengde = np.hypot(*retning)
        mellom = punkter[a + 1:b] - p
        avstand = np.abs(mellom[:, 0] * retning[1] - mellom[:, 1] * retning[0]) / lengde if lengde else np.hypot(mellom[:, 0], mellom[:, 1])
        i = int(avstand.argmax())
        if avstand[i] > toleranse:
            behold[a + 1 + i] = True
            stakk += [(a, a + 1 + i), (a + 1 + i, b)]
    return punkter[behold]


def slugg(tekst):
    tekst = tekst.lower().replace("æ", "a").replace("ø", "o").replace("å", "a").replace("é", "e")
    return re.sub(r"[^a-z0-9]+", "-", tekst).strip("-")


def main():
    arg = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    arg.add_argument("--mellomlager", default=str(Path(tempfile.gettempdir()) / "kommuneturer-vindafjord"), help="mappe for det som hentes fra nettet")
    lager = Lager(arg.parse_args().mellomlager)

    turer = les_turer(lager)
    print(f"{len(turer)} turer på kommunens sider")
    kartpunkter = [hent_kartpunkt(lager, t) for t in turer]
    bygdmidt = {}
    for bygd, _ in BYGDER:
        punkter = [k for t, k in zip(turer, kartpunkter) if t["bygd"] == bygd and k]
        bygdmidt[bygd] = (float(np.median([k[0] for k in punkter])), float(np.median([k[1] for k in punkter])))

    overlapp_symbol, overlapp_tekst = 50, 150
    stinett = Stinett(*les_stinett(hent_fliser(lager, LAG_STI, STI_MPP)))
    parkering, målsymboler = les_symboler(hent_fliser(lager, LAG_SYMBOL, SYMBOL_MPP, overlapp_symbol), overlapp_symbol)
    kartnavn = les_navn(hent_fliser(lager, LAG_TEKST, SYMBOL_MPP, overlapp_tekst), overlapp_tekst, lager.mappe)
    print(f"{len(stinett.x)} stipiksler, {len(parkering)} P-merker, {len(målsymboler)} symboler for turmål, {len(kartnavn)} navn i turkartet")

    for s in målsymboler:
        s["node"] = stinett.nærmeste(s["x"], s["y"], MÅL_TIL_STI)[0]
    starter = []
    for p in parkering:
        node = stinett.nærmeste(p["x"], p["y"], P_TIL_STI)[0]
        if node is not None:
            starter.append({**p, "node": node, "ende": False, "ved_p": True})
    for node in stinett.ender:
        x, y = float(stinett.x[node]), float(stinett.y[node])
        starter.append({"x": x, "y": y, "node": int(node), "ende": True, "ved_p": any(math.hypot(p["x"] - x, p["y"] - y) < ENDE_TIL_P for p in parkering)})

    ut, brukte_id = [], set()
    for tur, kartpunkt in zip(turer, kartpunkter):
        if tur["navn"] in UTELATT:
            print(f"  utelatt  {tur['bygd']}: {tur['navn']} (sett over mot kartet)")
            continue
        r = regn_tur(tur, kartpunkt, bygdmidt[tur["bygd"]], stinett, starter, målsymboler, kartnavn, lager)
        if "feil" in r:
            print(f"  ikke med {tur['bygd']}: {tur['navn']} – {r['feil']}")
            continue
        utm = forenkle(np.c_[stinett.x[r["noder"]], stinett.y[r["noder"]]], FORENKLE_M)
        linje = [[round(lng, DESIMALER), round(lat, DESIMALER)] for lat, lng in (fra_utm(x, y) for x, y in utm)]
        tur_id = f"vindafjord-{tur['bygd']}-{slugg(tur['navn'])}"
        if tur_id in brukte_id:
            raise SystemExit(f"To turer får samme id: {tur_id}")
        brukte_id.add(tur_id)
        ut.append({
            "id": tur_id, "gruppe": tur["bygd"], "navn": tur["navn"], "moh": tur["moh"], "gradering": tur["grad"],
            "tilrettelagt": tur["tilrettelagt"], "tid": tur["tid"] if len(tur["lengder"]) == 1 else None,
            "oppgitt": r["oppgitt"], "km": round(r["km"], 1), "rundtur": r["rundtur"], "mål": r["mål"], "linje": linje,
        })
    data = {
        "hentet": date.today().isoformat(),
        "kilde": {"navn": "Vindafjord kommune", "lenke": TURSIDE, "kart": TURKART},
        "antall_hos_kommunen": len(turer),
        "grupper": [{"id": bygd, "navn": navn, "lenke": f"{TURSIDE}{bygd}/"} for bygd, navn in BYGDER],
        "turer": ut,
    }
    UT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Skrev {len(ut)} av {len(turer)} turer til {UT.relative_to(ROT)}")


if __name__ == "__main__":
    sys.exit(main())
