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

- [x] **Gangtid for stykket i terrenget** – ferdig i v1.0.124 («…, ca. 50 min å gå»). Regnet med
      DNTs tommelfingerregel 3,5 km/t (sti, uten pauser), rundet opp til 5 min (`gangMinutter` i
      `public/rute.js`). Stigning (DNT: +15 min per 100 m) er ikke med; kan legges til i 3D, der
      høydene finnes.
- [x] **Dagens fisketid i infoboksen** – ferdig i v1.0.113 («Gode tider i dag», `godeTider` i
      `huggtabell.js`, `fisketidKortHtml` i `fisketider.js`).
- [x] **Fangstene dine i 3D** – ferdig i v1.0.126: 🐟 der fangster med lagret fiskeplass ble tatt
      (innen 5 km fra vannet, høyst 40), og antall fangster i vannet under navnet.
- [x] **Været i 3D** – ferdig i v1.0.128: gråere himmel og mykere skygger når det er skyet, mørkere
      med regnstriper ved regn, og en vindpil med vindstyrke (se [3D-planen](3d-visning.md)).
- [x] **Beste tid på året per art** – ferdig i v1.0.132: «Årstiden» i Fisketider, «Nå i <måned>» under
      artene i infoboksen og én linje i «Gode tider i dag». Bare norske kilder (SNL, NJFF, Lovdata), i
      `public/sesong.js`. Ikke funnet: noe spesielt for Karmøy/Rogaland, regional fredningstid for
      ørret, og noe om trepigget stingsild.
- [x] **Automatisk nettlesertest i «Tester»** – ferdig i v1.0.134: 16 Playwright-tester (`e2e/`) i
      GitHub-sjekken «Tester»: kart, infoboks, ål fredet, Fisketider, Min logg, oppstart uten nett og
      3D (vær, «Fly rundt»), på mobil (lys) og bred skjerm (mørk), uten feil i konsollen. Eksterne
      tjenester besvares av testene (`e2e/hjelp.mjs`), så de ikke feiler når en tjeneste er nede.
- [ ] **Grenbygg av i Cloudflare** (eieren, ikke kode): Workers → karmoy-fiskeapp → Settings →
      Build → Branch control, så «Workers Builds» ikke gir rødt kryss på pull requester.

## Mindre og raskere (målt 2026-12-17)

Målt med Playwright mot live (mobilbredde, appen åpnet før):

| Nett | Før | Etter v1.0.122 |
| --- | --- | --- |
| Godt nett | ca. 1 s | ca. 0,5–1 s |
| 1,5 s svartid | 16 s | 3,3 s |
| Dårlig dekning (5 s svartid) | 42 s | 4,7 s |

- [x] Oppstart ved dårlig dekning (v1.0.122): service workeren avgjør én gang om nettet er raskt nok,
      og vann-data venter høyst 3 s når appen har vann fra før.
- [ ] `public/vendor/sqlite/index.mjs` er ikke minifisert (657 kB, 180 kB komprimert). Minifisert
      blir den ca. halvparten. Sparer ca. 90 kB første gang appen åpnes. Krever et verktøy
      (esbuild) i `npm run vendor:sqlite`.
- [ ] `data/seed.sql` sendes ukomprimert (63 kB), fordi Cloudflare ikke komprimerer `application/sql`.
      Gjelder bare når vann-dataene er endret. Kan løses med `_headers` (text/plain) – må prøves live.
- [ ] Cloudflare Web Analytics legges inn automatisk (`static.cloudflareinsights.com`) og hentes ved
      hver oppstart. Eieren kan slå det av i Cloudflare hvis det ikke brukes (ikke kode).
- Resten er allerede små: appens egne filer er ca. 60 kB komprimert, Leaflet 44 kB, SQLite WASM
  410 kB (lagres etter første gang), MapLibre lastes bare i 3D.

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
- [x] Dele `public/3d.js` i flere filer (v1.0.502, se [rydding.md](rydding.md), runde 3).
- [ ] La 3D-siden lese vannene fra den lokale databasen i stedet for `seed.sql`, så den også ser
      egne soner. Dette er en funksjonsendring, ikke bare opprydding.

## Venter på noe

- [ ] **Flere kommuner på Haugalandet** – planer og kildesjekk ligger i eget repo,
      [haugalandet-fiskeapp](https://github.com/hallgeiro/haugalandet-fiskeapp), så det ikke blandes
      inn i Karmøy-appen ennå (eieren 2026-12-17).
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
