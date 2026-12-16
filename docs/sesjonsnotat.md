# Sesjonsnotat

Formålet er at neste økt (som ikke husker denne) kan fortsette uten å spørre om det samme igjen.
Les «Start her neste sesjon» først. Endringer står i [../CHANGELOG.md](../CHANGELOG.md), planer i
[../plans/](../plans/README.md) og arkitektur i [../DESIGN.md](../DESIGN.md).

Reglene for dette notatet står i [../CLAUDE.md](../CLAUDE.md): skriv «Oppsummering <dato>» øverst
under «Start her neste sesjon» ved hver pause og slutt på økta, og hold oppstartsprompten nederst
oppdatert.

## Start her neste sesjon: Oppsummering 2026-12-16

**Claude: si dette til Hallgeir først, kort.** Vis gjøremålene som venter på ham, og spør hva han
vil gjøre.

**Live i dag:** v1.0.49 (commit 0b5ae20, PR #9 vind og skydekke i Fisketider) på
<https://karmoyfiske.hallgeirolsen.com>. Sjekket 2026-12-16 med `versjon.json`: live er lik `main`.

**Gjort i denne økta:** arbeidsregler og vaner hentet fra Filmtips og Samler (dette notatet, regler
for ærlighet og sammenslåing i `CLAUDE.md`, og GitHub-sjekken «Tester»). Ingen endring i appen.

**Bestemt av eieren 2026-12-16:** Claude slår sammen pull requester selv når «Tester» er grønn
(alternativ A, som i Filmtips og Samler). Spør først ved diskusjon eller usikkerhet om løsningen.

**Venter på eieren:**
- Synlig «© Kartverket» under tittelen ([plan](../plans/kartkreditering.md)): eieren bestemmer.
- Kontaktinfo til grunneierlagene og grunneierlag for Avaldsnes, hvis eieren skaffer dem.

**Venter på noe annet:**
- Omriss av vann fra OpenStreetMap ([plan](../plans/osm-omriss.md)): Overpass må svare.
- Finn grunneier ([plan](../plans/finn-grunneier.md)): tilgang til Geonorge og riktig lenke til
  Kartverkets eiendomsoppslag.

**Ikke testet / ikke bekreftet:**
- At sjekken «Tester» kjører på GitHub, før den første pull requesten med den er åpnet.
- Bakgrunnskartet i skymiljøet: `cache.kartverket.no` er ikke i nettverkslisten for miljøet
  «om-sorg», så skjermbilder herfra viser vannene uten kart. Det er nettverket her, ikke appen.

**Spørsmål til eieren (designforslag, ikke bygget):** knappen «Regler & kort» nederst har alltid
stilen `primary` (mørk), også når kartet vises. Det er med vilje i koden, men kan se ut som at den
er valgt. Skal den se ut som de andre knappene?

**Lærdom:**
- Live-adressen `karmoyfiske.hallgeirolsen.com` måtte legges til i nettverkslisten for skymiljøet
  (gjort 2026-12-16 i miljøet «om-sorg»). Miljøet «karmoy-fiskeapp» har ikke adressen.
- `npm test` er `vitest`, som venter på endringer i vanlig terminal. I GitHub Actions og
  skript: bruk `npx vitest run`.

## Status nå

Se [../plans/todo.md](../plans/todo.md) for hele gjøremålslista. Kort:

| Område | Status |
|---|---|
| Kart, 135 vann, filter på status og art | Live |
| Fiskedagbok med redigering, backup til zip | Live (v1.0.37) |
| Fisketider med vind og skydekke | Live (v1.0.47) |
| Eget domene | Live (v1.0.27) |
| Automatisk publisering fra `main` | Live (v1.0.31) |

## Oppstartsprompt

Lim inn dette i en ny økt:

> Les `CLAUDE.md` og `docs/sesjonsnotat.md` i `hallgeiro/karmoy-fiskeapp`, og si kort hva som er
> live, hva som venter på meg og hva du foreslår som neste steg. Følg arbeidsmåten i `CLAUDE.md`.
