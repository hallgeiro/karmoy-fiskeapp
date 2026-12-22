// Innstillingene for Vindafjord kommune. Samme oppbygning som public/kommuner/karmoy.js; se
// forklaringene der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger
// nettleseren.
//
// Vindafjord har ikke fiskekortsoner. Det appen sier om fiskekort, er det som er lest på selve
// siden (2026-12-22): Vatsvatnet Grunneigarlags tilbud på Inatur, som gjelder Vatsvassdraget
// (Storavatnet, også kalt Vatsvatnet, Landavatnet og Røyrtjørna). Kommunen har en egen side om
// fiske i ferskvann med flere vann, priser og vann med fritt fiske, men den kunne ikke åpnes da
// dette ble laget (bare sett som utdrag i søk). Vannene der vises derfor som «kontakt grunneier»,
// med lenke til kommunens side, til siden er lest (plans/README.md).
//
// Inatur oppgir en privatperson som kontakt for grunneierlaget; navn og telefon til privatpersoner
// vises ikke (eieren 2026-12-22). Appen viser til Inatur og til kommunens servicetorg.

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

/** Vindafjord har ingen fiskekortsoner. Vannene i Vatsvassdraget får «sonen» Vatsvassdraget, fordi et vann med fiskekort må ha en sone. */
export const SONER = ["Vatsvassdraget"];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vann uten en kilde appen har lest, vises som «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Vatsvatnet Grunneigarlags tilbud på Inatur (lest 2026-12-22). */
const INATUR_VATSVASSDRAGET = "https://www.inatur.no/fiske/60eea59c18ed4d00033b5d57";
/** Kommunens side om fiske i ferskvann (ikke lest: nettverket slapp ikke gjennom). */
const KOMMUNENS_FISKESIDE = "https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/fiske-i-ferskvatn/";
const KOMMUNENS_LAKSESIDE = "https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/laksefiske/";

/** Hvor man kjøper fiskekort og hvor man spør. Telefonen er kommunens sentralbord. */
export const UTSALG = {
	inaturVats: {
		type: "nett",
		navn: "Inatur: Innlandsfiske i Vatsvassdraget",
		sted: "Vatsvatnet Grunneigarlag",
		info: "Prisen står på Inatur når du velger kort.",
		lenke: INATUR_VATSVASSDRAGET,
	},
	servicetorget: {
		type: "kontakt",
		navn: "Servicetorget i Vindafjord kommune",
		telefon: ["53 65 65 65"],
		info: "Spør her om vann som ikke står i appen.",
		lenke: KOMMUNENS_FISKESIDE,
	},
};
export const SALG_PER_SONE = { Vatsvassdraget: [UTSALG.inaturVats] };
export const GRUNNEIERLAG = { Vatsvassdraget: "Vatsvatnet Grunneigarlag" };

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

/** Ikke undersøkt om Vindafjord har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Appen har ingen kilde for sjøfiskeplasser i Vindafjord. */
export const SJØFISKE = false;

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Turforslag på UT.no", kort: "UT.no", lenke: KILDER.utno }];

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Vatsvassdraget: Vatsvatnet Grunneigarlag på Inatur (lest 22.12.2026). Kommunens side om fiske i ferskvann er ikke lest av appen ennå, så de andre vannene vises som «kontakt grunneier». Kilder:",
	lenker: [
		{ navn: "Inatur: Vatsvassdraget", lenke: INATUR_VATSVASSDRAGET },
		{ navn: "Vindafjord kommune: Fiske i ferskvatn", lenke: KOMMUNENS_FISKESIDE },
	],
};

const INATUR_LEST = "Inatur, lest 22.12.2026";

/** Tekstene som er skrevet for Vindafjord (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: "✓ Fiskekort påbudt · Vatsvassdraget",
	salgInnledning: null,
	salgFot: "Prisen står på Inatur",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Appen har ingen bekreftet opplysning om dette vannet. Kommunen har en liste over vann med fiskekort og vann med fritt fiske på siden «Fiske i ferskvatn» (vindafjord.kommune.no). Står ikke vannet der, spør grunneier eller servicetorget i Vindafjord kommune før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Vindafjord",
		avsnitt: [
			`Vatsvassdraget (Storavatnet, også kalt Vatsvatnet, Landavatnet og Røyrtjørna): fiskekort fra Vatsvatnet Grunneigarlag kjøpes på Inatur (${INATUR_LEST}).`,
			"Reglene der: bare stang og håndsnøre. Garn er ikke tillatt i vassdraget. Sjøørret og ål er fredet og skal settes ut igjen. Laks kan bare fiskes når Åmselva er åpen (1.–31. august), og bare i Vatsvatnet. Fisk ikke nærmere enn 100 m fra der elvene renner inn og ut. Fangsten skal rapporteres. Åmselva har egne fiskekort.",
			"Kommunen har en egen side om fiske i ferskvann, med flere vann med fiskekort hos grunneierne og noen vann med fritt fiske, og en side om laksefiske i elvene. Appen har ikke fått lest de sidene ennå, så de vannene vises som «kontakt grunneier» her. Les kommunens side før du fisker.",
			"Laks og sjøørret i ferskvann krever fiskekort for elva og fiskeravgift til staten.",
		],
		kildeNavn: "Inatur: Innlandsfiske i Vatsvassdraget",
		kildeLenke: INATUR_VATSVASSDRAGET,
	},
	reglerFiskekortFot: "Appen viser vannene i Vindafjord som har navn i Kartverkets stedsnavnregister.",
	smittevern: null,
	andreVann: null,
	merkSoneEksempel: null,
};
