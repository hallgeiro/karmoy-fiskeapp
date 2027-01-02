# Sesjonsnotat

Formålet er at neste økt (som ikke husker denne) kan fortsette uten å spørre om det samme igjen.
Les «Start her neste sesjon» først. Endringer står i [../CHANGELOG.md](../CHANGELOG.md), planer i
[../plans/](../plans/README.md) og arkitektur i [../DESIGN.md](../DESIGN.md).

Reglene for dette notatet står i [../CLAUDE.md](../CLAUDE.md): skriv «Oppsummering <dato>» øverst
under «Start her neste sesjon» ved hver pause og slutt på økta, og hold oppstartsprompten nederst
oppdatert. Hold notatet kort: når en ny oppsummering skrives, flyttes alt eldre enn de to nyeste
til `docs/arkiv/` (uendret, nyeste øverst).

## Start her neste sesjon

**Appen heter nå Tur og Fisk og har kommunevalg** (S4, v1.0.555). Alle de åtte kommunene på
Haugalandet er klare: Karmøy, Bokn, Haugesund, Sveio og Utsira, og Tysvær, Vindafjord og Etne fra
v1.0.593. Slik legges en kommune til:
[ny-kommune.md](ny-kommune.md), avsnitt 10. `turogfisk.no` er koblet til og er hovedadressen (v1.0.613;
eieren 2026-12-22: «Turogfisk.no virker»); den gamle adressen sender rett videre dit (v1.0.616, eieren 2026-12-22; ikke prøvd på telefon).
Resten av stegene: [domene.md](domene.md). Kvelden 22.12 kom vannliste, toppliste, sjøfiske i alle
kommunene, blått vann og et ryddigere utseende (siste versjon v1.0.695); se «Oppsummering 2026-12-23» under
for hva som ikke er prøvd på telefon.

**Det som gjenstår og det som venter på eieren, står ett sted:**
[../plans/README.md](../plans/README.md). Skriv det ikke om igjen her; oppsummeringene under sier
hva som ble gjort, testet og lært i hver økt.

## Fra en parallell tråd 2027-01-02 («Ting å prøve», v1.0.825)

Eieren sa ja til å få «Ting å prøve» fra Filmtip også her. Lista står øverst på `/godkjenn.html`, innholdet i `worker/prove.js`, og svarene i
den nye tabellen `prove_svar` (endring 4). Fra nå legges alt nytt som ikke er bekreftet, inn der i samme pull request. Testet i
Chromium med etterlignet server og mot D1 i enhetstestene; ikke prøvd på telefon.

## Fra en parallell tråd 2026-12-31 (fangstregler på sjøfiskeplassene, v1.0.823)

Eieren: minstemålet for lyr «bør vise på sjøfiskeplasser som oppgir Lyr», og «også regler for fangst av andre arter». `sjofiske.js` viser
regelen ved hver art. Testet i Chromium på mobil og bred skjerm; ikke prøvd på telefon. Lærdom: siden om minstemål hos
Fiskeridirektoratet sa fortsatt 31.12 at lyr ikke har minstemål, så lyr lenker til Lovdata. Størrelsesgrensene for leppefisk gjelder ett år
om gangen, og forskriften for 2027 ble ikke funnet; derfor vises ingen tall.

## Fra en parallell tråd 2026-12-31 (uskarpe ruter i flyfotokartet, v1.0.818)

Eieren: «I dag er det noen ruter som forblir veldig uskarpe» (Mac). Leaflets `_abortLoading` kjenner uferdige fliser på `img.complete`, men et bilde uten
adresse er alltid `complete`. Flisene i `flyfotolag.js` får adressen først når flyfotoet er hentet og farget, så de ble koblet fra uten å bli tatt bort. Laget har nå sin egen
`_abortLoading`. Gjenskapt og testet i Chromium med tregt nett; ikke bekreftet av eieren. Lærdom: et Leaflet-lag som henter bildene selv, må også stoppe dem selv.

## Fra en parallell tråd 2026-12-31 (snittvekt i vannene, v1.0.810 og v1.0.813)

