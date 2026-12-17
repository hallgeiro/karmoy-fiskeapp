# Gjøremålsliste

> Oppdatert 2026-12-16. Hake av her når noe er gjort, og følg reglene for planer i
> [CLAUDE.md](../CLAUDE.md) (statuslinje i planfila, tabellen i [README.md](README.md) og CHANGELOG).

## Neste

- [x] **Filter i tegnforklaringen** (status og fiskearter) – ferdig i v1.0.29.

- [x] **Redigere fangster og erfaringer** – [plan](rediger-logg.md). Ferdig i v1.0.37.
- [ ] **Synlig «© Kartverket»** i versjonslinja under tittelen – [plan](kartkreditering.md).
      Venter på at eieren bestemmer seg.

- [x] **«Se i 3D»** – [plan](3d-visning.md). Prototype v1.0.77, knapp og fart v1.0.81.
- [x] **Lys fra bebyggelse om natta i 3D** – [plan](3d-nattlys.md). Ferdig i v1.0.83.
- [x] **Fly veien i 3D** – [plan](3d-fly-veien.md). Ferdig i v1.0.94, med veien i vanlig kart.
- [ ] **Mer lagret for bruk uten nett** – [plan](uten-nett.md). Forslag 2026-12-16; eieren valgte å
      la det ligge foreløpig.

## Forslag til forbedringer (Claude 2026-12-16, eieren har ikke valgt ennå)

- [ ] **Gangtid for stykket i terrenget** i veibeskrivelsen («ca. 2,8 km i terrenget – ca. 45 min å
      gå»), regnet med rolig gange i terreng. Lite arbeid (`ruteTekst` i `public/rute.js`).
- [x] **Dagens fisketid i infoboksen** – ferdig i v1.0.113 («Gode tider i dag», `godeTider` i
      `huggtabell.js`, `fisketidKortHtml` i `fisketider.js`).
- [ ] **Fangstene dine i 3D:** fangster med posisjon som små markører i 3D-visningen.
- [ ] **Været i 3D:** varselet fra Fisketider som skyer, mørkere ved regn og en pil for vindretning
      (nevnt som mulig neste steg i [3D-planen](3d-visning.md)).
- [ ] **Automatisk nettlesertest i «Tester»:** Playwright i GitHub Actions som åpner appen og
      3D-siden og sjekker at konsollen er uten feil. I dag tester «Tester» bare logikken.
- [ ] **Grenbygg av i Cloudflare** (eieren, ikke kode): Workers → karmoy-fiskeapp → Settings →
      Build → Branch control, så «Workers Builds» ikke gir rødt kryss på pull requester.

## Opprydding i koden (Claude 2026-12-16)

Liten opprydding (anbefalt, appen skal se ut og virke som før). Gjort i v1.0.119: felles ting
ligger i `public/felles.js` (`esc`, `STATUS`, `KARMØY_OMRÅDE`), Kartverket-adressen i `vannkart.js`.
- [x] Samle `esc()` (finnes i `public/app.js`, `public/logg.js` og `public/3d.js`) i én felles fil.
- [x] Samle statusnavn og farger (`STATUS` i `public/app.js` og `public/3d.js`).
- [x] Samle grensene for kartområdet (`KARMOY_BOUNDS`/`maxBounds` i `app.js`, `KARMØY_GRENSER` i
      `3d.js`, `RUTE_OMRÅDE` i `rute.js`) og Kartverket-adressen (`app.js` og `vannkart.js`).
- [x] Rett den utdaterte kommentaren i `public/3d.js` (ved «Stopp «Fly rundt» når brukeren tar på
      kartet selv»): den nevner `setBearing`, men «Fly rundt» bruker nå `easeTo`.

Kan vente:
- [ ] Dele `public/3d.js` (734 linjer: sol og lys, flyging, vei og kart) i to–tre filer.
- [ ] La 3D-siden lese vannene fra den lokale databasen i stedet for `seed.sql`, så den også ser
      egne soner. Dette er en funksjonsendring, ikke bare opprydding.

## Venter på noe

- [ ] **Omriss av vann fra OpenStreetMap** – [plan](osm-omriss.md). Importen må kjøres fra en
      maskin der Overpass svarer.
- [ ] **Finn grunneier** – [plan](finn-grunneier.md). Venter på nettverkstilgang til Geonorge og
      riktig lenkeformat til Kartverkets eiendomsoppslag.

## Mindre ting

Se [mindre.md](mindre.md) for detaljer.

- [ ] Sjekk Strigvatn / Strigvatnet (to oppføringer ca. 300 m fra hverandre).
- [ ] Minstestørrelse for karpe-silhuetten i tidslinjen.
- [ ] Legg inn grunneierlag for Avaldsnes når det er kjent.
- [ ] Støy fra avbrutte kartfliser i konsollen.
- [ ] Kontaktinfo til grunneierlagene, hvis eieren skaffer den.

## Drift

- [x] Eget domene: <https://karmoyfiske.hallgeirolsen.com> (v1.0.27).
- [x] ~~Flytte loggen fra den gamle adressen~~ – ikke nødvendig: appen var bare testet, så det
      fantes ingen data å ta vare på (2026-11-24).
