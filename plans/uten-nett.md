# Mer lagret for bruk uten nett

> **Status: FORSLAG – 2026-12-16.** Eieren spurte om en databaseløsning med lokal lagring av alt
> som hentes i dag. Ikke startet.

## Slik er det i dag
Appen har allerede en lokal database (SQLite i nettleseren, OPFS):
- Vann (fra `seed.sql`), fangster, erfaringer, bilder og mål: lagret lokalt.
- Kartverkets kart: de siste 800 kartrutene du har sett (service workeren).
- Værvarsel: siste varsel (localStorage). Sol og måne regnes ut uten nett.
- Flyfoto fra Esri: **ikke lagret, og skal ikke lagres** (Esris vilkår).
- Høydedata til 3D: ikke lagret.

## Forslag
1. **«Last ned Karmøy for bruk uten nett»:** hent alle Kartverket-kartruter for kommunen opp til
   en valgt zoom på forhånd. Sjekk først Kartverkets vilkår for nedlasting av mange ruter
   (cache.kartverket.no), og regn ut størrelsen.
2. **Høydedata for 3D:** de åpne Terrain Tiles kan trolig lagres (Kartverket CC BY 4.0 over
   Karmøy). Flyfotoet i 3D krever nett uansett, så nytten er begrenset.
3. **Server-database (Cloudflare D1)** trengs bare for deling mellom brukere (topplister, venner).
   Krever innlogging og at brukerdata forlater telefonen. Ikke anbefalt uten et konkret behov.
