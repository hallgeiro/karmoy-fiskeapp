# Tur og Fisk – design og valg

Tur og Fisk (før: Karmøy Fiskevann) er en kart-app for ferskvannsfiske og turer på Haugalandet.
Brukeren velger kommune, se «Flere kommuner» rett under. Resten av dokumentet er skrevet med Karmøy
som eksempel.

**Flere kommuner (v1.0.555).** `public/kommuner.js` har det som er felles: appens navn og adresse,
lista over kommunene (id, navn, kommunenummer, `klar`, værpunkt) og serverens områder for hele
Haugalandet. `public/kommuner/<id>.js` har alt som gjelder én kommune, og er bare data. Resten av
koden importerer fra `public/kommune.js`, som leser valget og laster den ene kommunefila
(`await import`). Valget ligger i `localStorage["kommune"]`; database-workeren får det gjennom
navnet sitt (`kommune:<id>`), og skriptene gjennom `--kommune <id>` eller `KOMMUNE`. Uten valg er
det Karmøy, så de som brukte appen fra før, merker ingen forskjell. Datafilene ligger i
`public/data/<id>/`, og bare mappa til den valgte kommunen hentes. Bytte av kommune lagrer valget
og laster appen på nytt; da tømmes `ferskvann` og fylles med den nye kommunens vann (`meta`:
`data_kommune`). Loggen, erfaringene og bildene er felles for alle kommunene og røres ikke.
Kommuner uten fiskekortsoner har `SONEMERKING = false` og egne tekster i `TEKST`; statusen `fritt`
(blå) brukes der kommunen har sagt at fisket er fritt (`STANDARD_STATUS`). Service workeren
forhåndslagrer ikke kommunedataene; de lagres første gang de hentes, så appen virker uten nett for
kommunen som sist var valgt.

Karmøy-delen: en kart-app for ferskvannsfiske i Karmøy kommune. Den viser hvilke vann
man kan fiske i (og hvor man kjøper fiskekort), hvilke vann det er forbudt å fiske i, og
hvilke vann der grunneier må spørres. I tillegg har den en personlig fiskedagbok med
fangster, bilder og erfaringer.

Live: <https://turogfisk.no> (den gamle adressen <https://karmoyfiske.hallgeirolsen.com> sender videre dit)
Sette opp appen for en annen kommune: [docs/ny-kommune.md](docs/ny-kommune.md).
Endringer: se [CHANGELOG.md](CHANGELOG.md). Planlagte forbedringer: [plans/](plans/README.md).

---

## 1. Hovedprinsipper

| Prinsipp | Hva det betyr i praksis |
|---|---|
| **Alt kjører i nettleseren** | Kart, vanndata og loggen er i nettleseren. Serverdelen (`worker/index.js`, siden v1.0.306) tar bare imot det brukeren selv velger å dele: arter, turer og tips om fiskeplasser, som eieren godkjenner. |
| **Fungerer offline** | Appen, vanndataene, fangstloggen og kartflisene du har sett, ligger lokalt. Viktig ute ved vannene der dekningen er dårlig. |
| **Brukerens data er brukerens** | Fangster, bilder og erfaringer ligger bare på brukerens enhet. Bare det brukeren krysser av for å dele (art, sted, dag og vekt i vann; eller en tur) sendes. Backup er en zip-fil brukeren selv laster ned. |
| **Tydelig skille mellom offisielt og eget** | Status fra kommunen (grønn/rød) skilles klart fra brukerens egne merkinger (stiplet grønn), fra ukjent (gul) og fra det andre brukere har meldt (lilla prikket merke «Meldt av brukere», oransje prikket for turer). |
| **Ingen gjetting** | Der kildene ikke sier noe, sier appen det («Arter ikke registrert», «Kommunen oppgir ikke hvilket grunneierlag …»). |
| **Kilder vises** | Alle data har kilde og lisens, samlet under «© Kilder». |

---

## 2. Arkitektur

```
Nettleser – kartet (index.html)
├── app.js                 Oppstart, Leaflet-kartet, vannene, filtrene, infoboksen for vann og sjøplass, panelene
├── turkart.js             Turene i kartet: turlista, åpne en tur, dine egne og delte turer
├── egentur.js             «Lag egen tur» i kartet (flyten i gatur.js), egne navn på punkter (egne_steder)
├── toppkart.js            Toppene i kartet, infoboksen for en topp og «Jeg har vært her»
├── flytt.js               Knappene for backup, gjenoppretting og «Flytt til ny telefon» (dialogen)
├── infoboks.js            HTML for infoboksen til et vann og en sjøplass
├── tegnforklaring.js      Fiskepanelet (fiskeikonet): valgene, filtrene og artsmenyen
├── vannliste.js           Vannlista (fra fiskepanelet): vannene i nedtrekk etter landsdel eller fiskerett, med søk
├── toppliste.js           Topplista (fra turlista): toppene i nedtrekk, de med tur øverst, og hvilke turer som går til en topp
├── regler.js              «Regler & kort», kjøpesteder og grunneierlag
├── veivalg.js             Veien hit: rutevalg, «Annen rute», startsted (også i 3D)
├── rute.js, gangvei.js    Esri-ruter og gangvei langs stiene, utenom vann (Kartverkets kart)
├── gatur.js, stedsnavn.js Gåtur fra A til B gjennom flere punkter (også i 3D); stedsnavn ved et punkt (SSR)
├── logg.js                Fangstlogg, erfaringer, Min logg, mål og merker
├── backup.js, overforing.js  Backup og gjenoppretting (zip); kryptering og sending til ny telefon
├── merker.js, bilder.js   Statistikk og merker; bilder i OPFS
├── fisketider.js          Fisketider (huggtabell.js, astro.js, varsel.js, sesong.js)
├── sjofiske.js, tidevann.js, sjopynt.js   Sjøfiske fra land (tillegg)
├── turer.js               Turlista og turene fra Kartverket; bare valgt tur vises (kart og 3D)
├── deling.js              Deling med andre: artsmeldinger (kø uten nett), godkjente arter og turer
├── godkjenn.html, godkjenn.js  Eierens godkjenningsside (egen side, nøkkelen ADMIN_NOKKEL)
├── friluft.js             Friluftsområder fra Friluftsrådet Vest (tillegg i kommunene med FRILUFT_SIDE)
├── skalldyr.js            Krabbe og hummer: områder, hummerfredning og regler (tillegg i alle kommunene)
├── samme-sted.js          Vann og topper som står to ganger hos Kartverket: hvilken oppføring som er beholdt
├── topper.js              Topper og topptelling (tillegg, også i 3D; besøk i tabellen toppbesok)
├── ringer.js, vaksted.js  Vak i vannet: tegningen av ringene, og steder der de får plass uten å gå på land
├── vannkart.js            Vann lest fra Kartverkets kart
├── flyfotolag.js          Flyfotolaget i kartet med farget vannflate (vannflate.js)
├── flisarbeid.js, flisarbeider.js, flisoppgaver.js  Regnearbeidet med kartbildene (vannfarge, høyder, nattlys, stier) i en egen worker, så kartet går jevnt (kart og 3D)
├── jevnzoom.js            Jevn zoom i Leaflet-kartet med hjul, styreflate og to fingre (kartet lander på hele nivåer, der skriften er skarp)
├── stilag.js              De stiplede stiene i Kartverkets kart som eget lag over flyfotoet (kart og 3D), og nærmeste sti til et trykk
├── kommuner.js            Felles: appens navn og adresse, lista over kommunene, serverens områder
├── kommuner/<id>.js       Alt som gjelder én kommune: navn, område, soner, kjøpesteder, lenker, tekster
├── kommune.js             Laster den valgte kommunen og gir den videre (leses også av worker/ og scripts/)
├── kommunepunkt.js        Hvilken kommune et punkt ligger i (Kartverkets kommuneinfo), til forslaget i kommunevalget
├── sok.js                 Søk etter vann og topper i alle kommunene; registrene (/data/<id>/sok.json) hentes først når brukeren søker
├── flyttet.js             Den gamle adressen sender videre til den nye, med vann og kommune
├── kommunevalg.js         Kommuneknappen i tittelen, lista over kommuner og tekstene som følger kommunen
├── arter.js               Fisketegningene (inline SVG) og riggen til tegnefilmene (tegningen delt i ledd som kan bølge)
├── artfilm.js             Avspilleren til tegnefilmene: én felles løkke setter stillingen på fiskene, med etterslep i finner og hale; trykk spiller igjen
├── artfilmer.js           Filmene: hver er en funksjon av tiden som gir en stilling, med to slutter per art og en rundtur alle kan få, og miljøet rundt fisken
├── felles.js, nokler.js   Det kartet og 3D deler (esc, statusnavn, kartområdet); offentlige nøkler (Esri)
├── sidezoom.js            Hindrer at hele siden zoomes med to fingre i Safari
├── plasstips.js           Tips om sjøfiskeplasser fra brukerne: skjemaet, innsendingen og de godkjente tipsene som sjøplasser
├── lister.js              Artene som kan logges og deles, varseltypene og rettingsfeltene: ett sted for appen, godkjenningssiden og worker/
├── feilfanger.js          Feil ingen kode tok seg av: melding til brukeren og anonym telling (også i 3D)
├── db-start.js            Starter db-worker.js med en gang siden lastes (før modulene); db.js tar over
├── db.js  ──postMessage──▶ db-worker.js
│                            ├── skjema.js  Brukerens tabeller som nummererte endringer
│                            └── SQLite WASM (OPFS)  ← /data/<kommune>/seed.sql (vann)
├── sw.js                  Service worker (offline); /data/sjofiske.json, /data/turer.json, /data/topper.json
├── 404.html, _headers     Siden for adresser som ikke finnes; svarhodene (COOP/COEP, reglene for /godkjenn)
└── versjon.json           Versjon/dato, skrives ved publisering

Nettleser – 3D (3d.html, krever nett)
├── 3d.js                  Oppstart, MapLibre-kartet og stilen, valgt vann, hopp mellom vann, topper og turen, og dine fangster
├── 3d-felles.js           Tilstanden delene deler (`tilstand`), felles konstanter, meldingen øverst
├── 3d-vann.js             Vannene fra databasen på enheten, med brukerens egne soner (rene funksjoner)
├── 3d-himmel.js           Sol, himmel, skygger, vær og regn for klokkeslettet i panelet
├── 3d-fliser.js           Protokollene for nattlys, flyfoto og høyder
├── 3d-ringer.js           Fiskevak, solglitter og måker
├── 3d-fly.js              Veien til vannet, «Fly veien», «Fly rundt», «Spill av dagen», farten og kameraavstanden («Høyt / Nært»)
├── 3d-turer.js            Gåtur, turforslag, merkede turer og topper
├── 3d-navn.js             Navnelappene (vann, sjøplasser, topper) rundt det som vises og langs «Fly veien»
├── flismaate.js           Hvor kartbildene regnes ut: i workeren (`flisarbeid.js`), eller der målingen vil
├── 3d-maling.js           Måling av hakking i 3D på enheten (`?maling=1`), med `maaltall.js`
├── flislast.js            Kartbildene langs veien hentes foran kameraet i «Fly veien» (bare i minnet)
├── 3d-lys.js              Lys, skygger, sol- og værtekst og regn (rene beregninger)
├── vannflate.js           Farget vannflate i flyfotoet (3D og kartet): blått, grunt mot land, bølger
└── terreng.js, nattlys.js Rettede høydefliser og nattlys

Cloudflare Worker (worker/index.js, bare /api/* og /fliser/*)
├── worker/index.js         Alle /api/-adressene: deling, godkjenning, varsler, rettinger, tips om fiskeplasser, toppliste, telling
├── worker/skjema.js        Tabellene i D1 som nummererte endringer
├── worker/prove.js         «Ting å prøve»: lista over det eieren ikke har bekreftet, og svarene
├── worker/vaer.js          Værvarsel og flo og fjære hentet én gang og mellomlagret (/api/vaer, /api/tidevann)
├── worker/overforing.js    «Flytt til ny telefon»: kryptert kopi i R2 i høyst 24 timer (/api/overforing)
├── worker/fliser.js        Kartbilder mellomlagret i Cloudflare (/fliser/)
├── D1 karmoy-fiskevann-db  Artsmeldinger, arter per sted, turer, varsler, rettinger, tips om fiskeplasser, toppliste, telling, fartsgrense (ingen IP lagres)
└── R2 karmoy-fiskeapp-overforing  Krypterte kopier til «Flytt til ny telefon»

Byggeverktøy (kjøres av utvikler)
├── scripts/hent-vann.mjs     Vann + arter, kobler mot kommunens lister → public/data/<kommune>/seed.sql (vannlistene: scripts/kommuner/<id>.mjs)
├── scripts/lag-sok.mjs       Søkeregisteret per kommune (navn og id fra seed.sql og topper.json) → public/data/<kommune>/sok.json
├── scripts/hent-sjofiske.py  Sjøfiskeplassene fra kommunens kart (PDF) → public/data/karmoy/sjofiske.json
├── scripts/hent-turer.mjs    Turstier fra Kartverkets turrutebase → public/data/<kommune>/turer.json
├── scripts/regn-turforslag.mjs  Turforslag: stedsnavn (SSR) + gangvei i Chromium → public/data/<kommune>/turforslag.json
├── scripts/stirute.mjs   Gangveien for turforslagene, midt på stiene i Kartverkets kart
├── scripts/hent-kommuneturer.py  Kommunens turer: fakta fra nettsiden, traseen lest ut av kommunens turkart (WMS-bilder) → public/data/vindafjord/kommuneturer.json
├── scripts/hent-friluft.mjs  Friluftsområdene fra områdesidene på frivest.no → public/data/<kommune>/friluft.json
├── scripts/hent-topper.mjs   Topper fra SSR, høyde fra Kartverkets terrengmodell → public/data/<kommune>/topper.json
├── scripts/vendor-sqlite.mjs, vendor-maplibre.mjs  Kopierer SQLite WASM og MapLibre til public/vendor
├── scripts/statisk-server.mjs  Lokal server for nettlesertestene
└── scripts/versjon.mjs       Skriver public/versjon.json
```

