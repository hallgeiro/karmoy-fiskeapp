# Rydding: dele de store filene og samle veien ett sted

> **Status: FERDIG (v1.0.278) – 2026-12-18.** Steg 1–4 og 6 gjort, steg 5 delvis (3d-lys.js); resten av 3D og style.css er vurdert som ikke verdt risikoen nå.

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
