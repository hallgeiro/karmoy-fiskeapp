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

## Etterpå: hvorfor hakket det mer på iPad?
Årsaken er ikke funnet. Prøvd 2026-12-29 i WebKitGTK 2.52.6 i skymiljøet (samme motor som Safari, men uten skjermkort):
- **36 kartbilder hver for seg:** lengste stans for ett flyfoto 238 ms før og 31 ms med workeren, men alt tok 1995 og 2269 ms.
- **«Fly turen» på Karmøymarsjen:** ingen tydelig forskjell (95 % av bildene under 242–316 ms før, 202–396 ms med workeren). I én av tre
  flyturer med workeren krasjet en WebKit-tråd; det skjedde ikke i de to uten. For få forsøk til å si om det henger sammen.

**Målingen (`3d-maling.js`, `/3d.html?forslag=karmoymarsjen&maling=1`)** kjøres på iPad-en: 30 sekunder av samme tur seks ganger. Første tur
teller ikke, så kommer «som nå», «egen tråd (v1.0.799)», «uten farge på vannet», «egen tråd» og «som nå». Slik leses tallene:
- «Egen tråd» klart dårligere: workeren er årsaken. Likt: se etter noe annet i v1.0.799 (måkenes skala, oppstarten etter en ny versjon).
- «Uten farge på vannet» klart bedre enn «som nå»: utregningen må bli billigere, ikke bare flyttes.
- Flere hakk med nye kartbilder enn ellers: hakkene kommer når kartbildene leveres til kartet, så leveringen må fordeles.

Zoomen (`jevnzoom.js`) hører til kartet, ikke 3D. Den kan komme tilbake for seg, men må prøves på iPad først.
Når årsaken er funnet: ta bort målingen og workeren hvis den ikke skal brukes.
