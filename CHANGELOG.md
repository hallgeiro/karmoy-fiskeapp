# Endringslogg

Nyeste øverst. Hver oppføring har dato og versjonen endringen kom i
(`1.0.<antall commits>`, vises under tittelen i appen). Regelen for nye
oppføringer står i [CLAUDE.md](CLAUDE.md).

- **2027.01.02** (v1.0.825):
  **«Ting å prøve» på godkjenningssiden.** Øverst på eierens side står nyhetene han ikke har bekreftet, med hva han skal gjøre for å prøve
  dem, og knappene «Virker» og «Feil». «Feil» ber om en kort merknad, og svaret kan angres. Lista starter med 14 nyheter fra 24. til 31. desember.
  Samme ordning som i Filmtip og Samler. Ny tabell i D1 (`prove_svar`), ingen andre data røres. Brukerne av appen ser ingen forskjell.

- **2026.12.31** (v1.0.823):
  **Fangstregler ved fiskene på sjøfiskeplassene.** Under hver art plassen oppgir, står nå minstemålet: «Minst 40 cm» for torsk, og for lyr
  «Minst 45 cm fra 1. jan. 2027» (fra nyttår bare «Minst 45 cm»). Ved arter uten minstemål, som sei og makrell, står det ingenting. Under fiskene står
  resten av reglene med kilde: målene for flyndrene, 100 m avstand til elver som er stengt, og fredning i mars og april der kommunen har det, for laks og sjøørret, forbudet
  mot ruse for leppefisk, og at kveite er fredet der teksten nevner kveite. Reglene vises også for arter du selv har fått på plassen.
  Loggen varsler nå også for laks under 35 cm og for lomre, sandflyndre, skrubbe og sild. Eieren 2026-12-31: «Det bør vise på
  sjøfiskeplasser som oppgir Lyr» og «også regler for fangst av andre arter bør behandles på den måten».

- **2026.12.31** (v1.0.818):
  **Ruter i flyfotokartet blir ikke lenger stående uskarpe.** Zoomet du inn, ut og inn igjen før flyfotoene var kommet, ble noen av dem aldri
  ferdige, og kartet viste et forstørret bilde fra et lavere nivå der til du flyttet eller zoomet videre. Nå hentes de på nytt når du kommer
  tilbake til nivået. Feilen har vært der siden flyfotoet fikk blått vann, og den mykere zoomen gjorde den trolig vanligere. Eieren 2026-12-31: «I
  dag er det noen ruter som forblir veldig uskarpe».

  Et flyfoto som feiler eller ikke er kommet etter 15 sekunder, hentes én gang til. Bilder du har zoomet forbi, lastes ikke lenger ferdig.

- **2026.12.31** (v1.0.814):
  **Høylandsvatnet i Etne har fått vekt på ørreten:** 200–400 g, oppgitt på Mittfiske («2-400 gram»).
  Eieren 2026-12-31: «2-400 menes 200-400».

- **2026.12.31** (v1.0.813):
  **Snittvekten i et vann regnes av alle fangster.** Deler du en fangst i et vann, sendes nå også vekten, og infoboksen viser ett
  snitt per art av fisken du og andre har veid der, med hvor mange som er dine. Det står «Alle fangster» og har prikket lilla kant. En fangst du har delt,
  telles bare én gang og kan ikke deles på nytt. Fangster du ikke deler, blir på telefonen og teller bare i snittet du selv ser.
  Fangster som er delt før denne versjonen, ble sendt uten vekt og er ikke med hos andre. På sjøplasser sendes fortsatt ikke vekt. Eieren 2026-12-31:
  «ja ta med snitt over alle fangster hvert vann».

  To veide fisk av samme art, samme dag og sted blir ikke lenger slått sammen når de deles uten nett.

- **2026.12.31** (v1.0.811):
  Bare test: nettlesertesten av vakene venter til vannene er tegnet etter ny lasting, så den ikke feiler når maskinen er treg.

- **2026.12.31** (v1.0.810):
  **Snittvekt for fisken i vannet.** Under artene i infoboksen står nå snittvekten per art av fangstene du selv har veid i vannet, og
  vekten kilder oppgir. Prøvefiske: Stiklevatnet 198 g og Vaulen og Tistreivatnet 241 g (1990), Løkjelsvatnet 70 g og Grindheimsvatnet
  37 g (2003). Størrelse oppgitt på Mittfiske for elleve vann i Karmøy, Sveio og Tysvær, for eksempel 200–400 g i Aureivatnet; appen sier at det ikke er et målt snitt.
  Dine egne tall har stiplet kant. Vann uten veid fangst og uten kilde viser ingenting. Eieren 2026-12-31: «På grunnlag av fangst
  i vannene eller at det er oppgitt i andre kilder bør snittvekt i vannet komme opp».

- **2026.12.29** (v1.0.808):
  Bare dokumentasjon: tallene eieren målte på iPad er ført inn i `plans/jevn-bevegelse.md`. Med regn 93 bilder i sekundet, uten regn 96, og
  116 uten hakk da kartbildene ble regnet ut ved siden av.

- **2026.12.29** (v1.0.805):
  **Den jevnere zoomen og flyttingen av kartbilde-arbeidet er tilbake.** De ble tatt bort i v1.0.800, men det var regnet i 3D som
  hakket på iPad. Kartet glir mykt når du zoomer og lander der skriften er skarp, og kartbildene regnes ut ved siden av i stedet
  for i tråden som flytter kartet (se v1.0.796).

  **Kartbildene lages raskere enn sist.** Bildene regnes nå ut uten å gå om skjermkortet, for hvert av dem skal leses tilbake med
  en gang. I WebKit, motoren i Safari, ble omtrent dobbelt så mange kartbilder ferdige på samme tid, og et krasj som kunne komme der,
  er ikke sett siden. Ikke prøvd på iPad ennå.

- **2026.12.29** (v1.0.803):
  **3D skal hakke mindre på iPad når det regner.** Regnet over kartet var tre lag under en maske som dekker hele skjermen, og
  nettleseren måtte tegne alt på nytt for hvert bilde. Nå er det to lag uten maske, og bare de nære dråpene mens kameraet flyr.
  Regnet er litt jevnere enn før, fordi bygene lå i masken. Eieren 2026-12-29: «Hakker fremdeles, kan det være regnet på ipad»
  og, uten regn: «Ja flyr mye roligere uten regn».

  **En måling av hvor jevnt 3D går på din egen enhet.** Åpne `turogfisk.no/3d.html?forslag=karmoymarsjen&maling=1` og trykk «Start
  målingen»: appen flyr starten av Karmøymarsjen seks ganger, med og uten regn, og viser bilder per sekund og hvor ofte det hakker. Tallene sendes ikke noe sted; du kan kopiere dem. Laget for å finne ut hvorfor 3D hakket mer på iPad.
  Uten denne adressen starter den ikke.

- **2026.12.29** (v1.0.800):
  **Den jevnere zoomen og flyttingen av kartbilde-arbeidet er tatt tilbake.** På iPad hakket appen mer enn før (eieren 2026-12-29,
  på turen Karmøymarsjen), så kartet og 3D er som i v1.0.794 til årsaken er funnet.

- **2026.12.29** (v1.0.796):
  **Kartet og 3D hakker mindre når flyfotoene lastes.** Fargen på vannet, høydene i 3D, nattlyset og stiene over flyfotoet ble
  regnet ut i samme tråd som flytter kartet, så kartet sto stille hver gang nye bilder kom. Nå gjøres det ved siden av
  (`flisarbeid.js`). Målt med ekte kartbilder og prosessoren bremset til en fjerdedel: når du drar i flyfotokartet, gikk
  det tregeste av hvert tjuende bilde fra 123 til 19 millisekunder. I 3D stoppet utregningen kartet i opptil 88 ms om
  gangen, nå høyst 4. Det vanlige kartet gikk jevnt fra før når du drar i det.

  **Kartet zoomer mykt, og skriften er skarp når det stopper.** Når to fingre slipper kartet, glir det rolig videre i samme
  retning og lander på nærmeste hele nivå. Der er skriften i Kartverkets kart skarp. Før kunne kartet hoppe tilbake mot
  bevegelsen. Med mus og styreflate følger det bevegelsen i stedet for å hoppe ett nivå om gangen, og stedet under pekeren
  blir liggende. Flyfotoet har ikke skrift og blir stående akkurat der du slipper det. Ikke prøvd på telefon.

  For testene på GitHub: testen av «Lag tur hit» ventet på «Punkt 1», som bare står til appen har funnet stedsnavnet, og feilet på
  trege maskiner. Den venter nå på stedsnavnet.

- **2026.12.28** (v1.0.794):
  **Turlista viser turene som starter nærmest deg først.** Appen spør om posisjonen når du åpner «Turer», og sorterer etter
  avstanden til starten, ikke til nærmeste punkt på turen som før. Kartverket oppgir ikke hvor de merkede rutene starter,
  så for dem gjelder den enden som er nærmest deg. Avstanden står til høyre på hver rad.

  **Lista er kortere og enklere å lete i.** Du ser de 10 nærmeste turene, og resten med «Vis alle». Søk på navn, eller vis bare
  turer under 3 km, 3–6 km, over 6 km eller dine egne. Trykk «Nærmest meg» for å slå av sorteringen; da står turene i
  nedtrekk etter hvor de kommer fra, som også er slik lista ser ut når appen ikke får posisjonen. «Lag egen tur» og «Topper» er
  knapper øverst, og valgene for topper og stier i kartet står under lista. Lukker du en tur, kommer du tilbake til
  samme sted i lista. Ikke prøvd på telefon.

  For testene på GitHub: 3D-testene går i tre deler i stedet for to og har bedre tid, fordi trege maskiner ga tidsavbrudd.

- **2026.12.28** (v1.0.787):
  **Måkene ved sjøfiskeplassene ser mer ut som ekte måker.** De har fått hode med nebb, hale, grå rygg, hvit bakkant på vingene og
  svarte vingespisser med hvite flekker. Det kommer fire slag: gråmåke, fiskemåke (minst), svartbak (størst, mørk rygg) og
  brun ung gråmåke. Måkene blir litt større når du zoomer inn og litt mindre når du zoomer ut, også i 3D og mens de flyr.

  **De flyr også mer som måker.** Vingen bøyes i håndleddet på vei opp og strekkes på vei ned, noen slag om gangen, og så
  glir måken videre. Den flyr i en rolig bue i stedet for en rett strek, og kaster en svak skygge under seg. Gjelder kartet og
  3D. Ikke prøvd på telefon.

- **2026.12.28** (v1.0.783):
  **Vakene holder seg i vannet, og ser mer ut som ekte vak.** Før hadde ringene samme størrelse på skjermen uansett vann, så i
  små og smale vann gikk de langt inn på land. Nå måler appen hvor langt det er til land i Kartverkets kart, og vaket blir aldri
  større enn det er plass til. Ringene ligger fast i vannet når du zoomer. I de minste tjernene, der det ikke er plass, kommer det ikke noe vak.

  **Selve vaket er tegnet på nytt:** et lite plask med dråper (noen ganger bare et rolig sug), og så tynne ringer med en lys og en
  mørk side som brer seg utover og dør ut. Av og til vaker fisken igjen like ved litt etterpå. Gjelder kartet, flyfotoet og 3D.
  Ikke prøvd på telefon.

- **2026.12.28** (v1.0.779):
  **Fiskene spinner ikke lenger rundt i tegnefilmene.** Makrell, sei og stingsild slo en saltomortale. Nå svømmer de en
  runde i stedet: de snur, svømmer tilbake litt lenger bak og kommer hjem igjen.

  **Svømmeturen kan dukke opp hos alle artene.** Hvilken film du får se, er tilfeldig, men aldri den samme to ganger på
  rad når du trykker på fisken. Ikke prøvd på telefon.

- **2026.12.28** (v1.0.776):
  **Fiskene på sjøfiskeplassene står like høyt oppe som ved vannene.** Merket (for eksempel «Sjøfiskeplass nr. 48») står
  nå rett under navnet, og fiskene kommer først under «Info & regler». Været og flo og fjære står under «Gode tider i dag».
  Nevner teksten om plassen ingen fisk, står det nå at artene ikke er kjent.

  **Tegnefilmen venter til du ser fisken.** Før startet den med en gang plassen ble åpnet, også når fisken lå lenger nede
  enn skjermen, så filmen kunne være ferdig før du bladde ned til den. Gjelder også vannene. Ikke prøvd på telefon.

- **2026.12.28** (v1.0.773):
  **Tegnefilmene av fiskene er bedre.** Trykk på fisken for å se filmen igjen. Hver art har nå to slutter, så flua
  slipper noen ganger unna ørreten, og krabben klyper noen ganger torsken.

  **Flere arter har fått sin egen film.** Ålen bukter seg ut fra en stein, karpe, karuss og suter roter i mudderet, torsken leter på
  bunnen med skjeggtråden, leppefisken plukker skjell av en stein, og røya snapper små krepsdyr i dypet.

  **Fisken har fått litt natur rundt seg** mens filmen går: lys ovenfra, siv, tang, sand eller mudder. Det toner bort etterpå.
  Store fisker beveger seg tyngre, små er raskere, og finnene henger litt etter kroppen.

  **To feil er rettet:** flua, byttet, boblene og plasket fulgte med når fisken flyttet seg, og ryggen fikk hakk når gjedda og
  steinbiten svelget. Ikke prøvd på telefon.

- **2026.12.28** (v1.0.768):
  **Resten av fiskene er tegnet på nytt og ligner mer på de ekte.** Laks, røye, gjedde, ål og trepigget stingsild følger
  plansjen over norsk ferskvannsfisk. Karpe, torsk, lyr, sei, makrell, leppefisk, flyndre, steinbit og
  horngjel er tegnet etter hvordan arten ser ut. Steinbiten har fått stort, rundt hode med stifttenner, slankere kropp,
  vifteformet brystfinne og ujevne tverrbånd. Alle har fått mindre øyne i artens egen farge, unntatt stingsilden, som har store øyne.

  **Fem arter har fått egen tegning:** sjøørret (brukte laksens), regnbueørret (brukte ørretens), nipigget stingsild
  (brukte den trepiggede), karuss og suter (ble vist som en vanlig, blå fisk). Tegnefilmene er de samme. Ikke prøvd på telefon.

- **2026.12.28** (v1.0.763):
  **Beskrivelsen av en tur viser ikke lenger «Punkt → Punkt → Punkt».** Navnene på punktene i egne turer kommer fra
  Kartverkets stedsnavn, og den tjenesten er nede i dag. Når den ikke svarer, bruker appen nå vannene og toppene den
  har selv, og teksten viser bare stedene: «Steinsfjell → Strigvatnet → Søre Sålefjell». Punkter uten noe navn i nærheten
  hoppes over, og finnes det ikke minst to steder, viser 3D lengden og gangtiden i stedet. Det gjelder også infoboksen for egne turer og turer meldt av
  brukere i kartet, og nye punkter i «Lag egen tur».

  **Tilbake fra en tur i 3D går til alle turene.** Pila øverst til venstre åpner turlista for alle slags turer. Før
  gikk den helt ut til kartet for egne turer og turer meldt av brukere, og til den ene turen for resten. Nettleserens
  egen tilbakeknapp åpner turen du kom fra, også for egne turer. Ikke prøvd på telefon.

- **2026.12.28** (v1.0.759):
  **Abbor og ørret ligner mer på de ekte fiskene.** De er tegnet på nytt etter plansjen over norsk ferskvannsfisk.
  Abboren har fått spiss snute, pukkel i nakken, stor ryggfinne med svart flekk, rød hale og røde bukfinner. Ørreten
  er gyllen med oransje buk og finner, har flere mørke og røde prikker og en hale som er nesten rett bak. Øynene er
  mindre og har artens egen farge i stedet for hvitt. Regnbueørret bruker fortsatt ørretens tegning. Ikke prøvd på telefon.

- **2026.12.26** (v1.0.757):
  **Hele turen fyller skjermen bedre.** Når en tur åpnes, zoomer kartet så nært det går mens hele turen synes. Før
  hoppet kartet mellom hele zoomtrinn, og lange turer som Karmøymarsjen ble vist langt unna. Det gjelder alle
  turer i turlista og «Lag egen tur». I 3D regner appen nå med at kameraet ser på skrå, så Karmøymarsjen vises
  omtrent dobbelt så stor. Ikke prøvd på telefon.

- **2026.12.26** (v1.0.755):
  **Karmøymarsjen går vest for Melstokkevatnet.** Den lå på østsiden, som UT.no beskriver. Stien er merket på begge
  sider, og marsjen går på vestsiden (eieren). Linja følger den stiplede stien over Oskereiddalen og langs vestsiden
  til Bolleshaugane, og turen er nå ca. 21 km. Ikke prøvd på telefon.

