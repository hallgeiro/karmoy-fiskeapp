# Prosjektkontekst for Claude

**Tur og Fisk** (før: Karmøy Fiskevann) er en kart-app (PWA) for ferskvannsfiske og turer på
Haugalandet. Brukeren velger kommune i appen, og bare den valgte kommunens data lastes. Klare
kommuner: Karmøy og Bokn.
Alt kjører i nettleseren: Leaflet-kart, SQLite WASM i OPFS i en egen Web Worker,
service worker for offline. Cloudflare serverer statiske filer fra `public/`, og en liten
Worker (`worker/index.js`, D1) tar bare imot arter og turer brukeren velger å dele; eieren
godkjenner dem på `/godkjenn.html`. Brukerens fangster, bilder og erfaringer ligger bare på
brukerens enhet.

- Status, hva som venter, lærdom og oppstartsprompt: [docs/sesjonsnotat.md](docs/sesjonsnotat.md). **Les først.**
- Arkitektur, valg og kilder: [DESIGN.md](DESIGN.md). Les den før større endringer.
- Hva appen er og hvordan man prøver den: [README.md](README.md).
- Gjenbruk i en annen kommune: [docs/ny-kommune.md](docs/ny-kommune.md). Alt som er laget for
  en kommune (navn, kommunenummer, områder, soner, kjøpesteder, lenker, tekster), står i
  `public/kommuner/<id>.js`, og det som er felles (appens navn og adresse, lista over kommunene),
  i `public/kommuner.js`. Resten av koden importerer fra `public/kommune.js`, som laster fila til
  den valgte kommunen. **Ny kommunespesifikk verdi → legg den i `kommuner/<id>.js` for alle
  kommunene og eksporter den videre i `kommune.js`**, ikke som konstant i fila der den brukes,
  og før den inn i tabellen i veiledningen (avsnitt 6). Vannlistene står i `scripts/kommuner/<id>.mjs`
  og datafilene i `public/data/<id>/`. Ny datakilde eller hemmelighet: avsnitt 4 og 7.
- Endringer: [CHANGELOG.md](CHANGELOG.md).
- Planlagte forbedringer og alt som gjenstår: [plans/README.md](plans/README.md) – den ene lista, med
  lenker til én fil per plan (statuslinje øverst).
- Live: <https://turogfisk.no>. Den gamle adressen <https://karmoyfiske.hallgeirolsen.com> sender rett videre dit
  (`public/flyttet.js`, eieren 2026-12-22) og skal fortsatt være koblet til ([docs/domene.md](docs/domene.md)).
- Språk i appen, kodekommentarer og dokumentasjon: norsk bokmål.

## Kommandoer

```bash
npm ci                 # installer
npm run dev            # lokal server på http://localhost:8787 (skriver versjon.json først)
npm test               # vitest – tester for logikken (importskript, huggtabell, vann, rute …)
npm run test:nettleser # Playwright – appen og 3D i Chromium, mobil og bred skjerm (e2e/)
npm run vann:hent      # hent vann (Overpass → SSR) og arter (GBIF) → public/data/<kommune>/seed.sql
npm run sjo:hent       # sjøfiskeplassene fra kommunens fiskekart (Python, pdfplumber) → public/data/karmoy/sjofiske.json
npm run tur:hent       # turstiene fra Kartverkets turrutebase (WFS) → public/data/<kommune>/turer.json
npm run topp:hent      # toppene fra Kartverkets stedsnavn og høydedata → public/data/<kommune>/topper.json
npm run friluft:hent   # friluftsområdene fra Friluftsrådet Vest (kommunene med FRILUFT_SIDE) → public/data/<kommune>/friluft.json
npm run kommunetur:hent # kommunens turer (Vindafjord): fakta fra kommunens side, traseen lest ut av turkartet (Python) → public/data/vindafjord/kommuneturer.json
npm run skalldyr:hent  # områdene for krabbe og hummer og hummerfredningen fra Fiskeridirektoratet, felles for alle kommunene (før hver 1. oktober) → public/data/skalldyr.json
npm run sok:lag        # søkeregisteret for hver klar kommune (etter vann:hent og topp:hent) → public/data/<kommune>/sok.json
npm run turforslag:regn # turforslagene (lista i scripts/kommuner/<id>.mjs): stedsnavn (SSR) + gangvei (krever npm run dev) → public/data/<kommune>/turforslag.json
npm run deploy         # publiser til Cloudflare (skriver versjon.json først)
npm run vendor:sqlite  # kopier SQLite WASM fra node_modules til public/vendor/sqlite
npm run vendor:maplibre # kopier MapLibre (3D-prototypen) til public/vendor/maplibre
```

