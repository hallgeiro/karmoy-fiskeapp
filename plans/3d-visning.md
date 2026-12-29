# «Se i 3D» – prototype

> **Status: FERDIG (v1.0.81) – 2026-12-16.** Prototypen kom i v1.0.77. Eieren prøvde den på telefonen
> («raskt nok, men noen glitches») og ba om knapp i infoboksen og valg for fart, som kom i v1.0.81.

## Mål
En 3D-visning av ett vann med terreng og flyfoto, mer «spill-lik» enn kartet. Først som en egen
side som ikke påvirker appen, så eieren kan prøve den på telefonen før noe kobles inn.

## Løsning (sjekket 2026-12-16)
- **Side:** `public/3d.html` (+ egen `public/3d.js`), åpnes med `/3d.html?vann=<id>`, f.eks.
  `?vann=s607048` (Nedre Buadalsvatnet). Ingen lenke fra appen i prototypen.
- **Kartbibliotek:** `maplibre-gl` 6.22.0 (BSD-3-Clause) fra npm. ESM-filer: kopier
  `dist/maplibre-gl.mjs`, `dist/maplibre-gl-worker.mjs`, `dist/maplibre-gl-shared.mjs` og
  `dist/maplibre-gl.css` til `public/vendor/maplibre/` med et skript som `scripts/vendor-sqlite.mjs`
  (appen har ikke byggesteg). Workeren finnes relativt til `import.meta.url`, så filene må ligge
  sammen.
- **Høydedata:** AWS Terrain Tiles, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`
  (raster-dem, `encoding: "terrarium"`, maxzoom 14–15). Svarer med `Access-Control-Allow-Origin: *`,
  så det virker med appens COEP `require-corp`. Karmøy er flatt: bruk `exaggeration` 2–3.
- **Flyfoto:** samme Esri-kilde og nøkkel som kartet (`ESRI_NØKKEL` i `public/app.js`), raster-kilde
  `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=…`.
  Flytt nøkkelen til en felles modul (f.eks. `public/nokler.js`) i stedet for å kopiere den.
- **Vann:** først lest fra `/data/seed.sql` (enkel parsing av INSERT-linjene); siden gjennomgangen
  (F4, desember 2026) leses de fra databasen på enheten (`public/3d-vann.js`), med egne soner,
  vis alle vann som sirkler i statusfargene og det valgte med en HTML-markør med navn
  (MapLibre-tekst krever glyph-server, som vi ikke har).
- **Sol og lys:** legg til `solPosisjon(dato, bredde, lengde)` i `public/astro.js` som gir høyde og
  kompass-azimut (den interne formelen for månen viser hvordan; azimut fra sør mot vest → +180°),
  med test i `test/astro.spec.mjs`. Bruk den til hillshade-retning, himmel (`setSky`) og lysstyrke.
  En glidebryter for klokkeslett i dag gjør det spill-likt (se solen gå ned over vannet).
- **Kamera:** start med pitch ca. 65°, knapp «Fly rundt» (sakte rotasjon rundt vannet, stopper når
  brukeren tar på kartet), NavigationControl med vipp.

## Krav og forbehold
- Krever nett (Esri tillater ikke lagring for bruk uten nett). Service workeren skal ikke lagre
  flisene. Appen og det vanlige kartet virker som før uten nett.
- Test på iPhone-størrelse i mørk og lys modus, og at konsollen er fri for feil. Mål lastetid.
- Kilder på siden: Esri (flyfoto), «Terrain Tiles» fra AWS / Mapzen og deres kilder, MapLibre.

## Neste steg etter prototypen (ikke bestemt)
Knapp «Se i 3D» i infoboksen, «fly over»-tur, vær fra Fisketider på vannet, figur som går/ror.

## Slik ble det (v1.0.77)
- `public/3d.html`, `public/3d.js`, `public/3d.css`. Adresse: `/3d.html?vann=<id>` (Cloudflare
  sender videre til `/3d?vann=<id>`). Uten `?vann=` vises hele Karmøy; trykk på et vann for å fly dit.
- MapLibre 6.22.0 kopiert med `npm run vendor:maplibre` (`scripts/vendor-maplibre.mjs`). Bare
  `maplibre-gl.mjs`, `maplibre-gl-worker.mjs` og CSS; `maplibre-gl-shared.mjs` er tom i 6.x.
- Esri-nøkkelen ligger nå i `public/nokler.js` (`ESRI_NØKKEL`, `ESRI_FLYFOTO_URL`), brukt av både
  `app.js` og `3d.js`. `nokler.js` er lagt i `SHELL_FILES` (service worker v8).
- Høydedata: AWS Terrain Tiles svarer at kilden over Karmøy er Kartverkets 10 m terrengmodell
  (`x-amz-meta-x-imagery-sources: kartverket/Terrengdata_67m1_2_UTM33_10m_DEM.tif`). Forsterkning 2.
- `solPosisjon()` i `astro.js` med tester. Lyset blandes mellom stoppunkter (`LYS` i `3d.js`) etter
  solhøyden: himmel (`setSky`), lysstyrke på flyfotoet, et fargefilter (gyllent/blått) og
  skyggelegging som følger solretningen og forsvinner i skumringen.
- Skyggeleggingen bruker metoden «standard» (flatt terreng urørt, skråninger lysere/mørkere).
  Eieren ville ha mer kontrast; `raster-contrast` på flyfotoet gjorde bare alt mørkere, fordi
  flyfotoet er mørkere enn midttonen. «basic» gjorde også flate partier mørke.
- **Lærdom:** stilen må ha `transition: { duration: 0 }`. Med terreng mellomlagrer MapLibre bakken
  som bilde ved første bilde av en overgang, så lysendringer ble tegnet ett steg for sent. Og
  `isStyleLoaded()` er `false` så lenge fliser lastes; bruk et eget flagg etter `load`.
- 3D-filene (ca. 1,7 MB) er ikke i `SHELL_FILES`: siden krever nett uansett, og alle brukere ville
  ellers lastet dem ned. Service workeren lagrer dem likevel hvis siden åpnes (nett først).
- Testet med Playwright (Chromium med programvaregrafikk) i iPhone-størrelse og 1280 px, lys og mørk
  modus: konsollen uten feil. Første ferdige bilde etter ca. 6–7 s på mobilstørrelse og ca. 28 s på
  1280 px her; det er programvaregrafikk i skymiljøet, så det sier lite om en ekte telefon.
  **Ikke testet på ekte telefon.**

## Knapp og fart (v1.0.81)
- «Se i 3D» i `.actions` i infoboksen (`app.js`, `data-se-3d`). Uten nett: toast i stedet for å
  åpne siden (service workeren ville ellers vist appen på adressen /3d).
- Tilbake-knappen går til `/#vann-<id>`, som appen allerede åpner ved oppstart.
- `FART` i `3d.js` (sakte 180 s/runde og 90 s/døgn, normal 90/40, rask 45/20), lagret i
  localStorage (`3d-fart`). Standard er sakte.
