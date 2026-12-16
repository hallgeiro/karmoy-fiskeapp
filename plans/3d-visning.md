# «Se i 3D» – prototype

> **Status: PLANLAGT – 2026-12-16.** Eieren ba om en prototype. Ikke startet i kode.

## Mål
En 3D-visning av ett vann med terreng og flyfoto, mer «spill-lik» enn kartet. Først som en egen
side som ikke påvirker appen, så eieren kan prøve den på telefonen før noe kobles inn.

## Løsning (sjekket 2026-12-16)
- **Side:** `public/3d.html` (+ egen `public/3d.js`), åpnes med `/3d.html?vann=<id>`, f.eks.
  `?vann=s607048` (Nedre Buadalsvatnet). Ingen lenke fra appen i prototypen.
- **Kartbibliotek:** `maplibre-gl` 6.22.0 (BSD-3-Clause) fra npm. ESM-filer: kopier
  `dist/maplibre-gl.mjs`, `dist/maplibre-gl-worker.mjs`, `dist/maplibre-gl-shared.mjs` og
  `dist/maplibre-gl.css` til `public/vendor/maplibre/` med et skript som `scripts/vendor-sqlite.mjs`
  (appen har ikke byggesteg). Workeren finnes relativt til `import.meta.url`, så filene må ligge
  sammen.
- **Høydedata:** AWS Terrain Tiles, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`
  (raster-dem, `encoding: "terrarium"`, maxzoom 14–15). Svarer med `Access-Control-Allow-Origin: *`,
  så det virker med appens COEP `require-corp`. Karmøy er flatt: bruk `exaggeration` 2–3.
- **Flyfoto:** samme Esri-kilde og nøkkel som kartet (`ESRI_NØKKEL` i `public/app.js`), raster-kilde
  `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=…`.
  Flytt nøkkelen til en felles modul (f.eks. `public/nokler.js`) i stedet for å kopiere den.
- **Vann:** les `id, navn, status, lat, lng` fra `/data/seed.sql` (enkel parsing av INSERT-linjene),
  vis alle vann som sirkler i statusfargene og det valgte med en HTML-markør med navn
  (MapLibre-tekst krever glyph-server, som vi ikke har).
- **Sol og lys:** legg til `solPosisjon(dato, bredde, lengde)` i `public/astro.js` som gir høyde og
  kompass-azimut (den interne formelen for månen viser hvordan; azimut fra sør mot vest → +180°),
  med test i `test/astro.spec.mjs`. Bruk den til hillshade-retning, himmel (`setSky`) og lysstyrke.
  En glidebryter for klokkeslett i dag gjør det spill-likt (se solen gå ned over vannet).
- **Kamera:** start med pitch ca. 65°, knapp «Fly rundt» (sakte rotasjon rundt vannet, stopper når
  brukeren tar på kartet), NavigationControl med vipp.

## Krav og forbehold
- Krever nett (Esri tillater ikke lagring for bruk uten nett). Service workeren skal ikke lagre
  flisene. Appen og det vanlige kartet virker som før uten nett.
- Test på iPhone-størrelse i mørk og lys modus, og at konsollen er fri for feil. Mål lastetid.
- Kilder på siden: Esri (flyfoto), «Terrain Tiles» fra AWS / Mapzen og deres kilder, MapLibre.

## Neste steg etter prototypen (ikke bestemt)
Knapp «Se i 3D» i infoboksen, «fly over»-tur, vær fra Fisketider på vannet, figur som går/ror.