### Serverdelen: bare for det som deles (siden v1.0.306)
Første versjon hadde en Cloudflare Worker med Hono-API og en D1-database. Den ble erstattet
fordi appen skulle virke helt uten nett og fordi brukerdata (fangster, bilder) ikke skal ligge
på en server. Eieren ville 2026-12-21 at arter og turer brukerne finner, skal kunne vises for
alle, så en liten Worker er tilbake, men bare for det brukeren selv velger å dele:

| Adresse | Hva |
|---|---|
| `POST /api/art` | Art, sted (id og navn), dag, `ny` og `vekt_gram` når fisken er veid i et vann (ikke på sjøplasser). Avkrysning i loggskjemaet, av som standard. Kjente arter blir fangstrapport med en gang; nye går også til godkjenning. Kø på telefonen uten nett (`deling.js`). |
| `GET /api/arter` | Godkjente arter per sted med antall meldinger og siste dag, og `vekt`: sum og antall av de veide fangstene per sted og art, til snittet i infoboksen (`snittvekt.js`). Telefonen husker hvilke fangster den selv har delt (`fangster.delt_vekt_gram`), så de ikke telles to ganger. Kopi i `localStorage`. |
| `GET /api/naa` | Fangstrapporter siste 7 dager per sted og art (ikke avviste arter; appen viser bare kjente eller godkjente arter) og varsler som gjelder. Mellomlagres 60 s. |
| `POST /api/varsel` | Varsel om forhold: is (7 d), høy vannstand (3 d), stengt sti (3 d), full parkering (1 d), annet hinder (3 d). Faste valg, vises med en gang (eieren 2026-12-21); samme varsel teller opp og forlenges. |
| `POST /api/retting`, `GET /api/rettinger` | Feil eller mangel ved et sted: felt (navn, arter, adkomst, sone, annet) og fritekst ≤ 500 tegn uten HTML, 5 per IP per døgn. Godkjennes av eieren; vises i boksen «Rettet av brukere» ved siden av kildens tekst. Kopi i `localStorage`. |
| `POST /api/plasstips`, `GET /api/plasstips` | Tips om en sjøfiskeplass som mangler (eieren 2026-12-22): kommunen appen er stilt på, navn ≤ 60 tegn, fritekst ≤ 500 tegn uten HTML og punktet brukeren trykket på i kartet (avrundet til om lag 1 m, ikke brukerens posisjon), 5 per IP per døgn. Samme navn innen om lag 30 m blir ett tips. Eieren kan rette navnet og teksten før godkjenning; fra eierens enhet godkjennes tipset med en gang. Godkjente tips legges etter kommunens sjøplasser i `lastSjøplasser()` med id `tips-<nr>` og `tips: true` (lilla merke, «Tips fra en bruker»), så flo og fjære, veien, 3D, logging og deling virker som for andre sjøplasser. Kopi i `localStorage` (`fellesPlasstips`). |
| `POST /api/tur`, `GET /api/turer` | En tur fra «Mine turer»: navn, punktenes navn og posisjon, linja, km. Fra eierens enhet (nøkkelen fra godkjenningssiden ligger i `localStorage`) sendes alle egne turer automatisk og godkjennes med en gang; samme navn og linje blir ikke to turer (eieren 2026-12-21). |
| `POST /api/toppliste`, `GET /api/toppliste` | Felles toppliste: kallenavn (2–20 tegn, unikt) og antall topper, ikke hvilke. Enheten lager en tilfeldig kode (`localStorage`, `topplisteMeg`); serveren lagrer bare en enveis-hash av den og kjenner raden igjen på den. Nytt eller endret kallenavn godkjennes av eieren (fritekst); nytt antall gjelder med en gang. `fjern: true` sletter raden. 30 per IP per døgn. |
| `GET /api/vaer`, `GET /api/tidevann?lat=…&lon=…` | Værvarselet (Open-Meteo, ett punkt midt på Karmøy) og flo og fjære (Kartverket, posisjon avrundet til to desimaler, bare Karmøy), hentet av Workeren og lagt i Cloudflares hurtigbuffer i 15 min og 6 timer (`worker/vaer.js`, uten D1). Svarene sendes videre uendret. Appen går rett til kilden når serveren ikke svarer. |
| `GET /api/vaer?lat=…&lon=…`, `GET /api/farevarsel?lat=…&lon=…` | Varselet for ett sted (Open-Meteo, med vindkast) i 15 min, og farevarslene som gjelder der (Meteorologisk institutt, MetAlerts 2.0) i 5 min; posisjon avrundet til to desimaler. Kallet til Meteorologisk institutt sier hvem appen er (`User-Agent`), som vilkårene deres krever. Svarer ikke serveren, hentes været rett fra Open-Meteo, mens appen sier at farevarslene ikke kunne sjekkes. |
| `PUT`, `GET`, `DELETE /api/overforing/<id>` | Flytt til ny telefon (`worker/overforing.js`, `public/overforing.js`): backup-zipen krypteres på telefonen med AES-GCM, nøkkelen er PBKDF2 (310 000 runder) av en tilfeldig kode på tolv tegn som bare vises på skjermen. `id` er en hash av koden, så serveren ser verken kode eller innhold. Ligger i R2-bøtta `karmoy-fiskeapp-overforing` (bindingen `OVERFORING`) i høyst 24 timer; slettes når den nye telefonen har gjenopprettet, og utløpte ryddes ved neste opplasting. Opplastingen går som en strøm rett til R2 (leses ikke inn i Workerens minne). Høyst 95 MB, 5 per IP per døgn, 200 samtidig. |
| `POST /api/telling` | Telling av bruk: `start`, `vann`, `sjo`, `tur` eller `3d`, med stedets eller turens id, og `feil` med navnet på fila feilen kom fra (`public/feilfanger.js`: feil ingen kode tok seg av gir en kort melding til brukeren og telles; nettfeil og støy fra nettleseren hoppes over). Ingen id for personen, ingen IP eller informasjonskapsler; ikke når nettleseren har «Do Not Track» eller «Global Privacy Control» på. 300 per IP per døgn, slettes etter 400 dager. |
| `GET /api/admin/statistikk` | Telling per dag siste 30 dager, de mest åpnede stedene og feil per fil, bare for eieren (nøkkel). |
| `POST /api/admin/slett-tur` | Eieren slettet en egen tur i appen: den delte kopien (samme navn og linje) slettes. Uten nett ligger slettingen i kø i `localStorage` (`eierSlettedeTurer`). |
| `GET /api/admin/venter`, `POST /api/admin/vurder` | Eierens godkjenningsside `godkjenn.html`, med nøkkelen `ADMIN_NOKKEL` (Bearer). |
| `GET /api/admin/prove`, `POST /api/admin/prove` | «Ting å prøve» på godkjenningssiden: lista i `worker/prove.js` med svarene «Virker» og «Feil» (tabellen `prove_svar`), bare for eieren (nøkkel). |
| `GET /api/admin/venter-antall` | `{ antall, maks }`: tallet på knappen i kartet hos eieren (`hentVenterAntall` i `deling.js`). En nøkkel serveren avviser, prøves ikke igjen fra appen, siden feil nøkler telles (20 per døgn). |

