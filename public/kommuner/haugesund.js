// Innstillingene for Haugesund kommune. Samme oppbygning som public/kommuner/karmoy.js; se
// forklaringene der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger
// nettleseren.
//
// Kilden for fiskekort og forbud er «Haugesundskortet» på Inatur, lagt ut av Haugesund og Omegn
// Jeger- og Fiskerforening (HOJFF), lest 2026-12-22: et gratis felleskort for fire kommunale vann,
// og en liste over vann som er stengt eller private. Vigdarvatnet ligger delvis i Haugesund og hører
// til Vigdarvassdraget, der Vigdar Grunneigarlag selger fiskekort på Inatur (lest samme dag).
// Kommunens egen side om tur og friluftsliv kunne ikke åpnes da dette ble laget, så ingenting herfra
// bygger på den. Vann kildene ikke nevner, vises som «kontakt grunneier».

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "haugesund";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Haugesund";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "i Haugesund";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "1106";

// ---------- Kartområde ----------

/** Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde): hele Haugalandet, så veien til vannet kan starte i nabokommunene. */
export const KART_OMRÅDE = [[4.8, 58.9], [5.9, 59.9]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): fastlandet fra Karmsundet til Vigdarvatnet. Røvær ligger ett sveip mot vest. */
export const KART_STARTUTSNITT = [
	[59.385, 5.2],
	[59.525, 5.4],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [5.3, 59.44];

// ---------- Dataskriptene ----------

/** Boks rundt kommunens landområde (med Røvær) for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.37, vest: 5.02, nord: 59.57, øst: 5.42 };

// ---------- Fiskekort ----------

/**
 * To kortordninger, ikke soner på et kart: Haugesundskortet (HOJFFs gratis felleskort for fire
 * kommunale vann) og Vigdarvassdraget (Vigdar Grunneigarlag). De står som «soner» fordi et vann med
 * fiskekort må ha en sone.
 */
export const SONER = ["Haugesundskortet", "Vigdarvassdraget"];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vann kildene ikke nevner: «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Haugesundskortet på Inatur (lest 2026-12-22). */
const INATUR_HAUGESUNDSKORTET = "https://www.inatur.no/fiske/65d46402a6d3604af4091beb";
/** Fiske i Vigdarvassdraget på Inatur (lest 2026-12-22). */
const INATUR_VIGDAR = "https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be";

/** Hvor man får fiskekort. Prisene er lest av Inatur 2026-12-22. */
export const UTSALG = {
	haugesundskortet: {
		type: "nett",
		navn: "Haugesundskortet på Inatur",
		info: "Gratis felleskort for Eivindsvatnet, Gåsavatnet, Toskatjørn og Løkavatnet (Vassbrekkevatnet). Spørsmål: Haugesund og Omegn Jeger- og Fiskerforening, post@hojff.no.",
		lenke: INATUR_HAUGESUNDSKORTET,
	},
	vigdar: {
		type: "nett",
		navn: "Vigdarvassdraget på Inatur",
		info: "Dagskort 50 kr, ukeskort 100 kr, årskort 400 kr og feriekort (1. juli–15. august) 250 kr, lest 22.12.2026.",
		lenke: INATUR_VIGDAR,
	},
};
export const SALG_PER_SONE = { Haugesundskortet: [UTSALG.haugesundskortet], Vigdarvassdraget: [UTSALG.vigdar] };
/** Hvem som utsteder kortene. */
export const GRUNNEIERLAG = { Haugesundskortet: "Haugesund og Omegn Jeger- og Fiskerforening", Vigdarvassdraget: "Vigdar Grunneigarlag" };

// ---------- Kildelenker ----------

/** Kommunens egne sider. Haugesund har ikke et fiskekart appen kjenner, så `fiskekart` er `null`. */
export const KILDER = {
	fritidsfiske: INATUR_HAUGESUNDSKORTET,
	fiskekart: null,
	/** Kommunens side om tur og friluftsliv (adressen er fra et nettsøk; siden kunne ikke åpnes 2026-12-22). */
	utPåTur: "https://www.haugesund.kommune.no/natur-og-miljo/tur-og-friluftsliv/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Haugesund har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Appen har ingen kilde for sjøfiskeplasser i Haugesund. */
export const SJØFISKE = false;

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Kommunen: Tur og friluftsliv", kort: "kommunens side om tur og friluftsliv", lenke: KILDER.utPåTur }];

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Haugesund og Omegn Jeger- og Fiskerforening og Vigdar Grunneigarlag, slik det står på Inatur (lest 22.12.2026). Vann de ikke nevner, vises som «kontakt grunneier». Kildene:",
	lenker: [
		{ navn: "Haugesundskortet", lenke: INATUR_HAUGESUNDSKORTET },
		{ navn: "Fiske i Vigdarvassdraget", lenke: INATUR_VIGDAR },
	],
};

const HOJFF_PÅ_INATUR = "Haugesund og Omegn Jeger- og Fiskerforening på Inatur, lest 22.12.2026";

/** Tekstene som er skrevet for Haugesund (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: { Haugesundskortet: "✓ Gratis fiskekort · Haugesundskortet", Vigdarvassdraget: "✓ Fiskekort påbudt · Vigdarvassdraget" },
	salgInnledning: null,
	salgFot: "Pris og vilkår kan endre seg – se Inatur",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Vannet er ikke med i Haugesundskortet, og appen har ingen opplysninger om fiskeretten. Fiskeretten tilhører grunneier, så spør om lov før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Haugesund",
		avsnitt: [
			"Haugesundskortet er et gratis felleskort for fire kommunale vann: Eivindsvatnet, Gåsavatnet, Toskatjørn og Løkavatnet (kilden skriver «Løkavatnet – Vassbrekkevatnet»). Kortet bestilles på Inatur og utstedes av Haugesund og Omegn Jeger- og Fiskerforening.",
			"Med kortet er bare stang og håndsnøre tillatt, og det er forbudt å bruke levende fisk som agn. Gjedde og suter er satt ut ulovlig: slipp dem ikke ut igjen, og flytt dem aldri til andre vann. Slo og fiskeavfall graves ned eller tas med hjem.",
			"Fiske er ikke tillatt i Stakkastadvatnet og Krokavatnet (drikkevann) og i Tornesvatnet (vasspest). Kvalavassdraget (Arkavatnet, Røyrvatnet, Skeisvatnet og Urdadalsvatnet) er anadromt vassdrag og er for tiden ikke åpnet for fiske.",
			"Sandvatnet, Kallandsvatnet, Kvernavatnet, Langatjørna og Holmalivatnet er private og har grunneiernes egne ordninger. Vigdarvatnet hører til Vigdarvassdraget, der Vigdar Grunneigarlag selger fiskekort.",
		],
		kildeNavn: HOJFF_PÅ_INATUR,
		kildeLenke: INATUR_HAUGESUNDSKORTET,
	},
	reglerFiskekortFot: "Appen viser vannene i Haugesund som har navn i Kartverkets stedsnavnregister, med navnene slik Kartverket skriver dem. Kommunens egen side om fiske er ikke lest.",
	smittevern: null,
	andreVann: "Gule/grå vann er ikke nevnt i kildene. Fiskeretten tilhører grunneier – spør om lov før du fisker.",
	merkSoneEksempel: null,
};
