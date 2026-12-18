# Rydding: dele de store filene og samle veien ett sted

> **Status: PÅGÅR – 2026-12-18.** Eieren: «bare sett i gang». Steg 1 er gjort (v1.0.260).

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

### 1. Regler & fiskekort ut av `app.js` – GJORT (v1.0.260)
`public/regler.js`: `KILDER`, kjøpestedene, `GRUNNEIERLAG`, `grunneierlagHtml`, `kjøpestedHtml`,
`salgHtml`, `BARN_INFO` og `reglerHtml(lagring)`. Selve regelteksten var bare ca. 40 linjer; resten av
seksjonen er panelene og klikk-håndteringen, som blir i `app.js`. `app.js` 1 309 → 1 219 linjer.

### 2. Veien ett sted: `public/veivalg.js` (middels)
Felles tilstand og flyt for veien: rutevalg, valgt nummer, startsted, «Annen rute», «fra posisjon / sist
/ velg i kartet» og meldingene. Kartet og 3D gir bare med det som er ulikt: hvordan ruta tegnes, og
hvordan meldinger vises. Fjerner dobbeltkoden. Ca. −150 linjer i hver av `app.js` og `3d.js`.
Enhetstester for flyten med falsk Esri (som i `test/rute.spec.mjs`).

### 3. Infoboksene ut av `app.js`: `public/infoboks.js` (middels)
`åpneVann`, `åpneSjø` og `åpneTur` og det de deler (faner, knapperad, «Se i 3D»). `app.js` beholder
kartet, lagene og oppstarten. Ca. −300 linjer.

### 4. Tegnforklaring og filter: `public/tegnforklaring.js` (liten)
`visTegnforklaring`, filtrene og tilleggene (sjøfiske, turstier) med valgene som huskes.

### 5. 3D i deler (middels)
- `public/3d-sol.js`: sol, himmel, skygger og lys etter solhøyden (ca. 270 linjer). Mest rene
  beregninger; noen kan få enhetstester.
- `public/3d-stil.js`: kartstilen (`lagStil`) og lagene.
- `public/3d-fly.js`: «Fly rundt», «Fly veien» og «Spill av dagen».
3D-filene deler `kart`, `valgt` og noen få verdier gjennom én liten tilstandsmodul, så hver fil vet
hva den bruker.

### 6. `logg.js` (liten)
Skjemaet (`logg-skjema.js`) og animasjonen for merker og mål (`merker-animasjon.js`) i egne filer.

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
