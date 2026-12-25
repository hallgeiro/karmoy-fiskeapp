# Bedre rute til vannet: flere rutevalg og gåstykke som ikke går over vann

> **Status: PÅGÅR – 2026-12-18.** A og B er gjort (v1.0.165), C (v1.0.179, eieren: «Ta del C»).
> D venter på eieren.

## Hva eieren fant (2026-12-18)

1. **Feil side av vannet.** Ved Nedre Buadalsvatnet er det enklere å komme direkte fra vest, men
   ruta går en annen vei. Årsak: ruta sikter mot midtpunktet i vannet, og Esri velger veien som
   ligger nærmest det punktet, ikke den som gir kortest gange.
2. **Gåstykket går over vann og fjell.** Til Tistreivatnet går den stiplede linja rett over
   Brekkevatnet og åsen i stedet for over demningen. Årsak: gåstykket er en rett linje fra der veien
   slutter til vannkanten (`lesEsriRute` og `sluttVedStrandkanten` i `public/rute.js`).
3. **Gangtiden er vanskelig å finne.** Den står bare i meldingen som vises i 9 sekunder etter
   «Veien» (kartet: `toast` i `public/app.js`; 3D: `visMelding` i `public/3d.js`).

## Forslag, i den rekkefølgen jeg ville gjort dem

### A. Ruta og gangtiden i en fast boks (liten) – GJORT (v1.0.165)
Teksten fra `ruteTekst` blir stående i en liten boks over menyen til ruta skjules, i kartet og i
3D. Ingen nye data.

### B. Flere rutevalg til ulike sider av vannet – GJORT (v1.0.165)
Slik det ble (`hentRutevalg` i `public/rute.js`):
- Første forsøk, mål ved vannkanten i åtte retninger, ga bare nord og sør for Nedre Buadalsvatnet:
  Esri flytter hvert mål til nærmeste vei, og for vestsiden var det samme vei som for nord.
- Nå: mål midt i vannet og i åtte retninger 600 m og 1,5 km ut (17 ruter), i **ett** kall til Esri
  (`RouteName` per rute, POST). Gåstykket går fra veiens ende mot midten og kortes av ved vannkanten.
- Siden («fra vest») er retningen fra vannet til der veien slutter. Bare én rute per side og per
  veislutt (150 m), høyst tre, raskeste først (kjøring pluss gange med 3,5 km/t).
- Esri teller ruter: 17 per trykk; 20 000 ruter i måneden er gratis (location.arcgis.com/pricing,
  lest 2026-12-18), så om lag 1 150 trykk i måneden, deretter 0,5 dollar per 1 000 ruter.
- Resultat med ekte data fra Kopervik: Nedre Buadalsvatnet: nordøst 50 min, **vest 50 min** (kortest
  gange, 1,8 km), nord 55 min. Tistreivatnet: nordøst, nord og nordvest, 20–25 min.

Det opprinnelige forslaget:
- Finn vannkanten i åtte retninger fra midtpunktet med Kartverkets kart (samme vannsjekk som
  strandkanten bruker i dag, `erVannVed`).
- Hent en Esri-rute til hvert punkt, og slå sammen ruter som ender ved samme vei (innen ca. 150 m).
- Sorter etter samlet tid: kjøring pluss gange (3,5 km/t). Et gåstykke som krysser et annet vann,
  får et tydelig tillegg eller sorteres sist (se C).
- Vis den beste, med knappen «Annen rute» som blar gjennom inntil tre forslag. Teksten sier hvilken
  side ruta kommer fra («fra vest»).
- Koster inntil åtte rutekall hos Esri per trykk i stedet for ett. Det må sjekkes mot gratiskvoten
  for rute-nøkkelen før dette tas i bruk.

### C. Gåstykket skal ikke gå over vann – GJORT (v1.0.179)
Slik det ble (`public/gangvei.js`):
- Esris gangmodus («Walking Time») ble testet 2026-12-18: den kjenner bare veier. Gangruta til
  Tistreivatnet stoppet ved veien 1 km nord for vannet. Den brukes derfor ikke.
- Er den rette linja vann et sted (sjekket med 8 m mellomrom, Kartverkets kart), regnes korteste vei
  (Dijkstra) i kartbildet på zoom 15 (zoom 14 for store områder) fra veiens ende til land ved
  målvannet. Vann er stengt, og smale streker over vann (kraftledning, tekst) regnes som vann. Sti
  (rød, ca. 200,40,40) og vei (grå, ca. 110,110,110) koster 1, terreng 1,6 og myr 2,2.
