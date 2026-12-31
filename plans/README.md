# Planer og det som gjenstår

**Dette er den ene lista over alt som gjenstår.** Detaljene står i planfilene den lenker til.
Skriv ikke en egen liste et annet sted (sesjonsnotatet, en planfil eller en ny `todo.md`): legg
en linje her og lenk til planen.

Slik holdes den ved like:

- Én fil per planlagt funksjon eller kjent forbedring. Øverst i hver planfil står en statuslinje:
  `> **Status: PLANLAGT | PÅGÅR | FERDIG (vX.Y.N) | DROPPET – dato.** Kort om hvorfor.`
- Når noe er gjort: ta linja bort herfra, sett statuslinja i planfila, før planen inn under
  «Ferdige planer» når hele planen er ferdig, og skriv endringen i [CHANGELOG.md](../CHANGELOG.md).
  Planfila blir liggende som dokumentasjon av valget.
- En ny idé som ikke gjøres nå, får en linje under «Mindre ting» (eller en egen planfil når den
  trenger mer enn et par linjer).
- Bokstavene (B2, F6 …) er de samme som i [gjennomgangen](gjennomgang.md).

Sist gått gjennom: 2026-12-23 (v1.0.695).

## Neste oppgave

- [ ] **Eieren: prøve 3D og zoomen på iPad (v1.0.805)**, gjerne med målingen: [jevn-bevegelse.md](jevn-bevegelse.md).
- [ ] **Før 15.03.2027, eieren: forny Esri-rutenøkkelen.** Da utløper den, og «Vis veien hit» og «Fly veien»
      slutter å virke. Oppskrift: [docs/domene.md](../docs/domene.md), steg 4. Velg gjerne en lengre utløpstid.
- [ ] **Koble til `turogfisk.no` og `turogfisk.com`.** `turogfisk.no` er lagt inn i `wrangler.jsonc`
      (v1.0.595) og er hovedadressen i koden (v1.0.613; eieren 2026-12-22: «Turogfisk.no virker»).
      Den gamle adressen sender rett videre til `turogfisk.no` (v1.0.616). Gjenstår hos eieren:
      videresending fra `.com`. Koden er klar (`APP_ADRESSE` i
      `public/kommuner.js`); oppskriften, også for flytting av loggen og den gamle adressen, står i
      [docs/domene.md](../docs/domene.md).
- [ ] **Sjøfiske, turforslag og stikart for andre kommuner enn Karmøy:** `hent-sjofiske.py`
      og `worker/fliser.js` er skrevet for Karmøy.
      **Turforslag, gjort for Haugesund og Sveio (v1.0.653):** `regn-turforslag.mjs` tar `--kommune`.
      Haugesund har «Haugesund på langs» (originalen og den lange) og Kyststien Killingøy–Kvalen, og
      Sveio har Nipastien fra Stølen til Haukås, alle fra DNT Haugesund Turistforening. Etne har bare
      lenke til foreningens flerdagersturer (Gullruta, Etnefjellene på en helg): de går over
      kommunegrensa eller har ikke stedene underveis i teksten, og dagsetappene der er alt merkede ruter
      fra Kartverket. Bokn, Tysvær, Utsira og Vindafjord har ingen liste (foreningens turtips nevner dem ikke).
