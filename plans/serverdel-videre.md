# Serverdelen videre: fangstrapporter, varsler, rettinger, statistikk, synkronisering

> **Status: PÅGÅR – 2026-12-21.** Eieren: «Ta med alle dine forslag». Del 0 (deling av arter og turer
> med eierens godkjenning) er gjort i v1.0.306; A og B i samme pull request etter. Resten lages i
> rekkefølge, én pull request hver.

Bygger på serverdelen i `worker/index.js` (se DESIGN.md, «Serverdelen»). Appen skal fortsatt virke
uten nett; alt her er tillegg.

## A. Fangstrapporter fra andre – GJORT
- Valgfritt per fangst: «Del fangsten med andre» (art, sted, dag – ikke vekt, posisjon, navn). Samme
  avkrysning som for nye arter; nye arter går i tillegg til godkjenning (`ny` i meldingen).
- Infoboksen viser «Tatt her siste 7 dager: ørret (3), abbor (1)», merket «Meldt av brukere».
- Vises med en gang uten godkjenning (eieren 2026-12-21, «Vis med en gang»): bare faste arter og steder.
  Eieren kan skjule et sted eller slette rapporter på godkjenningssiden.
- Rapportene beholdes (de teller også for godkjente arter); bare siste 7 dager vises.

## B. Varsler om forhold – GJORT (i infoboksen; ikke merke i selve kartet ennå)
- Faste valg per vann, sjøplass eller tur: is på vannet, høy vannstand, stengt sti, full parkering,
  annet hinder. Ingen fritekst. Vises med en gang (eieren 2026-12-21) og forsvinner etter 3 dager
  (is: 7). Merke i kartet og øverst i infoboksen. Eieren kan skjule på godkjenningssiden.

## C. Rettinger av vann og plasser – GJORT (v331)
- «Meld feil» i infoboksen: navn, arter, adkomst/parkering eller fiskekortsone (erstatter etter hvert
  «Merk som del av fiskekortsone», som i dag bare er din egen merking). Fritekst er lov her, siden
  eieren godkjenner. Godkjente rettinger vises merket «Rettet av brukere» til de er tatt inn i
  `hent-vann.mjs` (regelen «ikke gjett data»: kildens tekst vises fortsatt ved siden av).

## D. Statistikk for eieren
- Telling per dag av åpnede vann, turer og 3D-visninger, uten id, IP eller informasjonskapsler.
  Vises bare på godkjenningssiden. «© Kilder» sier at det telles.

## E. Felles toppliste
- Valgfritt: antall topper du har vært på, med et kallenavn du velger. Ingen posisjon.

## F. Esri-ruter via serveren
- `POST /api/rute` henter ruta fra Esri med nøkkelen som hemmelighet i Cloudflare, så den ikke ligger
  i `public/nokler.js`. Like ruter mellomlagres. Krever at eieren legger inn nøkkelen som secret.

## G. Vær og flo og fjære via serveren
- Open-Meteo og Kartverkets vannstand hentes og mellomlagres i Workeren (f.eks. 30 min), så færre
  kall går ut. Liten gevinst; lages sist.

## H. Synkronisering til ny telefon (frivillig)
- «Lag synkroniseringskode» i Min logg: hele backupen (samme zip som i dag) krypteres på telefonen med
  en nøkkel fra koden og lagres i R2/D1. Serveren kan ikke lese innholdet. På ny telefon: skriv koden.
- Private fiskeplasser forlater telefonen bare kryptert, og bare når brukeren velger det.

## Spørsmål til eieren underveis
- C: Rettinger av fiskekortsone vises når eieren har godkjent dem, alltid merket «Rettet av brukere».
  «Merk som del av fiskekortsone» er fortsatt bare din egen merking.
- H: R2-bøtte trengs (lages i Cloudflare-kontoen).
