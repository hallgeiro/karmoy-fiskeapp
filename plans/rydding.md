# Rydding: dele de store filene og samle veien ett sted

> **Status: FERDIG (v1.0.278) – 2026-12-18, runde 2 FERDIG (v1.0.473) – 2026-12-21, runde 3 FERDIG (v1.0.502) – 2026-12-21 (`3d.js` delt, nederst).** Steg 1–4 og 6 gjort, steg 5 delvis (3d-lys.js). Runde 2 (nederst): `app.js` delt på nytt etter at den doblet seg. Resten av 3D og style.css er ikke gjort.

## Hvorfor (eieren 2026-12-18: «Begynner koden å bli så stor og avansert at den trenger en ryddejobb?»)

Målt 2026-12-18 (v1.0.257):

| Fil | Linjer | Største deler |
|---|---|---|
| `public/app.js` | 1 309 | Regler & fiskekort 190, veien 149, infoboks for vann 145, ringer 120, tegnforklaring 112, sjøfiske 110, turstier 88 |
| `public/3d.js` | 1 296 | sol, himmel og skygger 233, veien 164, kartstil 158, ringer 142, flyging 116 |
| `public/logg.js` | 970 | skjema 279, merker og mål (animasjon) 226, backup 118 |
| `public/style.css` | 1 120 | én fil for hele appen |

Det virker, og koden har seksjoner og tester (130 enhetstester, 32 nettlesertester). Men:
- **Veien er skrevet to ganger**: `visVeien`, `veiFra` og `skjulVeien` finnes både i `app.js` og
  `3d.js`, med samme flyt (hent rutevalg, «Annen rute», startsted). En retting må gjøres to steder.
- **`app.js` gjør for mye**: kart, tegnforklaring, tre slags infobokser (vann, sjøplass, tursti),
  ruteboks, regler og oppstart. Nye tillegg (sjøfiske, turstier) har gjort den lengre for hver gang.
- **Mange tråder endrer de samme filene** samtidig, og det gir konflikter. Mindre filer gir færre.

## Mål
- Ingen synlig endring for brukeren. Hvert steg er en egen liten PR; alle tester grønne før neste.
- Ingen fil over om lag 600 linjer. Ingen funksjon skrevet to ganger.
- Fortsatt vanlige ES-moduler uten byggesteg; nye filer inn i `SHELL_FILES` og `VERSION` økes.

## Steg, i den rekkefølgen jeg ville gjort dem

### 1. Regler & fiskekort ut av `app.js` – GJORT (v1.0.266)
`public/regler.js`: `KILDER`, kjøpestedene, `GRUNNEIERLAG`, `grunneierlagHtml`, `kjøpestedHtml`,
`salgHtml`, `BARN_INFO` og `reglerHtml(lagring)`. Selve regelteksten var bare ca. 40 linjer; resten av
seksjonen er panelene og klikk-håndteringen, som blir i `app.js`. `app.js` 1 309 → 1 219 linjer.

### 2. Veien ett sted: `public/veivalg.js` – GJORT (v1.0.270)
`lagVeivalg({ melding, tegn, skjul, førStartvalg })` holder rutevalgene, nummeret, startstedet og
«velg sted i kartet» (`vis`, `fraKilde`, `trykk`, `annen`, `skjul`). Kartet og 3D gir bare med
tegningen og meldingene. Enhetstester i `test/veivalg.spec.mjs` (falsk Esri, posisjon og lagring).
`app.js` 1 219 → 1 167, `3d.js` 1 296 → 1 260 linjer.

### 3. Infoboksene ut av `app.js`: `public/infoboks.js` – GJORT (v1.0.272)
`vannArkHtml(v, { egen, veiValg, se3d })`, `sjøArkHtml(p, { medArter, veiValg, se3d })`, fanene
(`fanerHtml`), `artFunn`, `artKilde` og `soneNavn`. `app.js` beholder åpning av arket, kartflytting og
fanene (`åpneVann`, `åpneSjø`, `visFane`). Sjekket: HTML-en i fem infobokser (fiskekort, forbud, ukjent,
to sjøplasser) er lik før og etter. `app.js` 1 167 → 1 059 linjer.