- **2026.12.26** (v1.0.752):
  **Karmøymarsjen ligger i turlista.** Turmarsjen til Skudenes Fjellag fra Karmøyhallen i Kopervik over Søre
  Sålefjell, Burmavegen og Røyningsbu til Skudeneshavn, ca. 21 km. Ruta er satt sammen av beskrivelsene hos UT.no og i
  Haugesunds Avis. Vi har ikke funnet et offisielt løypekart, så følg merkingen (rød K) der den avviker fra linja.

  **Turforslagene følger stiene i kartet.** Linjene ligger nå midt på de stiplede stiene i stedet for noen
  meter ved siden av. «Haugesund på langs» går på stiene gjennom Byheiene der den før tok veien gjennom byen eller rett
  over terrenget, så lengdene er endret (originalen 12 km, den lange 18 km). Nipastien følger nå stien
  mellom Emberland og Tveita. Der kartet ikke har sti, for eksempel siste stykke opp til noen topper og langs sjøen ved Dueglåp, går
  linja fortsatt over terrenget. Ikke prøvd på telefon.

  På mobil vises hele turen over infoboksen, også når den ligger helt sør i kommunen. Før ble sørenden
  av Karmøymarsjen liggende bak boksen.

- **2026.12.26** (v1.0.745):
  **Stiene i kartet vises på flyfotoet.** De stiplede stiene og traktorveiene fra Kartverkets kart ligger nå som et
  eget lag over flyfotoet, i gult, i alle kommunene og også i 3D. Før forsvant de når du byttet til flyfoto. Laget
  er på til du slår det av: trykk på turikonet og velg «Stier på flyfoto». Stiene kommer fram når du zoomer inn.

  **Punktene i «Lag egen tur» legges på stien.** Trykker du nær en stiplet sti, flyttes punktet inn på den, så
  turen starter og svinger der stien går. Vil du ha punktet ved siden av stien, zoom inn og trykk der.
  Ikke prøvd på telefon.

- **2026.12.26** (v1.0.744):
  **Veien til vannet følger stiene helt fram.** Det stiplede stykket fra der bilveien slutter, følger nå stiene
  i kartet til vannkanten. Før var det en rett linje når den ikke krysset et annet vann, som fra Åkrehamn til
  Vaulen. Det spiller ingen rolle hvor i vannet merket står: ruta slutter der stien når vannet. Appen finner
  også hvor stiene begynner, så to ulike stier fra samme side vises hver for seg. Fra Åkrehamn til Vaulen er
  det nå én nord og én sør for Strigvatnet. «Annen rute» blar gjennom inntil fem valg (før tre), og teksten sier
  fra når en del av veien går uten sti. Det gjelder alle vann og sjøfiskeplasser i alle kommunene, i kartet og
  i 3D. Gangtiden er ofte lengre enn før, fordi stien er lengre enn den rette linja. Ikke prøvd på telefon.

  **For utvikling:** testen av Fisketider tåler at det beste vinduet noen dager er skumringen eller månen, og
  testen av kyststien i 3D venter til kameraet er fremme på en treg testmaskin.

- **2026.12.24** (v1.0.742):
  **Sjøfiskeplassene vises langs turene i 3D.** Når du flyr en tur langs sjøen, for eksempel kyststien
  Åkrasanden–Stavasanden, dukker fiskeplassene opp med navn og prikk etter hvert som du nærmer deg, og de står
  der også før du flyr. Før kom de bare når 3D ble åpnet fra en sjøfiskeplass. Det gjelder alle turer, veien til
  et vann og toppene, i alle kommunene med sjøfiskeplasser. Trykk på en plass for å gå dit. Forslag er oransje og tips fra
  brukere lilla, som i kartet, og teksten øverst sier at de ikke er bekreftet. Ikke prøvd på telefon.

- **2026.12.23** (v1.0.740):
  **«Høyt» og «Nært» virker i «Fly rundt».** Knappen sto der mens kameraet gikk rundt et vann eller en
  topp, men gjorde ikke noe: den virket bare langs veier og turer. Nå glir kameraet nærmere eller lenger unna
  med en gang du trykker, og fortsetter å gå rundt. «Nært» er halve avstanden. Valget huskes, og gjelder også neste
  gang du trykker «Fly rundt». Ikke prøvd på telefon.

- **2026.12.23** (v1.0.737):
  **Krabbe sør i Karmsundet.** «Krabbe og hummer» har fått et lokalt tips: kysten fra sør for Kopervik og ned til
  Skudeneshavn, i lilla så det skilles fra Fiskeridirektoratets områder. Mattilsynets råd om ikke å spise krabbe
  og skjell fra Karmsundet gjelder ned til linja Nordstokke–Krokaneset, om lag 2 km sør for Kopervik. Grensene er
  nå tegnet i kartet, og tipset starter sør for dem. Vinduet med opplysninger om et område havner ikke lenger bak
  kartknappene på mobil.

  **For utvikling:** testen av kommunebytte viser 3D i et lite vindu, så den rekker fristen også på en treg testmaskin.

- **2026.12.23** (v1.0.735):
  **Krabbe og hummer.** Nytt valg under fiskeikonet, av til du slår det på. Kartet viser områdene der
  yrkesfiskere tar krabbe og hummer på Haugalandet, og i rødt områdene som er fredet for hummer, der teiner,
  ruser og garn er forbudt også til krabbe. Trykk på et område for å se art, sesong, minstemål og hvor gamle
  opplysningene er. Områdene er fra Fiskeridirektoratet og er grovt tegnet. Karmøy og noen andre kommuner har
  ingen registrerte områder, og da sier appen det. «Regler & kort» har fått reglene for krabbe og hummer, råd
  om hvor du kan lete, og Mattilsynets råd om ikke å spise krabbe eller skjell fra Karmsundet.

- **2026.12.23** (v1.0.729):
  **Bare i testene:** testen av bytte til Bokn venter lenger på at siden lastes på nytt. Den feilet når
  testmaskinen var travel. Appen er ikke endret.

- **2026.12.23** (v1.0.728):
  **Nytt minstemål for lyr: 45 cm fra 1. januar 2027.** Fiskeridirektoratet innfører det for å la flere lyr gyte
  før de blir fisket. Appen sier fra om det nå, og bytter selv på datoen. Loggen varsler når en lyr du har tatt
  i 2027 eller senere, er for kort.

  **Rettet etter gjennomgang av reglene hos Fiskeridirektoratet:** kveite er fredet hele året sør for 62° N, men
  appen viste bare minstemålet på 84 cm. Krabbe har minstemål 13 cm i Etne og Sveio (Vestland), ikke 11 cm som i
  Rogaland. Hvitting (32 cm) er ny i lista.

- **2026.12.23** (v1.0.726):
  **Været de neste tolv timene på turer og sjøfiskeplasser.** Infoboksen viser temperatur, nedbør, vind og
  vindkast for stedet, i bolker på tre timer. Vindkast på 14 m/s eller mer er uthevet. Uten nett vises siste
  lagrede varsel for kommunen.

  **Farevarsler fra Meteorologisk institutt** står øverst i infoboksen når de gjelder på stedet, med nivå,
  tid og rådet deres. Kan de ikke hentes, sier appen det.

- **2026.12.23** (v1.0.721):
  **Gå fra et vann til en topp i 3D.** Trykk på en topp i 3D, på prikken eller på navnet, så flyr kameraet
  dit, akkurat som når du trykker på et annet vann. Før kom bare navnet opp (eieren 2026-12-23: «får ikke
  gå over til den toppen»). Derfra kan du trykke deg videre til en ny topp eller tilbake til et vann, og
  «Fly rundt» går rundt toppen. Åpnet du 3D for en merket tur og hoppet videre, går et trykk på streken
  tilbake til turen. Ligger et vann og en topp tett sammen, velges det du trykket nærmest.

- **2026.12.23** (v1.0.718):
  **«Nærmest meg» i listene.** Knappen øverst i listene over vann, topper og turer setter det som er nærmest
  deg først og viser avstanden i luftlinje. Trykk igjen for å få gruppene tilbake. Posisjonen brukes bare i
  telefonen.

  **Del et sted eller en tur.** Delikonet i infoboksen åpner delemenyen i telefonen (eller kopierer lenken på
  PC). Lenken virker også for en som har valgt en annen kommune. En egen tur åpnes i 3D.

  **Lakseelvene.** «Regler & kort» viser elvene i Etne, Vindafjord, Sveio og Haugesund med fisketid, kvote,
  stengte dager og hvor du får fiskekort, der det er kjent, og «Vis i kartet». Fiskemenyen har en snarvei.
  Tidene er fra forskriften på Lovdata for 2026. For Etneelva oppgir elveeierlaget en annen tid enn
  forskriften, og appen viser begge. Fra 2027 ber appen deg sjekke årets regler til tidene er lest på nytt.

- **2026.12.23** (v1.0.715):
  **«Følg meg på turen».** Åpne en tur og trykk på knappen: prikken din flytter seg i kartet mens du går,
  og appen sier fra med melding, pip og vibrering (ikke vibrering på iPhone) når du har vært på turen og
  så kommer bort fra den. Da viser en stiplet linje hvor turen er. Det virker bare med appen åpen og
  skjermen på; appen holder skjermen på der telefonen tillater det. Posisjonen lagres ikke og sendes ikke.

  **«SOS» i kartet** viser 113, 112, 110 og 120 (Kystradio) og posisjonen din i store tall, til å lese
  opp eller sende. Det virker uten nett, men du må ha dekning for å ringe. Appen varsler ingen for deg.
  Begge deler etter ønske fra eieren 2026-12-23, som ba om forslag til det appen manglet.

- **2026.12.23** (v1.0.709):
  **«Vis veien hit» virker på turogfisk.no.** Tjenesten som regner ut kjøreveien (Esri), godtok bare den
  gamle adressen, så alle veier feilet med «Invalid Token» etter at appen flyttet. Nå bruker appen en ny
  nøkkel som gjelder turogfisk.no.

- **2026.12.23** (v1.0.707):
  **Veien kan starte i en annen kommune** (eieren 2026-12-23: «får feil når jeg velger vei fra tidligere
  valgt punkt i en kommune inn i en annen»). Valgte du et sted i Etne eller øst i Vindafjord og byttet til
  for eksempel Bokn eller Karmøy, svarte «Fra sist» at startstedet var for langt unna. Nå kan veien
  starte hvor som helst på Haugalandet, og kartet og 3D viser hele veien også utenfor kommunen du har
  valgt. «Vis veien hit» virker likevel ikke på turogfisk.no før rutenøkkelen hos Esri er åpnet for den
  nye adressen (står i `docs/domene.md`, steg 4).

- **2026.12.23** (v1.0.705):
  **Bare én markør på toppen i 3D** (eieren 2026-12-23: «når vi velger å fly rundt på en topp får den to
  markører»). Når du åpner en topp i 3D eller flyr rundt den, står bare merket med navn og høyde. Før sto
  den vanlige brune prikken like under. Noen topper har to navn hos Kartverket, få meter fra hverandre
  (f.eks. Rossafjellet og Nora Rossafjellet); da vises bare den du åpnet. Toppene rundt er som før, og
  vann og turer hadde ikke feilen.

- **2026.12.23** (v1.0.701):
  **Doble oppføringer er tatt bort** (eieren 2026-12-23: «det er noen doble oppføringer (se bl.a. helt
  nord i Sveio)»). Holsvika og Leirvågen nord i Sveio, og 15 andre steder i seks kommuner, fikk to merker når
  «Sjøfiske fra land» var på: ett som fiskeplass og ett som friluftsområde. Nå vises bare fiskeplassen,
  med lenke til friluftsområdet. Slår du av sjøfiske, er friluftsområdet tilbake.

  Fire vann og ni topper sto to ganger fordi Kartverket har to stedsnavn på samme sted, for eksempel
  Grasvatnet og Storesåt på Karmøy, Moldbrekkvatnet og Tveitefjellet i Sveio og Steinslandsnuten i
  Vindafjord. Nå står de én gang. Fangster, erfaringer og toppbesøk du har lagret på den doble, er flyttet
  til den som er igjen. Ulike steder med samme navn, som de to Krokavatnet i Sveio, er ikke slått sammen.

  Søket i alle kommunene viser et vann eller en topp på kommunegrensa én gang («Haugesund og Sveio»),
  ikke én gang per kommune.

- **2026.12.23** (v1.0.694):
  **Navn i 3D også rundt turer og topper, og langs flyturen** (eieren 2026-12-23: «turer og topper bør
  også vise navn slik som når vann er valgt … når ruter flys bør navn på ting vises langs flyturen»).
  Åpner du en topp i 3D, står navnene på de nærmeste vannene og toppene rundt, som rundt et vann. Åpner
  du en tur, står turens navn midt på turen, punktene den går mellom (f.eks. Åkrasanden og
  Stavasanden) og navnene på vann og topper like ved. Mens kameraet flyr veien eller turen, får det du
  flyr forbi navnet sitt, og navnene bytter seg ut underveis. Trykk på et vann for å gå dit, eller på
  en topp for høyden. Krever nett, som resten av 3D.

- **2026.12.23** (v1.0.692):
  **Ryddigere utseende: 13 forbedringer** (eieren 2026-12-22: «Ta alle i rekkefølge»).
  Når du åpner et vann, står statusen («Godkjent fiskevann · Sone …», «Fritt fiske», «Usikkert» eller
  «Ikke i fiskekartet») som en merkelapp rett under navnet, ikke halvannen skjerm ned. Forklaringen og
  kjøp av fiskekort står der de sto.

  Knappene har tre utseender i stedet for seks: fylt (hovedvalget), ramme (andre valg) og understreket
  lenke. Grønt brukes bare på «Logg fangst» og «Lagre». «Kopier nr.» og «Vis på kart» har derfor blå
  ramme, ikke grønn.

  Appen bruker fem skriftstørrelser (13, 14, 16, 18 og 21 px) og tre hjørneradier (8, 12 og 18 px) i
  stedet for rundt tjue av hver. Den minste teksten er 13 px. Tallene inne i figurene i Fisketider er
  ikke endret.

  Det som kan trykkes, er minst 44 px høyt: «Fra meg» og «Velg i kart», «Kjør hit i Google Maps», «Meld
  forhold her», filterknappene, fanene i infoboksen, lukkekrysset og «Vis på kart». Infoboksen er
  derfor litt høyere øverst enn før.

  Bunnmenyen er en fanelinje uten rammer. Den valgte fanen har farge og et felt bak ikonet. På bred
  skjerm står de tre fanene samlet i midten.

  Vipps-boksen er nøytral (lys blågrå med ramme) i stedet for rødlig, fordi rødt er forbeholdt fiskeforbud.

  Det som åpnes med et trykk («Meld forhold her», «Meld feil eller mangel her», «Vis detaljer», «Slik
  bruker du Fisketider», «Bli med på topplisten» og artsmenyen), har samme tegnede vinkel som vannlista,
  ikke nettleserens trekant.

  Fiskepanelet (fiskeknappen i kartet) er et ark nedenfra med håndtak og lukkekryss, som de andre
  panelene. «Marker vann jeg har fisket i» og «Vis mine fangstpunkt» har samme avkrysning som radene over.

  Knapper og overskrifter har tegnede strekikoner i stedet for emoji, som ser ulike ut fra telefon til
  telefon: «Finn kommunen der jeg er», «Bruk min posisjon», «Sett mål», rediger og slett i loggen,
  backup-knappene, overskriftene i «Regler & kort», fangstpunktene i kartet og tittelen. Merkene i Min
  logg, årsoppsummeringen, «Meld forhold her», erfaringskortene, forbudsboksen og været og fangstene i
  3D har også strekikoner (eieren 2026-12-23: «Ta det med emojiene etterpå, det betyr noe»). Et merke
  du har tatt, er blått; et du ikke har tatt, er grått.

  Fisketider, detaljer: klokkeslettene står i vanlig skrift med like brede tall, ikke i
  skrivemaskinskrift, og timetallene under tidslinjene er mørkere og litt større.

  En tom logg viser «Ingen fangster ennå» i stedet for fire nuller og en tom graf.

  «Regler & kort»: hver fiskekortsone er en gruppe du åpner, så de samme butikkene ikke står etter
  hverandre for hver sone.

  På bred skjerm er teksten i Fisketider holdt på en linjelengde som er grei å lese; figurene bruker
  fortsatt hele bredden. Ikke prøvd på en ekte telefon.

- **2026.12.23** (v1.0.683):
  **Litt mørkere blått vann** i flyfotokartet og i 3D (eieren: «Litt mørkere blå»).

- **2026.12.22** (v1.0.681):
  **Blått vann i flyfotoet og i 3D.** Sjø og innsjøer var nesten svarte i flyfotoet. Nå får de farge:
  mørkeblått ute på vannet, lysere og grønnere inn mot land, og små bølger og vindstriper. Det
  flyfotoet faktisk viser, står igjen: sandbunn og grunner, skjær, båter og skum i brenningene synes
  som før. Gjelder både flyfotokartet og «Se i 3D», også når du flyr veien eller turen. Fargen er lagt
  på av appen der Kartverkets kart har vann, og er ikke en del av flyfotoet; det står også under
  «© Kilder». Bølgene står stille: bølger som beveger seg, ville kostet mye batteri og gitt hakking
  på telefon.

