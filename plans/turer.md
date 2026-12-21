# Turer og topper: turstier, gåtur fra A til B, og ruta i 3D

> **Status: FERDIG (v1.0.287).** Del A (v1.0.250), B og C (v1.0.280) og D (v1.0.287) er gjort.
> Turstiene som tillegg i kartet er erstattet av turlista i v1.0.297; se [turliste.md](turliste.md).

## Hva eieren ønsker (2026-12-18)

1. Et valg for **populære turer, toppturer og topptellinger**, som et tillegg slik sjøfiske er.
2. En **gåtur fra A til B på stier**, for eksempel Åkrehamn–Kopervik, med de fjellene og vannene du
   vil innom underveis.
3. **To steder trykket rett i kartet**, for eksempel fra Stiklevatnet til Mjåvatnet (vest).
4. Ruta skal kunne vises **i 3D og flys** som «Fly veien».

Ferskvannsfiske er fortsatt hovedsaken. Turer blir et tillegg som slås på i tegnforklaringen.

## Hva kildene har (sjekket 2026-12-18)

| Kilde | Hva som finnes for Karmøy | Kan appen bruke det? |
|---|---|---|
| **Kartverket, Turrutebasen** (WFS `wfs.geonorge.no/skwms1/wfs.turogfriluftsruter`) | 411 deler fotrute i boksen rundt Karmøy, om lag **62 km i Karmøy**: Fotvatnet rundt (4,5 km), Rossavatnet (3,3), Gamle kjerkeveg (3,2), Kjerringtuva (2,7), Per Evan stien (2,0), Grodvatnet (1,4), Rambaskårfjellet (1,2), Til Revadalen, Sivstjernet, Sivet+omegatoppen og 41 km uten navn (mest rundt Kopervik og Stangeland). Felter: merking, gradering, vedlikeholdsansvarlig (f.eks. Kvalavåg turlag), rutetype. 9 infopunkter. Resten av boksen er Haugesund (Kvalarunden, Brakahaug, Varøy). | **Ja.** CC BY 4.0, CORS `*`, ingen nøkkel. Svaret er GML; hentes med et importskript og lagres som `public/data/turer.json`, så det virker uten nett. |
| **Kartverket, stedsnavn (SSR)** (`ws.geonorge.no/stedsnavn`, brukes allerede) | Navn og punkt for høyder: 4 «Fjell» (Arareil, Spannavarden, Storesåt, Trånesveiv), 44 «Ås», 13 «Høyde», 6 «Hei», 3 «Varde» og 244 «Haug». **Ingen høyde i meter.** | **Ja**, CC BY 4.0. «Haug» kan også være gravhauger, så de tas ikke med uten videre. Høyden kan leses av høydedataene appen bruker i 3D og merkes «beregnet fra høydedata». |
| **Karmøy kommune**, turkartet i Kommunekart (`kommunekart.com/klient/karmøy/turstier`) | Merkede stier som blå linjer. Kartet henter lagene fra Norkarts kartbildetjeneste `wms.gisline.no/wms-Karmoy`. | **Uavklart.** Bare kartbilder, ingen data, og ingen vilkår er oppgitt. Trolig samme stier som i Turrutebasen. Må spørre kommunen før vi viser lagene. Lenke til kartet er greit. |
| **karmoy.kommune.no** («Jeg vil ut på tur») | Lenker til turkartet, Stikk UT!, UT.no og visitkarmoy.no. Ingen toppturkampanje funnet. | Bare lenker. |
| **UT.no (DNT)** | Turforslag for Karmøy, blant annet Tronefjell og Spannavarden, og Burmavegen–Røyningsbu–Skudeneshavn. Siden bygges med JavaScript; `robots.txt` stenger GPX-sporene. Det åpne API-et (Nasjonal turbase) er lagt ned. | **Bare lenker.** Ingen åpen lisens. Turbeskrivelser og spor skal ikke kopieres. |
| **Stikk UT!** og **Peakbook** | Turmål og topptellinger, brukerskapt innhold. Fant ingen API eller åpen lisens. | **Bare lenker.** Topptelling i appen blir dine egne merker. |
| **OpenStreetMap** (stier, `natural=peak` med høyde) | **Ikke sjekket.** Overpass svarte ikke fra skyøkta i dag; importskriptet for vann bruker Overpass og har virket før. | Trolig ja (ODbL). Sjekkes før del C hvis kartbildet ikke holder. |

