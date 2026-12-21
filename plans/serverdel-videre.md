# Serverdelen videre: fangstrapporter, varsler, rettinger, statistikk, synkronisering

> **Status: FERDIG (v1.0.401) – 2026-12-21.** F er droppet. Eieren: «Ta med alle dine forslag». Del 0 (deling av arter og turer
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

## D. Statistikk for eieren – GJORT
- Telling per dag av appstarter og åpnede vann, sjøplasser, turer og 3D-visninger
  (`POST /api/telling`, `sendBeacon`), uten id for personen, IP eller informasjonskapsler. Bare
  stedets id telles. Ingenting telles når nettleseren har «Do Not Track» eller «Global Privacy
  Control» på. Vises bare på godkjenningssiden («Bruk siste 30 dager» og «Mest åpnet»); tellingen
  slettes etter 400 dager. «© Kilder» og «Regler & kort» sier at det telles.

## Eierens turer for alle – GJORT
- Eieren 2026-12-21: «turer som jeg lager … tas med for alle». På en enhet der nøkkelen fra
  godkjenningssiden ligger, sendes alle egne turer ved oppstart og når en tur lagres, med nøkkelen, og
  serveren godkjenner dem med en gang. Lenke til godkjenningssiden står i «© Kilder», så nøkkelen kan
  legges inn i selve appen på telefonen (en PWA på iPhone har eget lager, adskilt fra Safari).
- Sletter eieren en egen tur, slettes den delte kopien også (`POST /api/admin/slett-tur`, kø uten nett).
  Appen har ingen redigering av turer; «rette» betyr å lage ny og slette den gamle.

## E. Felles toppliste – GJORT
- Valgfritt: antall topper du har vært på, med et kallenavn du velger. Ingen posisjon, og ikke hvilke
  topper. I Min logg under topptellingen («Bli med på topplisten …»). Kallenavnet er fritekst og
  godkjennes av eieren på godkjenningssiden («Kallenavn som venter»); tallet sendes på nytt når
  topptellingen endres. Avmelding sletter raden på serveren. Tellingen er brukerens egen og sjekkes
  ikke (står i appen).

## F. Esri-ruter via serveren – DROPPET (eieren 2026-12-21)
- Droppet: rutenøkkelen er alt låst til nettstedet og har bare ruting, og Esri tillater ikke at
  rutene lagres, så serveren ville ikke gitt fart, bare mer å vedlikeholde.
- `POST /api/rute` henter ruta fra Esri med nøkkelen som hemmelighet i Cloudflare, så den ikke ligger
  i `public/nokler.js`. Like ruter mellomlagres. Krever at eieren legger inn nøkkelen som secret.

## G. Vær og flo og fjære via serveren – GJORT
- Open-Meteo og Kartverkets vannstand hentes og mellomlagres i Workeren (`worker/vaer.js`: været 15
  min, tidevannet 6 timer per avrundet posisjon og dag), så færre kall går ut. Appen spør egen server
  først og kilden direkte når den ikke svarer. Liten gevinst.
- Ikke kjent: om Open-Meteo begrenser kall fra Cloudflares delte adresser. Da gir serveren 502 og
  appen henter direkte, som før.

## H. Flytt til ny telefon – GJORT
- Eieren valgte «Engangsoverføring med kode» (ikke løpende synk) 2026-12-21. «Flytt til ny telefon»
  under Backup i Min logg: samme zip som backupen krypteres på telefonen (AES-GCM, nøkkel fra en
  kode på tolv tegn via PBKDF2) og lastes opp til R2-bøtta `karmoy-fiskeapp-overforing`. På ny
  telefon: skriv koden, så hentes, låses opp og gjenopprettes loggen, og kopien slettes. Høyst 24 timer.
- Bøtta ligger i Nord-Amerika (ENAM), der Cloudflare la den; innholdet er kryptert.
  Eieren ønsker lagring i Europa: se [overforing-eu.md](overforing-eu.md) (planlagt, ikke gjort).
- Ikke gjort: løpende synk mellom enheter, og QR-kode for koden.

### Opprinnelig plan
- «Lag synkroniseringskode» i Min logg: hele backupen (samme zip som i dag) krypteres på telefonen med
  en nøkkel fra koden og lagres i R2/D1. Serveren kan ikke lese innholdet. På ny telefon: skriv koden.
- Private fiskeplasser forlater telefonen bare kryptert, og bare når brukeren velger det.

## Spørsmål til eieren underveis
- C: Rettinger av fiskekortsone vises når eieren har godkjent dem, alltid merket «Rettet av brukere».
  «Merk som del av fiskekortsone» er fortsatt bare din egen merking.
- H: R2-bøtte trengs (lages i Cloudflare-kontoen).