- **2026.12.22** (v1.0.679):
  **Velg en topp fra en liste.** Trykk på turknappen og «Velg topp fra liste»: da får du de navngitte
  toppene i kommunen med høyde, i nedtrekk som står lukket. Øverst står «Topper med tur»: toppene der
  appen har en tur som går dit (et turforslag, eller en av turene fra Vindafjord kommune). På Karmøy er
  resten delt i Vest, Øst, Nord og Fastlandet, og i de andre kommunene etter høyde, med de høyeste
  først. Du kan søke på navn. Trykk på en topp for å se den i kartet; har appen en tur dit, står den
  øverst i infoboksen under «Tur hit». Lukker du toppen, kommer du tilbake til lista. Merkede ruter fra
  Kartverket regnes ikke som tur til en topp, for de har ikke noe oppgitt mål.

- **2026.12.22** (v1.0.677):
  **Velg et vann fra en liste.** Trykk på fiskeknappen og «Velg vann fra liste»: da får du alle vannene
  i kommunen uten å lete i kartet. Lista er delt i nedtrekk som står lukket, så det ikke blir for mye på
  en gang. På Karmøy er vannene delt i Vest, Øst, Nord og Fastlandet etter hvor de ligger, med vannene
  med fiskekort øverst i hver del. I de andre kommunene er de gruppert etter fiskerett (fiskekort, fritt
  fiske, usikkert, ukjent fiskerett og fiskeforbud). Du kan søke på navn eller art, for eksempel
  «gjedde». Trykk på et vann for å åpne det i kartet; lukker du det, kommer du tilbake til lista.
  Inndelingen av Karmøy er appens egen og grov: den følger fiskekartet for de godkjente fiskevannene,
  mens de andre vannene er lagt etter posisjon og kan ligge i feil del nær grensene.

- **2026.12.22** (v1.0.675):
  **Fisk og kart har byttet plass.** I knapperaden oppe til høyre i kartet står knappen for kart og
  flyfoto nå over fiskeknappen. Rekkefølgen er: min posisjon, kart eller flyfoto, fiske og turer.

- **2026.12.22** (v1.0.671):
  **Turene fra Vindafjord kommune er med i turlista.** Velg Vindafjord og trykk på turknappen: under
  «Turer fra Vindafjord kommune» står bygdene slik kommunen deler dem inn (Ølen, Ølensvåg, Bjoa,
  Vikebygd, Skjold, Vats, Sandeid, Vikedal og Imsland), og hver bygd åpnes som en nedtrekk. Trykk på en
  tur for å se den i kartet, med lengde, kommunens tid og vanskegrad, lenke til kommunens beskrivelse
  og «Fly turen i 3D». 72 av kommunens 125 turer er med. Kommunens turkart er bare bilder, så appen har
  lest stiene ut av det og valgt starten selv: P-merket i turkartet som gir en tur så lang som kommunen
  oppgir. Starten og traseen er derfor omtrentlige, og appen sier det. Turer der appen ikke fant stien,
  eller der lengden ikke stemte med kommunens, er ikke med; de står i
  [plans/vindafjord-kommuneturer.md](plans/vindafjord-kommuneturer.md). Turene er sett over mot kartet,
  men ingen av dem er gått.

- **2026.12.22** (v1.0.663):
  **Fly nærmere terrenget i 3D.** Mens kameraet flyr en tur eller veien til et vann, står det en ny
  knapp ved siden av farten: «Høyt» eller «Nært». Trykk på den for å bytte, også underveis. «Nært» er
  halve høyden over bakken, og kameraet flyr da halvparten så fort, så du rekker å se stien og
  terrenget. Turer under 2 km flys nært av seg selv, fordi hele turen ellers synes på én gang;
  velger du selv, huskes valget. Knappen står også under «Veien» når en vei vises. I bratte lier
  vipper kameraet litt brattere ned når bakken bak det er høyere enn kameraet, så det ikke ser inn i
  fjellsiden. Ikke prøvd på telefon.

- **2026.12.22** (v1.0.659):
  **Fjellvannene i Midtre Etnefjell (Etne) viser nå fiskekort.** Midtre Etnefjell Jakt- og fiskelag
  selger kortet på Inatur, og siden der har et kart over området. Appen har hentet grensa fra det
  kartet: 18 vann som ligger godt innenfor, blant dem Løkjelsvatnet, Grindheimsvatnet og
  Austmannavatnet, er grønne med lenke til kjøp på Inatur (dagskort 100 kr, ukeskort 200 kr, årskort
  500 kr i 2026) og reglene derfra i «Regler & kort». Grensa er grovt tegnet, så 11 vann som ligger
  nærmere den enn 300 m, er oransje (usikkert) med beskjed om å se kartet på Inatur først. Området
  går også inn i Sauda; de vannene er ikke med. Sørfjellet står ikke på Inatur, og vannene der vises
  fortsatt som «kontakt grunneier».

- **2026.12.22** (v1.0.653):
  **Turforslag i Haugesund.** Turlista i Haugesund har fått tre turforslag fra Haugesund
  Turistforening (DNT): «Haugesund på langs – originalen» fra Skokland over toppene i Byheiene til
  Skjenarefjellet, «den lange» fra Toskatjørn over Stora Trongjo, Steinsfjellet, Stakk og Jøtnafjell
  til Nuten og videre sørover, og Kyststien fra Killingøy til Kvalen. Bare navnet, lengden og stedene
  i foreningens beskrivelse er brukt; traseen har appen regnet ut gjennom stedene, så den er et
  forslag og ikke turens eget spor. «På langs»-turene er kortere i appen (10 og 15,9 km) enn
  foreningen oppgir (12 og 20 km), fordi Svartups og Ullvangtunet ikke står i Kartverkets stedsnavn og
  kilden ikke sier hvor turen ender etter den siste toppen. Kildens «Orkjå» er lest som Kartverkets
  «Arka». Dato, påmelding og buss for arrangementet er ikke med. Sju av foreningens åtte korte turer i
  Haugesund er ikke med ennå, fordi starten ikke står i Kartverkets stedsnavn. Ikke prøvd på telefon.

  **Nipastien i Sveio.** Turlista i Sveio har fått turforslaget «Nipastien: Stølen–Emberlandsnipen–Haukås»
  etter et turreferat fra Haugesund Turistforening. Appen har regnet traseen langs de merkede stiene
  og kom til 12,6 km; foreningen oppgir 12,5 km. Dagsturhytta Nipastova står ikke i Kartverkets
  stedsnavn og er ikke merket som punkt.

  **Lenker til turistforeningens turtips** står nå under turlista i Haugesund («8 fine turer i
  Haugesund»), Sveio (Nipastien) og Etne (hytte til hytte i Etnefjellene). Flerdagersturene i
  Etnefjellene er ikke lagt inn som turforslag: de går over kommunegrensa, og dagsetappene ligger alt i
  lista som merkede turer fra Kartverket.

- **2026.12.22** (v1.0.648):
  **Farten i «Fly rundt» byttes med en gang.** Trykket du på fartsknappen (Sakte, Normal, Rask) mens
  kameraet gikk rundt et vann i 3D, fortsatte det i gammel fart i opptil 15 sekunder før den nye
  farten slo inn, så det så ut som knappen ikke virket. Nå endrer farten seg i det du trykker.
  «Rask» holder også farten bedre på en treg telefon: før mistet kameraet litt tid tolv ganger per
  runde, nå fire.

- **2026.12.22** (v1.0.636):
  **Alle friluftsområdene til Friluftsrådet Vest er med i kartet**, også de 16 som manglet: Eikås,
  Glopsøya og Romsa i Vindafjord, ni i Tysvær (blant dem Hamnaren, Austerøy og Vesterøy), Nordre
  Vågholmen i Bokn, Vibrandsøy i Haugesund, Slettene i Sveio og Taraldsøya i Etne. Friluftsrådet har
  ingen veibeskrivelse til dem, så de står ved stedsnavnet hos Kartverket, med stiplet kant og
  teksten «Omtrentlig sted». De fleste ligger på øyer og holmer, og appen sier at du må regne med
  båt. Nå vises 43 områder i seks kommuner.

  **Etne: salgsstedene for fiskekort i Etnefjella er rettet** etter den nyeste oppføringen på
  etnefjellet.no. Kort for Midtre Etnefjell selges hos Sport 1 Etne og på Skarstølen parkering
  (2025); E. Grindheim & Sønn sto der i 2023 og 2024, men ikke i 2025. Sørfjellet har fortsatt
  sesongkort hos E. Grindheim & Sønn (2023). Prisene er de samme.

- **2026.12.22** (v1.0.633):
  **Sjøfiske på Utsira.** Slår du på «Sjøfiske fra land» på Utsira, viser kartet de fire plassene
  kommunen beskriver på siden «Fisking»: moloene i Nordvikvågen og Sørevågen (sei, lyr og torsk, og
  av og til makrell om sommeren), Spannanes og Helganes, som er skiltet fra Øygarden i Vikingløypa.
  Kommunen nevner også Vestremarka, men sier ikke hvor plassene der er, så den er ikke merket.
  Posisjonene er fra Kartverkets stedsnavn og høydedata og er omtrentlige. Ikke prøvd på telefon.

  **Skjoldastraumen** har fått bygdas egen side som kilde: fiske fra moloen i båthavna og ved bruene
  i Straumen, artene i fjorden og advarsel om sterk strøm.

  **Kvalen i Haugesund** er lagt inn som oransje forslag. I v1.0.623 ble neset utelatt fordi det ligger
  ved fredningssonen utenfor Kvaleelva. Det var for strengt: forskriften tillater stang og håndsnøre i
  sonen når du står mer enn 100 m fra elvemunningen, og infoboksen sier det. Appen har ingen kilde
  som den kan lenke til for at det fiskes der, derfor oransje.

- **2026.12.22** (v1.0.629):
  **Fiskene har fått små tegnefilmer.** Når du åpner et vann eller en sjøfiskeplass, spiller hver art
  en liten film i stedet for den enkle bevegelsen fra før. Hele kroppen svømmer med en bølge fra hode
  til hale, kroppen bøyer og strekker seg, ryggfinnen reiser seg, halen spiles ut, øynene følger med og
  blunker, og munnen åpner seg. Laksen bryter vannflata, går i en bue gjennom lufta og stuper ned
  igjen. Ørret, abbor og lyr følger en flue med blikket, tar sats og snapper den. Gjedda og steinbiten
  står på lur til en småfisk kommer forbi. Røye, karpe, ål, torsk og leppefisk blåser bobler og
  skvetter når den siste sprekker. Flyndra daler ned og rister seg ned i sanden, og makrell, sei og
  stingsild kommer i stim og slår en saltomortale. Fisken i håven spreller når en fangst lagres.
  Tegningene av artene er de samme som før, og hver film ender i den vanlige tegningen, der fisken
  puster rolig og slipper en boble av og til. Har du slått av bevegelse på telefonen, står fiskene
  stille som før.

- **2026.12.22** (v1.0.627):
  **Tips om en fiskeplass som mangler.** Kjenner du en sjøfiskeplass som ikke står i kartet? Slå på
  «Sjøfiske fra land» under fiskeikonet, velg «Tips om en fiskeplass som mangler» og trykk i kartet der
  plassen er. Skriv hva stedet heter og litt om plassen, og send. Bare navnet, teksten og punktet du
  trykket på sendes, ikke hvem du er eller hvor du er. Appens eier leser tipset og godkjenner det før det
  vises for andre, og kan rette teksten først. Godkjente tips vises som lilla merker blant
  sjøfiskeplassene, merket «Tips fra en bruker» og «Ikke kontrollert mot en kilde», så de ikke blandes
  med plassene som har en kilde. De åpnes som andre sjøplasser, med flo og fjære, veien dit og logging
  av fangst. Tipsene gjelder kommunen du har valgt, og høyst fem tips kan sendes fra samme nett per døgn.

- **2026.12.22** (v1.0.623):
  **Flere sjøfiskeplasser, og oransje forslag.** Fire plasser til har en kilde som sier at noen har
  fisket der: Skjoldastraumen og Svebakken i Tysvær, svabergene ved Buavåg i Sveio (lyr og småsei) og
  Ølsvågen i Vindafjord. I tillegg viser kartet seks **forslag** i oransje: Dragavika i Tysvær, Leirvågen,
  Holsvika og Ryvardsneset i Sveio, og Steinsvikene (Are) og Ognahabn i Bokn. Det er offentlige steder
  ved sjøen der appen ikke har funnet noen kilde for fiske. Infoboksen sier tydelig at plassen ikke er
  bekreftet, og tegnforklaringen teller forslagene for seg. Dybden ved forslagene er lest av Kartverkets
  dybdekurver og er grov. Steder i fredningssoner og havner er ikke foreslått: Kvalen i Haugesund er
  utelatt fordi neset ligger i fredningssonen ved Kvaleelva. Ikke prøvd på telefon.

- **2026.12.22** (v1.0.620):
  **Sjøfiske fra land i seks kommuner til.** Under fiskeikonet kan du nå slå på «Sjøfiske fra land» også
  i Vindafjord (17 plasser), Haugesund (3), Tysvær (3), Sveio (2), Bokn (2) og Etne (1). Ingen av
  kommunene har et sjøfiskekart slik Karmøy har, så plassene er de stedene der en kilde sier at det
  fiskes: Vindafjord kommunes side om fiske i sjø, Friluftsrådet Vest, en lokal turblogg og brosjyren
  Fritidsfiske (2013) slik Haugesunds Avis gjengir den. Infoboksen viser kilden med lenke, fisken kilden
  nevner, parkering der den er oppgitt, flo og fjære, og fredningssonen når plassen ligger ved en elv
  med laks eller sjøørret. «Regler & kort» har fått reglene for fiske i sjøen i hver kommune
  (100-metersonen, vårfredningen i Ryfylkefjordene og fredningssonene), med lenke til forskriftene.
  Teksten er appens sammendrag av kilden og kan være utdatert, og merket i kartet kan ligge et stykke
  fra der du faktisk fisker. Utsira har fortsatt ingen sjøfiskeplasser i appen.

- **2026.12.22** (v1.0.616):
  Den gamle adressen (karmoyfiske.hallgeirolsen.com) sender nå rett videre til **turogfisk.no**, i
  stedet for å vise meldingen om at appen har flyttet. Lenker til et bestemt vann og kommunen du
  hadde valgt, følger med. Uten nett virker den lagrede appen på den gamle adressen som før. Det
  som eventuelt er logget på den gamle adressen, følger ikke med.

- **2026.12.22** (v1.0.613):
  Hovedadressen er nå **turogfisk.no**. Den gamle adressen viser samme app og virker som før.
  Åpner du appen på den gamle adressen, står det nederst at **appen har flyttet til turogfisk.no**,
  med en oppskrift på hvordan du tar med loggen: ta backup i Min logg der, og gjenopprett den på den
  nye adressen. Meldingen kan skjules og kommer igjen etter en uke. På turogfisk.no vises den ikke.

- **2026.12.22** (v1.0.608):
  **3D er prøvd i de sju nye kommunene, og tre feil er rettet.** Vann, topper, merkede turer og «Fly
  veien» virker i Bokn, Haugesund, Sveio, Utsira, Vindafjord, Etne og Tysvær, også høyt til fjells.
  Flyfotoet i 3D ble uklart med meldingen «Noen kartbilder lastes ikke» når du zoomet helt inn:
  kartet ba om et nivå Esri ikke har. Nå forstørres det dypeste nivået som finnes, som i det vanlige
  kartet. En kort stibit (noen titalls meter) åpnes ikke lenger helt innpå, så du ser hvor den
  ligger. På Utsira åpner 3D nær nok til at øya fyller skjermen i stedet for å være en prikk i havet.

- **2026.12.22** (v1.0.605):
  **Friluftsområder i kartet** i Bokn, Haugesund, Sveio, Tysvær, Vindafjord og Etne: 27 offentlige
  områder som Friluftsrådet Vest forvalter, som rosa firkanter. Trykk på en for navnet og lenke til
  Friluftsrådets side om området. De kan slås av under fiskeikonet. Appen har ikke funnet noen liste
  over sjøfiskeplasser i disse kommunene, så områdene er ikke merket som fiskeplasser: de er steder
  der alle kan komme til sjøen eller vannet. Merket står der Friluftsrådets veibeskrivelse ender,
  ofte ved parkeringen. 16 områder uten veibeskrivelse, mest holmer, vises ikke. «Regler & kort»
  forklarer merket og viser minstemålene i sjøen.

  Bare dokumentasjon: eieren har sett på Vindafjord, Etne og Tysvær på mobil, og notatene sier det.

