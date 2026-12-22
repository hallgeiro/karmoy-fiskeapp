// Innstillingene for Etne kommune. Samme oppbygning som public/kommuner/karmoy.js; se forklaringene
// der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger nettleseren.
//
// Etne har ikke fiskekortsoner. Det appen sier om fiskekort, er det som er lest på selve siden
// (2026-12-22): Stordalsvatnet Fiskelags tilbud på Inatur. Kommunens side om innlandsfiske og
// sidene til lagene i Etnefjella (kort, selgere og priser) kunne ikke åpnes da dette ble laget
// (bare sett som utdrag i søk). Fjellvannene vises derfor som «kontakt grunneier», med lenke til
// kommunens side, til sidene er lest (plans/README.md).
//
// Etne ligger i Vestland. Navn og telefon til privatpersoner vises ikke (eieren 2026-12-22).

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "etne";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Etne";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "i Etne";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "4611";

// ---------- Kartområde ----------

/**
 * Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde): hele Haugalandet, så
 * veien til vannet kan starte i nabokommunene, med så mye plass mot øst og nord at kommunen kan stå
 * midt på en bred skjerm (kartet skyves ellers vestover av grensa).
 */
export const KART_OMRÅDE = [[4.8, 58.9], [7.8, 60.5]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): hele kommunen. */
export const KART_STARTUTSNITT = [
	[59.57, 5.76],
	[60.02, 6.53],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [6.1, 59.75];

// ---------- Dataskriptene ----------

/** Boks rundt kommunen for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.56, vest: 5.75, nord: 60.03, øst: 6.54 };

// ---------- Fiskekort ----------

/** Etne har ingen fiskekortsoner. Stordalsvatnet får «sonen» Stordalsvatnet, fordi et vann med fiskekort må ha en sone. */
export const SONER = ["Stordalsvatnet"];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vann uten en kilde appen har lest, vises som «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Stordalsvatnet Fiskelags tilbud på Inatur (lest 2026-12-22). */
const INATUR_STORDALSVATNET = "https://www.inatur.no/fiske/537c6751e4b026d425952cad";
/** Kommunens side om innlandsfiske (ikke lest: nettverket slapp ikke gjennom). */
const KOMMUNENS_FISKESIDE = "https://www.etne.kommune.no/naring-natur-og-miljo/natur-og-miljovern/innlandsfiske/";

/** Hvor man kjøper fiskekort og hvor man spør. */
export const UTSALG = {
	inaturStordalsvatnet: {
		type: "nett",
		navn: "Inatur: Stordalsvatnet i Etne",
		sted: "Stordalsvatnet Fiskelag",
		info: "Prisen står på Inatur når du velger kort.",
		lenke: INATUR_STORDALSVATNET,
	},
	kommunen: {
		type: "kontakt",
		navn: "Etne kommune: Innlandsfiske",
		info: "Kommunens oversikt over fiskekort i Etnefjella og de andre vannene.",
		lenke: KOMMUNENS_FISKESIDE,
	},
};
export const SALG_PER_SONE = { Stordalsvatnet: [UTSALG.inaturStordalsvatnet] };
export const GRUNNEIERLAG = { Stordalsvatnet: "Stordalsvatnet Fiskelag" };

// ---------- Kildelenker ----------

/** Kommunens egne sider. Etne har ikke fiskekart. */
export const KILDER = {
	/** Kommunens side om innlandsfiske. */
	fritidsfiske: KOMMUNENS_FISKESIDE,
	fiskekart: null,
	/** UT.no (DNT): turforslag i hele landet. Appen har ikke en egen lenke for kommunen. */
	utno: "https://ut.no/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Etne har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Appen har ingen kilde for sjøfiskeplasser i Etne. */
export const SJØFISKE = false;

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Turforslag på UT.no", kort: "UT.no", lenke: KILDER.utno }];

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Stordalsvatnet: Stordalsvatnet Fiskelag på Inatur (lest 22.12.2026). Kommunens side om innlandsfiske og sidene til lagene i Etnefjella er ikke lest av appen ennå, så de andre vannene vises som «kontakt grunneier». Kilder:",
	lenker: [
		{ navn: "Inatur: Stordalsvatnet", lenke: INATUR_STORDALSVATNET },
		{ navn: "Etne kommune: Innlandsfiske", lenke: KOMMUNENS_FISKESIDE },
	],
};

const INATUR_LEST = "Inatur, lest 22.12.2026";

/** Tekstene som er skrevet for Etne (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: "✓ Fiskekort påbudt · Stordalsvatnet Fiskelag",
	salgInnledning: null,
	salgFot: "Prisen står på Inatur",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Appen har ingen bekreftet opplysning om dette vannet. Etne kommune skriver om fiskekort i Etnefjella og de andre vannene på siden «Innlandsfiske» (etne.kommune.no). Les den, eller spør grunneier, før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Etne",
		avsnitt: [
			`Stordalsvatnet: fiskekort fra Stordalsvatnet Fiskelag, der grunneierne rundt vannet er med, kjøpes på Inatur (${INATUR_LEST}).`,
			"Reglene der: bare stang og håndsnøre. Innlandsfisk kan fiskes hele året. Utenom 15. juni–15. august er det ikke lov å fiske nærmere enn 100 m fra der elvene renner inn og ut. I tiden 15. juni–15. august må du også betale fiskeravgift til staten. Ål er fredet. Fangsten skal rapporteres. Garnfiske må avtales med fiskelaget.",
			"Fjellvannene i Etnefjella og resten av kommunen: kommunen har en egen side om innlandsfiske med fiskekort og selgere. Appen har ikke fått lest den siden ennå, så de vannene vises som «kontakt grunneier» her. Les kommunens side før du fisker.",
			"Etneelva er lakseelv med egne regler og egne fiskekort. Laks og sjøørret i ferskvann krever fiskekort for elva og fiskeravgift til staten.",
		],
		kildeNavn: "Inatur: Stordalsvatnet i Etne",
		kildeLenke: INATUR_STORDALSVATNET,
	},
	reglerFiskekortFot: "Appen viser vannene i Etne som har navn i Kartverkets stedsnavnregister.",
	smittevern: null,
	andreVann: null,
	merkSoneEksempel: null,
};