`vann:hent`, `tur:hent`, `topp:hent` og `turforslag:regn` gjelder Karmøy når ikke annet er sagt. En annen kommune:
`npm run vann:hent -- --kommune bokn` (eller miljøvariabelen `KOMMUNE=bokn`).

Ingen byggesteg: filene i `public/` serveres som de er. Biblioteker ligger kopiert
i `public/vendor/` (Leaflet, SQLite WASM, JSZip, MapLibre).

## Dokumentasjon og ærlighet (som i Filmtips og Samler, eieren 2026-12-16)

- **Dokumenter underveis, i samme commit som endringen** (CHANGELOG, plans, DESIGN.md).
- **Oppsummering ved hver pause og slutt på økta:** skriv «Oppsummering <dato>» øverst under
  «Start her neste sesjon» i `docs/sesjonsnotat.md`: hva som er live (med PR-numre), hva som
  venter på eieren (nytt føres i `plans/README.md`, notatet lenker dit), hva som ikke er testet,
  neste steg og lærdom. Hold oppstartsprompten nederst
  i notatet oppdatert. Hold notatet kort: behold de to nyeste oppsummeringene og flytt eldre
  uendret til `docs/arkiv/` (nyeste øverst).
- **Hjelpetekst i appen:** endres noe synlig, oppdater «Regler & kort» eller guiden i Fisketider
  i samme pull request når teksten der blir feil.
- **Skriv aldri at noe er gjort, testet eller dokumentert uten at det er det.** Skriv «virker live»
  først når eieren har bekreftet det, og skill mellom «Bekreftet av eieren» og «Ikke bekreftet» i
  sesjonsnotatet. Si alltid ærlig hva som ikke er testet.

## Regler – når du endrer X, gjør også Y

- **CHANGELOG.md – en oppføring for HVER endring**, skrevet i samme runde som koden.
  Legg den ØVERST i fila:

  ```md
  - **YYYY.MM.DD** (vVERSJON):
    Hva som er endret og, når det betyr noe, hvorfor – skrevet for den som bruker appen.
  ```

  `VERSJON` er versjonen endringen kommer i: `1.0.<antall commits + 1>`
  (`git rev-list --count HEAD` pluss én, siden commiten ikke er laget ennå).
  Flere endringer i samme commit deler overskrift som egne avsnitt. **Les
  dagens dato og commit-tallet når du skriver** – ikke kopier overskriften over.
  Gjenbruk en overskrift bare når både dato og versjon fortsatt stemmer.

- **Vanndata – kjør importen på nytt.** Endrer du fiskevann eller forbud i
  `scripts/kommuner/<id>.mjs`, eller soner og kjøpesteder i
  `public/kommuner/<id>.js`, kjør `npm run vann:hent -- --kommune <id>` og commit
  `public/data/<id>/seed.sql` sammen med endringen. Kjør så `npm run sok:lag` og commit `sok.json`
  (søkeregisteret; `test/sok.spec.mjs` feiler når det ikke stemmer med dataene). Rediger aldri `seed.sql` for hånd.
  Grunneierlag og kjøpesteder står bare i `public/kommuner/<id>.js`; `regler.js` og importen
  leser dem derfra.

- **Brukerdata skal aldri røres av vanndata.** `seed.sql` dropper og lager bare
  `ferskvann`. Lager du en ny brukertabell: legg den som en ny endring i
  `public/skjema.js` og i `BRUKERTABELLER` i `public/db-worker.js`, og ta den med i backup og
  gjenoppretting i `public/backup.js` (eldre backup uten tabellen skal ikke slette
  den). Ny endring i brukerdata skal kalle `merkEndret()` (backup-påminnelsen).