- **2026.12.22** (v1.0.598):
  **Sjekken «Publisert og svarer» blir ikke lenger rød uten grunn.** Ingenting er endret i appen.
  Sjekken ble rød to ganger 22.12. (etter PR 168 og PR 172) fordi den spurte mens Cloudflare ennå
  la ut den nye versjonen: noen servere svarte med nye filer og andre med gamle. Nå venter den til
  den nye versjonen er sett tre ganger på rad, og en spørring som feiler, prøves på nytt hvert tiende
  sekund i inntil to minutter. Mangler en fil fortsatt da, blir sjekken rød som før.

- **2026.12.22** (v1.0.595):
  Appen kobles til den nye adressen **turogfisk.no**. Den gamle adressen virker som før, og loggen
  din ligger fortsatt der: fangster og bilder følger adressen, så bli på den gamle til du har
  flyttet loggen med backup. Oppskriften står i `docs/domene.md`.

- **2026.12.22** (v1.0.593):
  **Vindafjord, Etne og Tysvær kan velges** med kommuneknappen i tittelen. Vannene er de som har navn
  hos Kartverket (Vindafjord 213, Etne 158, Tysvær 235), med turstier og topper fra Kartverket og
  arter fra GBIF. Fiskekort og fritt fiske vises bare der appen har lest kilden selv; resten står
  som «kontakt grunneier». Navn og telefon til privatpersoner vises ikke: der selgeren er en
  grunneier, lenker appen til kommunens side.

  **Vindafjord** (kommunens side «Fiske i ferskvatn» og Inatur): fiskekort i Vatsvassdraget
  (Vatsvatnet, Landavatnet, Røyrtjørna), Fjellgardsvatnet, Øklandsvatnet, Bjordalsvassdraget
  (Bjordalsvatnet, Holmavatnet, Longåsdalsvatnet) og Grautvatnet, med prisene kommunen oppgir. Fritt
  fiske (blå) i Ølmedalsvatnet, Børkjelandsvatnet, Gjerdesdalsvatnet og Malasetvatnet.
  Stokkadalsvatnet er oransje (usikkert): kommunen oppgir fritt fiske bare fra én eiendom.

  **Etne** (Stordalsvatnet Fiskelag, kommunens side og etnefjellet.no): fiskekort i Stordalsvatnet
  med priser og kjøp på Inatur eller Perfish. «Regler & kort» sier hvor kortene for Etnefjella
  selges og hva de koster; kildene sier ikke hvilke fjellvann som hører til hvert område, så de
  står som «kontakt grunneier».

  **Tysvær:** det er ikke funnet noen offisiell kilde for fiskekort, så alle vann står som
  «kontakt grunneier».

- **2026.12.22** (v1.0.587):
  **Haugesund, Sveio og Utsira** kan nå velges i kommunevalget.

  **Haugesund** (50 vann): Haugesundskortet er et gratis fiskekort fra Haugesund og Omegn Jeger- og
  Fiskerforening for Eivindsvatnet, Gåsavatnet, Toskatjørn og Løkavatnet, og bestilles på Inatur. Kommunen ber
  om fangstrapport til foreningen uansett hvor du fisker. Stakkastadvatnet og Krokavatnet
  (drikkevann), Tornesvatnet (vasspest) og de fire vannene i Kvalavassdraget er røde: der er det
  ikke lov å fiske. Vigdarvatnet har fiskekort fra Vigdar Grunneigarlag. Kommunen kaller
  Toskatjørn privat, mens foreningen har det med i kortet: appen viser det som godkjent med kortet
  og sier hva kommunen skriver. Vann foreningen kaller private, og vann ingen kilde nevner, står som
  «kontakt grunneier».

  **Sveio** (200 vann): de 16 fiskeplassene i Vigdar Grunneigarlags oversikt over Vigdarvassdraget
  er grønne, med lenke til fiskekortet på Inatur og prisene som sto der 22.12.2026. Fisk over 500 g
  skal settes tilbake. Medlemmer av Sveio Jakt, Fiske og Naturvern Forening fisker gratis i
  Vigdarvatnet. De andre vannene står som «kontakt grunneier».

  **Utsira** (2 vann): appen har ikke funnet noen kilde for ferskvannsfiske på øya, så Måkskitmyra
  står uten opplysninger om fiskerett. Laugarvatnet er drikkevann ifølge kommunen og er oransje. «Regler & kort» gjengir det kommunen skriver om sjøfiske fra moloene og på Spannanes.
  Turene og toppene er med.

  **Ny farge: oransje for usikre vann.** Et oransje vann med «?» betyr at kildene er uklare eller
  uenige. Trykk på vannet for å lese hva de sier, og spør før du fisker. Først ute er Laugarvatnet på
  Utsira: det er drikkevann, men ingen kilde sier om det er lov å fiske der. Fargen står i
  tegnforklaringen bare i kommuner som har slike vann.

  Alle tre har merkede turer fra Kartverkets turrutebase og topper fra Kartverket. Ingen av dem har
  sjøfiskeplasser i kartet eller turforslag ennå. Navn og telefonnummer til privatpersoner vises ikke.

  De største vannene (Kartverkets type «innsjø», som Vigdarvatnet) manglet i importen og er nå med.

- **2026.12.22** (v1.0.578):
  **Søk i alle kommunene.** Kommunevalget (kommunenavnet øverst) har fått et søkefelt: skriv navnet
  på et vann eller en topp, og du får treff fra alle kommunene som er klare. Trykker du på et treff
  i en annen kommune, bytter appen dit og åpner vannet eller toppen. Søkeregistrene er små og hentes
  først når du søker, så appen starter like raskt som før.

- **2026.12.22** (v1.0.572):
  Planene: hjelpeside med bruksanvisning er ført opp som gjøremål. Ingen endring i appen.

- **2026.12.22** (v1.0.570):
  Planene: nattlig kopi av databasen er ført opp som gjøremål. Ingen endring i appen.

- **2026.12.22** (v1.0.567):
  Den lange kildeteksten nederst i 3D ligger ikke lenger åpen mens kartet lastes. Den dekket en stor
  del av skjermen hver gang 3D åpnet. Kildene står der fortsatt: trykk ⓘ nede til høyre i 3D, eller
  «© Kilder» i appen.

- **2026.12.22** (v1.0.557):
  Kommunevalget har fått knappen **«Finn kommunen der jeg er»**. Den bruker posisjonen din til å
  finne kommunen du står i, og merker den i lista. Appen bytter ikke selv; du trykker på kommunen.
  Er kommunen ikke klar ennå, eller utenfor Haugalandet, står det. Posisjonen sendes til Kartverket
  bare når du trykker på knappen, og lagres ikke.

- **2026.12.22** (v1.0.555):
  **Appen heter nå Tur og Fisk, og du velger kommune.** Trykk på kommunenavnet øverst (ved siden av
  tittelen) for å bytte. Karmøy er som før og er valgt når du ikke har valgt noe selv. **Bokn** er
  første nye kommune; Haugesund, Tysvær, Sveio, Vindafjord, Etne og Utsira står som «Kommer».
  Bare den valgte kommunens vann, turer og topper lastes, så appen er ikke blitt tyngre. Bytte av
  kommune krever nett første gang; etterpå virker den sist valgte kommunen uten nett. Loggen,
  erfaringene og bildene dine er de samme uansett kommune og røres ikke når du bytter.

  Bokn: 35 vann med navn hos Kartverket. Etter kommunens svar (desember 2026) er det fiskekort i
  Vatnalandsvatnet, fiskeforbud i Torlandsvatnet (drikkevann) og fritt fiske i de andre. Fritt fiske
  er en ny status med blå farge. Spørsmål om fiskekort går til servicetorget i Bokn kommune; appen
  viser ikke navn eller telefonnummer til privatpersoner. Arter fra GBIF i 21 av vannene, én merket
  tur (Hognåsen) og 60 topper. Bokn har ikke sjøfiskeplasser, turforslag eller kommunalt stikart i
  appen ennå, og de delene vises ikke der.

  For den som vedlikeholder: det som gjelder én kommune, står i `public/kommuner/<id>.js`,
  vannlistene i `scripts/kommuner/<id>.mjs` og dataene i `public/data/<id>/`. Oppskriften for en ny
  kommune står i `docs/ny-kommune.md` (avsnitt 10), og oppskriften for de nye domenene i
  `docs/domene.md`. Domenene er ikke koblet til ennå; adressen er den samme som før.

- **2026.12.22** (v1.0.553):
  Bare dokumentasjon: Google-kart ble vurdert for 3D og «Fly veien» 21.12 og ikke tatt inn. Appen
  bruker samme kart som før. Funnene står i `plans/mindre.md`.

- **2026.12.22** (v1.0.549):
  Bare dokumentasjon: sesjonsnotatet har fått oppsummeringen av S5, B7, F7, T4 og F4 (PR 162).
  Den eldste oppsummeringen er flyttet uendret til `docs/arkiv/sesjonsnotat-2026-12.md`.

- **2026.12.22** (v1.0.545):
  Fisketider viser svaret først: én stor linje øverst med det beste vinduet som ikke er over, for
  eksempel «Best i dag 08:49 til 10:52», med grunnen under. Er dagens beste over, står det «Best
  resten av dagen», og er alt over i dag, gjelder linja i morgen. Under står de andre gode tidene
  samme dag og det beste vinduet hver av de to neste dagene. Tidslinja, døgnfiguren, forklaringen og
  tabellen for tre dager ligger nå bak «Vis detaljer». Guiden nederst forklarer den nye linja.

  Panelet har fått en myk kant nederst som viser at det står mer under, så en avkuttet linje ikke
  ser ut som om den ligger bak bunnmenyen.

- **2026.12.22** (v1.0.537):
  3D viser nå vannene fra appens egen database på telefonen, akkurat som kartet. Har du selv merket et
  vann som del av en fiskekortsone, ser du det også i 3D: prikken er hvit med stiplet grønn kant (ikke
  grønn som kommunens fiskekortvann), og under navnet står «Din egen merking: … – ikke bekreftet av
  kommunen».

  Turer andre har delt («Meldt av brukere» i turlista), vises nå også uten nett. Appen husker lista
  fra sist den hadde dekning.

  Bak kulissene: lista over arter, varseltyper og hva en retting kan gjelde står nå ett sted
  (`public/lister.js`) i stedet for tre, så de ikke kan bli ulike i appen, på godkjenningssiden og på
  serveren. Etter hver publisering sjekker GitHub automatisk at den nye versjonen er ute, og at
  forsiden, serveren og kartbildene svarer (sjekken «Publisert og svarer»).

  Utviklingsverktøy (ingenting i appen er endret): `wrangler` er oppdatert fra 4.165 til 4.176,
  og dermed er de tre alvorlige sårbarhetene `npm audit` meldte (i `ws`, brukt av `miniflare`), borte.
  `typescript` er fjernet fra `package.json` fordi ingenting bruker det. `vite` står igjen: vitest
  krever at den er installert (uten den starter ikke testene).

- **2026.12.22** (v1.0.523):
  Bare dokumentasjon: planen for den felles appen for Haugalandet har fått med det nye navnet og
  domenene `turogfisk.no` og `turogfisk.com`.

- **2026.12.22** (v1.0.517):
  Bare dokumentasjon: alt som gjenstår, står nå i én liste, `plans/README.md`, med lenker til
  planene. Den gamle gjøremålslista (`plans/todo.md`) er slettet, og sesjonsnotatet og
  `plans/mindre.md` viser til lista i stedet for å ha sin egen. Øverst står neste oppgave: én felles
  kodebase for Karmøy og Haugalandet, der kommunen kan velges i appen. Arkitekturoversikten i `DESIGN.md` nevner nå alle filene, også
  delene av serveren, og sier ikke lenger at databasen på serveren kan slettes (den er i bruk).

- **2026.12.22** (v1.0.515):
  På telefon og nettbrett er knappene pluss og minus tatt bort fra kartet. Du zoomer med to fingre
  eller dobbelttrykk, og knappene tok bare plass. Med mus står de som før.

- **2026.12.21** (v1.0.513):
  Når appen åpnes, står det «Henter vannene …» midt i kartet til vannene er tegnet. Før var kartet
  bare tomt mens appen startet. Meldingen vises ikke når appen starter på under et halvt sekund.

- **2026.12.21** (v1.0.510):
  Raskere oppstart: databasen i appen (den største delen, ca. 1,5 MB) hentes nå samtidig med resten
  av appen. Før startet den først når alle de andre filene var hentet. I en måling med etterlignet
  mobilnett kom vannene i kartet etter 2,8 sekunder mot 3,6 før. Ikke målt på telefon.

- **2026.12.21** (v1.0.508):
  Mindre trengsel i kartet: når hele Karmøy vises, er merkene for vannene små, så de ikke dekker
  hverandre. De vokser når du zoomer inn, og har full størrelse som før når du er nær. Vannet du har
  valgt, vises alltid i full størrelse.

- **2026.12.21** (v1.0.506):
  Bare dokumentasjon: sesjonsnotatet er kortet ned fra over 1 000 til rundt 130 linjer. Eldre
  oppsummeringer ligger uendret i `docs/arkiv/sesjonsnotat-2026-12.md`.

- **2026.12.21** (v1.0.504):
  For appens eier: på enheten der nøkkelen er lagt inn, får kartet en rund knapp med hake nederst i
  knapperaden. Den åpner godkjenningssiden og viser et rødt tall når noe venter (nye arter, turer,
  rettinger og kallenavn). Er køen full (300), sier knappen at nye innmeldinger avvises. Appen spør
  når den åpnes og når den hentes fram igjen, høyst hvert tiende minutt. Andre ser ikke knappen.

- **2026.12.21** (v1.0.502):
  Bare opprydding i koden, ingenting skal se annerledes ut: fila bak 3D-siden (1 500 linjer) er delt i
  sju mindre filer (felles tilstand, sol og vær, kartbildene, ringer, veien og kameraet, turer og
  topper), slik hovedfila for kartet ble delt tidligere. Kartet og 3D spør nå også databasen om hvilke
  topper du har vært på, med samme kode.

- **2026.12.21** (v1.0.500):
  Bare testene: prøvedataene for flo og fjære startet en time fram i tid, så tre nettlesertester
  feilet mellom kl. 23 og 24 (ingen tider «i dag»). De starter nå elleve timer tilbake, slik kilden gjør.

- **2026.12.21** (v1.0.499):
  En adresse som ikke finnes, gir nå en vanlig «Fant ikke siden» med lenke til kartet. Før fikk du
  forsiden uansett hva du skrev, også når appen ba om en fil som manglet. Da kunne forsiden bli
  lagret som om den var den fila, og feilen ble vanskelig å oppdage. Appen selv bruker bare
  adresser med #, så ingenting i den er endret.

- **2026.12.21** (v1.0.497):
  Godkjenningssiden er sikrere. Etter 20 forsøk med feil nøkkel fra samme sted på ett døgn stoppes
  alle forsøk derfra til neste dag, også med riktig nøkkel, så nøkkelen ikke kan gjettes ved å
  prøve seg fram. Kommer du selv borti det, virker siden igjen dagen etter, eller med en gang fra
  et annet nett (for eksempel mobilnett). Siden laster nå bare appens egne skript, kan ikke vises
  inne i en annen nettside og sender ikke adressen sin videre. Hele appen ber nettleseren om ikke
  å gjette filtyper. Rettet samtidig: ved feil nøkkel ble «Henter …» stående i stedet for
  meldingen «Feil nøkkel.».

- **2026.12.21** (v1.0.495):
  Bare dokumentasjon: sesjonsnotatet sier at eieren har bekreftet at «Fly veien» til Kalstø ser bra ut
  etter v1.0.468. Appen er ikke endret.

- **2026.12.21** (v1.0.487):
  Går noe galt i appen som ingen del av den tar seg av, får du nå en kort melding («Noe gikk galt i
  appen …») i stedet for at appen bare slutter å svare. Det gjelder både kartet og 3D. Eieren ser
  antall slike feil per dag, og hvilken fil de kom fra, på statistikksiden. Bare filnavnet telles
  (for eksempel «turkart»): ikke feilmeldingen, ikke noe fra loggen din og ingen id for deg eller
  telefonen, og ingenting når nettleseren ber om å ikke bli sporet. Nettfeil og støy fra nettleseren
  hoppes over. «Regler & kort» sier fra om tellingen.

- **2026.12.21** (v1.0.485):
  Turforslagene («Martasetrå fra Vea» og de andre) virker nå uten nett også første gang. Fila med
  forslagene manglet i lista over det appen lagrer for bruk uten nett, så den ble først lagret etter
  at du hadde åpnet turlista med nett. Feilen ble funnet av en ny automatisk test som følger alt
  forsiden laster og stopper publiseringen når en fil mangler i lista. Det erstatter en regel som
  måtte huskes for hånd.

- **2026.12.21** (v1.0.483):
  Ingen synlig endring i appen. Tabellene i databasene (loggen på telefonen og det delte på
  serveren) kan nå endres trygt. Før ble tabellene bare laget hvis de manglet, så en endring i en
  tabell som allerede fantes, ville aldri nådd telefonene. Nå er endringene nummererte
  (`public/skjema.js` og `worker/skjema.js`): appen kjører dem den mangler når den starter, én om
  gangen, og ruller tilbake en endring som feiler. Første endring er tabellene slik de er i dag, så
  ingenting flyttes eller skrives om nå. En test stopper den som prøver å endre en endring som
  allerede er publisert.

