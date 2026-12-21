# Grensesnitt og hastighet: fem forbedringer

> **Status: PÅGÅR – 2026-12-21.** Eieren sa ja til alle fem, i denne rekkefølgen. Punkt 4 gjøres i en egen tråd.

Bakgrunn: oppstarten ble målt i Chromium i mobilbredde (390 px) med prosessoren bremset fire
ganger, og kartet og Fisketider ble sett over på skjermbilder. Ikke prøvd på telefon.

| Nr. | Forbedring | Status |
|---|---|---|
| 1 | **Mindre trengsel i kartet.** Merkene hadde samme størrelse uansett zoom, så de 135 vannene lå oppå hverandre når hele Karmøy vises. | Ferdig (v1.0.508): `merkeTrinn` i `app.js` setter `data-merker` på kartet (liten under zoom 11, middels under 12,5, ellers full), og `style.css` krymper merkene. Det valgte vannet har alltid full størrelse. Trykkflaten er ikke endret. |
| 2 | **Raskere oppstart.** Forsiden henter 42 JavaScript-filer og 58 forespørsler før kartet er klart. Hent logg, Fisketider, turer og deling først når de åpnes, og forhåndslast kjernen. | Planlagt |
| 3 | **Vis at appen laster.** Ingen lasteindikator ved oppstart; kartet er tomt til vannene vises. | Planlagt |
| 4 | **Fisketider: svaret først.** Én stor linje med dagens beste vindu, resten bak «Vis detaljer». Nederste linje havner bak bunnmenyen. | Egen tråd |
| 5 | **Ryddigere topp på mobil.** Skjul pluss og minus på berøringsskjerm, flytt versjonen til «© Kilder». | Planlagt |
