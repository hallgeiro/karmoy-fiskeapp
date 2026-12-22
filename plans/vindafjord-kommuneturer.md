# Turene fra Vindafjord kommunes turkart

> **Status: PÅGÅR – 2026-12-22.** 72 av 125 turer er med i turlista (v1.0.638). 53 gjenstår, se tabellen.

Eieren 2026-12-22: «https://kommunekart.com/klient/vindafjord/turkart turene her kan de legges inn? Og
anta at start er nærmest vei» og «Bruk gjerne samme inndeling som dem med nedtrekk».

## Hva som er gjort

- Kommunens turkart er bare bilder (Norkart GISLINE WMS, `wms.gisline.no/wms-vindafjord`); det finnes
  ingen linjer å hente. `scripts/hent-kommuneturer.py` leser stiene ut av bildene (ca. 410 km sti),
  finner P-merkene og navnene på turmålene, og kobler hver tur på kommunens side
  [Turar og kart](https://www.vindafjord.kommune.no/kultur-og-fritid/tur-og-friluftsliv/turar-og-kart/)
  til et mål og en start. Framgangsmåten står øverst i skriptet og i DESIGN.md (kildetabellen).
- **Starten** er P-merket i turkartet som gir en lengde nærmest den kommunen oppgir, ikke nærmeste vei
  i luftlinje: P-merkene står ved vei, og kommunens lengde skiller mellom flere mulige startsteder.
  Appen sier at starten og traseen er omtrentlige, og lenker til kommunens beskrivelse av tilkomst.
- **Kontrollen:** bare turer der lengden langs stiene avviker høyst 15 % fra kommunens, er med. De 72
  ble sett over mot Kartverkets kart 2026-12-22 (av Claude, ikke av eieren, og ikke gått i terrenget).
- Turlista viser dem under «Turer fra Vindafjord kommune» med én nedtrekk per bygd, som hos kommunen.
  Den samme turen står under to bygder der kommunen har den to steder.

## Det som gjenstår: 53 turer som ikke er med

| Bygd | Tur | Hvorfor ikke |
|---|---|---|
| Ølen | Svalefjell | fant ikke turmålet i kartet |
| Ølen | Lysløypa i Ølen | lengden avviker 19 % fra kommunens (4.8 km mot 4.0 km rundtur) |
| Ølen | Ølen sentrum rundtur | fant ikke turmålet i kartet |
| Ølen | Postvegen til Fikse | fant ikke turmålet i kartet |
| Ølen | Steinfjellet | fant ikke turmålet i kartet |
| Ølensvåg | Varden | fant ikke turmålet i kartet |
| Ølensvåg | Bukkenibba - via Middagshaugen og Skrubb | lengden avviker 49 % fra kommunens (3.9 km mot 5.3 km tr) |
| Ølensvåg | Middagshaugen | lengden avviker 48 % fra kommunens (2.2 km mot 3.0 km tr) |
| Bjoa | Kulturstien på Utbjoa | fant ingen start med sti til målet |
| Bjoa | Brua over Dalselva i Baslia | sett over mot kartet og tatt ut: traseen ble feil |
| Bjoa | Bjoavatnet rundt | fant ikke turmålet i kartet |
| Bjoa | Rundtur til Baslifjell | lengden avviker 23 % fra kommunens (5.6 km mot 4.5 km rundtur) |
| Bjoa | Arquebus-hytta | fant ikke turmålet i kartet |
| Vikebygd | Brua over Dalselva i Baslia | sett over mot kartet og tatt ut: traseen ble feil |
| Vikebygd | Rundt nullen | fant ikke turmålet i kartet |
| Vikebygd | Bårefjell | lengden avviker 72 % fra kommunens (6.9 km mot 4.0 km rundtur) |
| Vikebygd | Grautavatnet | kommunen oppgir ingen lengde å kontrollere mot |
| Vikebygd | Dyrskarvatnet | kommunen oppgir ingen lengde å kontrollere mot |
| Skjold | Haraldseidvågen (rundtur) | lengden avviker 33 % fra kommunens (9.2 km mot 6.9 km rundtur) |
| Skjold | Haraldseidvatnet OBS ny parkering | fant ikke turmålet i kartet |
| Skjold | Fuglen frå Skjold | kommunen oppgir ingen lengde å kontrollere mot |
| Skjold | Valåsen | lengden avviker 17 % fra kommunens (3.0 km mot 5.2 km tr) |
| Skjold | Vassnuten | kommunen oppgir ingen lengde å kontrollere mot |
| Skjold | Rundt Vassnuten | kommunen oppgir ingen lengde å kontrollere mot |
| Skjold | Anndalsvatn | kommunen oppgir ingen lengde å kontrollere mot |
| Vats | Åmsosen kultursti | fant ikke turmålet i kartet |
| Vats | Langs ei å | fant ikke turmålet i kartet |
| Vats | Friarane & Hovda | sett over mot kartet og tatt ut: traseen ble feil |
| Vats | Kjort | lengden avviker 29 % fra kommunens (2.6 km mot 4.0 km tr) |
| Vats | Nising | lengden avviker 17 % fra kommunens (4.7 km mot 8.0 km tr) |
| Vats | «Fire på ein dag» i Vats | fant ikke turmålet i kartet |
| Vats | Fuglen og Grånuten frå Vindafjordtunet i Vats | lengden avviker 53 % fra kommunens (4.6 km mot 3.0 km en_vei) |
| Vats | Turar frå Eikesdalsvegen i Øvre Vats | fant ikke turmålet i kartet |
| Vats | Turar frå Blikra | fant ikke turmålet i kartet |
| Vats | Turar frå Aurdal i Øvre Vats | fant ikke turmålet i kartet |
| Vats | Fiske og fritid i Stokkadalsvatnet | kommunen oppgir ingen lengde å kontrollere mot |
| Sandeid | Olalia turisthytte | fant ikke turmålet i kartet |
| Sandeid | Sandeid sentrum - Rundtur Helgevold | fant ikke turmålet i kartet |
| Sandeid | Sønnanå (Sandeid) - Aurdal (Vats) | fant ikke turmålet i kartet |
| Sandeid | Lysenuten | kommunen oppgir ingen lengde å kontrollere mot |
| Sandeid | Bagbarkyrkja / Sponarhaugen (dammen) | fant ikke turmålet i kartet |
| Vikedal | Rundtur Utsikten - Sønnanåheia | fant ingen start med sti til målet |
| Vikedal | Rundtur Sjurstølen - Bjørnstigen | fant ingen rundtur langs stiene |
| Vikedal | Rundtur frå Holmen til Kyrkjehølen | fant ikke turmålet i kartet |
| Vikedal | Kløyvahumpen | lengden avviker 31 % fra kommunens (1.2 km mot 3.5 km tr) |
| Vikedal | Sjurstøl | lengden avviker 25 % fra kommunens (2.3 km mot 6.0 km tr) |
| Vikedal | Bjørndalsnuten | lengden avviker 38 % fra kommunens (8.3 km mot 12.0 km tr) |
| Vikedal | Skomakarnibba | lengden avviker 16 % fra kommunens (1.4 km mot 3.4 km tr) |
| Vikedal | Bjørnstigen | lengden avviker 148 % fra kommunens (2.5 km mot 2.0 km tr) |
| Vikedal | Ulvavollsvatnet | lengden avviker 21 % fra kommunens (1.1 km mot 1.8 km tr) |
| Imsland | Ørnanibbå | lengden avviker 81 % fra kommunens (7.4 km mot 4.1 km rundtur) |
| Imsland | Tur over Litløynå og Storøynå | sett over mot kartet og tatt ut: traseen ble feil |
| Imsland | Fevassnuten | kommunen oppgir ingen lengde å kontrollere mot |

Veier videre, i den rekkefølgen de trolig gir mest:

1. **Turer uten oppgitt lengde** kan ikke kontrolleres av skriptet. De kan legges inn når noen har sett
   på dem én og én mot kartet.
2. **«Fant ikke turmålet»:** navnet i tittelen står verken i turkartet eller i SSR (rundturer,
   kulturstier, «Turar frå …» med flere mål). Trenger et punkt satt for hånd, slik `ALIAS` i skriptet
   gjør for noen få.
3. **Lengden avviker:** ofte fordi kommunen starter et annet sted enn ved et P-merke, eller fordi stien
   mangler en bit i turkartet. Eieren eller en lokalkjent kan si hvor turen starter.

## Andre ideer herfra

- Turkartet kan også brukes som stikart for gåturen i Vindafjord (`STIKART_WMS`), slik Karmøys brukes.
  Da må `worker/fliser.js` hente kartbildene for Vindafjord også; i dag er den skrevet for Karmøy.
- Rundturen tilbake velger en annen sti enn ut ved å gjøre stiene den gikk ut på, dyre. Nær starten kan
  det gi en liten ekstra sløyfe (sett i «Rundtur Roafjellet»).
