// Konfigurasjonen for kommunen: alt som er laget for Karmøy og må byttes når appen settes opp for en
// annen kommune. Appen (public/), serverdelen (worker/) og dataskriptene (scripts/) leser herfra, så
// verdiene står ett sted. Fila har ingen importer og ingen kode som trenger nettleseren, så Node,
// Cloudflare-Workeren og nettleseren kan lese den som den er.
//
// Veiledning for en ny kommune: docs/ny-kommune.md. Det som IKKE står her, og hvorfor, står nederst.

// ---------- Navn ----------

/** Appens navn, slik det står i titler, backupen og delte lenker. */
export const APP_NAVN = "Karmøy Fiskevann";
/** Kommunens navn i løpende tekst («for langt fra Karmøy», «Kilde: Karmøy kommune»). */
export const KOMMUNE_NAVN = "Karmøy";
/** Kartverkets kommunenummer: stedsnavn (SSR), kommunegrensa og OpenStreetMap slås opp på det. */
export const KOMMUNENR = "1149";
/** Adressen appen er publisert på (uten skråstrek til slutt). Esri-rutenøkkelen er låst til den. */
export const APP_ADRESSE = "https://karmoyfiske.hallgeirolsen.com";
/** Tidssonen klokkeslett vises i (Fisketider, flo og fjære). */
export const TIDSSONE = "Europe/Oslo";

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
/** Ett punkt midt i kommunen som værvarselet hentes for (Fisketider og været i 3D). */
export const VÆRPUNKT = { lat: 59.27, lng: 5.28 };

// ---------- Områder i serverdelen og dataskriptene ----------

/** Turer som deles, må ligge innenfor dette, [[vest, sør], [øst, nord]] (worker/index.js). */
export const SERVER_TUR_OMRÅDE = [[4.8, 58.9], [5.9, 59.7]];
/** Flo og fjære hentes bare for punkter innenfor dette (worker/vaer.js). */
export const SERVER_TIDEVANN_OMRÅDE = { vest: 4.5, sør: 58.9, øst: 6.0, nord: 59.7 };
/**
 * Kartbilder innenfor dette mellomlagres i Cloudflare; resten sendes videre til kilden, så Workeren
 * ikke blir en åpen mellomstasjon (worker/fliser.js). Kommunen med god margin.
 */
export const SERVER_FLIS_OMRÅDE = { vest: 4.0, sør: 58.5, øst: 6.8, nord: 60.2 };
/**
 * Boks rundt kommunen for dataskriptene (Overpass, GBIF, Turrutebasen). Kommunegrensa avgjør fortsatt
 * hva som er med; boksen gjør bare spørringene lettere.
 */
export const IMPORT_BOKS = { sør: 59.04, vest: 5.0, nord: 59.47, øst: 5.5 };

// ---------- Fiskekort: soner, kjøpesteder og grunneierlag ----------

/** Fiskekortsonene, fra kommunens tur- og fiskekart. Tom liste i en kommune uten soner. */
export const SONER = ["Vest-Karmøy", "Øst-Karmøy", "Avaldsnes", "Fastlandet/Fosen"];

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

// ---------- Det som ikke står her ----------
//
// - Vannene med status (GODKJENTE_VANN, FORBUDSVANN): øverst i scripts/hent-vann.mjs. De er store
//   lister som bare importen trenger, og skal ikke lastes ned av appen.
// - Turforslagene: lista i scripts/regn-turforslag.mjs.
// - Sjøfiskeplassene: scripts/hent-sjofiske.py leser kommunens PDF (skrevet for akkurat den).
// - Esri-nøklene: public/nokler.js. ADMIN_NOKKEL og D1-databasen: Cloudflare og wrangler.jsonc.
// - Faste tekster i public/index.html, 3d.html, godkjenn.html og manifest.webmanifest (tittel,
//   beskrivelse, «© Kilder»): HTML og manifest kan ikke lese en JavaScript-fil.
// - Navnet på databasefila og backupen (karmoy.sqlite3): byttes aldri i en app som er i bruk.