Eieren: «På grunnlag av fangst i vannene eller at det er oppgitt i andre kilder bør snittvekt i vannet komme opp». Infoboksen viser
snittet av dine veide fangster og vekten fra kilder (`snittvekt.js`, `SNITTVEKT` i kommunefilene), hver for seg. Testet i Chromium på mobil og
bred skjerm; ikke prøvd på telefon. Lærdom: GBIF har prøvefiske med samlet vekt (`organismQuantityType=biomassG`), og Mittfiske oppgir størrelse for noen vann.

Eieren samme dag: «ja ta med snitt over alle fangster hvert vann». Vekten sendes nå med når en fangst i et vann deles
(`artsmeldinger.vekt_gram`), og infoboksen viser ett snitt av dine og andres veide fangster. Fangster som ikke er delt, teller bare hos
den som har logget dem, og fangster delt før v1.0.813 har ingen vekt på serveren. Testet i Chromium med en etterlignet server og mot D1 i enhetstestene; ikke prøvd på telefon.

## Fra en parallell tråd 2026-12-29 (jevnere kart og 3D, v1.0.796)

**Tilbake i v1.0.805**, med raskere utregning og uten krasjet som kunne komme i WebKit. Eierens måling på iPad (v1.0.804) viste 116 bilder i sekundet og ingen hakk med
workeren, 96 uten. Selve v1.0.805 er ikke bekreftet på iPad. Lærdom: bruk `?maling=1` på iPad før og etter endringer i 3D.
**Tatt tilbake i v1.0.800:** eieren prøvde Karmøymarsjen på iPad, og det hakket vesentlig mer enn før. Lærdom: mål i Safari før publisering.
Hovedårsaken var regnet i 3D (eieren: «Ja flyr mye roligere uten regn»); det er gjort lettere i v1.0.803, ikke bekreftet på iPad. En måling eieren kan kjøre på iPad-en, kom i v1.0.802 ([../plans/jevn-bevegelse.md](../plans/jevn-bevegelse.md)).

Eieren ønsket «en annen enda mer smooth opplevelse» i kartet og 3D, men var usikker på hva. Målingen viste at utregningen av
flyfotoene stoppet kartet; den går nå i en worker (`flisarbeid.js`), og zoomen i kartet glir mykt til et helt nivå, der skriften er skarp (`jevnzoom.js`; flyfotoet blir stående der det slippes). Tall og
hva som ikke er målt: [../plans/jevn-bevegelse.md](../plans/jevn-bevegelse.md). Testet i Chromium; ikke prøvd på telefon.
Lærdom: turogfisk.no kan åpnes i Claudes nettleser på eierens Mac, og der kan skjermkortet måles med `kart.redraw()`, men
bilder per sekund stemmer ikke når nettleseren er skjult.

## Fra en parallell tråd 2026-12-28 (turlista etter avstand til starten, v1.0.794)

Eieren: «de turene med start nærmest meg [bør] komme øverst» og «en mer oversiktelig måte å vise dem på». Se del F i
[../plans/turliste.md](../plans/turliste.md). Appen spør nå om posisjonen når turlista åpnes. Testet i Chromium på mobil og bred
skjerm; ikke prøvd på telefon, der spørsmålet om posisjon og ventetiden på GPS bør ses på. Lærdom: i nettlesertestene uten
posisjon står turene i lukkede nedtrekk; bruk `åpneTurgruppe` i `e2e/hjelp.mjs`.

## Fra en parallell tråd 2026-12-28 (mer realistiske måker, v1.0.787)

Eieren: «måke animasjonen, de bør også få et mer realistisk preg». `sjopynt.js` tegner nå måken med arm og hånd i hver vinge
og fire slag (`MÅKER`). Banen (`måkeBane`) og vingeslagene (`måkeVinger`) regnes ut for hver flytur og spilles med
`animate()`; bare `transform` og `opacity`, ikke `filter`, fordi måken hakket før. Eieren samme dag:
størrelsen skal følge zoomen, men «ikke mye større» (`måkeZoomSkala`: 28 px der plassen åpnes, fra 0,7 til 1,4 ganger så stor). Det erstatter «aldri større»
fra 2026-12-18. Måken fjernes når animasjonen er ferdig, ikke etter en klokke (den forsvant midt i før/etter-filmen). Testet i Chromium på mobil og bred skjerm; ikke prøvd på telefon.

