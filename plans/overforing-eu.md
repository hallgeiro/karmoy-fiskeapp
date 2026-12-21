# Flytt til ny telefon: lagring i EU

> **Status: Planlagt – 2026-12-21.** Eieren: «Jeg ønsker lagring i Europa», og like etter: «Planlegg
> dette, men vi tar det ikke nå». Ingenting er endret i appen.

## Slik er det i dag
- «Flytt til ny telefon» (v1.0.401, [serverdel-videre.md](serverdel-videre.md) del H) mellomlagrer den
  krypterte kopien i R2-bøtta `karmoy-fiskeapp-overforing` (bindingen `OVERFORING` i `wrangler.jsonc`).
- Bøtta ble laget med Claudes Cloudflare-verktøy, som bare tar et navn. Cloudflare la den i
  Nord-Amerika (ENAM) uten jurisdiksjon.
- Innholdet er kryptert på telefonen, serveren kan ikke lese det, og det slettes etter høyst 24 timer.

## Hva som må til
Kilde: Cloudflares dokumentasjon om [data location](https://developers.cloudflare.com/r2/reference/data-location/),
lest 2026-12-21. Jurisdiksjon kan ikke endres på en bøtte som finnes, så det må lages en ny. Med
EU-jurisdiksjon garanterer Cloudflare at innholdet lagres i EU. Et «location hint» (f.eks. `weur`) er
bare et ønske og gir ingen garanti.

1. **Eieren** lager bøtta i Cloudflare-dashbordet: R2 Object Storage → Create bucket → navn
   `karmoy-fiskeapp-overforing-eu` → Location → «Specify jurisdiction» → European Union (EU).
   Claude kan ikke gjøre dette: verktøyet kan ikke velge sted, og wrangler i Claudes miljø er ikke
   logget inn.
2. **Claude** endrer bindingen i `wrangler.jsonc` til
   `{ "binding": "OVERFORING", "bucket_name": "karmoy-fiskeapp-overforing-eu", "jurisdiction": "eu" }`.
   Koden i `worker/overforing.js` er uendret.
3. Samme pull request: «© Kilder» i `public/index.html` («lagret i EU»), API-tabellen i `DESIGN.md`,
   del H i `serverdel-videre.md` og CHANGELOG.
4. **Rekkefølge:** bøtta må finnes før pull requesten slås sammen, ellers feiler publiseringen av `main`.
5. Etter publisering: prøv PUT, GET og DELETE mot `/api/overforing/<id>` live, og én overføring i appen.
6. Den gamle bøtta er tom når ingen overføring pågår (kopier lever høyst 24 timer). Eieren sletter
   den i dashbordet, eller ber Claude gjøre det.

## Ikke kjent
- Om en overføring som er startet rett før byttet, går tapt: den ligger i den gamle bøtta, og den nye
  telefonen finner den ikke. Da må den gamle telefonen sende på nytt. Loggen på den gamle telefonen
  røres ikke.
- D1-databasen (delte arter, turer, toppliste) er ikke med i denne planen. Hvor den ligger, er ikke
  sjekket.