- **Endre en tabell → ny nummerert endring.** Tabellene på enheten står i `public/skjema.js` og
  tabellene i D1 i `worker/skjema.js`, som nummererte endringer. Legg en NY endring nederst
  (`ALTER TABLE …`), og før fingeravtrykket inn i `PUBLISERT` i `test/skjema.spec.mjs`. Endre aldri en
  endring som er publisert: telefonene og D1 har kjørt den og kjører den ikke igjen.

- **Ny fil i appen → offline-lista.** En ny fil under `public/` som appen laster,
  skal inn i `SHELL_FILES` i `public/sw.js`. `test/offline-liste.spec.mjs` følger alt forsiden laster
  (skript, import, workere og `/data/*.json`) og feiler når noe mangler i lista.

- **Ny datakilde eller nytt bibliotek → kildene.** Oppdater «© Kilder»-panelet i
  `public/index.html` og kildetabellen i `DESIGN.md` med lisens. Kopierte
  biblioteker i `public/vendor/` får lisensfil og versjon ved siden av seg.

- **Planer – hold status oppdatert, og bare én liste.** `plans/README.md` er den ene lista over det
  som gjenstår og det som venter på eieren. Når noe er gjort, ta linja bort der og sett statuslinja
  i planfila til `FERDIG (vX.Y.N)`. Nye ideer som ikke gjøres nå, får en linje i `plans/README.md`
  (og en egen planfil når de trenger mer plass). Lag ikke en egen liste i sesjonsnotatet eller i en
  planfil: lenk til `plans/README.md`.

- **Nytt som eieren ikke har bekreftet → «Ting å prøve»** (eieren 2027-01-02). Legg en linje øverst i `TING_Å_PRØVE` i
  `worker/prove.js` i samme pull request, med en ny, fast id og hva eieren skal gjøre på telefonen. Les svarene ved start
  av en økt (`SELECT * FROM prove_svar` i D1 `karmoy-fiskevann-db`): «feil» er oppgaver, «virker» betyr bekreftet.

- **Ny kommune → fem steder.** `public/kommuner/<id>.js`, `scripts/kommuner/<id>.mjs`,
  `public/data/<id>/` (`seed.sql`, `turer.json`, `topper.json`, `turforslag.json`; tom liste der kilden mangler; `sok.json` lages med `npm run sok:lag`), `klar: true` og
  `værpunkt` i `public/kommuner.js`, og kommunefila i `SHELL_FILES` i `public/sw.js` og i `FILER` i
  `test/kommune.spec.mjs`. Framgangsmåten står i [docs/ny-kommune.md](docs/ny-kommune.md), avsnitt 10.

- **Navn og telefonnummer til privatpersoner vises ikke i appen** (eieren 2026-12-22). Selger en
  privatperson fiskekort, viser appen til kommunens servicetorg.

- **Ikke gjett data.** Står det ikke i en kilde (kommunens fiskekart eller
  nettside, Kartverket, GBIF), skal appen si at det ikke er kjent – ikke finne
  på grunneierlag, priser, arter eller lenker. Brukerens egne merkinger skal
  alltid se annerledes ut enn kommunens status.

- **Test i nettleseren før publisering.** Endringer i `public/` testes med
  `npm run dev` og Playwright (Chromium er forhåndsinstallert). Sjekk både
  mobilbredde (390 px) og bred skjerm, og at konsollen er uten feil.

## Arbeidsmåte

Eieren bestemmer, Claude implementerer og sier fra når noe virker feil.
Vis en plan før endringer i mange filer. Ikke skriv om git-historikken.

**Publisering – alltid denne veien.** Eieren har ikke terminal på jobb-PC-en og
publiserer aldri med `npm run deploy`. Foreslå det heller ikke.

1. Arbeid på en gren (aldri rett på `main`). Kjør `npx vitest run` og `npx playwright test --trace off`, test i nettleseren, commit og
   push grenen.
