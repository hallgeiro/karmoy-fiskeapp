// Innstillingene for Utsira kommune. Samme oppbygning som public/kommuner/karmoy.js; se forklaringene
// der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger nettleseren.
//
// Appen har ingen kilde for ferskvannsfiske på Utsira (søkt 2026-12-22). Kartverkets stedsnavnregister
// har to vann med navn på øya, og de vises som «kontakt grunneier». Kommunens nettsider kunne ikke
// åpnes da dette ble laget: søketreff tyder på at sidene om fiske handler om sjøfiske, og at
// Laugarvatnet er drikkevannskilde, men ingen av delene er lest på selve siden og vises derfor ikke
// som opplysninger i appen. Utsira er lagt inn for turene og toppene.

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "utsira";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Utsira";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "på Utsira";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "1151";

// ---------- Kartområde ----------

/** Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde): fra havet vest for Utsira til fastlandet, så veien kan starte ved ferja i Haugesund. */
export const KART_OMRÅDE = [[4.5, 58.9], [5.9, 59.7]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): hele øya. */
export const KART_STARTUTSNITT = [
	[59.29, 4.84],
	[59.325, 4.93],
];
/** Midten av øya [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [4.885, 59.307];

// ---------- Dataskriptene ----------

/** Boks rundt øya for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.27, vest: 4.8, nord: 59.34, øst: 4.96 };

// ---------- Fiskekort ----------

/** Ingen kilde beskriver fiskekort på Utsira. */
export const SONER = [];
export const SONE_VISNINGSNAVN = {};
export const SONEMERKING = false;
/** Vannene vises som «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Ingen kjøpesteder. */
export const UTSALG = {};
export const SALG_PER_SONE = {};
export const GRUNNEIERLAG = {};

// ---------- Kildelenker ----------

/** Kommunens nettsted. Undersidene om fiske kunne ikke åpnes 2026-12-22, så appen lenker bare til forsiden. */
const UTSIRA_KOMMUNE = "https://utsira.kommune.no/";

/** Kommunens egne sider. Utsira har ikke fiskekart eller en side om ferskvannsfiske appen kjenner. */
export const KILDER = {
	fritidsfiske: null,
	fiskekart: null,
	kommunen: UTSIRA_KOMMUNE,
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Utsira har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Appen har ingen kilde for sjøfiskeplasser på Utsira. */
export const SJØFISKE = false;

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Utsira kommune", kort: "kommunens nettsted", lenke: UTSIRA_KOMMUNE }];

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Appen har ikke funnet noen kilde for fiskekort eller forbud i ferskvann på Utsira (søkt 22.12.2026). Vannene vises som «kontakt grunneier». Spørsmål:",
	lenker: [{ navn: "Utsira kommune", lenke: UTSIRA_KOMMUNE }],
};

/** Tekstene som er skrevet for Utsira (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: null,
	salgInnledning: null,
	salgFot: "Appen har ingen opplysninger om fiskekort på Utsira",
	ukjentTittel: "Ukjent fiskerett – spør kommunen eller grunneier",
	ukjentTekst: "Appen har ingen opplysninger om ferskvannsfiske på Utsira, heller ikke om det er lov å fiske i dette vannet. Spør Utsira kommune eller grunneier før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Ferskvannsfiske på Utsira",
		avsnitt: [
			"Appen har ikke funnet noen kilde som beskriver ferskvannsfiske eller fiskekort på Utsira. Kartverket har navn på to vann på øya, Laugarvatnet og Måkskitmyra, og de står i kartet uten opplysninger om fiskerett.",
			"Spør Utsira kommune eller grunneier før du fisker i ferskvann. Turene og toppene på øya finner du under «Turer».",
		],
		kildeNavn: "ingen funnet per 22.12.2026",
		kildeLenke: null,
	},
	reglerFiskekortFot: "Appen har ikke sjøfiskeplasser for Utsira.",
	smittevern: null,
	andreVann: "Gule/grå vann har appen ingen opplysninger om. Fiskeretten tilhører grunneier – spør om lov før du fisker.",
	merkSoneEksempel: null,
};