- **2026.12.21** (v1.0.479):
  Appen rydder sjeldnere i de lagrede kartbildene. Før listet den opp alle lagrede bilder (opptil
  1 500) hver gang et nytt kartbilde ble lagret, for å se om noen måtte slettes. Nå skjer det høyst
  en gang i minuttet. Målt i Chromium på en PC: å liste 1 500 bilder tar om lag 18 ms, mot 1 ms for
  å lagre ett bilde, så i 3D og «Fly veien», der det kommer mange bilder i sekundet, slipper appen
  mesteparten av det arbeidet. Ikke målt på telefon, og ikke målt om selve flyturen går merkbart
  jevnere.

  Testen «turer: ingen i kartet før du velger en» venter nå på at appen har startet etter en ny
  lasting, som de andre testene. Den feilet to ganger på GitHub fordi oppstarten der tok over fem
  sekunder. Hvorfor oppstarten av og til er så treg der, er ikke funnet; lokalt tar den under ett
  sekund.

- **2026.12.21** (v1.0.476):
  Rettet: i «Lag egen tur» ble navnet du holdt på å skrive på et punkt, tømt hvis gangveien ble
  ferdig regnet ut mens du skrev. Da skjedde det ingenting når du trykket «Lagre navnet». Feilen
  ble funnet fordi testen for dette feilet på GitHub, der maskinen var tregere enn vanlig.

- **2026.12.21** (v1.0.475):
  «Flytt til ny telefon» tåler nå store logger med mange bilder. Før leste serveren hele den
  krypterte kopien inn i minnet før den ble lagret, og en stor logg kunne bruke opp
  serverens minne (128 MB) midt i opplastingen. Nå går kopien som en strøm rett til lageret. Grensen er fortsatt
  95 MB, men appen sier fra om en for stor logg før den begynner å sende, og en stor logg får
  lengre tid på seg på treg linje (før ble alt avbrutt etter to minutter). Prøvd med 90 MB mot en
  lokal utgave av serveren og lageret (Miniflare); ikke prøvd med en så stor logg fra en telefon.

- **2026.12.21** (v1.0.473):
  Ingen synlig endring i appen. Opprydding i koden etter gjennomgangen av hele appen: `app.js` var
  blitt dobbelt så stor på tre dager (1 985 linjer) og er delt. Turene i kartet ligger nå i
  `turkart.js`, «Lag egen tur» i `egentur.js`, toppene i `toppkart.js` og knappene for backup og
  «Flytt til ny telefon» i `flytt.js`. `app.js` er 1 105 linjer. Mindre filer gir færre kollisjoner
  når flere ting endres samtidig. Det som gjenstår etter gjennomgangen, står i
  `plans/gjennomgang.md`.

- **2026.12.21** (v1.0.471):
  Ingen synlig endring i appen. Nye automatiske tester for det som beskytter loggen din
  (`e2e/backup.e2e.mjs`): backup og gjenoppretting gir tilbake alle fangster, erfaringer, egne
  sonemerkinger, toppbesøk, egne turer, egne steder, sesongmål og bilder; en eldre backup beholder
  det den ikke kjenner til; loggen står urørt når du svarer nei eller fila er feil; og «Flytt til ny
  telefon» går gjennom den ekte serverkoden med hele loggen og bildene, også når koden er utløpt.

  «Tester» på GitHub: 3D-testene er delt i to jobber per skjermstørrelse med én test om gangen (to
  3D-sider samtidig på samme maskin gikk dobbelt så tregt), og nye testfiler kommer med av seg selv.

- **2026.12.21** (v1.0.469):
  Ingen synlig endring i appen. De automatiske testene («Tester» på GitHub) går nå i flere jobber
  side om side i stedet for én lang: enhetstestene for seg, og nettlesertestene for appen og 3D hver
  for seg på mobil og bred skjerm. Før tok sjekken 17–20 minutter. Samlesjekken `tester` er grønn
  bare når alle jobbene er det. En ny push til samme pull request avbryter kjøringen som er i gang.

- **2026.12.21** (v1.0.467):
  «Fly veien» på lange ruter (Kalstø): «Fortsett» etter en stopp underveis hentet kartbildene for hele
  veien fra starten på nytt før den kom til bildene foran kameraet. Etter 20 km var det over 2000
  bilder, og imens krøp kameraet i minstefart over uklar bakke («stopper nesten opp», eieren). Nå
  hentes bare veien videre fra der kameraet står, så turen fortsetter i full fart.

  Kartbildene som hentes på forhånd, ble på bred skjerm og i høy fart glemt før kameraet kom fram
  (420 av 1871 på veien Skudeneshavn–Kalstø) og måtte hentes på nytt. Nå hentes aldri flere foran
  kameraet enn minnet rommer, og minnet er større.

  Et kartbilde eller en høydeflis som ikke får svar innen 15 sekunder, gis opp, så én forespørsel som
  henger ikke kan holde flyturen igjen. Om natta ble alle kartrutene som nattlyset bruker til å finne
  vann, liggende i minnet (ca. 150 MB etter 20 km); nå huskes de 150 siste.

- **2026.12.21** (v1.0.465):
  Bare dokumentasjon: sesjonsnotatet oppsummerer hele økta 2026-12-21 (turdelen, serverdelen,
  sjøarter, «Fly veien», mellomlagring, fiskeknappen, infoboksen, `kommune.js`, Bokn og Google 3D),
  hva som gjenstår, og at neste økt starter med en gjennomgang av hele appen. Appen er ikke endret.

- **2026.12.21** (v1.0.457):
  Ingen endring i appen. Nettlesertesten for «Fortsett» i «Fly veien» venter ikke lenger på at
  kameraet har begynt å fly: uten skjermkort på GitHubs maskiner kunne det ta over et minutt, og
  testen feilet første gang.

- **2026.12.21** (v1.0.454):
  «Fortsett» i «Fly veien» står nå også i panelet når du stopper før kameraet har begynt å fly
  (mens kartet lastes); da begynner den fra starten.

  Nettlesertesten for «Fortsett» kunne feile på GitHubs maskiner fordi «Laster kartet …» varte kortere
  enn testen rakk å se; nå huskes teksten fra start. Testene på GitHub får 30 minutter i stedet for
  20, fordi 3D-testene uten skjermkort tok nesten hele tiden.

- **2026.12.21** (v1.0.452):
  «Fly veien» i 3D henter nå kartbildene langs veien foran kameraet, så bakken er skarp når kameraet
  kommer dit. Før ba kartet om hvert bilde først i det det skulle vises, og i fart kom det for sent:
  bakken ble uklar eller tom («grå ruter underveis»). Går nettet tregt, sakker kameraet farten til
  bildene er hentet, i stedet for å fly over tomme ruter.

  Kameraet følger veien i én jevn bevegelse med myke svinger. Før gikk det i rette steg på 150 meter
  med en liten stans mellom hvert. Om dagen lager appen heller ikke lenger nattlys-bildene, som ikke
  synes i dagslys og tok tid mens kameraet fløy.

  Stopper du «Fly veien» underveis, står det «Fortsett» i panelet. Den flyr videre derfra du stoppet;
  «Fly veien» under «Veien» begynner fra starten som før.

- **2026.12.21** (v1.0.442):
  Egne navn på punktene i «Lag egen tur»: trykk på et punktnavn i boksen og skriv ditt eget, f.eks.
  «Parkeringsplassen». Stedet huskes på enheten og er med i backup. Når du lager en ny tur, står
  stedene dine i kartet; et trykk på et av dem, eller like ved, legger stedet til i turen med navnet.
  «Glem stedet» fjerner det igjen.

  Tur til en topp: hver topp har knappen «Lag tur hit». Trykk så i kartet der du starter (eller på et av
  stedene dine), og appen regner gangveien til toppen. Turen kan lagres og flys i 3D som andre egne turer.

- **2026.12.21** (v1.0.437):
  Plan, ingen endring i appen: «Flytt til ny telefon» skal mellomlagre i EU i stedet for i Nord-Amerika
  (`plans/overforing-eu.md`). Ikke gjort ennå.

- **2026.12.21** (v1.0.433):
  Knappene under «Vis veien hit» står nå på én linje, også på mobil. Tekstene er kortere: «Fra meg»,
  «Fra sist», «Velg i kart» og «Skjul».

  Ved siden av stedsnavnet i infoboksen for vann og sjøfiskeplasser står en liten «3D»-knapp. Den
  erstatter «Se i 3D» nederst i infoboksen.

  Sjøfiskeplassene viser nå alltid fiskene som nevnes der, med figurer slik som for ferskvann. Før
  kom de bare fram når «Sjøfiske fra land» var slått på.

- **2026.12.21** (v1.0.426):
  Alt som er laget for Karmøy, er samlet i én konfigurasjonsfil, `public/kommune.js`: navn,
  kommunenummer, kartområde, værpunkt, fiskekortsoner, kjøpesteder, grunneierlag, kommunens lenker og
  stikartet. Appen, serverdelen og skriptene som henter vann, turer og topper leser derfra, så
  kjøpestedene ikke lenger står to steder. Appen ser ut og virker som før.

  Ny veiledning for å sette opp appen for en annen kommune: [docs/ny-kommune.md](docs/ny-kommune.md).
  Den samler datakildene med lisenser, skriptene som lager vann, sjøplasser, turer og topper,
  oppsettet i Cloudflare (Worker, D1, mellomlagring, `ADMIN_NOKKEL`), godkjenningssiden, hva som står
  i konfigurasjonsfila, og hva som fortsatt må byttes andre steder.

- **2026.12.21** (v1.0.400):
  Punktene i «Lag egen tur» får navn etter nærmeste stedsnavn hos Kartverket, f.eks. «Vaulen» eller
  «sør for Strigvatnet», i stedet for «Punkt 1», «Punkt 2». Uten nett, eller når det ikke er noe navn
  innen 500 meter, beholder punktet nummeret. Posisjonen til punktet sendes til Kartverket for å
  finne navnet (står under «© Kilder»).

  Stedsnavnene som brukes, står som små etiketter i kartet der stedene ligger, mens turen vises.
  Kartet viser ikke alle navnene selv, så «sørøst for Buavassdalen» var vanskelig å forstå uten.

  3D viser navnet på turen din og stedsnavnene øverst, ikke «Gåtur» og «Punkt → Punkt → Punkt».
  Turer du har lagret før, får stedsnavn i 3D når du åpner dem.

- **2026.12.21** (v1.0.401):
  Flytt til ny telefon: under «Backup» i Min logg kan du sende loggen og bildene til en ny telefon med
  en kode. Den gamle telefonen krypterer alt før det sendes og viser en kode på tolv tegn; på den nye
  skriver du koden og får alt over. Serveren kan ikke lese innholdet, og kopien slettes når den er
  hentet, og uansett etter 24 timer. Loggen blir liggende på den gamle telefonen også.

- **2026.12.21** (v1.0.395):
  «Vis veien hit» står nå rett under stedsnavnet i infoboksen for vann og sjøfiskeplasser, med mindre
  knapper enn før. «Fra min posisjon» er den fylte knappen. Den store knappen «Veibeskrivelse»
  (Google Maps) er borte. Under veivalget står i stedet en liten lenke, «Kjør hit i Google Maps», til
  når du vil kjøre bil med stemmenavigasjon.

  «Gode tider i dag» er flyttet ned i fanen «Info», rett under fiskene som finnes i vannet.

- **2026.12.21** (v1.0.420):
  Artsmenyen under fiskeikonet heter nå «Arter sjø» når bare sjøfiske er valgt, «Arter ferskvann»
  når bare ferskvannsfiske er valgt, og «Alle arter» når begge er på. Før sto det «Fiskearter Alle»
  uansett. Velger du arter, står de etter tittelen som før.

- **2026.12.21** (v1.0.384):
  «Lag egen tur» spør nå om du mente toppen når du trykker like ved en (innen ca. 250 meter):
  «Mente du toppen Søre Sålefjell, ca. 132 moh.? Gå til toppen». Trykker du på knappen, går turen
  helt opp til toppen i stedet for å stanse der du traff kartet.

  En lagret tur kan forlenges eller endres: åpne turen og trykk «Forleng eller endre turen». Turen
  åpnes igjen med punktene sine, så du kan legge til flere, angre de siste og lagre. Endringene
  lagres over den gamle turen.

  3D: når en tur vises, står «Fly turen» framme ved siden av «Fly rundt». Før lå den som «Fly veien»
  under knappen «Veien», der den var vanskelig å finne.

  Knip med to fingre zoomer nå bare kartet, ikke hele siden. På iPhone zoomet hele siden når en finger
  traff en boks eller knapp, så boksen for «Lag egen tur» forsvant helt eller delvis ut av skjermen.

  «Lag egen tur» lager ikke lenger en blindvei ved et punkt underveis. Trykket du litt utenfor stien,
  gikk turen inn til punktet og samme vei ut igjen. Nå går den rett forbi på stien. Til et vann går
  turen fortsatt helt fram til vannkanten. Turer som alt er lagret, endres ikke; lag turen på nytt for
  å få den uten avstikkeren.

  3D: når en tur vises, virker «Veien» også. «Fra meg», «Sist valgte» og «Velg i kartet» viser veien
  fra stedet og fram til der turen starter, og så hele turen. «Fly veien» flyr først veien og så turen.
  Før kom meldingen «Velg et vann først». «Skjul» tar bort veien og lar turen stå.

- **2026.12.21** (v1.0.375):
  Værvarselet og flo og fjære hentes nå via appens egen server, som deler samme svar mellom alle i en
  kort stund (været i 15 minutter, tidevannet i 6 timer). Du merker ingen forskjell, men færre kall går
  til Open-Meteo og Kartverket. Svarer ikke serveren, henter appen rett fra kilden som før.

- **2026.12.21** (v1.0.373):
  Felles toppliste i Min logg, under «Topper du har vært på»: se hvem som har vært på flest topper, og
  bli med selv med et kallenavn du velger. Bare kallenavnet og antall topper sendes, ikke hvilke
  topper, når eller hvor du er. Appens eier godkjenner kallenavnet før det vises, tallet følger
  topptellingen din av seg selv, og du kan melde deg av når du vil.

- **2026.12.21** (v1.0.371):
  Fiske har fått eget ikon (en fisk) oppe til høyre i kartet, nest øverst. Der velger du
  «Ferskvannsfiske» og «Sjøfiske fra land» hver for seg. Fiskekort, fiskeforbud og ukjent fiskerett
  ligger som valg under ferskvannsfiske. «Fiskearter» viser bare artene for det du har valgt: bare
  sjøarter når bare sjøfiske er på, bare ferskvannsarter når bare ferskvannsfiske er på, og begge
  når begge er på. Slår du av ferskvannsfiske, skjules vannene i kartet; åpner du et vann fra loggen
  eller en lenke, slås det på igjen.

  Fanen «Kart» i bunnmenyen er fjernet, siden fiskevalgene nå ligger under fiskeikonet. «Topper og
  topptelling» er flyttet øverst i turlista (turikonet). Den blå prikken som viser at et filter er
  på, står nå på fiskeikonet.

- **2026.12.21** (v1.0.366):
  Når appens eier sletter en av sine egne turer, forsvinner den delte kopien hos andre også (med en
  gang, eller når telefonen får nett igjen). Før ble en slettet eller rettet tur stående to ganger i
  turlista hos andre.

- **2026.12.21** (v1.0.362):
  Kartet, 3D-terrenget, nattlyset og stiene til gåturen lastes raskere. Bildene hentes nå via appens
  egen server, som lagrer dem i Cloudflare første gang noen ser dem, og telefonen får beholde dem i
  30 dager (høyder og nattlys i ett år). Før ba NASA og kommunens stikart telefonen om aldri å lagre
  bildene, og stikartet ble tegnet på nytt hver gang. Flyfotoet fra Esri hentes som før og lagres
  ikke, for Esris vilkår tillater ikke det.

- **2026.12.21** (v1.0.355):
  Knappen for gåtur (den gående figuren) er tatt bort fra kartet. Det samme gjør du nå fra Turer med
  «Lag egen tur»: trykk i kartet der du vil gå, se lengden, fly turen i 3D og lagre den med navn.

  «Fly turen i 3D» og «Se i 3D» for et turforslag viser nå samme trasé som kartet. Før regnet 3D
  turen på nytt fra start og mål, så kyststien fulgte den gamle veien om Stavavegen i 3D.

  Nytt turforslag: Syreneset fort fra Syre, 1,6 km én vei. Turen starter ved fylkesveien der
  Kråkebergvegen tar av, går til Syre og på stien vestover til Syreneset. Fortet står ikke som eget navn
  i Kartverkets stedsnavn, så turen ender ytterst på neset.