2. Åpne en pull request mot `main`. `gh pr create` virker ikke (GraphQL er blokkert);
   bruk `gh api repos/hallgeiro/karmoy-fiskeapp/pulls -f title=… -f head=… -f base=main -f body=…`.
3. Vent til GitHub-sjekken **«Tester»** er grønn
   (`gh api repos/hallgeiro/karmoy-fiskeapp/commits/<sha>/check-runs`). Testene går i flere jobber
   side om side (enhetstester, og appen og 3D i tre deler på mobil og bred skjerm); samlesjekken heter
   `tester` og kommer til slutt, og det er den som skal ha `conclusion: success`. Rød sjekk = ikke slå
   sammen; rett feilen på grenen.
4. **Sammenslåing (eieren 2026-12-16, alternativ A):** når «Tester» er grønn, slår Claude sammen
   uten å spørre med `gh api -X PUT repos/hallgeiro/karmoy-fiskeapp/pulls/<n>/merge -f merge_method=merge`
   og sier fra med lenke. **Spør først («Skal jeg slå sammen?») og vent på ja** når det har vært
   diskusjon eller usikkerhet rundt løsningen. Rene dokumentasjons-PR-er (`.md`) slås sammen uten
   å spørre. Eieren kan fortsatt trykke «Merge pull request» selv. Claude pusher aldri direkte til
   `main`.
5. Cloudflare Workers Builds publiserer automatisk når `main` endres
   (build: `node scripts/versjon.mjs`, deploy: `npx wrangler deploy`).
6. Etter sammenslåing: GitHub-sjekken **«Publisert og svarer»** på commiten i `main`
   (`.github/workflows/etter-publisering.yml`, `scripts/sjekk-publisert.mjs`) venter til den nye
   versjonen er ute og spør forsiden, serveren og et kartbilde. En spørring som feiler, prøves på nytt
   i inntil to minutter, fordi Cloudflare legger versjonen ut litt etter litt. Grønn = versjonen er
   ute og svarer; rød = se loggen og si fra til eieren. Sjekken ser ikke på det du endret: sjekk en endret fil selv
   på <https://turogfisk.no> med `?sjekk=<tall>` bak adressen for å komme
   rundt hurtigbufring. Byggestatus står i GitHub-sjekken «Workers Builds». Be eieren laste
   appen på nytt (PWA-en må lukkes helt på mobil).

**Parallelle økter:** `.gitattributes` slår sammen `CHANGELOG.md` og `docs/sesjonsnotat.md` med
`merge=union`, så `git merge origin/main` i grenen beholder begge oppføringene uten konflikt. GitHub
kan likevel vise «merge conflicts» på pull requesten; slå da `origin/main` inn i grenen lokalt. Sjekk
rekkefølgen, tomme linjer mellom oppføringene og versjonen i overskriften etterpå.

**Før en ny push til en gren:** sjekk `gh api repos/hallgeiro/karmoy-fiskeapp/pulls/<n> --jq .merged`.
Er pull requesten slått sammen, havner nye commits ikke på `main`: lag en ny gren fra
`origin/main` og en ny pull request.

Versjonsnummeret blir ett høyere enn i CHANGELOG for hver sammenslåing, fordi
sammenslåingen er en egen commit. Det er greit.

## Kodestil (vanlig JavaScript, ES-moduler)

- Del større filer i seksjoner med overskrifter:
  `// ---------- Navn på seksjon ----------`
- JSDoc på eksporterte funksjoner og på ikke-opplagte algoritmer: forklar
  hensikt og forutsetninger, ikke det koden åpenbart gjør.
- Navngitte konstanter i stedet for tall og strenger som står alene i koden
  (`const NETT_TIDSFRIST = 4000;`).
- Tidlig retur framfor dype `if`/ternære uttrykk.
- Navn på norsk der resten av fila er norsk; `æøå` er greit i navn.
- Ingen utkommentert kode – slett den.
- All tekst fra brukeren eller fra data settes inn via `esc()` før den havner i HTML.
