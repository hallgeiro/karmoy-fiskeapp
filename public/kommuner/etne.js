// Innstillingene for Etne kommune. Samme oppbygning som public/kommuner/karmoy.js; se forklaringene
// der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger nettleseren.
//
// Etne har ikke fiskekortsoner. Det appen sier om fiskekort, er lest på selve sidene 2026-12-22:
// Stordalsvatnet Fiskelag (Inatur og stordalsvatnet.no), kommunens side «Innlandsfiske» (sist endret
// 25.08.2023) og etnefjellet.no. Fiskekort er pålagt i Stordalsvatnet og i Etnefjella. Kildene sier
// ikke hvilke vann som hører til hvert fjellområde, så appen kan ikke merke fjellvannene ett for
// ett: de vises som «kontakt grunneier», og teksten sier at Etnefjella har fiskekort.
//
// Etne ligger i Vestland. Navn og telefon til privatpersoner vises ikke (eieren 2026-12-22);
// butikkene som selger kort, er med.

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
/** Fiskelagets egen side om fiskekort og priser (lest 2026-12-22). */
const STORDALSVATNET_FISKEKORT = "https://stordalsvatnet.no/fiskekort-13774s.html";
/** Kommunens side om innlandsfiske (sist endret 25.08.2023, lest 2026-12-22). */
const KOMMUNENS_FISKESIDE = "https://www.etne.kommune.no/naring-natur-og-miljo/natur-og-miljovern/innlandsfiske/";
/** Jakt og fiske i Etnefjella: kort, selgere og priser (lest 2026-12-22). */
const ETNEFJELLET = "https://www.etnefjellet.no/jakt-og-fiske";

/** Hvor man kjøper fiskekort. Butikkene og prisene for Etnefjella er fra etnefjellet.no og kommunens side. */
export const UTSALG = {
	inaturStordalsvatnet: {
		type: "nett",
		navn: "Inatur: Stordalsvatnet i Etne",
		sted: "Stordalsvatnet Fiskelag · årskort 250 kr, ukeskort 100 kr",
		info: "Kan også kjøpes i Perfish-appen; skilt med QR-kode står langs vannet. Gratis til og med fylte 16 år.",
		lenke: INATUR_STORDALSVATNET,
	},
	grindheim: {
		type: "butikk",
		navn: "E. Grindheim & Sønn",
		sted: "Etne · kort for Stordalsvatnet og Sørfjellet",
		telefon: ["53 75 60 51"],
	},
	sport1: {
		type: "butikk",
		navn: "Sport 1 Etne",
		sted: "Etne · kort for Midtre Etnefjell (2025)",
		telefon: ["53 75 62 10"],
	},
	skarstøl: {
		type: "kontakt",
		navn: "Selvbetjening på Skarstølen parkering",
		sted: "Kort for Midtre Etnefjell (2025)",
		lenke: ETNEFJELLET,
	},
};
export const SALG_PER_SONE = { Stordalsvatnet: [UTSALG.inaturStordalsvatnet, UTSALG.grindheim] };
export const GRUNNEIERLAG = { Stordalsvatnet: "Stordalsvatnet Fiskelag" };

// ---------- Kildelenker ----------

/** Kommunens egne sider. Etne har ikke fiskekart. */
export const KILDER = {
	/** Kommunens side om innlandsfiske. */
	fritidsfiske: KOMMUNENS_FISKESIDE,
	fiskekart: null,
	/** Jakt og fiske i Etnefjella. */
	etnefjellet: ETNEFJELLET,
	/** UT.no (DNT): turforslag i hele landet. Appen har ikke en egen lenke for kommunen. */
	utno: "https://ut.no/",
	/** Haugesund Turistforening (DNT): flerdagersturer fra hytte til hytte i Etnefjellene (lest 2026-12-22). */
	dnt: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/hytte-til-hytte-i-etnefjellene/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Etne har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Sjøfiskeplassene i Etne står i public/data/etne/sjofiske.json, hver med kilde (skrevet for hånd, se DESIGN.md). */
export const SJØFISKE = true;

/** Friluftsrådet Vests side med de offentlige friluftsområdene i kommunen (kilden til friluft.json), eller null. */
export const FRILUFT_SIDE = "https://www.frivest.no/lokalt/etne";

/** Kommunens egne turer i turlista (kommuneturer.json, se Vindafjord): ikke hentet for denne kommunen. */
export const KOMMUNETURER = false;

/** Lenkene under turlista. */
export const TURLENKER = [
	{ navn: "DNT: hytte til hytte i Etnefjellene", kort: "DNTs turer fra hytte til hytte", lenke: KILDER.dnt },
	{ navn: "Turforslag på UT.no", kort: "UT.no", lenke: KILDER.utno },
];

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Stordalsvatnet Fiskelag (Inatur og stordalsvatnet.no), Etne kommunes side «Innlandsfiske» (sist endret 25.08.2023) og etnefjellet.no, alle lest 22.12.2026. Kildene sier ikke hvilke vann som hører til hvert område i Etnefjella, så fjellvannene vises som «kontakt grunneier». Kilder:",
	lenker: [
		{ navn: "Inatur: Stordalsvatnet", lenke: INATUR_STORDALSVATNET },
		{ navn: "stordalsvatnet.no", lenke: STORDALSVATNET_FISKEKORT },
		{ navn: "Etne kommune: Innlandsfiske", lenke: KOMMUNENS_FISKESIDE },
		{ navn: "Etnefjellet: Jakt og fiske", lenke: ETNEFJELLET },
	],
};