- **2026.12.21** (v1.0.350):
  Turer du lager selv, deles med alle når du er appens eier: på en enhet der nøkkelen fra
  godkjenningssiden er lagt inn, sendes alle turene i «Mine turer» med en gang (og nye når de lagres),
  og de står i turlista hos andre under «Meldt av brukere» uten egen godkjenning. Lenken til
  godkjenningssiden står nederst i «© Kilder», så nøkkelen kan legges inn i selve appen på telefonen.

  Statistikk for appens eier: appen teller hvor ofte den startes og hvilke vann, sjøplasser, turer og
  3D-visninger som åpnes, uten noe som kan knyttes til deg, og ingenting når nettleseren ber om å ikke
  bli sporet. Eieren ser tallene for de siste 30 dagene på godkjenningssiden.

  Meld feil eller mangel: nederst under «Info» for et vann eller en sjøplass kan du skrive hva som er
  feil eller mangler (navn, arter, parkering og adkomst, fiskekortsone eller annet). Appens eier leser
  og godkjenner rettingen før den vises for alle, i en egen boks merket «Rettet av brukere» ved siden
  av kommunens tekst. Ikke skriv navn eller telefonnummer.

- **2026.12.21** (v1.0.344):
  Kyststien Åkrasanden–Stavasanden går nå slik Hallgeir har tegnet den: fra Boden på stien rett sør
  langs jordene til Stavavegen (ikke om Søre Liknesveg og hovedveien), og rett over sanddynene ned til
  Stavasanden (ikke ned til veien og opp igjen). Turen er 3,3 km.

  Turforslagene Martasetrå fra Vea og Dueglåp fra Langåker starter nå ved hovedveien (Vestre Karmøyveg),
  der veien inn mot Vea og Taravika tar av, i stedet for midt i garden. Martasetrå går dessuten rett
  sør på stien uten avstikkerne ned til Aureivatnet og Søre Brekkevatnet, slik Hallgeir har tegnet den.
  Lengdene er regnet på nytt: Martasetrå 3,2 km én vei (DNTs 6,1 km er regnet fra garden Vea og vises
  ikke lenger som oppgitt lengde) og Dueglåp 2,6 km rundtur.

  Lukker du en tur (× eller Esc), kommer du tilbake til turlista i stedet for helt ut til kartet.

- **2026.12.21** (v1.0.333):
  «Fly veien» og «Fly turen» går jevnt igjen. Forrige versjon lot kameraet vente underveis når
  kartbildene ikke var lastet, men det skjer nesten hele tiden mens kameraet flyr, så turen gikk i rykk
  og napp. Nå venter det bare før start, til kartet er klart der turen begynner.

  Svingene i «Fly veien» og «Fly turen» er mykere: kameraet snur gradvis over noen hundre meter i
  stedet for brått i ett steg.

- **2026.12.21** (v1.0.329):
  Fangstrapporter og varsler om forhold. Avkrysningen i loggskjemaet heter nå «Del fangsten med andre»
  og gjelder alle arter i lista: bare art, sted og dag sendes, og infoboksen viser «Fått her siste 7
  dager» for vannet eller sjøplassen. En art som er ny for stedet, vises først når appens eier har
  godkjent den.

  Under «Meld forhold her» i infoboksen kan du melde is på vannet, høy vannstand, stengt sti, full
  parkering eller annet hinder. Varselet vises for alle med en gang, merket med hvor mange som har meldt
  det, og forsvinner av seg selv etter én til sju dager. Appens eier kan skjule varsler og slette
  rapporter på godkjenningssiden.

  Godkjenningssiden sier nå fra når nøkkelen ikke er lagt inn i Cloudflare, i stedet for bare «Feil
  nøkkel», og mellomrom eller linjeskift som følger med når nøkkelen limes inn, teller ikke.

- **2026.12.21** (v1.0.320):
  «Fly veien» i 3D starter ikke før kartet er ferdig lastet der turen begynner. Før startet flyturen
  mens flyfoto og terreng fortsatt var rutete og uklare. Nå står kameraet stille over startpunktet med
  «Laster kartet …» nederst til bildene er kommet (høyst 12 sekunder), og underveis venter det litt ved
  neste punkt når kartbildene henger etter, i stedet for å fly over tomme ruter.

- **2026.12.21** (v1.0.316):
  Dueglåp i turforslaget ligger nå helt i strandkanten, der land og sjø møtes i Kartverkets kart
  (før et stykke inn på land).

- **2026.12.21** (v1.0.309):
  Turforslag i turlista: Martasetrå fra Vea, Dalsvatnet fra Burmavegen, Søre Sålefjell fra
  Sørstokke, Dueglåp fra Langåker (rundtur om Taravika) og kyststien Åkrasanden–Stavasanden. Dette
  er kjente turer (DNT og andre), men sporene deres brukes ikke: appen har funnet stedene i
  Kartverkets stedsnavn og regnet gangveien selv, så traseen kan avvike. Infoboksen viser lengden
  appen fant og lengden kilden oppgir.

  På mobil får hele turen nå plass over infoboksen (menyen nederst ble ikke regnet med før).

- **2026.12.21** (v1.0.306):
  Del arter og turer med andre. Får du en art der den ikke er registrert fra før (f.eks. sei på en
  sjøplass eller laks i et vann), kan du krysse av for «Del med andre» når du logger fangsten. Bare art,
  sted og dag sendes; bilder, vekt, mål, notater og posisjon blir på telefonen. Uten nett sendes
  meldingen senere. En tur under «Mine turer» kan deles med «Del turen med alle».

  Ingenting vises for andre før appens eier har godkjent det. Godkjente arter står i artslista med
  merket «Meldt av brukere», og godkjente turer i turlista under «Meldt av brukere», så de aldri
  blandes med kommunens, Kartverkets eller GBIFs data. Ingen konto, navn eller IP-adresse lagres.
  Dette er appens første serverdel: en liten Cloudflare Worker med D1-database.

- **2026.12.21** (v1.0.301):
  Saltvannsartene vises nå i «Fiskearter» i kartfanen når «Sjøfiske fra land» er på: lyr, sei,
  leppefisk, flyndre, sjøørret, torsk, makrell, laks, steinbit og horngjel, under egen overskrift med
  antall plasser. Velger du en art, viser kartet bare sjøplassene der kommunens tekst nevner den (og
  bare vann med valgte ferskvannsarter). Er sjøfiske av, påvirker en valgt sjøart ikke ferskvannene.

- **2026.12.21** (v1.0.297):
  Turene er ryddet opp. Kartet viser ingen turer før du velger en: trykk «Turer» (veiskiltet til høyre,
  eller «Turer» i tegnforklaringen) og velg i lista. Da tegnes bare den turen, i én farge, i kartet og i
  3D. Kommunens brune stier og de mange fargene er tatt bort fra kartet (gåturen bruker dem fortsatt).
  Infoboksen for en tur er kortere og lavere på mobil, så turen synes; kilder og lenker ligger under
  «Kilde og flere turer», nå også DNTs turtips og Komoot.

  Mine turer: en gåtur kan lagres med eget navn («Lagre som tur») og ligger øverst i turlista. Turene
  lagres bare på enheten og er med i backup.

- **2026.12.18** (v1.0.293):
  Færre topper: av de 244 haugene i Kartverkets stedsnavn er bare de 50 høyeste med (72–138 moh.),
  så kartet ikke fylles av små hauger. Nå 140 topper. Besøk du alt har lagret på en haug som ble tatt
  bort, står fortsatt i Min logg, men telles ikke.

- **2026.12.18** (v1.0.287):
  Topper og topptelling: nytt tillegg «Topper og topptelling» i tegnforklaringen viser 334 navngitte
  topper i Karmøy fra Kartverkets stedsnavn (fjell, høyder, åser, heier, berg, varder og hauger) som
  brune trekanter når du zoomer inn. Trykk på en topp for høyden (ca. moh., beregnet fra Kartverkets
  terrengmodell) og «Jeg har vært her» med dato og notat. Toppene du har vært på blir gull, og Min
  logg teller dem («1 av 334 topper»). Besøkene lagres bare på telefonen og er med i backupen.
  Toppene vises også i 3D, med «Fly rundt i 3D», og kan legges til i en gåtur.

- **2026.12.18** (v1.0.285):
  Turstier over hele Karmøy: tillegget «Turstier» viser nå også stiene fra kommunens turkart, i brunt,
  også i vest og sør der Kartverket nesten ikke har registrerte ruter. Kartverkets navngitte ruter
  ligger oppå i hver sin farge og kan trykkes på. Stiene vises også i 3D, og gåturen bruker dem når
  den finner gangveien. Kommunens stier har ikke navn og vises bare med nett.

- **2026.12.18** (v1.0.282):
  Turstiene er ryddigere: de vises først når du zoomer inn, og hver navngitt rute har sin egen farge
  (i kartet og i 3D). Stier uten navn er tynnere og brune. Er en rute åpen, dempes de andre.
  «Fly stien i 3D» i infoboksen til en tursti flyr langs hele ruta.

- **2026.12.18** (v1.0.280):
  Gåtur fra A til B: trykk på den nye knappen «Gåtur» i kartet, og trykk så der du starter, der du
  vil innom, og der du skal, eller på et vann eller en sjøplass. Appen finner en gangvei langs stier
  og veier i Kartverkets kart, foretrekker Kartverkets merkede turstier og går utenom vann og sjø.
  Turboksen viser lengde og gangtid, og «Fly turen i 3D» viser turen i 3D og flyr den. Det er et
  forslag ut fra kartet, ikke en merket rute, og stigning er ikke regnet med ennå.

- **2026.12.18** (v1.0.278):
  Rydding, steg 6 (ingen synlig endring): backup og gjenoppretting ligger nå i en egen fil.
  Ryddingen er ferdig: ingen av filene er lenger over om lag 1 150 linjer, og veien til vannet er skrevet
  ett sted for kartet og 3D.

- **2026.12.18** (v1.0.276):
  Rydding, steg 5 (ingen synlig endring): beregningene for lys, skygger, sol- og værtekst og regn i
  3D ligger nå i en egen fil med egne tester. Sjekket mot forrige versjon på samme klokkeslett.

- **2026.12.18** (v1.0.274):
  Rydding, steg 4 (ingen synlig endring): tegnforklaringen og artsmenyen lages i en egen fil.
  Sjekket mot forrige versjon med og uten filtre.

- **2026.12.18** (v1.0.272):
  Rydding, steg 3 (ingen synlig endring): innholdet i infoboksene for vann og sjøfiskeplasser er
  flyttet til en egen fil. Infoboksene er sjekket tegn for tegn mot forrige versjon.

- **2026.12.18** (v1.0.270):
  Rydding, steg 2 (ingen synlig endring): «Vis veien hit» i kartet og «Veien» i 3D bruker nå samme
  kode for å hente rutevalgene, bla mellom dem og velge startsted. Før sto den to steder.

- **2026.12.18** (v1.0.266):
  Rydding, steg 1 (ingen synlig endring): «Regler & kort», kjøpestedene og grunneierlagene er flyttet
  fra den store hovedfila til en egen fil, så koden blir lettere å vedlikeholde.

- **2026.12.18** (v1.0.254):
  Sjøfiskene har fått tegninger og animasjoner i samme stil som ferskvannsfiskene: torsk (skjeggtråd,
  flekker), lyr (underbitt, mørk sidelinje), sei, makrell (striper og småfinner), leppefisk
  (berggylt), flyndre (sett ovenfra, graver seg ned i sanden), steinbit (tverrbånd og tenner) og
  horngjel (nebb). Infoboksen for en sjøfiskeplass viser «Fisk som nevnes her» med fiskene kommunens
  tekst nevner for plassen, og arter du selv har logget der, merket «Din fangst». Listen vises bare
  når «Sjøfiske fra land» er slått på. Fangster av sjøfisk i loggen får også riktig tegning.

- **2026.12.18** (v1.0.250):
  Høydene i 3D er mindre overdrevne: forsterket ×1,2 i stedet for ×1,8, så åser og knauser ser mer ut
  som i virkeligheten, men fortsatt synes på flate Karmøy.

  «Fly rundt» zoomer litt inn først når kameraet står langt unna, så det går rundt vannet og ikke
  rundt et lite punkt i det fjerne.

  «Fly veien» snur kameraet bare ved de store retningsendringene (mer enn 30°), ikke ved hver lille
  sving, og ser lenger fram langs veien. Det gir en roligere flytur.

  Turstier: et nytt tillegg i tegnforklaringen viser de merkede stiene fra Kartverkets turrutebase
  som oransje linjer, om lag 60 km på Karmøy (for eksempel Fotvatnet rundt, Rossavatnet, Gamle
  kjerkeveg og Kjerringtuva). Trykk på en sti for navn, lengde, gradering og hvem som vedlikeholder
  den, og lenker til kommunens turkart og turforslag på UT.no. Stiene vises også i 3D når tillegget
  er på, og «Se i 3D» viser hele ruta. Stiene lagres på telefonen og virker uten nett.

- **2026.12.18** (v1.0.243):
  Måkene varierer mer i størrelse, fra halvparten av den største og opp til den, aldri større. Noen
  av dem seiler enda saktere, 20–25 sekunder over skjermen. I 3D kommer måkene nå også under
  «Fly veien» og «Fly rundt» ved sjøfiskeplassene; er plassen utenfor bildet, flyr de over midten.
  Fortsatt bare av og til.

- **2026.12.18** (v1.0.240):
  Solglitteret i 3D ligger nå tett rundt sjøfiskeplassen i stedet for spredt langt utover, og det
  blinker roligere: hvert glimt tones inn og ut over noen sekunder, med lengre pauser.

  Boblene ved fiskene i «Arter i vannet» er litt tydeligere: en anelse mørkere blå i lyst tema og
  lysere blå i mørkt tema.

- **2026.12.18** (v1.0.236):
  Måkene ved sjøfiskeplassene har fått fire ulike silhuetter (glideflukt, knekk i albuen, brede
  seilende vinger og midt i et vingeslag), og de flyr saktere over skjermen (13–18 sekunder). Den
  første kommer fra siden; står du lenge i ro, kommer hver ny måke fra en annen retning. De kommer
  fortsatt bare av og til, med ujevne mellomrom.

- **2026.12.18** (v1.0.234):
  Gåstykket til en sjøfiskeplass går nå rundt viker og vann i stedet for rett over dem, på samme måte
  som til fiskevannene (etter Kartverkets kart, ikke merket sti). Eieren fant det ved Stoknes, der
  linja gikk over en vik.

  Veien i 3D er tynnere og i en mer dempet rosa, så flyfotoet synes bedre rundt den. I det vanlige
  kartet er den som før.

- **2026.12.18** (v1.0.226):
  Brenningen langs stranden ved sjøfiskeplassene er tatt bort igjen; den så ikke bra nok ut. Måkene
  er som før. Solglitteret i 3D blir mindre jo lenger ut du zoomer, så det ikke er for stort langt
  unna (om lag en tredjedel av størrelsen når du er langt ute).

- **2026.12.18** (v1.0.224):
  Fiskevak: så lenge et vann står åpent i kartet eller i 3D, dukker et enkelt ringsett opp et
  tilfeldig sted i vannet med ujevne mellomrom (noen sekunder til vel ti), som fisk som vaker.
  Stopper når infoboksen lukkes eller et annet vann velges.

  Liv ved sjøfiskeplassene: i kartet ruller brenning sakte inn mot land rundt plassen så lenge
  infoboksen er åpen: bølgelinjer som følger kysten, med mørkere dønning bak en lys kam, og en lys
  skumkant ved stranden. I 3D blinker solglitter på sjøen når sola er oppe. Både i kartet og i 3D
  seiler en liten måke over av og til, med ujevne mellomrom. Kysten og sjøen finnes i Kartverkets
  kart, og bare sjøen får brenning (ikke tjern og bekker på land). Ikke fiskevak ved sjøplassene, og
  ingenting av dette ved redusert bevegelse.

- **2026.12.18** (v1.0.216):
  Ruta du har valgt i kartet, følger med til 3D. Ruteboksen har fått knappen «Fly veien i 3D», som
  åpner 3D med samme rute (for eksempel nr. 2 av 3) og starter «Fly veien» med en gang. Knappen er
  fylt, de andre er omrisset. «Se i 3D» i
  infoboksen viser også samme rute når en rute vises til det vannet. Før hentet 3D ruta på nytt og
  viste alltid det første forslaget.

- **2026.12.18** (v1.0.214):
  Flo og fjære viser bare i dag, med knappen «I morgen» for neste dag. Tider som er passert i dag,
  er grå. Ryddigere enn de neste fire tidene på tvers av to dager.

- **2026.12.18** (v1.0.212):
  Flo og fjære for sjøfiskeplassene: infoboksen viser de neste fire flo- og fjæretidene med høyde for
  akkurat den plassen, fra Kartverkets vannstandstjeneste (beregnet). Tidevannet er lite her (rundt
  30 cm ved Mortholmen), og teksten sier det. Siste svar lagres, så tidene vises også uten nett.