- [ ] **Haugesund-turer som mangler start i Kartverkets stedsnavn** (DNT, «8 fine turer i Haugesund»,
      lest 2026-12-22): Tjelltjørn rundt, Mosskarfjell og Vardafjellet og Eivindsvatnet rundt (fra
      Djupadalen turparkering), Kringsjå fra Steinsfjellet (veien går helt til topps; kilden sier ikke
      hvor parkeringen er), dagsturhytta på Vibrandsøy (fra rutebåtkaien), Nuten fra ridesenteret og
      Haugane rundt (ingen stedsnavn). Kan lages når eieren peker ut starten i kartet. I «Haugesund
      på langs» mangler Svartups og Ullvangtunet som punkter, og målet etter Skjenarefjellet er ikke
      oppgitt; at kildens «Orkjå» er Kartverkets «Arka/Arkjå», er appens tolkning (ikke bekreftet av eieren).
      **Sjøfiske, gjort (v1.0.620):** 28 plasser i Haugesund, Tysvær, Sveio, Vindafjord, Bokn og Etne,
      skrevet for hånd fra kilder som sier at det fiskes der (se kildetabellen i DESIGN.md).
      **Flere plasser (v1.0.623):** fire plasser til med kilde (Skjoldastraumen, Svebakken, Buavåg,
      Ølsvågen) og seks oransje forslag uten kilde for fiske (`forslag: true`: friluftsområder ved sjøen
      og Ryvardsneset), med dybde fra Kartverkets dybdekurver (`ws.geonorge.no/hoydedata`).
      **Gjenstår:** Hagland i Haugesund (brosjyren, og Fiskersiden 2020: «rundt fyret på Hagland … fint
      etter sei og lyr»; Kartverket har ikke noe fyr med det navnet; eieren tror det er Kvalen, som ligger 6 km lenger sør
      og er lagt inn som forslag i v1.0.633, så Hagland står fortsatt åpent) og Aksnes i
      Tysvær er i kildene uten sikker posisjon og er ikke lagt inn; Ryvarden og Lyngholmen i Sveio er
      nevnt som brukermeldte i en tabell fra eieren 2026-12-22, men ingen kilde for fiske er funnet; brosjyren Fritidsfiske (2013) er fortsatt ikke lest (ligger
      på docplayer.me, som ikke lar seg hente herfra: får eieren tak i PDF-en, kan plassene legges inn);
      OpenStreetMap (`leisure=fishing`) er ikke sjekket fordi Overpass var nede 2026-12-22;
      **forslag til eieren, ikke bygd:** la brukerne foreslå en sjøfiskeplass (navn, punkt i kartet og
      hva de fikk) gjennom serverdelen som alt tar imot arter og turer, med godkjenning på
      `/godkjenn.html` før plassen vises; sonene er ikke kontrollert mot kart;
      id-ene vises uten navn i eierens statistikk (`godkjenn.js` leser bare Karmøys `sjofiske.json`);
      ikke prøvd på telefon.
      **Sjøfiske, lett etter 2026-12-22 (før v1.0.620):** ingen av de sju andre kommunene har et fiskekart som Karmøys
      (søk). Kartverkets «Tilgjengelighet» (WFS, `FriluftFiskeplassBrygge`) har ingen plasser i disse
      kommunene utenom én brygge i Vindafjord. Friluftsrådet Vest (frivest.no) har 43 områdesider med
      koordinater for kommunene; bare Osnes i Etne nevner stangfiske. Fiskebrosjyren deres fra 2013 er
      fjernet fra nettstedet og ikke lest. **Gjort (v1.0.605):** de 27 områdene med veibeskrivelse
      vises som «Friluftsområder» i seks kommuner, ikke som fiskeplasser. **Gjenstår:** eieren spør
      Friluftsrådet Vest om brosjyren eller en liste over sjøfiskeplasser, og om teksten deres kan
      brukes. E-posten er skrevet i tråden, men mangler adressen deres (ikke funnet). De 16 områdene uten veibeskrivelse (mest holmer)
      står fra v1.0.636 ved stedsnavnet hos Kartverket som omtrentlige (`FRILUFT_STEDER`); Melevika og
      Nordre Høyeholmen har ikke eget stedsnavn og står på Toftøy og Høyeholmane. Om det går bru til
      øyene (Toftøy, Vibrandsøy) er ikke sjekket: appen sier «regn med at du trenger båt». Karmøy (8 områder hos Friluftsrådet) og Utsira
      (ingen) har ikke laget. Områdene er ikke med i søket og ikke i 3D. Ikke prøvd på telefon.