## Forslag, i den rekkefølgen jeg ville gjort dem

### A. Turstier som tillegg i kartet og i 3D – GJORT (v1.0.250)
Slik det ble: `npm run tur:hent` (`scripts/hent-turer.mjs`) henter `app:Fotrute` fra Turrutebasen,
filtrerer på kommunegrensa (Kartverkets kommuneinfo) og skriver `public/data/turer.json`: 312 stibiter
(61 km) og 13 ruter (12 med navn). Ruter med samme navn og ulike rutenummer slås sammen. «Turstier»
i tegnforklaringen (`vis-turer`, huskes), oransje linjer, infoboks med navn, lengde, gradering,
vedlikehold og hva stien går på, og lenker til kommunens turkart, UT.no og kommunens turside.
`#tur-<nr>` åpner en sti. 3D viser stiene når tillegget er på, og `3d.html?tur=<nr>` viser hele ruta
med navnet øverst. Kodene er lest i WFS-skjemaet (DescribeFeatureType): G grønn/enkel, B blå/middels,
R rød/krevende; S og I står uten forklaring og vises som «ikke oppgitt». Ingen sti på Karmøy er
merket som trimløype i Turrutebasen.

Det opprinnelige forslaget:
- Ny rad i tegnforklaringen: «Turstier (Kartverket)», av som standard, huskes på enheten (som sjøfiske).
- Kartverkets fotruter tegnes som linjer i en egen farge. Trykk på en sti: navn, lengde, merking,
  gradering og hvem som vedlikeholder den, og «Kilde: Kartverket, Turrutebasen».
- Strekninger uten navn vises som «Merket sti» uten navn. Ingenting gjettes.
- Lenker i panelet: kommunens turkart, UT.no for Karmøy og Stikk UT!.
- Nytt importskript `npm run tur:hent` → `public/data/turer.json` (i `SHELL_FILES`), «© Kilder»
  og `DESIGN.md` oppdateres. Data oppdateres når eieren ber om det, som for vannene.

### B. Gåtur fra A til B – GJORT (v1.0.280)
Slik det ble (`public/gatur.js`, `gangveiMellom` i `public/gangvei.js`):
- Knappen «Gåtur» (turgåer) i kartet (fjernet 2026-12-21; startes nå med «Lag egen tur» i turlista). Trykk i kartet, på et vann eller en sjøplass for hvert punkt;
  «Angre», «Ferdig», «Legg til», «Fjern turen» og «Fly turen i 3D» i turboksen.
- Gangveien mellom hvert punkt regnes i Kartverkets kart som for rutevalget, men med egne kostnader
  (`KOST_GÅTUR`): tynne røde streker (stier) 0,8, brede røde (riksvei) og grå veier 1,2, terreng
  2,6, myr 3,6, og Kartverkets merkede turstier (`turer.json`, tegnet inn i kartbildet) 0,6.
  Er målet et vann, går turen til vannkanten, og neste etappe starter der. Små vann som ikke
  synes i kartet: til selve punktet. Lange etapper regnes på zoom 13.
- Målt i Chromium: Åkrehamn–Kopervik (8,5 km) ca. 0,5 s (1,5 s første gang med nedlasting),
  Stiklevatnet–Mjåvatnet 3,8 km ca. 0,4 s. Ingen Web Worker trengs foreløpig. Ikke målt på iPad.
- Ikke med ennå: stigning, lagring av turer, og topper som punkter (del D).

Det opprinnelige forslaget:
- «Ny tur» i kartet: trykk startsted og mål, eller velg dem i en liste over vann og topper.
  «+ Innom» legger til steder underveis, i den rekkefølgen du velger.
- Ruta regnes i appen, uten Esri og uten kostnad. Jeg vil bygge videre på gangveien fra rutevalg del
  C (`public/gangvei.js`): korteste vei i Kartverkets kartbilde, der sti og vei er billigst, terreng
  dyrere, myr enda dyrere og vann stengt. Kartverkets merkede fotruter (del A) legges inn som enda
  billigere, så ruta følger dem når de finnes.
