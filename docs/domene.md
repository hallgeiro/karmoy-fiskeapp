# Koble til turogfisk.no og turogfisk.com

Oppskrift for å ta i bruk de nye domenene. Skrevet 2026-12-22 (v1.0.555). **Status 2026-12-22:** steg 1 er gjort av eieren for begge domenene, og `turogfisk.no` er lagt inn i
`wrangler.jsonc` ved siden av den gamle adressen (v1.0.595, første del av steg 2). Eieren har bekreftet at `turogfisk.no` virker, og
`APP_ADRESSE` er byttet (v1.0.613). Den gamle adressen sender rett videre til `turogfisk.no` (v1.0.616; eieren 2026-12-22: ingen har logg der som må tas med). Videresendingen fra `.com` og Esri-nøkkelen gjenstår. **Ikke prøvd på forhånd:** stegene bygger på Cloudflares dokumentasjon for
[Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
og på hvordan appen lagrer data. Appen ligger i dag på `karmoyfiske.hallgeirolsen.com`.

## Det viktigste først

- **Loggen følger adressen.** Fangster, erfaringer og bilder ligger i nettleseren, og nettleseren
  holder hver adresse for seg. Åpner du appen på `turogfisk.no`, er loggen tom, selv på samme
  telefon. Den gamle loggen er ikke borte: den ligger fortsatt på den gamle adressen.
- Sendes den gamle adressen rett videre til den nye, kommer ingen lenger til den gamle loggen sin
  (unntatt uten nett, se «Den gamle adressen»). **Eieren valgte det likevel 2026-12-22**, fordi
  ingen hadde logget noe der som måtte tas med.
- Det som ligger på serveren (delte arter og turer, topplista, varslene fra eieren), er det samme
  på alle adressene, fordi det er samme Worker og samme database.

## Valg eieren må ta

1. **Hovedadresse:** `turogfisk.no` eller `turogfisk.com`. Forslag: `.no` som hovedadresse, og
   `.com` sender videre dit.
2. **Når den gamle adressen skal slutte å vise appen.** Forslag: tidligst når du vet at de som
   bruker appen, har flyttet loggen.

## Steg 1: legg domenene inn i Cloudflare (eieren, ca. 10 minutter + ventetid)

Cloudflare kan bare koble en Worker til et domene Cloudflare styrer DNS for. Domenet blir
registrert hos Domeneshop som før; det er bare navnetjenerne som byttes.

1. Cloudflare-dashbordet → **Add a domain** → skriv `turogfisk.no` → velg gratisplanen.
2. Cloudflare viser to navnetjenere (`….ns.cloudflare.com`).
3. Domeneshop → **Mine domener** → `turogfisk.no` → **DNS / navnetjenere** → velg egne
   navnetjenere og lim inn de to fra Cloudflare.
4. Vent til Cloudflare viser domenet som **Active** (minutter til et døgn).
5. Gjør det samme for `turogfisk.com`.

Bruker du e-post på domenene hos Domeneshop, må MX-postene ligge i Cloudflare før navnetjenerne
byttes. Cloudflare prøver å hente dem selv i steg 1; se over lista før du går videre.

**Erfaring 2026-12-22:** `turogfisk.com` ble Active etter under en time. `turogfisk.no` viste først
«invalid nameservers» i Cloudflare og ble klar etter omtrent to og en halv time, uten at noe måtte
endres. Årsaken er ikke kjent; `.no`-domener kan bruke lengre tid.

## Steg 2: koble appen til domenet (Claude, én pull request)

Si fra når domenene er Active. Da gjør Claude dette:

1. `wrangler.jsonc`: legg `turogfisk.no` til i `routes` ved siden av den gamle adressen:

   ```jsonc
   "routes": [
     { "pattern": "karmoyfiske.hallgeirolsen.com", "custom_domain": true },
     { "pattern": "turogfisk.no", "custom_domain": true }
   ],
   ```

   Cloudflare lager DNS-post og sertifikat selv når endringen publiseres. Legges domenet inn før
   det er Active i Cloudflare, feiler publiseringen. Derfor står det ikke der ennå.
2. Når `https://turogfisk.no` svarer (egen pull request etterpå): `APP_ADRESSE` i `public/kommuner.js` byttes til `https://turogfisk.no`, så sjekken «Publisert og
   svarer» spør den nye adressen.
3. Testene og dokumentasjonen som nevner adressen, oppdateres.

Alternativ uten kode: Cloudflare → Workers & Pages → karmoy-fiskeapp → Settings → Domains & Routes →
Add → Custom domain. Da må `routes` i `wrangler.jsonc` likevel oppdateres etterpå, ellers fjernes
domenet ved neste publisering.

## Steg 3: `.com` sender videre til `.no` (eieren, i Cloudflare)

`turogfisk.com` → Rules → Redirect Rules → «Redirect from apex to another domain» med mål
`https://turogfisk.no` og status 301. Det krever en DNS-post for `turogfisk.com` som går gjennom
Cloudflare (oransje sky); Cloudflare foreslår den i veiviseren.

## Steg 4: Esri-nøkkelen for «veien til vannet» (eieren)

Rutenøkkelen (`ESRI_RUTE_NØKKEL` i `public/nokler.js`) er låst til den gamle adressen. I ArcGIS
Location Platform: åpne nøkkelen og legg til `https://turogfisk.no` som referrer, ved siden av den
gamle. Uten dette virker ikke «veien til vannet» på den nye adressen. **Sjekket 2026-12-23:** Esri svarer
«Invalid Token» på alle veier fra `https://turogfisk.no`, også innen én kommune, mens samme kall med den
gamle adressen gir ruter. Endringer på nøkkelen kan gjøre den gamle ugyldig ([Esri](https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/tutorials/manage-api-key-credentials/location-platform/)
sier det om privilegier). Da lages en ny under Settings → Application → API keys → «Generate API key», og
den settes inn i `public/nokler.js`. Flyfotonøkkelen: sjekk om
den også har referrer, og legg i så fall til den nye adressen der også.

## Steg 5: flytt loggen (hver bruker, én gang)

På den **gamle** adressen: Min logg → **Flytt til ny telefon** (eller **Eksporter backup (.zip)**). På den **nye**
adressen: Min logg → hent med koden (eller **Gjenopprett fra backup**). «Flytt til ny telefon»
går gjennom serveren og er laget for to telefoner; at den også virker mellom to adresser på samme
telefon, er ikke prøvd. Backupfila virker uansett.

Appen må også legges til på hjemskjermen på nytt fra den nye adressen. Ikonet som ligger der fra
før, åpner fortsatt den gamle.

Kommunevalget og de andre innstillingene (tema, hvilke lag som vises) følger også adressen og må
velges på nytt.

## Den gamle adressen

- **Fase 1 (fra steg 2):** begge adressene viser samme app. Ingen mister noe.
- **Fase 2 (v1.0.613 til v1.0.615, eieren 2026-12-22: «Lag melding»):** appen viste en melding på
  den gamle adressen: «Appen har flyttet til turogfisk.no», med oppskriften for loggen.
- **Fase 3 (v1.0.616, eieren 2026-12-22: ingen har logget noe som må tas med):** den gamle
  adressen sender rett videre til den nye. Etter dette kommer ingen til den gamle loggen sin.

Slik virker videresendingen (`public/flyttet.js`; adressene står i `GAMLE_ADRESSER` i
`public/kommuner.js`):

- Den skjer i nettleseren, ikke på serveren. Domenet er fortsatt koblet til Workeren i
  `wrangler.jsonc`, og appen sender selv videre når den åpnes på en gammel adresse. Da virker det
  også for dem som har appen lagret fra før: de får den nye versjonen neste gang appen er på nett,
  og blir sendt videre gangen etter. Det er heller ikke bundet til Cloudflare.
- Stien og `#`-delen følger med (et bestemt vann, 3D), og den valgte kommunen følger med som
  `?kommune=<id>`. `public/db-start.js` lagrer valget på den nye adressen og tar det ut av adressen.
- Uten nett sendes ingen videre, fordi den nye adressen da ikke kan hentes. Den lagrede appen på
  den gamle adressen virker som før.
- Godkjenningssiden (`/godkjenn.html`) sendes ikke videre.
- Har noen lagt appen på hjemskjermen fra den gamle adressen, åpnes den nye adressen inne i den
  gamle appen eller i nettleseren (ikke prøvd på telefon). De bør legge den til på nytt fra
  `turogfisk.no`.

## Delte lenker og varsler

- Appen lager ikke lenker med adressen i. Delte arter og turer ligger på serveren og vises på begge
  adressene.
- Varslene eieren legger ut, ligger også på serveren og vises på begge.
- Lenker du selv har sendt til folk (til `karmoyfiske.hallgeirolsen.com`), virker så lenge den
  gamle adressen er koblet til, og sendes videre til samme sted på `turogfisk.no`.
- Godkjenningssiden (`/godkjenn.html`) virker på begge adressene med samme nøkkel.

## Bytte vertskap senere

Appen i `public/` er statiske filer og kan ligge hvor som helst som kan sette hodene i
`public/_headers`. Det som er Cloudflare-spesifikt, er Workeren (`worker/`), databasen (D1),
lageret for «Flytt til ny telefon» (R2) og mellomlagringen av kartbilder. Domenene står hos
Domeneshop, så et bytte er å peke navnetjenerne et annet sted. Loggen berøres ikke av et slikt
bytte så lenge adressen er den samme.