- [ ] **«Finn kommunen der jeg er»** (v1.0.557) og **søket i alle kommunene** (v1.0.578) er ikke
      prøvd på en ekte telefon. Søket dekker vann og topper, ikke turer og sjøfiskeplasser.
- [ ] **Etne: hvilke vann hører til Sørfjellet?** Midtre Etnefjell er lagt inn etter kartet på Inatur
      (v1.0.659): 18 vann med fiskekort og 11 nær grensa som usikre (oransje), fordi grensa er grovt
      tegnet og appen bare har ett punkt per vann. Et nøyaktig kart eller en vannliste fra laget kan
      avklare de 11. Sørfjellet står ikke på Inatur, og kildene sier ikke hvilke vann som hører til.
      Prisene på etnefjellet.no er ikke datert alle steder. Rullestadvatnet er nevnt av kommunen uten kort.
- [ ] **Vindafjord:** kommunens liste er fra 13.08.2024 og ifølge kommunen ikke komplett. Elvene
      (laksefiske) er ikke med i appen. Stokkadalsvatnet har fritt fiske bare fra én eiendom og står
      som usikkert (oransje) med forklaring.
- [ ] **Tysvær har ingen kilde for fiskekort:** alle vann står som «kontakt grunneier». Et spørsmål
      til kommunen, slik det ble gjort for Bokn, er raskeste vei. Vigdarvatnet (delvis i Tysvær ifølge
      Inatur) vises ikke på Tysvær-kartet, fordi Kartverket fører det under Sveio og Haugesund.
- [ ] **Vindafjord, Etne og Tysvær:** eieren har sett på de tre kommunene på mobil 2026-12-22
      («Ser veldig bra ut på mobil»). 3D er prøvd i Chromium uten skjermkort (v1.0.608), ikke på
      telefon. Kartet
      åpner med hele kommunen, som er smått på mobil i de store kommunene; et tettere startutsnitt
      (kommunesenteret) kan vurderes. `HAUG_MAKS` (50 hauger) og utvalget av topper er valgt for
      Karmøy: Vindafjord får 588 topper og Tysvær 566, mest åser.
- [ ] **Kommunevalget er ikke prøvd på en ekte telefon**, og 3D i de sju nye kommunene heller ikke
      (prøvd i Chromium uten skjermkort, v1.0.608).
- [ ] **Veien til et vann på en øy uten bilvei** (Røvær i Haugesund, og Utsira fra fastlandet): Esri
      stopper ved nærmeste bilvei på en annen øy, og appen viser resten som «rett linje over vann –
      gå rundt» med gangtid (Kalvatjørn på Røvær: 5,1 km over sjøen, «1 t 30 min å gå»). Teksten er
      laget for et vann som ligger i veien. Appen vet ikke hva som er sjø; en mulig regel er å si
      «du trenger båt» og sløyfe gangtiden når det ikke finnes vei på land. Funnet 2026-12-22.

Gjort: **alle de åtte kommunene på Haugalandet** er lagt inn (Haugesund, Sveio og Utsira v1.0.561;
Tysvær, Vindafjord og Etne v1.0.593); det som gjenstår for hver, står i punktene over. Gjort: **S4** (én felles kodebase med kommunevalg, «Tur og Fisk», Bokn som første nye kommune),
v1.0.555. Appen blir på Cloudflare; domenene står hos Domeneshop, og det som er Cloudflare-spesifikt,
er fortsatt bare Workeren (`worker/`), D1, R2 og mellomlagringen av kartbilder.

## Trygghet på tur og bedre oversikt (eieren 2026-12-23: «Gjør det i den rekkefølgen du anbefaler, ta resten også»)

Gjort: «Følg meg på turen» og «SOS» (v1.0.715), «Nærmest meg», «Del» og lakseelvene (v1.0.718). Været og farevarslene kom i v1.0.726. Ikke prøvd på
telefon ute på tur. Resten, i rekkefølge:

