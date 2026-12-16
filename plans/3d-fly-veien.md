# Fly veien i 3D

> **Status: FORSLAG – 2026-12-16.** Eieren ønsker å kunne «fly hele veien» i 3D når han velger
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

## Spørsmål til eieren
- Startpunkt: posisjonen din, eller også et fast sted (hjemme)?
- Bil, gange eller begge?
- Er en rutetjeneste med gratis nøkkel (som Esri-nøkkelen) greit?