### 4. Tegnforklaring og filter: `public/tegnforklaring.js` – GJORT (v1.0.274)
`statusRader`, `tegnforklaringHtml`, `artTelling`, `artListeHtml`, `artSammendrag`, `filterStatusHtml`
og `lesSett`/`lagreSett`. Filtrene og kartet blir i `app.js`. Sjekket: HTML-en er lik main med og uten
filtre og tillegg. Enhetstester i `test/tegnforklaring.spec.mjs`. `app.js` 1 059 → 1 011 linjer.

### 5. 3D i deler – DELVIS GJORT (v1.0.276)
Gjort: `public/3d-lys.js` med de rene beregningene (`lysFor`, `gråere`, `skyggeStyrke`,
`nattlysStyrke`, `solTekst`, `værIkon`, `værTekst`, `regnFlis`, `kompass`, `klokke`) og enhetstester
(`test/3d-lys.spec.mjs`). Sjekket mot main på samme klokkeslett: soltekst, værtekst og fargefilter like.
`3d.js` 1 260 → 1 141 linjer. Filen er ikke i `SHELL_FILES`, som resten av 3D (krever nett).

Ikke gjort ennå, og det må vurderes om det er verdt det: kartstilen (`lagStil`, ca. 160 linjer) og
flygingen. Begge bruker mye av tilstanden i `3d.js` (kartet, valgt vann, farten), så de gir mindre
gevinst per linje og mer risiko.

### 6. `logg.js` – GJORT (v1.0.278)
Backup og gjenoppretting til `public/backup.js` (`eksporterBackup({ toast })`,
`importerBackup(fil, { toast, påEndring })`); `settMeta` og `beOmVarigLagring` eksporteres fra
`logg.js`. Skjemaet og «Min logg» ble liggende: de deler mye tilstand med resten av `logg.js`.
CLAUDE.md og arkitekturtreet i DESIGN.md er oppdatert. Prøvd i Chromium: backup lastes ned og kan
gjenopprettes (med tom logg).

## Resultat
| Fil | Før | Etter |
|---|---|---|
| `public/app.js` | 1 309 | 1 012 |
| `public/3d.js` | 1 296 | 1 141 |
| `public/logg.js` | 970 | 850 |
Nye filer: `regler.js`, `veivalg.js`, `infoboks.js`, `tegnforklaring.js`, `3d-lys.js`, `backup.js`,
med 10 nye enhetstester.

### 7. `style.css` (kan vente)
Dele i én fil per område (kart, infoboks, logg, rute). Gir lite så lenge filen har tydelige
overskrifter; tas bare hvis eieren vil.

## Slik unngås trøbbel
- Ett steg om gangen, slått sammen før neste starter, så andre tråder får endringene tidlig.
- Gjøres når ingen annen tråd endrer `app.js` eller `3d.js` (eieren sier fra), ellers blir det
  konflikter i flyttet kode.
- Bare flytting og fjerning av dobbeltkode; ingen nye funksjoner i samme PR.
- Testene kjøres etter hvert steg, og skjermbilder av kart, infoboks, logg og 3D tas før og etter.
- CHANGELOG får en kort linje per steg («ingen synlig endring»), DESIGN.md får ny filoversikt.

## Ukjent før start
- Om eieren vil ha alle stegene, eller bare 1–3 (som gir mest).
- Om noen tråd er i gang med `app.js`, `3d.js` eller `logg.js` når arbeidet starter.

## Runde 2 (2026-12-21, etter gjennomgangen av hele appen)

Tre dager etter ryddingen var `app.js` på 1 985 linjer (turdelen, egne steder, topper og «Flytt til ny
telefon» kom til). Eieren valgte å dele den på nytt («Ta de tre oppgavene du foreslår først»).

