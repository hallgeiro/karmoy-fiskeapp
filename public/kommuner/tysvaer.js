// Innstillingene for Tysvær kommune. Samme oppbygning som public/kommuner/karmoy.js; se
// forklaringene der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger
// nettleseren.
//
// Tysvær har ikke fiskekortsoner, og det er ikke funnet noen offisiell kilde for fiskekort i
// kommunen (dokumentet «Fiskekort og regler på Haugalandet», 2026-12-22). Alle vannene vises derfor
// som «kontakt grunneier». De vises ikke som fritt fiske: eierens avklaring om fritt fiske gjaldt
// bare Bokn.
//
// Det eneste appen har lest på selve siden, er Vigdar Grunneigarlags tilbud på Inatur, som sier at
// Vigdarvatnet ligger delvis i Tysvær. Kartverket fører vannet under Sveio og Haugesund, så det er
// ikke blant vannene på kartet for Tysvær; fiskekortet står i «Regler & kort».
//
// Inatur oppgir en privatperson som kontakt for grunneierlaget; navn og telefon til privatpersoner
// vises ikke (eieren 2026-12-22).

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "tysvaer";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Tysvær";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "i Tysvær";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "1146";

// ---------- Kartområde ----------

/**
 * Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde): hele Haugalandet, så
 * veien til vannet kan starte i nabokommunene.
 */
export const KART_OMRÅDE = [[4.8, 58.9], [6.8, 60.2]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): hele kommunen. */
export const KART_STARTUTSNITT = [
	[59.2, 5.34],
	[59.5, 5.93],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [5.6, 59.36];

// ---------- Dataskriptene ----------

/** Boks rundt kommunen for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.19, vest: 5.33, nord: 59.51, øst: 5.94 };

// ---------- Fiskekort ----------

/** Tysvær har ingen fiskekortsoner, og ingen av vannene på kartet har fiskekort fra en kilde appen har lest. */
export const SONER = [];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vann uten en kilde appen har lest, vises som «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Vigdar Grunneigarlags tilbud på Inatur (lest 2026-12-22). */
const INATUR_VIGDAR = "https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be";
/** Kommunens nettsted (ikke lest: nettverket slapp ikke gjennom). */
const KOMMUNENS_NETTSTED = "https://www.tysver.kommune.no/";

/** Hvor man kjøper fiskekort og hvor man spør. */
export const UTSALG = {
	inaturVigdar: {
		type: "nett",
		navn: "Inatur: Fiske i Vigdarvassdraget",
		sted: "Vigdar Grunneigarlag",
		info: "Prisen står på Inatur når du velger kort.",
		lenke: INATUR_VIGDAR,
	},
	servicetorget: {
		type: "kontakt",
		navn: "Servicetorget i Tysvær kommune",
		info: "Spør her om fiske i vannene i kommunen.",
		lenke: KOMMUNENS_NETTSTED,
	},
};
export const SALG_PER_SONE = {};
export const GRUNNEIERLAG = {};

// ---------- Kildelenker ----------

/** Kommunens egne sider. Tysvær har ikke fiskekart eller en side om fiskekort som appen kjenner. */
export const KILDER = {
	fritidsfiske: null,
	fiskekart: null,
	/** Kommunens nettsted, med kontakt til servicetorget. */
	servicetorg: KOMMUNENS_NETTSTED,
	/** UT.no (DNT): turforslag i hele landet. Appen har ikke en egen lenke for kommunen. */
	utno: "https://ut.no/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Tysvær har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Appen har ingen kilde for sjøfiskeplasser i Tysvær. */
export const SJØFISKE = false;

/** Friluftsrådet Vests side med de offentlige friluftsområdene i kommunen (kilden til friluft.json), eller null. */
export const FRILUFT_SIDE = "https://www.frivest.no/lokalt/tysvaer";

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Turforslag på UT.no", kort: "UT.no", lenke: KILDER.utno }];

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Det er ikke funnet noen offisiell kilde for fiskekort i vannene i Tysvær, så de vises som «kontakt grunneier». Vigdarvatnet på grensa mot Sveio og Haugesund: Vigdar Grunneigarlag på Inatur (lest 22.12.2026). Kilder:",
	lenker: [
		{ navn: "Inatur: Vigdarvassdraget", lenke: INATUR_VIGDAR },
		{ navn: "Tysvær kommune", lenke: KOMMUNENS_NETTSTED },
	],
};

const INATUR_LEST = "Inatur, lest 22.12.2026";

/** Tekstene som er skrevet for Tysvær (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: null,
	salgInnledning: null,
	salgFot: "Prisen står der kortet selges",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Appen har ikke funnet noen offisiell opplysning om fiskekort i dette vannet. Fiskeretten tilhører grunneier, så spør grunneier eller servicetorget i Tysvær kommune før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Tysvær",
		avsnitt: [
			"Appen har ikke funnet noen offisiell oversikt over fiskekort i Tysvær. Vannene vises derfor som «kontakt grunneier»: spør grunneier eller servicetorget i kommunen før du fisker.",
			`Vigdarvatnet, på grensa mot Sveio og Haugesund, ligger delvis i Tysvær. Fiskekort fra Vigdar Grunneigarlag kjøpes på Inatur (${INATUR_LEST}). Fisk over 500 g skal settes tilbake. Garnfiske bare etter egen avtale. Kartverket fører vannet under Sveio og Haugesund, så det vises ikke på kartet for Tysvær.`,
			"Bekker og elver med laks og sjøørret krever fiskekort for elva og fiskeravgift til staten.",
		],
		kildeNavn: "Inatur: Fiske i Vigdarvassdraget",
		kildeLenke: INATUR_VIGDAR,
	},
	reglerFiskekortFot: "Appen viser vannene i Tysvær som har navn i Kartverkets stedsnavnregister.",
	smittevern: null,
	andreVann: null,
	merkSoneEksempel: null,
};
