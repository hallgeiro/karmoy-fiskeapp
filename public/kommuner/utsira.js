// Innstillingene for Utsira kommune. Samme oppbygning som public/kommuner/karmoy.js; se forklaringene
// der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger nettleseren.
//
// Appen har ingen kilde for ferskvannsfiske på Utsira (søkt 2026-12-22). Kartverkets stedsnavnregister
// har to vann med navn på øya, og de vises som «kontakt grunneier». Kommunens side «Fisking» (lest
// 2026-12-22) handler om sjøfiske: moloene i Nordvikvågen og Sørevågen, Spannanes og Helganes; de fire
// står i public/data/utsira/sjofiske.json (eieren 2026-12-22).
// Kommunedelplanen for naturmangfold 2025–2033 (lest samme dag) kaller Laugarvatnet «oppstemt
// drikkevann», men sier ikke noe om fiske der; vannet er oransje («usikkert»), ikke rødt. Utsira er
// først og fremst lagt inn for turene og toppene.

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
/** Vannlista deles ikke i landsdeler; den grupperes etter fiskerett. */
export const LANDSDELER = null;
/** Vannene vises som «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Ingen kjøpesteder. */
export const UTSALG = {};
export const SALG_PER_SONE = {};
export const GRUNNEIERLAG = {};

// ---------- Kildelenker ----------

/** Kommunens nettsted. */
const UTSIRA_KOMMUNE = "https://utsira.kommune.no/";
/** Kommunens side om fisking: sjøfiske fra land og båt (lest 2026-12-22). */
const UTSIRA_FISKING = "https://utsira.kommune.no/tema/kultur-idrett-og-fritid/friluftsliv/fisking/";

/** Kommunens egne sider. Utsira har ikke fiskekart eller en side om ferskvannsfiske appen kjenner. */
export const KILDER = {
	fritidsfiske: UTSIRA_FISKING,
	fiskekart: null,
	kommunen: UTSIRA_KOMMUNE,
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Utsira har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Appen har ingen kilde for sjøfiskeplasser på Utsira. */
export const SJØFISKE = true;

/** Friluftsrådet Vest har ingen områdesider for Utsira (sett 2026-12-22). */
export const FRILUFT_SIDE = null;

/** Kommunens egne turer i turlista (kommuneturer.json, se Vindafjord): ikke hentet for denne kommunen. */
export const KOMMUNETURER = false;

/** Lakseelver (lakseelver.js): ingen elver i kommunen står i forskriften på Lovdata (vedlegg I og II, lest 2026-12-23). */
export const LAKSEELVER = [];

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Utsira kommune", kort: "kommunens nettsted", lenke: UTSIRA_KOMMUNE }];

// ---------- Vekt på fisken ----------

/**
 * Vekt på fisken i vannene der en kilde oppgir den (public/snittvekt.js), per vann-id: `snitt` (gram) med
 * `antall` og `år` er prøvefiske, `fra`–`til` er størrelsen oppgitt på Mittfiske (uten forfatter og dato, lest 2026-12-31).
 */
export const SNITTVEKT = {};

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Appen har ikke funnet noen kilde for fiskekort eller forbud i ferskvann på Utsira (søkt 22.12.2026): kommunens side om fisking handler om sjøfiske. Laugarvatnet vises som usikkert (drikkevann ifølge kommunens naturmangfoldplan) og Måkskitmyra som «kontakt grunneier». Kildene:",
	lenker: [
		{ navn: "Utsira kommune: Fisking", lenke: UTSIRA_FISKING },
		{ navn: "Utsira kommune", lenke: UTSIRA_KOMMUNE },
	],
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
			"Appen har ikke funnet noen kilde som beskriver ferskvannsfiske eller fiskekort på Utsira. Kartverket har navn på to vann på øya, Laugarvatnet og Måkskitmyra.",
			"Laugarvatnet er oppstemt drikkevann og er oransje i kartet: ingen kilde sier om det er lov å fiske der. Spør Utsira kommune eller grunneier før du fisker i ferskvann.",
			"Kommunen skriver om sjøfiske: fra de ytterste moloene i Nordvikvågen og Sørevågen kan du få sei, lyr og torsk, og om sommeren av og til makrell. Det er også fiskeplasser i Vestremarka og sørvest på øya, på Spannanes og Helganes; fiskeplassen er skiltet fra Øygarden i Vikingløypa. Moloene, Spannanes og Helganes står i kartet når du slår på «Sjøfiske fra land» under fiskeikonet. Vestremarka er ikke merket, fordi kommunen ikke sier hvor plassene der er.",
		],
		kildeNavn: "Utsira kommune: Fisking, lest 22.12.2026",
		kildeLenke: UTSIRA_FISKING,
	},
	reglerFiskekortFot: "Turene og toppene på øya finner du under «Turer».",
	smittevern: null,
	andreVann: "Oransje vann er usikre: les hva kildene sier, og spør først. Gule/grå vann har appen ingen opplysninger om. Fiskeretten tilhører grunneier – spør om lov før du fisker.",
	merkSoneEksempel: null,
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: [
		{ tekst: "Ved elver og bekker med laks eller sjøørret er alt fiske forbudt de første 100 m fra munningen. Unntaket er stangfiske fra land i den tida elva er åpen for fiske.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 3", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ tekst: "Skal du ha stor torsk eller mye makrell, må du ut i båt, skriver kommunen. For andre redskaper enn stang viser kommunen til reglene for fritidsfiske i sjø.", kildeNavn: "Utsira kommune: Fisking", kildeLenke: UTSIRA_FISKING },
	],
};
