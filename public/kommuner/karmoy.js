// Innstillingene for Karmøy kommune: alt som er laget for Karmøy. Appen (public/) og dataskriptene
// (scripts/) leser den valgte kommunens fil gjennom public/kommune.js; det som er felles for alle
// kommunene (appens navn, lista over kommuner og områdene i serverdelen), står i public/kommuner.js.
// Fila har ingen importer og ingen kode som trenger nettleseren, så Node og nettleseren kan lese den
// som den er.
//
// Veiledning for en ny kommune: docs/ny-kommune.md. Det som IKKE står her, og hvorfor, står nederst.

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "karmoy";
/** Kommunens navn i løpende tekst («for langt fra Karmøy», «Kilde: Karmøy kommune»). */
export const KOMMUNE_NAVN = "Karmøy";
/** Med preposisjon, slik det sies lokalt: «på Karmøy», «i Bokn». */
export const I_KOMMUNEN = "på Karmøy";
/** Kartverkets kommunenummer: stedsnavn (SSR), kommunegrensa og OpenStreetMap slås opp på det. */
export const KOMMUNENR = "1149";

// ---------- Kartområde ----------

/**
 * Området appen dekker, [[vest, sør], [øst, nord]] (lengde, bredde): kartets yttergrense i det
 * vanlige kartet og i 3D, og hvor langt unna et startsted for veien kan ligge.
 */
