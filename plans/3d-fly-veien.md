# Fly veien i 3D

> **Status: FERDIG (v1.0.94) – 2026-12-16.** Esri routing med egen nøkkel. Se «Slik ble det» nederst. Eieren ønsker å kunne «fly hele veien» i 3D når han velger
> veibeskrivelse. Ikke startet. Krever avklaringer under før koding.

## Ønsket
Når du velger veibeskrivelse til et vann, skal du kunne se turen i 3D: kameraet flyr langs veien
fra der du er (eller et valgt startsted) til parkeringen og videre til vannet.

## Slik er det i dag
«Veibeskrivelse» i infoboksen åpner Google Maps (`google.com/maps/dir/?api=1&destination=…`).
Google gir ingen rutelinje appen kan bruke, så 3D-siden vet ikke hvor veien går.

## Det som trengs
1. **Rutelinje fra en åpen rutetjeneste** (bil/gange), som GeoJSON. Mulige kilder må sjekkes for
   vilkår, CORS (siden bruker COEP `require-corp`) og om de krever nøkkel, f.eks. Statens vegvesens
   ruteplantjeneste, OpenRouteService eller OSRM (offentlig demo-server er ikke for app-bruk).
   Ikke gjett: velg kilde først når vilkårene er lest.
2. **Ny vert i nettverkslisten** for skymiljøet, og i «© Kilder» og DESIGN.md.
3. **Startpunkt:** posisjonen din (samme som «Min posisjon») eller et sted du velger.
4. **Kameraet:** følg linjen med `freeCameraOptions`/`easeTo` langs punktene, se framover langs
   veien, sakte nok til at fliser rekker å laste. Knapp for pause og hastighet.
5. **Siste biten til vannet:** rutetjenesten slutter ved vei. Adkomst-teksten fra fiskekartet
   (`adkomst`) kan vises underveis; sti til vannet finnes ikke i dataene vi har.

## Vis veien i 3D (eierens ønske 2026-12-16)
Selv uten flyging: tegn ruten i en klar farge på kartet, også i 3D. Krever den samme rutelinjen
som over; med den på plass er både visning og flyging lite arbeid.

## Rutetjenester sjekket (2026-12-16)
Kriterier: må kunne kalles fra nettleseren (appen har ingen server), nøkkelen kan ligge åpent i
nettsiden, gratis for vår bruk, og helst gangvei/sti det siste stykket til vannet.

