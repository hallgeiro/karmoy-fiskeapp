# Gjennomgang av hele appen: det som gjenstår

> **Status: PÅGÅR – 2026-12-21.** Eieren ba om en gjennomgang av frontend, backend og struktur og
> valgte de tre første rådene («Ta de tre oppgavene du foreslår først»), og samme kveld B1, F1,
> B4+F3, F2 og F5 (alle gjort). Resten venter på at eieren velger.

Hele gjennomgangen med begrunnelser står i dokumentet «Gjennomgang av Karmøy Fiskevann: hva bør
forbedres» (<https://claude.ai/artifact/BKSXTbQ66HiH6NyAmAwpoW>, eierens konto). Denne fila er
gjøremålslista. Bokstavene er de samme som i dokumentet.

## Gjort

- [x] **T2. «Tester» i jobber side om side** (v1.0.469 og v1.0.471, PR 146 og 147). Fra 17–20
      minutter til 9,5 med fire nettleserjobber; 3D ble så delt i to jobber per skjermstørrelse.
- [x] **T1. Tester for backup, gjenoppretting og «Flytt til ny telefon» med hele loggen**
      (v1.0.471, PR 147, `e2e/backup.e2e.mjs`). Ingen feil funnet i appen.
- [x] **S1. `app.js` delt** (v1.0.473): `turkart.js`, `egentur.js`, `toppkart.js`, `flytt.js`.
- [x] **S1. `3d.js` delt** (v1.0.502): 1 502 → 487 linjer, seks nye filer `3d-*.js`. Se [rydding.md](rydding.md), runde 3.
      1 985 → 1 105 linjer. Se [rydding.md](rydding.md), runde 2.
- [x] **B1. Opplastingen til «Flytt til ny telefon» går som en strøm rett til R2** (v1.0.475).
      Grensen står på 95 MB (Workers tar ikke imot mer), appen stopper en for stor logg før den
      sendes, og tidsfristen vokser med størrelsen. Prøvd med 90 MB mot Miniflare.
- [x] **F1. Kartbildene ryddes høyst en gang i minuttet** (v1.0.479, `ryddVedBehov` i `sw.js`).
      Å liste 1 500 bilder tok om lag 18 ms i Chromium på PC, mot 1 ms for å lagre ett. Virkningen
      på 3D og «Fly veien» på telefon er ikke målt.
- [x] **B4 + F3. Nummererte endringer av databasene** (v1.0.483, `public/skjema.js` og
      `worker/skjema.js`, `test/skjema.spec.mjs`). Bare mekanismen: endring 1 er tabellene som de
      var. Sonenavnene står fortsatt i en `CHECK` i `egne_soner`; å ta den bort er nå en vanlig
      nummerert endring (tabellen må bygges på nytt), men er ikke gjort.
- [x] **F2. Test som feiler når en fil mangler i `SHELL_FILES`** (v1.0.485,
      `test/offline-liste.spec.mjs`). Fant `data/turforslag.json`, som er lagt inn. 3D-siden er
      ikke med i lista (den lagres når den åpnes) og følges ikke av testen.
- [x] **F5. Felles feilfanger** (v1.0.487, `public/feilfanger.js`): melding til brukeren, og
      tellingen «feil» med filnavnet på statistikksiden. Feil i databasens worker og i service
      workeren fanges ikke (de har egne kontekster).
- [x] **B3. Godkjenningssiden** (v1.0.497): 20 feil nøkler per IP per døgn, så stopp (429) også med
      riktig nøkkel; Content-Security-Policy, `X-Frame-Options` og `Referrer-Policy` for `/godkjenn`
      og `X-Content-Type-Options` for alt i `public/_headers`. Testserveren leser nå `_headers`.
- [x] **B8. Adresser som ikke finnes, gir `public/404.html` med status 404** (v1.0.499,
      `not_found_handling: 404-page`). Testserveren gjør det samme.
- [x] **B9. Eieren ser tallet på det som venter** (v1.0.504): knapp i kartet på enheten med nøkkelen, `GET /api/admin/venter-antall`. Ingen varsling utenfor appen (e-post eller push) er laget.
- [x] **D1. Sesjonsnotatet kortet ned** (v1.0.506): 1 058 → rundt 130 linjer. De to nyeste
      oppsummeringene står igjen; resten ligger uendret i `docs/arkiv/sesjonsnotat-2026-12.md`.
- [x] **S5. Utviklingsverktøyene oppdatert** (v1.0.517): `wrangler` 4.176 (`npm audit` melder ingen
      sårbarheter), `typescript` fjernet. `vite` står igjen fordi vitest krever den.

## Gjenstår, i anbefalt rekkefølge

Ingenting her nå. Det som står under «Kan vente», venter på at eieren velger.

## Kan vente

- [ ] B2. Adressen til overføringen er ett SHA-256 av koden; lag den med PBKDF2 som nøkkelen.
- [ ] B5. `artsmeldinger` slettes aldri; `/api/turer` sender alle linjene i ett svar.
- [ ] B6. Minst fire kall til serveren ved oppstart; tellingen kjører fire databasesetninger.
- [ ] B7. `VARSELTYPER`, `RETTINGSFELT` og artslistene står tre steder.
- [ ] F4. 3D leser vannene fra `seed.sql`, ikke fra databasen (står også i [todo.md](todo.md)).
- [ ] F6. Tilgjengelighet: `aria-live` på hele infoboksen, lite fokusflytting, nettleserens dialoger.
- [ ] F7. Delte turer vises ikke uten nett.
- [ ] F8. Oppstarten gjør flere ting etter hverandre som kunne gått samtidig.
- [ ] S2. Kartet og 3D har hver sin tegning av turer, topper, gåtur og ringer (Leaflet og MapLibre). Beregningene er felles fra før (`turer.js`, `topper.js`, `gatur.js`, `ringer.js`); spørringen om besøkte topper ble felles i v1.0.502. Det som står igjen, er selve tegningen, og den er ulik i de to kartbibliotekene.
- [ ] S3. `worker/index.js` (716 linjer) kan deles etter område.
- [ ] S4. Valg for eieren: én kodebase for flere kommuner, eller la Haugalandet-appen ligge.
- [ ] S6. Minst 100 gamle grener på GitHub; PR 10 åpen siden 24.11.
- [ ] T3. Worker-testene kjører mot en etterligning av D1 (ekte SQLite), ikke Miniflare.
- [ ] T4. Ingen automatisk sjekk etter publisering.
- [ ] T5. Leaflet og JSZip i `public/vendor/` mangler versjonsfil og `vendor:`-skript.
- [ ] D2. DESIGN.md manglet fire filer (rettet i v1.0.473). D3. Tre lister over det som gjenstår.