- **2026.12.18** (v1.0.206):
  Ringene i vannet kommer nå også i 3D: når kameraet har kommet fram til vannet, brer ujevne ringer
  seg ut ved vannet og et par steder til. I 3D ligger ringene flatt på vannflaten og følger
  perspektivet. De er mindre og roligere enn i kartet, og stedene velges bare der det er vann helt
  ut til kanten av ringene, så de ikke går inn på land. Ikke ved sjøfiskeplassene, og ikke ved
  redusert bevegelse.

- **2026.12.18** (v1.0.200):
  Sjøfiskeplassene ligger nå der kommunens kart viser dem. Omregningen fra kommunens kart bommet
  jevnt, opptil rundt 120 m mot nord, så noen plasser lå ute i sjøen eller midt på en holme
  (Mortholmen Ytre lå i sjøen ved siden av holmen, ikke på sørvestspissen). Nå er hver plass rettet
  ved å legge kysten i kommunens kart over Kartverkets kyst rundt plassen, og plasser som havnet like
  utenfor land, er flyttet inn til land.

- **2026.12.18** (v1.0.198):
  Sjøfiskeplassene og sjøartene står bare i loggskjemaet når «Sjøfiske fra land» er slått på i
  Tegnforklaringen. Fangster du alt har logget på en sjøplass, kan fortsatt redigeres og vises.

- **2026.12.18** (v1.0.196):
  «Se i 3D» for sjøfiskeplassene: infoboksen har knappen, og 3D viser plassen med «Veien»
  (rute rett til plassen), «Fly veien» og «Fly rundt». Lappene rundt er de nærmeste sjøplassene,
  og tilbake-knappen går til samme plass i kartet. Teksten for veien sier «til fiskeplassen».

- **2026.12.18** (v1.0.193):
  Når du trykker på et vann i kartet, brer ujevne ringer seg ut i vannet, som når et sluk eller en
  fisk treffer vannflaten: ved markøren og ved et par andre steder i vannet, litt etter hverandre.
  Stedene velges der Kartverkets kart viser vann, så ringene ikke kommer på land. Uten nett blir
  det bare ringer ved markøren. Ikke ved redusert bevegelse.

- **2026.12.18** (v1.0.189):
  Du kan logge fangster og erfaringer på sjøfiskeplassene, som på vannene: «+ Logg fangst» og fanene
  Erfaringer og Fangster i infoboksen. I skjemaet står sjøplassene i en egen gruppe, og forslagene til
  art er de 10 vanligste i kommunens tekst (lyr, sei, leppefisk, flyndre, sjøørret, torsk, makrell,
  laks, steinbit og horngjel). Er fisken under minstemålet (f.eks. torsk under 40 cm), sier skjemaet
  fra at den skal settes ut igjen.

- **2026.12.18** (v1.0.187):
  Sjøfiske fra land som tillegg: under Tegnforklaring kan du slå på «Sjøfiske fra land». Da vises
  kommunens 96 sjøfiskeplasser fra tur- og fiskekartet som mørkeblå markører. Infoboksen viser
  kommunens tekst om parkering, adkomst og fisk, reglene for fiske i sjøen (gratis fra land med
  stang, egne regler for laks og sjøørret), minstemål fra Fiskeridirektoratet, gode tider og
  «Vis veien hit». Plassene er lest av kommunens kart og kan ligge om lag 100 m feil. Ferskvann er
  fortsatt hovedvisningen; valget er av til du slår det på.

- **2026.12.18** (v1.0.185):
  Slår du rekorden din i en art, feires det under «Største fisk per art» i «Min logg»: en krone
  faller ned og vipper på plass over fisken, en bølge går under den, og «Ny rekord!» spretter inn.
  Det skjer én gang, neste gang du åpner loggen. Den første fisken av en art er ikke en rekord, og
  sletter du rekordfisken, feires ikke den som overtar. Ikke ved redusert bevegelse.

- **2026.12.18** (v1.0.181):
  Nye merker og nådde sesongmål feires i «Min logg»: merket spretter inn med et lysglimt, en ring og
  en liten stjerne, og målstreken fylles opp. Det skjer én gang, neste gang du åpner loggen etter at
  du tok merket. Merker du hadde fra før, feires ikke. Ikke ved redusert bevegelse.

- **2026.12.18** (v1.0.179):
  «Vis veien hit»: gåstykket fra veien til vannet går ikke lenger tvers over et annet vann. Når den
  rette linja krysser vann, finner appen en gangvei rundt i Kartverkets kart, som foretrekker stier
  og veier og går over landstriper og demninger. Til Tistreivatnet går den nå over landet ved
  demningen mellom Nordre og Søre Brekkevatnet i stedet for over Søre Brekkevatnet. Det er et forslag
  ut fra kartet, ikke en merket sti. Finnes ingen vei rundt, står det «over vann – gå rundt».

- **2026.12.18** (v1.0.175):
  Når du lagrer en ny fangst, svømmer fisken inn i en håv som løftes opp av vannet med noen dråper
  (2,6 sekunder, på et lite kort over kartet). Vises ikke når telefonen er satt til redusert
  bevegelse, og ikke når du bare endrer en fangst.

- **2026.12.18** (v1.0.173):
  Fiskeartene er tegnet mer naturlig, men fortsatt enkelt: fargeovergang fra mørk rygg til lys buk,
  øye med pupill, gjellelokk og sidelinje, og artstrekk som ørretens røde prikker, laksens kløftede
  hale, røyas oransje buk og hvite finnekanter, gjeddas andenebb-snute, abborens striper og
  oransje finner, ålens finnekant og karpens skjell og skjeggtråder. Finner og haler er avrundet.
  Stingsild har fått egen tegning med de tre ryggpiggene, bukpigg, beinplater langs sida og
  olivenbrun, flekkete rygg over sølvblanke sider.

- **2026.12.18** (v1.0.165):
  «Vis veien hit» (kartet og 3D) gir nå inntil tre rutevalg fra ulike sider av vannet, raskeste først
  med kjøring og gange regnet sammen. «Annen rute» blar mellom dem. Før gikk ruta alltid til veien
  nærmest midten av vannet, og kunne komme fra feil side (Nedre Buadalsvatnet er enklere fra vest).
  Ruta, siden og gangtiden står nå i en fast boks (i 3D i panelet) til du skjuler veien, i stedet for
  i en melding som forsvant etter noen sekunder.

- **2026.12.18** (v1.0.161):
  3D: når du stopper «Fly rundt», blir kameravinkelen stående, så du kan se på vannet og terrenget
  derfra. Før vippet kameraet tilbake til startvinkelen (72°). Vinkelen endrer du med to fingre
  eller kompassknappen.

- **2026.12.18** (v1.0.159):
  3D: regnet hakker mindre når «Spill av dagen» og «Fly rundt» går samtidig, særlig på iPad.
  Regnlagene var tre skjermbredder brede og brukte rundt 180 MB bildeminne på iPad; nå er de akkurat
  brede nok til at regnet kan helle i vinden (om lag halvparten). Under avspillingen tegnes ikke
  regnet på nytt når det starter, stopper eller skifter styrke: det tones inn og ut, og dråpene
  oppdateres når avspillingen stopper. Hellingen og styrken settes bare når de endres, ikke i hvert
  bilde mens kartet dreier.

- **2026.12.17** (v1.0.153):
  3D: den stiplede streken over sjøen sør for Kopervik er borte. Den kom fra feil i høydedataene:
  enkeltpunkter på flere tusen meter under havet, på rette linjer gjennom Karmsundet og lenger sør.
  Kartet tegnet dem som dype groper. Nå rettes slike punkter før kartet tegnes (`public/terreng.js`);
  høydeflisene ellers er urørt.
  De lyse båndene og strekene ved Vormedalsvatnet er ikke feil: det er to kraftledninger med ryddet
  gate gjennom skogen, og ledningene synes over vannet i flyfotoet.

- **2026.12.17** (v1.0.149):
  Seks vann har fått ørret under «Arter i vannet»: Kvalavågstjørna, Midtra Fotvatnet, Grasvatnet,
  Spannavatnet, Killingtjørna og Johannesvatnet. Funnene er fra NINAs fiskeundersøkelser (1993–1999)
  og lå allerede i GBIF, men ble ikke koblet til vannene fordi stedsnavnet var stavet annerledes
  eller manglet. Pelgo.no viste at de manglet. Vann-dataene er hentet på nytt.

- **2026.12.17** (v1.0.141):
  Fisketider bruker «lang månetid» og «kort månetid» i stedet for «hovedperiode» og «biperiode», som
  var uklare ord. Lang månetid er rundt at månen står høyest eller lavest, kort månetid rundt at den
  går opp eller ned.

- **2026.12.17** (v1.0.139):
  Fisketider sier nå hva som er dagens beste vinduer. Øverst står «Beste vinduer» med tidene og
  hvorfor (grålysning, skumring, månen, fallende trykk, lett vind), og ★ ved den eller de beste.
  Over døgnbåndet er vinduene markert med tid. Perioder som varer til midnatt, slutter nå «24:00» i
  stedet for «00:00».

- **2026.12.17** (v1.0.134):
  Automatiske nettlesertester: ved hver endring åpnes appen og 3D-visningen i en nettleser på mobil og
  bred skjerm, og det sjekkes at kartet, infoboksen, Fisketider, Min logg, oppstart uten nett og 3D
  virker uten feil. Ingenting endres i appen.

- **2026.12.17** (v1.0.132):
  Når på året er det best å fiske? Fisketider har fått «Årstiden» med hva Store norske leksikon og
  Norges Jeger- og Fiskerforbund sier om ørret, gjedde, abbor, suter og karpe denne måneden, og når
  de gyter. Under artene i et vann står «Nå i desember» for artene i vannet, og «Gode tider i dag»
  har én linje om årstiden. Appen sier også tydelig at ål er fredet og ikke er lov å fiske (siden
  2009). Kildene gjelder ikke Karmøy spesielt; sjekk alltid lokale regler.

- **2026.12.17** (v1.0.130):
  Regnet i 3D ser mer naturlig ut: dråper nær og langt unna med ulik størrelse og fart, tettere når
  det regner kraftig, ujevnt fordelt og i byger, og det heller med vinden.

- **2026.12.17** (v1.0.128):
  Været vises i 3D, etter samme varsel som Fisketider og for klokkeslettet du har valgt. Når det er
  skyet, blir himmelen grå og skyggene mykere. Når det regner, blir det mørkere og regnet faller over
  kartet. En knapp under kompasset viser værikon, en pil for hvor vinden blåser og vindstyrken; trykk
  på den for hele varselet. Varselet har nå også nedbør.

- **2026.12.17** (v1.0.126):
  Fangstene dine vises i 3D. Fangster der du lagret fiskeplassen, står med 🐟 i terrenget (trykk for
  art, vekt og dato), og under navnet på vannet står hvor mange fangster du har der og når den
  siste var. Fangstene leses fra telefonen og sendes ingen steder.

- **2026.12.17** (v1.0.124):
  Veibeskrivelsen viser nå hvor lang tid det tar å gå stykket i terrenget, f.eks. «ca. 2,8 km i
  terrenget til vannkanten (rett linje, ikke sti), ca. 50 min å gå». Tiden er regnet med DNTs
  tommelfingerregel på 3,5 km/t uten pauser og stigning. Uten sti tar det ofte lengre.

- **2026.12.17** (v1.0.122):
  Appen starter mye raskere når dekningen er dårlig, f.eks. ved vannet. Før ventet den på nettet
  for hver fil etter hverandre, og oppstarten kunne ta 15–40 sekunder. Svarer ikke nettet raskt,
  starter appen nå fra det som er lagret på telefonen (3–5 sekunder), og sier fra med «Tregt nett –
  viser lagrede vann». Med godt nett er alt som før, og nye versjoner vises med en gang.

- **2026.12.17** (v1.0.120):
  Lysene om natta i 3D står ikke lenger i vannet når du er nær eller flyr rundt, og kartet viser
  ikke lenger lyse firkanter (rutenett) mens nye kartbiter lastes. Lysene er like store og like
  sterke uansett hvor langt unna du er, og gløden fortsetter over kanten mellom kartbitene. Over
  sjø og vann er det nå helt mørkt.

- **2026.12.17** (v1.0.119):
  Opprydding i koden: ting som sto flere steder (tekstvask, navn og farger på status,
  kartområdet og adressen til Kartverkets kart) ligger nå ett sted. Appen skal se ut og virke som
  før. Øverst i 3D står nå forklaringen på statusen (f.eks. «Godkjent fiskevann – kjøp fiskekort»),
  som i kartet.

- **2026.12.17** (v1.0.117):
  Skarpere lys om natta i 3D. Lysene er nå lyspunkter, hvite i midten og varme utover, og de
  sterkeste (ca. 1 av 10) har en skarp hvit kjerne og en liten stråleglans når du er nær. Lysene
  lages i høyere oppløsning, så de er skarpe også nært. Mørket om natta ligger nå i bakken og
  ikke over lysene, så de ikke dempes, og den svake gløden fra NASA er dempet.

  Høydene i 3D er forsterket litt mindre enn før (×1,8 i stedet for ×2).

  Når «Fly veien» er framme ved vannet, fortsetter kameraet med «Fly rundt» rundt vannet til du
  trykker Stopp.

- **2026.12.17** (v1.0.115):
  Panelet nederst i 3D tar mindre plass. Farten er nå én knapp (trykk for å bytte mellom Sakte,
  Normal og Rask), og sola står på én kort linje. Mens «Fly rundt» eller «Fly veien» går, folder
  panelet seg sammen til bare «Stopp» og fart, så det ikke er i veien. Med ▾ kan du folde panelet
  sammen til bare klokkeslettet; valget huskes. Forbeholdet om nett og forsterkede høyder står nå
  bak ⓘ sammen med kildene.

- **2026.12.17** (v1.0.113):
  Infoboksen til hvert vann (der fiske er lov) viser «Gode tider i dag»: grålysning, skumring og
  når månen står høyest eller lavest, regnet ut for akkurat det vannet. Tider som er passert, vises
  ikke; er alle passert, vises morgendagens. Har Fisketider hentet et værvarsel, står også vinden
  der. Trykk på boksen for å åpne Fisketider.

- **2026.12.16** (v1.0.105):
  Veien til vannet stopper nå ved vannkanten i stedet for midt i vannet. Det stiplede stykket i
  terrenget slutter der Kartverkets kart viser at vannet begynner, og lengden i teksten er til
  vannkanten.

  Færre lysprikker på vann om natta i 3D. Prikkene ble også holdt unna der navnet på vannet står
  skrevet i kartet (som på Tjøsvollvatnet) og på myr.

- **2026.12.16** (v1.0.101):
  Lysprikkene om natta i 3D havner ikke lenger i sjøen eller i vann. Hver prikk sjekkes mot
  Kartverkets kart, og der kartet viser vann, tegnes ingen prikk. Den svake gløden fra NASA kan
  fortsatt ligge litt utover vannet.

- **2026.12.16** (v1.0.94):
  Se veien til vannet i kartet. I infoboksen under «Vis veien hit» velger du «Fra min posisjon»,
  «Velg sted i kartet» (trykk der du starter, f.eks. hjemme) eller «Fra sist valgte sted». Veien
  tegnes i en klar rosa farge, med kjøretid og lengde. Kjøreruta kommer fra Esri og slutter ved
  nærmeste vei, ofte 1–3 km fra vannet. Det siste stykket vises derfor som en stiplet rett linje
  med lengde. Det er ikke en sti. Er startstedet langt fra Karmøy, kommer det en melding og ingen
  rute. Startstedet sendes til Esri for å regne ut veien, og veien lagres ikke.

  I 3D finnes de samme valgene under «Veien». Der kan du også trykke «Fly veien», så flyr
  kameraet langs veien og ender over vannet, i farten du har valgt. Navnelappene for nabovann
  skjules når du zoomer langt ut, så de ikke ligger oppå hverandre.

- **2026.12.16** (v1.0.96):
  Fiskeanimasjonene i «Arter i vannet» varer nå lengre (2,8 sekunder i stedet for 1,8), så det er
  lettere å få med seg hoppet, fluen, gjeddeutfallet og boblene.

  Blir du stående og se på infoboksen, slipper alle fiskene etterpå et par bobler av og til, hver
  i sin egen rolige rytme, så lenge boksen er åpen.

- **2026.12.16** (v1.0.91):
  Fiskene i «Arter i vannet» har fått hver sin faste animasjon når infoboksen åpnes: laksen hopper
  ut av vannet og lander med et lite plask, ørret og abbor snapper etter en flue, gjedda ligger
  helt stille og gjør så et lynraskt utfall, og røye, karpe og ål vifter rolig med halen mens små
  bobler stiger opp. Andre arter svømmer inn som før. Animasjonene er av når telefonen er satt til
  redusert bevegelse.

- **2026.12.16** (v1.0.89):
  Lysprikkene om natta i 3D varierer nå i styrke og størrelse. De fleste er små og dempede, noen
  få er store og sterke med en nesten hvit kjerne, og de sterkeste ligger oftest der det er mest
  lys (sentrum). Gløden rundt hvert lys svinner mykt utover i stedet for å være en flat skive.

