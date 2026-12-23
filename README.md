# Tur og Fisk

Appen het Karmøy Fiskevann til v1.0.550. Nå velger brukeren kommune på Haugalandet (Karmøy og Bokn
er klare; Haugesund, Tysvær, Sveio, Vindafjord, Etne og Utsira står som «Kommer»), og bare den valgte
kommunens data lastes. Se [docs/ny-kommune.md](docs/ny-kommune.md) og [docs/domene.md](docs/domene.md).

Kart-app for ferskvannsfiske i Karmøy kommune. Den viser hvor du kan fiske og hvor du kjøper
fiskekort, hvor det er fiskeforbud, og hvor du må spørre grunneier – og har en personlig
fiskedagbok som virker uten nett.

**Prøv den:** <https://turogfisk.no> (den gamle adressen <https://karmoyfiske.hallgeirolsen.com> sender videre dit)
På mobil kan du legge den til på hjemskjermen (iPhone: Del → «Legg til på Hjem-skjerm»;
Android: meny → «Installer app»), så åpnes den som en app.

## Hva den gjør

- **Kart over 134 vann og tjern** på Kartverkets topografiske kart:
  - **Grønn** – de 43 godkjente fiskevannene i kommunens fiskekart, med sone, grunneierlag,
    Vipps og kjøpesteder, parkering og adkomst.
  - **Rød** – 15 vann med fiskeforbud (3 med vasspest).
  - **Gul** – andre vann: kontakt grunneier.
- **Fiskearter** med silhuetter, fra kommunens fiskekart og fiskefunn i GBIF.
- **Fisketider** – Dagens beste vindu på én stor linje øverst («Best i dag 08:49 til 10:52»), og bak «Vis detaljer»: huggtabell for i dag og to dager fram for et valgt sted: grålysning/skumring, lufttrykk, måne og en døgnfigur. Sol og måne regnes lokalt; lufttrykk fra Open-Meteo.
- **Regler & kort** – barn under 16, fiskekortsonene, smittevern og fiskeravgift.
- **Fiskedagbok** – logg fangster med bilde og GPS-posisjon, skriv erfaringer per vann,
  se statistikk og tidslinje. Backup til en zip-fil.
- **Del med andre** – en ny art på et sted eller en egen tur kan deles; appens eier godkjenner
  (`/godkjenn.html`) før den vises for alle, merket «Meldt av brukere».
- **Offline** – appen, vanndataene og loggen ligger på telefonen.

Opplysningene er hentet fra kommunens fiskekart (2012) og nettside, Kartverket og GBIF, og kan
være utdatert. Sjekk alltid med kommunen eller grunneier før du fisker.

## Dokumentasjon

| Fil | Innhold |
|---|---|
| [DESIGN.md](DESIGN.md) | Arkitektur, valg, hvordan vanndataene lages, kilder og lisenser |
| [CHANGELOG.md](CHANGELOG.md) | Endringer, nyeste øverst |
| [CLAUDE.md](CLAUDE.md) | Regler og kontekst for videre utvikling (også med Claude) |
| [docs/ny-kommune.md](docs/ny-kommune.md) | Veiledning for å sette opp appen for en annen kommune: kilder, skript, Cloudflare, hva som er Karmøy |
| [docs/sesjonsnotat.md](docs/sesjonsnotat.md) | Status nå, hva som venter, lærdom og oppstartsprompt for neste økt |

## Utvikling

Krever Node 22+.

```bash
npm ci
npm run dev        # http://localhost:8787
npm test           # logikken (vitest)
npm run test:nettleser  # appen og 3D i Chromium (Playwright, e2e/)
npm run vann:hent  # oppdater vann og arter
npm run deploy     # publiser til Cloudflare
```

Ingen byggesteg – alt i `public/` serveres som det er. Serverdelen for det som deles er
`worker/index.js` (Cloudflare Worker + D1); lokalt trenger den `ADMIN_NOKKEL` i `.dev.vars`. Endre fiskevann, forbud, soner og
kjøpesteder i konfigurasjonen øverst i `scripts/hent-vann.mjs`.

## Kilder

Kart og stedsnavn © Kartverket (CC BY 4.0) · fiskevann, soner og forbud fra Karmøy kommune ·
fiskefunn fra GBIF.org (CC BY 4.0) · omriss © OpenStreetMap-bidragsytere (ODbL) når de brukes.
Full liste med lisenser i [DESIGN.md](DESIGN.md#5-kilder-og-lisenser) og i appen under «© Kilder».