## Fra en parallell tråd 2026-12-28 (vakene holder seg i vannet, v1.0.783)

Eieren: «Vakanimasjonen på vann kan få en opp-pusning, de går ofte inn på land i flyfotobildene og kunne gjerne vært mer
realistiske de også» og «også i 3D». `vaksted.js` regner avstanden til land i Kartverkets kart og gir vaket en radius i meter;
`ringer.js` tegner bølgene på et lerret. Målt på de 134 vannene i `seed.sql` for Karmøy: i kartet på nivå 14 rører 10 av 289 vak så
vidt land (før: ringen ved markøren gikk inn på land i alle), i 3D ingen av 365 (før: 64 vann). Testet i Chromium; ikke prøvd på telefon.

## Fra en parallell tråd 2026-12-28 («Punkt → Punkt» og tilbake til turlista, v1.0.763)

Eieren: «Hvis beskrivelsen bare er punkt -> punkt så ser ikke det bra ut» og «når jeg trykker tilbake fra tur så skulle
jeg komme tilbake til alle turene». Årsaken til det første: `ws.geonorge.no/stedsnavn` svarte 503 den 28.12, og
`stedVed` ga da null for alle punktene. `navnVed` i `stedsnavn.js` bruker nå vannene og toppene i appen når Kartverket
ikke svarer, og `stederITuren` skriver aldri «Punkt». Det andre: `#tilbake` i 3D ble aldri satt for `?gatur=`; nå går
alle turer til `/#turer`. Egne turer og brukernes turer har fått adresser (`#egentur-…`, `#fellestur-…`) som bare gjelder
på enheten; `del.js` deler dem ikke. Testet i Chromium, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-28 (sjøfiskene like høyt som ved vannene, v1.0.776)

Eieren: «Fiskene på sjøfiske ligger mye lengre nede i bildet enn ferskvannsfiske … settes opp så likt som mulig med
ferskvannsfiske som mal, jeg ser ikke fiskeanimasjonene før de er ferdige». `sjøArkHtml` følger nå rekkefølgen i
`vannArkHtml`, og `artfilm.js` starter filmen først når halve fisken er på skjermen (`SYNLIG_ANDEL`). Advarselen for
forslag uten kilde står fortsatt øverst i Info-fanen. Testet i Chromium på mobil og bred skjerm; ikke prøvd på telefon.

## Fra en parallell tråd 2026-12-28 (bedre tegnefilmer, v1.0.773)

Eieren fikk seks forslag og svarte «Jeg vil ha alle punktene»: egne filmer for ål, karpe, karuss, suter, torsk, leppefisk og røye,
miljø rundt fisken, trykk for å se igjen, to slutter per art, mykere bevegelse og to rettede feil. Testet i Chromium på mobil
og bred skjerm, også med redusert bevegelse; ikke prøvd på telefon eller i Safari. Lærdom: et regulært uttrykk i `rigg()` stoppet
ved feil `</g>`, så figurene foran fisken havnet inni den; enhetstesten teller nå åpne og lukkede grupper.

Eieren etterpå: «det at fisker spinner rundt i animasjonene ser rart ut, svømme rundt hadde vært bedre». Saltomortalen i `filmSvøm` er
byttet med en runde (v1.0.779). Ikke la fisken rotere helt rundt i nye filmer; en enhetstest passer på det.
Runden var «mye bedre» (eieren) og kan nå komme tilfeldig hos alle artene (`filmRundtur`, `velgSlutt`).

## Fra en parallell tråd 2026-12-26 (hele turen fyller skjermen, v1.0.757)

Eieren: «Når hele karmøy marsjen skal [v]ises så zoomes det veldig langt ut». Kartet: `visHeleTuren` i `turkart.js` lar
Leaflet stoppe mellom hele zoomnivåer. 3D: `kameraForTur` i `rute.js` regner med vinkelen på kameraet, som `fitBounds`
ikke gjør. Testet i Chromium, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-26 (Karmøymarsjen og turene på stiene, v1.0.752)

