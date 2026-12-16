# Lys fra bebyggelse om natta i 3D

> **Status: FORSLAG – 2026-12-16.** Eieren ønsker at 3D-visningen om natta viser generelle
> lysansamlinger der det er tett bebyggelse. Ikke startet: trenger en datakilde (vi gjetter ikke).

## Mulige kilder (må sjekkes før valg)
1. **NASA Black Marble / VIIRS nattlys** via NASA GIBS (`gibs.earthdata.nasa.gov`, WMTS). Ekte
   satellittbilder av lys om natta, ca. 500 m oppløsning: passer «generelle lysansamlinger».
   NASA-data er fritt å bruke med kreditering. Må sjekke CORS (appen bruker COEP `require-corp`)
   og at verten legges til i nettverkslisten for skymiljøet.
2. **SSBs tettsteder** (polygoner, CC BY 4.0) via Geonorge: kan lages til en liten statisk fil i
   `public/data/` med et skript. Geonorge er ikke tilgjengelig fra skymiljøet i dag.
3. **Bebyggelse fra OpenStreetMap** (`landuse=residential`) via Overpass: Overpass svarer ikke
   herfra i dag.

## Forslag
Kilde 1: et rasterlag med nattlys som tones inn når sola er under horisonten (samme lysstyring
som resten av 3D-visningen), med gul/oransje farge og litt glød. Kreditering i «© Kilder».
