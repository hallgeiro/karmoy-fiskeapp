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

## Ikke på vann (v1.0.101)
Eieren: «lyspunkter er i vannene». Hver prikk sjekkes mot Kartverkets topografiske kartrute på
samme z/x/y (`hentVannKart`, `erIVann` i `nattlys.js`): vann er lyse blåtoner (`erVannFarge`, sjekket
mot ruter ved Kopervik og Buadal). Flertall av 5 punkter rundt prikken avgjør. Uten kartrute tegnes
prikkene som før. Tall og navn skrevet oppå vannet i kartet kan slippe gjennom.

## Tekst og myr på vann (v1.0.105)
Eieren: «Tjøsvollvatnet hadde fortsatt litt lysprikker». Navnet «Tjøsvoll-vatnet» står skrevet oppå
vannet, med blå tekst (0,92,230) og en nesten hvit kant (225–251,254,254); høyre del er myr
(skravur 154,203,231). Vannsjekken er flyttet til `public/vannkart.js` (`erVannPiksel`, `erIVann`):
9 punkter i ring på 5 piksler, vann ved minst 4, og tekst, tekstkant og myr teller som vann. Blå
offentlige bygg (90,135,222) teller ikke. Testet: Tjøsvollvatnet fritt for prikker, Kopervik som før.

## Skarpere lys (v1.0.117)
Eieren: «lyset fra NASA skulle hatt noen som var enda skarpere». Årsaker og endringer:
- Fargelaget over kartet (CSS) mørknet også lysene til ca. en tredjedel. Nå ligger mørket i
  flyfotoets `raster-brightness-max` (i steg på 0,05, `LYSSTYRKE_STEG`), og bare halve fargetonen
  (`TONE_OVER_LYS`) ligger over lysene.
- Lysflisene lages ned til zoom 16 (`NATTLYS_MAKS_ZOOM`); radius vokser lineært med zoom fra 14.
- Hvert lys er en radial gradient (hvitt → lysfarge → gjennomsiktig) i stedet for en flat skive;
  styrke over 0,9 (`SKARPT_LYS`) får hvit kjerne og stråleglans fra zoom 15 (`tegnGlans`).
- NASA-gløden er dempet (`DIS_STYRKE` 0,22 → 0,1); den ga brunlig bakke og synlige flisekanter.

## Rutenett og lys i vann under flyging (v1.0.120)
Eieren: «lysprikkene har kommet tilbake i vannene … bare da jeg startet Fly rundt», «kart-rutenettet
var også veldig tydelig i starten av Fly rundt» (med skjermbilde fra Tjøsvollvatnet). Årsaker:
- **Zoom 16 har en annen vannfarge.** Kartverket tegner innsjøer på zoom 16 grålig blågrønne
  (ca. 220,242,242) og navnet i lysere blått (55,127,235 til 190,213,248). Lysene på zoom 16 kom i
  v1.0.117, og da sto de i vannet. `erVannFarge` og `erVannPiksel` kjenner nå igjen begge.
- **Grove fliser var lysere enn fine.** Lysene var større på zoom 12–13 (kvadratrot-skalering og
  minste radius), så en zoom 13-flis var mye lysere enn naboene. Mens kartet laster nye fliser
  under flyging, viser det grove fliser forstørret: lyse firkanter med store prikker. Nå er lysene
  like store i terrenget på alle zoomnivåer (`GRUNN_RADIUS / skala`); lys som blir mindre enn
  `MIN_TEGNET_RADIUS` tegnes så stort, men svakere med samme lysmengde (`tegnetLys`).
- **Gløden ble kuttet i flisekanten.** Hver flis tegnet bare lys fra egne celler, så gløden fra
  et lys nær kanten stoppet der og ga mørke streker. Nå tegnes også lys i nabocellene som rekker
  inn i flisen.
- **Alt lys over vann viskes ut.** Etter tegningen fjernes alt lys (prikker, glød og NASA-dis) der
  Kartverkets kart har vann (`vannMaske` i `vannkart.js`, `destination-out`), også på grove fliser.
  Masken tetter bokstavkanter midt i vannet og tar ut tynne bekker og myr (ga striper).
- **Uten kart, ingen prikker.** Kan ikke kartruta hentes, tegnes bare gløden. Feil huskes ikke
  lenger; ruta prøves én gang til etter 0,4 s, og høyst 6 kartruter hentes samtidig.
Testet i Chromium (Playwright): Tjøsvollvatnet nært (zoom 16) og under «Fly rundt», og Kopervik
på mobil, sammenlignet med live. Ikke bekreftet av eieren.