Eieren: «Legg inn i turvalget, husk at de skal festes til de stiplede stiene i kartet» og «Se på alle turene som er
lagt innom de er festet til stiene». Turforslagene regnes nå av `scripts/stirute.mjs`. Karmøymarsjen går vest for
Melstokkevatnet (eieren 2026-12-26, rettet i v1.0.755; UT.no beskriver østsiden). Usikkert: det finnes ikke et offisielt løypekart på nettet.
karmoynytt.no kan ikke åpnes fra skyøkta. Lærdom: se på linja i kartet, ikke bare på tallene; kyststiene
valgte først veien og trengte `via`-punkter. Testet i Chromium, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-26 (stier på flyfoto, v1.0.745)

Eieren: «De stiplete stiene som ligger i kartet burde være på et eget lag som kan legges opp på flyfotoene».
`stilag.js` leser dem ut av Kartverkets kartbilder (sti og traktorvei) og tegner dem over flyfotoet og i 3D; valget
deles med 3D (`localStorage` «stilag»). «Lag egen tur» flytter punkter inn på nærmeste sti (28 piksler på skjermen,
høyst 200 m). Kommunens turkart (`/fliser/turstier`) vises ikke i laget, for det finnes bare for Karmøy, men gangveien
bruker det fortsatt. Testet i Chromium med ekte kartbilder fra Karmøy, Haugesund og Etne, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-26 (veien til vannet følger stiene, v1.0.744)

Eieren: «ruten skal følge stier til vannet». Gåstykket var en rett linje når den ikke krysset vann. Nå følger det
alltid stiene, og stistartene sendes til Esri som mål; se [../plans/rutevalg.md](../plans/rutevalg.md), del F.
Lærdom: rutenøkkelen virker bare på turogfisk.no, så ruter testes ved å åpne turogfisk.no i Playwright og bytte ut
de endrede filene med de lokale (`page.route`, service worker blokkert). Prøvd på vann i Karmøy, Vindafjord og
Sveio i Chromium, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-24 (sjøfiskeplasser langs turene i 3D, v1.0.742)

Eieren: «Når jeg flyr turen åkrehamn stavasanden i 3d så dukker ikke sjøfiskeplassene opp langs turen».
`tilstand.sjøPlasser` ble bare fylt når 3D ble åpnet for en sjøplass; nå laster `3d-navn.js` dem til navnelappene, og
de får en prikk (laget `sjo-ring`). Testet i Chromium, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-23 («Høyt» og «Nært» i «Fly rundt», v1.0.740)

Eieren: «det skjer ikke noe når je trykker på knappene». Knappen sto i «Fly rundt» fra v1.0.663, men bare
«Fly veien» brukte valget. Nå gir den zoom 14,6 eller 15,6 (`rundtZoom` i `3d-fly.js`), også før kameraet er på
plass. Har brukeren valgt en avstand, går «Fly rundt» alltid dit; ellers blir høyden stående som den er.
Testet i Chromium rundt et vann, en topp i Etne og etter en tur, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-23 (krabbe og hummer, v1.0.735)

Eieren: «Gode krabbefiske og hummerplasser kan være en ide å ta med». Fiskeridirektoratets åpne kart har ni
områder for krabbe og hummer i kommunene våre (Utsira, Bokn, Tysvær, Vindafjord og Sveio) og fredningsområdene
for hummer; de vises med valget «Krabbe og hummer». Lærdom: vitest tåler ikke `#!` øverst i et skript med
`import()` med variabel uten `@vite-ignore`. Testet i Chromium, ikke bekreftet av eieren på telefon.

v1.0.737: lokalt tips fra eieren sør i Karmsundet. Mattilsynets side ble lest direkte: rådet gjelder fra linja
Storøy–Tonjer fyr til linja Nordstokke–Krokaneset, om lag 2 km sør for Kopervik. Eieren mener krabben er trygg fra
Kopervik, og at det fiskes for salg der. Rådet er beholdt fordi det er et helseråd; tipset starter sør for linja.

## Fra en parallell tråd 2026-12-23 (trygghet på tur og bedre oversikt)