const LEST = "lest 22.12.2026";

/** Tekstene som er skrevet for Etne (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: "✓ Fiskekort påbudt · Stordalsvatnet Fiskelag",
	salgInnledning: null,
	salgFot: `Prisene er fra stordalsvatnet.no, ${LEST}`,
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Appen vet ikke hvem som har fiskeretten i dette vannet. Ligger vannet i Etnefjella, trenger du fiskekort for området: se «Regler & kort». Ellers spør grunneier før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Etne",
		avsnitt: [
			"Etne kommune oppgir rundt 40 gode fiskevann, de fleste i Etnefjella, og skrev i 2023 at E. Grindheim & Sønn i Etne har fiskekort for Etnefjella og Stordalsvatnet. Kildene sier ikke hvilke vann som hører til hvert område, så appen viser fjellvannene som «kontakt grunneier».",
			`Stordalsvatnet: fiskekort fra Stordalsvatnet Fiskelag. Årskort 250 kr, ukeskort 100 kr, gratis til og med fylte 16 år. Kjøpes på Inatur eller i Perfish-appen (QR-kode på skilt langs vannet). Bare stang og håndsnøre. Utenom 15. juni–15. august er det ikke lov å fiske nærmere enn 100 m fra der elvene renner inn og ut, og i den tiden må du også betale fiskeravgift til staten. Ål er fredet. Fangsten skal rapporteres (Inatur og stordalsvatnet.no, ${LEST}).`,
			`Etnefjella (etnefjellet.no, ${LEST}): Midtre Etnefjell har dagskort 100 kr, ukeskort 200 kr og sesongkort 500 kr, solgt hos Sport 1 Etne og på Skarstølen parkering (nyeste oppføring, 2025). E. Grindheim & Sønn sto også som salgssted i 2023 og 2024, men ikke i 2025. Sørfjellet har bare sesongkort, 300 kr, hos E. Grindheim & Sønn (nyeste oppføring, 2023). I omtalen av turruta fra Olalia til Seljestad (2023) står det at strekningen fra Flåtevatnet til Vaulo og videre til kommunegrensa er uten fiskekort; appen viser likevel ikke de vannene som fritt fiske, fordi siden ikke sier hvilke vann det gjelder.`,
			"Etneelva er lakseelv med egne regler og egne fiskekort. Laks og sjøørret i ferskvann krever fiskekort for elva og fiskeravgift til staten.",
		],
		kildeNavn: "Etne kommune: Innlandsfiske",
		kildeLenke: KOMMUNENS_FISKESIDE,
	},
	reglerFiskekortFot: "Appen viser vannene i Etne som har navn i Kartverkets stedsnavnregister.",
	smittevern: null,
	andreVann: null,
	merkSoneEksempel: null,
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: [
		{ tekst: "Ved elver og bekker med laks eller sjøørret er alt fiske forbudt de første 100 m fra munningen. Unntaket er stangfiske fra land i den tida elva er åpen for fiske.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 3", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ tekst: "Munningsfredningssoner ved Etneelva (innenfor linja Fjøsaneset–Røynesnes), i Vågen (innenfor linja Sanes–Lambanes) og ved Fjæraelva i Åkrafjorden. I sonene er stangfiske etter saltvannsfisk fra land tillatt hele året, mens laks og sjøørret bare kan fiskes når elva er åpen for arten.", kildeNavn: "Forskrift om fiske utanfor vassdrag med anadrom laksefisk, Vestland", kildeLenke: "https://lovdata.no/dokument/LF/forskrift/2024-03-18-454" },
	],
};
