// Innstillingene for Vindafjord kommune. Samme oppbygning som public/kommuner/karmoy.js; se
// forklaringene der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger
// nettleseren.
//
// Vindafjord har ikke fiskekortsoner. Det appen sier om fiskekort og fritt fiske, er lest på selve
// sidene 2026-12-22: kommunens side «Fiske i ferskvatn» (sist endret 13.08.2024; kommunen skriver
// selv at lista ikke er komplett) og Vatsvatnet Grunneigarlags tilbud på Inatur. Vannene som ikke
// står noen av stedene, vises som «kontakt grunneier».
//
// Kommunen og Inatur oppgir privatpersoner med mobilnummer som selgere og kontakter. Navn og telefon
// til privatpersoner vises ikke (eieren 2026-12-22): appen sier «grunneier» og lenker til kommunens
// side, der kontakten står.

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "vindafjord";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Vindafjord";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "i Vindafjord";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "1160";

// ---------- Kartområde ----------

/**
 * Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde): hele Haugalandet, så
 * veien til vannet kan starte i nabokommunene, med så mye plass mot øst og nord at kommunen kan stå
 * midt på en bred skjerm (kartet skyves ellers vestover av grensa).
 */
export const KART_OMRÅDE = [[4.8, 58.9], [7.8, 60.5]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): hele kommunen. */
export const KART_STARTUTSNITT = [
	[59.4, 5.45],
	[59.76, 6.19],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [5.82, 59.58];

// ---------- Dataskriptene ----------

/** Boks rundt kommunen for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.39, vest: 5.44, nord: 59.77, øst: 6.2 };

// ---------- Fiskekort ----------

/**
 * Vindafjord har ingen fiskekortsoner. Hvert vann eller vassdrag med fiskekort har sin egen selger,
 * så de står som hver sin «sone», fordi et vann med fiskekort må ha en sone.
 */
export const SONER = ["Vatsvassdraget", "Fjellgardsvatnet", "Øklandsvatnet", "Bjordalsvassdraget", "Grautvatnet"];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vannlista deles ikke i landsdeler; den grupperes etter fiskerett. */
export const LANDSDELER = null;
/** Vann som verken kommunens side eller Inatur nevner, vises som «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Vatsvatnet Grunneigarlags tilbud på Inatur (lest 2026-12-22). */
const INATUR_VATSVASSDRAGET = "https://www.inatur.no/fiske/60eea59c18ed4d00033b5d57";
/** Kommunens side om fiske i ferskvann (sist endret 13.08.2024, lest 2026-12-22). */
const KOMMUNENS_FISKESIDE = "https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/fiske-i-ferskvatn/";
/** Kommunens side om laksefiske i elvene (ikke brukt som kilde for vannene). */
const KOMMUNENS_LAKSESIDE = "https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/laksefiske/";
/** Selgeren er en privatperson: appen viser til kommunens side, der navnet og nummeret står. */
const HVEM_SELGER = "Kommunens side oppgir hvem du kontakter.";

/**
 * Hvor man kjøper fiskekort. Prisene er fra kommunens side. Der selgeren er en privatperson, går
 * lenka til kommunens side i stedet for at appen viser navn og telefon.
 */
export const UTSALG = {
	inaturVats: {
		type: "nett",
		navn: "Inatur: Innlandsfiske i Vatsvassdraget",
		sted: "Vatsvatnet Grunneigarlag",
		info: "Prisen står på Inatur når du velger kort. Kommunen oppgir at kortet også selges hos Nesheimstunet.",
		lenke: INATUR_VATSVASSDRAGET,
	},
	fjellgardsvatnet: {
		type: "kontakt",
		navn: "Grunneierne ved Fjellgardsvatnet",
		sted: "Dagskort 50 kr, årskort 200 kr",
		info: HVEM_SELGER,
		lenke: KOMMUNENS_FISKESIDE,
	},
	øklandsvatnet: {
		type: "kontakt",
		navn: "Lokal selger ved Øklandsvatnet",
		sted: "Dagskort 50 kr, årskort 200 kr",
		info: `Parkering på Opheim koster det samme. ${HVEM_SELGER}`,
		lenke: KOMMUNENS_FISKESIDE,
	},
	bjordal: {
		type: "kontakt",
		navn: "Grunneier i Bjordal",
		sted: "30 kr per døgn, 75 kr for helg, 300 kr for årskort",
		info: HVEM_SELGER,
		lenke: KOMMUNENS_FISKESIDE,
	},
	grautvatnet: {
		type: "kontakt",
		navn: "Grunneier ved Grautvatnet",
		sted: "Kommunen oppgir ikke pris",
		info: HVEM_SELGER,
		lenke: KOMMUNENS_FISKESIDE,
	},
};
export const SALG_PER_SONE = {
	Vatsvassdraget: [UTSALG.inaturVats],
	Fjellgardsvatnet: [UTSALG.fjellgardsvatnet],
	Øklandsvatnet: [UTSALG.øklandsvatnet],
	Bjordalsvassdraget: [UTSALG.bjordal],
	Grautvatnet: [UTSALG.grautvatnet],
};
/** Bare Vatsvassdraget har et lag; de andre kortene selges av grunneierne selv. */
export const GRUNNEIERLAG = { Vatsvassdraget: "Vatsvatnet Grunneigarlag", Fjellgardsvatnet: null, Øklandsvatnet: null, Bjordalsvassdraget: null, Grautvatnet: null };

// ---------- Kildelenker ----------

/** Kommunens egne sider. Vindafjord har ikke fiskekart. */
export const KILDER = {
	/** Kommunens side om fiske i ferskvann: vann med kort, priser og frie vann. */
	fritidsfiske: KOMMUNENS_FISKESIDE,
	fiskekart: null,
	/** Kommunens side om laksefiske i elvene. */
	laksefiske: KOMMUNENS_LAKSESIDE,
	/** UT.no (DNT): turforslag i hele landet. Appen har ikke en egen lenke for kommunen. */
	utno: "https://ut.no/",
};

// ---------- Kommunens stikart ----------

/**
 * Kommunens turkart (wms.gisline.no/wms-vindafjord) brukes til turene i turlista (KOMMUNETURER), men ikke som
 * stikart for gåturen: kartbildene hentes ikke gjennom serveren ennå (plans/README.md). Gåturen bruker
 * Kartverkets kart og Turrutebasen.
 */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Sjøfiskeplassene i Vindafjord står i public/data/vindafjord/sjofiske.json, hver med kilde (skrevet for hånd, se DESIGN.md). */
export const SJØFISKE = true;

/** Friluftsrådet Vests side med de offentlige friluftsområdene i kommunen (kilden til friluft.json), eller null. */
export const FRILUFT_SIDE = "https://www.frivest.no/lokalt/vindafjord";

/** Turene kommunen beskriver på nettsiden sin, med traseen lest ut av kommunens turkart: public/data/vindafjord/kommuneturer.json (`npm run kommunetur:hent`, se DESIGN.md). */
export const KOMMUNETURER = true;

/** Lakseelvene i kommunen (lakseelver.js): fisketid og kvote fra forskriften på Lovdata (vedlegg I og II, lest 2026-12-23), punktet fra Kartverkets stedsnavn. `åpen: null` er ikke åpnet for fiske. */
export const LAKSEELVER = [
	{ navn: "Vikedalselva", lat: 59.51298, lng: 5.91817, åpen: { laks: ["07-01", "08-15"] }, stengteDager: ["mandag", "tirsdag"], kvote: "1 laks per fisker per døgn", midtsesong: true, kort: { navn: "vikedalselva.no", lenke: "https://www.vikedalselva.no/" } },
	{ navn: "Rødneelva", lat: 59.57253, lng: 5.89148, åpen: { laks: ["07-01", "08-15"] }, stengteDager: ["mandag", "tirsdag", "onsdag", "torsdag"], kvote: "2 laks per fisker per døgn", kort: { navn: "kommunens side om laksefiske", lenke: KOMMUNENS_LAKSESIDE } },
	{ navn: "Åmselva", lat: 59.47904, lng: 5.73317, åpen: { laks: ["08-01", "08-31"] }, kvote: "1 laks per fisker per døgn", kort: { navn: "kommunens side om laksefiske", lenke: KOMMUNENS_LAKSESIDE } },
	{ navn: "Svendsbøelva", lat: 59.54143, lng: 5.57312, åpen: { laks: ["08-01", "08-31"] }, kvote: "2 laks per fisker per døgn", kort: { navn: "kommunens side om laksefiske", lenke: KOMMUNENS_LAKSESIDE } },
	{ navn: "Vågselva", lat: 59.5917, lng: 5.73182, åpen: { laks: ["08-01", "08-31"] }, kvote: "1 laks per fisker per døgn", kort: { navn: "kommunens side om laksefiske", lenke: KOMMUNENS_LAKSESIDE } },
	{ navn: "Oselva", lat: 59.60695, lng: 5.83103, åpen: null },
];

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Turforslag på UT.no", kort: "UT.no", lenke: KILDER.utno }];

// ---------- Vekt på fisken ----------

/**
 * Vekt på fisken i vannene der en kilde oppgir den (public/snittvekt.js), per vann-id: `snitt` (gram) med
 * `antall` og `år` er prøvefiske, `fra`–`til` er størrelsen oppgitt på Mittfiske (uten forfatter og dato, lest 2026-12-31).
 */
export const SNITTVEKT = {};

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Vindafjord kommunes side «Fiske i ferskvatn» (sist endret 13.08.2024, lest 22.12.2026; kommunen skriver at lista ikke er komplett) og Vatsvatnet Grunneigarlag på Inatur (lest 22.12.2026). Vann som ikke står der, vises som «kontakt grunneier». Kilder:",
	lenker: [
		{ navn: "Vindafjord kommune: Fiske i ferskvatn", lenke: KOMMUNENS_FISKESIDE },
		{ navn: "Inatur: Vatsvassdraget", lenke: INATUR_VATSVASSDRAGET },
	],
};