- Regnestykke: zoom 14 gir ca. 4,9 m per piksel. Åkrehamn–Kopervik (om lag 10 km) blir et område
  på ca. 2 000 × 2 000 piksler, om lag 64 kartfliser. Det skal gå i en Web Worker på noen sekunder;
  det må måles på iPad før det lages ferdig. Holder det ikke, deles turen i etapper, eller vi bygger
  et stinett fra OpenStreetMap og Turrutebasen ved import.
- Turboksen viser lengde, gangtid (3,5 km/t på sti, DNT) og stigning fra høydedataene, og sier
  tydelig hvilke deler som er merket sti, og hvilke som er «etter kartet, ikke merket sti».
- Turer du lager, kan lagres på enheten (ny brukertabell, med i backup).

### A2. Ryddigere turstier og «Fly stien» – GJORT (v1.0.282)
Eieren 2026-12-18: «rutene lenger nord og øst vises alle på en gang, det er rotete», farger for å
skille dem, og «Fly rute». Turstiene vises fra zoom 12 (`TUR_MIN_ZOOM`), navngitte ruter får hver sin
farge (`TUR_FARGER`, `turFarge`), stier uten navn er tynnere. `ruteLinje` setter bitene i en rute
sammen til én linje (nærmeste ledige bit fra enden); «Fly stien i 3D» (`?tur=<nr>&fly=1`). Rossavatnet
har et hull på ca. 800 m i Turrutebasen; flyturen går rett over det.
Vest og sør: Turrutebasen har nesten ingen stier der. OpenStreetMap svarte ikke 2026-12-18 (alle
tre Overpass-speil ga «osm3s_osm_base»-feil). Eieren: «Kommunens turkart kan brukes».

### A3. Kommunens turkart – GJORT (v1.0.285)
WMS `wms.gisline.no/wms-Karmoy`, laget `Turstier` (Norkart, samme som kommunekart.com), dekker hele
Karmøy. Bare bilder: GetFeatureInfo svarer tomt, så ingen navn. Vises i tillegget «Turstier» i brunt
(fargen snus fra blått så stiene ikke ligner bekker), under Kartverkets navngitte ruter; Kartverkets
stier uten navn tegnes ikke lenger (de står i kommunens kart), men kan fortsatt trykkes på. I 3D som
rasterlag. Gåturen leser kommunens piksler som sti (`stiFliser`); i testområdene i vest og sør ble
ruta lik med og uten, fordi stiene også står som røde prikker i Kartverkets kart.

### C. Turen i 3D og «Fly turen» – GJORT (v1.0.280)
`/3d.html?gatur=<punkter>&fly=1` (vann og sjøplasser som id, andre som «lng,lat», skilt med «~»).
3D regner turen på nytt med samme kode, viser punktene øverst og lengden i panelet, og «Fly veien»
flyr den (`gåturRute` i `3d.js`).

Det opprinnelige forslaget:
- Samme løsning som rutevalget nå: 3D får punktene i adressen og regner turen på nytt, eller leser
  en lagret tur. «Fly veien» følger turen og flyr rundt målet til slutt.

### D. Topper og din egen topptelling – GJORT (v1.0.287)
`npm run topp:hent` (`scripts/hent-topper.mjs`) henter navn fra SSR (bokstavsøk med `knr=1149`; SSR
filtrerer ikke på kommune uten søkestreng) og høyde fra høydedata-API-et (`ws.geonorge.no/hoydedata`,
dtm1): høyeste punkt i et rutenett ±40 m rundt navnet, og toppen flyttes dit. 334 topper i
`public/data/topper.json` (Fjell 4, Høyde 13, Ås 44, Hei 6, Berg 20, Varde 3, Haug 244; fra v1.0.293
bare de 50 høyeste haugene, 72–138 moh., så 140 topper i alt – eieren: «Ta de 50 høyeste blant de 244»). Høyest:
Dyrafjellet 171, Tronefjellet 150, Spannavarden 145 moh. Tillegget «Topper og topptelling» i kartet
(fra zoom 12) og i 3D (`3d.html?topp=<id>`, `&fly=1` flyr rundt), `#topp-<id>` åpner en topp.
Brukertabellen `toppbesok` (med i backup, format 3; eldre backuper beholder besøkene). Besøkte topper
er gull, og Min logg teller dem. Toppene kan legges til i en gåtur.
Avvik fra forslaget: «Berg» og «Haug» er tatt med. SSR skiller ikke gravhauger fra andre hauger, så
infoboksen sier det for alle hauger. Eieren valgte de 50 høyeste (`HAUG_MAKS` i hent-topper.mjs).

