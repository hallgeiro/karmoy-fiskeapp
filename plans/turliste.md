# Turliste: ingen turer i kartet før du velger en, og dine egne turer

> **Status: PÅGÅR – 2026-12-21.** Del A og B er gjort (v1.0.297), del D (turer for alle) i v1.0.306.
> Del C (tur fra beskrivelse) er neste steg.

## Hva eieren ønsker (2026-12-21)

- «Jeg er fortsatt ikke fornøyd med tursti-delen, den er rotete og stiene er vanskelig å få oversikt over.»
- «Valgliste over turer kan være en idé», med f.eks. Karmøymarsjen.
- «Der man kan lage/legge inn egne turer basert på markering i kartet eller beskrivelser.»
- «Ta bort de turene som ligger på kartet, turer må velges før de viser.»
- «Dersom noen legger inn en tur som er gyldig, kan den komme som valgbar tur for alle.»
- Karmøymarsjen: eieren valgte «Vent med Karmøymarsjen».

## Hva som var rotete (sett i Chromium 2026-12-21)

Tre slags stistreker oppå hverandre (Kartverkets røde prikker i bakgrunnskartet, kommunens turkart i
tykt brunt, og Kartverkets ruter i åtte farger). Rundt Kvalavåg deler åtte ruter stier, så fargene ble
en regnbue. På mobil dekket infoboksen hele ruta, og den hadde sju knapper. Det fantes ingen liste.

## A. Turliste og ingen turer i kartet – GJORT (v1.0.297)

- Knappen «Turer» (veiskilt) i kartet og raden «Turer» i tegnforklaringen åpner turlista: «Mine turer»
  øverst, så Kartverkets 12 navngitte ruter med lengde, gradering, type og hvem som vedlikeholder dem.
- Kartet viser ingen turer før du velger en; da tegnes bare den, i én farge (oransje). Tillegget
  «Turstier» og kommunens turkart i kartet og i 3D er tatt bort. Gåturen bruker fortsatt Kartverkets
  stier og kommunens turkart når den regner gangveien.
- En stibit kan høre til flere ruter. Lista åpner akkurat den ruta du valgte (`ruteNr` i `turer.js`,
  adressen `#tur-<bit>-<rute>` og `3d.html?tur=<bit>&rute=<rute>`), og infoboksen viser «Også del av».
- Infoboksen er kort: navn, fakta, «Fly turen i 3D», «Se i 3D», «Alle turer»; kilder og lenker under
  «Kilde og flere turer». På mobil er den lav (`.sheet-tur`), så turen synes over den.

## B. Mine turer – GJORT (v1.0.297)

- I gåturen: «Lagre som tur» med et navn (forslag: første og siste punkt). Ny brukertabell `egne_turer`
  (navn, punktene og gangveien som JSON, km), med i backup (format 4; eldre backup sletter ikke turene).
- Egne turer har hul prikk, så de ikke ligner Kartverkets. «Fly turen i 3D» regner gangveien på nytt
  fra punktene (`?gatur=`). «Slett turen» krever to trykk.
- Ikke med ennå: endre navn, flytte punkter.

## C. Tur fra beskrivelse – NESTE

Du skriver stedene i rekkefølge (f.eks. «Kopervik, Eide, Storesåtdalen, Søre Sålefjell, Røyningsbu,
Skudeneshavn»), appen slår dem opp i Kartverkets stedsnavn (SSR, bare Karmøy, `knr=1149`), du velger
riktig treff når det er flere, og gåturen regnes gjennom dem. Lagres som din egen tur. Sjekket
2026-12-21: Eide, Olavsvang, Storesåtdalen, Melstokkevatnet, Bolleshaugane, Søre Sålefjell, Øvre
Buadalsvatnet, Holmavatnet, Mjåvatnet, Røyningsbu og Skudeneshavn finnes i SSR; Stiklemyrene, Kristians
plass og Allmannamyr gjør ikke det (da må du trykke i kartet).

Turer eieren har foreslått, som kan lages slik (ikke i appen ennå):
- Karmøymarsjen: Kopervik (Eidsbakkane) – Eide – Olavsvang – Storesåtdalen – Melstokkevatnet –
  Bolleshaugane – Søre Sålefjell – Øvre Buadalsvatnet – Stiklemyrene – Kristians plass – Burmavegen –
  Holmavatnet – Mjåvatnet – Røyningsbu – Allmannamyr – Skudeneshavn. Eieren: vent.
- Kyst og kulturhistorie: Syreneset fort (ca. 2,6 km t/r), kyststiene rundt Åkrasanden, Stavasanden og
  Sandve, Dueglåp (rundtur fra Langåker om Taravika).
- Skog, vann og familie: rundt Fotvatnet (finnes fra Kartverket), Speiderplassen på Åkra og Åkramarka
  (ca. 5,1 km), Martasetrå fra Vea (ca. 6,1 km), rundløype om Ilsvatn i Skudenes (ca. 4,3 km).
- Høyder: Søre Sålefjell (132 moh., ca. 6,3 km fra Sørstokke), Spannavarden og Tronefjell.

Haugesund Turistforening (DNT) har de samme som «Turtips på Karmøy» (lest 2026-12-21 i nettleseren):
Rambaskårsfjellet fra Kvalavåg (1,9 km), Martasetrå fra Vea (6,1 km), Fotvatnet rundt (4,7 km),
rundløype om Ilsvatn fra idrettsanlegget i Skudeneshavn (4,3 km), Visnes (0,4 km), Dalsvatnet fra
Burmaveien (1,1 km), Åkramarka fra Myrdalvegen (5,1 km) og Syreneset fort (2,6 km). Sporene ligger på
UT.no uten åpen lisens; appen lenker til siden.

Lengder og beskrivelser over er eierens tekst (fra et nettsøk), ikke sjekket mot en kilde. Komoot
(`komoot.com/guide/664210/vandring-rundt-karmy`) har spor, men de er brukernes innhold uten åpen
lisens; appen lenker bare dit. Siden kunne ikke åpnes fra skyøkta (nettet stenger komoot.com).

## D. Turer for alle – GJORT (v1.0.306)

En tur du har lagret kan meldes inn med «Del turen med alle» (to trykk; teksten sier at navnet, punktene
og linja sendes, og at turen ikke bør starte hjemme). Eieren godkjenner på `/godkjenn.html` (med kart
over turen), og da vises den for alle i turlista under «Meldt av brukere», med prikket oransje prikk og
merket «Meldt av en bruker – ikke en merket sti fra Kartverket». Samme serverdel som i
[felles-artsmeldinger.md](felles-artsmeldinger.md). Ikke med ennå: egen adresse (`#…`) for en delt tur,
og at eieren kan endre navnet før godkjenning.
