# Grensesnitt og hastighet: fem forbedringer

> **Status: FERDIG (v1.0.515) for punkt 1, 2, 3 og 5 – 2026-12-21. Punkt 4 pågår i egen tråd.** Eieren sa ja til alle fem, i denne rekkefølgen. Punkt 4 gjøres i en egen tråd.

Bakgrunn: oppstarten ble målt i Chromium i mobilbredde (390 px) med prosessoren bremset fire
ganger, og kartet og Fisketider ble sett over på skjermbilder. Ikke prøvd på telefon.

| Nr. | Forbedring | Status |
|---|---|---|
| 1 | **Mindre trengsel i kartet.** Merkene hadde samme størrelse uansett zoom, så de 135 vannene lå oppå hverandre når hele Karmøy vises. | Ferdig (v1.0.508): `merkeTrinn` i `app.js` setter `data-merker` på kartet (liten under zoom 11, middels under 12,5, ellers full), og `style.css` krymper merkene. Det valgte vannet har alltid full størrelse. Trykkflaten er ikke endret. |
| 2 | **Raskere oppstart.** Forsiden henter 42 JavaScript-filer og 58 forespørsler før kartet er klart. | Ferdig (v1.0.510), men annerledes enn foreslått. Målingen viste at flaskehalsen var databasen: `db-worker.js` med SQLite (1,5 MB) startet først når alle modulene var hentet. `public/db-start.js` starter den nå med en gang, og `db.js` tar over. Etterlignet 4G (9 Mbit/s, 100 ms, prosessor bremset 4 ganger, uten service worker, median av fem): vannene synlige etter 2,8 s mot 3,6 s. Å hente Fisketider først ved åpning ble prøvd og ga ingen målbar forskjell (3,62 mot 3,63 s), så det ble ikke tatt med. Modulene ligger bare to ledd dypt, så forhåndslasting av dem gir lite. Testserveren komprimerer ikke, så tallene er ikke de samme som på den publiserte siden. |
| 3 | **Vis at appen laster.** Ingen lasteindikator ved oppstart; kartet er tomt til vannene vises. | Ferdig (v1.0.513): «Henter vannene …» står i `index.html` (vises før skriptene er hentet, etter 0,4 s) og tas bort av `skjulLaster` i `app.js` når vannene er tegnet eller databasen ikke starter. Grå plassholdere i infoboksen er ikke laget: flo og fjære har alt en tekst mens den hentes. |
| 4 | **Fisketider: svaret først.** Én stor linje med dagens beste vindu, resten bak «Vis detaljer». Nederste linje havner bak bunnmenyen. | Egen tråd |
| 5 | **Ryddigere topp på mobil.** Skjul pluss og minus på berøringsskjerm, flytt versjonen til «© Kilder». | Ferdig (v1.0.515): pluss og minus skjules med «pointer: coarse» i «style.css». Versjonen ble ikke flyttet: tittelen med versjonen glir alt bort etter fire sekunder, og versjonen står under «© Kilder» fra før (forslaget bygde på et skjermbilde tatt rett etter oppstart). Ulempe: uten knappene kan du ikke zoome ut med én hånd. |
