# Turliste: ingen turer i kartet før du velger en, og dine egne turer

> **Status: PÅGÅR – 2026-12-21.** Del A og B er gjort (v1.0.297), del D (turer for alle) i v1.0.306 og
> turforslagene (del E) i v1.0.309. Del C (tur fra beskrivelse) er neste steg.

## Hva eieren ønsker (2026-12-21)

- «Jeg er fortsatt ikke fornøyd med tursti-delen, den er rotete og stiene er vanskelig å få oversikt over.»
- «Valgliste over turer kan være en idé», med f.eks. Karmøymarsjen.
- «Der man kan lage/legge inn egne turer basert på markering i kartet eller beskrivelser.»
- «Ta bort de turene som ligger på kartet, turer må velges før de viser.»
- «Dersom noen legger inn en tur som er gyldig, kan den komme som valgbar tur for alle.»
- Karmøymarsjen: eieren valgte «Vent med Karmøymarsjen», og 2026-12-26 «Legg inn i turvalget, husk at de skal festes til
  de stiplede stiene i kartet». Lagt inn i v1.0.752.

## Hva som var rotete (sett i Chromium 2026-12-21)

Tre slags stistreker oppå hverandre (Kartverkets røde prikker i bakgrunnskartet, kommunens turkart i
tykt brunt, og Kartverkets ruter i åtte farger). Rundt Kvalavåg deler åtte ruter stier, så fargene ble
en regnbue. På mobil dekket infoboksen hele ruta, og den hadde sju knapper. Det fantes ingen liste.

## A. Turliste og ingen turer i kartet – GJORT (v1.0.297)

- Knappen «Turer» (veiskilt) i kartet og raden «Turer» i tegnforklaringen åpner turlista: «Mine turer»
  øverst, så Kartverkets 12 navngitte ruter med lengde, gradering, type og hvem som vedlikeholder dem.
- Kartet viser ingen turer før du velger en; da tegnes bare den, i én farge (oransje). Tillegget
  «Turstier» og kommunens turkart i kartet og i 3D er tatt bort. Gåturen bruker fortsatt Kartverkets
  stier og kommunens turkart når den regner gangveien.
- En stibit kan høre til flere ruter. Lista åpner akkurat den ruta du valgte (`ruteNr` i `turer.js`,
  adressen `#tur-<bit>-<rute>` og `3d.html?tur=<bit>&rute=<rute>`), og infoboksen viser «Også del av».
- Infoboksen er kort: navn, fakta, «Fly turen i 3D», «Se i 3D», «Alle turer»; kilder og lenker under
  «Kilde og flere turer». På mobil er den lav (`.sheet-tur`), så turen synes over den.

## B. Mine turer – GJORT (v1.0.297)

- I gåturen: «Lagre som tur» med et navn (forslag: første og siste punkt). Ny brukertabell `egne_turer`
  (navn, punktene og gangveien som JSON, km), med i backup (format 4; eldre backup sletter ikke turene).
- Egne turer har hul prikk, så de ikke ligner Kartverkets. «Fly turen i 3D» regner gangveien på nytt
  fra punktene (`?gatur=`). «Slett turen» krever to trykk.
- Ikke med ennå: endre navn, flytte punkter.

## F. Nærmeste start øverst og kortere liste – GJORT (v1.0.782)

Eieren 2026-12-28: «Når jeg går inn på turer så bør de turene med start nærmest meg komme øverst. Det begynner også å bli
mange turer nå så vi må finne en mer oversiktelig måte å vise dem på.» Lista sorteres etter posisjonen når den åpnes, viser
de 10 nærmeste, og har søk og valg for lengde. Uten posisjon står turene i lukkede nedtrekk etter kilde. Se «Turlista» i
[DESIGN.md](../DESIGN.md).

## C. Tur fra beskrivelse – NESTE

Du skriver stedene i rekkefølge (f.eks. «Kopervik, Eide, Storesåtdalen, Søre Sålefjell, Røyningsbu,
Skudeneshavn»), appen slår dem opp i Kartverkets stedsnavn (SSR, bare Karmøy, `knr=1149`), du velger
riktig treff når det er flere, og gåturen regnes gjennom dem. Lagres som din egen tur. Sjekket
2026-12-21: Eide, Olavsvang, Storesåtdalen, Melstokkevatnet, Bolleshaugane, Søre Sålefjell, Øvre
Buadalsvatnet, Holmavatnet, Mjåvatnet, Røyningsbu og Skudeneshavn finnes i SSR; Stiklemyrene, Kristians
plass og Allmannamyr gjør ikke det (da må du trykke i kartet).

