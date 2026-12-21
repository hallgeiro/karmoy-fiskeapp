# Planer og det som gjenstår

**Dette er den ene lista over alt som gjenstår.** Detaljene står i planfilene den lenker til.
Skriv ikke en egen liste et annet sted (sesjonsnotatet, en planfil eller en ny `todo.md`): legg
en linje her og lenk til planen.

Slik holdes den ved like:

- Én fil per planlagt funksjon eller kjent forbedring. Øverst i hver planfil står en statuslinje:
  `> **Status: PLANLAGT | PÅGÅR | FERDIG (vX.Y.N) | DROPPET – dato.** Kort om hvorfor.`
- Når noe er gjort: ta linja bort herfra, sett statuslinja i planfila, før planen inn under
  «Ferdige planer» når hele planen er ferdig, og skriv endringen i [CHANGELOG.md](../CHANGELOG.md).
  Planfila blir liggende som dokumentasjon av valget.
- En ny idé som ikke gjøres nå, får en linje under «Mindre ting» (eller en egen planfil når den
  trenger mer enn et par linjer).
- Bokstavene (B2, F6 …) er de samme som i [gjennomgangen](gjennomgang.md).

Sist gått gjennom: 2026-12-22 (v1.0.517).

## Neste oppgave

- [ ] **S4. Én felles kodebase for Karmøy og Haugalandet, med en `kommune.js` per kommune**
      (eieren 2026-12-21: «Ja»). Starter når trådene som pågår nå, er ferdige.
      **Alle kommunene på Haugalandet skal kunne velges i appen** (eieren 2026-12-22: «Da ønsker jeg
      det. Bruk erfaringene fra karmøy»). Bare dataene for den valgte kommunen lastes, pluss en liten
      liste over kommunene, så appen ikke blir tyngre enn nå. Å vise hele Haugalandet på én gang er
      ikke bestilt; blir det aktuelt, hentes vannene etter hvert som kartet flyttes. Avklart av
      eieren 2026-12-22 («Ja til 1 og 2»): kommunene er Karmøy, Haugesund, Tysvær, Bokn, Vindafjord,
      Sveio, Etne og Utsira, og grunnlaget er Karmøy-appen; Haugalandet-kopien legges på hylla.
      Appen får nytt, felles navn: eieren har registrert domenene `turogfisk.no` og `turogfisk.com`
      hos Domeneshop (2026-12-22). Appen heter «Tur og Fisk» (skrivemåten bekreftet av eieren
      2026-12-22). Navnet skal likevel stå ett sted i koden. Å koble domenet til Cloudflare er
      et steg i oppgaven (eieren må gjøre sin del hos Domeneshop).
      Appen skal fortsatt ligge på Cloudflare, men eieren kan ønske å bytte vertskap senere
      (2026-12-22): domenene blir stående registrert hos Domeneshop, og den felles koden skal ikke
      bindes mer til Cloudflare enn nødvendig. I dag er det Workeren (`worker/`), D1, R2 og
      mellomlagringen av kartbilder som er Cloudflare-spesifikt; appen i `public/` er statiske filer.
      **Ikke avklart:** hvilket av de to domenene som blir hovedadressen, hva som skjer med
      `karmoyfiske.hallgeirolsen.com` (loggen ligger i nettleseren per adresse, så brukere må flytte
      den med backup eller «Flytt til ny telefon»), og kilder eller kontakter for fiskekort og regler
      i de andre kommunene. Haugalandet-appen
      ([haugalandet-fiskeapp](https://github.com/hallgeiro/haugalandet-fiskeapp)) er en kopi fra
      v1.0.150 og mangler alt som kom senere. Det som må til, står i
      [docs/ny-kommune.md](../docs/ny-kommune.md), avsnitt 9 og 11 (HTML-titler, teksten i «Regler & kort», datafiler per kommune, testene).

      **Første nye kommune: Bokn** (eieren 2026-12-22). Dette er gjort for Bokn fra før, i
      Haugalandet-appen (PR 1–6 og 9 der, ikke publisert): 36 vann fra Kartverkets stedsnavn
      (kommune 1145), arter fra GBIF i 9 av dem, forumtips om fiskekort som beskrivelse, og
      kommunens svar på e-post (2026-12-21): fiskekort pålagt i Vatnalandsvatnet (kontakt:
      grunneier, navn og telefon i svaret), fiskeforbud i Torlandsvatnet (drikkevann), favorittvann
      nær vei (Vatnalandsvatnet, Boknabergvatnet, Arsvatnet, Hognalandsvatnet). Resten er «Kontakt
      grunneier». Bokn har ikke sjøfiske, turer, topper eller serverdel ennå. Åpne spørsmål før Bokn
      publiseres: om navnet og telefonnummeret til selgeren kan vises offentlig, og at kommunen
      nevner 46 vann mens Kartverket har navn på 35. Hvordan det ble bygget, står i
      [docs/ny-kommune.md](../docs/ny-kommune.md), avsnitt 9.

## Venter på eieren

Valg og ting bare eieren kan gjøre. Ingenting av dette hindrer annet arbeid.

- [ ] **Lagring i EU for «Flytt til ny telefon»:** eieren lager R2-bøtta
      `karmoy-fiskeapp-overforing-eu` med EU-jurisdiksjon i Cloudflare-dashbordet, så bytter Claude
      bindingen. [Plan](overforing-eu.md).
- [ ] **Synlig «© Kartverket» i versjonslinja:** ja eller nei. [Plan](kartkreditering.md).
- [ ] **Karmøymarsjen som tur:** eieren sa «Vent». Traseen står i [turliste.md](turliste.md), del C.
- [ ] **Velg innsteg selv** (del D i [rutevalg.md](rutevalg.md)): venter på at eieren sier ja.
- [ ] **Mer lagret for bruk uten nett:** eieren valgte 2026-12-16 å la det ligge. [Plan](uten-nett.md).
- [ ] **Åpne pull requester som venter på svar:** 129 (kildeteksten i 3D starter lukket), 123 (notat
      om Google-kart) og 10 (gammel dokumentasjon fra 24.11, kan trolig lukkes).
- [ ] **Slå av grenbygg i Cloudflare** (ikke kode): Workers → karmoy-fiskeapp → Settings → Build →
      Branch control, så «Workers Builds» ikke gir rødt kryss på pull requester.
- [ ] **Cloudflare Web Analytics** legges inn automatisk og hentes ved hver oppstart. Kan slås av i
      Cloudflare hvis det ikke brukes (ikke kode).
- [ ] **Grunneierlag for Avaldsnes og kontaktinfo til grunneierlagene:** kildene oppgir det ikke.
      Legges i `public/kommune.js` hvis eieren skaffer det.
- [ ] **Esri-nøklene utløper 15.12.2027** (flyfoto og ruter) og må fornyes før det. Se `public/nokler.js`.
- [ ] **Haugalandet-appen før publisering:** bekreft at navnet og telefonnummeret til selgeren av
      fiskekort i Vatnalandsvatnet kan vises offentlig. Kommunen nevner 46 vann, appen viser de 35
      som har navn hos Kartverket.

## Planer som pågår eller er planlagt

| Plan | Det som gjenstår |
|---|---|
| [Grensesnitt og hastighet: fem forbedringer](grensesnitt.md) | Punkt 4 (Fisketider viser svaret først) ligger i pull request 160. Punkt 1, 2, 3 og 5 er ferdige (v1.0.508–v1.0.515). |
| [Turliste](turliste.md) | Del C: lag en tur fra en beskrivelse (stedsnavn i rekkefølge). A, B, D og E er ferdige. |
| [Bedre rute til vannet](rutevalg.md) | Del D: velg innsteg selv. Venter på eieren. |
| [Sjøfiske fra land](sjofiske.md) | Tidevann i Fisketider for sjøplassene. Resten er ferdig. |
| [Flytt til ny telefon: lagring i EU](overforing-eu.md) | Alt. Eieren lager bøtta først. |
| [Omriss av vann fra OpenStreetMap](osm-omriss.md) | Koden finnes. Importen må kjøres fra en maskin der Overpass svarer. |
| [Finn grunneier](finn-grunneier.md) | Alt. Trenger nettverkstilgang til Geonorges eiendomstjeneste og riktig lenkeformat til Kartverkets eiendomsoppslag. |
| [Mer lagret for bruk uten nett](uten-nett.md) | Forslag. Eieren lot det ligge. |
| [Kartkreditering synlig på kartet](kartkreditering.md) | Forslag. Eieren har ikke bestemt seg. |

## Fra gjennomgangen av hele appen

Det som er gjort, med versjoner, står i [gjennomgang.md](gjennomgang.md). Dette gjenstår, og kan vente.
S5, B7, F7, T4 og F4 er under arbeid i en annen tråd 2026-12-22 (sesjonsnotatet); sjekk GitHub før du
starter på dem.

**Sikkerhet og server**
- [ ] **B2.** Adressen til overføringen i «Flytt til ny telefon» er ett SHA-256 av koden. Lag den med
      PBKDF2, som nøkkelen.
- [ ] **B5.** `artsmeldinger` slettes aldri, og `/api/turer` sender alle linjene i ett svar.
- [ ] **B6.** Minst fire kall til serveren ved oppstart; tellingen kjører fire databasesetninger.
- [ ] **B7.** `VARSELTYPER`, `RETTINGSFELT` og artslistene står tre steder.
- [ ] **S3.** `worker/index.js` (716 linjer) kan deles etter område.

**Appen**
- [ ] **F4.** 3D leser vannene fra `seed.sql`, ikke fra databasen, så den ser ikke egne soner.
      En funksjonsendring, ikke bare opprydding.
- [ ] **F6.** Tilgjengelighet: `aria-live` på hele infoboksen, lite fokusflytting, nettleserens dialoger.
- [ ] **F7.** Delte turer vises ikke uten nett.
- [ ] **F8.** Oppstarten gjør flere ting etter hverandre som kunne gått samtidig. Databasen startes
      tidligere siden v1.0.510; resten er ikke sett på.
- [ ] **S2.** Kartet og 3D har hver sin tegning av turer, topper, gåtur og ringer (Leaflet og
      MapLibre). Beregningene er felles; tegningen er ulik i de to kartbibliotekene.
- [ ] Sonenavnene står i en `CHECK` i `egne_soner`. Å ta den bort er en ny nummerert endring
      (tabellen må bygges på nytt).

**Tester og drift**
- [ ] **S5.** `typescript` og `vite` brukes ikke direkte, og `npm audit` melder tre alvorlige i
      `wrangler`/`miniflare` (bare utviklingsverktøy). Ligger i pull request 162.
- [ ] **S6.** Minst 100 gamle grener på GitHub.
- [ ] **T3.** Worker-testene kjører mot en etterligning av D1 (ekte SQLite), ikke Miniflare.
- [ ] **T4.** Ingen automatisk sjekk etter publisering.
- [ ] **T5.** Leaflet og JSZip i `public/vendor/` mangler versjonsfil og `vendor:`-skript.
- [ ] `public/vendor/sqlite/index.mjs` er ikke minifisert (657 kB, 180 kB komprimert). Minifisert
      sparer den ca. 90 kB første gang appen åpnes. Krever esbuild i `npm run vendor:sqlite`.
- [ ] `data/seed.sql` sendes ukomprimert (63 kB), fordi Cloudflare ikke komprimerer
      `application/sql`. Kan løses med `_headers` (text/plain); må prøves på den publiserte siden.

## Mindre ting

Bakgrunn og eierens ord står i [mindre.md](mindre.md).

- [ ] **Dupp i Fisketider** som vipper i de beste timene (animasjon nr. 5, eieren sa ja 2026-12-18).
- [ ] **Måke som glir over infoboksen** (animasjon nr. 6), med riktig måkesilhuett.
- [ ] **Grovt flyfoto uten nett** (Sentinel-2 cloudless) som reserve når Esri ikke kan nås. Ikke bestemt.
- [ ] **Strigvatn / Strigvatnet:** to oppføringer ca. 300 m fra hverandre. Sjekk hvilken som er riktig.
- [ ] **Karpe i tidslinjen:** silhuetten blir ca. 16 px. Vurder en minstestørrelse.
- [ ] **Støy i konsollen** fra kartfliser som avbrytes når kartet flyr til et vann.
- [ ] **3D: små streker i horisonten** fra vann-sirkler langt unna.
- **Lyd i 3D:** ikke nå (eieren 2026-12-18). Tas bare opp igjen hvis eieren ber om det.

## Ferdige planer

| Plan | Ferdig |
|---|---|
| [Redigere fangster og erfaringer](rediger-logg.md) | v1.0.37 |
| [«Se i 3D» – prototype](3d-visning.md) | v1.0.81, knapp i infoboksen |
| [Lys fra bebyggelse om natta i 3D](3d-nattlys.md) | v1.0.89, simulerte lysprikker |
| [Fly veien i 3D](3d-fly-veien.md) | v1.0.94; skarp og jevn hele veien og «Fortsett» (v1.0.452); lange ruter (v1.0.467) |
| [Rydding: dele store filer, veien ett sted](rydding.md) | v1.0.278; runde 2 (v1.0.473): `app.js` delt; runde 3 (v1.0.502): `3d.js` delt |
| [Turer og topper: turstier, gåtur A–B, 3D](turer.md) | v1.0.287 |
| [Felles artsmeldinger](felles-artsmeldinger.md) | v1.0.306, med serverdel og eierens godkjenning |
| [Serverdelen videre](serverdel-videre.md) | v1.0.401: A–E, G og H gjort, F droppet |
| [Gjennomgang av hele appen: det som er gjort](gjennomgang.md) | Pågår: det som er gjort, står i fila; resten står over |
