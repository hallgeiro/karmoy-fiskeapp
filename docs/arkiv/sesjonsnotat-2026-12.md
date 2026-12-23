# Sesjonsnotat – arkiv, desember 2026

Eldre oppsummeringer, flyttet hit fra [../sesjonsnotat.md](../sesjonsnotat.md) 2026-12-21 (da var
notatet over 1 000 linjer). Teksten er uendret bortsett fra lenkene og at overskriftene ikke lenger
sier «Start her neste sesjon». Nyeste øverst. Tabellen «Status nå» nederst ble sist oppdatert ved
v1.0.154; se [../../CHANGELOG.md](../../CHANGELOG.md) for det som er kommet etterpå.

## Fra de parallelle trådene 2026-12-22 og 23 (flyttet hit 2026-12-23)

Avsnittene trådene skrev i sesjonsnotatet kvelden 22.12, uendret bortsett fra lenkene. Sammendraget står i
«Oppsummering 2026-12-23» i [../sesjonsnotat.md](../sesjonsnotat.md).

### Fra en parallell tråd 2026-12-23: navn rundt turer og topper og langs flyturen i 3D

Laget i tråden «Vis navn langs turer og topper» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (v1.0.694; om den er live: se GitHub):** eieren skrev «turer og topper bør også vise navn slik
  som når vann er valgt (og de nærmeste når vi flyr rundt) når ruter flys bør navn på ting vises langs
  flyturen». Ny fil `public/3d-navn.js` styrer alle navnelappene i 3D (nabolappene for vann flyttet dit
  fra `3d.js`). Topp: nærmeste vann og topper. Tur: turens navn midt på, turens punkter og det som
  ligger innen 800 m. «Fly veien/turen»: lappene regnes ut for hvert punkt på veien (150 m), høyst 6,
  innen 1200 m (600 m når kameraet flyr nært), og det som sto før, kommer tilbake når flyturen stopper.
  Toppene med lapp får prikken sin i kartet selv om tillegget «topper» er av.
- **Testet:** `npx vitest run`, 3D-testene i Playwright (topp, tur, turforslag med «Fly turen») på
  mobil og bred skjerm, og bilder med ekte kartbilder (`npx wrangler dev --local`) på 390 px i lyst tema
  (`navnelapper/` i prosjektmappa). **Ikke testet:** telefon, andre kommuner enn Karmøy, lange
  flyturer med mange vann langs veien (om lappene blir for mange eller hakker). **Ikke bekreftet av eieren.**
- **Lærdom:** lappene er HTML-markører som kartet flytter i hvert bilde; regn dem ikke ut i hvert bilde,
  og la lapper som fortsatt gjelder, stå (ellers blinker de).

### Fra en parallell tråd 2026-12-22: blått vann i flyfotoet og i 3D

Laget i tråden «Gjør vannet i 3D realistisk» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (v1.0.681; om den er live: se GitHub):** eieren skrev «Er det mulig å ha realistiske effekter
  i vann, i dag er det sort fra flyfoto» og «Ikke bare i 3d men også på flyfoto». Flyfotoet får farget
  vannflate før det vises (`public/vannflate.js`): vannet finnes i Kartverkets kart (fargene, som for
  nattlyset), fargen legges på med «screen» så alt som er lysere enn den, står igjen, og tre
  bølgemønstre ligger fast i terrenget. I 3D skjer det i flyfoto-protokollen (`public/3d-fliser.js`),
  så bildene «Fly veien» henter på forhånd, er ferdige; i kartet i et eget Leaflet-lag
  (`public/flyfotolag.js`). Kartet har ikke flere lag å tegne enn før.
- **Mørkere (v1.0.683; om den er live: se GitHub):** eieren så bildene, skrev «Slå sammen» (PR 195) og
  så «Litt mørkere blå». `DYP_FARGE` og `GRUNN_FARGE` i `public/vannflate.js` er gjort mørkere.
- **Testet:** enhetstester (`test/vannflate.spec.mjs`) og en nettlesertest for flyfotokartet (blått der
  kartet har vann, urørt over land) på mobilbredde og bred skjerm. Sett på med ekte kartbilder
  (`npx wrangler dev --local`) på mobilbredde: Hemnesmoloen og Nedre Buadalsvatnet i 3D og i kartet,
  3D på bred skjerm, og «Fly turen» langs Åkrasanden–Stavasanden (like mange bilder på 40 s som før,
  målt uten skjermkort). **Ikke testet:** telefon, natt og regn i 3D med ekte bilder, de andre
  kommunene. **Ikke bekreftet av eieren.**
- **Lærdom:** `ImageBitmap.width` er 0 etter `close()`; les størrelsen først. Skrift i kartet (stedsnavn,
  dybdetall) er hull i vannet og må tettes, men bare der pikslene kan være skrift: en ren «tetting»
  malte også holmer blå, og kanten rundt navn som står på land, ble til vann. Fjæra har egen farge i
  kartet (ca. 214,231,231). Vannet i en kartrute koster rundt 10 ms å finne (målt her), én gang per
  kartrute.

### Fra en parallell tråd 2026-12-23: ryddigere utseende, 13 forbedringer

Laget i tråden «Foreslå designforbedringer i appen» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (om det er live: se GitHub):** eieren ba om forslag til kosmetiske forbedringer og skrev
  «Ta alle i rekkefølge» om de 13 (v1.0.692). Hva hvert punkt ble til, står i
  [../plans/design.md](../../plans/design.md) og i CHANGELOG.
- **Testet:** `npx vitest run` og `npx playwright test --trace off` (appen og 3D). Ny nettlesertest for
  fiskepanelet, tom logg og sonene i reglene. Sett på i Chromium på 390 px i lyst og mørkt tema og på
  1280 px, med før-og-etter-bilder i prosjektmappa (`designforslag/`).
- **Ikke testet:** ikke prøvd på en ekte telefon. Bare Karmøy er sett på; de andre kommunene er dekket
  av testene, ikke av bilder. Strekikonene i årsoppsummeringen og i 3D (været, fangstene) er ikke sett
  på i bilder.
- **Lærdom:** bruk `--tekst-*`, `--radius-*`, `--knapp-kant` og `--trykk-min` i `style.css` og
  `ikon()` fra `public/ikoner.js` i ny kode, ikke egne tall og emoji (DESIGN.md, «Utseende»). En knapp
  inne i en setning skal ikke ha `--trykk-min`: da blir linja høy.

### Fra en parallell tråd 2026-12-22: vannliste, toppliste, og fisk og kart har byttet plass