const KOMMUNEN_LEST = "Vindafjord kommune, «Fiske i ferskvatn», sist endret 13.08.2024";
const INATUR_LEST = "Inatur, lest 22.12.2026";

/** Tekstene som er skrevet for Vindafjord (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: "✓ Fiskekort påbudt",
	salgInnledning: `Fiskekort er pålagt i dette vannet (${KOMMUNEN_LEST}).`,
	salgFot: "Prisene er fra kommunens side og kan være endret",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Vannet står ikke på kommunens liste over fiskevann, som ikke er komplett. Kommunen skriver at det er god skikk å spørre nærmeste gard eller nabo til vannet om hvem som selger fiskekort, eller spørre på nærmeste butikk eller bensinstasjon.",
	frittTittel: "Fritt fiske",
	frittTekst: `Kommunen oppgir fritt fiske i dette vannet (${KOMMUNEN_LEST}). Her kan du fiske uten fiskekort. Vis hensyn til grunneier, dyr på beite og gjerder.`,
	reglerFiskekort: {
		tittel: "Fiskekort i Vindafjord",
		avsnitt: [
			"Vindafjord har ikke fiskekortsoner. Kommunen har en liste over fiskevann med kortsalg og priser, og skriver selv at den ikke er komplett. Appen viser vannene på lista som grønne (fiskekort) eller blå (fritt fiske), og resten som «kontakt grunneier».",
			"Fiskekort hos grunneierne: Fjellgardsvatnet og Øklandsvatnet (dagskort 50 kr, årskort 200 kr), Bjordalsvassdraget med Holmavatnet, Longåsdalsvatnet og Bjordalsvatnet (30 kr per døgn, 75 kr for helg, 300 kr for årskort) og Grautvatnet (pris ikke oppgitt). Kommunens side oppgir hvem du kontakter.",
			"Fritt fiske: Ølmedalsvatnet, Børkjelandsvatnet, Gjerdesdalsvatnet og Malasetvatnet. I Stokkadalsvatnet oppgir kommunen fritt fiske fra én grunneiers eiendom.",
			`Vatsvassdraget (Vatsvatnet, også kalt Storavatnet, Landavatnet og Røyrtjørna): fiskekort fra Vatsvatnet Grunneigarlag kjøpes på Inatur. Reglene der (${INATUR_LEST}): bare stang og håndsnøre. Garn er ikke tillatt i vassdraget. Sjøørret og ål er fredet og skal settes ut igjen. Laks kan bare fiskes når Åmselva er åpen (1.–31. august), og bare i Vatsvatnet. Fisk ikke nærmere enn 100 m fra der elvene renner inn og ut. Fangsten skal rapporteres. Åmselva har egne fiskekort.`,
			"Står ikke vannet på lista, er det ifølge kommunen god skikk å spørre nærmeste gard eller nabo til vannet om hvem som selger fiskekort. Laks og sjøørret i elvene krever fiskekort for elva og fiskeravgift til staten.",
		],
		kildeNavn: "Vindafjord kommune: Fiske i ferskvatn",
		kildeLenke: KOMMUNENS_FISKESIDE,
	},
	reglerFiskekortFot: "Appen viser vannene i Vindafjord som har navn i Kartverkets stedsnavnregister. Prisene er fra kommunens side, sist endret 13.08.2024.",
	smittevern: null,
	andreVann: null,
	merkSoneEksempel: null,
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: [
		{ tekst: "Ved elver og bekker med laks eller sjøørret er alt fiske forbudt de første 100 m fra munningen. Unntaket er stangfiske fra land i den tida elva er åpen for fiske.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 3", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ laksefredning: true, tekst: "1. mars–30. april er fiske etter laks og sjøørret forbudt i Ryfylkefjordene innenfor en linje mellom Tungenes og Kårstø. Skjoldafjorden nord for Borgøyna er unntatt. Appen har ikke kontrollert linja mot kart.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 2", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ tekst: "Fredningssoner 15. april–15. oktober ved Vikedalselva, Sandeidelvene, Åmselva og Svendsbøelva (Otertong). De første 100 m fra munningen er bare stangfiske fra land tillatt, og bare når elva er åpen. Lenger ute i sonen er stang og håndsnøre tillatt.", kildeNavn: "Forskrift om fredingssoner og nedsenking av garn i sjø, Rogaland", kildeLenke: "https://lovdata.no/dokument/LF/forskrift/2004-04-29-694" },
	],
};