- Bare de fem raskeste rutene sjekkes, og de tre beste velges etterpå med ny gangtid.
- Finnes ingen vei rundt: rett linje med teksten «over vann – gå rundt».
- Ekte data fra Kopervik: Tistreivatnet går over landstripa ved demningen (ca. 0,8 km). Nedre
  Buadalsvatnet: «fra vest» (rett linje uten vann) kommer først, og nord og nordøst går rundt.
  Fra trykk til svar ca. 4–5 s i Chromium.
- Ikke med: høydeforskjeller og bratte skrenter (kartet viser dem ikke tydelig nok).

Det opprinnelige forslaget:
- Sjekk langs den rette linja (Kartverkets kart, punkter med 8 m mellomrom) om den krysser vann.
- Krysser den vann: prøv Esris gangmodus («Walking Time») for gåstykket. Den følger gangveier og
  stier som Esri kjenner. Det må testes om Esri kjenner stiene og demningene ved Tistreivatnet og
  Buadal; gjør den ikke det, vises gåstykket som før, men med teksten «krysser vann – gå rundt».
- Ikke gjett stier: en sti vises bare når den kommer fra en kilde (Esri eller Kartverket).

### F. Gåstykket følger alltid stiene – GJORT (v1.0.744)
Eieren 2026-12-25: ruta til Vaulen fra Åkrehamn gikk i rett linje fra Åkravegen, og «ruten skal følge
stier til vannet». Det finnes to gode stier dit, nord og sør for Strigvatnet. Årsak: gangveien ble bare
regnet ut når den rette linja krysset et annet vann (C). Slik det ble:
- Gåstykket regnes alltid som i «Lag egen tur» (`gangveiLangsStier` i `public/gatur.js`): samme kostnader
  (terreng 2,6 og sti 0,8), Turrutebasen og kommunens turkart. Det slutter der stien først når vannet,
  uansett hvor merket står. Rett linje bare når kartet mangler eller vannet ikke kan nås.
- Teksten sier om det er sti hele veien, delvis eller ikke i det hele tatt (`stiAndel`).
- `finnStistarter` i `public/gangvei.js` går fra vannkanten og utover og finner der stiene møter kjørbar vei
  (sammenhengende grå strek; traktorvei er stiplet). Inntil åtte slike steder sendes til Esri i tillegg til de
  17 målene. Uten dem ble Myrdalvegen, der den sørlige stien starter, aldri funnet. 25 ruter per trykk gir om
  lag 800 trykk i måneden gratis (før 1 150).
- To ruter fra samme side vises begge når de når vannet hvert sitt sted (200 m). Høyst fem valg, før tre.
- Begynner stien før veien slutter, slutter kjøringen der (`kuttTilbakeLangsVeien`).
- Ikke med: høydeforskjeller, og om veien er åpen for bil eller har parkering.

### E. Samme rutevalg i 3D – GJORT (v1.0.216)
Eieren 2026-12-18: tre ruter til Røyningsvatnet i kartet, men 3D viste alltid den første. Nå har
ruteboksen «Fly veien i 3D», og «Se i 3D» i infoboksen tar med ruta når den vises til det vannet:
`/3d.html?vann=<id>&fra=<lng>,<lat>&rute=<nr>[&fly=1]` (`lenke3d` i `app.js`, `ruteFraAdressen` i
`3d.js`). Ruta lagres ikke (Esri tillater det ikke); 3D henter rutevalgene på nytt fra samme
startsted og viser nr. `rute`. Esri svarer likt på samme spørring; finnes ikke nummeret, vises den
raskeste. Koster 17 nye ruter hos Esri per åpning, som før.

### D. Velg innsteg selv (huskes på enheten)
«Velg hvor du går inn»: trykk i kartet ved vannet, så går ruta dit. Valget huskes per vann på
enheten (som startstedet i dag) og vises som ditt eget valg, ikke som en kommunal opplysning. Dette
dekker lokalkunnskap som «enklere fra vest» uten at appen må gjette.

## Testtilfeller
- Nedre Buadalsvatnet (`s607048`): forslag fra vest skal finnes.
- Tistreivatnet (`s306901`): gåstykket skal ikke gå over Brekkevatnet. Det skal gå over demningen
  eller ha tydelig advarsel.

## Ukjent før start
- Gratiskvoten for Esri-ruting med dagens nøkkel (B).
- Om Esris gangmodus kjenner stier på Karmøy (C).