Turer eieren har foreslått, som kan lages slik (ikke i appen ennå):
- Karmøymarsjen: Kopervik (Eidsbakkane) – Eide – Olavsvang – Storesåtdalen – Melstokkevatnet –
  Bolleshaugane – Søre Sålefjell – Øvre Buadalsvatnet – Stiklemyrene – Kristians plass – Burmavegen –
  Holmavatnet – Mjåvatnet – Røyningsbu – Allmannamyr – Skudeneshavn. Lagt inn som turforslag i v1.0.752 (stedene fra UT.no og Haugesunds Avis).
- Kyst og kulturhistorie: Syreneset fort (ca. 2,6 km t/r), kyststiene rundt Åkrasanden, Stavasanden og
  Sandve, Dueglåp (rundtur fra Langåker om Taravika).
- Skog, vann og familie: rundt Fotvatnet (finnes fra Kartverket), Speiderplassen på Åkra og Åkramarka
  (ca. 5,1 km), Martasetrå fra Vea (ca. 6,1 km), rundløype om Ilsvatn i Skudenes (ca. 4,3 km).
- Høyder: Søre Sålefjell (132 moh., ca. 6,3 km fra Sørstokke), Spannavarden og Tronefjell.

Haugesund Turistforening (DNT) har de samme som «Turtips på Karmøy» (lest 2026-12-21 i nettleseren):
Rambaskårsfjellet fra Kvalavåg (1,9 km), Martasetrå fra Vea (6,1 km), Fotvatnet rundt (4,7 km),
rundløype om Ilsvatn fra idrettsanlegget i Skudeneshavn (4,3 km), Visnes (0,4 km), Dalsvatnet fra
Burmaveien (1,1 km), Åkramarka fra Myrdalvegen (5,1 km) og Syreneset fort (2,6 km). Sporene ligger på
UT.no uten åpen lisens; appen lenker til siden.

Lengder og beskrivelser over er eierens tekst (fra et nettsøk), ikke sjekket mot en kilde. Komoot
(`komoot.com/guide/664210/vandring-rundt-karmy`) har spor, men de er brukernes innhold uten åpen
lisens; appen lenker bare dit. Siden kunne ikke åpnes fra skyøkta (nettet stenger komoot.com).

## E. Turforslag regnet ut av appen – GJORT (v1.0.309)

Eieren 2026-12-21 («ok gjør det da»): regn ut de kjente turene selv, fra Kartverkets stedsnavn og
stier, uten å kopiere sporene fra DNT/UT.no eller Komoot.
- `npm run turforslag:regn` (`scripts/regn-turforslag.mjs`, appen må kjøre med `npm run dev`): slår opp
  stedene i SSR og regner gangveien som en gåtur i Chromium. Skriver `public/data/turforslag.json`
  (punkter, linje, km, kilde, beskrivelse, oppgitt lengde).
- I turlista mellom dine turer og Kartverkets, med dobbel ring. Infoboksen sier «Ca. 6 km én vei ·
  oppgitt 6,1 km» og under «Om traseen og kilden» at traseen er regnet av appen og kan avvike.
- Med nå: Martasetrå fra Vea (3,2 km fra hovedveien rett sør på stien, uten avstikkere til vannene; DNT oppgir 6,1 km fra garden Vea), Dalsvatnet fra
  Burmavegen (1,4 km, DNT 1,1), Søre Sålefjell fra Sørstokke (2,5 km én vei; oppgitt 6,3 km tur/retur),
  Dueglåp fra Langåker (2,6 km rundtur om Taravika fra hovedveien) og kyststien Åkrasanden–Stavasanden (3,3 km).
- Start ved hovedveien (eieren 2026-12-21: «Langåker er ikke et punkt men et sted»): Martasetrå og
  Dueglåp starter der Austre Veaveg og Taravikvegen tar av fra Vestre Karmøyveg. Skriptet finner krysset
  fra veigeometrien i Kartverkets stedsnavn (adressenavn), `kryss` i `steder`.
- Dueglåp og Taravika er navn i sjøen («Vik i sjø»); eieren: «legg Dueglåp på nærmeste sted som er på
  land», og så «helt i grensen med land og hav». Skriptet leter i ringer etter land i Kartverkets kart
  (zoom 17) og halverer avstanden til strandkanten er funnet på en halv meter (Dueglåp ca. 20 m fra navnet).
- Kyststien går delvis gjennom boligfeltet, ikke langs sjøen hele veien; eieren ville likevel ha den med.
- 3D: «Fly turen» står i knapperaden når en tur vises (eieren fant ikke «Fly veien» under «Veien»).
- Avstikker ved punkt underveis (eieren 2026-12-21, speiderplass-turen): `kuttAvstikker` i gatur.js tar
  bort stykket der etappen inn til punktet og etappen ut følger samme vei (minst 20 m, innen 10 m). Ikke
  for vann. Årsaken er antatt ut fra beskrivelsen; eierens lagrede tur er ikke sett.
