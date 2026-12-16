# Lys fra bebyggelse om natta i 3D

> **Status: FERDIG (v1.0.85) – 2026-12-16.** Først som farget glød (v1.0.83); eieren syntes den
> var for sterk og ba om simulerte lysprikker (v1.0.85). Eieren valgte NASA-nattlyset. Verten
> `gibs.earthdata.nasa.gov` er lagt til i nettverkslisten for skymiljøet «om-sorg».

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

## Slik ble det (v1.0.83)
- Lag `VIIRS_Night_Lights` (2016) fra GIBS, `GoogleMapsCompatible_Level8` (maks zoom 8), PNG med
  hvite lys og gjennomsiktighet. Sjekket: `Access-Control-Allow-Origin: *`.
- MapLibre-protokollen `nattlys://` (`hentNattlys` i `3d.js`) henter flisen og farger lysene varme
  (`#ffc46b`) med canvas «source-in»; styrken beholdes.
- Laget ligger over fargefilteret og tones inn fra solhøyde 0° til −8° (`nattlysStyrke`).
- Oppløsningen er grov (ca. 600 m), så det blir en glød over tettstedene, ikke enkeltlys.
- Service workeren lagrer ikke flisene (andre verter enn Kartverket går rett til nettet).

## Lysprikker (v1.0.85)
- `public/nattlys.js` (med tester i `test/nattlys.spec.mjs`): et fast rutenett på zoom 14 med én
  mulig «hus»-prikk per 8×8 piksler (ca. 40 m). Andelen celler med lys følger NASA-lysstyrken
  (`lysAndel`: 0 under 0,08, høyst 55 %). Plassering og farge kommer fra en fast hash av cellen,
  så prikkene står stille på alle zoomnivåer.
- Fliser lages ned til zoom 14 av forelderflisen på zoom 8 (hurtigbufret per NASA-flis); prikker
  fra zoom 12. Under ligger NASA-gløden med 22 % styrke.
- **Simulert, ikke data:** prikkene viser tetthet, ikke hus. Noen havner på sjø og vann der NASA-
  gløden går utover; vi har ikke omriss av sjøen til å luke dem bort. Står i «© Kilder».

## Variasjon (v1.0.89)
Eieren: «alle har samme intensitet; noen burde være mer intense og variere i størrelse».
`husICelle` gir nå `størrelse` (0,6–2,2 × grunnradius) og `styrke` (0,35–1) fra egne hash-kanaler,
skjevt fordelt (mange små/dempede, få store/sterke), og sterkt NASA-lys løfter begge. Gløden er en
radial gradient; styrke over 0,75 får hvit kjerne. Tester i `test/nattlys.spec.mjs`.