Eieren ba om alt det Claude mente manglet i appen. Slått sammen: «Følg meg på turen» og «SOS» (PR 205, v1.0.715),
«Nærmest meg», «Del» og lakseelvene (PR 206, v1.0.718). Vær de neste timene og farevarsler fra Meteorologisk
institutt (v1.0.726) er slått sammen (PR 207), og et ekte farevarsel kom gjennom på turogfisk.no. Kart uten nett for hele kommunen venter på Kartverket.
Ikke prøvd på telefon, og ikke bekreftet av eieren.

- **Lakseelvene leses på nytt hver vår** (`LAKSEFORSKRIFT` i `public/lakseelver.js`). For Etneelva er forskriften
  og elveeierlaget uenige om tiden; appen viser begge.
- **Meteorologisk institutt krever `User-Agent`** som sier hvem tjenesten er. Den settes i `worker/vaer.js`.
- `wrangler dev` i skyøkta når ikke api.met.no selv om verten er tillatt. `svarVær` ble derfor kjørt rett i Node
  (`NODE_USE_ENV_PROXY=1`) mot et ekte kulingvarsel.
- **Minstemål** ble lest på nytt hos Fiskeridirektoratet: lyr 45 cm fra 1. januar 2027 (bytter av seg selv), kveite
  fredet, krabbe 13 cm i Vestland. Alt ligger i `MINSTEMÅL` i `public/sjofiske.js`.

## Fra en parallell tråd 2026-12-23 (hopp til topper i 3D, v1.0.721)

Et trykk på en topp i 3D (prikk eller navnelapp) viste bare navnet. Nå går `velgTopp` i `3d.js` dit, som
`velgVann`, og `velgTur` går tilbake til den merkede turen 3D ble åpnet for. Toppen som vises, står i
`tilstand.topp`; `valgtSted()` gir vannet eller toppen. Turforslag og gåturer forsvinner fortsatt når noe annet
velges, og «Veien» virker bare til vann, sjøplasser og turer. Testet i Chromium, ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-23 (veien mellom kommuner)

Eieren fikk feil på «Fra sist» etter bytte av kommune. To årsaker: (1) startstedet ble sjekket mot
kartområdet til den valgte kommunen. Rettet: `START_OMRÅDE` i `kommuner.js`, og `områdeMedRute` utvider
kartgrensa mens veien vises. (2) Esri-rutenøkkelen var låst til den gamle adressen, så **alle** veier
feilet live med «Invalid Token». Eieren laget en ny nøkkel samme dag (v1.0.709, `public/nokler.js`);
den utløper **15.03.2027**. Ni kommunepar er prøvd på turogfisk.no i Chromium, og «Fly veien» fra Etne til Bokn lokalt. Ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-23 (doble oppføringer)

Eieren så doble oppføringer på telefonen, bl.a. helt nord i Sveio. To årsaker: 17 steder er både
friluftsområde og sjøfiskeplass (nå ett merke, `friluft` i `sjofiske.json`), og fire vann og ni topper har to
stedsnumre hos Kartverket (`public/samme-sted.js`; endring 2 i `skjema.js` flytter det brukeren har lagret).
Hvert par er sett på i Kartverkets kart. Ikke bekreftet av eieren på telefon.

## Fra en parallell tråd 2026-12-23 (dobbel markør på topper i 3D, PR 201)

Toppen som er åpen i 3D, hadde både merket sitt og den vanlige prikken i laget `topp`. `visTopper3d` skjuler nå
prikken med et filter (som `vann-ring` for vann), også for topper innen 60 meter (`SAMME_STED_M`), og
`visValgt` tar filteret bort. Vann og turer hadde ikke feilen. Ikke bekreftet av eieren på telefon.

## Oppsummering 2026-12-23 (kvelden 22.12: PR 178–199, v1.0.594–695)

**Claude: si dette til Hallgeir først, kort.** Kvelden gikk i mange tråder samtidig. PR 178 til 199
er slått sammen, og siste versjon er **v1.0.695** (PR 199). Avsnittene trådene skrev underveis
(«Fra en parallell tråd …»), står uendret øverst i [arkiv/sesjonsnotat-2026-12.md](arkiv/sesjonsnotat-2026-12.md)
med det som ble testet og lært i hver; dette er sammendraget.

