# Sjøfiske fra land: valg mellom ferskvann og sjø

> **Status: PÅGÅR – 2026-12-18.** Del 1, 2 og 3 er gjort (v1.0.187 og v1.0.189, eieren: «Start med sjøfiske» og
> «Det er ferskvann som er hovedfokus, men sjøfiske kan være et tilleggsvalg»). 3D for sjøplassene
> (v1.0.196, eieren: «veivisning i 3D også og fly rundt»). Tegninger og animasjoner for sjøartene er gjort (v1.0.245, animasjonsøkta: `arter.js`, «Fisk som nevnes her» i `sjofiske.js`). Del 4 venter.

## Kilder (sjekket 2026-12-18)

| Kilde | Hva den gir | Bruk |
|---|---|---|
| [Tur- og fiskekart for Karmøy kommune](https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf) (PDF, samme som for ferskvann) | Tabell med **96 sjøfiskeplasser**: nummer, navn, parkering og adkomst, og ofte fisken («Lyr, sei og torsk», «Bra for leppefisk», «Mulighet for sjøørret»), noen ganger advarsler («Tidvis meget sterk strøm», «Parkering må avtales med grunneier», «Adkomst med båt»). Plassene står som nummer på kartet (side 2). | Hovedkilde. Teksten brukes som den står. Posisjonene må tas fra kartet (se under). |
| [Kommunens side om fritidsfiske](https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/fritidsfiske/) | Fiske i sjøen fra land eller båt med stang eller håndsnøre er gratis. Laks, sjøørret og sjørøye: minst 100 m fra grensa mellom elv og sjø, fra båt bare stang eller håndsnøre, faststående redskap registreres hos Statsforvalteren. | Regeltekst i appen, med lenke. |
| [Fiskeridirektoratet: fritidsfiske](https://www.fiskeridir.no/fritidsfiske) og [minstemål](https://www.fiskeridir.no/fritidsfiske/minstemaal) | Minstemål (f.eks. torsk sør for 62° N 40 cm, sjøaure 35 cm, krabbe 11 cm til og med Rogaland, ikke minstemål på makrell, sei og lyr), fredede arter, leppefisk, laks i sjø. | Regler og minstemål i appen, med lenke og dato. Fredede arter og forbudsområder er ikke lest ennå. |
| Kartverkets havnivådata (tidevann) | Flo og fjære for steder langs kysten. | Ikke sjekket ennå. Nyttig for sjøfiske; må sjekkes for vilkår og om nettleseren kan hente det (CORS). |

## Forslag

### 1. Hente sjøfiskeplassene (importskriptet) – GJORT (v1.0.187)
Slik det ble: `scripts/hent-sjofiske.py` (`npm run sjo:hent`, Python med pdfplumber og numpy) skriver
`public/data/sjofiske.json` (ikke `seed.sql`: en liten fil som lagres som appfilene).
- Tabellen leses med `pdftotext -layout` fra et utsnitt av side 2 (pdfplumber delte opp rader med
  sperret skrift). 97 rader: nummer 65 står to ganger (Galten og Varaneset), kartet har én prikk.
  Galten beholdes; **Varaneset er utelatt** fordi den ikke kan plasseres.
- Hver svart fisk har en tynn strek til en rød prikk (2,8 pt) på land: prikken er plassen. Alle 96
  er koblet (nr. 11 Geitungen sto som «1» «1»).
- Omregning med minste kvadrater mot 28 av kommunens ferskvann (median avvik 74 m, 14,29 m per pt,
  målestokken 1:40 000 gir 14,11). Sjekket mot Kartverkets stedsnavn: Mortholmen 17 m, Raugholmen
  61 m, Stoknes 68 m, Norheimsholmen 145 m.

Det opprinnelige forslaget:
- Les tabellen fra PDF-en (nummer, navn, adkomst, fisk). Testet: alle 96 rader kommer ut med
  `pdftotext -layout`.
- Posisjon: nummeret står som tekst på kartet med koordinater i PDF-en. Kartet er dreid, så
  posisjonen regnes om med en transformasjon tilpasset kjente punkter (ferskvannene vi allerede har
  koordinater for). Kontrolleres mot Kartverkets stedsnavn der navnet finnes (holmer, nes, viker).
  I appen står det «posisjon ≈ fra kommunens kart».
- Ny tabell `sjofiske` i `seed.sql` (vanndata, ikke brukerdata).

### 1b. Lokal retting av posisjonene – GJORT (v1.0.200)
Eieren 2026-12-18: «Sjøfiskeplassene er noen ganger utenfor der som teksten viser til», med flyfoto
av Mortholmen Ytre (lå i sjøen; i kommunens kart står prikken på sørvestspissen). Omregningen mot
ferskvannene bommet jevnt (opptil om lag 120 m mot nord). Nå (`rett_lokalt` i
`scripts/hent-sjofiske.py`): kommunekartet gjengis (pdftoppm, 150 dpi), havet der (lyseblått)
sammenlignes med vannet i Kartverkets kart (zoom 15) i 1 × 1 km rundt hver plass, og forskyvningen
med best samsvar (krysskorrelasjon, 4 m rutenett, høyst 160 m) brukes. Skiller en plass seg ut fra
naboene innen 3 km med mer enn 30 m, brukes nabolagets median (10 plasser). Havner plassen i sjøen,
flyttes den til nærmeste land innen 30 m (45 plasser, de fleste under 15 m). Snitt flyttet 67 m.
Sjekket i flyfoto: Mortholmen Ytre, Hemnesmoloen, Husøybroen og Sandve molo.

### 2. Velg ferskvann eller sjø – GJORT (v1.0.187), som tillegg
Eieren: ferskvann er hovedvisningen, sjøfiske et tillegg. Raden «Sjøfiske fra land» nederst i
Tegnforklaringen slår plassene av og på (huskes, av som standard). Mørkeblå ruter som markører.
Infoboksen (`public/sjofiske.js`): kommunens tekst, regler, minstemål, gode tider, «Vis veien hit»
(én rute rett til plassen, ingen gangvei rundt vann), Veibeskrivelse og Norgeskart. Direktelenke
`#sjo-<nr>`. Ikke med ennå: «Se i 3D» og loggføring av fangst på sjøplasser (del 3).

Det opprinnelige forslaget:
- Et valg øverst i kartet (eller første gang appen åpnes): «Ferskvann» / «Sjø». Valget huskes.
- Sjøfiskeplassene får egne markører (annen form og farge enn vannene, så de ikke forveksles med
  kommunens status for ferskvann).
- Infoboksen for en sjøplass: kommunens tekst om adkomst og fisk, «gratis fra land med stang»,
  regler og minstemål med lenker, «Vis veien hit», «Se i 3D», Fisketider og loggen.

### 3. Logg og arter for sjø – GJORT (v1.0.189)
Slik det ble: sjøplassene er med i loggen (`ctx.vann` i `logg.js`, id `sjo-<nr>`, ingen ny tabell).
Infoboksen har «+ Logg fangst» og fanene Erfaringer og Fangster. Skjemaet har sjøplassene i en egen
gruppe, forslag til art fra `SJØ_ARTER` (de 10 kommunens tekst nevner oftest; eieren: «begrense det
til de 10 vanligste», «Kveite er ikke vanlig på Karmøy») og varsel under minstemålet
(`underMinstemål`). Gjenstår: egne tegninger og animasjoner for sjøartene i `arter.js` (nå generell
fisk, unntatt sjøørret og laks som har tegning).

Det opprinnelige forslaget:
Fangstlista får sjøarter (torsk, lyr, sei, makrell, flyndre, leppefisk, sjøørret). Minstemålet vises
der det finnes.

Fra v1.0.198: sjøplassene (og dermed sjøartene) står bare i skjemaet når tillegget er slått på i
kartet, eller når fangsten allerede hører til en sjøplass (eieren: «Sjøfiskeartene trenger bare vise
dersom sjøfiske er valgt i kartfanen»).

### 3b. 3D for sjøplassene – GJORT (v1.0.196)
`/3d.html?vann=sjo-<nr>` laster sjøplassene (`lastSjøplasser`), mørkeblå markør, status «Sjøfiskeplass
nr. N – gratis fra land», nabolapper for de nærmeste sjøplassene, «Veien» med én rute rett til
plassen (`hentRutevalg(..., { sjø: true })`, teksten sier «til fiskeplassen»), «Fly veien» og
«Fly rundt» som for vannene.

- Gåstykket fra veien til plassen går rundt viker og vann (v1.0.234, eieren fant det ved Stoknes):
  `gåUtenomVann` i `rute.js` med `tilPunkt`, og `finnGangvei` i `gangvei.js` går da til nærmeste land
  ved selve plassen i stedet for til kanten av et vann.

### 4. Tidevann – GJORT (v1.0.212)
Eieren: «har fisketider noe å bety i sjø?» og «Ta det». Kartverkets vannstandstjeneste
(`vannstand.kartverket.no/tideapi.php`, CC BY 4.0, CORS `*`, sjekket 2026-12-18) gir beregnet flo og
fjære for hvilken som helst posisjon (justert fra Stavanger for Karmøy). `public/tidevann.js` viser de
neste fire i infoboksen for en sjøplass, lagret per plass i localStorage for bruk uten nett.
Mortholmen 18.12.2026: flo 94 cm, fjære 66 cm (om lag 28 cm). Ikke i Fisketider-panelet (det gjelder
hele Karmøy); ikke i 3D.
Fra v1.0.214: bare i dag, med knappen «I morgen» (eieren: «Bruk bare i dag, men med valg for å se i
morgen»). Svaret hentes én gang per dag (døgnet før til to døgn etter) og lagres.

### 4 (opprinnelig). Senere
Tidevann i Fisketider for sjøplassene (Kartverket), hvis vilkår og CORS tillater det.

## Ukjent før start
- Hvor nøyaktig posisjonene blir fra kartet (målet er innen 100 m).
- Om noen plasser er på privat grunn uten allmenn adgang (teksten sier «avtales med grunneier» for
  noen; det vises som det står).