Det opprinnelige forslaget:
- Topper fra SSR (fjell, ås, høyde, hei, varde) som et eget lag, med høyde fra høydedataene,
  merket «beregnet».
- «Jeg har vært her» med dato, lagret på enheten (ny brukertabell, med i backup). Dine topper
  vises annerledes enn kildedataene, og telles i Min logg. Ingen kopi fra Stikk UT! eller Peakbook.

## Telltur, StikkUT og UT.no (sjekket 2026-12-18, eieren spurte)
Eieren: «Toppturer telltur er en egen ting der noen av toppene er en del av det. Tror ut.no har oversikten.»
- **Appen bruker ikke data fra UT.no**, bare en lenke («Turforslag på UT.no») i infoboksen for turstier.
- **UT.no sitt åpne API** (hjelp.ut.no, «Tilgang til data fra UT/DNT» og «Vilkår for bruk av data fra
  UT/DNT»): CC BY 4.0, krever API-nøkkel, men har i første versjon **bare DNTs hytter**. Lister,
  turforslag og turmål er ikke med. API-et nettsiden selv bruker (`api.ut.no/v1/graphql`) svarer
  «Forbidden» på lister og søk uten innlogging; det er ikke prøvd å komme rundt.
- **Telltur (telltur.no):** sertifikatet gikk ut 28. april 2026, så siden kunne ikke leses trygt.
  Hvilke Karmøy-topper som er Telltur-poster, er derfor ikke kjent.
- **Karmøy kommune** («Jeg vil ut på tur») viser til **StikkUT** for å registrere turer, og til UT.no
  og Opplev Karmøy for turforslag. Telltur nevnes ikke der.
- **Mulige veier videre** (eieren velger): (1) be den som driver Telltur eller StikkUT på Karmøy om
  lista over poster og lov til å bruke den, så toppene kan merkes «Telltur-post» med kilde;
  (2) søke UT/DNT om API-nøkkel og vente til lister er med i det åpne API-et; (3) eieren sender en
  liste fra en kilde vi kan oppgi. Ingen gjetting av hvilke topper som er poster.
- **Eieren 2026-12-18: «Ikke skriv mail».** Ingen forespørsel sendes; Telltur-poster venter.

## Trim- og joggeløyper (sjekket 2026-12-18, eieren spurte)
- **Strava, Komoot, Garmin, AllTrails, Wikiloc, Outdooractive:** ingen åpen lisens; Stravas API-regler
  forbyr å vise andres data. Komoot har en løpeguide for Karmøy (ca. 40 turer, mest asfalt). Bare lenker.
- **Lysløyper** nevnes i tekst for Bjørgene (Torvastad, 3,6 km) og Liarlund/Stangelandsmarka, men ingen
  kilde med åpen lisens har linjene. Kommunens nettsted har ingen treff på «lysløype».
- **OpenStreetMap** (`lit=yes`, `route=running`/`fitness_trail`) er ikke sjekket: Overpass svarte ikke
  fra skyøkta. Kan vises (ODbL) hvis det finnes.
- Ikke kall noe trimløype eller lysløype uten at kilden sier det.

## Ukjent før start
- Vilkår for kommunens kartlag (`wms.gisline.no/wms-Karmoy`). Kan eieren spørre kommunen?
- Kodene i «gradering» i Turrutebasen (G, B, I …) må leses i Kartverkets kodeliste før de vises.
- Hvor godt OpenStreetMap dekker stiene på Karmøy (Overpass svarte ikke 2026-12-18).
- Om kartbildeveien (B) er rask nok på iPad for 10 km.
- Vilkårene på UT.no og Stikk UT! for lenking (lenker er vanligvis greit, men er ikke lest).

## Testtilfeller
- Stiklevatnet (`s366102`) → Mjåvatnet, Vest-Karmøy (`s62084`): ca. 3 km i luftlinje.
- Åkrehamn → Kopervik, innom Spannavarden.
- Fotvatnet rundt skal vises med navn og lengde (ca. 4,5 km) i del A.