- **Godkjenning:** en art godkjennes per sted én gang (tabellen `stedsarter`); nye meldinger av
  samme art der teller bare med. Turer godkjennes én og én. Avviste vises aldri; «Skjul igjen»
  sender saken tilbake til «venter».
- **Mot søppel:** fast artsliste (samme som loggskjemaet), sted-id må ha riktig form, navn ≤ 60 tegn
  uten HTML, turer innenfor Karmøy (≤ 40 punkter, ≤ 8000 linjepunkter, ≤ 100 km), POST bare fra
  appens egen side, 30 arter og 5 turer per IP per døgn, og stopp ved 300 som venter.
- **Eierens nøkkel:** 20 forsøk med feil nøkkel per IP per døgn (telles i `teller` som resten av
  fartsgrensene); deretter svarer `/api/admin/*` 429 derfra til neste dag, også med riktig nøkkel.
  `/godkjenn` har Content-Security-Policy (bare egne skript og kall), `X-Frame-Options: DENY` og
  `Referrer-Policy: no-referrer` i `public/_headers`. Cloudflare sender `/godkjenn.html` videre til
  `/godkjenn`, så reglene står for begge.
- **Personvern:** ingen kontoer eller navn. Fartsgrensen teller på en hash av IP, dag og nøkkelen,
  og tellingen slettes etter to dager. Bildene, vekt, mål, notater og GPS-punktet fra loggen sendes aldri.
- **Drift:** tabellene lages av Workeren selv (de nummererte endringene i `worker/skjema.js`), så
  Workers Builds publiserer som før uten migreringssteg. D1-databasen er den gamle `karmoy-fiskevann-db`.
  Bare `/api/*` og `/fliser/*` går til Workeren (`run_worker_first`); alt annet er statiske filer som før.
- **Tester:** `test/worker.spec.mjs` kjører Workeren mot en liten D1-etterligning på `node:sqlite`.
  Lokalt: `npm run dev` gir en lokal D1; nøkkelen settes i `.dev.vars` (`ADMIN_NOKKEL="…"`).

### SQLite i nettleseren (OPFS)
- `@sqlite.org/sqlite-wasm` kjører i en egen Web Worker (`db-worker.js`) og lagrer i
  nettleserens Origin Private File System (OPFS).
- **Endringer av tabellene er nummererte** (`public/skjema.js` på enheten, `worker/skjema.js` i D1).
  Appen kjører de endringene databasen mangler ved oppstart, én transaksjon per endring, og husker
  nummeret i `PRAGMA user_version` (enheten) eller tabellen `skjemaversjon` (D1). Endring 1 er
  tabellene slik de var 2026-12-21. En publisert endring røres aldri; `test/skjema.spec.mjs` vokter
  det med fingeravtrykk.
- Lagring i prioritert rekkefølge: `opfs` → `opfs-sahpool` → minne (f.eks. privat vindu).
- `opfs` krever SharedArrayBuffer, og dermed headerne i `public/_headers`:
  `Cross-Origin-Opener-Policy: same-origin` og `Cross-Origin-Embedder-Policy: require-corp`.
- Kartverkets kartfliser lastes med `crossOrigin`, siden Kartverket sender CORS-header (kreves av COEP).
- Ingen byggesteg: bibliotekene (Leaflet, SQLite WASM, JSZip) ligger kopiert i `public/vendor/`.

### Tabeller
| Tabell | Innhold | Hvem skriver |
|---|---|---|
| `ferskvann` | Vann og tjern med status, sone, arter, salg, advarsel, adkomst | `seed.sql` (erstattes ved hver ny versjon) |
| `fangster` | Brukerens fangster (art, vekt, lengde, redskap, vær, GPS, bilde, notat) | Brukeren |
| `erfaringer` | Tips per vann (tittel, tekst, vindretning, bilde) | Brukeren |
| `egne_soner` | Brukerens egen merking «dette vannet hører til sone X» | Brukeren |
| `toppbesok` | Topper brukeren har vært på (topptellingen) | Brukeren |
| `egne_turer` | Gåturer brukeren har lagret med navn (punkter og gangvei som JSON, km); vises i turlista | Brukeren |
| `egne_steder` | Navn brukeren har gitt punkter i «Lag egen tur» (navn, lng, lat); nye turer som starter der eller går innom, får navnet | Brukeren |
| `meta` | Dataversjon, sist endret, sist backup | Appen |

**Beskyttelse av brukerdata:** `seed.sql` dropper og lager bare `ferskvann` på nytt.
Workeren nekter å kjøre en `seed.sql` som nevner brukertabellene, og en feilet import
rulles tilbake slik at forrige vanndata beholdes og appen fortsatt virker.

### Bilder
- Komprimeres i nettleseren med canvas: maks 1200 px bredde, JPEG 80 % (typisk 150–250 kB).
- Lagres som egne filer i OPFS-mappa `/bilder`; databasen lagrer bare filnavnet.
- Skrives av workeren med `createSyncAccessHandle` (virker også i Safari).
- `<input type="file" accept="image/*">` uten `capture`, så mobilen tilbyr både kamera og galleri.

### Kartbilder via Workeren (siden v1.0.362)
`GET /fliser/<kilde>/<z>/<x>/<y>.png` (`worker/fliser.js`) henter kartbildet fra kilden første gang og
lagrer det i Cloudflares hurtigbuffer (`caches.default`, per datasenter), og svarer med
`Cache-Control: max-age` så telefonen beholder det like lenge. Eieren spurte 2026-12-21 om vi burde
lage vårt eget kart; vanndata, sjøplasser, turer, topper og turforslag var allerede egne filer, så
gevinsten lå i kartbildene. Målt 2026-12-21: NASA og kommunens stikart ber nettleseren om aldri å
lagre bildene, høydedataene ligger i USA, og stikartet tegnes på nytt for hvert bilde (ca. 0,7 s).

| Kilde | Levetid | Merknad |
|---|---|---|
| `topo` – Kartverkets topografiske kart | 30 døgn | Kartverket selv sier 4 døgn; kartet endres sjelden |
| `terreng` – Terrain Tiles (AWS) | 365 døgn | Endres ikke |
| `nattlys` – NASA GIBS VIIRS | 365 døgn | Ferdig bilde fra 2016; maks zoom 8 |
| `turstier` – kommunens WMS | 30 døgn | Workeren lager WMS-adressen fra z/x/y |

- **Ikke Esri:** flyfotoet hentes fortsatt rett fra Esri og lagres ikke, verken i Cloudflare eller på
  telefonen; vi har ikke funnet at vilkårene tillater det. Frie flyfoto (Sentinel-2 cloudless) er
  10 m per piksel, for grovt; Norge i bilder er bare for Norge digitalt-partnere (sjekket 2026-12-21).
- **Ikke en åpen mellomstasjon:** bare kjente kilder og gyldige z/x/y; bilder utenfor Karmøy med
  margin (4,0–6,8 Ø, 58,5–60,2 N) over zoom 8 sendes videre til kilden (302) uten å lagres. Bare svar
  som er bilder lagres; feil gir 502 uten lagring.
- **Kostnad:** hvert kartbilde er én Worker-forespørsel. Gratisplanen har 100 000 per døgn.
- **Tester:** `test/fliser.spec.mjs`; nettlesertestene svarer selv på `/fliser/*` (`e2e/hjelp.mjs`),
  for testserveren har ikke Workeren.

### Service worker (offline)
- App-filer: **nettet først** (ny versjon vises med en gang), lagret kopi uten nett. Svarer nettet
  ikke innen 1,5 s når appen åpnes, startes hele appen fra lagret kopi (`TREG_NETT_MS` i `sw.js`).
- Vann-data: sjekkes ved oppstart, men har appen vann fra før, ventes det høyst 3 s
  (`SEED_TIDSFRIST` i `db-worker.js`); ellers brukes de lagrede.
- Kartbilder fra `/fliser/` (kart, høyder, nattlys, stier): lagret først, maks 1500, beholdes ved
  app-oppdateringer (`tiles-v2`; `tiles-v1` med bilder rett fra Kartverket slettes). Esris flyfoto lagres ikke.
- `/data/<kommune>/seed.sql` går rett til nettet; uten nett bruker workeren data som allerede ligger i SQLite.
- Siden lastes på nytt én gang når en ny versjon tar over (ikke mens et skjema er åpent).