**Slått sammen i kveld (om noe virker live, er ikke bekreftet av eieren, se under):**
- **3D i de sju nye kommunene** (PR 178, v1.0.608): flyfoto til zoom 18, korte stier og oversikten på Utsira.
- **Ny adresse** (PR 179–180, v1.0.613–616): `turogfisk.no` er hovedadressen, den gamle sender videre.
- **Sjøfiske fra land i seks kommuner til** (PR 181–182, 186, v1.0.620–633): 32 plasser med kilde, seks
  oransje forslag uten kilde, og Utsiras fire plasser. **Tips om sjøfiskeplasser fra brukerne**
  (PR 183, v1.0.627), godkjent på `/godkjenn.html`.
- **Friluftsområdene** fra Friluftsrådet Vest (v1.0.605, alle 43 fra v1.0.636, PR 187).
- **Fiskene har små tegnefilmer** (PR 184, v1.0.629, `public/artfilm.js`).
- **3D:** farten i «Fly rundt» byttes med en gang (PR 185, v1.0.648), og «Høyt / Nært» i «Fly turen» og
  «Fly veien» (PR 191, v1.0.663).
- **Turer:** turforslag i Haugesund og Sveio fra DNT (PR 188, v1.0.653), og 72 av Vindafjord kommunes
  125 turer, én nedtrekk per bygd (PR 190, v1.0.671).
- **Etne:** fiskekort i Midtre Etnefjell etter Inatur-kartet (PR 189, v1.0.659).
- **Fisk og kart har byttet plass** i knapperaden (PR 192, v1.0.675).
- **Vannliste** per kommune (PR 193, v1.0.677; Karmøy delt i Vest, Øst, Nord og Fastlandet) og
  **toppliste** (PR 194, v1.0.679).
- **Blått vann** i flyfotoet og i 3D (PR 195–196, v1.0.681–683, `public/vannflate.js`).
- **Ryddigere utseende, 13 forbedringer** (PR 197, v1.0.692): felles størrelser og strekikoner, se
  [../plans/design.md](../plans/design.md) og DESIGN.md, «Utseende».
- **Navn i 3D rundt turer og topper og langs flyturen** (PR 199, v1.0.694, `public/3d-navn.js`). Prøvd
  bare for Karmøy, ikke på lange flyturer med mange vann langs veien.

**Bekreftet av eieren:** «Ser veldig bra ut på mobil» om Vindafjord, Etne og Tysvær (v1.0.594), og
«Turogfisk.no virker». Om utseendet skrev eieren 23.12 kl. 01:15 «ser bra ut» og «Legg resten i to do
listen»; det sier ikke at resten av kveldens endringer er prøvd på telefon.
**Ikke bekreftet av eieren / ikke prøvd på telefon:** alt det andre over. Alt er testet med
`npx vitest run` og `npx playwright test --trace off` (grønn «Tester» på hver PR) og sett på i Chromium.

**Det som står åpent**, står i [../plans/README.md](../plans/README.md), blant annet: sju korte turer i
Haugesund uten kjent startsted, 53 turer i Vindafjord, e-posten til Friluftsrådet Vest (mangler
adressen deres), «fyret på Hagland», grensene mellom landsdelene på Karmøy, og at 3D-siden og
godkjenningssiden ikke bruker de felles størrelsene.

**Neste steg:** la eieren prøve kveldens endringer på telefon (vannlista, topplista, det nye utseendet,
blått vann og «Høyt / Nært» og navnene i 3D), og ta deretter det eieren velger fra «Neste oppgave» i `plans/README.md`.

**Lærdom (det viktigste; resten står i arkivet):**
- Med mange tråder samtidig får hver PR «slå inn main, vent ti minutter». Slå inn `origin/main` rett før
  siste push, og rett versjonen i CHANGELOG (`git rev-list --count HEAD` + 1) etterpå.
- Skyøkta har en grunn kopi av repoet: kjør `git fetch --unshallow origin main` før du teller commits,
  ellers blir versjonen feil.
