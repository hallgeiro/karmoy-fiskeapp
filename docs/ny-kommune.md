# Sette opp appen for en ny kommune

Denne veiledningen samler det som trengs for å lage en tilsvarende app for en annen kommune:
hva som kan brukes som det er, hva som er laget for Karmøy, hvilke data som må skaffes, skriptene
som lager datafilene, og oppsettet i Cloudflare. Den er skrevet 2026-12-21 ut fra koden i v1.0.388,
og oppdatert samme dag da konfigurasjonen ble samlet i `public/kommune.js`.
Detaljene om hvorfor ting er løst som de er, står i [../DESIGN.md](../DESIGN.md); her står
framgangsmåten.

**Ærlig om status:** oppskriften er ikke prøvd fra start til slutt. Det som er prøvd, er
[haugalandet-fiskeapp](https://github.com/hallgeiro/haugalandet-fiskeapp): en kopi av Karmøy-appen
(v1.0.150) der Bokn er lagt til. Den er ikke publisert, og den har ikke serverdelen, sjøfiske, turer
eller topper. Se [avsnitt 9](#9-erfaringer-fra-haugalandet-fiskeapp-bokn). Alt under er lest ut av
koden og notatene; der noe er usikkert, står det.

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
10. [Rekkefølge: fra tomt repo til publisert app](#10-rekkefølge-fra-tomt-repo-til-publisert-app)
11. [Videre: det som gjenstår for å dele koden](#11-videre-det-som-gjenstår-for-å-dele-koden)

---

## 1. Det korte svaret

- Det kommunespesifikke er samlet i **`public/kommune.js`**: navn, kommunenummer, kartområde,
  værpunkt, soner, kjøpesteder, grunneierlag, lenker og kommunens stikart. Appen, serverdelen og
  dataskriptene leser derfra. Noe står fortsatt andre steder (vannlistene, faste tekster i HTML,
  testene); [avsnitt 6](#6-konfigurasjonen-og-sjekklista) lister det.
- Det meste av koden er likevel uavhengig av kommunen: kartet, 3D, loggen, backup, Fisketider,
  gangvei, serverdelen og testene.
- Det som tar tid i en ny kommune, er ikke koden, men **hvem som har fiskeretten**. På Karmøy
  kommer status, soner, grunneierlag og kjøpesteder fra kommunens tur- og fiskekart. Uten en slik
  kilde får alle vann «Kontakt grunneier», etter regelen «ikke gjett data».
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
| Turforslag | Regnemotoren | Lista over turer er håndplukket for Karmøy |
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
| DNT Haugesund Turistforening, Komoot, eierens liste | Navn og steder i turforslagene | Bare navn og steder brukes; spor kopieres ikke | **Karmøy.** Ny liste |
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

Alle datafilene ligger i `public/data/` og sjekkes inn. Appen leser dem som de er; de redigeres
aldri for hånd.

| Fil | Kommando | Skript | Trenger |
|---|---|---|---|
| `seed.sql` | `npm run vann:hent` | `scripts/hent-vann.mjs` | Nett: SSR, GBIF, eventuelt Overpass |
| `sjofiske.json` | `npm run sjo:hent` | `scripts/hent-sjofiske.py` | Python, kommunens PDF, Kartverkets kart |
| `turer.json` | `npm run tur:hent` | `scripts/hent-turer.mjs` | Nett: WFS og kommuneinfo |
| `topper.json` | `npm run topp:hent` | `scripts/hent-topper.mjs` | Nett: SSR og høydedata |
| `turforslag.json` | `npm run turforslag:regn` | `scripts/regn-turforslag.mjs` | `npm run dev` i et annet vindu, Chromium |

Kjør dem i denne rekkefølgen. Sjøfiskeskriptet leser koordinatene til ferskvannene fra
`hent-vann.mjs`, og turforslagene trenger at appen kjører med de andre filene på plass.

### Vann: `scripts/hent-vann.mjs` → `seed.sql`

Framgangsmåten står i [DESIGN.md, avsnitt 3](../DESIGN.md#3-vanndata--hvordan-seedsql-lages).
Kommunenummer, boks, soner, kjøpesteder og lenker leser skriptet fra `public/kommune.js`.
Vannene står i konfigurasjonen øverst i skriptet:

| Konstant | Innhold | I en ny kommune |
|---|---|---|
| `GODKJENTE_VANN` | 43 vann med nummer, sone, punkt, arter og adkomst | Fra kommunens kilde, eller tom |
| `FORBUDSVANN`, `STANDARD_ADVARSEL` | 15 forbudsvann med årsak | Fra kommunens kilde, eller tom |
| `GBIF_ARTER` | Artene som hentes fra GBIF | Legg til arter som finnes der |

- Med tomme lister får alle vann status `ukjent_grunneier` (gule), og appen virker.
- `--kilde ssr` hopper over Overpass. `--uten-gbif` hopper over arter. `--fra-fil` kjører uten nett
  på et lagret svar.
- Skriptet skriver ut vann i konfigurasjonen som ikke ble funnet, og vann som ble laget fra
  konfigurasjonen. Les den lista: navn staves ofte ulikt i fiskekartet og i SSR.
- SSR har doble oppføringer for samme vann med ulik skrivemåte. Skriptet fjerner de fleste; resten
  må tas ut for hånd (Bokn: «Vatlandsvatnet» midt i Vatnalandsvatnet).

### Sjøfiske: `scripts/hent-sjofiske.py` → `sjofiske.json`

Dette skriptet er **skrevet for én bestemt PDF**: «Tur- og fiskekart for Karmøy kommune». Det leser
tabellen med 96 plasser, finner fiskene og prikkene på kartsiden etter farge og størrelse, regner
PDF-koordinater om til lengde og bredde mot ferskvannene i `hent-vann.mjs`, og retter hver plass
mot kysten i Kartverkets kart. Fargene, prikkbredden og sidetallet står som konstanter øverst.

For en annen kommune kan skriptet ikke brukes som det er. Det som kan gjenbrukes, er filformatet
appen leser, og framgangsmåten hvis kommunen har et tilsvarende kart. Har kommunen ingen liste over
sjøfiskeplasser, lar du `sjofiske.json` være en tom liste eller tar ut valget «Sjøfiske fra land».
Formatet: se en oppføring i `public/data/sjofiske.json` og `public/sjofiske.js`.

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

Lista over turer står i skriptet og er håndplukket for Karmøy, med hjelpepunkter som
`VEA_HOVEDVEI` og `LANGÅKER_HOVEDVEI`. For en ny kommune skrives lista på nytt: navn på turen,
kilde, og stedene i rekkefølge slik de heter i SSR. Skriptet slår opp stedene og regner gangveien i
Chromium mot appen som kjører lokalt. Uten liste lar du fila være tom.

### Andre skript

| Skript | Hva |
|---|---|
| `scripts/versjon.mjs` | Skriver `public/versjon.json` (`1.0.<antall commits>`). Kjøres av `npm run dev`, `npm run deploy` og som byggekommando i Cloudflare |
| `scripts/vendor-sqlite.mjs`, `vendor-maplibre.mjs` | Kopierer bibliotekene til `public/vendor/` etter oppgradering |
| `scripts/sjekk-publisert.mjs` | Sjekker den publiserte appen etter hver sammenslåing (`.github/workflows/etter-publisering.yml`): riktig versjon er ute, og forsiden, serveren og et kartbilde svarer. Adressen og kartpunktet leses fra `public/kommune.js` |
| `scripts/statisk-server.mjs` | Server for nettlesertestene (port 8788), med COOP/COEP |

## 6. Konfigurasjonen og sjekklista

### `public/kommune.js`: det som byttes ett sted

Fila har ingen importer og bare data, så nettleseren, Node (skriptene og testene) og
Cloudflare-Workeren leser den som den er. `test/kommune.spec.mjs` sjekker at delene henger sammen.

| Konstant | Hva | Brukes av |
|---|---|---|
| `APP_NAVN` | Appens navn | Sidetittelen i 3D, backupen |
| `KOMMUNE_NAVN` | Kommunens navn i løpende tekst | Meldinger, værstedet, kartsøk etter butikker, merket «…-kjenner», toppen av `seed.sql` |
| `KOMMUNENR` | Kartverkets kommunenummer | Alle fire dataskript |
| `APP_ADRESSE` | Adressen appen er publisert på | Testen; Esri-rutenøkkelen er låst til den |
| `TIDSSONE` | Tidssonen for klokkeslett | Fisketider (`STED` i `varsel.js`) |
| `KART_OMRÅDE` | Kartets yttergrense | Kartet, 3D, ruter (`KARMØY_OMRÅDE` i `felles.js`) |
| `KART_STARTUTSNITT` | Utsnittet kartet åpner med | `app.js` |
| `KART_SENTRUM` | Midten av kommunen | 3D uten valgt vann |
| `VÆRPUNKT` | Punktet værvarselet gjelder for | `varsel.js` og `worker/vaer.js` |
| `SERVER_TUR_OMRÅDE` | Delte turer må ligge innenfor | `worker/index.js` |
| `SERVER_TIDEVANN_OMRÅDE` | Flo og fjære hentes bare her | `worker/vaer.js` |
| `SERVER_FLIS_OMRÅDE` | Kartbilder mellomlagres bare her | `worker/fliser.js` |
| `IMPORT_BOKS` | Boks for Overpass, GBIF og Turrutebasen | `hent-vann.mjs`, `hent-turer.mjs` |
| `SONER` | Fiskekortsonene | «Merk som sone» i `app.js`, importen |
| `UTSALG`, `SALG_PER_SONE` | Kjøpesteder og Vipps per sone | «Regler & kort» (`regler.js`) og importen (kopieres inn i `seed.sql`) |
| `GRUNNEIERLAG` | Grunneierlaget per sone, `null` der det ikke er oppgitt | `regler.js`, infoboksen |
| `KILDER` | Kommunens fiskekart og sider, kommunekart, UT.no, Komoot, DNT | `regler.js`, `sjofiske.js`, `turer.js`, importen |
| `STIKART_WMS` | Kommunens stikart (adresse og lag), eller `null` | `worker/fliser.js` (`/fliser/turstier`) |

Regler når du endrer fila:

- Områdene i serverdelen skal romme `IMPORT_BOKS`, og `SERVER_FLIS_OMRÅDE` skal romme
  `KART_OMRÅDE`. Testen sier fra hvis de ikke gjør det.
- Endrer du soner eller kjøpesteder, kjør `npm run vann:hent` og sjekk inn `seed.sql`: hvert vann
  har sin egen kopi av kjøpestedene.
- `SONER`, `SALG_PER_SONE` og `GRUNNEIERLAG` skal ha de samme sonene, i samme rekkefølge.
- Setter du `STIKART_WMS` til `null`, må du også ta ut `stiFliser: kommuneTurkartFlis` i
  `public/gatur.js`. Det er ikke prøvd.

### Det som fortsatt står andre steder

Søk etter `Karmøy`, `karmoy`, `1149` og `Kopervik` når du er ferdig; det skal bare stå igjen i
historikk og kommentarer.

**Vann og andre data**

| Hvor | Hva | Hvorfor ikke i `kommune.js` |
|---|---|---|
| `scripts/hent-vann.mjs` | `GODKJENTE_VANN`, `FORBUDSVANN`, `STANDARD_ADVARSEL`, `GBIF_ARTER` | Store lister som bare importen trenger; appen skal ikke laste dem ned |
| `scripts/regn-turforslag.mjs` | Lista over turforslag, med hjelpepunkter | Samme grunn |
| `scripts/hent-sjofiske.py` | Adressen til PDF-en, farger og mål i kartet | Python, og skrevet for akkurat den PDF-en |
| `scripts/hent-topper.mjs` | `HAUG_MAKS` og `TOPP_TYPER` | Et valg om utvalget, ikke om kommunen |

**Faste tekster**

| Hvor | Hva |
|---|---|
| `public/index.html`, `3d.html`, `godkjenn.html`, `404.html` | Tittel, beskrivelse, overskrifter og hele «© Kilder». HTML kan ikke lese en JavaScript-fil |
| `public/manifest.webmanifest`, `public/icons/` | Navn, kortnavn, beskrivelse, ikoner |
| `public/regler.js` | Teksten i `reglerHtml()` («De 4 fiskekortsonene», smittevern) er skrevet for Karmøy |
| `public/app.js` | Eksempelteksten i skjemaet «Merk som sone» |
| `public/infoboks.js` | Tekstene om kommunens fiskekart og grunneierlag |
| `public/sjofiske.js` | `SJØ_ARTER` og minstemål (gjelder sør for 62° N) |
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

- `test/` og `e2e/` bruker Karmøy-vann, Karmøy-koordinater og adressen
  `karmoyfiske.hallgeirolsen.com` (`test/worker.spec.mjs`, `fliser.spec.mjs`, `vaer.spec.mjs`).
  De må oppdateres sammen med dataene; mange vil feile til det er gjort.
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
- Nøklene utløper. Karmøys utløper **15.12.2027**. Skriv datoen i sesjonsnotatet.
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
gjenbruk så langt (lest 2026-12-21, commit `de0f1ed`). Den ble laget ved å kopiere Karmøy-appen og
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

## 10. Rekkefølge: fra tomt repo til publisert app

1. Kopier repoet til et nytt. Bytt `name` i `wrangler.jsonc` og fjern `routes` **først**, så den
   nye appen ikke kan publiseres over Karmøy-appen.
2. Fyll ut `public/kommune.js`: navn, kommunenummer, områder, værpunkt. Tøm `SONER`,
   `SALG_PER_SONE` og `GRUNNEIERLAG`, og sett `STIKART_WMS` til `null` til kilden er avklart.
3. Tøm `GODKJENTE_VANN` og `FORBUDSVANN` i `scripts/hent-vann.mjs`. Kjør
   `npm run vann:hent -- --kilde ssr`. Appen viser nå alle vann som gule.
4. Kjør `npm run tur:hent` og `npm run topp:hent`. Sett `sjofiske.json` og `turforslag.json` til
   tomme lister til de har egne kilder.
5. Bytt de faste tekstene (avsnitt 6, «Det som fortsatt står andre steder»). Oppdater «© Kilder»
   og kildetabellen.
6. Rett testene til de er grønne: `npx vitest run` og `npx playwright test --trace off`.
7. Se appen i nettleseren på 390 px og bred skjerm, i lyst tema, uten feil i konsollen.
8. Legg inn det kommunen har oppgitt: godkjente vann, forbud, soner og kjøpesteder, med kilde.
9. Sett opp Cloudflare (avsnitt 7) og publiser. Sjekk adressene i steg 7 der.
10. Lag Esri-nøkler for det nye domenet, hvis flyfoto og ruter skal med.
11. Legg til sjøfiske, stikart og turforslag når det finnes kilder.

## 11. Videre: det som gjenstår for å dele koden

`public/kommune.js` gjør at en ny kommune er én fil å fylle ut, pluss datafilene og tekstene i
avsnitt 6. Det er fortsatt **en kopi av repoet** per kommune. Haugalandet-appen viser prisen: den
er over 230 versjoner bak.

Det som gjenstår før to kommuner kan dele samme kode, er ikke gjort og ikke bestemt:

- Titler og «© Kilder» i HTML-filene og manifestet må lages fra konfigurasjonen (et lite byggesteg,
  eller at appen setter dem ved oppstart).
- Teksten i «Regler & kort» må deles i det som gjelder overalt, og det kommunen har oppgitt.
- Vannlistene, turforslagene og datafilene må ligge i en egen mappe per kommune.
- Testene må skille mellom logikk (felles) og Karmøy-data.
- Tomme soner og manglende stikart må prøves; i dag er bare Karmøys verdier testet.
