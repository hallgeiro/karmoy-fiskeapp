// Innstillingene for Sveio kommune. Samme oppbygning som public/kommuner/karmoy.js; se forklaringene
// der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger nettleseren.
//
// Kilden for fiskekort er «Fiske i Vigdarvassdraget» på Inatur, lagt ut av Vigdar Grunneigarlag, med
// grunneierlagets oversiktskart over de 16 fiskeplassene (lest 2026-12-22). Sveio Jakt, Fiske og
// Naturvern Forening skriver på njff.no at medlemskortet gjelder som fiskekort i Vigdarvatnet (lest
// samme dag). Kommunens side om fiskeforvaltning (lest samme dag) nevner ingen vann: den sier at fiske i
// elv og ferskvann krever fiskekort eller løyve fra grunneier. Vann kildene ikke nevner, vises som
// «kontakt grunneier».
//
// Sveio ligger i Vestland: Statsforvalteren i Vestland er rett myndighet for fiskereglene.

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "sveio";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Sveio";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "i Sveio";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "4612";

// ---------- Kartområde ----------

/** Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde): Haugalandet nord til Bømlafjorden. */
export const KART_OMRÅDE = [[4.8, 58.9], [5.9, 59.9]];
/** Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): hele kommunen, fra Vigdarvatnet til Valevåg. */
export const KART_STARTUTSNITT = [
	[59.48, 5.2],
	[59.76, 5.58],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [5.38, 59.58];

// ---------- Dataskriptene ----------

/** Boks rundt kommunen for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.47, vest: 5.18, nord: 59.76, øst: 5.59 };

// ---------- Fiskekort ----------

/** Én kortordning, ikke soner på et kart: Vigdarvassdraget. Den står som «sone» fordi et vann med fiskekort må ha en sone. */
export const SONER = ["Vigdarvassdraget"];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vannlista deles ikke i landsdeler; den grupperes etter fiskerett. */
export const LANDSDELER = null;
/** Vann kildene ikke nevner: «kontakt grunneier». */
export const STANDARD_STATUS = "ukjent_grunneier";

/** Fiske i Vigdarvassdraget på Inatur (lest 2026-12-22). */
const INATUR_VIGDAR = "https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be";
/** Sveio Jakt, Fiske og Naturvern Forening: siden om fiske (lest 2026-12-22). */
const SVEIO_JFNF = "https://www.njff.no/hordaland/sveio/fiske";

/** Hvor man kjøper fiskekort. Prisene er lest av Inatur 2026-12-22. */
export const UTSALG = {
	vigdar: {
		type: "nett",
		navn: "Vigdarvassdraget på Inatur",
		info: "Dagskort 50 kr, ukeskort 100 kr, årskort 400 kr og feriekort (1. juli–15. august) 250 kr, lest 22.12.2026.",
		lenke: INATUR_VIGDAR,
	},
};
export const SALG_PER_SONE = { Vigdarvassdraget: [UTSALG.vigdar] };
/** Grunneierlaget som selger kortene. */
export const GRUNNEIERLAG = { Vigdarvassdraget: "Vigdar Grunneigarlag" };

// ---------- Kildelenker ----------

/** Kommunens egne sider. Sveio har ikke et fiskekart appen kjenner, så `fiskekart` er `null`. */
export const KILDER = {
	fritidsfiske: INATUR_VIGDAR,
	fiskekart: null,
	/** Kommunens side om fiskeforvaltning: de allmenne reglene, ingen vann eller kort (lest 2026-12-22). */
	fiskeforvaltning: "https://www.sveio.kommune.no/artikkel/fiskeforvaltning",
	/** Haugesund Turistforening (DNT): turreferat fra Nipastien rundt Emberlandsnipen (lest 2026-12-22). */
	dntNipastien: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/aktuelt/nipastien/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Sveio har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Sjøfiskeplassene i Sveio står i public/data/sveio/sjofiske.json, hver med kilde (skrevet for hånd, se DESIGN.md). */
export const SJØFISKE = true;

/** Friluftsrådet Vests side med de offentlige friluftsområdene i kommunen (kilden til friluft.json), eller null. */
export const FRILUFT_SIDE = "https://www.frivest.no/lokalt/sveio";

/** Kommunens egne turer i turlista (kommuneturer.json, se Vindafjord): ikke hentet for denne kommunen. */
export const KOMMUNETURER = false;

/** Lakseelvene i kommunen (lakseelver.js): fisketid og kvote fra forskriften på Lovdata (vedlegg I og II, lest 2026-12-23), punktet fra Kartverkets stedsnavn. `åpen: null` er ikke åpnet for fiske. */
export const LAKSEELVER = [{ navn: "Fjonselva", lat: 59.51179, lng: 5.44063, åpen: { laks: ["07-01", "09-15"], sjøørret: ["07-01", "09-15"] } }];

/** Lenkene under turlista. Appen har ingen bekreftet turside for Sveio ennå. */
export const TURLENKER = [{ navn: "DNT: Nipastien", kort: "DNTs omtale av Nipastien", lenke: KILDER.dntNipastien }];

// ---------- Vekt på fisken ----------

/**
 * Vekt på fisken i vannene der en kilde oppgir den (public/snittvekt.js), per vann-id: `snitt` (gram) med
 * `antall` og `år` er prøvefiske, `fra`–`til` er størrelsen oppgitt på Mittfiske (uten forfatter og dato, lest 2026-12-31).
 */
export const SNITTVEKT = {
	// Holmavatnet (Vigdarvassdraget)
	s610145: [{ art: "ørret", fra: 50, til: 200, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/holmavatnet-3/" }],
	// Krossvikevatnet
	s913161: [{ art: "ørret", fra: 200, til: 400, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/krossvikevatnet/" }],
	// Liervatnet
	s124328: [{ art: "ørret", fra: 200, til: 500, kilde: "Mittfiske", lenke: "https://www.mittfiske.no/fiskevann/liervatnet/" }],
};

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Vigdar Grunneigarlag, slik det står på Inatur med grunneierlagets oversikt over fiskeplassene, og Sveio Jakt, Fiske og Naturvern Forening (lest 22.12.2026). Vann de ikke nevner, vises som «kontakt grunneier». Kildene:",
	lenker: [
		{ navn: "Fiske i Vigdarvassdraget", lenke: INATUR_VIGDAR },
		{ navn: "Sveio JFNF", lenke: SVEIO_JFNF },
		{ navn: "Sveio kommune: Fiskeforvaltning", lenke: KILDER.fiskeforvaltning },
	],
};

const VIGDAR_PÅ_INATUR = "Vigdar Grunneigarlag på Inatur, lest 22.12.2026";

/** Tekstene som er skrevet for Sveio (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: "✓ Fiskekort påbudt · Vigdarvassdraget",
	salgInnledning: null,
	salgFot: "Prisene kan endre seg – se Inatur",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Vannet står ikke i grunneierlagets oversikt over fiskeplassene i Vigdarvassdraget, og appen har ingen opplysninger om fiskeretten. Kommunen skriver at fiske i ferskvann krever fiskekort eller løyve fra grunneier, så spør om lov før du fisker.",
	frittTittel: null,
	frittTekst: null,
	reglerFiskekort: {
		tittel: "Fiskekort i Sveio",
		avsnitt: [
			"Vigdar Grunneigarlag selger fiskekort for Vigdarvassdraget på Inatur. Grunneierlaget skriver at vassdraget har 30 små og store vann, og oversikten deres viser 16 fiskeplasser: Vigdarvatnet, Åsevatnet, Mannavatnet, Nordskogvatnet, Hinderlivatnet, Nesevatnet, Haukåsvatnet, Litlavatnet, Bjellandsvatnet, Liavatnet, Eileråsvatnet, Holmavatnet, Stutatrævatnet, Mørkavatnet, Krossvikevatnet og Gulhaugavatnet. De er grønne i kartet.",
			"Fisk over 500 g skal settes tilbake. Garnfiske krever egen avtale med grunneierlaget. Vassdraget har ørret og røye, og laks og sjøørret kan gå opp i Fjonelva fra Ålfjorden.",
			"Medlemmer av Sveio Jakt, Fiske og Naturvern Forening kan fiske gratis i Vigdarvatnet: medlemskortet gjelder som fiskekort, etter avtale med grunneierlaget.",
		],
		kildeNavn: VIGDAR_PÅ_INATUR,
		kildeLenke: INATUR_VIGDAR,
	},
	reglerFiskekortFot: "Appen viser vannene i Sveio som har navn i Kartverkets stedsnavnregister, med navnene slik Kartverket skriver dem. For vann utenfor oversikten har appen ingen kilde. Sveio ligger i Vestland.",
	smittevern: null,
	andreVann: "Gule/grå vann står ikke i grunneierlagets oversikt. Fiskeretten tilhører grunneier – spør om lov før du fisker.",
	merkSoneEksempel: null,
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: [
		{ tekst: "Ved elver og bekker med laks eller sjøørret er alt fiske forbudt de første 100 m fra munningen. Unntaket er stangfiske fra land i den tida elva er åpen for fiske.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 3", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ tekst: "Forskriften for Vestland har ingen munningsfredningssoner i Sveio.", kildeNavn: "Forskrift om fiske utanfor vassdrag med anadrom laksefisk, Vestland", kildeLenke: "https://lovdata.no/dokument/LF/forskrift/2024-03-18-454" },
	],
};
