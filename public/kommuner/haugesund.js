// Innstillingene for Haugesund kommune. Samme oppbygning som public/kommuner/karmoy.js; se
// forklaringene der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger
// nettleseren.
//
// Kilden for fiskekort og forbud er «Haugesundskortet» på Inatur, lagt ut av Haugesund og Omegn
// Jeger- og Fiskerforening (HOJFF), lest 2026-12-22: et gratis felleskort for kommunale vann,
// og en liste over vann som er stengt eller private. Vigdarvatnet ligger delvis i Haugesund og hører
// til Vigdarvassdraget, der Vigdar Grunneigarlag selger fiskekort på Inatur (lest samme dag).
// Haugesund kommunes side «Tur og friluftsliv» har et avsnitt om fiske i ferskvann (sist endret
// 21.08.2026, lest 2026-12-22): fangstrapport til HOJFF, drikkevannene, vasspest i Skeisvatnet, og at
// Toskatjørn er privat. Foreningen har Toskatjørn med i kortet, og eieren har bestemt at det vises
// som godkjent med kortet (2026-12-22). Vann kildene ikke nevner, vises som «kontakt grunneier».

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
/** Vannlista deles ikke i landsdeler; den grupperes etter fiskerett. */
export const LANDSDELER = null;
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
		info: "Gratis fiskekort for Eivindsvatnet, Gåsavatnet, Toskatjørn og Løkavatnet. Fangstrapport sendes til Haugesund og Omegn Jeger- og Fiskerforening, post@hojff.no.",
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
	/** Kommunens side om tur og friluftsliv, med avsnittet «Fiske i ferskvann» (lest 2026-12-22). */
	utPåTur: "https://www.haugesund.kommune.no/natur-og-miljo/tur-og-friluftsliv/",
	/** Haugesund Turistforening (DNT): åtte korte turer i Haugesund (lest 2026-12-22). */
	dnt: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/turforslag-i-haugesund/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Haugesund har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Sjøfiskeplassene i Haugesund står i public/data/haugesund/sjofiske.json, hver med kilde (skrevet for hånd, se DESIGN.md). */
export const SJØFISKE = true;

/** Friluftsrådet Vests side med de offentlige friluftsområdene i kommunen (kilden til friluft.json), eller null. */
export const FRILUFT_SIDE = "https://www.frivest.no/lokalt/haugesund";

/** Kommunens egne turer i turlista (kommuneturer.json, se Vindafjord): ikke hentet for denne kommunen. */
export const KOMMUNETURER = false;

/** Lakseelvene i kommunen (lakseelver.js): fisketid og kvote fra forskriften på Lovdata (vedlegg I og II, lest 2026-12-23), punktet fra Kartverkets stedsnavn. `åpen: null` er ikke åpnet for fiske. */
export const LAKSEELVER = [{ navn: "Kvaleelva (Kvalaelva)", lat: 59.43749, lng: 5.27046, åpen: null }];

/** Lenkene under turlista. */
export const TURLENKER = [
	{ navn: "DNT: 8 fine turer i Haugesund", kort: "DNTs turtips", lenke: KILDER.dnt },
	{ navn: "Kommunen: Tur og friluftsliv", kort: "kommunens side om tur og friluftsliv", lenke: KILDER.utPåTur },
];

// ---------- Vekt på fisken ----------

/**
 * Vekt på fisken i vannene der en kilde oppgir den (public/snittvekt.js), per vann-id: `snitt` (gram) med
 * `antall` og `år` er prøvefiske, `fra`–`til` er størrelsen oppgitt på Mittfiske (uten forfatter og dato, lest 2026-12-31).
 */
export const SNITTVEKT = {};

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Haugesund kommunes side om fiske i ferskvann, og Haugesund og Omegn Jeger- og Fiskerforening og Vigdar Grunneigarlag slik det står på Inatur (lest 22.12.2026). Vann de ikke nevner, vises som «kontakt grunneier». Kildene:",
	lenker: [
		{ navn: "Haugesund kommune", lenke: KILDER.utPåTur },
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
	ukjentTekst: "Kildene sier ikke at dette vannet er åpnet for fiske. Fiskeretten tilhører grunneier, så spør om lov før du fisker. Fisker du her, ber kommunen om fangstrapport til jeger- og fiskerforeningen (post@hojff.no).",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Haugesund",
		avsnitt: [
			"Det selges ikke fiskekort i Haugesund, men kommunen og Haugesund og Omegn Jeger- og Fiskerforening gir gratis tillatelse. Haugesundskortet bestilles på Inatur og gjelder Eivindsvatnet, Gåsavatnet, Toskatjørn og Løkavatnet. Du kan også kontakte miljøvernrådgiveren i kommunen.",
			"Uansett hvor du fisker, skal du levere fangstrapport til foreningen på post@hojff.no: hva du fikk, når, hvor mange, størrelse (vekt og lengde) og tilstand.",
			"Med kortet er bare stang og håndsnøre tillatt, og det er forbudt å bruke levende fisk som agn. Gjedde og suter er satt ut ulovlig: slipp dem ikke ut igjen, og flytt dem aldri til andre vann. Slo og fiskeavfall graves ned eller tas med hjem.",
			"Fiske er ikke tillatt i Stakkastadvatnet og Krokavatnet (drikkevannskilde og krisedrikkevannskilde) og i Tornesvatnet (vasspest). Kvalavassdraget (Arkavatnet, Røyrvatnet, Skeisvatnet og Urdadalsvatnet) er anadromt vassdrag og er for tiden ikke åpnet for fiske, og Skeisvatnet undersøkes for vasspest.",
			"Kommunen kaller Toskatjørn et privat vann der du må ha grunneiers tillatelse; foreningen har det likevel med i Haugesundskortet, og appen viser det som godkjent med kortet. Sandvatnet, Kallandsvatnet, Kvernavatnet, Langatjørna og Holmalivatnet er private og har grunneiernes egne ordninger. Vigdarvatnet hører til Vigdarvassdraget, der Vigdar Grunneigarlag selger fiskekort.",
		],
		kildeNavn: `Haugesund kommune og ${HOJFF_PÅ_INATUR}`,
		kildeLenke: KILDER.utPåTur,
	},
	reglerFiskekortFot: "Appen viser vannene i Haugesund som har navn i Kartverkets stedsnavnregister, med navnene slik Kartverket skriver dem. Spørsmål til kommunen: postmottak@haugesund.kommune.no.",
	smittevern: null,
	andreVann: "Gule/grå vann er ikke nevnt i kildene. Fiskeretten tilhører grunneier – spør om lov før du fisker.",
	merkSoneEksempel: null,
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: [
		{ tekst: "Ved elver og bekker med laks eller sjøørret er alt fiske forbudt de første 100 m fra munningen. Unntaket er stangfiske fra land i den tida elva er åpen for fiske.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 3", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ tekst: "Fredningssone ved Kvaleelva (Kvalsvik) 15. april–15. oktober: et 200 m bredt belte langs land, 500 m nord og sør for munningen. De første 100 m fra munningen er bare stangfiske fra land tillatt, og bare når elva er åpen.", kildeNavn: "Forskrift om fredingssoner og nedsenking av garn i sjø, Rogaland", kildeLenke: "https://lovdata.no/dokument/LF/forskrift/2004-04-29-694" },
	],
};