- `npx wrangler dev --local` (med `ADMIN_NOKKEL` i `.dev.vars`) gir serverdelen, en lokal D1 og ekte
  kartbilder, så godkjenningssiden, 3D og flyfotoet kan prøves uten å publisere.
- Ny kode bruker `--tekst-*`, `--radius-*`, `--knapp-kant`, `--trykk-min` og `ikon()` fra `public/ikoner.js`.
- Mål ikke fart med klokka i nettlesertester (GitHub er tregere enn her); skriv ned hva kartet blir bedt om.

## Forrige: Oppsummering 2026-12-22 (Tur og Fisk: kommunevalg og Bokn, S4)

**Claude: si dette til Hallgeir først, kort.** Appen heter Tur og Fisk og har en kommuneknapp i
tittelen. Karmøy virker som før, og Bokn er første nye kommune. Laget i én pull request fra grenen
`claude/project-thread-ju6ag6` (v1.0.555). **Da dette ble skrevet, var den ikke slått sammen:**
eieren skulle se skjermbildene først. Sjekk GitHub for om den er live.

**Gjort:**
- Én kodebase: `public/kommuner.js` (felles), `public/kommuner/<id>.js` (per kommune),
  `public/kommune.js` (laster den valgte), `scripts/kommuner/<id>.mjs` (vannlister),
  `public/data/<id>/` (data). Karmøys `seed.sql` er flyttet, ikke endret.
- Kommunevalg: knapp i tittelen, valget i `localStorage`, appen lastes på nytt. Uten valg: Karmøy.
- Bokn: 35 vann fra Kartverket (1 fiskekort, 1 forbud, 33 fritt fiske), arter fra GBIF i 21 vann,
  1 merket tur, 60 topper. Ny status «Fritt fiske» (blå). Kontakt: servicetorget i Bokn kommune.
- Serveren: været per kommune (`/api/vaer?kommune=`), områdene dekker hele Haugalandet.

**Eierens valg i denne økta (2026-12-22):** navnet og telefonnummeret til selgeren av fiskekort i
Vatnalandsvatnet vises ikke («vi kan be dem ta kontakt med servicetorget i bokn kommune»); Kartverket
er hovedkilde for vannene i Bokn; de andre vannene i Bokn vises som fritt fiske («Jeg oppfatter
svaret fra bokn som at de andre vannene er fri til å fiske i»); domenene kobles til senere.

**Ikke testet / ikke bekreftet av eieren:**
- Ingenting er prøvd på en ekte telefon. Prøvd i Chromium (390 px og 1280 px, lyst tema).
- Oppgraderingen for en som har appen fra før (gammel service worker, gammel database) er bare
  prøvd i Chromium, ikke på en telefon med ekte logg.
- 3D-siden er ikke sett på for Bokn.
- Forumtipsene om fiskekort i Boknabergvatnet og Arsvatnet (2006–2013, fra Haugalandet-kopien) er
  ikke tatt med, fordi de sier noe annet enn kommunens svar fra 2026. Eieren er spurt, ikke svart.
- At «ellers fritt fiske» er riktig lest, er eierens tolkning av kommunens e-post.

**Etterpå samme dag:** PR 168 ble slått sammen etter eierens ja (v1.0.556 er ute; ikke bekreftet av
eieren på telefon). «Finn kommunen der jeg er» i kommunevalget (v1.0.557, `public/kommunepunkt.js`)
er laget i en egen pull request; prøvd i Chromium med falsk posisjon, ikke på telefon. Søk i alle
kommunene (v1.0.578, `public/sok.js`, `scripts/lag-sok.mjs`, `npm run sok:lag`) er også en egen
pull request; prøvd i Chromium, ikke på telefon. De seks
andre kommunene legges inn i to andre tråder.

**Neste steg:** de seks andre kommunene (kilder: «Fiskekort på Haugalandet», se `plans/README.md`),
og domenene.

**Lærdom:**
- `await` øverst i en modul (`kommune.js`) gjør at `app.js` kan kjøre **etter** `load`. Kode som
  venter på `load`, må sjekke `document.readyState` først (service workeren ble ellers aldri
  registrert).
