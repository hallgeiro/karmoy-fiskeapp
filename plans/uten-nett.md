# Mer lagret for bruk uten nett

> **Status: PLANLAGT – 2026-12-16.** Eieren ba om en plan. Trinn 1 kan gjøres nå; trinn 2
> (nedlasting av detaljkart) venter på tillatelse fra Kartverket. Ikke startet i kode.

## Mål
Kartet skal virke ute ved vannene uten dekning, også i områder du ikke har sett på kartet før.

## Slik er det i dag
Appen har allerede en lokal database (SQLite i nettleseren, OPFS):
- Vann (fra `seed.sql`), fangster, erfaringer, bilder og mål: lagret lokalt.
- Kartverkets kart: de siste **800** kartrutene du har **sett på** (service workeren, `MAX_TILES`).
- Værvarsel: siste varsel (localStorage). Sol og måne regnes ut uten nett.
- Krever nett og skal fortsatt gjøre det: flyfoto og 3D (Esri tillater ikke lagring), veien til
  vannet (Esri routing, ruter skal ikke lagres), nattlys (NASA).

## Hva Kartverket tillater (sjekket 2026-12-16)
Fra [Kartverkets vilkår for bruk](https://www.kartverket.no/api-og-data/vilkar-for-bruk):
- Kartene er CC BY 4.0 (kreditering «© Kartverket», som appen gjør).
- **Men:** «WMS- og cache-tenestene viser på eit visst zoom-nivå (nivå 12-20) data henta frå
  Geovekst-samarbeidet som Kartverket ikkje har rettane til eller alle rettar til åleine. Dette er
  data som kan brukast som dei er i ulike tenester på same premiss som for øvrige data. Det må
  imidlertid innhentast særskild løyve frå rettshavarane dersom dataa skal kopierast eller brukast
  på annan måte. Send ein e-post til Kartverket (post@kartverket.no), så hjelper vi deg.»
- Altså: å vise kartet og hurtigbufre det du ser på, er vanlig bruk. Å laste ned zoom 12 og
  innover **på forhånd** er kopiering og krever tillatelse. Zoom 11 og grovere er fritt (CC BY).

## Størrelse (målt på ekte kartruter 2026-12-16)
Hele Karmøy-området (samme utsnitt som `KARMOY_BOUNDS` i `app.js`, inkludert sjø):

| Ned til zoom | Ruter | Ca. størrelse |
|---|---|---|
| 11 | 23 | 2 MB |
| 13 | 221 | 14 MB |
| 14 | 765 | 45 MB |
| 15 | 2 844 | 170 MB |
| 16 | 10 969 | 440 MB |

Bare rundt de 135 vannene (1 km radius), i tillegg:

| Zoom | Ruter | Ca. størrelse |
|---|---|---|
| 15 | 624 | 38 MB |
| 16 | 2 275 | 75 MB |

Forslag til pakke: **hele Karmøy til zoom 14 (ca. 45 MB) + zoom 15–16 rundt vannene (ca. 115 MB)**,
til sammen ca. 160 MB.

## Plan

### Trinn 1 – kan gjøres nå (uten tillatelse)
1. **Flere lagrede kartruter:** øk `MAX_TILES` fra 800 til f.eks. 3 000 (det du har sett på, ca.
   100–150 MB). Dette er vanlig hurtigbuffer, ikke forhåndsnedlasting.
2. **Oversiktskart uten nett:** last ned zoom 9–11 for hele Karmøy (23 ruter, ca. 2 MB, fritt etter
   CC BY), så du alltid har et grovt kart.
3. **Be om varig lagring:** `navigator.storage.persist()`, så nettleseren ikke rydder bort kartet
   og loggen ved lite plass. Vis lagringsbruk (`navigator.storage.estimate()`) under «© Kilder» eller
   i «Min logg».
4. Melding i kartet når du er uten nett og ser et område som ikke er lagret.

### Trinn 2 – etter tillatelse fra Kartverket
1. Knapp **«Last ned kart for bruk uten nett»** (i «Min logg» eller «Regler & kort») med valg:
   - «Hele Karmøy, oversikt» (til zoom 14, ca. 45 MB)
   - «Detaljer rundt vannene» (zoom 15–16, ca. 115 MB)
   - Eventuelt «Bare vann jeg har fisket i / valgt».
2. Viser størrelse før start, fremdrift, pause/fortsett, og anbefaler Wi-Fi.
3. Høflig mot Kartverket: høyst 4 samtidige forespørsler og en liten pause mellom.
4. Egen hurtigbuffer (`kart-nedlastet-v1`) som ikke ryddes av `MAX_TILES`.
5. «Oppdater» og «Slett nedlastet kart»; påminnelse om å oppdatere etter noen måneder.
6. Kreditering som i dag («© Kartverket»). Tekst i «© Kilder» om nedlastingen og tillatelsen.

### Ikke med
- Flyfoto og 3D uten nett: Esri tillater ikke lagring. Høydedata alene gir lite nytte.
- Veien til vannet uten nett: Esri routing, ruter skal ikke lagres.
- Database på server (Cloudflare D1): bare aktuelt for deling mellom brukere; krever innlogging.

## Usikkert
- Hvor mye iPhone (Safari, app på hjemskjermen) lar appen lagre. Må måles med
  `navigator.storage.estimate()` på eierens telefon før trinn 2.
- Kartverkets svar: om tillatelsen gjelder hele Karmøy, med vilkår (f.eks. antall ruter eller
  oppdatering).

## Utkast til e-post til Kartverket (eieren sender)
> Til: post@kartverket.no
> Emne: Tillatelse til å lagre kartruter fra cache.kartverket.no for bruk uten nett
>
> Hei,
>
> Jeg har laget en gratis, ikke-kommersiell nettapp for ferskvannsfiske i Karmøy kommune,
> «Karmøy Fiskevann» (https://karmoyfiske.hallgeirolsen.com). Appen viser Kartverkets topografiske
> kart fra cache.kartverket.no (WMTS, webmercator) med kreditering «© Kartverket».
>
> Ved fiskevannene er det ofte dårlig dekning. Jeg ønsker derfor at brukeren selv skal kunne laste
> ned kartruter for Karmøy til telefonen sin for bruk uten nett. Rutene lagres bare i brukerens
> nettleser på telefonen, ikke på noen server, og deles ikke videre. Omfanget er:
> - hele Karmøy kommune ned til zoom 14 (ca. 800 ruter, ca. 45 MB), og
> - zoom 15–16 innenfor 1 km fra kommunens 135 fiskevann (ca. 2 900 ruter, ca. 115 MB).
> Nedlastingen skjer bare når brukeren ber om det, med høyst 4 samtidige forespørsler.
>
> Vilkårene deres sier at data på zoom 12–20 kommer fra Geovekst-samarbeidet, og at det trengs
> særskilt tillatelse for kopiering. Kan dere gi tillatelse til dette, eventuelt med vilkår?
>
> Vennlig hilsen
> [navnet ditt]