- **Hakking:** eieren så «noen glitches» på telefonen, uten å si hva. Sannsynlig årsak: «Spill av
  dagen» endret lyset i hvert bilde, og hver lysendring tegner hele terrenget på nytt. Nå høyst
  hvert 250. ms (`LYS_MIN_INTERVALL_MS`). Om hakkingen er borte, er **ikke bekreftet**; spør eieren
  hva som hakket (fliser som mangler, markøren som rister, eller hopp i animasjonen).
- **Svar fra eieren:** «hopp i bevegelse». v1.0.83: tidssteget per bilde er begrenset til 40 ms
  (`MAKS_STEG_MS`), så et tregt bilde gir litt saktere bevegelse i stedet for et hopp. Ikke bekreftet.

## Hakking, runde 2 (v1.0.85)
Eieren: «hoppene er ikke borte, det hakker på alle hastighetene». Målt med Playwright
(programvaregrafikk, bildetid under «Fly rundt» og «Spill av dagen»):
- Bratt kamera (72°) og oppløsning 2 kostet mest; markøren betydde ingenting. 62° eller
  oppløsning 1 gjorde hvert bilde omtrent dobbelt så raskt. Eieren valgte: start på 72° (himmel og
  nattlys), «Fly rundt» senker til 62° og vipper tilbake ved stopp (`FLY_PITCH`). Oppløsning 1,5.
- «Fly rundt» bruker nå `easeTo` i lineære steg på 30°, i stedet for `setBearing` i egen
  animasjonsløkke.
