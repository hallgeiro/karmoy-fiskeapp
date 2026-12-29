# Jevnere kart og 3D

> **Status: FERDIG (v1.0.805) – 2026-12-29.** Ute i v1.0.799, tatt tilbake i v1.0.800 da eieren meldte at 3D hakket på iPad, og lagt inn
> igjen da det viste seg å være regnet (v1.0.803). Ikke bekreftet på iPad.

Eieren 2026-12-29: «Jeg er littbusikker på det jeg ønsker å se på flyt i kartet og 3d ønsker en annen enda mer smooth
opplevelse». Det ble målt først, og bare det som viste seg å hakke, er endret.

## Målt
Med ekte kartbilder i Chromium på 390 × 844, 80 ms svartid og prosessoren bremset fire ganger (`Emulation.setCPUThrottlingRate`).
Millisekunder mellom bildene; 95 % av bildene var raskere enn tallet. Én måling per rad, så små forskjeller sier ikke noe.

| Flyfotokartet | Før | Etter |
|---|---|---|
| Zoome inn med to fingre | 147 | 31 |
| Dra | 123 | 19 |
| Zoome videre inn | 201 | 44 |
| Dra, nær | 128 | 27 |
| Zoome ut | 159 | 53 |

- **Kartet uten flyfoto** gikk jevnt fra før (18 ms når det dras, 29–44 ms når det zoomes) og er omtrent likt etterpå.
- **3D**, kamera 10 km på 15 s: appens utregning av kartbilder stoppet kartet 12–14 ganger i mer enn 8 ms, lengst 88–140 ms.
  Etterpå ingen over 8 ms, lengst 4.
- **Skjermkortet er ikke flaskehalsen på en Mac:** på eierens Mac mini (M1, v1.0.794, 1536 × 1152 piksler) tar ett 3D-bilde 6,0 ms
  ved 72° og 5,4 ms ved 62°, målt med `kart.redraw()` og `readPixels`. 60 bilder i sekundet gir 16,7 ms.
- **Ikke målt:** en ekte telefon, og 3D i bilder per sekund etter endringen. Skymiljøet har ikke skjermkort, og Claudes
  nettleser på Mac-en tegner sjelden når den er skjult. Bremsingen gjelder trolig bare hovedtråden, så hvor fort kartbildene
  blir ferdige på en telefon, er heller ikke målt.

## Gjort
- `flisarbeid.js` sender utregningen til workeren `flisarbeider.js`; oppgavene står i `flisoppgaver.js`. Virker ikke workeren,
  gjøres arbeidet i hovedtråden som før. Nye utregninger per kartbilde skal inn der, ikke i tråden som flytter kartet.
- `jevnzoom.js`: hjul, styreflate og to fingre flytter kartet med en fjær, så farten går jevnt over i landingen. Bruker Leaflets
  indre funksjoner; sjekk den når Leaflet oppdateres.
- **Skarp skrift (eieren 2026-12-29: «Kan det med skriften under zoom stop fikses»):** Kartverkets kart er ferdige bilder på
  256 piksler (`WMTSCapabilities` har ingen større), så skriften er bare skarp på hele nivåer. Kartet lander derfor på et helt
  nivå, videre i samme retning når det er kommet mer enn 0,3 forbi. Flyfotoet blir stående der det slippes, og lander når
  brukeren bytter til kart. **Valgt bort:** bilder fra nivået under, forminsket. Det er skarpt, men skriften blir opptil halvparten så stor.
- `settMåkeZoom` setter skalaen på måkene, ikke på hele kartet, så nettleseren slipper å regne ut stilen til alle merkene.

## Etterpå: regnet hakket på iPad (v1.0.803)
Eieren etter at v1.0.794 var tilbake: «Hakker fremdeles, kan det være regnet på ipad», og etter å ha satt klokka til en time uten
regn: «Ja flyr mye roligere uten regn». Regnet var altså hovedårsaken, og v1.0.799 trolig ikke (ikke bevist).
Regnlaget var tre lag i bevegelse under en maske, med pulserende styrke rundt dem. Nå er det to lag uten maske, med
gjennomsiktigheten på lagene selv, og ett lag mens kameraet flyr.

Målt i WebKitGTK 2.52.6 uten skjermkort (500 × 612, 20 s av Karmøymarsjen, to turer av hver). Midterste tid mellom bildene i ms:

| Regnet | Uten regn | Med regn | Regnet koster |
|---|---|---|---|
| Før: tre lag og maske | 135 og 130 | 183 og 186 | ca. 52 |
| To lag uten maske | 134 og 126 | 158 og 166 | ca. 32 |
| Ett lag mens kameraet flyr | 135 og 140 | 157 og 174 | ca. 28 |

Regnet koster altså fortsatt noe. Hvor mye det er på en iPad med skjermkort, er ikke målt. Hakker det fortsatt der, er neste steg å
skjule regnet mens kameraet flyr.

## Målt på eierens iPad (2026-12-29, v1.0.804)
Målingen under, 30 s av Karmøymarsjen per tur. Safari 27.2, 1194 × 702, tetthet 2, skjerm med opptil 120 bilder i sekundet.

| Tur | Bilder per sekund | 95 % (ms) | Lengst (ms) | Hakk per minutt |
|---|---|---|---|---|
| Uten regn | 96 | 25 | 58 | 6 |
| Med regn | 93 | 26 | 64 | 8 |
| Uten regn, egen tråd (v1.0.799) | 116 | 11 | 25 | 0 |
| Med regn | 93 | 25 | 65 | 12 |
| Uten regn | 96 | 25 | 58 | 8 |

- Det lettere regnet koster nesten ingenting på iPad-en.
- Alle hakkene som var igjen, kom sammen med nye kartbilder, og med workeren var det ingen. v1.0.799 var altså ikke årsaken.
- Egen tråd er bare målt én gang, og `willReadFrequently` (v1.0.805) er ikke målt på iPad.

## Krasjet i WebKit (v1.0.805)
Med workeren krasjet nettsiden av og til i WebKitGTK. Kjernefila viser et stopp i en worker-tråd, kalt fra JavaScript i WebKits
tegnekode. Uten symboler er det ikke sikkert hva det var, men det ligner feil i minnet for bilder på skjermkortet. Lerretene i
`vannflate.js`, `stilag.js` og `nattlys.js` lages derfor med `willReadFrequently`, så nettleseren holder dem utenom skjermkortet, der
de likevel ikke hører hjemme: hvert bilde leses tilbake med en gang.

Målt med 10 oppgaver om gangen i 40 sekunder, seks runder av hver: 1481–2024 kartbilder før og ett krasj, 2598–3366 etter og ingen
krasj. Deretter 8 runder og 4 flyturer til med rettingen uten krasj, mens begge flyturene uten den krasjet. Nye lerret i `flisoppgaver.js` sine oppgaver skal ha det samme valget.

**Målingen (`3d-maling.js`, `/3d.html?forslag=karmoymarsjen&maling=1`)** kjøres på iPad-en: 30 sekunder av samme tur seks ganger. Første tur
teller ikke, så kommer «uten regn», «med regn», «uten regn, kartbildene regnet ut i siden», «med regn» og «uten regn». Slik leses tallene:
- «Med regn» klart dårligere: skjul regnet mens kameraet flyr.
- «Regnet ut i siden» klart bedre enn «uten regn»: workeren gjør det verre på iPad.
- Flere hakk med nye kartbilder enn ellers: hakkene kommer når kartbildene leveres til kartet, så leveringen må fordeles.

Når eieren er fornøyd på iPad: ta bort målingen.