- [ ] **Kart uten nett for hele kommunen.** Venter på Kartverket: vilkårene krever særskilt løyve for å
  kopiere de detaljerte kartene. Utkast til e-post til post@kartverket.no er skrevet; eieren sender.
  [Bakgrunn](uten-nett.md).
- [ ] **Minstemål for lyr:** sjekk i januar 2027 at 45 cm står i høstingsforskriften § 47 på Lovdata, uten unntak
  for fritidsfiske (§ 48). Kilden nå er nyheten hos Fiskeridirektoratet 22.12.2026.
- [ ] **Lakseelvene hver vår (neste: april 2027):** les forskriften på nytt og rett `LAKSEELVER` i
  kommunefilene og årstallet i `public/lakseelver.js` ([framgangsmåte](../docs/ny-kommune.md)).

## Venter på eieren

Valg og ting bare eieren kan gjøre. Ingenting av dette hindrer annet arbeid.

- [ ] **Tips om fiskeplasser fra brukerne (v1.0.627):** tipsene kommer på
      [godkjenningssiden](https://turogfisk.no/godkjenn.html) under «Tips om fiskeplasser som venter», og
      telles med på knappen i kartet. Ikke prøvd på telefon, og ikke mot den publiserte serveren (bare
      lokalt med `wrangler dev`). Gjelder bare sjøfiske (Utsira kom med da øya fikk sjøfiskeplasser i v1.0.633; ikke prøvd der).
      Tipsene er ikke med i søket, og id-ene vises uten navn i eierens statistikk. Brukeren får ikke
      beskjed når et tips er godkjent eller avvist.
- [ ] **Lagring i EU for «Flytt til ny telefon»:** eieren lager R2-bøtta
      `karmoy-fiskeapp-overforing-eu` med EU-jurisdiksjon i Cloudflare-dashbordet, så bytter Claude
      bindingen. [Plan](overforing-eu.md).
- [ ] **Synlig «© Kartverket» i versjonslinja:** ja eller nei. [Plan](kartkreditering.md).
- [ ] **Velg innsteg selv** (del D i [rutevalg.md](rutevalg.md)): venter på at eieren sier ja.
- [ ] **Mer lagret for bruk uten nett:** eieren valgte 2026-12-16 å la det ligge. [Plan](uten-nett.md).
- [ ] **Prøv kveldens endringer på telefon** (v1.0.594–695): vannlista, topplista, det nye utseendet,
      blått vann i flyfotoet og 3D, «Høyt / Nært» (også i «Fly rundt» fra v1.0.740), navnene i 3D (v1.0.694), hopp til topper i 3D (v1.0.721), tegnefilmene og tipsene om sjøfiskeplasser. Eieren
      skrev 2026-12-23 kl. 01:15 at utseendet «ser bra ut», men ikke at resten er prøvd på telefon.
- [ ] **Grensene mellom Vest, Øst, Nord og Fastlandet på Karmøy** for vannene uten fiskekort er appens
      egne (`LANDSDELER` i `public/kommuner/karmoy.js`) og ikke sett over av eieren (vannlista, v1.0.677).
- [ ] **Hvilket fyr Fiskersiden mener med «fyret på Hagland»** er uavklart; se sjøfiske under «Neste oppgave».
- [ ] **Åpen pull request 10** (gammel dokumentasjon fra 24.11) kan trolig lukkes.
- [ ] **Slå av grenbygg i Cloudflare** (ikke kode): Workers → karmoy-fiskeapp → Settings → Build →
      Branch control, så «Workers Builds» ikke gir rødt kryss på pull requester.
- [ ] **Cloudflare Web Analytics** legges inn automatisk og hentes ved hver oppstart. Kan slås av i
      Cloudflare hvis det ikke brukes (ikke kode).
- [ ] **Grunneierlag for Avaldsnes og kontaktinfo til grunneierlagene:** kildene oppgir det ikke.
      Legges i `public/kommuner/karmoy.js` hvis eieren skaffer det.
- [ ] **Esri-nøkkelen for flyfoto utløper 15.12.2027** og må fornyes før det. Se `public/nokler.js`.
- [ ] **Laugarvatnet på Utsira** er drikkevann ifølge kommunens naturmangfoldplan, men ingen kilde
      sier at fiske er forbudt. Det er oransje («usikkert») i kartet. Et spørsmål til Utsira kommune
      avklarer om det skal bli rødt.
- [ ] **Sjøfiske på Utsira, rest:** de fire plassene kommunen beskriver, er i kartet (v1.0.633).
      Vestremarka er ikke merket (kommunen sier ikke hvor), og posisjonen til moloen i Sørevågen er
      lest av høydedata og bør sees på av noen som kjenner havna.
- [ ] **Vigdarvassdraget:** grunneierlaget skriver 30 vann, oversikten viser 16. De andre står som
      «kontakt grunneier». vigdargrunneigarlag.no sender videre til Inatur.
- [ ] **Haugesund, Sveio og Utsira er ikke prøvd på en ekte telefon**, og 3D-siden er ikke sett på
      for dem. Utsira har ikke turforslag.
- [ ] **Vigdarvatnet** står med Kartverkets punkt, som ligger i sørenden (i Haugesund), også når
      Sveio er valgt. Vannet har ikke omriss i appen.
- [ ] **Bokn:** kommunen nevner 46 vann, appen viser de 35 som har navn hos Kartverket. Forumtips
      fra 2006–2013 om fiskekort i Boknabergvatnet og Arsvatnet er ikke tatt med, fordi kommunens
      svar fra 2026 sier noe annet. Si fra hvis de skal vises som beskrivelse med årstall.
      (Selgerens navn og telefonnummer vises ikke; eieren 2026-12-22.)

## Planer som pågår eller er planlagt

| Plan | Det som gjenstår |
|---|---|
| [Turliste](turliste.md) | Del C: lag en tur fra en beskrivelse (stedsnavn i rekkefølge). A, B, D og E er ferdige. |
| [Bedre rute til vannet](rutevalg.md) | Del D: velg innsteg selv. Venter på eieren. |
| [Turene fra Vindafjord kommunes turkart](vindafjord-kommuneturer.md) | 53 av kommunens 125 turer er ikke med (ingen lengde å kontrollere mot, turmålet ikke funnet, eller lengden avviker). Turkartet som stikart for gåturen. |
| [Sjøfiske fra land](sjofiske.md) | Tidevann i Fisketider for sjøplassene. Resten er ferdig. |
| [Flytt til ny telefon: lagring i EU](overforing-eu.md) | Alt. Eieren lager bøtta først. |
| [Omriss av vann fra OpenStreetMap](osm-omriss.md) | Koden finnes. Importen må kjøres fra en maskin der Overpass svarer. |
| [Finn grunneier](finn-grunneier.md) | Alt. Trenger nettverkstilgang til Geonorges eiendomstjeneste og riktig lenkeformat til Kartverkets eiendomsoppslag. |
| [Mer lagret for bruk uten nett](uten-nett.md) | Forslag. Eieren lot det ligge. |
| [Kartkreditering synlig på kartet](kartkreditering.md) | Forslag. Eieren har ikke bestemt seg. |

## Fra gjennomgangen av hele appen

Det som er gjort, med versjoner, står i [gjennomgang.md](gjennomgang.md). Dette gjenstår, og kan vente.
S5, B7, F7, T4 og F4 er gjort (se gjennomgang.md).

**Sikkerhet og server**
- [ ] **B2.** Adressen til overføringen i «Flytt til ny telefon» er ett SHA-256 av koden. Lag den med
      PBKDF2, som nøkkelen.
- [ ] **B5.** `artsmeldinger` slettes aldri, og `/api/turer` sender alle linjene i ett svar.
- [ ] **B6.** Minst fire kall til serveren ved oppstart; tellingen kjører fire databasesetninger.
- [ ] **S3.** `worker/index.js` (716 linjer) kan deles etter område.
- [ ] **Nattlig kopi av databasen** (eieren 2026-12-22). Delte turer, artsmeldinger, varsler og
      rettinger ligger i D1, og appen har ingen egen kopi. Lagre en kopi hver natt, også utenfor
      Cloudflare (Droplet-skriptet i Samler, `proxy/kopi/`, kan utvides). Bør gjøres før Tur og Fisk
      får flere brukere.

**Appen**
- [ ] **Hjelpeside med bruksanvisning** (eieren 2026-12-22), som i Filmtip og Samler. Forklarer kart
      og farger, kommunevalg, fiskedagbok, backup, deling, turer og 3D. Viktig når flere kommuner gir
      nye brukere. Holdes oppdatert når noe synlig endres.
- [ ] **F6.** Tilgjengelighet: `aria-live` på hele infoboksen, lite fokusflytting, nettleserens dialoger.
- [ ] **F8.** Oppstarten gjør flere ting etter hverandre som kunne gått samtidig. Databasen startes
      tidligere siden v1.0.510; resten er ikke sett på.
- [ ] **S2.** Kartet og 3D har hver sin tegning av turer, topper, gåtur og ringer (Leaflet og
      MapLibre). Beregningene er felles; tegningen er ulik i de to kartbibliotekene.
- [ ] Sonenavnene står i en `CHECK` i `egne_soner`. Å ta den bort er en ny nummerert endring
      (tabellen må bygges på nytt).

**Tester og drift**
- [ ] **S6.** Minst 100 gamle grener på GitHub.
- [ ] **T3.** Worker-testene kjører mot en etterligning av D1 (ekte SQLite), ikke Miniflare.
- [ ] **T5.** Leaflet og JSZip i `public/vendor/` mangler versjonsfil og `vendor:`-skript.
- [ ] `public/vendor/sqlite/index.mjs` er ikke minifisert (657 kB, 180 kB komprimert). Minifisert
      sparer den ca. 90 kB første gang appen åpnes. Krever esbuild i `npm run vendor:sqlite`.
- [ ] `data/<kommune>/seed.sql` sendes ukomprimert (63 kB), fordi Cloudflare ikke komprimerer
      `application/sql`. Kan løses med `_headers` (text/plain); må prøves på den publiserte siden.

## Mindre ting

Bakgrunn og eierens ord står i [mindre.md](mindre.md).

- [ ] **Topplista (v1.0.679): bare turforslag og kommunens turer regnes som «tur til toppen».**
      Kartverkets merkede ruter og brukernes egne turer er ikke med, og toppen står i lista selv om
      turen bare går forbi et stoppested 150 m unna. Koblingene er ikke sett over én for én.
- [ ] **Krabbe og hummer (v1.0.735):** ikke prøvd på telefon. Karmøy, Haugesund og Etne har ingen registrerte
  områder hos Fiskeridirektoratet; Karmøy har et lokalt tips fra eieren (v1.0.737). Eieren mener krabben er trygg fra
  Kopervik, men Mattilsynets råd (vurdert 2005) gjelder til om lag 2 km lenger sør; et spørsmål til Mattilsynet om en ny
  vurdering kan avklare det. Kjør `npm run skalldyr:hent` og les reglene og rådet på nytt før 1. oktober hvert år.
  Anslag ut fra bunn og dybde er ikke laget.
- [ ] **Vannlista (v1.0.677): sjøfiskeplassene er ikke med**, bare ferskvannene. Kan få en egen gruppe
      når eieren ønsker det. Grensene på Karmøy: se «Venter på eieren».

- [ ] **Snittvekt (v1.0.810), flere vann:** prøvefiskerapportene fra Rogaland 1994–2007 ligger på adresser hos Statsforvalteren som ikke
      kunne hentes herfra. Et søk viser at Stokkadalsvatnet er prøvefisket i 1989, 1991 og 1994; tallene er ikke kontrollert og ikke lagt inn.
      Høylandsvatnet i Etne («2-400 gram» på Mittfiske) er utelatt fordi tallet er uklart. **Ikke bygd:** snitt av alle brukernes fangster. Delte fangster sendes
      uten vekt i dag, så det krever at vekten deles også.
- [ ] **Utseendet (v1.0.692):** eieren 2026-12-23: «ser bra ut» og «Legg resten i to do listen». Resten
      er linja under. Se [design.md](design.md).
- [ ] **3D-siden og godkjenningssiden** bruker ikke de felles skriftstørrelsene, radiene og
      trykkhøyden (`--tekst-*`, `--radius-*`, `--trykk-min`) ennå: `3d.css` og `godkjenn.html`.
- [ ] **Dupp i Fisketider** som vipper i de beste timene (animasjon nr. 5, eieren sa ja 2026-12-18).
- [ ] **Måke som glir over infoboksen** (animasjon nr. 6), med riktig måkesilhuett.
- [ ] **Grovt flyfoto uten nett** (Sentinel-2 cloudless) som reserve når Esri ikke kan nås. Ikke bestemt.
- [ ] **Strigvatn / Strigvatnet:** to oppføringer ca. 300 m fra hverandre. Sjekk hvilken som er riktig.
- [ ] **Karpe i tidslinjen:** silhuetten blir ca. 16 px. Vurder en minstestørrelse.
- [ ] **Støy i konsollen** fra kartfliser som avbrytes når kartet flyr til et vann.
- [ ] **3D: små streker i horisonten** fra vann-sirkler langt unna.
- [ ] **Vannflata i flyfotoet (v1.0.681) er ikke prøvd på en ekte telefon** (farten når kartet flyttes
      og under «Fly veien»), og fargen er ikke bekreftet av eieren. Bølger som beveger seg er ikke
      laget: i 3D må hele terrenget tegnes på nytt for hvert bilde. Tas opp hvis eieren ønsker det.
- **Lyd i 3D:** ikke nå (eieren 2026-12-18). Tas bare opp igjen hvis eieren ber om det.

## Ferdige planer

| Plan | Ferdig |
|---|---|
| [Redigere fangster og erfaringer](rediger-logg.md) | v1.0.37 |
| [«Se i 3D» – prototype](3d-visning.md) | v1.0.81, knapp i infoboksen |
| [Lys fra bebyggelse om natta i 3D](3d-nattlys.md) | v1.0.89, simulerte lysprikker |
| [Fly veien i 3D](3d-fly-veien.md) | v1.0.94; skarp og jevn hele veien og «Fortsett» (v1.0.452); lange ruter (v1.0.467) |
| [Jevnere kart og 3D](jevn-bevegelse.md) | v1.0.805, med lettere regn i 3D (v1.0.803); ikke bekreftet på iPad |
| [Rydding: dele store filer, veien ett sted](rydding.md) | v1.0.278; runde 2 (v1.0.473): `app.js` delt; runde 3 (v1.0.502): `3d.js` delt |
| [Ryddigere utseende: 13 forbedringer](design.md) | v1.0.692 |
| [Grensesnitt og hastighet: fem forbedringer](grensesnitt.md) | v1.0.508–515 (merker, oppstart, «Henter vannene …», toppen på mobil); v1.0.545: Fisketider viser svaret først |
| [Turer og topper: turstier, gåtur A–B, 3D](turer.md) | v1.0.287 |
| [Felles artsmeldinger](felles-artsmeldinger.md) | v1.0.306, med serverdel og eierens godkjenning |
| [Serverdelen videre](serverdel-videre.md) | v1.0.401: A–E, G og H gjort, F droppet |
| [Gjennomgang av hele appen: det som er gjort](gjennomgang.md) | Pågår: det som er gjort, står i fila; resten står over |