- Hver endring i terrenglagene (lysstyrke, fargefilter, skygger, nattlys) tegnet hele terrenget
  på nytt og ga et bilde med dobbel tid. Lysstyrke og fargetone er flyttet til et CSS-lag
  (`.tone3d`) over kartbildet. Skygger og nattlys endres i steg, og høyst hvert 2. sekund under
  avspilling.
- Feil rettet: `stoppFly` satte knappen til «av» før sjekken, så knappen stoppet aldri rotasjonen.
- **Ikke bekreftet på telefon.**

## Kompakt panel (v1.0.115)
Eieren: «knappen nederst tar mye plass og kommer i veien når vi tar Fly veien og Fly rundt».
Panelet er 120 px (før ca. 205 px på iPhone 13): fart er én knapp med syklus (`data-fart-syklus`),
soltekst på én linje, forbeholdet i `customAttribution`. Under flyging har panelet klassen `flyr`
og viser bare `.flyr-rad` (Stopp + fart, 56 px). ▾ (`#panel-sammen`) gir klassen `sammen` (bare
klokkeslett-raden), lagret i localStorage (`3d-panel-sammen`). Knappene har bredde etter teksten,
så «Fly rundt» får plass på iPhone SE.

## Forsterkning og Fly veien → Fly rundt (v1.0.117)
- `TERRENG_FORSTERKNING` 2 → 1,8 (eieren: «10 % mindre»).
- Når «Fly veien» er framme, starter `startFly({ zoom })`, så kameraet går rundt vannet.
  Stopp vippet tilbake til 72°; fra v1.0.161 blir vinkelen stående (eieren 2026-12-18: «ønskelig å
  beholde den vinkelen for å se på vannet/terrenget»).

## Dine fangster (v1.0.126)
Eieren: «fangstene dine i 3D». 3D-siden henter fangstene fra den lokale databasen (`/db.js`, lastes
etter at kartet er startet; går det ikke, vises ingen). Fangster med lagret fiskeplass vises med samme
🐟-merke som i det vanlige kartet, innen 5 km fra det valgte vannet og høyst 40 (`FANGST_RADIUS_M`,
`FANGST_MAKS`). Trykk viser art, mål, dato og vann. Under navnet øverst står «🐟 2 fangster her · siste
2. aug. 2026» når du har fangster i vannet, også uten fiskeplass. `visDato`, `vekt` og `målAv` er flyttet
fra `logg.js` til `felles.js`.

## Været i 3D (v1.0.128)
Eieren: «været i 3D». Samme varsel som Fisketider (Open-Meteo for et punkt midt på Karmøy), nå i
`public/varsel.js` (`ferskVarsel`, `værVed`), og med nedbør (`precipitation`). Været følger
klokkeslettet i panelet (timen nærmest):
- **Skyer:** himmel og horisont blandes mot grått med samme lysstyrke (`SKY_GRÅ` 0,75 ved 100 %),
  skyggene dempes (`SKY_SKYGGE_DEMP` 0,7) og bakken blir litt mørkere (`SKY_MØRKE`).
- **Regn** (fra 0,1 mm i timen, fullt ved 3 mm): bakken blir mørkere (`REGN_MØRKE` 0,25) og et lag
  med regnstriper glir nedover (`.regn3d`, bare `transform`, stopper ved «reduser bevegelse»).
  Lettere fra v1.0.803, fordi det hakket på iPad: [jevn-bevegelse.md](jevn-bevegelse.md).
- **Vind:** en knapp under kompasset med værikon, en pil som peker dit vinden blåser (snus med
  kartet) og vindstyrken. Trykk gir hele teksten («Vær kl. 13 på Karmøy: overskyet (100 %), regn
  2,4 mm i timen, 6 °C, vind 9 m/s fra sørvest …»).
Uten varsel (aldri hentet og uten nett) vises ikke noe vær. Testet med et falskt varsel (Open-Meteo
er sperret i testmiljøet), ikke med et ekte.
- **Regnet mer naturlig (v1.0.130).** Eieren: «regnværet ser for jevnt og uniformt ut». Nå tre lag
  (nær, midt, fjern; `REGN_LAG`) med dråper av ulik lengde, bredde og styrke som svinner oppover,
  ulik fart per lag, tettere ved kraftig regn, ujevn tetthet (maske med felt), sakte byger
  (opacity) og helling med vinden (`--skrå`, sidelengs del av vinden sett fra kameraet).