Laget i tråden «Lag liste over vann per kommune» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (om det er live: se GitHub):** eieren skrev «Ikonene på høyre side. Fisk og kart bør bytte
  plass» (v1.0.675, PR #192, slått sammen) og «Vi burde hatt en listevisning av vann per kommune som vi
  har turer», «Bruk nedtrekk for at det ikke skal bli for mye info om gangen», «Karmøy kan få samme
  inndeling som fiskekortsonene» og «Men ikke kall det fiskekort sone, si vest, øst, nord og fastland»
  (v1.0.677). Vannlista åpnes med «Velg vann fra liste» i fiskepanelet (`public/vannliste.js`).
  Karmøy deles i Vest, Øst, Nord og Fastlandet (`LANDSDELER` i `public/kommuner/karmoy.js`); de andre
  kommunene grupperes etter fiskerett. Søk på navn eller art, og «Lukk» på et vann går tilbake til lista.
- **Testet:** `npx vitest run`, og `npx playwright test --trace off` for appen (3D-delen er ikke rørt
  og ble kjørt for byttet av knappene). Ny enhetstest (`test/vannliste.spec.mjs`) og nettlesertest
  på mobilbredde og bred skjerm. Sett på i Chromium i lyst tema: Karmøy og Vindafjord på mobilbredde,
  Karmøy på bred skjerm. Bilder i prosjektfilene (`vannliste/`, `knapperad/`). **Ikke testet:** telefon.
  **Ikke bekreftet av eieren:** grensene mellom landsdelene for vannene uten fiskekort.
- **Lærdom:** på mobilbredde ligger fiskeknappen (nå tredje i raden) under en åpen infoboks eller logg;
  nettlesertester må lukke panelet før de trykker på den. Vannene uten fiskekort har ingen sone i
  dataene, så landsdelen regnes fra posisjonen; «nærmeste godkjente fiskevann» ga feil ved Torvastad
  (havnet på fastlandet) og ved Kopervik, derfor faste grenser. `toContainText` i Playwright leser også
  skjult tekst; bruk `toBeHidden` på elementet.
- **Topplista (v1.0.679; om den er live: se GitHub):** eieren skrev «En liste over topper i hver
  kommune, bør vi ta med det?» og sa ja til forslaget: navngitte topper med høyde, de med tur øverst.
  «Velg topp fra liste» i turlista (`public/toppliste.js`): «Topper med tur» først, så landsdelene på
  Karmøy eller høydegrupper i de andre kommunene. Infoboksen for en topp har fått «Tur hit».
  **Testet:** enhetstester (`test/toppliste.spec.mjs`) og nettlesertester på mobilbredde og bred skjerm
  (Vindafjord og Karmøy); sett på i Chromium i lyst tema i Vindafjord, Karmøy og Haugesund (bilder i
  `toppliste/`). **Ikke testet:** telefon, og hver enkelt kobling mellom topp og tur (33 i Vindafjord,
  11 i Haugesund, 1 på Karmøy) er ikke sett over én for én. **Ikke bekreftet av eieren.**

### Fra en parallell tråd 2026-12-22: turene fra Vindafjord kommunes turkart

Laget i tråden «Legg inn turene fra Vindafjords turkart» (derfor ikke en full oppsummering, og
ingenting er flyttet til arkivet her).

- **Gjort (v1.0.671):** turlista i Vindafjord har «Turer fra Vindafjord kommune» med én nedtrekk per
  bygd (eieren: «samme inndeling som dem med nedtrekk»). 72 av kommunens 125 turer er med. Dataene
  lages av `scripts/hent-kommuneturer.py` (`npm run kommunetur:hent`) og ligger i
  `public/data/vindafjord/kommuneturer.json`; bryteren er `KOMMUNETURER` i kommunefila.
- **Lærdom:** turkartet på kommunekart.com er bare bilder (Norkart GISLINE WMS, `GetFeatureInfo` svarer
  tomt), så stiene måtte leses ut av pikslene. Å velge turmål etter symbolene i kartet ga feil mål for
  om lag halvparten; navnet på turmålet (lest med tesseract fra kartets tekstlag, eller fra SSR) og
  kontroll mot kommunens lengde ga et resultat som holdt da det ble sett over mot kartet.
- **Skriptet trenger** numpy, Pillow, scipy, scikit-image og tesseract med norsk. I skymiljøet:
  `pip install --target /tmp/pylib scipy scikit-image`, `apt-get update && apt-get install tesseract-ocr tesseract-ocr-nor`,
  og kjør med `PYTHONPATH=/tmp/pylib`.
- **Ikke testet / ikke bekreftet:** ingen av turene er gått; de er sett over mot Kartverkets kart av
  Claude. Eieren har ikke bekreftet at det virker live, og det er ikke prøvd på telefon.
- **Gjenstår:** de 53 turene som ikke er med, se [../plans/vindafjord-kommuneturer.md](../../plans/vindafjord-kommuneturer.md).
### Fra en parallell tråd 2026-12-22: «Høyt / Nært» i «Fly turen» og «Fly veien»

Laget i tråden «Fiks hastigheten på «Fly rundt»» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (v1.0.663; om den er live: se GitHub):** eieren skrev «Når turen flys i 3d kan det da gjøres
  slik at vinkan vær litt nærmere terrenget, eller velge det. Kan være veldig nyttig på korte turer».
  Knappen «Høyt / Nært» står ved farten mens kameraet flyr, og under «Veien» (`AVSTAND` i
  `public/3d-felles.js`, `byttAvstand` i `public/3d-fly.js`). «Nært» er ett zoomnivå nærmere (16,2 i
  stedet for 15,2, omtrent 310 m over bakken i stedet for 620 m på en telefon) og halv fart. Turer
  under 2 km (`KORT_TUR_M`) flys nært til brukeren selv velger; valget lagres i `3d-avstand`.
  Kartbildene som hentes på forhånd, er de samme sonene ett nivå finere og halvparten så store
  (`sonerNær` i `public/flislast.js`), og køene lages på nytt når avstanden byttes underveis.
  `friVinkel` i `public/rute.js` vipper kameraet brattere ned når bakken bak punktet er høyere enn
  siktlinja.
- **Testet:** enhetstester for `sonerNær` og `friVinkel`, og ny nettlesertest i `e2e/3d.e2e.mjs`
  (kort tur starter nært, knappen bytter og huskes) på mobilbredde og bred skjerm. Prøvd med ekte
  kartbilder og terreng (`npx wrangler dev --local`) på mobilbredde: Dalsvatnet fra Burmavegen
  (1,4 km) nært og med bytte underveis, og Langfossnes–Vaulo i Etne (0 til 800 moh.) nært, opp og
  ned; vernet slo inn kort på vei ned, og bildene var skarpe. **Ikke testet:** telefon, og bytte
  underveis på bred skjerm med ekte kartbilder. **Ikke bekreftet av eieren.**
- **Lærdom:** to zoomnivåer nærmere (17,2) ble uklart, flyfotoet har ikke flere detaljer. Den lokale
  testserveren (`scripts/statisk-server.mjs`) har ikke terrenget (`/fliser/terreng` gir 404), så
  3D ser flatt ut der; bruk `npx wrangler dev --local --port 8788`. `kart.transform` og
  `getFreeCameraOptions` finnes ikke i MapLibre 6.22; kameraets avstand regnes ut fra zoom,
  breddegrad og høyden på kartflata (`kameraAvstandM`). En merket tur kan flys baklengs i et
  prøveskript ved å snu `tilstand.gåturRute.vei` før «Fly turen».

### Fra en parallell tråd 2026-12-22: turforslag i Haugesund og Sveio

Laget i tråden «Legg inn turer i Haugesund» (derfor ikke en full oppsummering, og ingenting er flyttet
til arkivet her).

- **Gjort (v1.0.653; om den er live: se GitHub):** eieren sendte DNT-siden om «Haugesund på langs 2026»
  og så foreningens «Lokale turtips». `scripts/regn-turforslag.mjs` tar nå `--kommune`, og lista over
  turforslag står i `scripts/kommuner/<id>.mjs` (`TURFORSLAG`, `TURFORSLAG_KILDER`). Haugesund har tre
  turforslag: originalen, den lange og Kyststien Killingøy–Kvalen. Sveio har Nipastien fra Stølen til
  Haukås (12,6 km regnet, 12,5 oppgitt). Haugesund, Sveio og Etne har fått lenke til foreningens
  turtips under turlista (`TURLENKER`). Karmøys liste er flyttet uendret,
  og `public/data/karmoy/turforslag.json` er ikke regnet på nytt.
- **Testet:** `npx vitest run` og `npx playwright test --trace off`, og turlista og de tre turene er
  sett på i Chromium på mobilbredde (lyst), den lange på bred skjerm og Nipastien på mobilbredde. Bilde i prosjektfilene
  (`haugesund-turer/for-etter-mobil.png`). **Ikke testet:** telefon og 3D for disse turene.
  **Ikke bekreftet av eieren:** traseene, og at kildens «Orkjå» er Kartverkets «Arka».
- **Lærdom:** dnt.no er ikke åpen fra skyøkta; sidene ble lest i den innebygde nettleseren. DNT-sidene
  har ikke kart eller spor, bare stedsnavn i tekst, og «Vis turforslag»-kortene peker til UT.no. Det som
  mangler, står i [plans/README.md](../../plans/README.md).
### Fra en parallell tråd 2026-12-22: farten i «Fly rundt» byttes med en gang

Laget i tråden «Fiks hastigheten på «Fly rundt»» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (v1.0.648; om den er live: se GitHub):** eieren meldte fra telefon at farten ikke endret seg
  i 3D selv om fartsknappen ved «Fly rundt» kunne trykkes. Årsak: «Fly rundt» går i steg på 30 grader
  (`easeTo`), og ny fart ble først lest ved neste steg, opptil 15 sekunder senere på «Sakte». Nå
  avbryter `velgFart` steget og begynner et nytt (`roter` i `public/3d-fly.js`).
- **Testet:** ny test i `e2e/3d.e2e.mjs` ser at hvert trykk på fartsknappen begynner et nytt steg med
  den nye farten, på mobilbredde og bred skjerm; den feiler på koden fra før. Målt før rettelsen: 2,0
  grader per sekund i tre sekunder etter bytte til «Normal», og først 3,9 senere. «Fly veien» er målt
  (ikke endret): den leser farten for hvert bilde, og farten byttet straks (22, 47 og 64 m/s ved 4
  bilder i sekundet uten skjermkort). **Ikke testet:** telefon. **Ikke bekreftet av eieren.**
- **Stegene er 90 grader (før 30):** mellom to steg går opptil ett bilde tapt. Med én prosessorkjerne
  (1,3 bilder i sekundet) gikk «Rask» i snitt 6,6 grader per sekund med steg på 30 grader og 7,6 med 90,
  målt over 20 sekunder.
- **Lærdom:** mål ikke fart med klokka i en test. På GitHub tar et 3D-bilde flere sekunder på bred
  skjerm, og det som leses av kartet (`getBearing`), er fra da bildet begynte, så farten ble målt til
  0,3 grader per sekund i stedet for 2, og testen ble rød tre ganger selv om den var grønn her. Testen
  skriver nå ned hva `easeTo` blir bedt om. En treg maskin gjenskapes delvis her med
  `taskset -c 0 npx playwright test …`. Testrapporten fra GitHub kan ikke lastes ned herfra
  (`blob.core.windows.net` er ikke åpnet); loggen kan (`gh api …/actions/jobs/<id>/logs`). Uten
  skjermkort går «Fly veien» på omtrent en femdel av farten (`VEI_MAKS_BILDE_MS` = 50 ms per bilde ved
  4 bilder i sekundet).

### Fra en parallell tråd 2026-12-22: fiskene har fått tegnefilmer

Laget i tråden «Gjør fiskeanimasjonene til små tegnefilmer» (derfor ikke en full oppsummering, og
ingenting er flyttet til arkivet her).

- **Gjort (v1.0.629; om den er live: se GitHub):** eieren ba om at animasjonene på fiskene blir «mer
  som små tegnefilmer, mer proffe», og etter første film: «Du kan gjerne animere selve fisken også,
  men ende opp i bildet vi har i dag». CSS-animasjonene i `style.css` er byttet ut med
  `public/artfilm.js`. `artSvg(art, størrelse, { film: true })` i `arter.js` lager en rigg: tegningen
  ligger én gang i `<defs>` og vises i loddrette ledd som skyves og skråstilles, så kroppen bølger
  uten at tegningen er endret. Brystfinne, øyne, gap og smil ligger oppå; ryggfinner og halefinne er
  grupper inne i tegningen (`rygg()`, `hale()`, `bryst()` i `arter.js`). Hvilken film arten har, står
  som før i `ANIMASJON` i `arter.js`.
- **Slik lages en ny film:** en funksjon i `FILMER` i `artfilm.js` som fyller ut stillingen for tiden
  t (sekunder). Den må ende i `roligStilling()`; `test/artfilm.spec.mjs` feiler ellers.
- **Testet:** enhetstester og nettlesertester lokalt i Chromium, mobilbredde lyst og bred skjerm
  mørkt, og med redusert bevegelse (fiskene står stille). Film før og etter ligger i prosjektfilene
  (`tegnefilm/for-etter-2.mp4`).
- **Ikke testet:** telefon (hvor jevnt det går med mange arter samtidig), Safari, og håven er bare
  kjørt gjennom nettlesertestene, ikke sett på. **Ikke bekreftet av eieren:** noe av dette.
- **Lærdom:** en film kan filmes bilde for bilde med Playwright: `page.clock.install()`,
  `page.clock.pauseAt(...)` før filmen starter og `page.clock.runFor(50)` mellom skjermbildene
  (uten `pauseAt` går klokka videre mens bildene tas). De gamle CSS-animasjonene ble filmet ved å sette
  `currentTime` på `document.getAnimations()`. Attributter som settes på en gruppe inne i `<defs>`,
  slår gjennom i alle `<use>` av den.

### Fra en parallell tråd 2026-12-22: tips om fiskeplasser fra brukerne

Laget i tråden «La brukere tipse om fiskeplasser» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (v1.0.627; om den er live: se GitHub):** eieren ville at brukerne skal kunne tipse om
  sjøfiskeplasser som mangler, og godkjenne tipsene selv før de vises. Knappen står under «Sjøfiske fra
  land» i fiskepanelet; brukeren trykker i kartet og skriver navn og en kort tekst (`public/plasstips.js`).
  Serveren har `POST`/`GET /api/plasstips` og tabellen `plasstips` (endring 2 i `worker/skjema.js`).
  Godkjente tips er sjøplasser med id `tips-<nr>` og `tips: true`, lilla merke og egen advarsel.
- **Ikke noe nytt å sette opp:** godkjenningen bruker nøkkelen `ADMIN_NOKKEL` som alt ligger i Cloudflare.
- **Testet:** `npx vitest run` og `npx playwright test --trace off` (nye `test/plasstips.spec.mjs`,
  `e2e/plasstips.e2e.mjs` og tester i `test/worker.spec.mjs`). Hele veien (send, godkjenn, vis) er prøvd
  lokalt med `npx wrangler dev` og en lokal D1 på mobilbredde. **Ikke testet:** telefon, og den
  publiserte serveren (endring 2 kjøres i D1 første gang Workeren brukes etter publisering).
  **Ikke bekreftet av eieren.**
- **Lærdom:** `npx wrangler dev --local` med `ADMIN_NOKKEL` i `.dev.vars` gir serverdelen, en lokal D1,
  ekte kartbilder og flo og fjære herfra, så godkjenningssiden kan prøves uten å publisere. I
  nettlesertestene tar et vann eller et merke trykket før kartet; trykk i havet helt til venstre.
- Det som gjenstår, står i [plans/README.md](../../plans/README.md).

### Fra en parallell tråd 2026-12-22: sjøfiske fra land i seks kommuner til

- **Sjøfiske (v1.0.620; om den er live: se GitHub):** eieren ba om en oversikt over sjøfiske fra land
  på Haugalandet uten Karmøy, og så «Bruk oversikten til å legge inn sjøfiske i appen». Oversikten
  er et dokument i prosjektet ([lenke](https://claude.ai/artifact/AgxkuyTX2KbykCvcjRSaHk)). I appen: 28 plasser i seks
  kommuner, bare der en kilde sier at det fiskes, med kilde, fredningssone og sjøregler per kommune.
- **Flere plasser (v1.0.623; om den er live: se GitHub):** eieren skrev «det bør være en måte å finne
  flere fiskeplasser på». Fire plasser til med kilde og seks oransje forslag uten kilde for fiske
  (`forslag: true`), med dybde fra Kartverkets dybdekurver. Det som gjenstår, og forslaget om tips fra
  brukerne (ikke bygd), står i [plans/README.md](../../plans/README.md).
- **Utsira (v1.0.633; om den er live: se GitHub):** eieren limte inn kommunens tekst om fisking. De
  fire plassene der (moloene i Nordvikvågen og Sørevågen, Spannanes, Helganes) er lagt inn med
  kommunen som kilde. Vestremarka er ikke merket.
- **Ikke bekreftet av eieren.** Prøvd i Chromium på mobilbredde og bred skjerm (ny test i
  `e2e/kommune.e2e.mjs`); ikke på telefon. Flo og fjære for de nye plassene er ikke prøvd mot
  Kartverket (den lokale testserveren har ikke serverdelen).
- **Ikke kontrollert:** fredningssonene og linja Tungenes–Kårstø er gjengitt etter forskriftsteksten,
  ikke sett i kart. Hvilke elver som er åpne for fiske, er ikke gått gjennom.
- **Lærdom:** `www.h-avis.no` og `www.nordsjovegen.no` måtte åpnes i nettverksinnstillingene.
  Brosjyren Fritidsfiske (2013) lister sjøfiskeplasser kommunevis for tolv kommuner, men er bare kjent
  gjennom avisas gjengivelse; får eieren tak i den, kan flere plasser legges inn. Høydetjenesten
  til Kartverket (`ws.geonorge.no/hoydedata/v1/punkt`) svarer med dybde fra dybdekurvene for punkt i
  sjøen (`terreng: "Havflate"`), og kan brukes til å se hvor det er dypt nær land. Appen leser adressen
  (`#sjo-401`) bare ved oppstart, så en test må laste siden på nytt etter å ha byttet adresse.
- Det som gjenstår, står i [plans/README.md](../../plans/README.md).

### Fra en parallell tråd 2026-12-22: 3D i de sju nye kommunene

Laget i tråden «Sjekk 3D i de nye kommunene» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Prøvd mot den publiserte appen (v1.0.594)** i Chromium uten skjermkort, 390 px, lyst tema: 3D
  uten valgt vann, to vann (ett ved høyeste topp og ett lengst fra sentrum), høyeste topp, merket tur
  nr. 0 og «Fly veien» fra kommunesenteret, i Bokn, Haugesund, Sveio, Utsira, Vindafjord, Etne og
  Tysvær. Alt vises, ruta kommer fra Esri, og kameraet flyr. Høydene stemmer (Helgedalsnuten 1440 moh.
  i Etne, Høgenut 966 moh. i Vindafjord). På Utsira fløy kameraet hele veien fram og gikk over i «Fly
  rundt». En gåtur fra Helgedalsnuten ned til Svartavatnet (430 m ned) ble fløyet lokalt uten feil.
- **Rettet (v1.0.608; om den er live: se GitHub):** flyfotoet i 3D hadde `maxzoom: 19`, men Esri
  svarer 404 på nivå 19 på alle 30 stedene som ble prøvd i de åtte kommunene (også Karmøy), så
  kartet ble uklart med «Noen kartbilder lastes ikke» ved full zoom. Nå `FLYFOTO_MAKS_ZOOM = 18`.
  `fitBounds` for turer, gåturer og veien stopper på zoom 16 (`HELE_RUTA_MAKS_ZOOM`); stibit 0 i
  Etne ga zoom 19,5. Oversikten zoomer inn til `KART_STARTUTSNITT` i en liten kommune (bare Utsira
  i dag); de andre åpner som før.
- **Ikke rettet:** veien til et vann på en øy uten bilvei, se [../plans/README.md](../../plans/README.md).
- **Ikke testet:** telefon, og hele flyturen på de lange rutene (Etne 50 km): uten skjermkort
  rakk kameraet et par kilometer på et minutt. Lokalt svarer `/api/vaer` 502 (Workeren når ikke
  Open-Meteo herfra); på den publiserte appen kom været. **Ikke bekreftet av eieren:** noe av dette.
- **Lærdom:** den publiserte appen kan åpnes med Playwright herfra, med kommunen satt i
  `localStorage` før siden lastes. Det er eneste måten å prøve «Fly veien» med ekte ruter på, for
  rutenøkkelen er låst til adressen. `tilstand.kart` nås med `import("/3d-felles.js")` i siden.
  Lokalt gir `npx wrangler dev` ekte kartbilder (`/fliser/`); testserveren har dem ikke.

### Fra en parallell tråd 2026-12-22: sjekken «Publisert og svarer» ble rød uten grunn

Laget i tråden «Rett sjekken etter publisering» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (v1.0.598; om den er live: se GitHub):** `scripts/sjekk-publisert.mjs` venter til den nye
  versjonen er sett tre ganger på rad, og prøver en spørring som feiler, på nytt hvert tiende sekund
  i inntil to minutter. Loggen viser hva som ble prøvd på nytt («etter N forsøk»).
- **Årsaken, lest i loggene:** etter PR 168 var `versjon.json` ny mens `/` og `/kommuner.js` var
  gamle; etter PR 172 ga `/data/etne/seed.sql` 404 i samme sekund som versjonen kom ut. Begge ble
  grønne ved ny kjøring uten endringer.
- **Testet:** `npx vitest run` (nye tester for begge tilfellene og for en fil som faktisk mangler),
  og skriptet kjørt mot den publiserte appen med `--uten-versjon`.
- **Ikke testet:** en ekte utrulling der serverne er uenige; det viser seg først ved de neste
  sammenslåingene. Playwright er ikke kjørt lokalt (ingenting i `public/` er endret); den går i
  «Tester» på pull requesten.
- **Lærdom:** `versjon.json` med ny versjon betyr ikke at alle filene er ute på alle serverne. En
  sjekk rett etter publisering må tåle noen sekunder med blandede svar.

### Fra en parallell tråd 2026-12-22: Vindafjord, Etne og Tysvær

- **Midtre Etnefjell fra Inatur (v1.0.659; om den er live: se GitHub):** eieren viste til kartet i
  Inatur-tilbudet «Ørretfiske i Midtre Etnefjella». Grensa er hentet fra Inaturs åpne karttjeneste
  (`ags.inatur.cloudgis.no`, laget «Flate», `tilbudsid`), og 18 vann i Etne har fått fiskekort med
  lenke til Inatur. 11 vann nærmere grensa enn 300 m er oransje. Kontaktpersonen på Inatur er ikke
  med. Inatur har ikke andre innlandsfiskeområder i Etne, Vindafjord, Sveio eller Haugesund enn de
  appen alt har (Stordalsvatnet, Vatsvassdraget, Vigdarvassdraget, Haugesundskortet); Sørfjellet står
  ikke der. Testet med vitest og Playwright. **Ikke testet:** telefon. **Ikke bekreftet av eieren.**
  **Lærdom:** søk i karttjenesten med en boks (lag 18 «innlandsfiskeview») for å finne alle tilbud
  i et område.

- **Friluftsområdene som manglet (v1.0.636; om den er live: se GitHub):** eieren så at ikke alle
  områdene på Vindafjord kommunes side var med. De 16 uten veibeskrivelse står nå ved stedsnavnet
  hos Kartverket som omtrentlige (stiplet kant), 43 områder i alt. Testet med vitest og Playwright.
  **Ikke testet:** telefon. **Ikke bekreftet av eieren.** **Ikke sjekket:** om det går bru til øyene.

- **Friluftsområder (v1.0.605; om den er live: se GitHub):** eieren spurte om sjøfiske utenfor
  Karmøy. Ingen liste over sjøfiskeplasser ble funnet, og eieren valgte å vise Friluftsrådet Vests
  områder som friluftsområder og å spørre Friluftsrådet om mer. 27 områder i seks kommuner
  (`npm run friluft:hent`, `FRILUFT_SIDE`). Testet med vitest og Playwright og sett på i Chromium
  (390 px lyst, 1280 px mørkt). **Ikke testet:** telefon. **Ikke bekreftet av eieren.** Det som
  gjenstår, står i [../plans/README.md](../../plans/README.md).

Laget i tråden «Legg inn Vindafjord, Etne og Tysvær» mens andre tråder tok Haugesund, Sveio og
Utsira og søk på tvers (derfor ikke en full oppsummering, og ingenting er flyttet til arkivet her).

- **Gjort (v1.0.593; om den er live: se GitHub):** de tre kommunene kan velges. Vann, turer og
  topper fra Kartverket, arter fra GBIF. Vindafjord: 9 vann med fiskekort og 4 med fritt fiske fra
  kommunens side og Inatur. Etne: Stordalsvatnet, og Etnefjella som tekst. Tysvær: ingen kilde,
  alle «kontakt grunneier». Importen godtar nå fritt fiske for enkeltvann (`FRITT_VANN`).
- **Eieren ga nettverkstilgang** til kommunenes og fiskelagenes sider 2026-12-22, så de er lest.
  Privatpersonene sidene oppgir som selgere, er ikke med. Det som gjenstår, står i
  [../plans/README.md](../../plans/README.md).
- **Testet lokalt:** vitest og Playwright (mobil lys, bred mørk), skjermbilder i lyst tema med
  Kartverkets kart på 390 px og bred skjerm, uten feil i konsollen. **Bekreftet av eieren 2026-12-22
  (v1.0.594, PR 172):** «Ser veldig bra ut på mobil». **Ikke testet:** 3D i de tre kommunene.
- **Lærdom:** står i [ny-kommune.md](../ny-kommune.md), avsnitt 10 («Erfaringer fra Vindafjord, Etne
  og Tysvær»).
### Fra en parallell tråd 2026-12-22: kildeteksten i 3D starter lukket

Eieren syntes infoteksten som dukker opp en liten stund i 3D var blitt for stor. Det var MapLibres
kildetekst, som sto åpen til kartet var ferdig lastet. Den lukkes nå straks kartet lages (`public/3d.js`,
v1.0.567, PR 129); ⓘ åpner den. Kildene må fortsatt finnes (Esri, Kartverket og Open-Meteo krever
navngiving), så teksten er ikke fjernet. Testet: vitest og Playwright, 390 px og bred skjerm, ingen
konsollfeil. **Ikke bekreftet av eieren, ikke testet på telefon.**

### Fra en parallell tråd 2026-12-22: Fisketider viser svaret først (punkt 4)

Laget i en egen tråd mens hovedøkta arbeidet med kartet og oppstarten (derfor ikke en full
oppsummering, og ingenting er flyttet til arkivet her).

- **Gjort (PR 160, v1.0.545; om den er live: se GitHub):** én stor linje øverst i Fisketider
  med det beste vinduet som ikke er over (`besteNå` i `huggtabell.js`, `svarHtml` i
  `fisketider.js`). Tidslinja, døgnfiguren og tabellen ligger bak «Vis detaljer». Myk kant nederst
  i panelet.
- **Funn:** «nederste linje bak bunnmenyen» var ikke en overlapping. Målt på 390 px sto siste linje
  34 px over menyen når panelet var rullet helt ned. Det som så slik ut, var tekst som kuttes der
  panelet ruller. `e2e/app.e2e.mjs` har nå en test som måler dette.
- **Testet lokalt:** vitest og Playwright (mobil lys, bred mørk), skjermbilder med klokka satt til
  07:30, 12:00 og 23:45. **Ikke testet:** telefon. **Ikke bekreftet av eieren:** noe av dette.
- **Lærdom:** `page.clock.setFixedTime()` i Playwright gir skjermbilder av Fisketider på et valgt
  klokkeslett uten å stoppe tidtakerne i appen.
**Lærdom fra dokumentasjonstråden 2026-12-22 (PR 165 og 166, bare `.md`):**
- `merge=union` blander dette notatet når to tråder har endret overskriftene: etter
  `git merge origin/main` sto to «Start her»-overskrifter og avsnitt om hverandre. Ta da notatet fra
  `origin/main` (`git show origin/main:docs/sesjonsnotat.md`) og legg egne endringer på for hånd.
- En ny push avbryter «Tester» på forrige commit (samlesjekken `tester` blir rød med jobber som er
  `cancelled`). Det er ikke en feil; samle små endringer i én push, hver runde tar rundt ti minutter.
- «Workers Builds» er rød på alle pull requester (Cloudflare bygger grener). Én kommentar per pull
  request er nok; se «Venter på eieren» i `plans/README.md`.
- Eieren vurderte skills for dette arbeidet 2026-12-22: ikke nå, rutinene står i `CLAUDE.md`. En
  skill for «legg til en kommune» kan lages når den første nye kommunen i Tur og Fisk er på plass.

### Fra en parallell tråd 2026-12-22: Haugesund, Sveio og Utsira

Laget i tråden «Legg inn Haugesund, Sveio og Utsira» mens en annen tråd tok Tysvær, Vindafjord og
Etne (derfor ikke en full oppsummering, og ingenting er flyttet til arkivet her).

- **Gjort (v1.0.587; om den er live: se GitHub):** de tre kommunene kan velges. Haugesund 50 vann
  (4 fiskekort, 7 forbud), Sveio 200 vann (16 fiskekort i Vigdarvassdraget), Utsira 2 vann (ingen
  kilde). Turer og topper er hentet for alle tre. `hent-vann.mjs` tar nå med Kartverkets type
  «Innsjø» (Vigdarvatnet manglet). `TEKST.fiskekortMerke` kan være én tekst per kortordning.
- **Kildene:** Inatur-sidene til HOJFF (Haugesundskortet) og Vigdar Grunneigarlag, med
  grunneierlagets oversiktskart, og Sveio JFNF på njff.no. Alle åpnet og lest 2026-12-22.
  Eieren åpnet kommunenes nettsider underveis: Haugesund kommunes avsnitt «Fiske i ferskvann», Sveio
  kommunes «Fiskeforvaltning» og Utsira kommunes «Fisking» og naturmangfoldplan er også lest. Eieren
  bestemte 2026-12-22: Toskatjørn vises som godkjent med Haugesundskortet (kommunen kaller det
  privat, og det står i beskrivelsen), og Laugarvatnet på Utsira er oransje.
- **Ny felles status `usikkert` (oransje, «?»)** for vann der kildene er uklare: legg vannet i
  `USIKRE_VANN` i `scripts/kommuner/<id>.mjs` med `merknad`, og kjør importen. Gjelder alle kommuner.
- **Testet lokalt:** vitest, Playwright (mobil lys og bred mørk; nye tester for de tre kommunene i
  `e2e/kommune.e2e.mjs`), og skjermbilder på 390 px og 1280 px i lyst tema mot `npm run dev`.
  **Ikke testet:** telefon, 3D for de tre kommunene. **Ikke bekreftet av eieren:** noe av dette.
- **Lærdom:**
  - Inatur-sidene har mer enn teksten: priser i sidens data, vedlegg (PDF) og et kartbilde med
    merker (adressen står i `ny-kommune.md`, avsnitt 10). Kartet avgjorde hvilket Gåsavatnet som er
    med i Haugesundskortet; Inaturs egne navn på merkene var forskjøvet i forhold til Kartverkets.
  - Samme vannnavn går igjen i en kommune (fem Mørkavatnet i Sveio): bruk alltid `punkt`.
  - Tester som brukte Haugesund som eksempel på «ikke klar», går nå gjennom kommunene som faktisk
    ikke er klare (`test/kommune.spec.mjs`, `test/vaer.spec.mjs`, `e2e/kommune.e2e.mjs`), og
    `test/sjekk-publisert.spec.mjs` lager svar for hver klar kommune.

## Oppsummering 2026-12-22 (natt: S5, B7, F7, T4 og F4 fra gjennomgangen)

**Claude: si dette til Hallgeir først, kort.** Eieren sa ja til fem punkter til fra gjennomgangen.
Alle fem er gjort og publisert i **PR 162 (v1.0.537–538)**. De ble samlet i én PR fordi `main`
endret seg flere ganger mens den første ventet på testene (hver runde tar rundt ti minutter).

**Gjort:**
- **S5:** `wrangler` 4.165 → 4.176, `npm audit` melder ingen sårbarheter. `typescript` fjernet.
  `vite` står igjen: vitest krever den (uten den starter ikke testene).
- **B7:** artene, varseltypene og rettingsfeltene står bare i `public/lister.js` (appen,
  godkjenningssiden og Workeren). `test/lister.spec.mjs` feiler hvis en liste skrives inn et annet sted.
- **F7:** siste svar fra `/api/turer` lagres i Cache Storage (`delte-turer-v1`, står i `keep` i
  `sw.js`, så det overlever oppdateringer). Turlista viser kopien først og når nettet mangler.
- **T4:** `.github/workflows/etter-publisering.yml` og `scripts/sjekk-publisert.mjs`: sjekken
  «Publisert og svarer» på commiten i `main`. Venter på ny `versjon.json` (høyst 10 min) og spør ni
  adresser. Steg 6 i CLAUDE.md er oppdatert.
- **F4:** 3D leser vannene og egne soner fra SQLite på enheten (`public/3d-vann.js`). Egen merking:
  hvit prikk med stiplet grønn kant og «Din egen merking: … – ikke bekreftet av kommunen». `3d.html`
  laster `db-start.js` som forsiden.

**Sjekket på den publiserte siden:** v1.0.538 ute, «Publisert og svarer» grønn på første ekte
sammenslåing, `lister.js` og `3d-vann.js` gir 200, og `sw.js` har `delte-turer-v1` og `/lister.js`.
**Testet lokalt:** vitest (312), Playwright for appen (110) og 3D (24), mobil og bred skjerm. Nye
nettlesertester: delte turer når serveren er borte, og egen sone fra kartet vist i 3D. Skjermbilde av
egen sone i 3D på 390 px er sett på.
**Ikke testet:** telefon; 3D når databasen ikke kan startes i det hele tatt (melding etter 8 s).
**Ikke bekreftet av eieren:** noe av dette.

**Lærdom:**
- Med flere tråder som slår sammen hele tiden, blir en kø av små PR-er en evig runde med
  «slå inn main, vent ti minutter». Samle arbeidet i én PR og slå inn main rett før siste push.
- `merge=union` på CHANGELOG gir likevel «merge conflicts» på GitHub; da må main slås inn lokalt
  og versjonen i overskriften rettes (`git rev-list --count HEAD` + 1).
- Filer under `public/` må importeres med relativ sti (`./felles.js`) i moduler vitest tester;
  `/felles.js` feiler i vitest.
- `caches` kan mangle (privat modus, eldre nettlesere): pakk hele bruken i `try`, ikke bare `.catch`.

## Oppsummering 2026-12-22 (natt: grensesnitt og hastighet)

**Claude: si dette til Hallgeir først, kort.** Eieren ba om fem forslag til bedre grensesnitt og
hastighet og sa ja til alle. Fire er gjort i denne tråden (punkt 1, 2, 3 og 5 i
`plans/grensesnitt.md`). Punkt 4 (Fisketider: svaret først) gjøres i en egen tråd, PR 160. En tredje
tråd gjør S5, B7, F7, T4 og F4 fra gjennomgangen. **Sjekk GitHub for hva de to andre trådene har
slått sammen.**

**Gjort (PR-numre):**
- **Punkt 1, PR 159 (v1.0.508–509):** vannmerkene følger zoomen (`merkeTrinn` i `app.js`,
  `#map[data-merker]` i `style.css`). Små når hele Karmøy vises, full størrelse fra zoom 12,5.
- **Punkt 2, PR 161 (v1.0.510–512):** `public/db-start.js` starter databasen samtidig med resten.
  Målt med etterlignet 4G: vannene synlige etter 2,8 s mot 3,6 s. Å hente Fisketider først ved
  åpning ga ingen målbar forskjell og ble ikke tatt med.
- **Punkt 3, PR 163 (v1.0.513–514):** «Henter vannene …» ved oppstart.
- **Punkt 5 (denne PR-en, v1.0.515):** pluss og minus skjules på berøringsskjerm. Versjonen ble
  ikke flyttet; tittelen glir alt bort etter fire sekunder.

**Sjekket på den publiserte siden:** v1.0.512 var ute med `db-start.js` og merkestørrelsene, og
forsiden tegnet vannene uten feil i konsollen. Punkt 3 og 5: ikke sjekket ute da dette ble skrevet.
**Testet lokalt:** vitest (284) og Playwright for appen (84, mobil og bred).
**Ikke testet:** telefon, for noe av dette. Hastigheten er bare målt lokalt med etterlignet nett
(testserveren komprimerer ikke). 3D-testene er bare kjørt i «Tester» for disse endringene.
**Ikke bekreftet av eieren:** noe av dette. **Spør eieren** om merkene er passe store på telefonen,
og om han savner pluss og minus (uten dem kan en ikke zoome ut med én hånd).

**Lærdom:**
- Mål før du optimaliserer. Antakelsen var at 42 JavaScript-filer var problemet; målingen viste at
  databasen (1,5 MB) startet for sent. Å utsette Fisketider ga ingenting.
- Skjermbilder tatt rett etter oppstart viser tittelen med versjonen; den glir bort etter fire
  sekunder. Forslaget om å flytte versjonen bygde på et slikt bilde og var feil.
- Tekst med `backtick` i et Python-skript inne i en heredoc uten anførselstegn rundt merket blir
  kjørt av skallet. Bruk `<<'EOF'`.
- Flere tråder samtidig: PR-numrene og versjonene flytter seg. Les commit-tallet på nytt rett før
  CHANGELOG skrives.

## Oppsummering 2026-12-21 (natt: fem punkter til fra gjennomgangen, runde 3)

**Gjort (PR-numre):**
- **B3, PR 154 (v1.0.497–498):** godkjenningssiden. Etter 20 forsøk med feil nøkkel fra samme
  IP på ett døgn stoppes alle forsøk derfra til neste dag (også med riktig nøkkel). Siden har
  strenge sikkerhetsregler i `public/_headers` (CSP, ingen innramming, ingen henviser). Rettet
  samtidig: «Henter …» ble stående ved feil nøkkel.
- **B8, PR 155 (v1.0.499–501):** adresser som ikke finnes, gir `public/404.html` med status 404
  (`not_found_handling: "404-page"` i `wrangler.jsonc`). Testserveren (`scripts/statisk-server.mjs`)
  leser nå `_headers`, svarer 404 på samme måte og gir tomt svar på `/api/*` som testen ikke
  svarer på selv. I samme PR: prøvedataene for flo og fjære tåler nå klokka 23 til 24.
- **S1/S2 for 3D, PR 156 (v1.0.502–503):** `3d.js` (1 502 linjer) delt i sju filer, se
  `plans/rydding.md` runde 3. Felles tilstand ligger i `tilstand` i `3d-felles.js`.
  `besøkteTopper()` i `topper.js` brukes av både kartet og 3D.
- **B9, PR 157 (v1.0.504–505):** på enheten med eierens nøkkel får kartet en rund knapp med hake.
  Den åpner godkjenningssiden og viser et rødt tall når noe venter (`GET /api/admin/venter-antall`).
- **D1 (denne PR-en):** notatet er kortet ned. Eldre oppsummeringer ligger uendret i
  [arkiv/sesjonsnotat-2026-12.md](arkiv/sesjonsnotat-2026-12.md).

**Sjekket på den publiserte siden:** v1.0.498, 501 og 503 var ute etter hver sammenslåing.
`/godkjenn` svarer med sikkerhetsreglene, tre kall med feil nøkkel ga 401, en adresse og en fil som
ikke finnes gir 404 med «Fant ikke siden», forsiden og `/godkjenn` gir 200, og `/3d-felles.js` og
`/3d-turer.js` serveres. B9 (v1.0.505) er også ute: forsiden har knappen, og
`/api/admin/venter-antall` svarer 401 uten nøkkel. 3D-siden åpnet Aksnesvatnet uten feil etter delingen.
**Testet lokalt:** vitest (284), Playwright for appen (78, mobil og bred) og 3D (11, mobil og bred),
uten feil i konsollen. Skjermbilde av eierens knapp på 390 px og bred skjerm.
**Ikke testet:** telefon; godkjenningssiden og eierens knapp med den ekte nøkkelen; at grensen på 20
feil nøkler faktisk stopper på den publiserte siden (bare tre forsøk ble gjort, for ikke å stenge
ute eieren); 3D før og etter delingen med skjermbilder; om Cloudflares egen måling (beacon) stoppes
av sikkerhetsreglene på `/godkjenn` (ufarlig om den gjør det).
**Ikke bekreftet av eieren:** noe av dette, og heller ikke de fem punktene fra forrige runde
(under).

**Lærdom:**
- Cloudflare sender `/godkjenn.html` videre til `/godkjenn`. Regler i `public/_headers` må stå for
  begge adressene.
- Nettlesertestene går mot `scripts/statisk-server.mjs`, ikke mot Cloudflare. Det Cloudflare gjør
  (`_headers`, 404-siden, `.html`-adresser) må etterlignes der, og sjekkes på den publiserte siden
  etter sammenslåing. Lokalt gjenbruker Playwright en server som allerede kjører: stopp den etter
  endringer i serverskriptet, ellers tester du den gamle.
- Prøvedata som regnes fra «nå» må tåle alle klokkeslett. Tre tester feilet bare mellom kl. 23 og 24.
- Appen må ikke prøve en avvist eiernøkkel om igjen ved hver oppstart: feil nøkler telles (20 per
  døgn), og da ville eieren stengt seg selv ute.
- Når en stor fil deles: flytt funksjonene uendret, legg delt tilstand i ett objekt, og la eslint
  (`no-undef`) finne navn som mangler import. eslint er ikke installert i prosjektet; det ble kjørt
  fra en midlertidig mappe.

## Oppsummering 2026-12-21 (sent: fem punkter fra gjennomgangen, runde 2)

**Gjort (PR-numre):**
- **B1, PR 149 (v1.0.475–478):** opplastingen til «Flytt til ny telefon» går som en strøm rett til
  R2. Appen stopper en for stor logg før den sendes, og tidsfristen vokser med størrelsen.
  I samme PR: rettet at navnet du skrev på et punkt i «Lag egen tur», ble tømt når gangveien ble
  ferdig regnet ut (funnet av testen på GitHub).
- **F1, PR 150 (v1.0.479–482):** kartbildene ryddes høyst en gang i minuttet (`ryddVedBehov`).
- **B4 + F3, PR 151 (v1.0.483–484):** nummererte endringer av databasene, `public/skjema.js`
  (`PRAGMA user_version`) og `worker/skjema.js` (tabellen `skjemaversjon`). Endring 1 er tabellene
  som de var. Ny regel i CLAUDE.md: endre en tabell = ny endring nederst + fingeravtrykk i
  `test/skjema.spec.mjs`.
- **F2, PR 152 (v1.0.485–486):** `test/offline-liste.spec.mjs` vokter `SHELL_FILES`. Den fant
  `/data/turforslag.json`, som er lagt inn.
- **F5, PR 153 (v1.0.487–488, sjekket ute):** `public/feilfanger.js` i kartet og 3D:
  melding til brukeren og tellingen «feil» med bare filnavnet. Statistikksiden viser feil per fil.

**Sjekket på den publiserte siden:** v1.0.478, 482 og 484 var ute etter hver sammenslåing. 3 MB ble
lastet opp til, hentet fra og slettet på den publiserte serveren (ekte R2), og kom likt tilbake.
`/api/turer` svarte 200 etter at de nummererte endringene kom ut (D1 fra før nummereringen).
**Testet lokalt:** vitest (276), Playwright for appen (72, mobil og bred), én 3D-test med
feilfangeren, 90 MB opplasting mot Miniflare, D1 i Miniflare fra før nummereringen.
**Ikke testet:** telefon; en stor logg fra en telefon; at kartbildene faktisk slettes når lageret
er fullt (koden for slettingen er ikke endret); virkningen av F1 på 3D og «Fly veien»; turforslag
uten nett på telefon.
**Ikke bekreftet av eieren:** noe av dette.

**Lærdom:**
- `git add -A` tar med filer som ikke er sporet, også fra arbeid som ligger i `git stash` for en
  annen endring. Tre filer havnet i PR 149 ved en feil og ble tatt ut igjen i neste commit. Bruk
  `git add <filer>` når flere endringer lages side om side.
- `CHANGELOG.md` slås sammen med `merge=union`: ved `cherry-pick` kan overskriften på en eldre
  oppføring bli byttet. Sjekk versjonene i de tre øverste overskriftene etter hver flytting.
- Testen «turer: ingen i kartet før du velger en» feilet to ganger på GitHub (bred skjerm) fordi
  oppstarten etter en ny lasting tok over fem sekunder. Den venter nå på vannene. **Årsaken til
  den trege oppstarten er ikke funnet** (lokalt under ett sekund); mistanke, ikke bekreftet: den
  forrige sidens database-worker holder OPFS-filene et øyeblikk.
- Artefaktene fra GitHub Actions kan ikke lastes ned fra Claudes miljø (blob-lageret er sperret);
  les jobbloggen med `gh api repos/…/actions/jobs/<id>/logs`.

## Oppsummering 2026-12-21 (gjennomgang av hele appen, tre første råd gjort)

**Claude: si dette til Hallgeir først, kort.** Gjennomgangen av hele appen (frontend, backend,
struktur) er gjort med Fable og levert som dokument til eieren. Eieren valgte de tre første rådene
(«Ta de tre oppgavene du foreslår først»), og de er gjort. Resten av funnene står som gjøremålsliste
i `plans/gjennomgang.md` og **venter på at eieren velger**.

**Gjort (PR-numre; om de er live: se GitHub):**
- **«Tester» i jobber side om side** (PR 146 og 147, v1.0.469 og v1.0.471): enhetstester, appen og 3D
  i to deler, hver på mobil og bred skjerm. Målt: ca. 20 minutter før, 9,5 med fire jobber, 7 med
  seks. Samlesjekken heter `tester` og er den som skal være grønn (CLAUDE.md er oppdatert).
- **Tester for backup, gjenoppretting og «Flytt til ny telefon» med hele loggen** (PR 147,
  `e2e/backup.e2e.mjs`): alle brukertabellene, sesongmål og bilder sammenlignes før og etter, og
  overføringen går gjennom den ekte serverkoden. Ingen feil funnet i appen.
- **`app.js` delt** (v1.0.473): `turkart.js`, `egentur.js`, `toppkart.js` og `flytt.js`; `app.js`
  1 985 → 1 105 linjer. Se `plans/rydding.md`, runde 2.

**Testet:** vitest (251) og Playwright for appen (70, mobil og bred) lokalt; 3D-testene på GitHub.
**Ikke testet:** telefon, skjermbilder før og etter delingen, opplasting av en stor logg mot ekte R2.
**Ikke bekreftet av eieren:** noe av dette (ingen synlig endring i appen).

**Lærdom:** to 3D-sider side om side på samme GitHub-maskin (uten skjermkort) går dobbelt så tregt
og gir tidsavbrudd; del heller i flere jobber med én test om gangen. Testen «Fortsett etter stopp
underveis i Fly veien» er ustabil på bred skjerm (feilet første forsøk i to kjøringer 2026-12-21).
`git rev-list --count HEAD` gir feil tall i en grunn klone; kjør `git fetch origin main` først.

## Oppsummering 2026-12-21 (kveld: «Fly veien» på lange ruter)

**Claude: si dette til Hallgeir først, kort.** Kalstø-saken er undersøkt og to feil er rettet
(PR #144, live som v1.0.468): «Fortsett» hentet hele veien bak kameraet på nytt
og lot kameraet krype i 10 % fart, og kartbilder ble glemt før kameraet kom fram. Detaljer og målinger:
`plans/3d-fly-veien.md` («Lange ruter»).

**Bekreftet av eieren 2026-12-21 kl. 20.40, etter at PR #144 var live (v1.0.468):** «Ser veldig bra
ut nå». Han sa ikke hvilken enhet han prøvde på, eller om «Fortsett» var brukt.

**Testet:** vitest og Playwright. Målt på den publiserte siden i Claudes nettleser på eierens maskin
(før rettingen) og i Chromium med falske kartbilder (før og etter). **Ikke testet:** telefon og
jobb-PC. **Ikke bekreftet av eieren:** at det er blitt bra, og om flyturen hadde stoppet (og
«Fortsett» var brukt) da det ble tregt. Uten stopp fløy den jevnt 20 km i målingen, så er det
fortsatt tregt uten «Fortsett», er årsaken en annen: mistenk nattlyset (lages i appen om natta, ett
bilde per kartbilde) eller tregt nett, og mål på eierens enhet.

**Lærdom:** `performance.getEntriesByType("resource")` på den publiserte siden viser hvilke
kartbilder som hentes når, og hvilke som hentes to ganger; slik ble begge feilene funnet. Skjermbilde
av Claudes nettleserrute stopper flyturen (siden blir skjult et øyeblikk).

## Oppsummering 2026-12-21 (slutt på økta)

**Gjennomgangen under er gjort (se oppsummeringen øverst og `plans/gjennomgang.md`).** Opprinnelig
ønske (eieren 2026-12-21): «I starten på neste sesjon ønsker jeg å bruke Fable
til å gå gjennom hele appen for å se hva som bør forbedres både backend og frontend, struktur alt
sammen». Start økta med en slik gjennomgang med Fable (frontend i `public/`, serverdelen i `worker/`,
skriptene, testene og strukturen), og legg fram en prioritert liste før noe endres.

**Kalstø-saken under er undersøkt og rettet i v1.0.467 (se oppsummeringen over); venter på at eieren
prøver.** Opprinnelig sak (eieren 2026-12-21, etter v1.0.453): «Testet til Kalstø,
hastigheten går fra bra til veldig sakte, stopper nesten opp. Bildet viser bare en grå stripe nederst,
vi tar det i neste økt». «Fly veien» til Kalstø går altså fra god fart til nesten stopp, og
flyfotoet er uskarpt med en lys grå stripe nederst (skjermbilde fra eierens PC, Chrome/Edge på
Windows, ligger i prosjektfilene som `fly-veien/kalsto-treg-v1.0.453.png`). Trolig sammenheng med
PR #139: kameraet sakker farten til kartbildene foran er hentet. Problemet ble sett på PC;
på mobil så det ut til å virke bra (eieren: «ser ut til å virke bra på mobil»). Ikke rettet ennå.

**Claude: si dette til Hallgeir først, kort.** Økta 2026-12-21 er avsluttet. Alt under er slått sammen
til `main` og publisert av Cloudflare, men nesten ingenting er **bekreftet av eieren** på telefon. Eieren har
alt sagt at han vil bruke Fable i starten av neste økt (se over).

**Levert i dag (på `main`; se PR-ene og avsnittene lenger ned for detaljer):**
- **Turdelen:** turliste, ingen turer i kartet før du velger én, «Mine turer», turforslag (Kyststien,
  Martasetrå, Dueglåp, Syreneset fort m.fl.), «Lag egen tur» med stedsnavn på punktene og egne navn
  (`egne_steder`), «Lag tur hit» på topper, «Forleng eller endre turen», «Fly turen» i 3D (PR #111,
  #112, #116, #119, #121, #124, #126, #127, #136, #140).
- **Serverdelen på Cloudflare** (Worker + D1 + R2): deling av arter og turer med godkjenning på
  `/godkjenn.html`, fangstrapporter, varsler, rettinger, statistikk, felles toppliste, vær og flo via
  serveren, «Flytt til ny telefon» (PR #114, #115, #120, #125, #130, #133, #134).
  `ADMIN_NOKKEL` ligger som **runtime-secret** («Variables and Secrets», ikke «Build»); bekreftet av
  eieren («Godkjenning ser bra ut nå»).
- **Saltvannsarter** i artsmenyen når sjøfiske er på (PR #113).
- **«Fly veien» i 3D:** venter på skarpt kart ved start (PR #117), mykere svinger (PR #118), og
  kartbildene hentes foran kameraet med «Fortsett» etter stopp (PR #139).
- **Mellomlagring av kartbilder** via Workeren på `/fliser/…` (PR #122).
- **Fiskeknappen:** fiske som eget fiskeikon oppe til høyre, fanen «Kart» fjernet, artsmenyen heter
  etter valget (PR #128, #131).
- **Infoboksen:** «Vis veien hit» rett under stedsnavnet, Google bare som liten lenke «Kjør hit i
  Google Maps» (PR #132), veiknappene på én linje og liten «3D»-knapp ved navnet (PR #138).
- **`public/kommune.js` og [ny-kommune.md](../ny-kommune.md):** alt Karmøy-spesifikt i én fil, og
  veiledning for å sette opp appen i en annen kommune (PR #135).
- **Bokn i Haugalandet-appen** (eget repo, `hallgeiro/haugalandet-fiskeapp`, PR 9 der): kommunens
  svar lagt inn (fiskekort i Vatnalandsvatnet, forbud i Torlandsvatnet, favorittvann). Appen er
  **ikke publisert**.
- **Google 3D vurdert og ikke tatt inn** (eieren beholdt dagens kart). Funnene står i PR #123, som
  fortsatt er åpen.
- **Plan for EU-lagring av overføringsbøtta:** `plans/overforing-eu.md` (PR #137), bare plan.

**Gjenstår / venter på eieren:**
- **Karmøymarsjen:** eieren sa «Vent». Traseen (Kopervik – Søre Sålefjell – Skudeneshavn) står i
  `plans/turliste.md` del C.
- **«Lag tur fra beskrivelse»** (del C i `plans/turliste.md`): stedsnavn i rekkefølge → SSR → gåtur →
  lagre. Neste naturlige steg i turdelen.
- **EU-flytting av overføringsbøtta:** bare plan (`plans/overforing-eu.md`). Eieren må lage en
  R2-bøtte med EU-jurisdiksjon i dashbordet før bindingen kan byttes.
- **Åpne PR-er:** #129 (kildeteksten i 3D starter lukket) og #123 (notat om Google 3D). Begge venter på
  eieren.
- **Haugalandet-appen:** før den publiseres, må eieren bekrefte at navnet og telefonnummeret til Jens
  Morten Vatnaland (fiskekort i Vatnalandsvatnet) kan vises offentlig. Også åpent: kommunen nevner
  46 vann, appen viser de 35 som har navn hos Kartverket. Kopien er fra v1.0.150 og mangler alt
  som kom senere (se ny-kommune.md avsnitt 9).

**Ikke testet / ikke bekreftet av eieren:** det meste fra i dag er bare testet i Chromium (390 px og
bred skjerm) med vitest og Playwright, ikke på iPhone eller iPad. Ikke prøvd mellom to ekte telefoner:
«Flytt til ny telefon». Ikke prøvd mot Cloudflare i drift: hvor mye mellomlagringen hjelper. Esri svarte
429 fra skyøkta, så «Fra meg» til en tur er bare testet med falskt rutesvar.

**Lærdom fra økta:** mange parallelle tråder ga flettekø; PR-ene får «merge conflicts» mens «Tester»
kjører (ca. 18 min), så slå `origin/main` inn og samle ferdige deler. Nye Karmøy-verdier skal i
`kommune.js`. Vent aldri på `areTilesLoaded()` mens kameraet flyr.

## Oppsummering 2026-12-21 («Fly veien» skarp og jevn, «Fortsett»)

**Claude: si dette til Hallgeir først, kort.** «Fly veien» henter nå kartbildene langs veien foran
kameraet (`public/flislast.js`, flyfoto via `flyfoto://` og et minne), flytter kameraet bilde for bilde
langs en myk bane i stedet for i steg på 150 m, lager ikke nattlys-bilder om dagen, og har «Fortsett»
etter stopp underveis (v1.0.452; PR-nummer og om den er live: se GitHub). Detaljer og målinger står i
`plans/3d-fly-veien.md` («Skarp og jevn hele veien»).

**Testet:** vitest og Playwright grønne. Flyturen Kopervik–Kalstø i Chromium med ekte kartbilder og
600 ms forsinkelse: før uklar bakke og tomme ruter, etter skarpt (161 av 164 bilder klare da kartet ba
om dem). «Fortsett» fortsatte fra samme punkt. **Ikke testet:** telefon og iPad. Jevnheten kan ikke
måles i skyøkta (3D uten skjermkort, 4 bilder i sekundet). **Ikke bekreftet av eieren.**

**Lærdom:** årsaken til «grå ruter» var ikke båndbredde (ca. 5 bilder i sekundet), men at MapLibre ber
om et bilde først når det skal vises. `page.route` i Playwright slår av nettleserens hurtigbuffer, så
forhåndshenting til hurtigbufferen kan ikke måles der; minnet i appen kan. Esri svarte fint fra
skyøkta med `Referer` satt til nettstedet.
## Oppsummering 2026-12-21 (egne navn på punkter, «Lag tur hit» på topper)

**Claude: si dette til Hallgeir først, kort.** I «Lag egen tur» kan punktene få egne navn (trykk på
navnet i boksen), og stedene huskes i `egne_steder` og brukes i nye turer (v1.0.442). Hver topp har
«Lag tur hit»: du velger start, turen går til toppen. Om det er live: se GitHub. PR #136 (stedsnavn fra
Kartverket, v1.0.408) er live.

**Testet:** vitest og Playwright (390 px lys og bred mørk). **Ikke testet:** iPhone, og backup og
gjenoppretting med `egne_steder` (bare koden er skrevet, ingen test). **Ikke bekreftet av eieren:** egne
navn, «Lag tur hit», stedsnavnene, knip-zoom på iPhone og «Fra meg» til en tur.

**Lærdom:** Faste trykk i kartet i e2e-testene treffer lett et vannmerke på 390 px; bruk regex for
navnet på punkter som ikke er poenget med testen. Et sted du har navngitt, slås ikke sammen med et vann
eller en topp: de har navn fra før og kan ikke få eget.

## Oppsummering 2026-12-21 (stedsnavn på punktene i egne turer)
## Oppsummering 2026-12-21 (plan: Flytt til ny telefon lagres i EU)

Eieren: «Jeg ønsker lagring i Europa», og like etter: «Planlegg dette, men vi tar det ikke nå». Planen
står i [plans/overforing-eu.md](../../plans/overforing-eu.md). **Ingenting er endret i appen**: bøtta
`karmoy-fiskeapp-overforing` ligger fortsatt i Nord-Amerika. **Venter på eieren:** si fra når det skal
gjøres, og lag da bøtta `karmoy-fiskeapp-overforing-eu` med EU-jurisdiksjon i dashbordet (Claude kan
ikke velge sted). Bindingen byttes først når bøtta finnes, ellers feiler publiseringen.

## Oppsummering 2026-12-21 (Google som liten kjørelenke)
## Oppsummering 2026-12-21 (veiknapper på én linje, 3D ved navnet)

**Claude: si dette til Hallgeir først, kort.** PR #132 (v1.0.396) er slått sammen og lå live (versjon.json
sjekket): «Vis veien hit» rett under stedsnavnet, Google som liten lenke, «Gode tider i dag» under fiskene
i Info-fanen (eieren valgte det til slutt). Etterpå ba eieren om «alle knappene på en linje» (lest som
knappene under «Vis veien hit»; tekstene er derfor korte: «Fra meg», «Fra sist», «Velg i kart», «Skjul»,
full tekst i `aria-label`) og en liten 3D-knapp ved stedsnavnet (`knapp3dHtml` i `public/infoboks.js`;
«Se i 3D» nederst er fjernet). Eieren så at sjøfiskeplassen i bildet manglet fiskefigurer: de ble bare
vist når «Sjøfiske fra land» var på (`medArter`); nå vises de alltid. PR #138; om den er live: se GitHub.

**Testet:** vitest og Playwright grønne, Chromium 320, 390 og 1400 px lys uten konsollfeil; fire knapper
får plass på én linje på 320 px. **Ikke testet:** telefon og iPad. **Ikke bekreftet av eieren.**
## Oppsummering 2026-12-21 (konfigurasjonsfil og veiledning for ny kommune)

**Gren `claude/project-thread-97pw6q`, v1.0.426, PR #135** (om den er slått sammen: se GitHub). Eieren
2026-12-21: «Håper at alt dette blir dokumentert skikkelig slik at det kan gjenbrukes i en eventuell
annen kommune», og så: «Slå sammen i en konfigurasjonsfil, dokumenter alt godt».
- **`public/kommune.js` (ny):** navn, kommunenummer, kartområde, startutsnitt, værpunkt, områdene i
  serverdelen, importboksen, soner, kjøpesteder, grunneierlag, kommunens lenker og stikartet.
  Leses av `felles.js`, `app.js`, `3d.js`, `varsel.js`, `regler.js`, `sjofiske.js`, `turer.js`,
  `veivalg.js`, `merker.js`, `backup.js`, `worker/*.js` og de fire dataskriptene. De gamle navnene
  (`KARMØY_OMRÅDE`, `STED`, `KJØPESTEDER`, `TUR_KILDER` …) finnes fortsatt og peker dit, så andre
  økter som bruker dem, ikke får konflikt.
- **Kjøpesteder og grunneierlag står nå bare ett sted.** Før sto de både i `regler.js` og i
  `hent-vann.mjs`.
- **Ny fil [ny-kommune.md](../ny-kommune.md):** kilder og lisenser, skriptene bak hver datafil,
  tabell over `kommune.js`, det som fortsatt står andre steder, Cloudflare (Worker, D1,
  hurtigbuffer, `ADMIN_NOKKEL`, Esri-nøklene), godkjenningssiden og erfaringene fra haugalandet-fiskeapp.
- **Testet:** vitest 230 (6 nye i `test/kommune.spec.mjs`), Playwright 76, Chromium 390 px og 1400 px
  i lyst tema med «Regler & kort» åpen, ingen konsollfeil. Verdiene skriptene og Workeren bruker, er
  sammenlignet før og etter og er like (boksen skrives nå `5` i stedet for `5.0`, samme tall).
- **Ikke testet:** dataskriptene er ikke kjørt mot nett etter endringen, og `seed.sql` er ikke laget
  på nytt (ingen verdier er endret). Ikke prøvd med tomme soner eller `STIKART_WMS = null`. Ikke
  testet på telefon. Oppskriften i veiledningen er ikke prøvd fra start til slutt.
- **Ikke flyttet, med vilje:** `CHECK (sone IN …)` i `db-worker.js` (brukerskjema), vannlistene i
  `hent-vann.mjs`, turforslagene, sjøfiskeskriptet (Python), faste tekster i HTML og manifest.
- **Lærdom:** nye Karmøy-spesifikke verdier skal i `kommune.js` (regel øverst i CLAUDE.md).
  `kommune.js` må være uten importer, ellers kan ikke Node og Workeren lese den.

## Oppsummering 2026-12-21 (stedsnavn på punktene i egne turer)

**Claude: si dette til Hallgeir først, kort.** Punktene i «Lag egen tur» får navn fra Kartverkets
stedsnavn (`public/stedsnavn.js`, v1.0.400; om den er live: se GitHub), og 3D viser turens navn og
stedsnavnene i stedet for «Gåtur» og «Punkt → Punkt». PR #127 (v1.0.388) er live: toppforslag, «Forleng
eller endre turen», «Fly turen», knip-zoom, avstikker og «Fra meg» til en tur i 3D.

**Testet:** vitest og Playwright (390 px lys og bred mørk), og ekte svar fra Kartverket i Chromium.
**Ikke testet:** iPhone. **Ikke bekreftet av eieren:** stedsnavnene, knip-zoomen på iPhone og «Fra meg»
til en tur med ekte rutesvar (Esri svarte 429 fra skyøkta).

**Lærdom:** `meterFraPunkt` fra SSR er avstanden til stedet, mens retningen regnes fra navnets punkt;
for store vann kan «sør for» derfor bli omtrentlig. Eieren ønsket også ord som «Start parkeringsplass»;
det finnes ikke i SSR, så egne navn på punktene er neste steg hvis han vil ha det.

## Oppsummering 2026-12-21 (Google som liten kjørelenke)

**Claude: si dette til Hallgeir først, kort.** Eieren spurte om vi trenger Googles veibeskrivelse når
appen har sin egen, og sa ja til forslaget: appens «Vis veien hit» er hovedvalget («Fra min posisjon»
er den fylte knappen), og den store knappen «Veibeskrivelse» er byttet ut med en liten lenke under
veivalget, «Kjør hit i Google Maps» (`kjørLenkeHtml` i `public/infoboks.js`, vann og sjøfiskeplasser).
Etterpå ba eieren om at «Vis veien hit» står rett under stedsnavnet og er litt mindre, og at «Gode tider
i dag» ligger «under fiskefiguren»: tolket som under fiskene i «Arter i vannet» i Info-fanen (for
sjøfiskeplasser under artene, `etterArter` i `sjøInfoHtml`). v1.0.395, PR #132; om den er live: se GitHub.

**Testet:** vitest og Playwright grønne, Chromium 390 px og 1400 px lys uten konsollfeil (med
testenes falske kartbilder). **Ikke testet:** telefon og iPad, og at lenken åpner Google Maps-appen med
kjørerute. **Ikke bekreftet av eieren.** Lenken går til vannets eller plassens punkt, ikke til en
parkeringsplass; appen har ingen kilde for parkeringspunkt.
## Oppsummering 2026-12-21 (egen tur til topp, «Fly turen», zoom)

**Claude: si dette til Hallgeir først, kort.** Én pull request fra `claude/project-thread-a3y15c` samler
fem ting (v1.0.384; om den er live: se GitHub): (1) «Lag egen tur» spør «Mente du toppen …? Gå til
toppen» når et trykk er innen 250 m fra en topp, (2) en lagret tur har «Forleng eller endre turen»,
(3) 3D har «Fly turen» framme når en tur vises, og knip zoomer bare kartet (`public/sidezoom.js`),
(4) `kuttAvstikker` tar bort blindveien ved et punkt underveis. (5) I 3D gir «Veien» → «Fra meg» nå
veien til der turen starter og så hele turen; testet bare med falskt Esri-svar, for Esri svarte
429 fra skyøkta. PR #124 og #126 hadde konflikt med
`main` og er erstattet av denne.

**Testet:** vitest og Playwright (390 px lys og bred mørk) i Chromium. **Ikke testet:** iPhone Safari
(knip-zoomen er bare prøvd i Chromium, som ikke har `gesturestart`), og eierens egne lagrede turer.
**Ikke bekreftet av eieren.**

**Lærdom:** kartnavnet «Søre Sålefjell» står et stykke fra selve toppunktet (132 moh.), så et trykk på
navnet treffer ikke toppen; derfor spørsmålet. Flere topper ligger tett (Tytebærhaugen 180 m unna), og
nærmeste vinner.

## Oppsummering 2026-12-21 (fiske som eget ikon, uten fanen Kart)

**Claude: si dette til Hallgeir først, kort.** Fiske har eget ikon (fylt fisk; eieren ville ha fisk, ikke krok) oppe til høyre, nest øverst. Panelet
(`#legend`, `public/tegnforklaring.js`) har «Ferskvannsfiske» (på som standard, `vis-ferskvann`) med
fiskekort, forbud og ukjent fiskerett under, og «Sjøfiske fra land». Artsmenyen viser bare artene for
valgene som er på. Fanen «Kart» er fjernet (eieren valgte «Fjern fanen Kart» 2026-12-21), og «Topper og
topptelling» ligger øverst i turlista (`#turliste-valg`). v1.0.371; PR-nummer og om den er live: se GitHub.

**Tillegg:** PR #128 er slått sammen og live som v1.0.372 (ikonet ble en fisk, eieren). Artsmenyen heter
«Arter sjø», «Arter ferskvann» eller «Alle arter» etter valget (`artMenyTittel`, v1.0.420, eieren).

**Testet:** vitest og Playwright grønne, Chromium 390 px og 1400 px lys uten konsollfeil (med testenes
falske kartbilder). **Ikke testet:** telefon og iPad, mørkt tema bare gjennom Playwright-testene.
**Ikke bekreftet av eieren.** Hintet om flyfoto som sto nederst i tegnforklaringen, er fjernet (knappen
har tittelen «Flyfoto»). Loggskjemaet viser fortsatt ferskvannene når ferskvannsfiske er av.

## Oppsummering 2026-12-21 (flytt til ny telefon; serverdelen ferdig)

**Live:** PR #133 (v1.0.376): vær og flo via serveren; sjekket mot live at `/api/vaer` og
`/api/tidevann` svarer 200 (Open-Meteo svarer Cloudflare). **F droppet** av eieren (valgkort).
**Denne grenen (v1.0.401):** H «Flytt til ny telefon» (`public/overforing.js`, `worker/overforing.js`,
R2-bøtta `karmoy-fiskeapp-overforing` laget via Cloudflare-MCP, bindingen `OVERFORING` i
`wrangler.jsonc`). Testet: vitest, Playwright, og hele flyten i Chromium 390 px mot `wrangler dev` med
lokal R2. **Ikke testet på telefon, og ikke mellom to ekte enheter.** Planen
`plans/serverdel-videre.md` er dermed ferdig. Mulig videre: varsler som markører i kartet, QR-kode
for overføringskoden, R2-livssyklusregel som ekstra opprydding.

## Tidligere 2026-12-21: vær og flo via serveren

**Live:** PR #130 (v1.0.374): felles toppliste. Ikke bekreftet av eieren. **Denne grenen (v1.0.375):** G vær
og flo via serveren (`worker/vaer.js`, `/api/vaer`, `/api/tidevann`; appen faller tilbake til kilden).
Testet: vitest, Playwright. **F Esri-ruter via serveren:** anbefalt droppet (nøkkelen er alt låst til
nettstedet, og Esri forbyr lagring av ruter); eieren har fått et valgkort og ikke svart ennå.
**Gjenstår:** H synkronisering til ny telefon (kryptert på telefonen; trenger R2-bøtte eller D1).

## Tidligere 2026-12-21: felles toppliste

**Live:** PR #125 (v1.0.367): sletting av eierens egen tur fjerner den delte kopien. Ikke bekreftet av
eieren. **Denne grenen (v1.0.373):** E felles toppliste: `POST/GET /api/toppliste`, «Felles toppliste» i
Min logg (`topplisteHtml` i `deling.js`, klikk i `logg.js`, `synkToppliste` i `app.js`), «Kallenavn som
venter» på godkjenningssiden. Testet: vitest, Playwright (390 px lys og bred mørk). **Ikke testet på
telefon.** Neste: F Esri-ruter via serveren (eieren må legge Esri-nøkkelen inn som hemmelighet), G vær
og flo via serveren, H synkronisering til ny telefon.

## Tidligere 2026-12-21: sletting av eierens delte turer

**Live:** PR #120 (v1.0.351): rettinger, statistikk og eierens turer for alle. **Bekreftet:** eieren la
inn nøkkelen på mobilen, og to turer kom inn som delt (sett i `/api/turer`). Eieren laget
«Speiderplassen» på nytt og slettet den gamle, men den gamle ble stående delt; den er skjult på serveren
(id 2 satt til `avvist` via D1). **PR #125 (v1.0.366):** sletting av en egen tur på eierens enhet
sletter også den delte kopien (`POST /api/admin/slett-tur`, kø uten nett). Testet: vitest og Playwright.
**Ikke bekreftet av eieren, ikke testet på telefon.** Neste: E felles toppliste.

## Tidligere 2026-12-21: rettinger, statistikk, eierens turer
## Oppsummering 2026-12-21 (mellomlagring av kartbilder)

**Claude: si dette til Hallgeir først, kort.** Kartbildene (Kartverkets kart, høyder, nattlys og kommunens
stikart) hentes nå via Workeren på `/fliser/<kilde>/<z>/<x>/<y>.png` og lagres i Cloudflare og på telefonen
(`worker/fliser.js`, v1.0.362, PR #122; om den er live: se GitHub). Eieren spurte om vi burde lage vårt
eget kart; datafilene (vann, sjø, turer, topper, turforslag) var allerede egne, så gevinsten lå i bildene.
Esris flyfoto går ikke via Workeren (vilkårene). Eieren spurte om frie flyfoto: Norge i bilder er bare for
Norge digitalt-partnere, Sentinel-2 cloudless er fri, men 10 m per piksel (linje i `plans/mindre.md`).

**Testet:** vitest og Playwright grønne, Chromium 390 px og 1400 px lys mot `wrangler dev` med ekte kilder
(kart og 3D uten konsollfeil fra appen; andre gang kom bildene på under 10 ms). **Ikke testet:** mot
Cloudflare (caches.default i drift), iPad og telefon, og hvor mye raskere det oppleves hos eieren.
**Ikke bekreftet av eieren.**

**Lærdom:** tilecache.norgeibilder.no og workers.cloudflare.com er stengt fra skyøkta. Testserveren til
Playwright (`scripts/statisk-server.mjs`) har ikke Workeren, så `e2e/hjelp.mjs` svarer selv på `/fliser/*`.
Hvert kartbilde er én Worker-forespørsel (gratisplanen: 100 000 per døgn); følg med hvis appen får mange brukere.

## Oppsummering 2026-12-21 (fangstrapporter og varsler)
## Oppsummering 2026-12-21 (rettinger, statistikk, eierens turer)

**Claude: si dette til Hallgeir først, kort.** PR #120 (v1.0.350) har tre ting: «Meld feil eller
mangel» (rettinger, godkjennes på `/godkjenn.html`), statistikk for eieren (`/api/telling`,
`/api/admin/statistikk`, «Bruk siste 30 dager» på godkjenningssiden) og eierens turer for alle
(eieren 2026-12-21: «turer som jeg lager … tas med for alle»). Turene deles bare fra en enhet der
nøkkelen ligger i `localStorage` (`godkjennNokkel`); på iPhone har PWA-en eget lager, så nøkkelen må
legges inn via lenken «godkjenning» nederst i «© Kilder» inne i appen. Testet: vitest 183, Playwright 56
(390 px og bred), godkjenningssiden mot `wrangler dev`. **Ikke bekreftet av eieren, ikke testet på
telefon.** Turforslagene han tegnet (Kyststien, Martasetrå, Dueglåp) ligger i `turforslag.json` og er
allerede for alle. Neste: E felles toppliste (plans/serverdel-videre.md).

**Lærdom:** parallelle økter slår stadig sammen til main, så PR-en får «merge conflicts» mens «Tester»
kjører. Samle flere ferdige deler i én PR i stedet for å vente på hver.

## Tidligere 2026-12-21: fangstrapporter og varsler

**Live:** serverdelen (PR #114, v1.0.307): `/api/arter` svarer, D1-tabellene er laget, `/api/admin/*`
svarer 401 uten riktig nøkkel. Eieren har lagt inn `ADMIN_NOKKEL` (2026-12-21). **Bekreftet av eieren:**
«Godkjenning ser bra ut nå». Hemmeligheten må ligge under «Runtime variables and secrets», ikke «Build». Byggesjekken «Workers Builds» feiler på alle
grener (også før denne økta); bare main publiseres, og den gikk bra.

**Gren `claude/project-thread-h36xe3`, v1.0.329 (PR #115):** fangstrapporter («Fått her siste 7 dager») og
varsler om forhold (`/api/naa`, `/api/varsel`), vist med en gang (eieren valgte det). Plan:
`plans/serverdel-videre.md`; eieren vil ha alle delene (C–H) – C rettinger er neste. Testet: vitest 175,
Playwright for deling, Chromium 390 px og bred lys mot `wrangler dev`. Ikke testet på telefon.

## Oppsummering 2026-12-21 (skarpt kart før «Fly veien»)

**Claude: si dette til Hallgeir først, kort.** Eieren: «Fly veien» til Kalstø startet mens 3D-kartet var
«rutete og uklart». `startVeiFly` i `public/3d.js` venter nå på MapLibres `idle` over startpunktet
(`ventPåKartbildene`, høyst `VEI_VENT_MAKS_MS` = 12 s, «Laster kartet … (Stopp)» i panelet), live i v1.0.321 (PR #117). Ventingen ved
hvert steg underveis (`areTilesLoaded()`) ga rykk og napp hos eieren og er fjernet igjen, og svingene fordeles over ±3 steg med `mykKurs` i
`public/rute.js` (eieren: «retningsendring … veldig brått»), v1.0.333 (PR #118). Testet i Chromium (390 px og 1400 px, lyst tema), vitest og
Playwright grønne. **Ikke bekreftet av eieren, ikke testet på iPad eller telefon.** **Lærdom:** vent aldri på
`areTilesLoaded()` mens kameraet flyr; fliser lastes nesten alltid underveis.

## Oppsummering 2026-12-21 (turlista)

**Tillegg 2 (ikke bekreftet av eieren):** «Fly turen» står framme i 3D når en tur vises. Sidezoom med to fingre er stoppet på kartsidene (`.kartside` i style.css og sidezoom.js); ikke testet på iPhone, bare i Chromium.

**Tillegg (start ved hovedveien):** Martasetrå og Dueglåp starter nå ved Vestre Karmøyveg, der Austre
Veaveg og Taravikvegen tar av (eieren). Martasetrå går rett sør uten avstikkere til vannene (eierens grønne strek). Ny lengde: 3,2 og 2,6 km. Lukk på en tur går nå tilbake til turlista. Kyststien følger eierens tegninger: stien fra Boden rett sør og over dynene ved Stavasanden (3,3 km). Syreneset fort fra Syre er nytt turforslag (1,6 km). Bekreftet av eieren: kyststien og Martasetrå («Dette er riktig»). 3D viser turforslag med traseen fra turforslag.json (`?forslag=<id>`), ikke en ny utregning. Gåtur-knappen er fjernet; «Lag egen tur» i turlista gjør det samme. «Lag egen tur» kutter avstikkere ved punkter underveis (antatt årsak til avstikkeren i eierens speiderplass-tur; turen hans er ikke sett). Ikke bekreftet ennå: Syreneset, 3D-rettelsen, fjerningen av gåtur-knappen og avstikker-rettelsen.

**Claude: si dette til Hallgeir først, kort.** Turstidelen er ryddet: kartet viser ingen turer før du
velger en i turlista, og en gåtur kan lagres som din egen tur. Tre turforslag (DNT-turer) er regnet
ut av appen fra Kartverkets stedsnavn og stier.

**Live:** turliste, bare valgt tur i kartet og 3D, kortere infoboks, Mine turer (PR #111, v1.0.298).
Turforslagene (5 turer) og mobilplassering: PR #112. **Ikke bekreftet av eieren.**
**Ikke testet:** iPad og ekte telefon. Testet: vitest (157), Playwright, Chromium 390 px og bred, lys.

**Eierens valg 2026-12-21:** «Ta bort de turene som ligger på kartet, turer må velges før de viser.»
Karmøymarsjen: «Vent». Turer for alle er laget av en annen økt (del D i plans/turliste.md, v1.0.306). Komoot og DNT: bare lenker; sporene kopieres ikke. Rutene har nå én farge (snudd fra
18.12, siden bare én tur vises om gangen).

**Neste steg:** «Lag tur fra beskrivelse» (del C i plans/turliste.md): stedsnavn i rekkefølge → SSR →
gåtur → lagre. Endre navn på egne turer. Flere turforslag når start/mål finnes i SSR.

**Lærdom:** Infoboksen på mobil ligger over menyen nederst, og kartet går under begge: regn
`flyToBounds`-padding fra `sheet.offsetTop`, ikke `offsetHeight` (og ikke `getBoundingClientRect`,
som er forskjøvet av slide-up-animasjonen). Stedsnavn av typen «… i sjø» kan ikke brukes som mål i
gangveien (finner ikke land). komoot.com og dnt.no er stengt fra skyøkta; den innebygde nettleseren
på eierens maskin kunne lese dnt.no. Leaflet-linjer med kant: tegn alle kantene før fargen, ellers
blir lange turer stiplet der bitene møtes.

## Tidligere 2026-12-21: serverdel for arter og turer

**Claude: si dette til Hallgeir først, kort.** Appen har fått sin første serverdel (Cloudflare Worker +
D1): brukerne kan dele nye arter på et sted og egne turer, og eieren godkjenner på `/godkjenn.html`.

**Gren `claude/project-thread-h36xe3`, v1.0.306** (PR-nummer og om den er live: se GitHub og CHANGELOG).
**Ikke bekreftet av eieren. Ikke testet på iPad eller telefon, og ikke mot Cloudflare (bare lokalt
med `wrangler dev` og lokal D1).**
- `worker/index.js`: `/api/art`, `/api/arter`, `/api/tur`, `/api/turer`, `/api/admin/*`. Bare `/api/*`
  går til Workeren (`run_worker_first`). D1 er den gamle `karmoy-fiskevann-db` (id i wrangler.jsonc);
  tabellene lages av Workeren selv.
- Appen: `public/deling.js`; avkrysning i loggskjemaet bare for nye arter; «Meldt av brukere» i
  artslistene og turlista; «Del turen med alle» i egne turer; `public/godkjenn.html` + `godkjenn.js`.
- Testet: vitest 170 (12 nye for Workeren mot `node:sqlite`), Playwright 48 (6 nye i `e2e/deling.e2e.mjs`),
  Chromium 390 px og 1400 px lys, ingen konsollfeil.

**Venter på eieren:**
- Legge inn hemmeligheten `ADMIN_NOKKEL` i Cloudflare (Workers & Pages → karmoy-fiskeapp → Settings →
  Variables and Secrets → Add, type Secret). Uten den virker ikke godkjenningssiden (401), men innmelding
  virker.
- Svar på om fangstrapporter og varsler om forhold skal vises uten godkjenning (kort i tråden).

**Neste steg:** fangstrapporter fra andre (arter tatt i et vann siste uka, uten posisjon og navn) og
varsler om forhold (is, høy vannstand, stengt sti, full parkering) – eieren sa ja 2026-12-21, egen PR.
Andre ideer eieren har fått forklart: synkronisering av logg og turer med kode, Esri-ruter via serveren
(skjuler nøkkelen), «Merk som sone» som felles retting, felles toppliste.

**Lærdom:** `.bryter` har `display: flex`, så `hidden` må overstyres (`.del-art[hidden]`). Vann-id-er er
`s123…` og to `k3-…` (seed.sql), sjøplasser `sjo-N`. Shallow clone gir feil commit-tall; kjør
`git fetch --unshallow` før versjonen i CHANGELOG.
## Tidligere 2026-12-21: sjøarter i artsmenyen
## Oppsummering 2026-12-21 (sjøarter i artsmenyen)

**Claude: si dette til Hallgeir først, kort.** Eieren: «Saltvannsartene viser ikke i kartfanen når jeg
velger sjøfiske». Artsmenyen («Fiskearter» i Kart/Tegnforklaring) hadde bare ferskvannsarter. Nå får
sjøartene (fra `arterVedPlassen`, kommunens tekst) egen overskrift når sjøfiske er på, og filteret
skjuler sjøplasser uten valgt art (`brukSjøFilter`, `aktiveArter` i `public/app.js`). Gren
`claude/project-thread-dcb8d9`, v1.0.301 (PR #113). Testet i Chromium (390 px og bred skjerm, lyst tema).
**Ikke bekreftet av eieren, ikke testet på iPad eller telefon.**

## Tidligere: Oppsummering 2026-12-18 kveld (slutt på tur- og toppøkta)

**Claude: si dette til Hallgeir først, kort.** Økta laget turstier, gåtur, 3D-flyging av turer og
topper med topptelling. Eieren avsluttet for kvelden. Ingenting venter på svar fra eieren nå.

**Live 2026-12-18 (alt ikke bekreftet av eieren, ikke testet på iPad eller telefon):**
- Valgt rute følger med til 3D (#83), gåvei til sjøplasser rundt vann og dempet rosa vei i 3D (#86).
- Turstier: Kartverkets ruter (#91), farger og «Fly stien i 3D» (#104), kommunens turkart (#105).
- Rydding av koden (#96–#102): regler.js, veivalg.js, infoboks.js, tegnforklaring.js, 3d-lys.js, backup.js.
- Gåtur fra A til B langs stier, også i 3D (#103).
- Topper og topptelling (#106, v1.0.288); bare de 50 høyeste haugene, 140 topper (#109, v1.0.294).
- Telltur/UT.no undersøkt (#107, #108): ingen data å bruke; eieren: «Ikke skriv mail».

**Neste steg (forslag, eieren velger):** test topper, gåtur og turstier på iPad og telefon; stigning
i gåturen; lagre turer; OpenStreetMap-stier når Overpass virker; felles artsmeldinger (plan venter).

**Lærdom:** SSR-søk med `knr` krever en søkestreng (bokstavsøk); `navneobjekttype` ignoreres.
UT.no sitt åpne API har bare DNT-hytter; api.ut.no ellers krever innlogging. telltur.no har utgått
sertifikat (april 2026). Klassenavnet `topp3d` var allerede brukt i 3d.html – sjekk før nye klasser.

## Tidligere: Oppsummering 2026-12-18 (slutt på animasjonsøkta)

**Claude: si dette til Hallgeir først, kort.** Denne økta laget animasjoner, fisketegninger og sjøliv.
En annen økt rydder nå i koden; les dens oppsummering også, hvis den står over denne.

**Live (alt 2026-12-18, se CHANGELOG for detaljer):**
- Halvrealistiske fisketegninger for ferskvann (PR #66, v1.0.174) og sjøfisk (PR #93, v1.0.257),
  med fast animasjon per art i «Arter i vannet» og «Fisk som nevnes her» ved sjøplassene
  (`ANIMASJON` i `public/arter.js`; ny animasjon «grav» for flyndre). Bobler litt tydeligere (PR #89).
- Fangst i håven (PR #68), nye merker og nådde mål feires (PR #69), ny rekord med krone (PR #71).
- Ringer i vannet når et vann åpnes, i kart (PR #73) og 3D (PR #76); fiskevak med ujevne mellomrom
  så lenge et vann står åpent (PR #82). Felles kode i `public/ringer.js`.
- Ved sjøplassene: solglitter i 3D (roligere og tett ved plassen, PR #85/#89) og måker med fire
  silhuetter, ulik størrelse og fart, nye retninger, også under «Fly veien»/«Fly rundt» (PR #87/#90).
  Kode i `public/sjopynt.js`. Bølger og brenning ble prøvd og tatt bort (eieren: ser ikke bra ut).
- Arter du logger på en sjøplass vises der som «Din fangst» (bare på egen enhet).
**Bekreftet av eieren:** fiskeanimasjonene, boblene, måkene («bra»), sjøfisk-tegningene (ba om
sammenslåing). **Ikke testet på ekte telefon:** alt over.

**Venter på eieren:**
- [Felles artsmeldinger](../../plans/felles-artsmeldinger.md): de fire spørsmålene nederst (krever server).
- Duppen i Fisketider og måke over infoboksen (nr. 5 og 6 i plans/mindre.md) er ikke laget.

**Lærdom fra økta:**
- `.gitattributes` har `merge=union` for CHANGELOG og dette notatet: sjekk at hver oppføring har egen
  overskrift og riktig versjon etter sammenslåing med main (to økter fikk samme versjonsnummer flere
  ganger).
- `npx playwright test` stopper `wrangler dev` på port 8787; start den igjen før egne Playwright-skript.
- Vannsjekk mot Kartverkets kart (`erVannVed`) gir pålitelige steder i vann/sjø; navn som står skrevet
  i sjøen må ikke regnes som land (sjekk lyshet, se `sjopynt.js`-historikk).
- Animasjoner: bruk `translate3d`/`will-change` og unngå `filter` på ting som beveger seg (måken hakket).

## Oppsummering 2026-12-18: bare de 50 høyeste haugene

Eieren: «Ta de 50 høyeste blant de 244». `HAUG_MAKS = 50` og `begrensHauger` i
`scripts/hent-topper.mjs`; importen kjørt på nytt: 140 topper (hauger 72–138 moh.). Gren `claude/hauger`,
v1.0.293. Ikke testet på iPad eller telefon. Ingen spørsmål venter på eieren for toppene nå.

## Oppsummering 2026-12-18: Telltur og UT.no sjekket

**Live:** topper og topptelling, v1.0.288 (PR #106). **Ikke bekreftet av eieren.**
- Eieren spurte om Telltur-topper og UT.no. Funn i plans/turer.md («Telltur, StikkUT og UT.no»):
  UT.no sitt åpne API har bare DNT-hytter; telltur.no har utgått sertifikat; kommunen viser til
  StikkUT. Ingen Telltur-data i appen.
- Eieren: «Ikke skriv mail» – ingen forespørsel om Telltur-postene. **Venter på eieren:** om de 244
  haugene skal være med blant toppene.
- Skymiljøet «om-sorg» fikk telltur.no, www.telltur.no, api.ut.no og hjelp.ut.no (eieren godkjente).

## Oppsummering 2026-12-18: topper og topptelling (turplan del D)

**Gren `claude/topper`, v1.0.287** (PR-nummer og om den er live: se CHANGELOG og GitHub).
- 334 topper fra SSR med høyde fra Kartverkets høydedata (`npm run topp:hent`), tillegg i kartet og
  3D, «Jeg har vært her» (ny brukertabell `toppbesok`, med i backup format 3), gull for besøkte,
  telling i Min logg, `3d.html?topp=<id>&fly=1`, toppene kan legges i en gåtur.
- **Venter på eieren:** skal de 244 «hauger» være med? SSR skiller ikke gravhauger fra andre hauger;
  infoboksen sier det. Uten haugene blir det 90 topper.
- **Ikke testet:** iPad og telefon. Testet i Chromium (390 px lys og bred mørk), vitest og Playwright.
- Turplanen (plans/turer.md) er nå FERDIG. Igjen som ideer: stigning, lagre turer, OSM når Overpass virker.

## Oppsummering 2026-12-18: turstier ryddigere, kommunens turkart

**Live:** v1.0.284 (PR #104): turstier vises fra zoom 12, egne farger per navngitt rute, «Fly stien i 3D».
**Kommunens turkart (gren `claude/kommunens-turkart`, v1.0.285):** eieren: «Kommunens turkart kan brukes».
WMS `wms.gisline.no/wms-Karmoy` (laget `Turstier`) i kartet, 3D og gåturen. Ingen navn i tjenesten.
**OpenStreetMap:** ingen av tre Overpass-speil virket 2026-12-18; ikke tatt i bruk.
**Skymiljøet «om-sorg»** fikk i dag (eieren godkjente): overpass-api.de, wfs.geonorge.no, ut.no,
kommunekart.com, register.geonorge.no, overpass.private.coffee, overpass.kumi.systems, wms.gisline.no.
**Ikke testet på iPad.**

## Oppsummering 2026-12-18: rydding ferdig, gåtur fra A til B

**Rydding (PR #96, #98, #99, #100, #101, #102, live v1.0.279):** `regler.js`, `veivalg.js`, `infoboks.js`,
`tegnforklaring.js`, `3d-lys.js`, `backup.js`; HTML sammenlignet med main før/etter. Se `plans/rydding.md`.
**Oversiktsside** (privat artifact) med diagram og avansert bruk: https://claude.ai/artifact/8qo9y1Vw1WcecTLntKyTpv
**Gåtur (gren `claude/gatur`, v1.0.280):** turplan del B og C. Knappen «Gåtur», punkter i kartet/på vann/
sjøplasser, gangvei med `KOST_GÅTUR` og Kartverkets merkede stier, «Fly turen i 3D» (`?gatur=`).
**Testet:** vitest (143), Playwright (36), Chromium 390 px og bred, lys og mørk. **Ikke testet på iPad**
(også ikke målt hvor lang tid utregningen tar der).
**Neste:** turplan del D (topper), eller lagring av turer og stigning hvis eieren vil.

## Oppsummering 2026-12-18: plan for felles artsmeldinger

Sjøfiskene (PR #93) er live i v1.0.257. Eieren vil at arter man får (f.eks. sei på en lyrplass) skal
vises for alle, ikke bare i egen logg. Det krever en server for første gang, så det er skrevet som en
plan: [plans/felles-artsmeldinger.md](../../plans/felles-artsmeldinger.md) (anbefalt: valgfri deling av
bare art, sted og dag til en liten Cloudflare Worker med D1, vist etter minst to meldinger, merket
«Meldt av brukere»). **Venter på eieren:** svar på de fire spørsmålene nederst i planen.

## Oppsummering 2026-12-18: sjøfiskene får tegninger

**Gjort (gren `claude/sjoarter`, v1.0.254):** sjekket først at sjøartene ikke var under arbeid i den
andre økta (ingen gren eller PR; spurte økta, eieren sa «sett i gang»). Tegninger i `arter.js` for
torsk, lyr, sei, makrell, leppefisk (berggylt), flyndre (ovenfra, ny animasjon «grav»), steinbit og
horngjel; sjøørret bruker laks. `arterVedPlassen` og `sjøArterHtml` i `sjofiske.js`: arter kommunens
tekst nevner (61 av 96 plasser; kveite tatt ut etter eieren), pluss arter du har logget på plassen
(«Din fangst», fylles inn i `[data-sjo-arter]` fra `åpneSjø`). Bare når «Sjøfiske fra land» er på
(`medArter: visSjø`). Måker i ulik størrelse (PR #90) er live i v1.0.244.
**Testet:** `npx vitest run` (126), `npx playwright test` (28); Playwright: sjøplass 10 (lyr,
flyndre, sjøørret) i lys og mørk, animasjonene, ingen artsliste uten sjøfiske, logget hyse og lyr →
«Hyse – Din fangst», lyr ikke dobbelt. Konsollen uten feil. **Ikke testet på telefon.**

## Oppsummering 2026-12-18: måker i ulik størrelse, også under flyging i 3D

**Gjort (gren `claude/maaker-storrelse`, v1.0.243):** `--maake-skala` 0,5–1 per måke, 35 % av måkene
20–25 s over skjermen (`MÅKE_SEIN_*`), og `planleggMåke3d` slipper måker også mens kameraet beveger
seg («Fly veien», «Fly rundt»); `slippMåke` bruker midten av skjermen når plassen er utenfor bildet.
Roligere glitter og tydeligere bobler (PR #89) er live i v1.0.242.
**Testet:** `npx vitest run` (126), `npx playwright test` (28); Playwright: fem måker under «Fly
rundt» i 3D (skala 0,51–0,99), jevn bevegelse målt (0,82 px per bilde hvert bilde for en måke på
24,5 s). **Ikke testet på telefon.**

## Oppsummering 2026-12-18: roligere solglitter

**Gjort (gren `claude/glitter`, v1.0.240):** eieren: glimtene var spredt langt fra sjøplassen og kunne
blinke saktere. `GLITTER_VALG` 22–75 px (før 30–170), 7 glimt, 5–9 s per glimt (`GLITTER_TID_*`),
roligere `sjo-glitter`-animasjon. Måkene (PR #87) er live i v1.0.239. Også: boblene ved fiskene litt tydeligere
(`BOBLEFARGE` #2f75ad i `arter.js`, lysere #6fb3e6 i mørkt tema i `style.css`).
**Testet:** `npx vitest run`, `npx playwright test`, Playwright-video i 3D ved Blikshavn og
Mortholmen (7 glimt like ved plassen), konsollen uten feil. **Ikke testet på telefon.**

## Oppsummering 2026-12-18: flere måkesilhuetter

**Gjort (gren `claude/maaker`, v1.0.236):** eieren: «måkeanimasjonen er bra», men ønsket ulike
silhuetter, saktere flukt og ny vinkel når man står lenge i ro, fortsatt med ujevne mellomrom.
`MÅKE_VINGER` i `sjopynt.js` (glid, albue, seil, slag; høyre vinge speiles), flytid 13–18 s
(`--maake-tid`), og `slippMåke` tar forrige retning og velger en ny minst 70° unna (første fra siden).
Brenningen er borte og mindre glitter langt unna er live i v1.0.229 (PR #85).
**Testet:** `npx vitest run` (125), `npx playwright test` (28), Playwright med kort pause: sju måker
fra ulike retninger, konsollen uten feil. **Ikke testet på telefon.**

## Oppsummering 2026-12-18: brenningen tatt bort

**Gjort (gren `claude/fjern-brenning`, v1.0.226):** eieren likte ikke brenningen langs stranden
(«ser ikke bra ut»), så `lagBrenning` og alt som hørte til, er fjernet fra `sjopynt.js`, `app.js` og
`style.css`. Måkene (kart og 3D) og solglitteret (3D) er igjen. Glitteret var for stort langt unna:
`glitterSkala` (sjopynt.js) krymper det fra zoom 15,5 og ut til 35 % på zoom 12 (`--glitter-skala`).
Testet: 10 px nær, 4 px etter tre trykk på zoom ut. Sjølivet (PR #82) er live i v1.0.225.
**Neste:** duppen i Fisketider (nr. 5 i plans/mindre.md).

## Oppsummering 2026-12-18: fiskevak og liv ved sjøfiskeplassene

**Gjort (gren `claude/sjo-bolger`, v1.0.224):** fiskevak (enkle ringsett med ujevne mellomrom mens et
vann står åpent, kart og 3D, `planleggVak`/`planleggVak3d`). Ved sjøplassene: skumkant langs stranden
i kartet (`finnStrand` i ny `public/sjopynt.js` leser stranden i Kartverkets kart på zoom 16; land må
være lyst, så tekst i sjøen ikke regnes som land), solglitter i 3D når sola er oppe (klassen
`sol-oppe` på kartet) og små måker sett ovenfra som seiler over (`slippMåke`). De rullende bølgene
(eieren: ikke realistiske nok) er fjernet. Etter eierens tilbakemelding: måken hakket (skyggefilteret er fjernet,
egen grafikk-lag med `will-change`/`translate3d`), og skum ved tjern inne på land (stranden må nå ha
vann 40 m utover, `STRAND_SJØ_DYBDE`). Skumdottene ble så byttet ut med brenning (eieren: «ser ut som noe
annet enn bølger», «mye saktere»): `lagBrenning` regner avstand til land for sjøen rundt plassen
(største sammenhengende vannflate, avfasings-avstand) og tegner bølgelinjer som følger kysten i et
lerret, 15 bilder i sekundet, ny linje hvert 6. s. Eieren: måken ser bra ut. `sjopynt.js` er i `SHELL_FILES` og kildetabellen i DESIGN.md.
**Ringer i 3D (PR #76)** er live i v1.0.211. Eieren så ikke fiskevak på Tistreivannet: det var ikke
publisert ennå.
**Testet:** `npx vitest run` (125), `npx playwright test` (26), egne Playwright-kjøringer på
iPhone-størrelse (Aksnesvatnet: vak etter 12, 20, 25, 30 s; Blikshavn og Mortholmen: 24 skumdotter
langs land, måke, skummet borte når infoboksen lukkes; 3D Blikshavn: 9 glimt, måke). Konsollen uten
feil. **Ikke testet på ekte telefon.**

## Oppsummering 2026-12-18: turstier (turplan del A)

**Gjort (gren `claude/turstier`, v1.0.250):** `npm run tur:hent` henter Kartverkets merkede fotruter
(Turrutebasen, CC BY 4.0) til `public/data/turer.json` (312 biter, 61 km, 12 navngitte ruter).
Tillegget «Turstier» i tegnforklaringen (`public/turer.js`, `vis-turer`), infoboks per sti, `#tur-<nr>`,
stiene i 3D og `3d.html?tur=<nr>`. Kodelista (gradering, rute følger) er lest i WFS-skjemaet.
**Høydene i 3D:** eieren så ×1,8, ×1,4 og ×1,0 og valgte ×1,2 (`TERRENG_FORSTERKNING`, v1.0.250).
«Fly rundt» zoomer inn til minst 13 først (`FLY_MIN_ZOOM`). «Fly veien» snur bare ved store
retningsendringer (`hovedKurs` i `rute.js`, 30°, ser 5 steg à 150 m fram).
**Live:** v1.0.251 (PR #91: turstier, høyder ×1,2, zoom før «Fly rundt», roligere «Fly veien»).
**Tegninger og animasjoner for sjøartene** gjøres i en annen tråd (eieren 2026-12-18). Ikke rør
`public/arter.js` eller sjøartene her, så trådene ikke endrer de samme filene.
**Trim- og joggeløyper:** ingen åpen kilde med linjer (Strava, Komoot m.fl. bare lenker); notert i
`plans/turer.md`. Overpass svarte ikke fra skyøkta (OSM ikke sjekket).
**Testet:** vitest (129), Playwright (32), skjermbilder 390 px og bred, lys og mørk, konsollen uten feil.
**Ikke testet på iPad eller telefon.**

## Oppsummering 2026-12-18: gåstykket til sjøplasser rundt vann, dempet vei i 3D

**Gjort (gren `claude/sjo-gangvei`, v1.0.234):** eieren så at gåstykket til Stoknes gikk over en vik.
Sjøplassene hoppet over sjekken som finner en vei rundt vann; nå brukes den, med mål i selve plassen
(`tilPunkt` i `finnGangvei`/`gangveiTil`). Ekte data fra Kopervik: Stoknes 0,3 km rundt viken
(tegnet på Kartverkets kart). Veien i 3D er tynnere og dempet rosa (`RUTE_FARGE_3D` i `3d.js`),
eieren ønsket det; kartet er uendret. **Testet:** vitest, Playwright, skjermbilder før og etter.
**Ikke testet på iPad.**

## Oppsummering 2026-12-18: valgt rute følger med til 3D

**Gjort (gren `claude/rute-til-3d`, v1.0.216):** eieren fikk tre ruter til Røyningsvatnet i kartet, men
3D viste alltid den første. Ruteboksen har nå «Fly veien i 3D» (`lenke3d` i `app.js`), og «Se i 3D» i
infoboksen tar med ruta når den vises til det vannet. 3D leser `?fra=lng,lat&rute=n&fly=1`
(`ruteFraAdressen` i `3d.js`), henter rutevalgene på nytt fra samme startsted og viser nr. `n`.
**Testet:** `npx vitest run` (125), `npx playwright test` (28, to nye sjekker), ekte Esri-ruter fra
Kopervik til Røyningsvatnet: rute 2 av 3 («fra sørøst») i kartet ga samme rute og «Fly veien» i 3D,
390 px og 1280 px, lys og mørk, konsollen uten feil. **Ikke testet på iPad eller telefon.**
**Live:** v1.0.217 (PR #83), sjekket med `versjon.json`. Ikke bekreftet av eieren.
**Turplanen** står i `plans/turer.md` (PR #84) og venter på eieren. Kildene er sjekket: Kartverkets
Turrutebasen har om lag 62 km merkede fotruter på Karmøy (CC BY 4.0, CORS `*`). UT.no, Stikk UT!
og Peakbook kan bare lenkes til. Kommunens turkart er en WMS fra Norkart uten oppgitte vilkår.
For å lese kildene ble overpass-api.de, wfs.geonorge.no, ut.no og kommunekart.com lagt til i
miljøet «om-sorg» (eieren godkjente). Overpass svarte likevel ikke.

## Oppsummering 2026-12-18: ringer i vannet også i 3D

**Gjort (gren `claude/ringer-3d`, v1.0.206):** valget av steder i vannet er flyttet til en felles modul
`public/ringer.js` (`finnRingSteder`, også i `SHELL_FILES`). Kartet (`visRinger` i `app.js`) og 3D
(`visRinger3d` i `3d.js`) bruker den. I 3D vises ringene når kameraet står stille (første `idle`, og
`moveend` etter `velgVann`), som MapLibre-markører med `pitchAlignment: "map"`. Etter eierens
tilbakemelding (for store, gikk inn på land, kunne være saktere): mindre og saktere ringer i
`3d.css` (`RINGER_3D_TID` 4 s), steder regnet langs bakken (`bakkePunkt`) og sjekket for vann ut
til ringens kant (`kant` i `finnRingSteder`). Ved bytte av vann i 3D kom ringene før kameraet fløy
(eieren så ingen ringer); nå venter `velgVann` på `moveend` etter `flyTo`. Testet: bytte til
Vassbrekkevatnet ga ringer tre steder etter om lag 3 s. Ingen ringer ved sjøplassene i 3D.
**Ringer i kartet (PR #73)** er live i v1.0.194, ikke bekreftet av eieren ennå.
**Testet:** `npx vitest run` (122), `npx playwright test` (22), egne Playwright-kjøringer på
iPhone-størrelse i lys og mørk modus for kartet og 3D (tre steder i Aksnesvatnet, konsollen uten
feil). **Ikke testet på ekte telefon.**
**Lærdom:** `npx playwright test` stopper `wrangler dev` på port 8787; start den på nytt etterpå.

## Oppsummering 2026-12-18: ringer i vannet

**Gjort (gren `claude/ringer-i-vannet`, v1.0.193):** når et vann åpnes, brer ujevne ringer seg ut ved
markøren og ved opptil to andre steder i vannet (`visRinger` i `public/app.js`, CSS etter
`.vann-marker.selected` i `public/style.css`). Vannene har ingen flate i dataene, så stedene velges
blant 30 tilfeldige punkter 22–70 px fra markøren (regnet på zoomen kartet flyr til, `vannZoom`),
der både punktet og midten mellom det og markøren er vann (`erVannVed` fra `vannkart.js`).
**Rekord (PR #71)** er live i v1.0.186, ikke bekreftet av eieren ennå.
**Testet:** `npx vitest run` (119), `npx playwright test` (18), egen Playwright-kjøring på
iPhone-størrelse i lys og mørk modus (Aksnesvatnet: tre steder, alle i vannet; konsollen uten feil;
ingen ringer ved redusert bevegelse). **Ikke testet på ekte telefon.**
**Idé fra eieren:** bølger ved sjøfiskeplasser når sjøfiske (annen økt) er ferdig – i plans/mindre.md.

## Oppsummering 2026-12-18: ny rekord feires

**Gjort (gren `claude/rekord-krone`, v1.0.185):** ny rekord i en art feires i «Største fisk per art»
med krone, bølge og «Ny rekord!» (`erNyRekord` og `REKORD_PYNT` i `public/logg.js`, CSS under
«Ny rekord» i `public/style.css`). Bygger på samme `localStorage`-liste som merkene
(`rekord:<art>:<rad-id>`); feires bare når en tidligere feiret rekord i samme art har lavere rad-id.
**Merker (PR #69)** er live i v1.0.182, ikke bekreftet av eieren ennå.
**Testet:** `npx vitest run` (119), `npx playwright test` (18), egen Playwright-kjøring på
iPhone-størrelse i lys og mørk modus (abbor 300 g, 200 g, 500 g: bare 500 g feires, én gang;
konsollen uten feil). **Ikke testet på ekte telefon.**

## Oppsummering 2026-12-18: nye merker feires

**Gjort (gren `claude/merke-glimt`, v1.0.181):** merker og nådde sesongmål som er nye siden sist
«Min logg» ble vist, spretter inn med glimt, ring og stjerne (`nyeÅFeire` i `public/logg.js`, CSS
etter `.mål-linje.nådd` i `public/style.css`). Feirede id-er ligger i `localStorage`
(`feirede-merker`), ikke i databasen eller backup; første gang lagres alt uten feiring.
**Fangst i håven (PR #68)** er live i v1.0.176, ikke bekreftet av eieren ennå.
**Testet:** `npx vitest run` (119), `npx playwright test` (18), egen Playwright-kjøring på
iPhone-størrelse i lys og mørk modus (mål satt til 1 fisk, logget abbor: «Første fisk» og målet
feires, ingen ny feiring ved ny åpning, konsollen uten feil). **Ikke testet på ekte telefon.**
**Lærdom:** kjør `npm ci` på nytt når `package.json` har fått nye pakker (`@playwright/test`).

## Oppsummering 2026-12-18: fangst i håven

**Gjort (gren `claude/fangst-haav`, v1.0.175):** når en ny fangst lagres, vises et lite kort over
kartet der fisken svømmer inn i en håv som løftes opp (`visHåv` i `public/logg.js`, CSS under
«Fangst i håven» i `public/style.css`, 2,6 s). Ikke ved redigering, ikke ved redusert bevegelse.
**Testet:** `npx vitest run`, Playwright på iPhone-størrelse i lys og mørk modus (lagret ørret og
gjedde, konsollen uten feil, elementet fjernes etterpå, ingen håv ved redusert bevegelse).
**Venter på eieren:** godkjenning av videoen før sammenslåing. **Ikke testet på ekte telefon.**

## Oppsummering 2026-12-18: mer naturlige fisketegninger

**Gjort (gren `claude/fiskearter-realistiske`, v1.0.173):** halvrealistiske tegninger av alle
artene i `public/arter.js` (fargeovergang rygg → buk med egen gradient-id per tegning, kontur,
øye med pupill, gjellelokk, sidelinje, artstrekk), avrundede finner og haler, mindre øyne på laks
og gjedde, og egen tegning av stingsild (olivenbrun flekkete rygg, sølvblanke sider). Animasjonene
er uendret. **Bekreftet av eieren:** ba om publisering etter tre runder med rettinger.
**Testet:** `npx vitest run`, Playwright (sammenligningsark i lys og mørk, infoboksen med
animasjoner). **Ikke testet på ekte telefon.**
**Neste:** de seks små animasjonene i [plans/mindre.md](../../plans/mindre.md), i den rekkefølgen.

## Tidligere: Oppsummering 2026-12-17 kveld (slutt på økta)

**Claude: si dette til Hallgeir først, kort.** Vis gjøremålene som venter på ham, og spør hva han
vil gjøre.

**Live:** v1.0.154 på <https://karmoyfiske.hallgeirolsen.com> (commit dd73e18, sjekket med
`versjon.json` 2026-12-17). Pull requestene etter den (#60 og denne) er rene notat-endringer.

**Siden ettermiddagsoppsummeringen (under):** PR #53, #54, #57 (Fisketider, månetid, ørret fra
NINA), Haugalandet-repoet med Bokn (PR #55/#56 her, PR #1–#6 der) og stripene i 3D (PR #59).
Detaljer i avsnittene «Senere samme dag» og «Bekreftet av eieren» under.

**2026-12-18, ikke bekreftet av eieren:** regnet hakket på iPad med «Spill av dagen» og «Fly rundt»
samtidig (eieren). Målt i Chromium med iPad-størrelse (1180×820, ×2): regnet la til tre lag på
3540×~1000 CSS-px (om lag 180 MB), nå 1804 bred (om lag halvparten). I tillegg: ingen ny tegning av
regnmønsteret under avspilling (klassen `opphold` i stedet for `hidden`), og `--regn`/`--skrå` er
erstattet med `opacity` og `transform` satt rett på elementene og bare ved endring. Bildetid kan ikke
måles her (SwiftShader tegner terrenget på prosessoren, ca. 400 ms per bilde med og uten regn).
Regnrettingen er PR #62. Stopp i «Fly rundt» beholder nå vinkelen (eieren: «ønskelig å beholde den
vinkelen»), PR for v1.0.161. Rutevalg A og B gjort (v1.0.165, ikke bekreftet av eieren; testet med ekte Esri fra Kopervik: Nedre
Buadalsvatnet gir «fra vest» som forslag 2). Del C (gangvei rundt vann, `public/gangvei.js`) gjort i v1.0.179, ikke bekreftet av eieren. Plan
[rutevalg](../../plans/rutevalg.md): D venter: eieren fant feil side ved Nedre Buadalsvatnet
(enklere fra vest) og gåstykke over Brekkevatnet til Tistreivatnet; venter på eierens valg. Haugesund venter (eieren). GitHub-budsjettene på 0 dollar skal stå: de stopper bare betalt bruk.

Sjøfiske fra land som tillegg gjort i v1.0.187 (ikke bekreftet av eieren): 96 plasser fra kommunens kart,
av/på i Tegnforklaringen. Plan [sjøfiske](../../plans/sjofiske.md) (del 3 logg og 4 tidevann venter).
Varaneset (dobbelt nr. 65 i tabellen) er utelatt.
Logg på sjøplasser gjort i v1.0.189 (ikke bekreftet av eieren). 3D for sjøplassene gjort i v1.0.196 (ikke bekreftet). Posisjonene rettet mot Kartverkets kyst i v1.0.200 (eieren fant
Mortholmen Ytre i sjøen). Flo og fjære i infoboksen for sjøplassene i v1.0.212 (Kartverket).
Neste: tegninger og animasjoner for sjøartene (eieren ba om det).

**Bekreftet av eieren i kveld:** den stiplede streken over sjøen sør for Kopervik er borte (PR #59).

**Ikke bekreftet av eieren:** PR #53, #54 og #57 (sett bare i Playwright), regnet etter PR #49.

**Venter på eieren:**
- Bokn: svar fra Bokn kommune om fiskerett og fiskekort; publisering av Haugalandet-appen senere
  (egen Worker via Cloudflare «Import a repository»; Esri-rutenøkkelen virker ikke på nytt domene).
- Slett gamle `claude/…`-grener, slå av grenbygg i Cloudflare, vurder Web Analytics, forny begge
  Esri-nøklene før **15.12.2027** (se lista under).

**Forslag til neste steg (eieren bestemmer):** stigning i gangtiden i 3D, minifisert SQLite, dele
`public/3d.js` (nå 1027 linjer), og resten i [plans/todo.md](../../plans/todo.md).

**Lærdom i kveld:**
- Før du «retter» en stripe i kartet: sjekk Kartverkets topokart og flyfotoet ovenfra. Stripene ved
  Vormedalsvatnet var kraftledninger, ikke feil.
- Finn ut hvilket lag som lager feilen ved å skjule ett og ett lag (`setLayoutProperty`), snu
  kameraet og sette forsterkningen nær 0. Skann høydeflisene på alle zoomnivåer som brukes; feilen
  sør for Kopervik fantes bare på zoom 15.
- MapLibres zoom gjelder 512-pikslers fliser: én Terrarium-piksel på zoom z er 2^(Z−z+1) skjermpiksler.

## Tidligere: Oppsummering 2026-12-17 ettermiddag

**Live:** v1.0.150 på <https://karmoyfiske.hallgeirolsen.com> (commit 048efd4, sjekket med
`versjon.json` 2026-12-17). Alle punktene eieren ba om i dag er gjort, og lista i
[plans/todo.md](../../plans/todo.md) er oppdatert.

**Senere samme dag (etter oppsummeringen), ikke bekreftet av eieren:**
- PR #53 Fisketider viser «Beste vinduer» med ★ for de beste (`besteVinduer` i `huggtabell.js`), og
  vinduene er markert over døgnbåndet. Perioder til midnatt vises som «24:00».
- PR #54 «Lang månetid» og «kort månetid» i stedet for hoved- og biperiode.
- PR #57 Seks vann fikk ørret fra NINA (Kvalavågstjørna, Midtra Fotvatnet, Grasvatnet,
  Spannavatnet, Killingtjørna, Johannesvatnet): funn uten oppgitt nøyaktighet kobles nå innen 100 m,
  og stedsnavn vinner over nærhet. Funnet ved å sammenligne med pelgo.no.
- PR #55/#56 Planen for flere kommuner er flyttet til et eget privat repo,
  **hallgeiro/haugalandet-fiskeapp** («så det ikke blandes inn i Karmøy ennå»). Der er Bokn lagt inn
  (36 vann, gule, «Kontakt grunneier», arter fra GBIF, forumtips om fiskekort). Ikke publisert;
  eieren sjekker fiskeretten med Bokn kommune og tar publisering senere. Se
  `docs/sesjonsnotat.md` i det repoet.
- Skymiljøet fikk også verter for kildesjekken: bokn.kommune.no, nrshf.no, docplayer.me,
  mittfiske.no, finnfisk.no, pelgo.no, fiskekortguide.no, krokivannet.no, fiskersiden.no,
  api.gbif.org og ws.geonorge.no.

**Bekreftet av eieren 2026-12-17:**
- Striper i 3D (eierens iPad-bilder): ved Vormedalsvatnet er de lyse båndene to kraftledninger
  (ryddet gate i skogen, ledningene glinser på flyfotoet over vannet) – ingen feil, ingen endring.
  Sør for Kopervik var den stiplede streken over sjøen feil i Terrarium-flisene på zoom 15
  (enkeltpunkter på −5 000 til −17 000 m på rette linjer i sjøen). `public/terreng.js` retter dem
  via egen protokoll `terreng://` for både terrenget og skyggeleggingen (PR #59, live v1.0.154).
  Eieren har bekreftet at streken er borte på iPad.
  Lærdom: MapLibres «skjørt» (loddrette vegger i flisekanter, `getSkirtLength`) gir gardiner når
  flyfotoet skjules, men synes ikke i vanlig visning; glatting av høydene hjalp ikke.
- Lysprikker i vannet og rutenett ved start av «Fly rundt» er rettet (PR #44, eieren: «ser bra ut
  nå»). Årsaker: innsjøfargen på zoom 16 i Kartverkets kart (220,242,242) ble ikke kjent igjen;
  grove fliser var lysere enn fine og ble vist forstørret mens nye fliser lastet; gløden ble kuttet
  i flisekanten. Nå: lik størrelse på alle zoomnivåer, lys fra nabocellene, vannmaske som visker ut
  alt lys over vann (`vannMaske` i `vannkart.js`).

**Gjort i dag, ikke bekreftet av eieren** (testet med Playwright på mobil og bred skjerm, lys og mørk):
- PR #41 «Gode tider i dag» i infoboksen. PR #42 kompakt 3D-panel som folder seg sammen under flyging.
- PR #43 skarpere NASA-lys, høyder ×1,8 (10 % mindre), «Fly veien» fortsetter med «Fly rundt».
- PR #44 også: opprydding (`public/felles.js`: `esc`, `STATUS`, `KARMØY_OMRÅDE`).
- PR #45 rask oppstart ved dårlig dekning: 16 s → 3,3 s og 42 s → 4,7 s (målt på live). Service
  workeren tar hele appen fra lagret kopi når nettet ikke svarer innen 1,5 s; vann-data venter høyst 3 s.
- PR #46 gangtid i terrenget (DNTs 3,5 km/t, uten stigning og pauser).
- PR #47 dine fangster i 3D (🐟 der fiskeplassen er lagret, antall under navnet).
- PR #48 været i 3D (skyer, regn, vindpil; varselet i `public/varsel.js`, nå med nedbør). Eieren så
  det live og syntes regnet var for jevnt; PR #49 gjorde regnet ujevnt (tre lag, byger, helling med
  vinden). Ikke sett av eieren etter #49. Testet med ekte varsel bare én gang (Open-Meteo svarer 429
  til testmiljøet etter noen få kall).
- PR #50 beste tid på året per art fra SNL, NJFF og Lovdata (`public/sesong.js`), og at ål er fredet.
  Ikke funnet: noe for Karmøy/Rogaland spesielt, regional fredningstid, stingsild.
- PR #51 nettlesertester (Playwright, `e2e/`) i sjekken «Tester»: 16 av 16 grønne på GitHub.

**Venter på eieren:**
- Prøv på telefonen (lukk appen helt først): oppstart ved vannet, gangtid, fangster og vær i 3D,
  regnet, «Årstiden» i Fisketider.
- Slett gamle `claude/…`-grener på GitHub (proxyen her kan ikke slette grener), særlig
  `claude/flyfoto` og `claude/plan-uten-nett`.
- Slå av grenbygg i Cloudflare (Workers → karmoy-fiskeapp → Settings → Build → Branch control), så
  «Workers Builds» ikke gir rødt kryss på pull requester.
- Vurder å slå av Cloudflare Web Analytics hvis den ikke brukes (hentes ved hver oppstart).
- Forny **begge** Esri-nøklene før **15.12.2027** (se under).

**Forslag til neste steg (eieren bestemmer):** stigning i gangtiden i 3D (DNT: +15 min per 100 m),
minifisert SQLite (−90 kB første gang), dele `public/3d.js` (nå 1017 linjer), og resten i
[plans/todo.md](../../plans/todo.md).

**Skymiljøet «om-sorg»** fikk i dag også `api.open-meteo.com`, `snl.no`, `njff.no`, `www.njff.no`,
`www.miljodirektoratet.no`, `tips.inatur.no` og `www.inatur.no` (eieren godkjente).

**Lærdom 2026-12-17:**
- Feil som hurtigbufres, gir feil som «kommer og går». `hentKartPiksler` husket en mislykket
  henting og tegnet da lys uten vannmaske. Husk aldri feil; prøv igjen og begrens samtidige kall.
- MapLibre viser grove fliser forstørret mens fine lastes. Laget må se likt ut på alle zoomnivåer,
  ellers blir det rutenett. Tegn også det som rekker inn fra nabofliser.
- Kartverkets farger er ulike per zoomnivå (innsjø, tekst). Sjekk fargene på alle nivåene som brukes.
- «Nettet først» med frist per fil ga lang oppstart med dårlig dekning, fordi filene lastes etter
  hverandre. Mål med forsinkelse på serveren (Playwright `context.route`), og vent til service
  workeren styrer siden før «andre besøk» måles.
- Open-Meteo gir 429 til testmiljøet etter noen kall: test med falskt varsel (se `e2e/hjelp.mjs`).
- WebFetch følger nettverkslisten i miljøet; legg til verter med update_environment.
- `npm run dev &` i et vanlig skall stopper når kommandoen er ferdig; start den med
  `run_in_background`.
- Nettlesertester av 3D på GitHub: vent til kartet er lastet (statuslinja), ikke til alt er tegnet
  («3d-klar» tok over ett minutt med SwiftShader).

## Tidligere: Oppsummering 2026-12-16 (slutt på økta)

**Live:** v1.0.108 på <https://karmoyfiske.hallgeirolsen.com> (commit cbe8882, sjekket med
`versjon.json` 2026-12-16 kl. 19.43 UTC).

**Gjort og bekreftet av eieren 2026-12-16 (PR #24–#38):**
- **3D-visning** (`/3d.html?vann=<id>`, knapp «Se i 3D» i infoboksen): terreng, flyfoto, sol for valgt
  klokkeslett, «Spill av dagen», «Fly rundt» (62° under flyging, tilbake til 72°), fartsvalg, bytt
  vann ved å trykke på navnelapper. Eieren: går raskt nok, kontrasten er god, flyging og bytte virker.
- **Nattlys i 3D:** simulerte lysprikker etter NASA-nattlys med variasjon i styrke og størrelse
  (`public/nattlys.js`), holdt unna vann, tekst på vann og myr (`public/vannkart.js`, Kartverkets
  kart). Eieren: prikkene er borte fra vannene, også Tjøsvollvatnet.
- **Veien til vannet** i kart og 3D med «Fly veien» (`public/rute.js`, Esri routing med egen nøkkel).
  Startsted: min posisjon, valgt sted i kartet eller sist valgte. Stopper ved vannkanten; stykket
  i terrenget er stiplet. Eieren: ok.
- **Fiskeanimasjoner** i infoboksen (egen sky-økt, PR #31 og #33): fast animasjon per art, 2,8 s, og
  rolige bobler mens infoboksen er åpen. Eieren: ok.

**Ikke testet av Claude på ekte telefon** (alt over er testet med Playwright på iPhone-størrelse i
lys og mørk modus; eieren har prøvd det på telefonen).

**Droppet av eieren 2026-12-16:** mer lagring for bruk uten nett. Planen ble skrevet (Kartverkets
vilkår krever særskilt tillatelse for å kopiere kartet på zoom 12–20), men eieren stoppet den.
`plans/uten-nett.md` står med status «Forslag» etter eierens ønske («la det ligge»). Commiten med
den nye planteksten ligger bare på grenen `claude/plan-uten-nett` (ingen pull request).

**Venter på eieren:**
- Slett grenene `claude/flyfoto` og `claude/plan-uten-nett` på GitHub (proxyen her kan ikke slette
  grener). Eventuelt også de sammenslåtte `claude/…`-grenene fra i dag.
- Forny **begge** Esri-nøklene (flyfoto og rute) før **15.12.2027**, se under.

**Forslag til neste steg (eieren bestemmer):** se «Forslag til forbedringer» og «Opprydding i
koden» i [plans/todo.md](../../plans/todo.md) (lagt inn 2026-12-16 etter ønske fra eieren), og synlig
«© Kartverket» under tittelen ([plan](../../plans/kartkreditering.md)).

**Lærdom:**
- Python-skript: `open(f, "w")` tømmer fila før den leses. PR #29 tømte `plans/README.md` slik;
  gjenopprettet i PR #32. Les fila først, skriv etterpå.
- Med 3D-terreng i MapLibre koster hver endring i et terrenglag en full ny tegning av terrenget.
  Legg det som endres ofte, utenfor terrenget (CSS-lag, himmel).
- Proxy-porten endres når økta starter på nytt: Playwright må bruke `process.env.HTTPS_PROXY`.
- Nye eksterne verter legges til i miljøet «om-sorg» med update_environment.
- Esri rute-nøkkelen håndheves på `Referer`: fra `localhost` svarer Esri «Invalid Token». I
  Playwright: hent ruta med `route.fetch` og `referer: https://karmoyfiske.hallgeirolsen.com/`.
- Playwright-ruter (`page.route`) ser ikke forespørsler som service workeren tar; bruk
  `serviceWorkers: "block"` når en test skal endre appens egne filer.

Tidligere i økta (PR #24–#25): 3D-prototypen og forrige oppsummering. Tidligere samme dag (PR #11–#23, bekreftet av eieren): arbeidsregler og sjekken «Tester», statistikk
og merker, sesongmål, flyfoto og Nedre Buadalsvatnet til Vest-Karmøy. Se CHANGELOG.

**Bestemt av eieren 2026-12-16:** Claude slår sammen pull requester selv når «Tester» er grønn
(alternativ A, som i Filmtips og Samler). Spør først ved diskusjon eller usikkerhet om løsningen.

**Venter på eieren:**
- Synlig «© Kartverket» under tittelen ([plan](../../plans/kartkreditering.md)): eieren bestemmer.
- Kontaktinfo til grunneierlagene og grunneierlag for Avaldsnes, hvis eieren skaffer dem.

**Venter på noe annet:**
- Omriss av vann fra OpenStreetMap ([plan](../../plans/osm-omriss.md)): Overpass må svare.
- Finn grunneier ([plan](../../plans/finn-grunneier.md)): tilgang til Geonorge og riktig lenke til
  Kartverkets eiendomsoppslag.

**Ikke testet / ikke bekreftet:**
- Sjekken «Tester» kjører og er grønn (PR #11 og `main`). Testene dekker importskriptet, astro
  og huggtabellen, ikke selve kartet eller loggen i nettleseren.
- Skymiljøet «om-sorg» har nå `cache.kartverket.no`, `ibasemaps-api.arcgis.com`,
  `s3.amazonaws.com`, `gibs.earthdata.nasa.gov` og `route-api.arcgis.com` i nettverkslisten.

**Avklart:** knappen «Regler & kort» nederst ser nå ut som de andre knappene (eieren ønsket det,
v1.0.54).

**Rute-nøkkel (PR #32):** egen Esri-nøkkel «Karmøy Fiskevann rute» (`ESRI_RUTE_NØKKEL` i
`public/nokler.js`), bare privilegiet Routing, samme referrer. **Bekreftet av eieren 2026-12-16:**
pay-as-you-go er av, og nøkkelen utløper 15.12.2027, samme dag som flyfoto-nøkkelen. **Før det:
forny begge nøklene** («Regenerate API key» i portalen) og bytt dem i `nokler.js`.

**Flyfoto (PR #17):** Kartverkets «Norge i bilder» er bare for Norge digitalt-partnere, så appen
bruker Esri World Imagery via `ibasemaps-api.arcgis.com` med eierens API-nøkkel (ArcGIS Location
Platform, «Public application», privilegiet Basemaps, referrer `https://karmoyfiske.hallgeirolsen.com`).
Nøkkelen står i `public/nokler.js` (`ESRI_NØKKEL`); den er laget for å ligge åpent i nettsider.
- **Utløper 15.12.2027.** Før det: «Regenerate API key» på nøkkelens side i portalen (Content →
  My content → «Karmøy Fiskevann flyfoto») og bytt nøkkelen i koden. Del aldri «Client Secret».
- **Referrer:** riktig satt i portalen (sjekket av eieren 2026-12-16), men testkall mot kartbildene
  med annen Referer fikk likevel bilder. Esri ser altså ikke ut til å håndheve den for disse flisene.
  Ikke endre Referrers (det ugyldiggjør nøkkelen). Følg med på bruken i Esri-oversikten; ved misbruk:
  «Regenerate API key» og bytt nøkkelen i koden.
- Esris vilkår tillater ikke lagring for bruk uten nett; service workeren lagrer ikke flyfotoflisene.
- Grenen `claude/flyfoto` er et gammelt utkast uten nøkkel og kan slettes.

**Statistikk og merker (PR #14):** ny logikk i `public/merker.js` med tester i
`test/merker.spec.mjs`. Vann du har fisket i får lilla ring på kartet (PR #15). Sesongmål og årsoppsummering (PR #16; mål lagres i
`meta` som `maal:ÅR` og er med i backupen som `mål`). Topplister og deling med venner krever innlogging og server, som appen ikke har.

**Lærdom:**
- «Workers Builds» feiler alltid på pull requester (PR #7–#11), men går gjennom på `main`. Det
  betyr ikke at endringen er feil. Filmtips hadde det samme til eieren slo av grenbygg i Cloudflare
  (Workers → karmoy-fiskeapp → Settings → Build → Branch control). Forslag til eieren: gjør det
  samme her, så pull requester ikke får rødt kryss.
- Live-adressen `karmoyfiske.hallgeirolsen.com` måtte legges til i nettverkslisten for skymiljøet
  (gjort 2026-12-16 i miljøet «om-sorg»). Miljøet «karmoy-fiskeapp» har ikke adressen.
- MapLibre med 3D-terreng: bruk `transition: { duration: 0 }` i stilen og et eget flagg i stedet
  for `isStyleLoaded()`, ellers kommer lysendringer ett steg for sent (se plans/3d-visning.md).
- `npm test` er `vitest`, som venter på endringer i vanlig terminal. I GitHub Actions og
  skript: bruk `npx vitest run`.

## Status nå

Se [../plans/todo.md](../../plans/todo.md) for hele gjøremålslista. Kort:

| Område | Status |
|---|---|
| Kart, 135 vann, filter på status og art | Live |
| Fiskedagbok med redigering, backup til zip | Live (v1.0.37) |
| Fisketider med vind og skydekke | Live (v1.0.47) |
| Eget domene | Live (v1.0.27) |
| Automatisk publisering fra `main` | Live (v1.0.31) |
| «Se i 3D» med sol, nattlys og «Fly rundt» | Live (v1.0.85–v1.0.106) |
| Veien til vannet i kart og 3D, «Fly veien» | Live (v1.0.94–v1.0.106) |
| Fiskeanimasjoner i infoboksen | Live (v1.0.91–v1.0.98) |
| «Gode tider i dag», årstiden per art, ål fredet | Live (v1.0.114, v1.0.133) |
| Rask oppstart ved dårlig dekning | Live (v1.0.123) |
| Gangtid, fangster og vær i 3D | Live (v1.0.125–v1.0.131) |
| Nettlesertester i «Tester» | Live (v1.0.136) |
| «Beste vinduer» og månetid i Fisketider | Live (v1.0.139–v1.0.141) |
| Feilpunkter i høydedataene rettes i 3D | Live (v1.0.154) |
