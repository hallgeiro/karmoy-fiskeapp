# Flere kommuner på Haugalandet

> **Status: FORSLAG – 2026-12-17.** Eieren spurte om Bokn, Haugesund, Tysvær og Sveio, én og én.
> Kildene for Bokn er sjekket (under). Ingenting er bygget.

## Teknisk

Importen (`scripts/hent-vann.mjs`) henter vann per kommunenummer fra OpenStreetMap (Overpass) og
Kartverkets stedsnavn, og arter fra GBIF. Det kan kjøres for flere kommuner. Dette må endres:
- Kommunenummer i importen: Bokn 1145, Haugesund 1106, Tysvær 1146 og Sveio 4612. Sveio ligger i
  Vestland, så reglene der kommer fra Statsforvalteren i Vestland.
- Kartområdet (`KARMØY_OMRÅDE` i `public/felles.js`), navnet «Karmøy Fiskevann», et kommunefilter i
  kartet, og værpunktet i Fisketider (`STED` i `public/varsel.js`, nå ett punkt midt på Karmøy).
- Importen må kjøres fra en maskin der Overpass svarer. Overpass har ikke svart fra skymiljøet før
  (se [osm-omriss.md](osm-omriss.md)).

## Det vanskelige: hvem som har fiskeretten

På Karmøy kommer status (godkjent, forbud), soner, grunneierlag og kortsalg fra kommunens tur- og
fiskekart. Etter regelen «ikke gjett data» får vann uten slik kilde status «Ukjent – kontakt
grunneier». Arter (GBIF), Fisketider, veien, 3D, loggen og årstiden virker likevel.

## Kilder for Bokn (sjekket 2026-12-17)

| Kilde | Hva som finnes | Kan brukes? |
|---|---|---|
| Bokn kommune (bokn.kommune.no) | Ingenting om fiske i ferskvann (sider og søk) | – |
| Nord-Rogaland og Sunnhordland Friluftsråd, brosjyre «Fritidsfiske» (2013) | Ifølge søkeresultat: fiskevann i Bokn (bl.a. Gunnarstadvatnet, Vatnalandsvatnet, Middagsvatnet); fiske og parkering etter avtale med grunneier | Ikke lest. nrshf.no har utløpt sikkerhetssertifikat, og kopien på docplayer.me stenger for automatisk lesing. Trenger PDF-en. |
| inatur.no | Fant ikke fiskekort for Bokn (siden krever JavaScript, og søk ga ingen treff) | Ikke bekreftet |
| mittfiske.no | Boknabergvatnet: ål, ørret, røye; «kjøre helt frem» | Nei – brukerskrevet, ikke kilde for status |
| finnfisk.no/fiske/bokn (eieren foreslo, lest 2026-12-17) | 13 navngitte vann fra NVEs innsjødatabase (største: Vatnalandsvatnet 0,43 km², Gunnarstadvatnet, Ulvåna); arter i GBIF for kommunen: ørret og laks; «fiskekorttilbud i nærheten: 0 av 13» (inatur); vassdrag «Kyst Nedstrand-Haugesund-Tittelsnes». Gjengir ikke regler eller fiskerett. | Som pekepinn. Finnfisk samler åpne data; vi bør hente fra kildene selv (NVE, GBIF, inatur), ikke kopiere siden. |
| Statsforvalteren i Rogaland | Generelle regler (fiskekort fra fiskerettshaver, gratis for barn under 16 år 1. januar–20. august) | Ja, generelt |

**Arter med samme kilder som for Karmøy** (kjørt 2026-12-17 med logikken i `scripts/hent-vann.mjs`;
Bokn har ikke noe kommunalt fiskekart, så bare GBIF):
- Kartverkets stedsnavn: 36 vann og tjern i Bokn (NVE har 13 navngitte innsjøer; resten er små tjern).
- GBIF: 128 fiskefunn i området; 9 vann får arter med samme regel som på Karmøy (stedsnavnet nevner
  vannet, eller funnet ligger innen 250 m): Gunnarstadvatnet (ørret, røye, ål, trepigget stingsild),
  Halvardsvatnet og Vatnalandsvatnet (ørret, ål, trepigget stingsild), Boknabergvatnet, Hagavatnet,
  Stemmevatnet, Torlandsvatnet, Gregersvatnet og Hognalandsvatnet (ørret). Alt fra NINA Vanndata fisk,
  nyeste funn 1993 – gamle funn, som appen viser med årstall.

**NVEs innsjødatabase** (åpne data, NLOD) har navn, omriss, høyde og areal for alle innsjøer. Den kan
erstatte Overpass i importen og gi omriss av vannene (se [osm-omriss.md](osm-omriss.md)) – må sjekkes.

**Konklusjon for Bokn:** vannene kan legges inn med arter fra GBIF, men status blir «Ukjent –
kontakt grunneier». Det stemmer med det brosjyren ser ut til å si (fiske etter avtale med
grunneier), men den må leses før appen kan vise det som kilde.

**Neste steg (eieren bestemmer):**
1. Skaffe brosjyren «Fritidsfiske» fra friluftsrådet som PDF (eieren laster den opp), eller spørre
   Bokn kommune om det finnes fiskekort eller grunneierlag.
2. Kjøre importen for Bokn (kommunenr. 1145) og legge inn kommunefilter og kartområde.