---

## 3. Vanndata – hvordan `seed.sql` lages

`npm run vann:hent` kjører `scripts/hent-vann.mjs`:

1. **Vann og tjern**
   - Prøver først OpenStreetMap via Overpass (gir omriss).
   - Faller tilbake til **Kartverkets stedsnavnregister (SSR)**: alle navngitte vann og tjern i
     kommune 1149, med offisielt punkt men uten omriss. Dette er kilden i dag, fordi Overpass
     ikke svarer fra byggemiljøet.
   - `--kilde osm|ssr|auto` velger kilde.
2. **Status fra kommunen** – konfigurasjonen øverst i skriptet:
   - `GODKJENTE_VANN`: de 43 fiskevannene fra kommunens fiskekart, med nummer, sone, art og adkomst.
   - `FORBUDSVANN`: 15 vann med fiskeforbud (3 vasspest, 12 uten oppgitt årsak).
   - `SALG_PER_SONE` / `UTSALG`: hvor man kjøper fiskekort.
   - Alle andre vann får status `ukjent_grunneier`.
3. **Kobling** – hver oppføring har et `punkt` (fra SSR, eller georeferert fra fiskekartet).
   Uten omriss må navnet ligne eller avstanden være under 150 m. Finnes vannet ikke, lages det
   fra konfigurasjonen. Doble SSR-oppføringer for samme vann fjernes.
4. **Arter fra GBIF** – fiskefunn fra GBIF kobles til vann når stedsnavnet nevner vannet, eller
   funnet ligger innen 250 m med god nøyaktighet, eller innen 100 m når nøyaktigheten ikke er
   oppgitt (NINA Vanndata fisk har punkt midt i vannet uten nøyaktighet). Treffer stedsnavnet, vinner
   det over et annet vann som ligger nærmere. Slås sammen med fiskekartets arter; eldste og
   nyeste år og antall funn lagres per art. `--uten-gbif` slår det av.
5. Skriver `public/data/<kommune>/seed.sql` med en versjonslinje øverst. Appen importerer bare når den endres.

### Status og farger
| Status | Farge på kartet | Betydning |
|---|---|---|
| `fiskekort` | Grønn | Godkjent fiskevann i kommunens fiskekart – kjøp fiskekort |
| `forbud_vasspest` | Rød med «!» | Fiskeforbud, vasspest påvist |
| `forbud_drikkevann` | Rød med «!» | Fiskeforbud, drikkevannskilde (ingen i dag) |
| `forbud_annet` | Rød med «!» | «Fiske ikke tillatt» i fiskekartet, uten oppgitt årsak |
| `usikkert` | Oransje med «?» | Kildene er uklare eller uenige (`USIKRE_VANN` i vannlista). Infoboksen sier hva kildene sier. Ikke et forbud |
| `ukjent_grunneier` | Gul/grå | Ikke i fiskekartet – kontakt grunneier |
| egen merking | Stiplet grønn | Brukerens egen merking, ikke bekreftet av kommunen |

Rød er reservert for forbud.

### Fiskekortsoner, grunneierlag og salg
| Sone | Grunneierlag | Kjøpesteder |
|---|---|---|
| Vest-Karmøy | Vest-Karmøy grunneierlag | Vipps 629636, MX Sport Kopervik, Basen Redskaper AS |
| Øst-Karmøy | Aust-Karmøy grunneierlag | MX Sport Kopervik, Basen Redskaper AS |
| Avaldsnes | ikke oppgitt av kommunen | MX Sport Kopervik |
| Fastlandssiden og Fosen | Fastlandssiden og Fosen grunneierlag | Salar Sportsfiske |

Sonen for hvert av de 43 vannene er lest av fiskekortgrensene i kommunens fiskekart.
Nedre Buadalsvatn (nr. 24) ligger på grensen i fiskekartet og hører til Vest-Karmøy grunneierlag (avklart av eieren 2026-12-16). Stiklevatn Nord (nr. 17)
er en del av Stiklevatnet og hører til Vest-Karmøy, mens resten av vannet er Øst-Karmøy.

---

## 4. Brukergrensesnitt

- **Kart:** Kartverkets topografiske kart (Leaflet), markører farget etter status, «Min posisjon».
- **Fisketider:** egen knapp i bunnmenyen (`fisketider.js`). Øverst står svaret: én stor linje med det beste vinduet som ikke er over (`besteNå` i `huggtabell.js`; «Best i dag», «Best resten av dagen» når dagens beste er passert, «Best i morgen» når alt er over), de andre vinduene samme dag og det beste vinduet de neste dagene. Resten ligger bak «Vis detaljer» (`<details>`, lukket til brukeren åpner det; døgnfiguren tegnes først da, fordi den måler sin egen bredde). Tabell for i dag og de to neste dagene (`ANTALL_DAGER`) + døgnfigur (SVG) for valgt dag. Stedet er fast (Karmøy, 59.27 N 5.28 Ø; konstanten `STED`), ingen stedssøk. Varselet bufres i `fisketider-varsel` (maks 3 døgn gammelt) slik at appen virker offline. Reglene (grålys −45/+65 min, skumring −65/+45, trykkperioder ≥ 1 hPa på 3 t, månens hovedperioder ±1 t, biperioder ±30 min, kaldt vann ved døgnsnitt < 5 °C → midt på dagen 11:00–14:30) ligger som navngitte konstanter øverst i `huggtabell.js`.
- **Fiskeikonet (fylt fisk, oppe til høyre i kartet, under knappen for kart og flyfoto; eieren 2026-12-22):** åpner fiskepanelet. «Ferskvannsfiske» (på som standard, `vis-ferskvann`) og «Sjøfiske fra land» (av som standard) er hvert sitt valg (eieren 2026-12-21). Kommunene med `FRILUFT_SIDE` har også «Friluftsområder» (på som standard, `vis-friluft`; eieren 2026-12-22). Statusradene ligger under ferskvannsfiske og er også filter: trykk på en rad for å skjule den. Artsmenyen viser bare artene for valgene som er på. Valgene huskes i localStorage, ikke i databasen. Her ligger også «Marker vann jeg har fisket i» og «Vis mine fangstpunkt». Turikonet åpner turlista.
- **Krabbe og hummer (v1.0.735, eieren 2026-12-23):** eget valg i fiskepanelet i alle kommunene, av som standard (`vis-skalldyr`). Kildene har områder, ikke plasser, så de tegnes som flater og kalles områder, og vinduet viser hvem som har gitt opplysningene og året. Fredningsområdene (røde, stiplet) følger alltid med og ligger over feltene; et felt som overlapper et av dem, sier det. Kommuner uten registrerte områder får en tekst om det, og appen gjetter ikke på områder ut fra dybde og bunn. Et trykk på en flate mens du peker ut et punkt i kartet (tips, startsted, egen tur), brukes til punktet (`brukTrykk` i `app.js`). Ikke med i 3D, søket, artsmenyen eller loggen.
- **Vannlista (v1.0.677, eieren 2026-12-22):** «Velg vann fra liste» i fiskepanelet åpner alle vannene i kommunen (`vannliste.js`, `#vannliste`). Gruppene er nedtrekk (`<details>`) som står lukket; én enslig gruppe står åpen. Kommuner med `LANDSDELER` (Karmøy: Vest, Øst, Nord, Fastlandet) deles etter hvor vannet ligger, med fiskeretten i linja under navnet og fiskekortvannene først; de andre grupperes etter fiskerett som i tegnforklaringen. Ordet «sone» brukes ikke i landsdelene (eieren: «ikke kall det fiskekortsone»). Grensene i `public/kommuner/karmoy.js` er appens egne (Karmsundet, en breddegrad for nord og en knekklinje mellom vest og øst); `test/vannliste.spec.mjs` krever at hvert godkjent fiskevann havner i delen som svarer til sonen i fiskekartet. Søkefeltet filtrerer på navn og art, åpner gruppene med treff og lukker dem igjen når det tømmes. Et vann som åpnes fra lista, lukkes tilbake til lista på samme sted (`åpnetFraListe`, `vannlisteRull` i `app.js`). Lista lagrer ingenting.
- **Turlista (v1.0.794, eieren 2026-12-28: «de turene med start nærmest meg [bør] komme øverst» og «en mer oversiktelig måte å vise dem på»):** henter posisjonen hver gang lista åpnes (`visTurlista` i `app.js`) og sorterer etter luftlinje til starten (`turlisteHtml` i `turer.js`). Start er første punkt i linja; Turrutebasen oppgir ikke start, så for rutene derfra brukes den nærmeste enden (`ruteEnder`), eller nærmeste punkt på en rundtur. Lista viser 10 turer til du trykker «Vis alle». Søk og valg for lengde vises når kommunen har flere enn 10 turer; lengden er den på raden, altså én vei når turen ikke er en rundtur. En tur kommunen fører under to bygder, står én gang. Uten posisjon, eller med «Nærmest meg» slått av, står turene i nedtrekk etter kilde. Posisjonen lagres ikke.
- **Topplista (v1.0.679, eieren 2026-12-22):** «Topper» øverst i turlista åpner toppene i kommunen (`toppliste.js`, `#toppliste`), med samme nedtrekk, søk og «Lukk tilbake til lista» som vannlista (`filtrerVannliste` og `åpneGrupper` er felles). Første gruppe er «Topper med tur»; så `LANDSDELER` der kommunen har det, ellers høydegrupper (over 600, 400–600, 200–400, 100–200 og under 100 moh.), høyeste først. En topp «har tur» når et turforslag har et stoppested innen 150 m, eller når en av kommunens turer har et mål med samme navn og traseen kommer innen 350 m (`turerTilTopper`); Kartverkets merkede ruter har ikke noe mål og regnes ikke med. Infoboksen for en topp viser de samme turene under «Tur hit», også når toppen åpnes fra kartet.
- **Følg meg på turen** (`public/folgmeg.js`): `watchPosition` og nærmeste punkt på linja. Du regnes som på turen
  innen 60 m (mer når posisjonen er unøyaktig), og varselet kommer først etter 15 sekunder og tre målinger
  borte, og bare når du har vært på turen, fordi GPS-en hopper. Virker ikke med skjermen av: en nettside får
  ikke posisjon i bakgrunnen, så skjermen holdes på (Wake Lock). Posisjonen lagres ikke.
