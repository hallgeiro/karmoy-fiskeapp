# Sesjonsnotat

Formålet er at neste økt (som ikke husker denne) kan fortsette uten å spørre om det samme igjen.
Les «Start her neste sesjon» først. Endringer står i [../CHANGELOG.md](../CHANGELOG.md), planer i
[../plans/](../plans/README.md) og arkitektur i [../DESIGN.md](../DESIGN.md).

Reglene for dette notatet står i [../CLAUDE.md](../CLAUDE.md): skriv «Oppsummering <dato>» øverst
under «Start her neste sesjon» ved hver pause og slutt på økta, og hold oppstartsprompten nederst
oppdatert. Hold notatet kort: når en ny oppsummering skrives, flyttes alt eldre enn de to nyeste
til `docs/arkiv/` (uendret, nyeste øverst).

## Start her neste sesjon

**Appen heter nå Tur og Fisk og har kommunevalg** (S4, v1.0.555). Alle de åtte kommunene på
Haugalandet er klare: Karmøy, Bokn, Haugesund, Sveio og Utsira, og Tysvær, Vindafjord og Etne fra
v1.0.593. Slik legges en kommune til:
[ny-kommune.md](ny-kommune.md), avsnitt 10. `turogfisk.no` er koblet til og er hovedadressen (v1.0.613;
eieren 2026-12-22: «Turogfisk.no virker»); den gamle adressen sender rett videre dit (v1.0.616, eieren 2026-12-22; ikke prøvd på telefon).
Resten av stegene: [domene.md](domene.md). Se oppsummeringen «Tur og Fisk» under for hva som ikke er
testet.

**Det som gjenstår og det som venter på eieren, står ett sted:**
[../plans/README.md](../plans/README.md). Skriv det ikke om igjen her; oppsummeringene under sier
hva som ble gjort, testet og lært i hver økt.

## Fra en parallell tråd 2026-12-23: navn rundt turer og topper og langs flyturen i 3D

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

## Fra en parallell tråd 2026-12-22: blått vann i flyfotoet og i 3D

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

## Fra en parallell tråd 2026-12-23: ryddigere utseende, 13 forbedringer

Laget i tråden «Foreslå designforbedringer i appen» (derfor ikke en full oppsummering, og ingenting er
flyttet til arkivet her).

- **Gjort (om det er live: se GitHub):** eieren ba om forslag til kosmetiske forbedringer og skrev
  «Ta alle i rekkefølge» om de 13 (v1.0.692). Hva hvert punkt ble til, står i
  [../plans/design.md](../plans/design.md) og i CHANGELOG.
- **Testet:** `npx vitest run` og `npx playwright test --trace off` (appen og 3D). Ny nettlesertest for
  fiskepanelet, tom logg og sonene i reglene. Sett på i Chromium på 390 px i lyst og mørkt tema og på
  1280 px, med før-og-etter-bilder i prosjektmappa (`designforslag/`).
- **Ikke testet:** ikke prøvd på en ekte telefon. Bare Karmøy er sett på; de andre kommunene er dekket
  av testene, ikke av bilder. Strekikonene i årsoppsummeringen og i 3D (været, fangstene) er ikke sett
  på i bilder.
- **Lærdom:** bruk `--tekst-*`, `--radius-*`, `--knapp-kant` og `--trykk-min` i `style.css` og
  `ikon()` fra `public/ikoner.js` i ny kode, ikke egne tall og emoji (DESIGN.md, «Utseende»). En knapp
  inne i en setning skal ikke ha `--trykk-min`: da blir linja høy.

## Fra en parallell tråd 2026-12-22: vannliste, toppliste, og fisk og kart har byttet plass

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

## Fra en parallell tråd 2026-12-22: turene fra Vindafjord kommunes turkart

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
- **Gjenstår:** de 53 turene som ikke er med, se [../plans/vindafjord-kommuneturer.md](../plans/vindafjord-kommuneturer.md).
## Fra en parallell tråd 2026-12-22: «Høyt / Nært» i «Fly turen» og «Fly veien»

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

## Fra en parallell tråd 2026-12-22: turforslag i Haugesund og Sveio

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
  mangler, står i [plans/README.md](../plans/README.md).
