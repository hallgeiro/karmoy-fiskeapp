# Ryddigere utseende: 13 forbedringer

> **Status: PÅGÅR – 2026-12-22.** Nr. 1–6 og 12 i v1.0.681. Nr. 7–11 og 13 gjenstår. Eieren sa «Ta alle i rekkefølge».

Bakgrunn: v1.0.680 ble sett gjennom på turogfisk.no i Chromium i iPhone-bredde (390 px) og på bred
skjerm (1280 px), i lyst og mørkt tema. Ikke prøvd på en ekte telefon.

| Nr. | Forbedring | Status |
|---|---|---|
| 1 | **Infoboksen: svaret først.** Statusen sto under arter og gode tider. | Ferdig (v1.0.681): merkelapp i `.status-topp` rett under navnet (`vannArkHtml` i `infoboks.js`). Gjelder ferskvann; sjøplassene har merkelappen øverst i Info-fanen som før. |
| 2 | **Én familie av knapper.** Seks utseender i infoboksen. | Ferdig (v1.0.681): fylt, ramme (`--knapp-kant`) og understreket lenke. Grønt bare på «Logg fangst» og «Lagre». |
| 3 | **Færre skriftstørrelser og hjørner.** 15 størrelser i infoboksen, over ti radier. | Ferdig (v1.0.681): `--tekst-xs` til `--tekst-xl` og `--radius-s`, `-m`, `-l`, `-rund` i `style.css`. Store tall, emoji-ikoner og tekst inne i SVG-figurene har egne størrelser. `3d.css` og godkjenningssiden er ikke gått gjennom. |
| 4 | **Større trykkflater.** Flere lenker og knapper var 15–32 px høye. | Ferdig (v1.0.681): `--trykk-min` (44 px). «Fra meg / Velg i kart» ble gjort lave 2026-12-21 for å spare plass; de er 44 px igjen. Lenker midt i en setning følger linja. |
| 5 | **Bunnmenyen som fanelinje.** | Ferdig (v1.0.681): ingen rammer, valgt fane med farge og felt bak ikonet, samlet i midten på bred skjerm. |
| 6 | **Vipps-boksen nøytral.** Boksen var tonet i Vipps-oransje og så rødlig ut. | Ferdig (v1.0.681). |
| 7 | **Fiske-panelet som ark** med lukkekryss og håndtak, og én slags avkrysning. | Gjenstår. |
| 8 | **Strekikoner i stedet for emoji** (📍 🐟 👧 🎫 🎯). | Gjenstår. |
| 9 | **Fisketider, detaljer:** klokkeslett i skrivemaskinskrift, svake timetall. | Gjenstår. |
| 10 | **Tom logg:** fire nuller og tom graf. | Gjenstår. |
| 11 | **Regler & kort:** sonene som grupper som åpnes. | Gjenstår. |
| 12 | **Like vinkler på det som åpnes.** | Ferdig (v1.0.681), tatt sammen med nr. 4. |
| 13 | **Bred skjerm:** begrens tekstbredden i Fisketider. | Gjenstår. |
