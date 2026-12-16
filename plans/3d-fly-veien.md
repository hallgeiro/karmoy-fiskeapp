# Fly veien i 3D

> **Status: FORSLAG, rutetjenester sjekket – 2026-12-16.** Eieren ønsker å kunne «fly hele veien» i 3D når han velger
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
  (ifølge Esris FAQ i søket). **Eieren må sjekke at pay-as-you-go er av.**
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