export const KART_OMRÅDE = [[4.8, 58.9], [5.9, 59.7]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet). */
export const KART_STARTUTSNITT = [
	[59.1, 5.1],
	[59.45, 5.45],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann, og lyset regnes derfra. */
export const KART_SENTRUM = [5.25, 59.28];
// ---------- Dataskriptene ----------

/**
 * Boks rundt kommunen for dataskriptene (Overpass, GBIF, Turrutebasen). Kommunegrensa avgjør fortsatt
 * hva som er med; boksen gjør bare spørringene lettere.
 */
export const IMPORT_BOKS = { sør: 59.04, vest: 5.0, nord: 59.47, øst: 5.5 };

// ---------- Landsdeler: inndelingen av vannlista ----------

/** Karmsundet: vann øst for denne lengdegraden ligger på fastlandssiden (eller Fosen). */
const FASTLAND_FRA_LNG = 5.317;
/** Nord for denne breddegraden regnes øya som «Nord» (Avaldsnes, Torvastad og Visnes). */
const NORD_FRA_LAT = 59.28;
/** Grensa mellom vest og øst sør på øya, som punkter [breddegrad, lengdegrad] fra sør mot nord. */
const VEST_ØST_GRENSE = [[59.14, 5.238], [59.19, 5.242], [59.215, 5.262], [59.224, 5.2725], [59.234, 5.2775], [59.28, 5.29]];

/** Lengdegraden til grensa mellom vest og øst på breddegraden `lat` (rett linje mellom punktene). */
function vestØstGrenseVed(lat) {
	const i = Math.max(1, VEST_ØST_GRENSE.findIndex(([grenseLat]) => grenseLat >= lat));
	const [[lat0, lng0], [lat1, lng1]] = [VEST_ØST_GRENSE[i - 1], VEST_ØST_GRENSE[i]];
	return lng0 + ((lat - lat0) / (lat1 - lat0)) * (lng1 - lng0);
}

/**
 * Delene vannlista er delt i (eieren 2026-12-22: «si vest, øst, nord og fastland», ikke fiskekortsone),
 * og `finn(lat, lng)` som gir delen et punkt ligger i. `null` i en kommune uten en slik inndeling; da
 * grupperes lista etter fiskerett. Grensene er appens egne og grove: de er lagt slik at hvert godkjent
 * fiskevann havner i delen som svarer til sonen i kommunens fiskekart (test/vannliste.spec.mjs), og
 * sier ingenting om fiskeretten i de andre vannene.
 */
export const LANDSDELER = {
	navn: ["Vest", "Øst", "Nord", "Fastlandet"],
	finn(lat, lng) {
		if (lng >= FASTLAND_FRA_LNG) return "Fastlandet";
		if (lat >= NORD_FRA_LAT) return "Nord";
		return lng < vestØstGrenseVed(lat) ? "Vest" : "Øst";
	},
};

// ---------- Fiskekort: soner, kjøpesteder og grunneierlag ----------

/** Fiskekortsonene, fra kommunens tur- og fiskekart. Tom liste i en kommune uten soner. */
export const SONER = ["Vest-Karmøy", "Øst-Karmøy", "Avaldsnes", "Fastlandet/Fosen"];
/** Soner som heter noe annet i løpende tekst enn i dataene. */
export const SONE_VISNINGSNAVN = { "Fastlandet/Fosen": "Fastlandssiden og Fosen" };
/**
 * Om brukeren kan merke et vann uten status som del av en fiskekortsone («din egen merking»). Bare i
 * kommuner med ekte soner; sonene i tabellen egne_soner (public/skjema.js) er Karmøys.
 */
export const SONEMERKING = true;
/**
 * Statusen vann får når kommunens kilde ikke nevner dem: `ukjent_grunneier` («kontakt grunneier»),
 * eller `fritt` der kommunen har svart at fisket er fritt i de andre vannene.
 */
export const STANDARD_STATUS = "ukjent_grunneier";

/**
 * Utsalgssteder for fiskekort, fra kommunens side om fritidsfiske (KILDER.fritidsfiske).
 * `lenke` er valgfri: uten lenke viser appen en kartsøk-lenke (butikk) eller en
 * kopier-knapp (Vipps).
 */
export const UTSALG = {
	vippsVest: {
		type: "vipps",
		navn: "Vipps",
		nummer: "629636",
		mottaker: "Vest-Karmøy grunneierlag",
		info: "Skriv inn Vipps-nummeret i Vipps-appen, så ser du hva kortene koster.",
	},
	mxSportKopervik: {
		type: "butikk",
		navn: "MX Sport Kopervik",
		adresse: "Henrik Klausens gt. 2, 4250 Kopervik",
		telefon: ["52 85 12 88", "946 17 676"],
	},
	basenRedskaper: {
		type: "butikk",
		navn: "Basen Redskaper AS",
		adresse: "Kanalveien, 4280 Skudeneshavn",
		telefon: ["52 82 72 70"],
	},
	salarSportsfiske: {
		type: "butikk",
		navn: "Salar Sportsfiske",
		adresse: "Salhusvegen 163, 5538 Haugesund",
		telefon: ["906 51 829"],
	},
};

/**
 * Hvor man kjøper fiskekort i hver sone (kommunens side om fritidsfiske).
 * Gjelder alle godkjente vann i sonen, med mindre vannet har egen `salg`.
 * Kommunen oppgir ikke priser: spør i butikken, eller se prisen i Vipps.
 * Brukes av appen («Regler & kort») og av importen (kopieres inn i hvert vann i seed.sql).
 */
export const SALG_PER_SONE = {
	"Vest-Karmøy": [UTSALG.vippsVest, UTSALG.mxSportKopervik, UTSALG.basenRedskaper],
	"Øst-Karmøy": [UTSALG.mxSportKopervik, UTSALG.basenRedskaper],
	Avaldsnes: [UTSALG.mxSportKopervik],
	"Fastlandet/Fosen": [UTSALG.salarSportsfiske],
};

/**
 * Grunneierlaget som står for fiskekortsalget i hver sone (Tur- og fiskekart for Karmøy kommune og
 * kommunens side om fritidsfiske). `null` der kommunen ikke oppgir det (Avaldsnes); ikke gjett.
 */
export const GRUNNEIERLAG = {
	"Vest-Karmøy": "Vest-Karmøy grunneierlag",
	"Øst-Karmøy": "Aust-Karmøy grunneierlag",
	Avaldsnes: null,
	"Fastlandet/Fosen": "Fastlandssiden og Fosen grunneierlag",
};

// ---------- Kildelenker ----------

/** Kommunens egne kilder og lokale lenker. Landsdekkende kilder (NJFF, Kartverket …) står der de brukes. */
export const KILDER = {
	/** Kommunens side om fritidsfiske: kjøpesteder, Vipps og forbudsvann. */
	fritidsfiske: "https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/fritidsfiske/",
	/** «Tur- og fiskekart for Karmøy kommune» (PDF): godkjente vann, soner, forbud og sjøfiskeplasser. */
	fiskekart: "https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf",
	/** Kommunens side «Ut på tur». */
	utPåTur: "https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/",
	/** Kommunens turkart hos kommunekart.com. */
	kommunekart: "https://kommunekart.com/klient/karm%C3%B8y/turstier",
	/** Turforslag for kommunen på UT.no. */
	utno: "https://ut.no/utforsker/kommune/17396/karmy/turforslag",
	/** Eieren 2026-12-21; brukernes spor uten åpen lisens, så bare lenke. */
	komoot: "https://www.komoot.com/guide/664210/vandring-rundt-karmy",
	/** Haugesund Turistforening (DNT): lette og barnevennlige turer på Karmøy; sporene ligger på UT.no. */
	dnt: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/turtips-karmoy/",
};

// ---------- Kommunens stikart ----------

/**
 * Kommunens turkart som kartbildetjeneste (Norkart GISLINE WMS, laget «Turstier»), samme stier som i
 * kommunekart.com. Gåturen leser stiene fra bildene. Eieren 2026-12-18: «Kommunens turkart kan
 * brukes». Sett til `null` i en kommune uten en slik tjeneste; gåturen bruker da bare Kartverkets
 * kart og Turrutebasen.
 */
export const STIKART_WMS = { adresse: "https://wms.gisline.no/wms-Karmoy", lag: "Turstier" };

// ---------- Det appen viser bare i denne kommunen ----------

/** Om kommunen har sjøfiskeplasser (public/data/<id>/sjofiske.json). Uten vises ikke valget «Sjøfiske fra land». */
export const SJØFISKE = true;

/** Karmøy viser kommunens sjøfiskeplasser; Friluftsrådet Vests områder er ikke lagt inn her. */
export const FRILUFT_SIDE = null;

/** Kommunens egne turer i turlista (kommuneturer.json, se Vindafjord): ikke hentet for denne kommunen. */
export const KOMMUNETURER = false;

/** Lakseelver (lakseelver.js): ingen elver i kommunen står i forskriften på Lovdata (vedlegg I og II, lest 2026-12-23). */
export const LAKSEELVER = [];

/** Lenkene under turlista, i rekkefølge. Bare lenker; ingen spor kopieres. */
export const TURLENKER = [
	{ navn: "Kommunens turkart", kort: "kommunens turkart", lenke: KILDER.kommunekart },
	{ navn: "Turforslag på UT.no", kort: "UT.no", lenke: KILDER.utno },
	{ navn: "DNT: turtips på Karmøy", kort: "DNTs turtips", lenke: KILDER.dnt },
	{ navn: "Turer på Komoot", kort: "Komoot", lenke: KILDER.komoot },
	{ navn: "Kommunen: Ut på tur", lenke: KILDER.utPåTur },
];

// ---------- Vekt på fisken ----------

/**
 * Vekt på fisken i vannene der en kilde oppgir den (public/snittvekt.js), per vann-id: `snitt` (gram) med
 * `antall` og `år` er prøvefiske, `fra`–`til` er størrelsen oppgitt på Mittfiske (uten forfatter og dato, lest 2026-12-31).
 */
export const SNITTVEKT = {
	// Stiklevatnet: 94 ørret, 18 612 g
	s366102: [{ art: "ørret", snitt: 198, antall: 94, år: 1990, kilde: "Persson 1990, Fylkesmannen i Rogaland (via GBIF)", lenke: "https://www.gbif.org/dataset/21f3f476-d23c-4d9a-a803-88cf4c2b24a9" }],
	// Vaulen: «Vaulen-Tistrei» i kilden, 58 ørret, 13 978 g
	s910730: [{ art: "ørret", snitt: 241, antall: 58, år: 1990, kilde: "Persson 1990, Fylkesmannen i Rogaland (via GBIF)", lenke: "https://www.gbif.org/dataset/21f3f476-d23c-4d9a-a803-88cf4c2b24a9", merknad: "ett tall for Vaulen og Tistreivatnet sammen" }],
	// Tistreivatnet
	s306901: [
		{ art: "ørret", snitt: 241, antall: 58, år: 1990, kilde: "Persson 1990, Fylkesmannen i Rogaland (via GBIF)", lenke: "https://www.gbif.org/dataset/21f3f476-d23c-4d9a-a803-88cf4c2b24a9", merknad: "ett tall for Vaulen og Tistreivatnet sammen" },
		{ art: "ørret", fra: 150, til: 300, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/tistreivatnet/" },
	],
	// Aureivatnet
	s548898: [{ art: "ørret", fra: 200, til: 400, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/aureivatnet/" }],
	// Grodvatnet
	s730565: [{ art: "ørret", fra: 50, til: 300, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/grodvatnet/" }],
	// Nedre Helgalandsvatnet
	s427962: [{ art: "ørret", fra: 200, til: 300, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/nedre-helgalandsvatnet/" }],
	// Nordre Brekkevatnet
	s427898: [{ art: "ørret", fra: 50, til: 200, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/nordre-brekkevatnet/" }],
	// Røyningsvatnet (det nordre, nr. 20 i fiskekartet)
	s911001: [{ art: "ørret", fra: 50, til: 350, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/royningsvatnet-3/" }],
};

/** Raden «Fiskekort, soner og forbud» i «© Kilder»: tekst og lenker. */
export const KILDE_FISKEKORT = {
	tekst: "Karmøy kommune:",
	lenker: [
		{ navn: "Tur- og fiskekart", lenke: KILDER.fiskekart },
		{ navn: "siden om fritidsfiske", lenke: KILDER.fritidsfiske },
	],
};

/**
 * Tekstene som er skrevet for denne kommunen (ren tekst, uten HTML). `null` betyr at appen bruker
 * den vanlige teksten for kommuner med fiskekortsoner (public/regler.js og public/infoboks.js).
 */
export const TEKST = {
	/** Merket øverst i infoboksen for et vann med fiskekort; `null` gir «Godkjent fiskevann · Sone …». */
	fiskekortMerke: null,
	/** Linja over kjøpestedene; `null` gir grunneierlaget for sonen. */
	salgInnledning: null,
	/** Linja under kjøpestedene. */
	salgFot: "Kommunen oppgir ikke priser – spør i butikken",
	/** Vann uten status fra kommunen. */
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Vannet er ikke med i kommunens fiskekart. Fiskeretten tilhører grunneier, så spør om lov før du fisker.",
	/** Vann med fritt fiske (STANDARD_STATUS «fritt»); brukes ikke her. */
	frittTittel: null,
	frittTekst: null,
	/** «Regler & kort»: avsnittet om fiskekort. `null` gir avsnittet om sonene, laget fra SONER og UTSALG. */
	reglerFiskekort: null,
	/** Under kjøpestedene i «Regler & kort». */
	reglerFiskekortFot: "Fiskekortsalget drives av grunneierlagene, ikke kommunen, og fiskeretten i vannene utenfor fiskekortsonene tilhører grunneierne. Spør om pris i butikkene eller se prisen i Vipps (Vest-Karmøy).",
	/** «Regler & kort»: smittevern, eller `null` når kommunen ikke har oppgitt noe. */
	smittevern: {
		tittel: "Smittevern (vasspest)",
		tekst: "Tørk eller desinfiser alltid vadere, håv og sluker før du flytter deg til et nytt vann på Karmøy,",
		kildeNavn: "Tur- og fiskekart for Karmøy (PDF)",
		kildeLenke: KILDER.fiskekart,
	},
	/** «Regler & kort»: vannene uten status fra kommunen. */
	andreVann: "Gule/grå vann er ikke med i fiskekartet. Fiskeretten tilhører grunneier – spør om lov før du fisker.",
	/** Eksempelteksten i skjemaet «Merk som sone». */
	merkSoneEksempel: "f.eks. Avklart med Vest-Karmøy grunneierlag, mai 2026",
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: null,
};

// ---------- Det som ikke står her ----------
//
// - Appens navn, adressen, tidssonen, værpunktet og områdene i serverdelen: public/kommuner.js
//   (felles for alle kommunene; serverdelen leser bare den fila).
// - Vannene med status (GODKJENTE_VANN, FORBUDSVANN): scripts/kommuner/karmoy.mjs. De er store
//   lister som bare importen trenger, og skal ikke lastes ned av appen.
// - Turforslagene: lista i scripts/regn-turforslag.mjs.
// - Sjøfiskeplassene: scripts/hent-sjofiske.py leser kommunens PDF (skrevet for akkurat den).
// - Esri-nøklene: public/nokler.js. ADMIN_NOKKEL og D1-databasen: Cloudflare og wrangler.jsonc.
// - Navnet på databasefila og backupen (karmoy.sqlite3): byttes aldri i en app som er i bruk.
