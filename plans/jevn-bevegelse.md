# Jevnere kart og 3D

> **Status: TATT TILBAKE (v1.0.800) – 2026-12-29.** Var ute i v1.0.799. Eieren samme dag: «Prøvde på ipad, den hakker vesentlig
> mer nå» og «Testet karmøymarsjen». Tallene under er fra Chromium og sa altså ikke noe om Safari på iPad.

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

I samme miljø var det ingen tydelig forskjell på v1.0.794 og v1.0.799 på samme tur, men i én av tre flyturer med workeren krasjet en
WebKit-tråd (for få forsøk til å si om det henger sammen).

**Målingen (`3d-maling.js`, `/3d.html?forslag=karmoymarsjen&maling=1`)** kjøres på iPad-en: 30 sekunder av samme tur seks ganger. Første tur
teller ikke, så kommer «uten regn», «med regn», «uten regn, egen tråd (v1.0.799)», «med regn» og «uten regn». Slik leses tallene:
- «Med regn» klart dårligere: regnlaget (`.regn3d`) må bli lettere å tegne. Det er tre lag i bevegelse under en maske over hele skjermen.
- «Egen tråd» klart dårligere enn «uten regn»: workeren gjorde det verre.
- Flere hakk med nye kartbilder enn ellers: hakkene kommer når kartbildene leveres til kartet, så leveringen må fordeles.

Zoomen (`jevnzoom.js`) og workeren kan vurderes på nytt når målingen er kjørt på iPad-en. Zoomen hører til kartet, ikke 3D. Den kan komme tilbake for seg, men må prøves på iPad først.
Når det er avgjort: ta bort målingen, og workeren hvis den ikke skal brukes.