## Fra en parallell tråd 2026-12-22: farten i «Fly rundt» byttes med en gang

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

## Fra en parallell tråd 2026-12-22: fiskene har fått tegnefilmer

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

## Fra en parallell tråd 2026-12-22: tips om fiskeplasser fra brukerne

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
- Det som gjenstår, står i [plans/README.md](../plans/README.md).

## Fra en parallell tråd 2026-12-22: sjøfiske fra land i seks kommuner til

- **Sjøfiske (v1.0.620; om den er live: se GitHub):** eieren ba om en oversikt over sjøfiske fra land
  på Haugalandet uten Karmøy, og så «Bruk oversikten til å legge inn sjøfiske i appen». Oversikten
  er et dokument i prosjektet ([lenke](https://claude.ai/artifact/AgxkuyTX2KbykCvcjRSaHk)). I appen: 28 plasser i seks
  kommuner, bare der en kilde sier at det fiskes, med kilde, fredningssone og sjøregler per kommune.
- **Flere plasser (v1.0.623; om den er live: se GitHub):** eieren skrev «det bør være en måte å finne
  flere fiskeplasser på». Fire plasser til med kilde og seks oransje forslag uten kilde for fiske
  (`forslag: true`), med dybde fra Kartverkets dybdekurver. Det som gjenstår, og forslaget om tips fra
  brukerne (ikke bygd), står i [plans/README.md](../plans/README.md).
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
- Det som gjenstår, står i [plans/README.md](../plans/README.md).

## Fra en parallell tråd 2026-12-22: 3D i de sju nye kommunene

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
- **Ikke rettet:** veien til et vann på en øy uten bilvei, se [../plans/README.md](../plans/README.md).
- **Ikke testet:** telefon, og hele flyturen på de lange rutene (Etne 50 km): uten skjermkort
  rakk kameraet et par kilometer på et minutt. Lokalt svarer `/api/vaer` 502 (Workeren når ikke
  Open-Meteo herfra); på den publiserte appen kom været. **Ikke bekreftet av eieren:** noe av dette.
- **Lærdom:** den publiserte appen kan åpnes med Playwright herfra, med kommunen satt i
  `localStorage` før siden lastes. Det er eneste måten å prøve «Fly veien» med ekte ruter på, for
  rutenøkkelen er låst til adressen. `tilstand.kart` nås med `import("/3d-felles.js")` i siden.
  Lokalt gir `npx wrangler dev` ekte kartbilder (`/fliser/`); testserveren har dem ikke.

## Fra en parallell tråd 2026-12-22: sjekken «Publisert og svarer» ble rød uten grunn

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

## Fra en parallell tråd 2026-12-22: Vindafjord, Etne og Tysvær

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
  gjenstår, står i [../plans/README.md](../plans/README.md).

Laget i tråden «Legg inn Vindafjord, Etne og Tysvær» mens andre tråder tok Haugesund, Sveio og
Utsira og søk på tvers (derfor ikke en full oppsummering, og ingenting er flyttet til arkivet her).

- **Gjort (v1.0.593; om den er live: se GitHub):** de tre kommunene kan velges. Vann, turer og
  topper fra Kartverket, arter fra GBIF. Vindafjord: 9 vann med fiskekort og 4 med fritt fiske fra
  kommunens side og Inatur. Etne: Stordalsvatnet, og Etnefjella som tekst. Tysvær: ingen kilde,
  alle «kontakt grunneier». Importen godtar nå fritt fiske for enkeltvann (`FRITT_VANN`).
- **Eieren ga nettverkstilgang** til kommunenes og fiskelagenes sider 2026-12-22, så de er lest.
  Privatpersonene sidene oppgir som selgere, er ikke med. Det som gjenstår, står i
  [../plans/README.md](../plans/README.md).
- **Testet lokalt:** vitest og Playwright (mobil lys, bred mørk), skjermbilder i lyst tema med
  Kartverkets kart på 390 px og bred skjerm, uten feil i konsollen. **Bekreftet av eieren 2026-12-22
  (v1.0.594, PR 172):** «Ser veldig bra ut på mobil». **Ikke testet:** 3D i de tre kommunene.
- **Lærdom:** står i [ny-kommune.md](ny-kommune.md), avsnitt 10 («Erfaringer fra Vindafjord, Etne
  og Tysvær»).
## Fra en parallell tråd 2026-12-22: kildeteksten i 3D starter lukket

Eieren syntes infoteksten som dukker opp en liten stund i 3D var blitt for stor. Det var MapLibres
kildetekst, som sto åpen til kartet var ferdig lastet. Den lukkes nå straks kartet lages (`public/3d.js`,
v1.0.567, PR 129); ⓘ åpner den. Kildene må fortsatt finnes (Esri, Kartverket og Open-Meteo krever
navngiving), så teksten er ikke fjernet. Testet: vitest og Playwright, 390 px og bred skjerm, ingen
konsollfeil. **Ikke bekreftet av eieren, ikke testet på telefon.**

## Fra en parallell tråd 2026-12-22: Fisketider viser svaret først (punkt 4)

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

## Fra en parallell tråd 2026-12-22: Haugesund, Sveio og Utsira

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

## Oppsummering 2026-12-22 (Tur og Fisk: kommunevalg og Bokn, S4)

**Claude: si dette til Hallgeir først, kort.** Appen heter Tur og Fisk og har en kommuneknapp i
tittelen. Karmøy virker som før, og Bokn er første nye kommune. Laget i én pull request fra grenen
`claude/project-thread-ju6ag6` (v1.0.555). **Da dette ble skrevet, var den ikke slått sammen:**
eieren skulle se skjermbildene først. Sjekk GitHub for om den er live.

**Gjort:**
- Én kodebase: `public/kommuner.js` (felles), `public/kommuner/<id>.js` (per kommune),
  `public/kommune.js` (laster den valgte), `scripts/kommuner/<id>.mjs` (vannlister),
  `public/data/<id>/` (data). Karmøys `seed.sql` er flyttet, ikke endret.
- Kommunevalg: knapp i tittelen, valget i `localStorage`, appen lastes på nytt. Uten valg: Karmøy.
- Bokn: 35 vann fra Kartverket (1 fiskekort, 1 forbud, 33 fritt fiske), arter fra GBIF i 21 vann,
  1 merket tur, 60 topper. Ny status «Fritt fiske» (blå). Kontakt: servicetorget i Bokn kommune.
- Serveren: været per kommune (`/api/vaer?kommune=`), områdene dekker hele Haugalandet.

**Eierens valg i denne økta (2026-12-22):** navnet og telefonnummeret til selgeren av fiskekort i
Vatnalandsvatnet vises ikke («vi kan be dem ta kontakt med servicetorget i bokn kommune»); Kartverket
er hovedkilde for vannene i Bokn; de andre vannene i Bokn vises som fritt fiske («Jeg oppfatter
svaret fra bokn som at de andre vannene er fri til å fiske i»); domenene kobles til senere.

**Ikke testet / ikke bekreftet av eieren:**
- Ingenting er prøvd på en ekte telefon. Prøvd i Chromium (390 px og 1280 px, lyst tema).
- Oppgraderingen for en som har appen fra før (gammel service worker, gammel database) er bare
  prøvd i Chromium, ikke på en telefon med ekte logg.
- 3D-siden er ikke sett på for Bokn.
- Forumtipsene om fiskekort i Boknabergvatnet og Arsvatnet (2006–2013, fra Haugalandet-kopien) er
  ikke tatt med, fordi de sier noe annet enn kommunens svar fra 2026. Eieren er spurt, ikke svart.
- At «ellers fritt fiske» er riktig lest, er eierens tolkning av kommunens e-post.

**Etterpå samme dag:** PR 168 ble slått sammen etter eierens ja (v1.0.556 er ute; ikke bekreftet av
eieren på telefon). «Finn kommunen der jeg er» i kommunevalget (v1.0.557, `public/kommunepunkt.js`)
er laget i en egen pull request; prøvd i Chromium med falsk posisjon, ikke på telefon. Søk i alle
kommunene (v1.0.578, `public/sok.js`, `scripts/lag-sok.mjs`, `npm run sok:lag`) er også en egen
pull request; prøvd i Chromium, ikke på telefon. De seks
andre kommunene legges inn i to andre tråder.

**Neste steg:** de seks andre kommunene (kilder: «Fiskekort på Haugalandet», se `plans/README.md`),
og domenene.

**Lærdom:**
- `await` øverst i en modul (`kommune.js`) gjør at `app.js` kan kjøre **etter** `load`. Kode som
  venter på `load`, må sjekke `document.readyState` først (service workeren ble ellers aldri
  registrert).
- Vite (vitest) prøver å tolke `import(\`./kommuner/${id}.js\`)`; skriv `/* @vite-ignore */` foran.
- Filer service workeren ikke forhåndslagrer, kommer ikke i mellomlageret ved første besøk, fordi
  workeren ikke styrer siden ennå. Appen henter dem derfor en gang til ved første `controllerchange`.
- Karmøys `seed.sql` skal være byte for byte lik etter endringer i importen: sammenlign med
  `git diff --stat` etter `npm run vann:hent`.

## Forrige: Oppsummering 2026-12-22 (natt: S5, B7, F7, T4 og F4 fra gjennomgangen)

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

## Eldre oppsummeringer

Alt før dette (gjennomgangen av hele appen, «Fly veien», turer og topper, serverdelen, animasjonene
og øktene 16.–18. desember) står i [arkiv/sesjonsnotat-2026-12.md](arkiv/sesjonsnotat-2026-12.md).
Les arkivet når du skal endre noe i et av de områdene; lærdommen fra øktene står der.
Hva som er live, står i [../CHANGELOG.md](../CHANGELOG.md), og planene i [../plans/](../plans/README.md).

## Oppstartsprompt

Lim inn dette i en ny økt:

> Les `CLAUDE.md` og `docs/sesjonsnotat.md` i `hallgeiro/karmoy-fiskeapp`, og si kort hva som er
> live, hva som venter på meg og hva du foreslår som neste steg. Følg arbeidsmåten i `CLAUDE.md`.
> Alt som gjenstår og venter på meg, står i `plans/README.md` (én liste). Appen heter Tur og Fisk og har
> kommunevalg; neste er de seks andre kommunene på Haugalandet (`docs/ny-kommune.md`, avsnitt 10)
> og domenene (`docs/domene.md`).
> Grensesnitt og hastighet: `plans/grensesnitt.md`. Felles lister (arter, varsler, rettinger):
> `public/lister.js`. Sjekken etter publisering: `scripts/sjekk-publisert.mjs`.
> Eldre oppsummeringer og lærdom: `docs/arkiv/`. 3D-siden: `public/3d.js` og `public/3d-*.js`.
> Verdier per kommune: `public/kommuner/<id>.js`; felles: `public/kommuner.js`; resten av koden
> importerer fra `public/kommune.js` (veiledning: `docs/ny-kommune.md`).
> Animasjoner og fisketegninger: `public/arter.js` (tegninger og `ANIMASJON`), `public/ringer.js`
> (ringer og fiskevak), `public/sjopynt.js` (måker og solglitter), `public/logg.js` (håv, merker,
> rekord) og fiske-delen av `public/style.css`. Turer og topper: `public/turer.js` (turlista),
> `public/turkart.js` (turene i kartet), `public/egentur.js` («Lag egen tur»), `public/toppkart.js`,
> `public/gatur.js`, `public/gangvei.js`, `public/topper.js`, `public/stedsnavn.js` og
> `scripts/regn-turforslag.mjs`. Infoboksen: `public/infoboks.js`.
> Serverdelen (deling, godkjenning, toppliste, vær, overføring): `worker/*.js`, `public/deling.js`,
> `public/overforing.js`, `public/godkjenn.html`; se DESIGN.md «Serverdelen». Tabellene endres bare
> med en ny nummerert endring: `public/skjema.js` (enheten) og `worker/skjema.js` (D1). Feil i appen
> fanges av `public/feilfanger.js`. Kartbilder via
> Workeren (`/fliser/`): `worker/fliser.js`. Planer som venter: se `plans/README.md`.
