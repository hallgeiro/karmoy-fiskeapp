# Mindre forbedringer: bakgrunn

> **Status: BAKGRUNN – 2026-12-21.** Lista over små ting som gjenstår, står i
> [README.md](README.md) under «Mindre ting». Her står bare bakgrunnen og eierens ord for dem.
> Ting som er gjort, er tatt ut; de står i [CHANGELOG.md](../CHANGELOG.md).

- **Små animasjoner (eieren sa ja til alle seks 2026-12-18; kort video til eieren før
  sammenslåing; av ved redusert bevegelse).** Nr. 1–4 er gjort (fangst i håven v1.0.175, nytt merke
  v1.0.181, ny rekord v1.0.185, ringer i vannet v1.0.193). Igjen:
  - Nr. 5: dupp i «Fisketider» som vipper i de beste timene.
  - Nr. 6: måke som av og til glir over infoboksen (påskeegg). Eieren 2026-12-18: riktig
    måkesilhuett (lange, smale vinger, svakt bøyd i albuen, ikke en V-strek). Måkene ved
    sjøfiskeplassene er laget (v1.0.224, `public/sjopynt.js`).
- **Liv ved sjøfiskeplassene:** rullende bølger og brenning langs stranden ble prøvd og tatt bort
  (v1.0.226, eieren: «ser ikke bra ut»). Ikke prøv det igjen uten at eieren ber om det.
- **Grovt flyfoto uten nett (2026-12-21):** Sentinel-2 cloudless (EOX, 2016-utgaven CC BY 4.0, 10 m
  per piksel) som reserve når Esri ikke kan nås. Vann og jorder synes, stier og hus ikke. Ikke bestemt.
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
- **Grunneierlag for Avaldsnes og kontaktinfo til grunneierlagene:** ikke oppgitt av kommunen eller
  i de andre kildene. Legges i `public/kommune.js` når det er kjent.
- **Støy i konsollen fra kartfliser:** Leaflet avbryter kartfliser når kartet flyr til et vann, og
  service workeren rapporterer det som feil. Ufarlig, men støyende ved feilsøking.
- **3D: små streker i horisonten.** Vann-sirklene langt unna blir tynne streker når de sees helt
  fra siden i 3D. Kan skjules over en viss avstand.
- **Lyd i 3D (ikke nå, eieren 2026-12-18: «vi trenger ikke lyd nå»).** Idé fra Gizmo Labs-guiden
  om lydkart: regn når varselet har regn, vind etter vindstyrken og bølgeskvulp nær vann og sjø
  (Web Audio, lydfiler med fri lisens, av/på-knapp). Ta opp igjen bare hvis eieren ber om det.
