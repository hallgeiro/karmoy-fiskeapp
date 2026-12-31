# Sette opp appen for en ny kommune

Denne veiledningen samler det som trengs for å lage en tilsvarende app for en annen kommune:
hva som kan brukes som det er, hva som er laget for Karmøy, hvilke data som må skaffes, skriptene
som lager datafilene, og oppsettet i Cloudflare. Den er skrevet 2026-12-21 ut fra koden i v1.0.388,
og oppdatert 2026-12-22 (v1.0.555) da appen fikk kommunevalg: én kodebase, én fil per kommune.
**Skal du legge en kommune til i Tur og Fisk, gå rett til [avsnitt 10](#10-rekkefølge-legg-til-en-kommune-i-tur-og-fisk).**
Avsnitt 7 og 8 (Cloudflare og godkjenningssiden) trengs bare for en helt ny app på et eget domene.
Detaljene om hvorfor ting er løst som de er, står i [../DESIGN.md](../DESIGN.md); her står
framgangsmåten.

**Ærlig om status:** avsnitt 10 er fulgt for Bokn (v1.0.555), for Haugesund, Sveio og Utsira
(v1.0.561) og for Vindafjord, Etne og Tysvær (se erfaringene der): vann, turer og topper er hentet, og appen er prøvd i Chromium på mobilbredde og bred skjerm. Bokn har ikke turforslag
eller kommunalt stikart, så de delene er bare prøvd tomme; sjøfiskeplasser fra kilder som nevner fiske kom i v1.0.620. Å sette opp en helt ny app
(avsnitt 7) er ikke prøvd fra start til slutt. Der noe er usikkert, står det.

## Innhold

1. [Det korte svaret](#1-det-korte-svaret)
2. [Hva som er felles, og hva som er Karmøy](#2-hva-som-er-felles-og-hva-som-er-karmøy)
3. [Før du starter: hva du må skaffe](#3-før-du-starter-hva-du-må-skaffe)
4. [Datakilder og lisenser](#4-datakilder-og-lisenser)
5. [Datafilene og skriptene som lager dem](#5-datafilene-og-skriptene-som-lager-dem)
6. [Konfigurasjonen og sjekklista](#6-konfigurasjonen-og-sjekklista)
7. [Cloudflare: Worker, D1, mellomlagring og hemmeligheter](#7-cloudflare-worker-d1-mellomlagring-og-hemmeligheter)
8. [Godkjenningssiden](#8-godkjenningssiden)
9. [Erfaringer fra haugalandet-fiskeapp (Bokn)](#9-erfaringer-fra-haugalandet-fiskeapp-bokn)
10. [Rekkefølge: legg til en kommune i Tur og Fisk](#10-rekkefølge-legg-til-en-kommune-i-tur-og-fisk)
11. [Videre: det som gjenstår](#11-videre-det-som-gjenstår)

---

## 1. Det korte svaret

- Det kommunespesifikke er samlet i **`public/kommuner/<id>.js`**: navn, kommunenummer, kartområde,
  soner, kjøpesteder, grunneierlag, lenker, tekster og kommunens stikart. Vannlistene står i
  `scripts/kommuner/<id>.mjs` og datafilene i `public/data/<id>/`. Det som er felles (appens navn og
  adresse, lista over kommunene med værpunkt), står i `public/kommuner.js`. Appen, serverdelen og
  dataskriptene importerer fra `public/kommune.js`, som laster fila til den valgte kommunen.
  [Avsnitt 6](#6-konfigurasjonen-og-sjekklista) lister det som fortsatt står andre steder.
- Det meste av koden er likevel uavhengig av kommunen: kartet, 3D, loggen, backup, Fisketider,
  gangvei, serverdelen og testene.
- Det som tar tid i en ny kommune, er ikke koden, men **hvem som har fiskeretten**. På Karmøy
  kommer status, soner, grunneierlag og kjøpesteder fra kommunens tur- og fiskekart. Uten en slik
  kilde får alle vann «Kontakt grunneier», etter regelen «ikke gjett data». Har kommunen svart at
  fisket ellers er fritt (Bokn), settes `STANDARD_STATUS = "fritt"`, og vannene blir blå.
- Landsdekkende kilder (Kartverket, GBIF, Open-Meteo, NASA, høydedata) virker for enhver norsk
  kommune ved å bytte kommunenummer og kartområde.
- Tre ting er knyttet til eierens kontoer og må lages på nytt: Cloudflare-Workeren med D1 og
  `ADMIN_NOKKEL`, de to Esri-nøklene, og domenet.

## 2. Hva som er felles, og hva som er Karmøy

| Del | Kan brukes som den er | Må tilpasses |
|---|---|---|
| Kart (Leaflet), 3D (MapLibre), lys, nattlys, terrengretting | Ja | Kartområde og startutsnitt |
| Fangstlogg, erfaringer, bilder, backup, merker, mål | Ja | Navn på databasefil og backup (valgfritt, se avsnitt 6) |
| Fisketider (huggtabell, sol og måne, trykk) | Ja | Værpunktet (`STED`) |
| Vann med status og farger | Skjema og logikk | Hele konfigurasjonen i `scripts/hent-vann.mjs` |
| Fiskekortsoner, grunneierlag, kjøpesteder | Visningen | Alt innhold; finnes kanskje ikke i kommunen |
| Arter fra GBIF | Ja | Bare området i spørringen |
| Sjøfiske fra land | Visningen og flo og fjære | Plassene: Karmøy leser dem fra kommunens PDF, se avsnitt 5 |
| Turer (Turrutebasen) og topper (SSR) | Ja | Kommunenummer og område |
| Turforslag | Regnemotoren | Lista over turer er håndplukket per kommune (Karmøy, Haugesund og Sveio har en) |
| Gåtur og veien til vannet | Ja | Kommunens stikart (WMS) er Karmøys; Esri-nøkkel per domene |
| Serverdelen (`worker/`) | Ja | Område, værpunkt, D1-database, nøkkel |
| Tester (vitest, Playwright) | Rammeverket | Mange tester bruker Karmøy-vann og Karmøy-koordinater |
| Fisketegninger (`public/arter.js`) | Ja | Nye arter må tegnes |

## 3. Før du starter: hva du må skaffe

**Om kommunen**

- Kommunenummeret (Karmøy 1149, Bokn 1145, Haugesund 1106, Tysvær 1146, Sveio 4612).
- En boks rundt kommunen i lengde og bredde, og et punkt omtrent midt i (værvarselet).
- **Hvem som har fiskeretten:** finnes et kommunalt fiskekart, grunneierlag, fiskekortsoner,
  kjøpesteder, forbudsvann (drikkevann, vasspest)? Spør kommunen direkte hvis nettsiden ikke sier
  det. Bokn kommune svarte på e-post med vannene med fiskekort, drikkevannskilden og en
  kontaktperson.
- Reglene som gjelder der: Statsforvalteren i fylket, og eventuelle lokale forskrifter.

**Kontoer og tilganger (eieren)**

- GitHub-repo, med sjekken «Tester» (`.github/workflows/tester.yml` følger med koden).
- Cloudflare-konto med et domene, hvis appen skal ha egen adresse.
- ArcGIS Location Platform-konto for flyfoto og ruter (gratis innenfor kvotene), hvis de skal med.

**Verktøy**

- Node 22 eller nyere. Python 3 med `pdfplumber`, `numpy` og `Pillow` bare for sjøfiskeskriptet.
- Nettverkstilgang til vertene i avsnitt 4. I skymiljøet til Claude må de legges i nettverkslisten.

## 4. Datakilder og lisenser

Hele kildetabellen med lenker står i [DESIGN.md, avsnitt 5](../DESIGN.md#5-kilder-og-lisenser).
Tabellen under sier hva som følger med til en ny kommune.

| Kilde | Brukes til | Lisens | I en ny kommune |
|---|---|---|---|
| Kartverket, topografisk kart (`cache.kartverket.no`) | Kartgrunnlag; også lest som farger for vann, sti og vei | CC BY 4.0 | Virker som det er |
| Kartverkets stedsnavn, SSR (`ws.geonorge.no/stedsnavn`) | Vann og tjern, topper, steder i turforslag | CC BY 4.0 | Bytt kommunenummer |
| Kartverkets kommuneinfo (`ws.geonorge.no/kommuneinfo`) | Kommunegrensa som filter for turer | CC BY 4.0 | Bytt kommunenummer |
| Kartverkets turrutebase (WFS `wfs.geonorge.no`) | Merkede turstier | CC BY 4.0 | Bytt kommunenummer og boks |
| Kartverkets høydedata (`ws.geonorge.no/hoydedata`) | Høyden på toppene | CC BY 4.0 | Virker som det er |
| Kartverkets vannstandstjeneste | Flo og fjære ved sjøplassene | CC BY 4.0 | Virker som det er; området i `worker/vaer.js` må byttes |
| GBIF | Fiskearter per vann | CC BY 4.0 (per datasett) | Bytt området i spørringen |
| OpenStreetMap via Overpass | Omriss av vann, når Overpass svarer | ODbL 1.0 | Bytt kommunenummer; har ikke svart fra skymiljøet |
| Open-Meteo | Trykk, temperatur, vind, sky, nedbør | CC BY 4.0 | Bytt punktet |
| Terrain Tiles på AWS | Høyder i 3D | Åpne data | Virker som det er |
| NASA GIBS, VIIRS nattlys | Lys fra bebyggelse i 3D | Fri bruk med kreditering | Virker som det er |
| Esri World Imagery | Flyfoto | Esris vilkår; lagres ikke | Ny nøkkel, eller bytt referrer |
| Esri routing | Veien til vannet | Esris vilkår; ruter lagres ikke | Ny nøkkel låst til det nye domenet |
| Kommunens tur- og fiskekart (PDF) og nettside | Godkjente vann, soner, forbud, adkomst, kjøpesteder, sjøplasser | Kommunens publikasjon | **Karmøy.** Finn kommunens egen kilde |
| Kommunens stikart, WMS `wms.gisline.no/wms-Karmoy`, laget «Turstier» | Gåturen leser stiene | Eieren 2026-12-18: «Kommunens turkart kan brukes» | **Karmøy.** Se under |
| DNT Haugesund Turistforening, Komoot, eierens liste | Navn og steder i turforslagene | Bare navn og steder brukes; spor kopieres ikke | **Karmøy, Haugesund og Sveio.** Ny liste |
| Kommunens turside og turkart, WMS `wms.gisline.no/wms-vindafjord` (Norkart GISLINE) | Kommunens turer i turlista: fakta fra siden, traseen lest ut av kartbildene | WMS: «Fees: none, AccessConstraints: none». Fra siden brukes bare fakta og lenke | **Vindafjord.** Se «Kommunens turer» under |
| NJFF, SNL, Lovdata, Fiskeridirektoratet | Regler, årstid, minstemål | Henvisning med lenke | Landsdekkende, men sjekk fylket (minstemål gjelder sør for 62° N) |

**Kommunens stikart.** Mange kommuner bruker Norkart og har en tilsvarende tjeneste på
`wms.gisline.no/wms-<kommune>`, men dette er ikke sjekket for andre enn Karmøy. Finn adressen og
lagnavnet i kommunens kartløsning (kommunekart.com), sjekk at den svarer med CORS og i EPSG:3857,
og **spør kommunen om bruken**. Uten stikart virker gåturen fortsatt, på Kartverkets kart og
Turrutebasen.

**Regler som gjelder uansett kommune**

- Hver ny kilde skal inn i «© Kilder» i `public/index.html` og i kildetabellen i `DESIGN.md`.
- Esris flyfoto og ruter lagres aldri, verken i Cloudflare eller på telefonen.
- Spor fra UT.no og Komoot kopieres ikke. Brukerskrevne nettsteder (mittfiske, forum) er pekepinn,
  ikke kilde for status.
- Navn og telefonnummer til privatpersoner tas ikke med uten at de selv eller kommunen har oppgitt
  dem for dette formålet.

## 5. Datafilene og skriptene som lager dem

Alle datafilene ligger i `public/data/<id>/` (én mappe per kommune) og sjekkes inn. Appen leser
dem som de er; de redigeres aldri for hånd. `turer.json`, `topper.json` og `turforslag.json` må finnes for hver kommune (og `sjofiske.json`
når `SJØFISKE` er `true`); en kommune uten kilde får en tom liste (se `public/data/bokn/turforslag.json`). `vann:hent`, `tur:hent`,
`topp:hent` og `turforslag:regn` tar `-- --kommune <id>` (eller miljøvariabelen `KOMMUNE`); uten det gjelder de
Karmøy. `sjo:hent` er skrevet for Karmøy.

| Fil | Kommando | Skript | Trenger |
|---|---|---|---|
| `seed.sql` | `npm run vann:hent` | `scripts/hent-vann.mjs` | Nett: SSR, GBIF, eventuelt Overpass |
| `sjofiske.json` | `npm run sjo:hent` | `scripts/hent-sjofiske.py` | Python, kommunens PDF, Kartverkets kart |
| `turer.json` | `npm run tur:hent` | `scripts/hent-turer.mjs` | Nett: WFS og kommuneinfo |
| `public/data/skalldyr.json` (felles for alle kommunene) | `npm run skalldyr:hent` | `scripts/hent-skalldyr.mjs` | Nett: Fiskeridirektoratet og Kartverket. Kjør på nytt når en kommune blir klar, og før hver hummersesong. Ligger kommunen utenfor Rogaland og Vestland, legg fylket i `KRABBE_MINSTEMÅL` i `public/skalldyr.js` |
| `friluft.json` | `npm run friluft:hent` | `scripts/hent-friluft.mjs` | Nett: frivest.no. Bare når `FRILUFT_SIDE` er satt |
| `topper.json` | `npm run topp:hent` | `scripts/hent-topper.mjs` | Nett: SSR og høydedata |
| `sok.json` | `npm run sok:lag` | `scripts/lag-sok.mjs` | Ingenting (leser `seed.sql` og `topper.json` for alle klare kommuner) |
| `kommuneturer.json` | `npm run kommunetur:hent` | `scripts/hent-kommuneturer.py` | Python med numpy, Pillow, scipy og scikit-image, programmet tesseract med norsk språkpakke. Nett: kommunens side, kommunekart.com, wms.gisline.no, SSR. Bare når `KOMMUNETURER` er `true` |
| `turforslag.json` | `npm run turforslag:regn` | `scripts/regn-turforslag.mjs` | `npm run dev` i et annet vindu, Chromium |

Kjør dem i denne rekkefølgen. Sjøfiskeskriptet leser koordinatene til ferskvannene fra
`hent-vann.mjs`, og turforslagene trenger at appen kjører med de andre filene på plass.

### Vann: `scripts/hent-vann.mjs` → `seed.sql`

Framgangsmåten står i [DESIGN.md, avsnitt 3](../DESIGN.md#3-vanndata--hvordan-seedsql-lages).
Kommunenummer, boks, soner, kjøpesteder og lenker leser skriptet fra `public/kommune.js`.
Vannene står i `scripts/kommuner/<id>.mjs`:

| Konstant | Innhold | I en ny kommune |
|---|---|---|
| `GODKJENTE_VANN` | 43 vann med nummer, sone, punkt, arter og adkomst | Fra kommunens kilde, eller tom |
| `FORBUDSVANN`, `STANDARD_ADVARSEL` | 15 forbudsvann med årsak | Fra kommunens kilde, eller tom |
| `FRITT_VANN` (valgfri) | Vann kilden sier er frie å fiske i, når de andre ikke er det | Bare det kilden sier |
| `USIKRE_VANN` (valgfri) | Ingen | Vann der kildene er uklare eller uenige: `{ navn, punkt, merknad }`. De blir oransje («usikkert»), og `merknad` sier hva kildene sier |
| `SAMME_VANN` (valgfri) | Doble navn i SSR som skal bort: `{ Vatlandsvatnet: "Vatnalandsvatnet" }` | Etter første kjøring |
| `BESKRIVELSER` (valgfri) | Tekst fra kilden per vann | Bare det kilden sier |
| `GBIF_ARTER` (i `hent-vann.mjs`) | Artene som hentes fra GBIF | Legg til arter som finnes der |

- Med tomme lister får alle vann kommunens `STANDARD_STATUS`: `ukjent_grunneier` (gule) eller
  `fritt` (blå). Bruk `fritt` bare når kommunen har sagt det.
- `--kilde ssr` hopper over Overpass. `--uten-gbif` hopper over arter. `--fra-fil` kjører uten nett
  på et lagret svar.
- Skriptet skriver ut vann i konfigurasjonen som ikke ble funnet, og vann som ble laget fra
  konfigurasjonen. Les den lista: navn staves ofte ulikt i fiskekartet og i SSR.
- SSR har doble oppføringer for samme vann med ulik skrivemåte. Skriptet fjerner de fleste; resten
  tas ut med `SAMME_VANN` (Bokn: «Vatlandsvatnet» midt i Vatnalandsvatnet).
- Har de to samme navn, eller gjelder det en topp, føres id-ene opp i `public/samme-sted.js` (felles for
  alle kommunene, id-ene er Kartverkets). Se på begge punktene i Kartverkets kart først: ulike vann kan
  ha samme navn. Er kommunen alt publisert, skal en ny endring i `public/skjema.js` flytte det brukeren har lagret.

### Sjøfiske: `scripts/hent-sjofiske.py` → `sjofiske.json`

Dette skriptet er **skrevet for én bestemt PDF**: «Tur- og fiskekart for Karmøy kommune». Det leser
tabellen med 96 plasser, finner fiskene og prikkene på kartsiden etter farge og størrelse, regner
PDF-koordinater om til lengde og bredde mot ferskvannene i `hent-vann.mjs`, og retter hver plass
mot kysten i Kartverkets kart. Fargene, prikkbredden og sidetallet står som konstanter øverst.

For en annen kommune kan skriptet ikke brukes som det er. Det som kan gjenbrukes, er filformatet
appen leser, og framgangsmåten hvis kommunen har et tilsvarende kart. Har kommunen ingen liste over
sjøfiskeplasser, lar du `sjofiske.json` være en tom liste eller tar ut valget «Sjøfiske fra land».
Formatet: se en oppføring i `public/data/sjofiske.json` og `public/sjofiske.js`. Ligger plassen i et av
friluftsområdene i `friluft.json`, skal den ha `friluft: "<id>"`, ellers får stedet to merker i kartet.

### Turer: `scripts/hent-turer.mjs` → `turer.json`

Henter `app:Fotrute` fra Turrutebasen innenfor `BOKS`, og beholder stibiter med midtpunkt innenfor
kommunegrensa. Kommunenummer og boks kommer fra `public/kommune.js`. `--fra-fil` kjører på et lagret WFS-svar. Dekningen
varierer mye: på Karmøy har Turrutebasen nesten ingen stier vest og sør på øya.

### Topper: `scripts/hent-topper.mjs` → `topper.json`

Henter navngitte fjell, høyder, åser, heier, berg, varder og hauger fra SSR, og finner det høyeste
punktet innen 40 m fra navnet i Kartverkets terrengmodell. Kommunenummeret kommer fra
`public/kommune.js`. `HAUG_MAKS` (de 50
høyeste haugene) er valgt for Karmøy, som er flatt og har 244 hauger; i en fjellkommune bør
utvalget vurderes på nytt.

### Turforslag: `scripts/regn-turforslag.mjs` → `turforslag.json`

Lista over turer er håndplukket per kommune og står i `scripts/kommuner/<id>.mjs` (`TURFORSLAG` og
`TURFORSLAG_KILDER`; Karmøy, Haugesund og Sveio har en, Karmøy med hjelpepunkter som `VEA_HOVEDVEI` og
`LANGÅKER_HOVEDVEI`). For en ny kommune skrives lista på nytt: navn på turen, kilde, og stedene i
rekkefølge slik de heter i SSR. `npm run turforslag:regn -- --kommune <id>` slår opp stedene og regner
gangveien i Chromium mot appen som kjører lokalt, med den kommunen valgt. Uten liste lar du fila være
tom. Erfaring fra Haugesund (2026-12-22): en kilde uten kart gir en kortere trase enn kilden oppgir når
steder i beskrivelsen ikke står i SSR (18 km mot 20 km for «Haugesund på langs – den lange»); si det i
beskrivelsen. Turer som starter på en parkeringsplass uten navn i SSR, kan ikke lages uten at eieren
peker ut starten. Der stiene ligger i Kartverkets turrutebase, treffer utregningen godt (Nipastien i
Sveio: 12,9 km mot kildens 12,5).
Gangveien regnes av `scripts/stirute.mjs`, som følger de stiplede stiene i Kartverkets kart. Se alltid på linja
i kartet etterpå: velger den en vei der turen skal gå på en sti ved siden av, legger du inn `via`-punkter på
stien (som for kyststiene). `--tur <id>` regner bare én tur og lar de andre stå. Legg også en «Turforslag»-linje med `data-bare-kommune="<id>"` i «© Kilder».

### Kommunens turer: `scripts/hent-kommuneturer.py` → `kommuneturer.json`

Skrevet for Vindafjord (eieren 2026-12-22). Kommunen beskriver 125 turer på nettsiden, delt inn i ni
bygder, og viser stiene i et turkart som bare er bilder (WMS). Skriptet leser navn, lengde, tid og
vanskegrad fra siden, setter stibildene sammen til et nett, finner turmålet som tekst i turkartet
(tesseract) eller i SSR, og velger som start det P-merket som gir en lengde nærmest kommunens. Bare
turer innenfor 15 % av kommunens lengde skrives ut; resten står i loggen fra kjøringen og i
[plans/vindafjord-kommuneturer.md](../plans/vindafjord-kommuneturer.md). Alt som hentes, mellomlagres
(`--mellomlager`), så en ny kjøring går på under ett minutt.

En annen kommune med samme slags turkart (Norkart GISLINE, `wms.gisline.no/wms-<kommune>`) må ha sine
egne lagnavn, bygder, sideoppsett og symbolmaler: konstantene står øverst i skriptet, og `les_turer`
er skrevet for oppsettet på Vindafjords sider. Se over resultatet mot kartet før det publiseres; de
første forsøkene valgte feil mål for om lag halvparten av turene.

### Andre skript

| Skript | Hva |
|---|---|
| `scripts/versjon.mjs` | Skriver `public/versjon.json` (`1.0.<antall commits>`). Kjøres av `npm run dev`, `npm run deploy` og som byggekommando i Cloudflare |
| `scripts/vendor-sqlite.mjs`, `vendor-maplibre.mjs` | Kopierer bibliotekene til `public/vendor/` etter oppgradering |
| `scripts/sjekk-publisert.mjs` | Sjekker den publiserte appen etter hver sammenslåing (`.github/workflows/etter-publisering.yml`): riktig versjon er ute, og forsiden, serveren og et kartbilde svarer. Adressen og kartpunktet leses fra `public/kommune.js` |
| `scripts/statisk-server.mjs` | Server for nettlesertestene (port 8788), med COOP/COEP |

## 6. Konfigurasjonen og sjekklista

### Tre filer: `kommuner.js`, `kommuner/<id>.js` og `kommune.js`

Kommunefilene har ingen importer og bare data, så nettleseren, Node (skriptene og testene) og
Cloudflare-Workeren leser dem som de er. `public/kommune.js` leser valget (`localStorage["kommune"]`
i nettleseren, navnet på database-workeren, `--kommune`/`KOMMUNE` i skriptene; ellers Karmøy),
laster den ene kommunefila og gir alt videre. Resten av koden importerer bare fra `kommune.js`.
`test/kommune.spec.mjs` sjekker hver kommunefil og at delene henger sammen.

**Felles, i `public/kommuner.js`**

| Konstant | Hva | Brukes av |
|---|---|---|
| `APP_NAVN` | Appens navn («Tur og Fisk») | Sidetittelen i 3D, backupen, testen |
| `APP_ADRESSE` | Adressen appen er publisert på | `sjekk-publisert.mjs`; Esri-rutenøkkelen er låst til den. Se [domene.md](domene.md) |
| `GAMLE_ADRESSER` | Adresser appen lå på før | Videresendingen til `APP_ADRESSE` (`flyttet.js`) |
| `KOMMUNE_PARAMETER` | Navnet i adressen når kommunevalget følger med (`?kommune=<id>`) | `flyttet.js`; `db-start.js` tar imot (gjentar navnet) |
| `TIDSSONE` | Tidssonen for klokkeslett | Fisketider |
| `KOMMUNER` | Lista: `id`, `navn`, `nr`, `klar`, `værpunkt` | Kommunevalget, forslaget ut fra posisjon (`kommunepunkt.js`), `worker/vaer.js`, `sjekk-publisert.mjs` |
| `SERVER_TUR_OMRÅDE` | Delte turer må ligge innenfor (hele Haugalandet) | `worker/index.js` |
| `SERVER_TIDEVANN_OMRÅDE` | Flo og fjære hentes bare her | `worker/vaer.js` |
| `SERVER_FLIS_OMRÅDE` | Kartbilder mellomlagres bare her | `worker/fliser.js` |
| `START_OMRÅDE` | Der veien til et vann kan starte, i alle kommunene. Skal romme hver `KART_OMRÅDE` (testen sier fra) | `rute.js` |

**Per kommune, i `public/kommuner/<id>.js`**

| Konstant | Hva | Brukes av |
|---|---|---|
| `KOMMUNE_ID` | Samme id som i `KOMMUNER` og i filnavnet | Datamappa, værkallet |
| `KOMMUNE_NAVN`, `I_KOMMUNEN` | Navnet, og «på Karmøy» / «i Bokn» | Meldinger, tittelen, kartsøk, toppen av `seed.sql` |
| `KOMMUNENR` | Kartverkets kommunenummer | Dataskriptene |
| `KART_OMRÅDE` | Kartets yttergrense (utvides mens en vei fra en annen kommune vises) | Kartet, 3D |
| `KART_STARTUTSNITT` | Utsnittet kartet åpner med | `app.js`; 3D uten valgt vann zoomer inn til det i en liten kommune |
| `KART_SENTRUM` | Midten av kommunen | 3D uten valgt vann |
| `IMPORT_BOKS` | Boks for Overpass, GBIF og Turrutebasen | `hent-vann.mjs`, `hent-turer.mjs`, `turkart.js` (delte turer) |
| `SONER`, `SONE_VISNINGSNAVN` | Fiskekortsonene og navnet som vises | Importen, `regler.js`, infoboksen |
| `SONEMERKING` | Om brukeren kan merke et vann som sone | `app.js`, infoboksen |
| `LANDSDELER` | Delene vannlista deles i (`navn` og `finn(lat, lng)`; Karmøy: vest, øst, nord og fastlandet), eller `null` (lista grupperes etter fiskerett) | `vannliste.js` |
| `STANDARD_STATUS` | Status for vann som ikke står i listene: `ukjent_grunneier` eller `fritt` | Importen, tegnforklaringen |
| `UTSALG`, `SALG_PER_SONE` | Kjøpesteder og Vipps per sone | «Regler & kort» og importen (kopieres inn i `seed.sql`) |
| `GRUNNEIERLAG` | Grunneierlaget per sone, `null` der det ikke er oppgitt | `regler.js`, infoboksen |
| `KILDER`, `TURLENKER`, `KILDE_FISKEKORT` | Kommunens sider, turlenker og kildelinja i «© Kilder» | `regler.js`, `turer.js`, `kommunevalg.js`, importen |
| `SNITTVEKT` | Vekt på fisken per vann-id der en kilde oppgir den: `snitt`, `antall` og `år` fra prøvefiske, eller `fra` og `til` når kilden bare oppgir størrelsen. Alltid med `kilde` og `lenke`; tomt objekt når ingen kilde er funnet | `snittvekt.js` |
| `STIKART_WMS` | Kommunens stikart (adresse og lag), eller `null` | `gatur.js`, `turer.js`; `worker/fliser.js` leser Karmøys |
| `SJØFISKE` | Om kommunen har sjøfiskeplasser (`sjofiske.json`). Karmøys er fra kommunens fiskekart; de andre er skrevet for hånd fra kilder som nevner fiske, med `kilde`, `lenke` og eventuelt `regel` per plass og id fra `sjo-101` (se kildetabellen i DESIGN.md; `forslag: true` er et sted uten kilde for fiske og vises i oransje) | `app.js`, `regler.js`, `sjofiske.js`, tegnforklaringen |
| `TEKST.sjøregler` | Reglene for fiske i sjøen i kommunen (100-metersonen, vårfredning, fredningssoner), hver med `tekst`, `kildeNavn` og `kildeLenke`. `null` gir Karmøys tekst fra kommunens side, og raden i tegnforklaringen sier da «Kommunens sjøfiskeplasser» | `sjofiske.js`, `regler.js`, `app.js` |
| `KOMMUNETURER` | Om kommunen har sine egne turer i turlista (`kommuneturer.json`, én nedtrekk per bygd). Bare Vindafjord | `turer.js` (`lastKommuneturer`), `turkart.js`, `3d-turer.js` |
| `LAKSEELVER` | Elvene med laks og sjøørret: `åpen` (tid per art, eller `null` når elva ikke er åpnet), `stengteDager`, `kvote`, `midtsesong`, `egenTid` (når elveeierlaget oppgir en annen tid) og `kort`. Fra vedlegg I og II i [forskriften](https://lovdata.no/dokument/SF/forskrift/2021-03-15-798); tom liste når ingen elv i kommunen står der. **Leses på nytt hver vår for alle kommunene**, og `år`, `lest` og `sistEndret` rettes i `lakseelver.js`; til det er gjort, ber appen brukeren sjekke selv | `lakseelver.js`, `regler.js`, `app.js` |
| `FRILUFT_SIDE` | Friluftsrådet Vests side med områdene i kommunen, eller `null`. Kilden til `friluft.json` og bryteren for «Friluftsområder» | `friluft.js`, `app.js`, `regler.js`, `kommunevalg.js`, `hent-friluft.mjs` |
| `TEKST` | Tekstene som er ulike fra kommune til kommune («Regler & kort», infoboksen). `fiskekortMerke` er én tekst, eller én per kortordning (`{ <sone>: tekst }`, Haugesund) | `regler.js`, `infoboks.js`, `app.js` |

`kommune.js` legger til `VÆRPUNKT` (fra `KOMMUNER`) og `DATA_MAPPE` (`/data/<id>`).

Regler når du endrer fila:

- Områdene i serverdelen skal romme `IMPORT_BOKS`, og `SERVER_FLIS_OMRÅDE` skal romme
  `KART_OMRÅDE`. Testen sier fra hvis de ikke gjør det.
- Endrer du soner eller kjøpesteder, kjør `npm run vann:hent` og sjekk inn `seed.sql`: hvert vann
  har sin egen kopi av kjøpestedene.
- `SONER`, `SALG_PER_SONE` og `GRUNNEIERLAG` skal ha de samme sonene, i samme rekkefølge.
- `STIKART_WMS = null` virker (Bokn): gåturen bruker da bare Kartverkets kart.
- Navn og telefonnummer til privatpersoner skal ikke stå i `UTSALG` eller tekstene. Vis til
  kommunens servicetorg. Testen sjekker dette for Bokn.
- En kommune kan ha flere kortordninger uten soner på et kart (Haugesund: Haugesundskortet og
  Vigdarvassdraget). De står i `SONER` med `SONEMERKING = false`, `GRUNNEIERLAG` sier hvem som
  utsteder kortet, og `UTSALG` av typen `nett` har lenke og pris i `info`.
- En kommune uten noen kilde (Utsira) har `SONER = []` og tomme `UTSALG`, `SALG_PER_SONE` og
  `GRUNNEIERLAG`.

### Det som fortsatt står andre steder

Søk etter `Karmøy`, `karmoy`, `1149` og `Kopervik` når du er ferdig; det skal bare stå igjen i
historikk og kommentarer.

**Vann og andre data**

| Hvor | Hva | Hvorfor ikke i `kommune.js` |
|---|---|---|
| `scripts/kommuner/<id>.mjs` | `GODKJENTE_VANN`, `FORBUDSVANN`, `USIKRE_VANN`, `SAMME_VANN`, `BESKRIVELSER` | Store lister som bare importen trenger; appen skal ikke laste dem ned |
| `scripts/hent-vann.mjs` | `STANDARD_ADVARSEL`, `GBIF_ARTER` | Felles for kommunene |
| `scripts/kommuner/<id>.mjs` | `TURFORSLAG`, `TURFORSLAG_KILDER` (lista over turforslag, med hjelpepunkter) | Bare `regn-turforslag.mjs` trenger dem |
| `scripts/hent-kommuneturer.py` | Adressene til Vindafjords turside og turkart, lagnavn, bygder, symbolmal og grenser | Python, og skrevet for akkurat den siden og det kartet |
| `scripts/hent-sjofiske.py` | Adressen til PDF-en, farger og mål i kartet | Python, og skrevet for akkurat den PDF-en |
| `scripts/hent-topper.mjs` | `HAUG_MAKS` og `TOPP_TYPER` | Et valg om utvalget, ikke om kommunen |

**Faste tekster**

| Hvor | Hva |
|---|---|
| `public/index.html`, `3d.html`, `godkjenn.html`, `404.html` | Tittel og beskrivelse er felles («Tur og Fisk»). I «© Kilder» merkes det som gjelder én kommune med `data-bare-kommune="<id>"`; `kommunevalg.js` skjuler resten og fyller `[data-kommune-navn]`, `[data-i-kommunen]` og `[data-kilde-fiskekort]` |
| `public/manifest.webmanifest`, `public/icons/` | Navn, kortnavn, beskrivelse, ikoner |
| `public/sjofiske.js` | `SJØ_ARTER` og minstemål (gjelder sør for 62° N; krabbe 11 cm i Rogaland og 13 cm i resten av landet) |
| `public/sesong.js` | Årstidstekstene; månedene er valgt for Karmøy (kildene sier bare «etter isløsning») |
| `public/3d-felles.js` | Høydeforsterkningen `TERRENG_FORSTERKNING` (Karmøy er flatt) |
| `README.md`, `DESIGN.md`, `CLAUDE.md`, `package.json`, `wrangler.jsonc` | Navn, adresse, kommandoer |

**Lister som må være like flere steder**

| Hvor | Hva |
|---|---|
| `public/logg.js` (`ARTER`), `public/sjofiske.js` (`SJØ_ARTER`), `worker/index.js` (`LOVLIGE_ARTER`) | Artslista: Workeren godtar bare navnene i loggskjemaet. Nye arter må også tegnes i `public/arter.js` |
| `public/skjema.js` | `CHECK (sone IN (…))` i tabellen `egne_soner` (endring 1) gjentar `SONER`. Den er ikke flyttet, fordi skjemaet for brukerdata ikke skal endres uten grunn i en app som er i bruk. I en ny app: bytt sonene der også |

**Nøkler**

| Hvor | Hva |
|---|---|
| `public/nokler.js` | `ESRI_NØKKEL` og `ESRI_RUTE_NØKKEL` (se avsnitt 7) |
| `wrangler.jsonc` | Navn på Workeren, domene, D1-databasen |

### Navn som kan stå, men bør vurderes

- `DB_FIL = "/karmoy.sqlite3"` og `karmoy-sahpool` i `public/db-worker.js`, og filnavnene i
  `public/backup.js`. De er interne, og en ny app på et nytt domene har uansett eget lager.
  **Bytt dem aldri i en app som alt er i bruk:** da finner ikke appen den gamle databasen.
- Sted-id-ene: `s<tall>` fra SSR, `k<nr>-<navn>` fra konfigurasjonen, `sjo-<nr>`. Workeren
  godtar bare disse formene (`STED_ID` i `worker/index.js`). Endrer du formen, endre begge steder.

### Tester

- `test/` og `e2e/` bruker Karmøy-vann og Karmøy-koordinater, fordi Karmøy er standardkommunen.
  Det som gjelder kommunevalget og Bokn, står i `test/kommune.spec.mjs` og `e2e/kommune.e2e.mjs`.
  En ny kommune legges i `FILER` i `test/kommune.spec.mjs`; da sjekkes fila og dataene automatisk.
- `e2e/hjelp.mjs` svarer selv for eksterne tjenester og `/fliser/*`, så nettlesertestene trenger
  ikke nett.
- Playwright gjenbruker en server som alt kjører på port 8788. Kjører Karmøy-appen der, testes
  feil app. Stopp den først.

## 7. Cloudflare: Worker, D1, mellomlagring og hemmeligheter

Oppsettet står i `wrangler.jsonc`. Menynavnene under er sjekket mot Cloudflares dokumentasjon
2026-12-21; de endres av og til.

### Slik er det satt opp

- **Statiske filer:** alt i `public/` serveres som det er (`assets.directory`). `public/_headers`
  setter `Cross-Origin-Opener-Policy` og `Cross-Origin-Embedder-Policy`, som SQLite trenger for
  OPFS. Uten dem faller lagringen tilbake til `opfs-sahpool` eller bare minne.
- **Workeren** (`worker/index.js`) får bare `/api/*` og `/fliser/*` (`run_worker_first`).
- **D1** er bundet som `DB`. Tabellene lages av Workeren selv ved første kall
  (`CREATE TABLE IF NOT EXISTS`), så det finnes ingen migreringer å kjøre.
- **Mellomlagring** bruker Cloudflares hurtigbuffer (`caches.default`), ikke KV eller R2. Den er
  per datasenter og koster ingenting utover Worker-kallet.
- **Publisering:** Workers Builds bygger når `main` endres. Byggekommando
  `node scripts/versjon.mjs`, publiseringskommando `npx wrangler deploy`.

### Steg for en ny app

1. **Nytt navn i `wrangler.jsonc`.** Bytt `name`, og fjern eller bytt `routes`. Navnet må være et
   annet enn `karmoy-fiskeapp`, ellers publiseres den nye appen over Karmøy-appen.
   Haugalandet-appen har eget navn og ingen `routes` nettopp av den grunn.
2. **Lag D1-databasen.** Under D1 i Cloudflare-panelet, eller med
   `npx wrangler d1 create <navn>`. Lim `database_name` og `database_id` inn under `d1_databases`.
   Id-en er ikke hemmelig og skal stå i repoet.
3. **Koble repoet.** Workers & Pages → Create application → GitHub → velg repoet. Sett
   byggekommandoen til `node scripts/versjon.mjs` og behold `npx wrangler deploy`. Navnet på
   Workeren i panelet må være det samme som `name` i `wrangler.jsonc`, ellers feiler bygget.
4. **Legg inn `ADMIN_NOKKEL`.** Workers & Pages → Workeren → Settings → Variables and Secrets →
   Add → type Secret. Den skal ligge under kjøretidsvariablene, **ikke** under Build → «Build
   variables and secrets» (lærdom fra Karmøy). Velg en lang, tilfeldig tekst. Mellomrom og
   linjeskift foran og bak blir fjernet av Workeren.
5. **Domene.** Ligger domenet i Cloudflare, holder det med
   `"routes": [{ "pattern": "<adresse>", "custom_domain": true }]`; DNS og sertifikat lages ved
   publisering. Uten domene får appen en `workers.dev`-adresse.
6. **Slå av grenbygg.** Settings → Build → Branch control. Ellers feiler «Workers Builds» på hver
   pull request og gir rødt kryss, selv om endringen er riktig.
7. **Sjekk etter første publisering:** `/versjon.json` viser versjonen, `/api/arter` svarer med JSON
   og ikke «Databasen er ikke koblet til» (da er D1 på plass), `/api/admin/venter` svarer 401 uten nøkkel, og
   `/fliser/topo/10/527/301.png` gir et kartbilde (ruta over Karmøy; velg en rute i det nye området).

### Hemmeligheter og nøkler

| Navn | Hvor | Hva | Hemmelig? |
|---|---|---|---|
| `ADMIN_NOKKEL` | Cloudflare: Variables and Secrets. Lokalt: `.dev.vars` (`ADMIN_NOKKEL="…"`, står i `.gitignore`) | Eierens nøkkel til `/godkjenn.html` og `/api/admin/*`. Brukes også som salt i fartsgrensen | **Ja.** Aldri i repoet, i en pull request eller i en chat |
| `ESRI_NØKKEL` | `public/nokler.js` | Flyfoto (privilegiet Basemaps) | Nei, laget for å ligge i nettsider |
| `ESRI_RUTE_NØKKEL` | `public/nokler.js` | Veien til vannet (bare privilegiet Routing), låst til nettstedets adresse | Nei, men låst til domenet |
| `database_id` | `wrangler.jsonc` | Peker på D1-databasen | Nei |

Uten `ADMIN_NOKKEL` virker innmelding, men godkjenningssiden svarer 401 med en melding om at
hemmeligheten mangler.

**Esri-nøklene** lages i ArcGIS Location Platform som «API key credentials» for en «Public
application», med referrer satt til appens adresse.

- Rutenøkkelen håndheves på `Referer`. Karmøys nøkkel virker derfor ikke på et annet domene, og
  heller ikke fra `localhost` (Esri svarer «Invalid Token»).
- Slå av pay-as-you-go, så tjenesten stopper når gratiskvoten (20 000 ruter i måneden) er brukt,
  i stedet for å gi regning.
- Nøklene utløper. Karmøys rutenøkkel utløper **15.03.2027** og flyfotonøkkelen **15.12.2027**. Skriv datoen i sesjonsnotatet.
- Del aldri «Client Secret» fra Esri-portalen.

### Hva Workeren gjør

Alle adressene med grenser og personvern står i
[DESIGN.md, «Serverdelen»](../DESIGN.md#serverdelen-bare-for-det-som-deles-siden-v10306). Kort:

| Del | Fil | Lagring |
|---|---|---|
| Arter, fangstrapporter, varsler, rettinger, turer, toppliste, telling | `worker/index.js` | D1 |
| Kartbilder: `/fliser/<kilde>/<z>/<x>/<y>.png` | `worker/fliser.js` | Hurtigbuffer, 30 eller 365 døgn |
| Vær (`/api/vaer`, 15 min) og flo og fjære (`/api/tidevann`, 6 timer) | `worker/vaer.js` | Hurtigbuffer |

- Appen går rett til kilden når serveren ikke svarer, så vær og flo og fjære virker også uten
  Workeren.
- Esris flyfoto og ruter går **ikke** via Workeren og lagres ikke.
- Gratisplanen har 100 000 Worker-kall per døgn. Hvert kartbilde som ikke ligger på telefonen, er
  ett kall.
- Ingen kontoer, navn eller IP-adresser lagres. Fartsgrensen teller på en hash av IP, dag og
  nøkkelen, og slettes etter to dager.

### Lokalt

`npm run dev` starter `wrangler dev` på port 8787 med en lokal D1. Legg `ADMIN_NOKKEL="test"` i
`.dev.vars` for å prøve godkjenningssiden. `test/worker.spec.mjs` kjører Workeren mot en liten
D1-etterligning på `node:sqlite`, uten Cloudflare.

## 8. Godkjenningssiden

`/godkjenn.html` (`public/godkjenn.html` og `godkjenn.js`) er eierens side. Den følger med koden og
trenger ikke tilpasses utover tittelen.

- Eieren limer inn `ADMIN_NOKKEL` én gang. Den lagres i nettleserens `localStorage`
  (`godkjennNokkel`) og sendes som `Authorization: Bearer …`.
- På iPhone har den installerte appen sitt eget lager. Nøkkelen må legges inn der også, hvis
  eierens egne turer skal deles automatisk fra telefonen.
- Siden viser det som venter: nye arter på et sted, turer, rettinger og kallenavn til topplisten.
  Fangstrapporter av kjente arter og varsler om forhold vises med en gang, uten godkjenning.
- En art godkjennes én gang per sted. Avviste vises aldri. «Skjul igjen» sender en sak tilbake til
  «venter».
- Siden har også tellingen av bruk siste 30 dager.
- Stopper ved 300 saker som venter, slik at køen ikke kan fylles med søppel.

## 9. Erfaringer fra haugalandet-fiskeapp (Bokn)

[haugalandet-fiskeapp](https://github.com/hallgeiro/haugalandet-fiskeapp) er det eneste forsøket på
første forsøk på gjenbruk (lest 2026-12-21, commit `de0f1ed`). Den er lagt på hylla; Bokn er
bygget på nytt i denne appen (v1.0.555), med Kartverket som hovedkilde og uten selgerens navn og
telefonnummer. Den ble laget ved å kopiere Karmøy-appen og
legge Bokn til ved siden av, ikke ved å bytte ut Karmøy.

- **Flere kommuner i samme app:** `EKSTRA_KOMMUNER` i `scripts/hent-vann.mjs` har én oppføring per
  kommune med kommunenummer, `godkjente`, `forbud` og `favoritter`. `ferskvann` har fått kolonnen
  `kommune`. Den måtte legges **sist** i INSERT, fordi `3d.js` leser de første kolonnene etter
  posisjon.
- **Kommune uten fiskekart:** alle vann ble gule. «Ukjent» ble byttet med «Kontakt grunneier» i
  hele appen. Soneknappen og lenken til Karmøys fiskekart vises ikke for Bokn.
- **Svaret fra kommunen ble kilden:** ett vann med fiskekort fikk «sonen» Bokn og et kjøpested av
  typen `kontakt`, drikkevannskilden fikk `forbud_drikkevann`. Kilden står som «Bokn kommune,
  desember 2026».
- **Kilder som ble vurdert og ikke brukt som status:** finnfisk, pelgo, mittfiske, krokivannet,
  inatur og forumtråder. Oversikten står i `plans/kommuner.md` i det repoet og er verdt å lese før
  man leter etter kilder for en ny kommune. Forumtips vises som beskrivelse med år og lenke, ikke
  som status.
- **Arter:** GBIF-koblingen ga arter i 9 av 36 vann. Pelgo viser 23, trolig fordi de bruker
  omrissene fra NVE. NVEs innsjødatabase (NLOD) kan gi omriss og bedre kobling; det er ikke prøvd.
- **Kopien er gammel:** den er fra v1.0.150 og mangler alt som er kommet siden: serverdelen,
  sjøfiske, turer, topper, turliste, gåtur og mellomlagring av kartbilder. Den har heller ikke
  `worker/`. Å hente inn dette er et eget arbeid.
- **Ikke publisert:** eieren må koble repoet til en ny Worker (avsnitt 7), og Esri-rutenøkkelen
  virker ikke på et nytt domene.

## 10. Rekkefølge: legg til en kommune i Tur og Fisk

Slik ble Bokn lagt til. `<id>` er små bokstaver uten æøå (`tysvaer`), og står alt i `KOMMUNER` i
`public/kommuner.js`.

1. **Kilden først.** Finn ut hva kommunen (eller grunneierlag, jeger- og fiskerforening) sier om
   fiskekort, forbud og fritt fiske. Oversikten over kilder for Haugalandet står i dokumentet
   «Fiskekort på Haugalandet» (lenket fra `plans/README.md`). Søketreff må sjekkes før de føres inn.
2. **`public/kommuner/<id>.js`:** kopier `bokn.js` (kommune uten soner) eller `karmoy.js` (med
   soner). Fyll ut navn, kommunenummer, kartområde, startutsnitt, sentrum og `IMPORT_BOKS`. Uten
   kilde: `SONER = []`, `STANDARD_STATUS = "ukjent_grunneier"`, `SJØFISKE = false`,
   `STIKART_WMS = null`.
3. **`scripts/kommuner/<id>.mjs`:** `GODKJENTE_VANN` og `FORBUDSVANN` fra kilden, eller tomme lister. Vann der kildene er uklare, legges i `USIKRE_VANN` (oransje).
4. **Hent dataene:**
   `npm run vann:hent -- --kommune <id> --kilde ssr`, `npm run tur:hent -- --kommune <id>`,
   `npm run topp:hent -- --kommune <id>`. Les lista skriptet skriver ut over vann som ikke ble
   funnet. Lag `public/data/<id>/turforslag.json` som tom liste (kopier Bokns).
   Flere vann i kommunen har ofte samme navn (Sveio har fem Mørkavatnet): oppgi alltid `punkt` fra
   første kjøring, og les av kildens kart hvilket vann som menes. Sier ikke kilden hvilket, la begge
   stå som «kontakt grunneier» med kildens ord i `BESKRIVELSER`. Et vann på grensa (Vigdarvatnet)
   kommer med i begge kommunene. Har kommunen ikke
   sjøfiske, trengs ingen `sjofiske.json`.
5. **Slå kommunen på:** `klar: true` og `værpunkt` i `KOMMUNER` i `public/kommuner.js`. Kjør
   `npm run sok:lag` (søkeregisteret; må kjøres etter at `klar` er satt). Legg
   `/kommuner/<id>.js` i `SHELL_FILES` i `public/sw.js` (og øk `VERSION` der), og `<id>` i `FILER`
   i `test/kommune.spec.mjs`.
6. **Kildene:** en linje i kildetabellen i `DESIGN.md`; `KILDE_FISKEKORT` i kommunefila vises i
   «© Kilder».
   Inatur-sidene (`inatur.no/fiske/<id>`) kan leses herfra og har ofte mer enn teksten: korttyper
   og priser ligger i sidens data, vedlegg (oversiktskart som PDF) under «Fiskeregler», og et
   kartbilde med merker på `s3.eu-north-1.amazonaws.com/geodata-hosting-inatur-prod-files/mapexport/<id>.jpg`.
   Kontaktpersonen på Inatur er ofte en privatperson og tas ikke med.
7. **Test:** `npx vitest run` og `npx playwright test --trace off`. Se kommunen i nettleseren på
   390 px og bred skjerm, i lyst tema, uten feil i konsollen: velg den med knappen i tittelen, åpne
   et vann av hver status, «Regler & kort», tegnforklaringen og turlista.
8. Pull request som vanlig. `sjekk-publisert.mjs` sjekker etterpå at `seed.sql` for hver klar
   kommune svarer.

**Erfaringer fra Vindafjord, Etne og Tysvær (v1.0.593):**

- Kommunenes nettsider kan være sperret i nettverket til Claude. Be om tilgang til akkurat de
  vertene (`update_environment`), og før bare inn det som er lest på selve siden. Søketreff kan
  avvike: Vindafjords side hadde ett vann til med fritt fiske, og Stokkadalsvatnet var fritt bare
  fra én eiendom.
- **Fritt fiske i enkeltvann:** `FRITT_VANN` i `scripts/kommuner/<id>.mjs` (`{ navn, punkt }`), og
  `TEKST.frittTittel` og `frittTekst` i kommunefila. `STANDARD_STATUS` kan da fortsatt være
  `ukjent_grunneier`.
- **Flere selgere i en kommune uten soner:** én «sone» per vann eller vassdrag, med hvert sitt
  kjøpested. `TEKST.fiskekortMerke` og `salgInnledning` er felles for kommunen, så hold dem
  allmenne. Er selgeren en privatperson, lag et kjøpested av typen `kontakt` med pris i `sted` og
  `lenke` til kommunens side.
- Flere vann kan hete det samme (tre Holmavatnet i Vindafjord). `BESKRIVELSER` går på navn og
  treffer alle; skriv da `beskrivelse` på oppføringen i `GODKJENTE_VANN`, som går på punkt.
- Navn staves ulikt: kommunens Øklandsvatnet og Longåsdalsvatnet heter Auklandsvatnet og
  Langåsdalsvatnet i SSR. Kartlenkene på kommunens side ga punktene.
- Fiskekort på Inatur: kjøpested av typen `nett` med `lenke`, laget i `GRUNNEIERLAG`, og
  `TEKST.fiskekortMerke` (standardteksten «Godkjent fiskevann · Sone …» er Karmøys). Inatur oppgir
  ofte en privatperson som kontakt; ta ikke med navn, telefon eller e-post.
- Sett ikke `arter` eller `adkomst` på et vann i `scripts/kommuner/<id>.mjs` når kilden ikke er et fiskekart: appen
  viser dem som «Fiskekartet» og «Fra kommunens fiskekart». Skriv det i `BESKRIVELSER`.
- Et vann på kommunegrensa står i SSR bare under noen av kommunene (Vigdarvatnet: Sveio og
  Haugesund, ikke Tysvær). Nevn det i «Regler & kort» i stedet for å lage et punkt for hånd.
- `KART_OMRÅDE` må ha plass rundt kommunen, ellers skyver grensa kartet til siden på bred skjerm
  (Etne og Vindafjord går til 7,8° øst). `SERVER_FLIS_OMRÅDE` må romme det, og `SERVER_TUR_OMRÅDE`
  og `SERVER_TIDEVANN_OMRÅDE` må romme `IMPORT_BOKS` (Etne går nord for 60°).
- `test/sjekk-publisert.spec.mjs` og velgertesten i `e2e/kommune.e2e.mjs` leser nå lista over klare
  kommuner selv, så de trenger ingen endring for en ny kommune.

Flere kommuner kan lages samtidig i hver sin gren: de rører bare sine egne filer, pluss én linje
hver i `kommuner.js`, `sw.js` og `test/kommune.spec.mjs`.

En **helt ny app** (eget repo og domene): kopier repoet, bytt `name` i `wrangler.jsonc` og fjern
`routes` **først**, så den nye appen ikke kan publiseres over denne. Sett `APP_NAVN`, `APP_ADRESSE`
og `KOMMUNER` i `kommuner.js`, følg stegene over, og sett opp Cloudflare etter avsnitt 7.

## 11. Videre: det som gjenstår

Den ene lista står i [../plans/README.md](../plans/README.md). Det som gjelder flere kommuner:

- Sjøfiske (`hent-sjofiske.py`) er skrevet for Karmøy. Turforslag finnes for Karmøy, Haugesund og Sveio.
- `worker/fliser.js` kjenner bare Karmøys stikart.
- `CHECK (sone IN (…))` i `egne_soner` (`public/skjema.js`) har Karmøys soner; kommuner uten soner
  har `SONEMERKING = false`, så det merkes ikke.
- Loggen er felles for alle kommunene og knyttet til vannets id (`s<tall>` fra SSR er unik i hele
  landet). Fangster fra en annen kommune enn den valgte vises i «Min logg» med vannets navn, men
  ikke på kartet. Ikke prøvd på en ekte telefon.