- **2026.12.16** (v1.0.85):
  Mindre hakking i 3D. «Fly rundt» senker kameravinkelen litt mens det går (færre kartbilder mot
  horisonten) og vipper tilbake når du stopper. Kameraet styres nå jevnt av kartmotoren selv.
  Mørkere lys om kvelden og natta tegnes som et lett fargelag over kartet i stedet for i
  terrenget, og skyggene endres i steg mens dagen spilles av. Knappen «Fly rundt» stopper nå
  også når du trykker på den igjen.

  Nattlyset er dempet. I stedet for NASA-gløden alene vises små, varme lysprikker der det er
  bebygd, med en svak glød under. Prikkene er simulert ut fra hvor lyst det er hos NASA. De viser
  ikke de enkelte husene, og noen havner på vann der gløden går ut over sjøen.

  De nærmeste vannene rundt det du ser på, får navnelapper i 3D. Trykk på en lapp for å fly dit.
  Det holder å trykke i nærheten av en vann-sirkel.

  Fiskeartene i infoboksen bruker dobbelt så lang tid på animasjonen.

- **2026.12.16** (v1.0.83):
  Lys fra bebyggelse om natta i 3D. Når sola går ned, tones et varmt lys inn der det bor folk
  (Kopervik, Åkrehamn, Haugesund osv.). Lysene er satellittbilder av jorda om natta fra NASA
  (VIIRS, 2016), så de viser hvor det er lyst generelt, ikke enkelthus.

  Jevnere bevegelse i 3D: når kartbilder lastes og telefonen bruker lang tid på ett bilde, går
  «Fly rundt» og «Spill av dagen» litt saktere et øyeblikk i stedet for å hoppe fram.

  Fiskeartene i infoboksen får en kort animasjon når du åpner et vann: annenhver art svømmer inn,
  de andre rister litt på seg. Har du slått av bevegelse på telefonen, står de stille.

- **2026.12.16** (v1.0.81):
  Knappen «Se i 3D» i infoboksen til hvert vann åpner vannet i 3D. Uten nett får du en melding i
  stedet, fordi 3D-visningen henter flyfoto og høydedata fra nettet. Tilbake-knappen i 3D åpner
  kartet med det samme vannet.

  Ny «Fart» i 3D: Sakte, Normal eller Rask for «Fly rundt» og «Spill av dagen». Sakte er valgt
  fra start, og valget huskes. Når dagen spilles av, oppdateres lyset fire ganger i sekundet i
  stedet for i hvert bilde, så telefonen skal hakke mindre.

- **2026.12.16** (v1.0.77):
  Prototype «Se i 3D»: en egen side som viser et fiskevann i 3D med terreng og flyfoto, f.eks.
  <https://karmoyfiske.hallgeirolsen.com/3d.html?vann=s607048> (Nedre Buadalsvatnet). Lyset følger
  sola for det klokkeslettet du velger i dag: skygger, himmel og kveldslys. «Spill av dagen» lar
  sola gå over himmelen, og «Fly rundt» flyr sakte rundt vannet. Trykk på et annet vann for å fly
  dit. Siden krever nett og er ikke lenket fra appen ennå; det vanlige kartet virker som før.

- **2026.12.16** (v1.0.71):
  Nedre Buadalsvatnet hører nå til Vest-Karmøy (Vest-Karmøy grunneierlag), med fiskekort og
  utsalgssteder for den sonen, blant annet Vipps 629636. Vannet ligger på sonegrensen i
  kommunens fiskekart og var tidligere lagt i Øst-Karmøy.

- **2026.12.16** (v1.0.69):
  Mindre trangt øverst. Valget mellom kart og flyfoto er nå en rund knapp under «Min posisjon»
  (bildeikon = bytt til flyfoto, kartikon = bytt tilbake). Tittelen vises når appen åpnes og glir
  bort etter fire sekunder; versjonen står fortsatt under «© Kilder».

- **2026.12.16** (v1.0.62):
  Flyfoto i kartet. Velg «Kart» eller «Flyfoto» oppe til høyre; valget huskes. Flyfotoene er fra
  Esri World Imagery og vises bare med nett. Kilden står under «© Kilder».

- **2026.12.16** (v1.0.60):
  Sesongmål og årsoppsummering i «Min logg». Du kan sette mål for antall fisketurer og/eller fisk
  i år og følge fremdriften. «Årsoppsummering» viser året ditt på vannet: turer, fisk, vekt, vann
  (og hvor mange som var nye), største fisk, arter, beste måned, favorittvann, lengste rekke og
  merkene du tok. I desember og januar er knappen fremhevet. Målene blir med i backupen.

- **2026.12.16** (v1.0.58):
  Vannene du har fisket i (minst én fangst eller erfaring) får en lilla ring på kartet. Fargen
  på selve markøren er den samme som før, så du ser fortsatt om det er fiskekort, forbud eller
  ukjent. Ringen kan slås av i tegnforklaringen («Marker vann jeg har fisket i»).

- **2026.12.16** (v1.0.56):
  «Min logg» har fått statistikk og merker. Du ser antall fisketurer (dager med fangst eller
  erfaring), en graf over turer per måned i år, lengste rekke uker på rad, hvor mange av vannene
  du har fisket i, og 14 merker å samle, som «Første fisk», «Kilofisk», «Alle soner» og
  «Morgenfugl». Alt regnes ut på telefonen og deles ikke.

- **2026.12.16** (v1.0.54):
  Knappen «Regler & kort» nederst ser nå ut som de andre knappene, så det er lettere å se hvilken
  visning som er valgt.

- **2026.12.16** (v1.0.52):
  Sesjonsnotatet er oppdatert etter at PR #11 ble slått sammen (live v1.0.51), med lærdom om at
  grenbygg i Cloudflare alltid feiler på pull requester. Ingen endring i appen.

- **2026.12.16** (v1.0.50):
  Arbeidsmåten er hentet fra Filmtips og Samler. Nytt sesjonsnotat (`docs/sesjonsnotat.md`) med
  status, hva som venter og oppstartsprompt for neste økt; regler i `CLAUDE.md` om å dokumentere
  underveis og si ærlig hva som ikke er testet; og en automatisk sjekk «Tester» på GitHub som kjører
  testene på hver pull request. Claude slår nå sammen pull requester selv når testene er grønne.
  Ingen endring i appen.

- **2026.11.24** (v1.0.47):
  Fisketider viser nå vind og skydekke. Tabellen har en «Vær»-kolonne (vind i m/s og retning, skyer i prosent
  i dagslys), og døgnfiguren har egne felt for vind (lett til moderat vind er markert som gunstig, kraftig vind
  som advarsel) og skyer (mørkere jo mer skyet). Guiden er skrevet om etter norske kilder: litt vind er nesten
  alltid bra, nordavind er ofte minst gunstig for ørret og røye, overskyet gir mindre var fisk, og abbor liker
  stabilt vær. Teksten om lufttrykk sier nå at fallende trykk er best for ørret og gjedde, ikke for abbor.
  Fargene i Fisketider er samkjørt med resten av appen, og panelet er litt bredere på store skjermer.

- **2026.11.24** (v1.0.44):
  Teksten om kaldt vann i Fisketider er tydeligere: midt på dagen kan også være bra, i tillegg
  til grålysning og skumring (ikke i stedet for). Det gjelder figuren, forklaringen og guiden.

- **2026.11.24** (v1.0.42):
  Fisketider er forenklet og penere. Stedet er nå alltid Karmøy, så stedssøk og «Min posisjon»
  er fjernet. Figuren bruker dempede natt- og dagfarger (blågrå natt, sand dag, støvet fiolett
  grålysning og skumring), og hvert lag har natt/dag som bakgrunn slik at du ser når på døgnet
  et vindu ligger. «Nå»-streken er oransje.

- **2026.11.24** (v1.0.40):
  Ny meny nederst: **Fisketider** – en huggtabell for i dag og de to neste dagene. For hver dag vises
  grålysning og skumring, lufttrykk (f.eks. «Faller 11:00–22:00 (−7 hPa)», fallende trykk er
  utheva), månefase og månens hoved- og biperioder. Trykk på en dag for å se «Dagens beste vinduer»
  (lys), døgnfiguren med trykk, kaldt vann og måne, og en strek for «nå». Stedet er Karmøy som standard; søk opp
  et annet sted i Norge eller bruk din posisjon. Under tabellen ligger en kort guide om
  vanntemperatur, vind og skydekke. Sol og måne regnes ut i appen og virker derfor uten nett;
  lufttrykk og temperatur hentes fra Open-Meteo og lagres i opptil tre dager. Over polarsirkelen
  vises midnattssol og mørketid i stedet for klokkeslett. «Kaldt vann» bygger på lufttemperaturen,
  siden Open-Meteo ikke oppgir vanntemperatur; månens betydning er svakere dokumentert enn
  lys og trykk, og er derfor tegnet diskret.

- **2026.11.24** (v1.0.37):
  Du kan nå redigere fangster og erfaringer. Trykk ✏️ på kortet (i fanene på vannet eller i
  «Min logg»), så åpnes skjemaet ferdig utfylt. Bildet beholdes hvis du ikke velger et nytt;
  et nytt bilde erstatter det gamle, og «Fjern bildet» tar det bort. Posisjonen kan beholdes,
  byttes med «Bruk min posisjon» eller fjernes. Registreringsdatoen røres ikke, og endringen
  teller som endring for backup-påminnelsen.

- **2026.11.24** (v1.0.36):
  Gjøremålslista er oppdatert: flytting av loggen til den nye adressen er avmerket som ikke
  nødvendig, siden appen bare var testet. Ingen endring i appen.

- **2026.11.24** (v1.0.33):
  Artsfilteret i tegnforklaringen er en nedtrekksmeny i stedet for en rad med knapper, så
  det tar mye mindre plass på mobil. Menyen viser «Alle» eller de valgte artene, og du kan
  krysse av flere arter om gangen. Menyen blir stående åpen mens du velger.

- **2026.11.24** (v1.0.32):
  Versjonsnummeret under tittelen viste «v1.0.1» etter automatisk publisering, fordi
  byggetjenesten bare henter siste commit. Versjonsskriptet henter nå hele historikken
  først, så nummeret stemmer igjen. `CLAUDE.md` beskriver nå arbeidsmåten: gren,
  pull request, sammenslåing på GitHub og automatisk publisering.

- **2026.11.24** (v1.0.31):
  Appen publiseres nå automatisk fra GitHub når `main` endres (Cloudflare Workers
  Builds), så det trengs ikke lenger en terminal for å legge ut ny versjon.
  Ingen endring i selve appen.

- **2026.11.24** (v1.0.29):
  Du kan filtrere kartet i tegnforklaringen under «Kart». Trykk på en rad
  (Fiskekort, Fiskeforbud, Din egen merking, Ukjent fiskerett) for å skjule eller vise de
  vannene. Under «Fiskearter» kan du velge én eller flere arter, så vises bare vann
  der arten er kjent; vann uten kjente arter skjules da. Filtrene kan kombineres. En prikk
  på «Kart»-knappen viser at et filter er på, og «Vis alle» nullstiller alt. Valget huskes
  på enheten.

- **2026.11.24** (v1.0.28):
  Ny gjøremålsliste i `plans/todo.md` med alt som gjenstår, samlet fra planene.
  Ingen endring i appen.

- **2026.11.24** (v1.0.27):
  Appen har fått enklere adresse: <https://karmoyfiske.hallgeirolsen.com>. Den gamle
  adressen (`karmoy-fiskeapp.karmoy-fiskeapp.workers.dev`) virker fortsatt. Merk at
  loggen ligger lagret per adresse i nettleseren: ta backup på den gamle adressen
  og gjenopprett den på den nye før du begynner å bruke den.

- **2026.11.20** (v1.0.26):
  Ny mappe `plans/` med én fil per planlagt forbedring og en statuslinje øverst:
  omriss fra OpenStreetMap, redigering av fangster og erfaringer, «Finn grunneier»,
  synlig kartkreditering og en samleliste med mindre ting. `DESIGN.md` har fått
  avsnitt om hvorfor valgene ble tatt (nettleser i stedet for server, SQLite i OPFS,
  bilder som filer, stedsnavnregisteret, nettet først i service workeren m.m.) og en
  del om det som er fjernet (serverversjonen med D1).

- **2026.11.20** (v1.0.25):
  Dokumentasjonen er delt etter mønster fra TreDeSpace: `README.md` sier hva
  appen er og hvordan man prøver den, `CLAUDE.md` samler reglene for videre
  utvikling («når du endrer X, gjør også Y» – endringslogg, vanndata, vern av
  brukerdata, offline-lista, kilder) og kodestilen, og denne endringsloggen er
  skrevet om fra én linje per commit til løpende tekst per dato og versjon.

- **2026.11.20** (v1.0.24):
  `DESIGN.md` beskriver appen, valgene, arkitekturen, hvordan vanndataene lages,
  og alle kilder med lisens. Endringsloggen ble lagt til.

- **2026.11.20** (v1.0.16–v1.0.23):
  Fiskearter vises på alle vann, også der det er fiskeforbud. Fire forbudsvann
  har gjedde i kommunens fiskekart, og fiskefunn fra GBIF (NINA Vanndata fisk,
  Vannmiljø, Artsobservasjoner m.fl.) legger til arter der kommunen ikke har
  opplysninger: 65 av 135 vann har nå kjente arter, mot 47 før. Under hver art
  står året for nyeste funn i GBIF, eller «Fiskekartet»; der ingen kilde vet
  noe, står det «Arter ikke registrert». Doble vann i stedsnavnregisteret er
  ryddet bort.

  «Min logg» har fått en knapp som ber nettleseren om varig lagring og viser
  svaret, og et rødt «!» på menyknappen når loggen er endret etter siste
  backup. Versjonsnummer og dato for siste oppdatering står i liten tekst under
  tittelen. Kildene er samlet under «© Kilder» i knapperaden i vann-infoboksen
  og nederst i «Regler & kort», med lenker og lisenser.

  Nye versjoner av appen vises med en gang: app-filene hentes fra nettet først
  (lagret kopi uten nett eller etter 4 sekunder), og siden lastes på nytt én
  gang når en ny versjon tar over. Før kunne telefonen vise forrige versjon til
  den var lastet på nytt to ganger. Kartfliser du har sett, beholdes ved
  oppdatering.

- **2026.11.20** (v1.0.11–v1.0.15):
  Fiskeartene vises som silhuetter – egne tegninger av ørret, røye,
  laks/sjøørret, gjedde, abbor, ål og karpe – i infoboksen, fangstlista og
  «Største fisk per art». Gjedde og laks tegnes størst, karpe minst.

  Grunneierlaget for hver fiskekortsone vises sammen med kjøpestedene.
  Kommunen oppgir ikke grunneierlag for Avaldsnes, og appen sier det.

  Du kan merke et gult vann som del av en fiskekortsone når du vet at det har
  samme regler, f.eks. etter avklaring med grunneierlaget. Merkingen vises
  stiplet grønt og «ikke bekreftet av kommunen», ligger bare på din enhet, kan
  fjernes og er med i backup.

- **2026.11.20** (v1.0.6–v1.0.10):
  Appen kjører nå helt i nettleseren: SQLite i nettleserens lagring (OPFS) i en
  egen Web Worker, uten server-API og uten database på server. Den virker uten
  nett.

  Kartet viser 137 vann og tjern fra Kartverkets stedsnavnregister, fordi
  OpenStreetMap-tjenesten (Overpass) ikke svarte fra byggemiljøet. De 43
  fiskevannene, sonene, artene og adkomsten er hentet fra kommunens tur- og
  fiskekart; vann som ikke fantes under samme navn, ble funnet ved å legge
  fiskekartet over Kartverkets kart. 15 forbudsvann og alle kjøpesteder med
  Vipps 629636 for Vest-Karmøy kommer fra kommunens nettside.

  Ny fiskedagbok: logg fangster med art, vekt, lengde, redskap, vær,
  GPS-posisjon, bilde og notat, og skriv erfaringer per vann. Infoboksen har
  fanene «Info & fiskekort», «Erfaringer» og «Fangster». «Min logg» viser
  statistikk og tidslinje med bilder. Bildene komprimeres til maks 1200 px og
  lagres i nettleseren. Backup lastes ned som en zip-fil og kan gjenopprettes.
  «Vis mine fangstpunkt» tegner fangster med posisjon på kartet.

  Ny bunnmeny med «Regler & fiskekort»: barn under 16, de fire sonene,
  smittevern (vasspest) og fiskeravgift for laks og sjøørret.

- **2026.11.20** (v1.0.1–v1.0.5):
  Første versjoner: fiskeplasser i sjøen, værmelding fra MET og fangstdagbok,
  deretter et fullskjermkart over ferskvann – som en Cloudflare Worker med
  API og D1-database. Erstattet av nettleser-appen i v1.0.6.