- Vite (vitest) prøver å tolke `import(\`./kommuner/${id}.js\`)`; skriv `/* @vite-ignore */` foran.
- Filer service workeren ikke forhåndslagrer, kommer ikke i mellomlageret ved første besøk, fordi
  workeren ikke styrer siden ennå. Appen henter dem derfor en gang til ved første `controllerchange`.
- Karmøys `seed.sql` skal være byte for byte lik etter endringer i importen: sammenlign med
  `git diff --stat` etter `npm run vann:hent`.

## Eldre oppsummeringer

Alt før dette (avsnittene de parallelle trådene skrev 22.12, gjennomgangen av hele appen, «Fly veien», turer og topper, serverdelen, animasjonene
og øktene 16.–18. desember) står i [arkiv/sesjonsnotat-2026-12.md](arkiv/sesjonsnotat-2026-12.md).
Les arkivet når du skal endre noe i et av de områdene; lærdommen fra øktene står der.
Hva som er live, står i [../CHANGELOG.md](../CHANGELOG.md), og planene i [../plans/](../plans/README.md).

## Oppstartsprompt

Lim inn dette i en ny økt:

> Les `CLAUDE.md` og `docs/sesjonsnotat.md` i `hallgeiro/karmoy-fiskeapp`, og si kort hva som er
> live, hva som venter på meg og hva du foreslår som neste steg. Følg arbeidsmåten i `CLAUDE.md`.
> Alt som gjenstår og venter på meg, står i `plans/README.md` (én liste). Appen heter Tur og Fisk og har
> kommunevalg; alle de åtte kommunene på Haugalandet er klare (ny kommune: `docs/ny-kommune.md`,
> avsnitt 10; domenene: `docs/domene.md`). Utseendet: bruk `--tekst-*`, `--radius-*`, `--trykk-min`
> i `style.css` og `ikon()` fra `public/ikoner.js` (DESIGN.md, «Utseende»; `plans/design.md`).
> Lister: `public/vannliste.js` (vann) og `public/toppliste.js` (topper). Vannfargen i flyfotoet:
> `public/vannflate.js`. Tips om sjøfiskeplasser: `public/plasstips.js`. Tegnefilmene: `public/artfilmer.js` (filmene) og `public/artfilm.js` (avspilleren).
> Kjør `git fetch --unshallow origin main` før du teller commits til versjonen.
> Grensesnitt og hastighet: `plans/grensesnitt.md`. Felles lister (arter, varsler, rettinger):
> `public/lister.js`. Sjekken etter publisering: `scripts/sjekk-publisert.mjs`.
> Eldre oppsummeringer og lærdom: `docs/arkiv/`. 3D-siden: `public/3d.js` og `public/3d-*.js`.
> Verdier per kommune: `public/kommuner/<id>.js`; felles: `public/kommuner.js`; resten av koden
> importerer fra `public/kommune.js` (veiledning: `docs/ny-kommune.md`).
> Animasjoner og fisketegninger: `public/arter.js` (tegninger og `ANIMASJON`), `public/ringer.js`
> (ringer og fiskevak), `public/sjopynt.js` (måker og solglitter), `public/logg.js` (håv, merker,
> rekord) og fiske-delen av `public/style.css`. Turer og topper: `public/turer.js` (turlista),
> `public/turkart.js` (turene i kartet), `public/egentur.js` («Lag egen tur»), `public/toppkart.js`,
> `public/gatur.js`, `public/gangvei.js`, `public/topper.js`, `public/stedsnavn.js` og
> `scripts/regn-turforslag.mjs`. Infoboksen: `public/infoboks.js`.
> Serverdelen (deling, godkjenning, toppliste, vær, overføring): `worker/*.js`, `public/deling.js`,
> `public/overforing.js`, `public/godkjenn.html`; se DESIGN.md «Serverdelen». Tabellene endres bare
> med en ny nummerert endring: `public/skjema.js` (enheten) og `worker/skjema.js` (D1). Feil i appen
> fanges av `public/feilfanger.js`. Kartbilder via
> Workeren (`/fliser/`): `worker/fliser.js`. Planer som venter: se `plans/README.md`.
