# Ryddigere utseende: 13 forbedringer

> **Status: FERDIG (v1.0.686) – 2026-12-23.** Alle 13. Eieren sa «Ta alle i rekkefølge». Ikke prøvd på en ekte telefon.

Bakgrunn: v1.0.680 ble sett gjennom på turogfisk.no i Chromium i iPhone-bredde (390 px) og på bred
skjerm (1280 px), i lyst og mørkt tema. Ikke prøvd på en ekte telefon.

| Nr. | Forbedring | Status |
|---|---|---|
| 1 | **Infoboksen: svaret først.** Statusen sto under arter og gode tider. | Ferdig (v1.0.686): merkelapp i `.status-topp` rett under navnet (`vannArkHtml` i `infoboks.js`). Gjelder ferskvann; sjøplassene har merkelappen øverst i Info-fanen som før. |
| 2 | **Én familie av knapper.** Seks utseender i infoboksen. | Ferdig (v1.0.686): fylt, ramme (`--knapp-kant`) og understreket lenke. Grønt bare på «Logg fangst» og «Lagre». |
| 3 | **Færre skriftstørrelser og hjørner.** 15 størrelser i infoboksen, over ti radier. | Ferdig (v1.0.686): `--tekst-xs` til `--tekst-xl` og `--radius-s`, `-m`, `-l`, `-rund` i `style.css`. Store tall, emoji-ikoner og tekst inne i SVG-figurene har egne størrelser. `3d.css` og godkjenningssiden er ikke gått gjennom. |
| 4 | **Større trykkflater.** Flere lenker og knapper var 15–32 px høye. | Ferdig (v1.0.686): `--trykk-min` (44 px). «Fra meg / Velg i kart» ble gjort lave 2026-12-21 for å spare plass; de er 44 px igjen. Lenker midt i en setning følger linja. |
| 5 | **Bunnmenyen som fanelinje.** | Ferdig (v1.0.686): ingen rammer, valgt fane med farge og felt bak ikonet, samlet i midten på bred skjerm. |
| 6 | **Vipps-boksen nøytral.** Boksen var tonet i Vipps-oransje og så rødlig ut. | Ferdig (v1.0.686). |
| 7 | **Fiske-panelet som ark** med lukkekryss og håndtak, og én slags avkrysning. | Ferdig (v1.0.686): `#legend` har klassen `sheet`; `.bryter` har samme avkrysning som `.filter-tegn`. På bred skjerm står panelet til venstre som de andre arkene, ikke ved knappene til høyre. |
| 8 | **Strekikoner i stedet for emoji** (📍 🐟 👧 🎫 🎯). | Ferdig (v1.0.686): `public/ikoner.js` (`ikon(navn)`). Byttet i knapper, overskriftene i «Regler & kort», fangstpunktene og tittelen. Merkene i Min logg (`merker.js`), årsoppsummeringen, varseltypene (`lister.js`), erfaringskortene, forbudsboksen og været og fangstene i 3D fulgte i samme versjon (eieren 2026-12-23): feltet `ikon` der er navnet på et ikon i `ikoner.js`. Årsoppsummeringen og 3D er ikke sett på i bilder, bare kjørt i testene. |
| 9 | **Fisketider, detaljer:** klokkeslett i skrivemaskinskrift, svake timetall. | Ferdig (v1.0.686): `tabular-nums` i stedet for skrivemaskinskrift; timetallene i tekstens farge, 12–13 px. |
| 10 | **Tom logg:** fire nuller og tom graf. | Ferdig (v1.0.686): `.logg-tom` i `visMinLogg` når det verken er fangster eller erfaringer; tallene og grafen skjules da. |
| 11 | **Regler & kort:** sonene som grupper som åpnes. | Ferdig (v1.0.686): `soneGruppeHtml` i `regler.js` (`<details class="vannliste-gruppe sone-gruppe">`). Gjelder kommunene med soner. |
| 12 | **Like vinkler på det som åpnes.** | Ferdig (v1.0.686), tatt sammen med nr. 4. |
| 13 | **Bred skjerm:** begrens tekstbredden i Fisketider. | Ferdig (v1.0.686): teksten i Fisketider er høyst 72 tegn bred fra 720 px; figurene bruker hele bredden. |