- Navn på punktene (eieren 2026-12-21: «Start parkeringsplass, gå sør for Strigvannet, ankomst Vaulen»):
  `public/stedsnavn.js` slår opp nærmeste stedsnavn i SSR (`/stedsnavn/v1/punkt`, 500 m). Innen 75 m brukes
  navnet alene, ellers «<retning> for <navn>». Veinavn hoppes over. Navnene følger med til 3D i `?gatur=`
  («lng,lat,navn») sammen med `&navn=<turens navn>`; punkter uten navn slås opp i 3D. Stedet navnet kommer
  fra lagres på punktet (`sted`) og vises som etikett i kartet (`stedEtiketter`), ikke i 3D. Ord som
  «parkeringsplass» finnes ikke i SSR og gjettes ikke.
- Egne navn på punktene (eieren 2026-12-21: «Egne navn for punktene ønsker jeg, og at de blir tatt vare på
  dersom nye ruter starter fra samme sted eller går via navn jeg har lagret», v1.0.442): punktnavnene i
  boksen er knapper. Navnet lagres i brukertabellen `egne_steder` (med i backup). Mens en tur lages, vises
  stedene som etiketter; et trykk på etiketten, eller innen 40 m / 24 px fra stedet, gir punktet stedets
  posisjon og navn. Vann og topper kan ikke få eget navn.
- Tur fra et sted til en topp (eieren 2026-12-21: «kombinere toppene som er registrert med turene»,
  v1.0.442): «Lag tur hit» i arket for en topp starter «Lag egen tur» med toppen som mål (`turMålVenter`);
  første trykk er starten, og toppen legges til som punkt to. Flere punkter kan legges til etterpå.
- 3D, veien til en tur (eieren 2026-12-21: «Fra meg viser hele veien fra meg og til turen og deretter hele
  turen»): uten valgt vann er målet første punkt i turen (`turMål`, som en sjøplass: ett mål). `tur3d`
  holder turen mens veien vises, så «Skjul» lar turen stå. Gjelder gåtur, turforslag og merket tur.
- Egen tur til en topp (eieren 2026-12-21, Åkrehamn–Søre Sålefjell stanset nedenfor toppen): et trykk
  innen 250 m fra en topp i topper.json gir «Mente du toppen …? Gå til toppen», som bytter siste punkt
  med toppen. En lagret tur har «Forleng eller endre turen»: punktene legges inn i «Lag egen tur» igjen,
  og lagring skriver over turen (UPDATE på samme id).
- Gåtur-knappen i kartet er fjernet (eieren 2026-12-21): «Lag egen tur» i turlista starter det samme.
- 3D åpner et turforslag med `?forslag=<id>` og viser traseen fra turforslag.json. Egne og delte turer
  regnes fortsatt på nytt i 3D fra punktene (`?gatur=`); de har ikke via-punkter.
- Syreneset fort fra Syre (1,6 km én vei, eieren 2026-12-21): fortet står ikke i SSR, så målet er neset
  «Syreneset». Start der Kråkebergvegen tar av fra Røyrvikvegen (fv. 4844), via Syre og stien vestover.
- Kyststien går fra Boden på stien rett sør til Stavavegen og rett over dynene ved Stavasanden, slik eieren tegnet den
  (2026-12-21). Skriptet har `via` (punkt uten navn) og `rett` (rett strek i stedet for gangvei) for slike
  stykker der kartet ikke har sti.
- Ikke med: Ilsvatn fra
  idrettsanlegget, Åkramarka (Speiderplassen) og Spannavarden/Tronefjell (startstedet
  eller målet finnes ikke som navn i SSR), Visnes (0,4 km), Rambaskårsfjellet og Fotvatnet (finnes
  fra Kartverket).

- Festet til stiene (eieren 2026-12-26: «Se på alle turene som er lagt innom de er festet til stiene», v1.0.752):
  alle turforslagene følger de stiplede stiene i Kartverkets kart (`scripts/stirute.mjs`). Målt på zoom 16 ligger
  88–99 % av hver tur innen 6 m fra en tegnet sti eller vei (før 58–86 %). Resten er stykker uten sti i kartet, som siste del
  opp til en topp. Dueglåp er unntaket: kartet har ingen sti langs sjøen der, så den gamle linja står. Turene fra
  Vindafjord kommune følger kommunens turkart, også der Kartverket ikke har sti, og er ikke endret.

## D. Turer for alle – GJORT (v1.0.306)

En tur du har lagret kan meldes inn med «Del turen med alle» (to trykk; teksten sier at navnet, punktene
og linja sendes, og at turen ikke bør starte hjemme). Eieren godkjenner på `/godkjenn.html` (med kart
over turen), og da vises den for alle i turlista under «Meldt av brukere», med prikket oransje prikk og
merket «Meldt av en bruker – ikke en merket sti fra Kartverket». Samme serverdel som i
[felles-artsmeldinger.md](felles-artsmeldinger.md). Ikke med ennå: egen adresse (`#…`) for en delt tur,
og at eieren kan endre navnet før godkjenning.
