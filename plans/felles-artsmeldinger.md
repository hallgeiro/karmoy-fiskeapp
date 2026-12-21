# Felles artsmeldinger: arter brukerne har fått, synlige for alle

> **Status: FERDIG (v1.0.306) – 2026-12-21.** Eieren sa ja til serverdelen 2026-12-21 (Cloudflare
> Worker + D1 på eget abonnement), med godkjenning av eieren før noe vises, og innlogging med hemmelig
> nøkkel. Se «Slik ble det» nederst. Opprinnelig: «Hvis vi får en sei på en lyrplass så kan den bare
> legges inn, ikke bare på egen erfaring men generelt.»

## Hva eieren ønsker

Når noen får en art på et sted (sjøplass eller vann), skal arten kunne vises for **alle** brukere der,
ikke bare i egen logg. Eksempel: sei logget på en plass der kommunens tekst bare nevner lyr.

Eieren igjen 2026-12-18: egne fangster skal på sikt inn i appens **felles data**, ikke bare som egen
erfaring. Eksempler: en **laks i et ferskvann** der laks ikke er registrert før (verken i kommunens kart
eller GBIF), eller en **sjøart på en sjøplass** der den ikke er nevnt. Altså både vannene og sjøplassene,
og arten skal da vises i artslista for stedet for alle brukere, tydelig merket som meldt av brukere og
ikke som kommunens eller GBIFs data. Krever server og database (forslaget under).

Eieren 2026-12-21: «Dersom noen legger inn en tur som er gyldig, kan den komme som valgbar tur for
alle.» Samme server kan ta imot turer brukerne har lagret; se del D i [turliste.md](turliste.md).

## Hvordan det er i dag

- Appen er bare statiske filer på Cloudflare (`wrangler.jsonc`: «det finnes ingen server-API»).
  Fangster, bilder og erfaringer ligger bare i nettleseren på brukerens enhet (SQLite i OPFS).
- Siden v1.0.257 vises arter **du** har logget på en sjøplass i fiskelisten der, merket «Din
  fangst» (`sjøArterHtml` i `public/sjofiske.js`). Andre ser dem ikke.
- Artslistene ellers kommer fra kommunens tekst og kart og fra GBIF. Regelen «ikke gjett data» gjelder:
  det brukerne melder, må alltid se annerledes ut enn kildene.

## Forslag (anbefalt): en liten meldingstjeneste hos Cloudflare

**Hva som sendes:** bare art, sted (id på vannet eller sjøplassen) og dato (dag). Ikke navn, ikke
posisjon fra telefonen, ikke vekt, mål, bilder eller notater. Resten av loggen blir værende på
telefonen som i dag.

**Hvordan:**
1. **Valgfritt per fangst.** I loggskjemaet en avkrysning «Del arten med andre (bare art og sted)»,
   av som standard. Ingenting sendes uten at brukeren krysser av.
2. **Server:** en liten Worker i samme Cloudflare-prosjekt, med en D1-database (SQLite hos
   Cloudflare) og to adresser: `POST /api/meld` (ta imot en melding) og `GET /api/arter` (hente
   artene per sted, som én liten fil som kan mellomlagres).
3. **Uten nett:** meldingen legges i kø på telefonen og sendes når det er nett igjen.
4. **Visning:** i fiskelisten ved plassen, med et eget merke, f.eks. «Meldt av brukere (3)», og
   alltid etter kommunens arter og før «Din fangst». Gjelder sjøplassene først, vannene etterpå om
   eieren vil.

**Vern mot tull og feil:**
- En art vises for andre først når den er meldt **minst to ganger på ulike dager** på samme sted
  (terskelen kan justeres).
- Arten må finnes i en fast liste over norske arter (ingen fritekst ut til andre).
- Enkel fartsgrense per enhet (tilfeldig, anonym id som bare ligger på telefonen) og per IP i Workeren.
- Eieren kan skjule en art på et sted (en enkel «skjul»-liste i databasen, endres via pull request
  eller en liten admin-side senere).

**Personvern:** ingen kontoer og ingen personopplysninger i databasen. Cloudflare ser IP-adressen i
forespørselen (som for alle sidevisninger i dag); den lagres ikke i databasen. «Regler & kort» og
«© Kilder» må forklare hva som deles, og at det er frivillig.

**Kostnad:** Workers og D1 har gratisnivå som holder godt for dette (få meldinger per dag).
Ingen ekstra tjenester eller nøkler.

## Andre måter (ikke anbefalt)

| Alternativ | Fordeler | Ulemper |
|---|---|---|
| **B. Eieren legger inn arter for hånd** (brukerne sender e-post/skjema, eieren oppdaterer en fil i repoet) | Ingen server, full kontroll | Tregt, eieren må gjøre jobben, lite «levende» |
| **C. Bruke GBIF/Artsobservasjoner** (brukerne melder der, appen leser derfra som for ferskvann) | Etablert, kvalitetssikret | Brukerne må melde i en annen app; lite sjøfisk fra land der |
| **D. Cloudflare KV i stedet for D1** | Enkelt | Dårligere til opptelling og terskler; D1 er like enkelt her |

## Arbeid (når eieren sier ja)

1. Worker + D1 i `wrangler.jsonc` (krever at eieren lager D1-databasen i Cloudflare eller gir tilgang;
   publisering skjer som før via Workers Builds).
2. `POST /api/meld` og `GET /api/arter` med validering, artsliste, terskel og fartsgrense. Tester.
3. Avkrysning i loggskjemaet, kø uten nett, henting og visning i fiskelisten med eget merke.
4. Tekst i «Regler & kort» og «© Kilder», DESIGN.md (ny arkitektur: ikke lenger bare statiske filer),
   CHANGELOG.
5. Test i nettleseren (to «brukere», terskel, uten nett) før publisering.

## Spørsmål til eieren

1. Skal vi lage en server i det hele tatt (alternativ A), eller heller alternativ B eller C?
2. Bare sjøplassene, eller også ferskvannene?
3. Terskel: vises en art etter 2 meldinger, eller vil du godkjenne nye arter selv først?
4. Skal deling være av som standard (anbefalt) eller på?

## Slik ble det (2026-12-21, v1.0.306)

Svar på spørsmålene over: 1) alternativ A, server; 2) både sjøplasser og ferskvann; 3) eieren godkjenner
hver ny art per sted (ikke terskel på to meldinger); 4) av som standard.

- Avkrysningen vises i loggskjemaet bare når arten er ny for stedet (ikke i kommunens, GBIFs eller
  godkjente lister) og er en av artene i skjemaets liste. Sendes: art, sted-id, stedsnavn, dag.
- `worker/index.js`: `POST /api/art`, `GET /api/arter`, godkjenning per (sted, art) i `stedsarter`.
  Ingen enhets-id (trengs ikke når eieren godkjenner); fartsgrense per hash av IP og dag.
- Visning: «Meldt av brukere (n)» etter kildenes arter i «Arter i vannet» og ved sjøplassene, før
  «Din fangst». Forklaring under lista.
- Eierens side: `/godkjenn.html` med nøkkelen `ADMIN_NOKKEL` (hemmelighet i Cloudflare-panelet).
- Arkitektur og grenser: DESIGN.md, «Serverdelen».