- **Nødhjelp** (`public/nodhjelp.js`): «SOS» i kartet og i «Følg meg»-boksen. Nødnumre og posisjon i desimalgrader
  (WGS84) uten nett. Kystradio (120) er fra Redningsselskapets brosjyrer (2017–2019, lest 2026-12-23).
- **Vær og farevarsler på stedet** (`public/stedsvaer.js`): fire bolker på tre timer i infoboksen for turer (midten av linja) og sjøplasser.
  Farevarslene står under tittelen med nivået i ord og farge. «Ingen farevarsler» og «fikk ikke sjekket» er ulike tekster.
- **Nærmest meg** (`public/naermeg.js`): `nærmesteFørst` sorterer listene over vann, topper og turer etter luftlinje.
- **Del** (`public/del.js`): `https://turogfisk.no/?kommune=<id>#<anker>`; egne turer deles som 3D-lenke, der punktene står i lenken.
- **Lakseelver** (`public/lakseelver.js`): `LAKSEELVER` i kommunefila. `elvStatus` sier «åpen» bare i året forskriften er lest for,
  og ikke på dager der forskriften og elveeierlaget (`egenTid`) er uenige.
- **Bunnmeny:** «Min logg», «Fisketider», «Regler & kort». Fanen «Kart» (tegnforklaringen) ble fjernet i v1.0.371 da fiske fikk eget ikon (eieren 2026-12-21).
- **Infoboks for en sjøplass** (eieren 2026-12-28): samme rekkefølge som for et vann, så fiskene står like høyt: merket under navnet,
  veien, loggknappen, faner, fiskene, «Gode tider i dag», været, flo og fjære, teksten og reglene. For et forslag uten kilde står
  advarselen før fiskene. Minstemålet står under hver art og de lengre reglene rett under fiskene (`artRegelKort` og `artReglerHtml` i `sjofiske.js`). Tegnefilmene (`artfilm.js`) starter først når halve fisken er på skjermen.
- **Infoboks for et vann:** advarsel øverst ved forbud, «+ Logg fangst», faner
  «Info & fiskekort», «Erfaringer (n)», «Fangster (n)». Info-fanen viser arter med silhuetter,
  status, grunneierlag, Vipps/kjøpesteder, adkomst og knappene Norgeskart, «© Kilder» og
  Kommunens fiskekart. En liten «3D»-knapp står ved siden av stedsnavnet. «Vis veien hit» (appens
  egen vei, hovedvalget, små knapper på én linje: «Fra meg», «Fra sist», «Velg i kart», «Skjul») står rett under
  stedsnavnet med den lille lenken «Kjør hit i Google Maps» under (bilkjøring med stemmenavigasjon),
  og «Gode tider i dag» står i Info-fanen under fiskefigurene (eieren 2026-12-21).
- **Fiskesilhuetter:** egne tegninger (inline SVG) for ferskvannsartene (ørret, sjøørret, regnbueørret,
  røye, laks, gjedde, abbor, ål, karpe, karuss, suter, trepigget og nipigget stingsild) og sjøfiskene, pluss en
  generell fisk. Form, farger og øyestørrelse følger plansjen over norsk ferskvannsfisk (eieren 2026-12-18); artene som
  ikke står der, er kontrollert mot bilder og tekst i Store norske leksikon der de finnes. Ingen bilder er kopiert.
  Størrelse: gjedde og laks 100 %, middels arter 60 %, stingsild 40 %. Under hver art: nyeste år med funn i GBIF, eller «Fiskekartet».
- **Regler & kort:** barn under 16 år, de fire sonene med grunneierlag og kjøpesteder,
  smittevern (vasspest), laks og sjøørret (fiskeravgift).
- **Redigering:** hvert kort i fangstlista, erfaringslista og Min logg har ✏️ som åpner samme skjema ferdig utfylt. Bildet beholdes, byttes eller fjernes (det gamle slettes fra OPFS først etter at raden er lagret), og posisjonen kan beholdes, byttes eller fjernes.
- **Min logg:** statistikk (antall fisk, totalvekt, antall vann, største fisk per art, beste vann),
  tidslinje med bilder, backup, varig lagring.
- **Backup-påminnelse:** rødt «!» på «Min logg» når loggen er endret etter siste backup.
- **Varig lagring:** knapp som ber nettleseren om ikke å slette dataene; viser svaret.
- **Versjon:** liten tekst under tittelen, f.eks. «v1.0.24 · oppdatert 20.11.2026».
- Språk: norsk bokmål. Lyst og mørkt tema følger telefonens innstilling.
- **Utseende (v1.0.692):** fem skriftstørrelser (`--tekst-xs` til `--tekst-xl`: 13, 14, 16, 18 og 21 px) og tre hjørneradier (`--radius-s`, `-m`, `-l`: 8, 12 og 18 px, pluss `--radius-rund`) i `style.css`. Bruk variablene, ikke egne tall. Knapper har tre nivåer: fylt (hovedvalget), ramme med `--knapp-kant` (andre valg) og understreket lenke; grønt bare på «Logg fangst» og «Lagre». Alt som kan trykkes, er minst `--trykk-min` (44 px) høyt. Rødlige flater er forbeholdt fiskeforbud. Ikoner i knapper og overskrifter er strekikoner fra `public/ikoner.js` (`ikon(navn)`), ikke emoji. Alle paneler er ark nedenfra (`.sheet`) med håndtak og lukkekryss, og det som åpnes, har en tegnet vinkel. Plan: [plans/design.md](plans/design.md).

---

## 5. Kilder og lisenser

