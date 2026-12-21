# Mindre forbedringer

> **Status: SAMLELISTE – 2026-11-20.** Små ting som er sett, men ikke prioritert.

- **Små animasjoner (eieren sa ja til alle 2026-12-18, gjøres i denne rekkefølgen, kort video
  til eieren før sammenslåing; av ved redusert bevegelse):**
  1. ~~Fangst i håven~~ – FERDIG (v1.0.175, `visHåv` i `public/logg.js`).
  2. ~~Nytt merke / sesongmål nådd~~ – FERDIG (v1.0.181, `nyeÅFeire` i `public/logg.js`).
  3. ~~Ny rekord i «Min logg»~~ – FERDIG (v1.0.185, `erNyRekord` i `public/logg.js`).
  4. ~~Ringer i vannet~~ – FERDIG (v1.0.193, `visRinger` i `public/app.js`).
  5. Dupp i «Fisketider» som vipper i de beste timene.
  6. Måke som av og til glir over infoboksen (påskeegg).
- **Måker (eieren 2026-12-18, del av nr. 6):** riktig måkesilhuett (lange, smale vinger, svakt bøyd
  i albuen, ikke en V-strek). Skal også gli over ved sjøfiskeplassene med ujevne mellomrom, ikke bare
  over infoboksen.
- **Fiskevak (eieren 2026-12-18):** enkle ringer med ujevne mellomrom mens et vann står åpent –
  FERDIG (v1.0.224, `planleggVak` / `planleggVak3d`). Ikke ved sjøplassene.
- **Liv ved sjøfiskeplassene (eieren 2026-12-18):** rullende bølger og brenning langs stranden ble
  prøvd og tatt bort (v1.0.226: «ser ikke bra ut»). Igjen er solglitter (3D) og små måker som av og til seiler over (begge) –
  FERDIG (v1.0.224, `public/sjopynt.js`).
- **Google-kart i 3D og «Fly veien» (vurdert 2026-12-21, eieren: behold dagens kart):** prøvd med
  Googles 3D-kart (Maps JavaScript API) på veien til Kalstø, før/etter-bilde i prosjektfilene
  (`google-3d/for-etter-mobil.png`). Flyfotoet er klart skarpere enn Esri på nært hold, men Karmøy har
  ikke ekte 3D-hus og -trær hos Google; det er flyfoto på terreng, som i dag. Ikke tatt inn fordi det
  krever Google Cloud-konto med betalingskort, ikke kan lagres for bruk uten nett, Google Maps-logo og
  kildetekst må vises, og sol, vær, topper og merker i 3D (MapLibre) måtte bygges på nytt. Priser
  16.12.2026 (<https://developers.google.com/maps/billing-and-pricing/pricing>): 3D-kart 5 000
  visninger gratis per måned, så 7 USD per 1 000; fotorealistiske 3D-fliser 1 000 gratis, så 6 USD
  per 1 000; satellittfliser 100 000 gratis, så 0,60 USD per 1 000. Mulig senere: Google som valgfritt
  «skarpt flyfoto»-lag (ikke prøvd).
- **Strigvatn / Strigvatnet:** stedsnavnregisteret har to oppføringer ca. 300 m fra hverandre;
  markøren «Strigvatnet» ligger i det lange vannet ved Vaulen, mens kartets eget navn står ved
  det andre. Sjekk hvilken som er riktig, og om den andre skal fjernes eller få et `punkt`.
- **Karpe i tidslinjen:** med 40 % størrelse blir karpe-silhuetten ca. 16 px i tidslinjen.
  Vurder en minstestørrelse for små ikoner.
- **Grunneierlag for Avaldsnes:** ikke oppgitt av kommunen. Legg inn når det er kjent
  (`GRUNNEIERLAG` i `public/app.js`).
- **Tile-feil i konsollen:** Leaflet avbryter kartfliser når kartet flyr til et vann, og service
  workeren rapporterer det som feil. Ufarlig, men støyende ved feilsøking.
- **Kontaktinfo til grunneierlagene:** ikke oppgitt i kildene. Legg inn hvis eieren skaffer den.
- **3D: små streker i horisonten.** Vann-sirklene langt unna blir tynne streker når de sees helt
  fra siden i 3D. Kan skjules over en viss avstand.
- **Lyd i 3D (ikke nå, eieren 2026-12-18: «vi trenger ikke lyd nå»).** Idé fra Gizmo Labs-guiden
  om lydkart: regn når varselet har regn, vind etter vindstyrken og bølgeskvulp nær vann og sjø
  (Web Audio, lydfiler med fri lisens, av/på-knapp). Ta opp igjen bare hvis eieren ber om det.
- **Turer og topper:** flyttet til egen plan, [turer.md](turer.md).