| Ny fil | Linjer | Innhold |
|---|---|---|
| `public/turkart.js` | 401 | `lagTurkart(…)`: turlista, åpne en tur (Kartverket, forslag, egen, delt), dele og slette egne turer, `stedEtiketter` |
| `public/egentur.js` | 358 | `lagEgenTur(…)`: «Lag egen tur», egne navn på punkter, «Gå til toppen», «Forleng eller endre turen» |
| `public/toppkart.js` | 218 | `lagToppkart(…)`: toppene i kartet, infoboksen, «Jeg har vært her», synk mot felles toppliste |
| `public/flytt.js` | 98 | `kobleFlytting(…)`: knappene for backup og gjenoppretting, dialogen «Flytt til ny telefon» |

`app.js` 1 985 → 1 105 linjer. Samme mønster som `veivalg.js`: hver del er en funksjon som får kartet og
det den trenger fra resten av appen (`toast`, `lukkAlt`, `klargjørInfoboks` …) som argumenter, og gir
tilbake de få funksjonene `app.js` kaller. Tilstanden (valgt tur, toppbesøk, punktene i turen) ligger
inne i delen og kan ikke endres utenfra. Kartet lages nå med en gang `app.js` lastes
(`const map = initMap()`), så delene kan få det med seg.

Bare flytting: ingen tekst eller oppførsel er endret med vilje. To småting fulgte med: `$` i de nye
filene tar roten som andre argument (i `app.js` ble det argumentet stille oversett), og «Lag tur hit»
henter toppene hvis de ikke er hentet.

**Testet:** 251 enhetstester og de 70 nettlesertestene for appen (mobil og bred skjerm, uten feil i
konsollen), der turer, egne turer, topper, «Lag tur hit», backup og flytting er med. **Ikke gjort:**
skjermbilder før og etter, og ingen prøving på telefon.

**Gjenstår:** `app.js` er fortsatt over målet på 600 linjer. Neste naturlige uttrekk er sjøfiske
(`tegnSjø`, `åpneSjø`, ca. 90 linjer), ringer og måker (ca. 120) og egne sonemerkinger (ca. 50).
`3d.js` (1 500 linjer) har egne utgaver av turer, topper og gåtur; de kan deles på samme måte.


## Runde 3 (2026-12-21, v1.0.502): `3d.js` delt

`3d.js` var 1 502 linjer. Den er delt uten at noe skal se annerledes ut:

| Fil | Linjer | Innhold |
|---|---|---|
| `3d.js` | 487 | Oppstart, kartet og stilen, valgt vann, nabolapper, dine fangster |
| `3d-felles.js` | 123 | `tilstand`, felles konstanter, `visMelding`, fargene |
| `3d-himmel.js` | 217 | Sol, himmel, skygger, vær og regn |
| `3d-fliser.js` | 33 | Protokollene for nattlys, flyfoto og høyder |
| `3d-ringer.js` | 138 | Ringer, fiskevak, solglitter og måker |
| `3d-fly.js` | 440 | Veien, «Fly veien», «Fly rundt», «Spill av dagen», farten |
| `3d-turer.js` | 134 | Gåtur, turforslag, merkede turer og topper |

**Valg:** det som flere deler bruker og setter (kartet, valgt vann, farten, været, turen som vises og
valgene fra adressen), ligger i ett objekt, `tilstand` i `3d-felles.js`, fordi en modul ikke kan sette
en variabel i en annen. Funksjonene er flyttet uendret bortsett fra `tilstand.` foran disse navnene.
`3d-ringer.js` og `3d-fly.js` importerer fra hverandre i én retning (ringene spør `kameraGår`).

**Felles med kartet:** `besøkteTopper(spør)` i `topper.js` brukes nå av både `toppkart.js` og
`3d-turer.js`. Beregningene for turer, topper, gåtur og ringer var felles fra før; det som fortsatt er
to steder, er tegningen i Leaflet og MapLibre.

**Testet:** 280 enhetstester, de 76 nettlesertestene for appen og de 11 for 3D på mobil og bred skjerm,
uten feil i konsollen. Filene er sjekket med eslint (`no-undef`) for navn som mangler import.
**Ikke gjort:** skjermbilder før og etter, og ingen prøving på telefon. De nye filene er ikke i
`SHELL_FILES`, som resten av 3D (krever nett).