| Hva | Kilde | Lisens |
|---|---|---|
| Kartgrunnlag | [Kartverket](https://www.kartverket.no/) – topografisk kart (cache.kartverket.no, mellomlagret via `/fliser/topo`) | CC BY 4.0 |
| Vann og tjern (navn og punkt) | [Kartverkets stedsnavnregister (SSR)](https://www.kartverket.no/api-og-data/stedsnavndata), ws.geonorge.no | CC BY 4.0 |
| Omriss av vann (når tilgjengelig) | [OpenStreetMap-bidragsytere](https://www.openstreetmap.org/copyright) via Overpass | ODbL 1.0 |
| Fiskevann, soner, forbud, adkomst, arter | Karmøy kommune og Karmøy Jeger Fisker og Naturvernforening: [Tur- og fiskekart for Karmøy kommune](https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf) (2. opplag) | Kommunens publikasjon |
| Kjøpesteder, Vipps, forbudsvann med koordinater | Karmøy kommune: [Fritidsfiske](https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/fritidsfiske/) | Kommunens nettside |
| Fiskearter (fiskefunn) | [GBIF.org](https://www.gbif.org/): NINA Vanndata fisk, Vannmiljø – artsforekomster, Artsobservasjoner, Norwegian freshwater lake fish inventory, Ims fish tag database, Biodiversity data from Miljolare.no | CC BY 4.0 |
| Vekt på fisken (`SNITTVEKT`, `public/snittvekt.js`) | Prøvefiske 1990 på Karmøy: [Freshwater fish gillnet surveys transcribed from Norwegian reports](https://www.gbif.org/dataset/21f3f476-d23c-4d9a-a803-88cf4c2b24a9) (samlet vekt delt på antall; Persson 1990). Etne 2003: [Fylkesmannen i Hordaland, MVA-rapport 12/2004](https://www.statsforvalteren.no/contentassets/8c0dcd8b3ce34dfcabe512eb8178a00e/mva-rapportarfmho/2004-12_fiskeressursprosjektet.pdf). Oppgitt størrelse: [Mittfiske](https://www.mittfiske.no/) (uten forfatter og dato, lest 2026-12-31). Vises atskilt fra snittet av fangstene (brukerens egne og dem andre har delt, regnet sammen) | CC0 (GBIF); henvisning med lenke |
| Bokn: fiskekort, forbud og fritt fiske | Bokn kommunes svar på e-post til eieren (desember 2026): fiskekort påbudt i Vatnalandsvatnet, fiskeforbud i Torlandsvatnet (drikkevann), ellers fritt fiske. Kontakt: [servicetorget i Bokn kommune](https://www.bokn.kommune.no/tenester/organisasjon/servicetorg/kontakt-oss/). Navnet og telefonnummeret til selgeren av fiskekort vises ikke (privatperson). Vannene er de 35 med navn hos Kartverket (SSR, kommune 1145) | Kommunens svar; SSR: CC BY 4.0 |
| Haugesund: fiskekort og forbud | [Haugesundskortet på Inatur](https://www.inatur.no/fiske/65d46402a6d3604af4091beb), lagt ut av Haugesund og Omegn Jeger- og Fiskerforening (lest 2026-12-22): gratis felleskort (Eivindsvatnet, Gåsavatnet, Løkavatnet og Toskatjørn), forbud i Stakkastadvatnet og Krokavatnet (drikkevann), Tornesvatnet (vasspest) og Kvalavassdraget (ikke åpnet for fiske), og fem private vann. Hvilke vann som menes, er lest av kartet på siden. [Haugesund kommune: Fiske i ferskvann](https://www.haugesund.kommune.no/natur-og-miljo/tur-og-friluftsliv/) (sist endret 21.08.2026, lest 2026-12-22): fangstrapport til HOJFF, drikkevannene, vasspest undersøkes i Skeisvatnet, og Toskatjørn er privat. Kildene er uenige om Toskatjørn; eieren bestemte 2026-12-22 at det vises som godkjent med kortet, og beskrivelsen sier hva kommunen skriver. Vigdarvatnet: se Sveio. Vannene er de 50 med navn hos Kartverket (SSR, kommune 1106) | Henvisning med lenke; SSR: CC BY 4.0 |
| Sveio: fiskekort | [Fiske i Vigdarvassdraget på Inatur](https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be), lagt ut av Vigdar Grunneigarlag, med grunneierlagets oversiktskart over 16 fiskeplasser (lest 2026-12-22): korttyper og priser, fisk over 500 g settes tilbake, garn etter avtale. [Sveio JFNF](https://www.njff.no/hordaland/sveio/fiske): medlemskortet gjelder i Vigdarvatnet. [Sveio kommune: Fiskeforvaltning](https://www.sveio.kommune.no/artikkel/fiskeforvaltning) har bare de allmenne reglene. Kontaktpersonen på Inatur er en privatperson og vises ikke. Vannene er de 200 med navn hos Kartverket (SSR, kommune 4612) | Henvisning med lenke; SSR: CC BY 4.0 |
| Utsira | Ingen kilde for fiskekort eller forbud i ferskvann funnet (søkt 2026-12-22). [Utsira kommune: Fisking](https://utsira.kommune.no/tema/kultur-idrett-og-fritid/friluftsliv/fisking/) handler om sjøfiske og gjengis i «Regler & kort», og de fire plassene der er sjøfiskeplasser i kartet (v1.0.633); kommunedelplanen for naturmangfold 2025–2033 kaller Laugarvatnet oppstemt drikkevann. De to vannene med navn hos Kartverket (SSR, kommune 1151): Laugarvatnet vises som «usikkert» (oransje) og Måkskitmyra som «kontakt grunneier» | SSR: CC BY 4.0 |
| Vindafjord: fiskekort og fritt fiske | [Vindafjord kommune: Fiske i ferskvatn](https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/fiske-i-ferskvatn/) (sist endret 13.08.2024, lest 2026-12-22; lista er ifølge kommunen ikke komplett): vann med fiskekort hos grunneier, priser, parkering og vann med fritt fiske. [Inatur: Innlandsfiske i Vatsvassdraget](https://www.inatur.no/fiske/60eea59c18ed4d00033b5d57) (Vatsvatnet Grunneigarlag, lest 2026-12-22): kort og regler. 9 vann med fiskekort, 4 med fritt fiske, ett usikkert (Stokkadalsvatnet, fritt fiske bare fra én eiendom) og 199 «kontakt grunneier». Privatpersonene kildene oppgir som selgere, vises ikke; appen lenker til kommunens side. Vannene er de 213 med navn hos Kartverket (SSR, kommune 1160) | Henvisning med lenke; SSR: CC BY 4.0 |
| Etne: fiskekort i Stordalsvatnet og Etnefjella | [Inatur: Stordalsvatnet i Etne](https://www.inatur.no/fiske/537c6751e4b026d425952cad) og [stordalsvatnet.no](https://stordalsvatnet.no/fiskekort-13774s.html) (Stordalsvatnet Fiskelag): kort, priser og regler. [Etne kommune: Innlandsfiske](https://www.etne.kommune.no/naring-natur-og-miljo/natur-og-miljovern/innlandsfiske/) (sist endret 25.08.2023) og [etnefjellet.no](https://www.etnefjellet.no/jakt-og-fiske): selgere og priser for Etnefjella. [Inatur: Ørretfiske i Midtre Etnefjella](https://www.inatur.no/fiske/69d6541af4867921172097e0) (Midtre Etnefjell Jakt- og fiskelag): kort, priser, regler og grensa for området, hentet som flate fra Inaturs åpne karttjeneste (`ags.inatur.cloudgis.no`, laget «Flate»). Grensa er grovt tegnet (51 punkter): vann med Kartverkets punkt mer enn 300 m innenfor har fiskekort (18), vann nærmere grensa er usikre (11). Sørfjellet står bare som tekst i «Regler & kort», fordi kildene ikke sier hvilke vann som hører til. Alle lest 2026-12-22. Vannene er de 158 med navn hos Kartverket (SSR, kommune 4611) | Henvisning med lenke; SSR: CC BY 4.0 |
| Tysvær: ingen kilde for fiskekort | Ingen offisiell kilde funnet; alle de 235 vannene med navn hos Kartverket (SSR, kommune 1146) står som «kontakt grunneier». «Regler & kort» nevner Vigdarvatnet på grensa, fra [Inatur: Fiske i Vigdarvassdraget](https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be) (Vigdar Grunneigarlag, lest 2026-12-22); Kartverket fører vannet under Sveio og Haugesund | Henvisning med lenke; SSR: CC BY 4.0 |
| Fiskeregler | [NJFF – fiskeregler](https://www.njff.no/fiske/fiskeregler) | – |
| Årstiden for artene (gytetid, beste årstid, ål fredet) | [SNL](https://snl.no/) (ørret, gjedde, abbor, karpe), [NJFF](https://www.njff.no/fiske/fiske-i-ferskvann) (ørret, gjedde, abbor, suter, karpe), [Lovdata](https://lovdata.no/dokument/SF/forskrift/2009-06-26-851) (innlandsfiskeforskriften § 2); tekstene i `public/sesong.js`, lest 2026-12-17 | Henvisning med lenke; korte omskrivinger |
| Lufttrykk, temperatur, vind, skydekke og nedbør (Fisketider og været i 3D) | [Open-Meteo](https://open-meteo.com/) forecast-API (`surface_pressure`, `temperature_2m`, `wind_speed_10m`, `wind_direction_10m`, `cloud_cover`, `precipitation`), hentet i `public/varsel.js` | CC BY 4.0 |
| Farevarsler på turer og sjøplasser | [MetAlerts 2.0](https://api.met.no/weatherapi/metalerts/2.0/documentation) fra Meteorologisk institutt, hentet i `worker/vaer.js` og vist i `public/stedsvaer.js` (kontrollert mot et ekte kulingvarsel 2026-12-23) | CC BY 4.0 |
| Sol og måne (Fisketider) | Regnes lokalt i `astro.js` etter forenklede Meeus-/Astronomy Answers-formler, samme tilnærming som [SunCalc](https://github.com/mourner/suncalc) | MIT (SunCalc) |
| Flyfoto (kart og 3D) | Esri World Imagery (`ibasemaps-api.arcgis.com`): Esri, Vantor, Earthstar Geographics, GIS User Community. Nøkkel i `public/nokler.js` | Esris vilkår; ikke lagret for bruk uten nett |
| Høydedata (3D-prototype) | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) på AWS (Mapzen m.fl., [kildeliste](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)); over Karmøy Kartverkets 10 m terrengmodell. Feilpunkter (tusenvis av meter under havet i sjøen) rettes i nettleseren før tegning (`public/terreng.js`) | Åpne data; Kartverket CC BY 4.0 |
| Nattlys (3D) | [NASA GIBS](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api), laget `VIIRS_Night_Lights` (2016, Suomi NPP); svak glød og simulerte lysprikker med tetthet etter lysstyrken (`public/nattlys.js`) | NASA-data, fri bruk med kreditering |
| Vann i Kartverkets kart (lysprikker, vannkant, gangvei rundt vann, vak i vannet, glitter ved sjøplassene, farget vannflate i flyfotoet) | Kartverkets topografiske kart, lest som farger i nettleseren (`public/vannkart.js`, `public/gangvei.js`, `public/vaksted.js`, `public/sjopynt.js`, `public/vannflate.js`: vann, stier, veier og myr) | CC BY 4.0 |
| Stier på flyfoto (kart og 3D) og «Lag egen tur» på stien | De stiplede stiene (røde) og traktorveiene (grå) i Kartverkets topografiske kart, lest som farger i nettleseren (`public/stilag.js`). Kartet finnes bare som bilde her, så biter som er lange (veier), tykke (symboler), på sjøen (ferjeruter) eller svarte (tekst, kraftledning) sorteres bort; en kort bit av en vei kan slippe gjennom. Samme kartbilder som kartet viser, via `/fliser/topo` | CC BY 4.0 |
| Sjøfiskeplasser (tillegg) | Kommunens tur- og fiskekart (PDF): tabellen og prikkene på kartet, posisjon regnet om mot kjente ferskvann (`scripts/hent-sjofiske.py` → `public/data/sjofiske.json`). Minstemål og fredning: [Fiskeridirektoratet](https://www.fiskeridir.no/fritidsfiske/minstemaal) og [høstingsforskriften](https://lovdata.no/dokument/SF/forskrift/2021-12-23-3910) §§ 39, 47 og 48 (lest 2026-12-23); [lyr 45 cm fra 1. januar 2027](https://www.fiskeridir.no/nyheter/innforer-minstemal-pa-lyr) ([kunngjort på Lovdata](https://lovdata.no/dokument/SF/forskrift/2026-12-21-3142) som § 47 nr. 11a). Laks og sjøørret 35 cm: [åpningsforskriften](https://lovdata.no/dokument/SF/forskrift/2003-06-20-736) § 3. Leppefisk: størrelsesgrensene settes i en forskrift for ett år om gangen, så appen lenker til Fiskeridirektoratet i stedet for å vise tall (lest 2026-12-31). Krabbe følger fylket (`KOMMUNENR`) | Kommunens kart; Fiskeridirektoratet (offentlig informasjon) |
| Sjøfiskeplasser utenfor Karmøy (v1.0.620) | Ingen av kommunene har sjøfiskekart. `public/data/<id>/sjofiske.json` er skrevet for hånd (ikke av et skript) for Haugesund, Tysvær, Sveio, Vindafjord, Bokn og Etne, med bare de plassene der en kilde sier at det fiskes: [Vindafjord kommune: Fiske i sjø](https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/fiske-i-sjo/) (sist endret 23.05.2022), [Friluftsrådet Vest](https://www.frivest.no/lokalt), en lokal [turblogg](https://bjarnesturblogg.blogspot.com/) og brosjyren Fritidsfiske (2013) slik Haugesunds Avis gjengir den. Hver plass har `kilde`, `lenke` og appens eget sammendrag i `annet`/`adkomst` (kildens tekst er ikke kopiert), og `regel` når den ligger i en fredningssone. Posisjon: Kartverkets stedsnavn eller kildens kartlenke; fire plasser som ellers ville ligget oppå friluftsmerket, er flyttet noen titalls meter. Id-ene er `sjo-101` og oppover (hundretallet per kommune), så de ikke kolliderer med Karmøys `sjo-1`–`sjo-96` i det brukerne deler. Fredningssoner og vårfredning (`TEKST.sjøregler`): Lovdata, lest 2026-12-22 – [nasjonal forskrift](https://lovdata.no/dokument/SF/forskrift/2021-03-15-797), [Rogaland](https://lovdata.no/dokument/LF/forskrift/2004-04-29-694), [Vestland](https://lovdata.no/dokument/LF/forskrift/2024-03-18-454). Sonene er ikke kontrollert mot kart. **Forslag (v1.0.623):** plasser med `forslag: true` har ingen kilde for fiske. De er offentlige steder ved sjøen (friluftsområder hos Friluftsrådet Vest med svaberg eller brygge, og Ryvardsneset langs Nordsjøløypa), vises i oransje (`pin-sjo-forslag`) med advarsel i infoboksen (`forslagInfoHtml` i `sjofiske.js`) og telles for seg i tegnforklaringen. `kilde` og `lenke` gjelder da bare beskrivelsen av stedet. Dybden i teksten er lest av Kartverkets dybdekurver gjennom høydetjenesten (`ws.geonorge.no/hoydedata/v1/punkt`, CC BY 4.0) og er grov. Steder i fredningssoner og havner foreslås ikke. I v1.0.623 kom også [Fiskersiden](https://www.fiskersiden.no/) (forum) som kilde for én plass. Skjoldastraumen har fra samme versjon [Skjoldastraumen.no: Fiskeplasser](https://skjoldastraumen.no/om-skjoldatraumen/fiskeplasser/) som kilde. **Utsira (v1.0.633):** fire plasser fra [Utsira kommune: Fisking](https://utsira.kommune.no/tema/kultur-idrett-og-fritid/friluftsliv/fisking/) (lest 2026-12-22), id `sjo-701`–`sjo-704`; posisjon fra Kartverkets stedsnavn (lykta i Nordvikvågen, Spannaneset, Helganeset) og høydedata (moloen i Sørevågen). Hele gjennomgangen: [oversikten](https://claude.ai/artifact/AgxkuyTX2KbykCvcjRSaHk) | Kildenes egne vilkår; forskrifter er offentlig informasjon |
| Lakseelvene (`LAKSEELVER`) | [Forskrift om fiske etter anadrome laksefisk i vassdrag](https://lovdata.no/dokument/SF/forskrift/2021-03-15-798), vedlegg I og II (sist endret 13.04.2026, lest 2026-12-23): fisketid, kvote og stengte dager. Fiskekort: [Vindafjord kommune: Laksefiske](https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/laksefiske/) (datert 15.08.2023) og [Fiskereglar Etneelva 2026](https://lakseelver.no/sites/default/files/Fiskereglar%20Etneelva%202026.pdf) (lest gjennom et søkeresultat, ikke i selve fila: 25. juni–25. august). For Mosneselva, Fjæraelva og Fjonselva er det ikke funnet hvem som selger kort. Punktene: Kartverkets stedsnavn | Forskrifter er offentlig informasjon; ellers henvisning med lenke. SSR: CC BY 4.0 |
| Flo og fjære (sjøplasser) | [Kartverkets vannstandstjeneste](https://vannstand.kartverket.no/tideapi_no.html), hentes i nettleseren (`public/tidevann.js`); plassens koordinater sendes til Kartverket | CC BY 4.0 |
| Turer (turlista, kart og 3D) | [Kartverkets turrutebase](https://kartkatalog.geonorge.no/metadata/turrutebasen/d1422d17-6d95-4ef1-96ab-8af31744dd63) (WFS `wfs.geonorge.no/skwms1/wfs.turogfriluftsruter`, typen `app:Fotrute`), hentet med `npm run tur:hent` (`scripts/hent-turer.mjs` → `public/data/turer.json`), filtrert på kommunegrensa fra Kartverkets kommuneinfo. Kodene for gradering og «rute følger» fra WFS-skjemaet (DescribeFeatureType, lest 2026-12-18) | CC BY 4.0 |
| Krabbe og hummer (tillegg, v1.0.735) | [Fiskeridirektoratet](https://kartkatalog.geonorge.no/metadata/09a40026-00e2-4fd8-b390-afd8d6f88c63), kartlagene «Fiskeplasser – passive redskap» (de med krabbe eller hummer blant artene) og «Hummer – fredningsområder», hentet med `npm run skalldyr:hent` (`scripts/hent-skalldyr.mjs` → `public/data/skalldyr.json`, felles for kommunene). Feltene er fra intervju med fiskere (2000–2012) og forenklet til 40 m; fredningsområdene til 3 m. Kommunen, og dermed minstemålet for krabbe, slås opp hos Kartverket langs kanten av feltet. Reglene er lest hos Fiskeridirektoratet 2026-12-23. Rådet om Karmsundet er lest på Mattilsynets side 2026-12-23 (sist vurdert 2005); grenselinjene går mellom Kartverkets stedsnavn. Lokale tips står i `SKALLDYR_TIPS` i `scripts/kommuner/<id>.mjs` (eieren 2026-12-23: sør i Karmsundet, tegnet for hånd) | NLOD; Kartverket CC BY 4.0 |
| Friluftsområder (tillegg, kommunene med `FRILUFT_SIDE`) | Navn, adresse til områdesiden og målet for veibeskrivelsen fra [Friluftsrådet Vest](https://www.frivest.no/lokalt), hentet med `npm run friluft:hent`. Områder uten veibeskrivelse plasseres ved et stedsnavn i Kartverkets SSR (`FRILUFT_STEDER` i `scripts/kommuner/<id>.mjs`) og vises som omtrentlige. Tekst og bilder kopieres ikke | Ingen lisens oppgitt; bare fakta (navn og sted) og lenke |
| Topper (tillegg, kart og 3D) | Navn og punkt fra [Kartverkets stedsnavnregister (SSR)](https://www.kartverket.no/api-og-data/stedsnavndata), høyde fra Kartverkets høydedata-API (`ws.geonorge.no/hoydedata`, terrengmodell dtm1), hentet med `npm run topp:hent` | CC BY 4.0 |
| Kommunen brukeren står i («Finn kommunen der jeg er» i kommunevalget) | Kartverkets kommuneinfo, `ws.geonorge.no/kommuneinfo/v1/punkt`; brukerens posisjon sendes dit når knappen trykkes (`public/kommunepunkt.js`) | CC BY 4.0 |
| Navn på punktene i «Lag egen tur» (kart og 3D) | Nærmeste stedsnavn fra [Kartverkets stedsnavnregister (SSR)](https://www.kartverket.no/api-og-data/stedsnavndata), `ws.geonorge.no/stedsnavn/v1/punkt`; punktets posisjon sendes dit. Svarer den ikke, brukes nærmeste vann eller topp i appens egne data innen 500 m | CC BY 4.0 |
| Turforslag (turlista) | Kjente turer fra DNT Haugesund Turistforening og eierens liste, og Karmøymarsjen etter UT.no og Haugesunds Avis. Bare navn og stedene i beskrivelsen brukes; stedene slås opp i Kartverkets stedsnavn (SSR), og turen legges langs de stiplede stiene i Kartverkets kart (`scripts/stirute.mjs`: beste vei på zoom 15, så midt på stien på zoom 16; `npm run turforslag:regn` → `public/data/<kommune>/turforslag.json`; lista står i `scripts/kommuner/<id>.mjs`, Karmøy, Haugesund og Sveio har en). Sporene fra UT.no og Komoot kopieres ikke | SSR: CC BY 4.0. Beskrivelsene er korte og skrevet om |
| Kommunens turer (turlista, kommunene med `KOMMUNETURER`: Vindafjord) | Navn, lengde, tid, vanskegrad og inndelingen i bygder fra Vindafjord kommunes side [Turar og kart](https://www.vindafjord.kommune.no/kultur-og-fritid/tur-og-friluftsliv/turar-og-kart/); beskrivelser og bilder kopieres ikke, appen lenker til bygdesiden. Traseen leses ut av kommunens turkart, WMS `wms.gisline.no/wms-vindafjord` (Norkart GISLINE; lagene `1160_TURSTI_K`, `1160_TURSTI_SYM_13_15` og `1160_TURMAL_TEKST_13_15`), som bare gir bilder: stiene tynnes til et nett, turmålet er navnet i kartet (tesseract) eller i SSR, og starten er P-merket som gir en lengde nærmest kommunens. Bare turer innenfor 15 % av kommunens lengde tas med (72 av 125 den 2026-12-22). `npm run kommunetur:hent` → `public/data/vindafjord/kommuneturer.json`; framgangsmåten står øverst i `scripts/hent-kommuneturer.py` | Tjenesten oppgir «Fees: none, AccessConstraints: none»; samme slags tjeneste som Karmøys turkart (eieren 2026-12-18: «Kommunens turkart kan brukes»). Fra kommunens side brukes bare fakta og lenke. SSR: CC BY 4.0 |
| Kommunens turkart (gåturen; ikke vist i kartet siden v1.0.297) | Karmøy kommune, WMS `wms.gisline.no/wms-Karmoy`, laget `Turstier` (Norkart GISLINE), samme stier som kommunekart.com. Bilder i EPSG:3857, CORS `*`. Gåturen leser pikslene som sti (`stiFliser` i `gangvei.js`). Ingen navn (GetFeatureInfo svarer tomt) | Eieren 2026-12-18: «Kommunens turkart kan brukes»; vises bare med nett |
| Veien til vannet (kart og 3D) | Esri ArcGIS routing (`route-api.arcgis.com`), egen nøkkel `ESRI_RUTE_NØKKEL` i `public/nokler.js` (bare Routing, referrer). Startstedet sendes til Esri. Rutevalg: inntil 25 ruter i ett kall per trykk (midten, åtte retninger 600 m og 1,5 km ut, og inntil åtte steder der stiene fra vannet møter kjørbar vei), 20 000 ruter gratis i måneden. Gåstykket følger stiene i Kartverkets kart, Turrutebasen og kommunens turkart (`gangveiLangsStier` i `gatur.js`). Gangtiden i terrenget: [DNTs tommelfingerregel](https://www.dnt.no/en/Trips/Tips-and-tricks/articles/calculate-walking-time-on-a-mountain-hike/) 3,5 km/t | Esris vilkår; ruter lagres ikke |
| Meldt av brukere (arter, turer og tips om fiskeplasser) | Brukerne selv, godkjent av eieren; lagret i Cloudflare D1 (`worker/index.js`). Ikke kommunens, Kartverkets eller GBIFs data | Brukernes egne bidrag |
| Kartbibliotek | [Leaflet](https://leafletjs.com/) 1.9 | BSD-2 |
| 3D-kart (prototype) | [MapLibre GL JS](https://maplibre.org/) 6.22.0, `public/vendor/maplibre/` | BSD-3 |
| Database | [SQLite WASM](https://sqlite.org/wasm) 3.54.1 | Apache-2.0 |
| Zip (backup) | [JSZip](https://stuk.github.io/jszip/) 3.10.1 | MIT |

Kommunens fiskekart er fra 2012 (sist endret 2018), så regler og adkomst kan være utdatert.
Appen sier det der opplysningene vises.

---

## 6. Kjente begrensninger

- Vannene har ikke omriss så lenge dataene kommer fra SSR (Overpass svarer ikke fra byggemiljøet).
  Kjør `npm run vann:hent` fra en vanlig maskin for å prøve OpenStreetMap igjen.
- Arter er bare kjent for vann der fiskekartet eller GBIF har opplysninger (65 av 134 vann).
  GBIF-funn kan være gamle (1970–2025).
- Det brukerne melder, er bare så godt som eierens godkjenning; arter, turer og tips om fiskeplasser kan være feil. Et tips er ikke kontrollert mot noen kilde, og appen sier det i infoboksen.
- Fangstloggen ligger bare i nettleseren på én enhet. Varig lagring avgjøres av nettleseren;
  backup er den sikre løsningen.
- Grunneierlag for Avaldsnes er ikke oppgitt av kommunen.

---

## 7. Valg og begrunnelser – hvorfor X og ikke Y

**Nettleser i stedet for server.** (Serverdelen fra v1.0.306 gjelder bare det brukeren deler.) Appen skal brukes ute ved vannene, der dekningen er dårlig,
og fangster, bilder og fiskeplasser er private. Med alt i nettleseren virker appen uten nett,
ingen persondata ligger på en server, og det er ingenting å drifte. Prisen er at loggen bare
finnes på én enhet – derfor backup til zip, varig lagring og backup-påminnelse.

**SQLite i OPFS i stedet for IndexedDB.** Vanndataene og loggen er tabeller med spørringer
(statistikk, største fisk per art, beste vann). SQL gjør det enkelt, og samme `seed.sql` kan
testes i Node (`node:sqlite`). OPFS er raskt og gir en ekte databasefil som kan tas med i backup.

**`opfs` foran `opfs-sahpool`.** `opfs` tåler flere faner samtidig, men krever COOP/COEP-headere.
`opfs-sahpool` trenger dem ikke, men låser filene til én fane – derfor reserve med tidsavbrudd.

**Bilder som filer, ikke i databasen.** Store blober gjør SQLite treg og backup tung. Filer i
`/bilder` med bare filnavnet i tabellen holder databasen liten. Komprimering til 1200 px / 80 %
gjør at tusenvis av bilder får plass.

**Stedsnavnregisteret (SSR) i stedet for OpenStreetMap – foreløpig.** OSM gir omriss, men
Overpass svarte ikke fra byggemiljøet. SSR er Kartverkets offisielle navn og punkt for alle
navngitte vann og tjern, og er alltid tilgjengelig. Importen prøver OSM først. Se
[plans/osm-omriss.md](plans/osm-omriss.md).

**Kobling på punkt, ikke bare navn.** Flere vann heter det samme (Litlavatn, Mjåvatn,
Røyningsvatn), og fiskekartet staver ofte annerledes enn Kartverket. Hver oppføring har derfor
et punkt; navnet brukes som kontroll.

**Fiskekartet + GBIF for arter.** Fiskekartet dekker bare fiskevannene og noen forbudsvann.
GBIF gir funn fra NINA, Vannmiljø og Artsobservasjoner også i andre vann. Kildene slås sammen,
og appen viser hvor hver art kommer fra og nyeste funnår – gamle funn er ikke bevis på at
arten finnes der i dag.

**Nettet først i service workeren.** «Lagret først» ga raskere oppstart, men telefonen viste
forrige versjon etter hver oppdatering, og gamle og nye filer kunne blandes. Nettet først med
4 sekunders frist gir ny versjon med en gang og faller tilbake til lagret kopi ute i terrenget.
Men fristen gjaldt hver fil for seg, og filene lastes etter hverandre: med dårlig dekning tok
oppstarten 16–42 s (målt 2026-12-17). Nå avgjøres det én gang, når siden åpnes: svarer nettet
innen 1,5 s, hentes alt fra nettet; ellers tas hele appen fra lagret kopi (3–5 s), og svaret som
kommer senere, lagres ikke, så kopien ikke blandes.

**Ingen byggesteg.** Appen er noen få ES-moduler. Uten bundler er det det som ligger i
`public/` som kjører, og bibliotekene er kopiert inn med fast versjon. Det eneste som lages ved
publisering, er `versjon.json`.

**Egne sonemerkinger skal se annerledes ut.** En merking fra brukeren er ikke en fiskerett.
Stiplet grønt og «ikke bekreftet av kommunen» hindrer at noen tar en notat for en bekreftelse.

**Ingen gjetting.** Grunneierlag, priser, arter og lenker vises bare når en kilde sier det.
Ellers sier appen at det ikke er kjent.

### Fisketider: vind og skydekke

- **Kildene til reglene er norske** (Alvestad, Jakt & Fiske, Klikk, Hooked, Fiskeogjakt m.fl.). De er erfaringsregler, ikke målinger.
  Lett til moderat vind (3–8 m/s) er gunstig fordi krusninger gjør fisken mindre var og pålandsvind samler næring; kraftig vind (≥ 10 m/s)
  er en sikkerhetssak. Grensene står i `huggtabell.js` (`VIND_GUNSTIG_MS`, `VIND_KRAFTIG_MS`) og er vår egen tolkning: de norske kildene oppgir ingen m/s-tall.
- **Vindretning vises, men vurderes ikke:** kildene er uenige (nordavind omtales som ugunstig, men også som myte), og retningen på vannet avviker fra varselets.
- **Lufttrykk:** kildene spriker (værskifte er bra for ørret og gjedde, abbor liker stabilt vær). Teksten sier det.
- **Farger:** henter fra appens palett (marineblått `--accent`, grønt `--status-fiskekort`, ockra `--status-ukjent`); rødt er reservert for fiskeforbud.
- Vind og skydekke er tilleggsdata i varselet: mangler de (eldre bufret varsel), vises resten som før.

### Fisketider: egen astronomi og ren JS

- **Egen `astro.js` i stedet for suncalc:** appen har ingen byggesteg, og SunCalc har ingen
  ES-modulutgave som kan kopieres inn uten tilpasning. Formlene er de samme; kontrollert mot
  SunCalcs testverdier (sol/måne innen noen sekunder, måneopp-/nedgang innen noen minutter).
  Midnattssol/mørketid og sommertid (23/25-timersdøgn) håndteres eksplisitt.
- **Lufttemperatur som stedfortreder for vanntemperatur:** Open-Meteo har ikke innsjødata for
  Norge. Teksten sier «Kaldt vann», og guiden forklarer at det er en tommelfingerregel.
- **Månen er diskret:** evidensen for månens effekt på fiske er svak; laget er tegnet lavmælt og forklart.

## 8. Fjernet

**Cloudflare Worker med API og D1-database (v1.0.1–v1.0.5).** Første versjon hadde fiskeplasser
i sjøen, værmelding fra MET (`api.met.no`) og fangstdagbok på server, med et Hono-API og D1.
Den ble erstattet i v1.0.6 da appen ble flyttet helt til nettleseren. Koden finnes i
git-historikken. D1-databasen `karmoy-fiskevann-db` **er i bruk igjen** siden v1.0.306 (serverdelen
for det brukerne deler) og må ikke slettes. Sjøfiskeplasser kom tilbake som tillegg i v1.0.187
(fra kommunens fiskekart) og værvarsel i Fisketider (Open-Meteo, ikke MET).

## 9. Utvikling

```bash
npm ci                 # installer
npm run dev            # lokal server (wrangler dev) på http://localhost:8787
npm test               # tester for logikken (vitest, test/)
npm run test:nettleser # nettlesertester (Playwright, e2e/): eksterne tjenester besvares av testene
npm run vann:hent      # hent vann og arter på nytt → public/data/<kommune>/seed.sql
npm run deploy         # publiser til Cloudflare (skriver versjon.json først)
```

Versjonsnummer: `1.0.<antall commits>`; «+» betyr at det ble publisert med ucommitede endringer.
Endre fiskevann, forbud, soner eller kjøpesteder i konfigurasjonen øverst i
`scripts/hent-vann.mjs`, kjør `npm run vann:hent`, commit og publiser.