| Tjeneste | Gratis | Nøkkel i nettside | Gange/sti | Vurdering |
|---|---|---|---|---|
| **Esri routing** (samme ArcGIS-konto som flyfotoet) | 20 000 ruter/mnd ([utviklerside](https://developers.arcgis.com/rest/routing/)) | Ja, som flyfoto-nøkkelen (API-nøkkel med referrer) | Kjøring og gange (`travelMode`) | **Anbefalt først** |
| **openrouteservice** (HeiGIT, OpenStreetMap-data) | 2 000 ruter/dag ifølge søk; plansiden var blokkert herfra | Uklart: ingen offisiell regel funnet | Ja, OSM-stier (profil `foot-hiking`) | Reserve |
| **GraphHopper** | 500 «credits»/dag, bare ikke-kommersiell bruk ([priser](https://www.graphhopper.com/pricing/)) | Nøkkel i adressen | Ja (OSM) | Mulig, men lav grense |
| **FOSSGIS** (OSRM/Valhalla på openstreetmap.de) | Maks 1 forespørsel/s, ingen garanti; anbefaler å ikke bygge adressen inn i apper ([vilkår](https://fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen)) | Ingen nøkkel | Ja | Ikke egnet |
| **Statens vegvesen ruteplan** | ca. 2 500/dag | Brukernavn og passord (basic auth): kan ikke ligge i en åpen nettside | Bare bil | Ikke egnet uten server |

**Esri – detaljer og forbehold**
- Endepunkt: `https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World/solve`
  med `f`, `token` og `stops`. Enkle ruter er med i gratisnivået; «optimaliserte» ruter krever
  betaling (trengs ikke).
- Uten «pay-as-you-go» stenges tjenesten når gratisnivået er brukt opp, i stedet for å gi regning
  (ifølge Esris FAQ i søket). **Bekreftet av eieren 2026-12-16: pay-as-you-go er av.** Nøkkelen er byttet 2026-12-23 og utløper 15.03.2027.
- Esri forbyr lagring av resultater («Resultant Output»); vi viser ruten og kaster den, og service
  workeren lagrer den ikke.
- **Ikke sjekket:** CORS fra nettleseren (Esris eget JavaScript-bibliotek kaller samme adresse, så
  det er sannsynlig), og om gange følger stier helt fram til vannene på Karmøy. Prissiden og
  vilkårssiden var blokkert fra skymiljøet.

**Det eieren må gjøre for Esri:** lag en **egen** API-nøkkel (f.eks. «Karmøy Fiskevann rute») med
bare privilegiet *Routing* og samme referrer som flyfoto-nøkkelen. En egen nøkkel lar flyfoto-
nøkkelen være urørt (endringer på den kan ugyldiggjøre den). Claude legger så verten
`route-api.arcgis.com` til i nettverkslisten, tester CORS og ruter til et par vann.

**Plan for koding (når nøkkelen finnes):** start = posisjonen din (samme som «Min posisjon»),
mål = vannets punkt. Kjørerute i klar farge (draped linje på terrenget) og knapp «Fly veien»
som følger linjen med kameraet. Kilde i «© Kilder». Uten posisjon: ingen rute, med melding.

## Spørsmål til eieren
- Startpunkt: posisjonen din, eller også et fast sted (hjemme)?
- Bil, gange eller begge?
- Er en rutetjeneste med gratis nøkkel (som Esri-nøkkelen) greit?

## Slik ble det (v1.0.94)
- `public/rute.js` (tester i `test/rute.spec.mjs`): `hentRute`, `lesEsriRute`, `ruteTekst`,
  `ruteSomGeojson`, `jevnePunkter`, `retning`, startsted i localStorage (`rute-startsted`).
- **Startsted:** min posisjon, «Velg sted i kartet» (huskes som «sist valgte») eller sist valgte.
  Utenfor området (samme grenser som 3D) blir det melding, ingen rute (eierens valg).
- **Esri-svar sjekket 2026-12-16:** kjøreruta fra Kopervik til Nedre Buadalsvatnet er 4,6 km og
  ca. 7 min, men slutter ca. 3 km fra vannet (nærmeste vei). Gangmodus («Walking Distance») slutter
  samme sted: Esri har ikke stiene. Ligger startstedet nærmere vannet enn noen vei, svarer Esri med
  0 km og tom geometri. Rette stykker i terrenget (fra start til vei og fra vei til vann) vises
  stiplet med lengde.
- **Nøkkelen håndheves på `Referer`** (ikke Origin): fra `localhost` svarer Esri «Invalid Token».
  Playwright-tester må hente ruta via `route.fetch` med `referer: https://karmoyfiske.hallgeirolsen.com/`.
  CORS: Esri svarer med `Access-Control-Allow-Origin` lik avsenderen.
- 2D: Leaflet-linjer (hvit kant + `RUTE_FARGE`), infoboksen lukkes så veien synes.
- 3D: kilde `rute` med lagene `rute-kant`, `rute`, `rute-terreng` (stiplet). «Fly veien» følger
  punkter hver 150 m med `easeTo` og ser 3 punkter fram; fart `veiMps` 120/250/500 m/s.
- Verten `route-api.arcgis.com` er lagt til i nettverkslisten for miljøet «om-sorg».
- **Ikke testet på ekte telefon** og ikke fra den ekte siden (bare med riktig Referer i testen).

## Skarp og jevn hele veien, «Fortsett» (v1.0.452)
Eieren 2026-12-21: «skarpt før start, men fortsatt grå ruter underveis, og den hakker litt», og stopp
og start skulle fortsette, ikke begynne på nytt. Målt på flyturen Kopervik–Kalstø i Chromium med ekte
kartbilder og 600 ms forsinkelse per bilde:
- **Årsak, grå ruter og uklar bakke:** MapLibre ber om en flis først når den skal vises. Kameraet
  trenger bare ca. 13 flyfoto-fliser på mobil (nivå 14–17, de fineste nærmest; `kart.coveringTiles`),
  rundt 5 nye i sekundet på «Sakte», men hver kom én nettforsinkelse for sent, på hvert nivå.
- **Rettet:** `public/flislast.js` regner ut flisene langs hele veien (`fliserLangs`, sonene
  `VEI_FLYFOTO_SONER` og `VEI_TERRENG_SONER` i `3d.js`) og henter dem 30 s flytid foran kameraet.
  Flyfotoet går via protokollen `flyfoto://` og et minne (`lagFlisminne`, bare i minnet), høydene via
  minnet i `terreng.js`. Etterpå var 161 av 164 fliser klare da kartet ba om dem (bred skjerm 142 av
  145, «Rask» 110 av 111). Farten følger hvor langt fram flisene er hentet (`fartFor`, ned til 10 %).
- **Årsak, hakking (ikke målt på telefon):** kameraet gikk i `easeTo`-steg på 150 m med knekk i hvert
  punkt, og nattlys-flisene ble tegnet i appen også om dagen (55 kartbilder hentet og tegnet på 40 s
  uten å synes). Nå flyttes kameraet for hvert bilde langs en myk bane (`banePunkt`, `kursVed` i
  `rute.js`), og nattlys-laget er skjult når styrken er 0.
- **Prøvd og forkastet:** `raster-fade-duration` 0 ga ikke færre tegnekall (42,5 mot 43,0 per bilde).
- **«Fortsett»:** `veiPause` husker ruta og stedet når flyturen stoppes underveis; knappen
  `#fortsett-fly` vises til ruta byttes eller skjules.
- **Ikke testet på telefon.** Testmaskinen tegner 3D uten skjermkort (4 bilder i sekundet), så
  jevnheten kan bare eieren bedømme.

## Lange ruter: «Fortsett» og minnet (v1.0.467)
Eieren 2026-12-21, etter v1.0.453: «Testet til Kalstø, hastigheten går fra bra til veldig sakte, stopper
nesten opp», først på PC og så på mobil, «det kan se ut som om det skjer når veien/ruten er lang».
Målt på den publiserte siden (v1.0.466) i Claudes nettleser på eierens maskin (1024 × 768, 60 bilder
i sekundet, Esri svarte på ca. 80 ms), Skudeneshavn–Kalstø, 30,7 km, «Sakte», om kvelden:
- **Uten stopp:** jevn fart (ca. 120 m/s) i 20 km. Krypingen ble ikke sett der.
- **Årsak 1, «Fortsett»:** `startVeiFly` laget køene for hele veien fra punkt 0, og `fram()` slapp
  løs alt bak kameraet. Etter 20 km ble 2179 flyfoto og 384 høydefliser hentet på nytt, eldst først.
  `klarTil()` lå da langt bak kameraet, så `fartFor` ga minstefarten (10 %), og de 2179 bildene
  skjøv bildene ved kameraet ut av minnet (600). Flyturen stopper selv når du tar i kartet eller
  bytter app, så «Fortsett» brukes ofte. I Chromium med falske kartbilder, «Fortsett» ved 21 km:
  før 10 % fart og køen 85 steg bak etter 55 s; etter 100 % fart og 22 steg foran.
  **Rettet:** `fliserLangs(…, fraSteg)` regner bare veien fra der kameraet begynner.
- **Årsak 2, minnet:** `lagFlisminne` glemmer det som har ligget lengst urørt, og det er bildene som
  ble hentet 30 s i forveien og ikke er brukt ennå. På bred skjerm ble 420 av 1871 bilder hentet to
  ganger. **Rettet:** køen henter høyst `VEI_FLYFOTO_FORAN` (500) og `VEI_TERRENG_FORAN` (150) fliser
  foran steget kameraet er ved (`lagFlisKø(…, maksForan)`), og minnene er større (`FLYFOTO_HUSK` 1200,
  `HUSK_FLISER` 400).
- **Også rettet:** `fetch` av flyfoto og høyder har tidsfrist (`FLIS_TIDSFRIST_MS`, 15 s); en
  forespørsel som hang, holdt plassen i køen og løftet i minnet for alltid. `kartRuter` i
  `vannkart.js` vokste uten grense om natta (573 kartruter, ca. 150 MB etter 20 km); nå 150.
- **Ikke bekreftet:** om eieren hadde stoppet og trykket «Fortsett» da det ble tregt. Hvis ikke, er
  hovedårsaken hos ham kanskje en annen (treg maskin om natta med nattlys, eller tregt nett). Ikke
  testet på telefon eller på jobb-PC-en.

## Stopp ved vannkanten (v1.0.105)
Eieren: «veien bør stanse ved vannet, ikke midt i». `finnStrandkant` i `rute.js` går fra vannets punkt
mot veiens ende i steg på 8 m og gir første punkt som ikke er vann i Kartverkets kart (zoom 15, uten
myr). Baklengs, så andre vann på veien ikke stopper linja. Uten kart: som før. Nedre Buadalsvatnet:
3,0 → 2,8 km; Tjøsvollvatnet: 0,1 km til kanten.
