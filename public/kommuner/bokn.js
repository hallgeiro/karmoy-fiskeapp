// Innstillingene for Bokn kommune. Samme oppbygning som public/kommuner/karmoy.js; se forklaringene
// der og i docs/ny-kommune.md. Fila har ingen importer og ingen kode som trenger nettleseren.
//
// Bokn har ikke noe kommunalt fiskekart. Det appen sier om fiskekort og forbud, kommer fra kommunens
// svar på e-post til appens eier (2026-12-21): fiskekort er pålagt i Vatnalandsvatnet, og
// Torlandsvatnet er drikkevannskilde med fiskeforbud. Eieren leser svaret slik at de andre vannene
// er frie å fiske i (2026-12-22), og de vises derfor som «Fritt fiske» med henvisning til
// servicetorget. Kommunen oppga en privatperson som kontakt for fiskekortet; navn og telefon til
// privatpersoner vises ikke (eieren 2026-12-22: «be dem ta kontakt med servicetorget»).

// ---------- Navn ----------

/** Kommunens id: navnet på denne fila og på datamappa public/data/<id>/. */
export const KOMMUNE_ID = "bokn";
/** Kommunens navn i løpende tekst. */
export const KOMMUNE_NAVN = "Bokn";
/** Med preposisjon, slik det sies lokalt. */
export const I_KOMMUNEN = "i Bokn";
/** Kartverkets kommunenummer. */
export const KOMMUNENR = "1145";

// ---------- Kartområde ----------

/**
 * Området kartet kan flyttes i, [[vest, sør], [øst, nord]] (lengde, bredde). Samme område som for
 * Karmøy, så veien til vannet kan starte i nabokommunene.
 */
export const KART_OMRÅDE = [[4.8, 58.9], [5.9, 59.7]];
/**
 * Utsnittet kartet åpner med, [[sør, vest], [nord, øst]] (bredde, lengde, som Leaflet): Vestre Bokn,
 * der alle vannene med navn ligger. Austre Bokn og Ognøya er ett sveip unna.
 */
export const KART_STARTUTSNITT = [
	[59.155, 5.37],
	[59.27, 5.52],
];
/** Midten av kommunen [lengde, bredde]: der 3D åpner uten valgt vann. */
export const KART_SENTRUM = [5.44, 59.21];

// ---------- Dataskriptene ----------

/** Boks rundt kommunen for dataskriptene (GBIF, Turrutebasen). Kommunegrensa avgjør hva som er med. */
export const IMPORT_BOKS = { sør: 59.12, vest: 5.36, nord: 59.31, øst: 5.66 };

// ---------- Fiskekort ----------

/** Bokn har ingen fiskekortsoner. Vannet med fiskekort får «sonen» Bokn, fordi et vann med fiskekort må ha en sone. */
export const SONER = ["Bokn"];
export const SONE_VISNINGSNAVN = {};
/** Ingen ekte soner å merke vann som del av. */
export const SONEMERKING = false;
/** Vannlista deles ikke i landsdeler; den grupperes etter fiskerett. */
export const LANDSDELER = null;
/** Vann kommunens svar ikke nevner, vises som fritt fiske (eieren 2026-12-22). */
export const STANDARD_STATUS = "fritt";

/** Kommunens servicetorg (bokn.kommune.no, lest 2026-12-22). */
const SERVICETORG_LENKE = "https://www.bokn.kommune.no/tenester/organisasjon/servicetorg/kontakt-oss/";

/** Hvor man spør om fiskekort: kommunens servicetorg. */
export const UTSALG = {
	servicetorget: {
		type: "kontakt",
		navn: "Servicetorget i Bokn kommune",
		adresse: "Boknatunvegen 37, 5561 Bokn",
		telefon: ["52 75 25 00"],
		lenke: SERVICETORG_LENKE,
	},
};
export const SALG_PER_SONE = { Bokn: [UTSALG.servicetorget] };
/** Kommunen oppgir ikke noe grunneierlag. */
export const GRUNNEIERLAG = { Bokn: null };

// ---------- Kildelenker ----------

/** Kommunens egne sider. Bokn har ikke fiskekart eller en side om fritidsfiske, så de er `null`. */
export const KILDER = {
	fritidsfiske: null,
	fiskekart: null,
	/** Servicetorget: kontakt for spørsmål om fiske. */
	servicetorg: SERVICETORG_LENKE,
	/** Kommunens side om friluftsliv, med turmål. */
	utPåTur: "https://www.bokn.kommune.no/tenester/kultur-idrett-og-fritid/friluftsliv/",
};

// ---------- Kommunens stikart ----------

/** Ikke undersøkt om Bokn har en kartbildetjeneste med turstier; gåturen bruker Kartverkets kart og Turrutebasen. */
export const STIKART_WMS = null;

// ---------- Det appen viser bare i denne kommunen ----------

/** Sjøfiskeplassene i Bokn står i public/data/bokn/sjofiske.json, hver med kilde (skrevet for hånd, se DESIGN.md). */
export const SJØFISKE = true;

/** Friluftsrådet Vests side med de offentlige friluftsområdene i kommunen (kilden til friluft.json), eller null. */
export const FRILUFT_SIDE = "https://www.frivest.no/lokalt/bokn-kommune";

/** Kommunens egne turer i turlista (kommuneturer.json, se Vindafjord): ikke hentet for denne kommunen. */
export const KOMMUNETURER = false;

/** Lakseelver (lakseelver.js): ingen elver i kommunen står i forskriften på Lovdata (vedlegg I og II, lest 2026-12-23). */
export const LAKSEELVER = [];

/** Lenkene under turlista. */
export const TURLENKER = [{ navn: "Kommunen: Friluftsliv", kort: "kommunens side om friluftsliv", lenke: KILDER.utPåTur }];

// ---------- Vekt på fisken ----------

/**
 * Vekt på fisken i vannene der en kilde oppgir den (public/snittvekt.js), per vann-id: `snitt` (gram) med
 * `antall` og `år` er prøvefiske, `fra`–`til` er størrelsen oppgitt på Mittfiske (uten forfatter og dato, lest 2026-12-31).
 */
export const SNITTVEKT = {};

/** Raden «Fiskekort, soner og forbud» i «© Kilder». */
export const KILDE_FISKEKORT = {
	tekst: "Bokn kommunes svar på e-post til appens eier, desember 2026: fiskekort er pålagt i Vatnalandsvatnet, og Torlandsvatnet er drikkevannskilde med fiskeforbud. De andre vannene vises som fritt fiske ut fra det svaret. Bokn har ikke noe fiskekart. Spørsmål:",
	lenker: [{ navn: "servicetorget i Bokn kommune", lenke: SERVICETORG_LENKE }],
};

const KOMMUNENS_SVAR = "Bokn kommune, desember 2026";

/** Tekstene som er skrevet for Bokn (ren tekst, uten HTML). */
export const TEKST = {
	fiskekortMerke: "✓ Fiskekort påbudt · Bokn kommune",
	salgInnledning: `Fiskekort er pålagt i dette vannet (${KOMMUNENS_SVAR}). Kontakt servicetorget i Bokn kommune for å få vite hvor du kjøper det.`,
	salgFot: "Kommunen har ikke oppgitt pris",
	ukjentTittel: "Ukjent fiskerett – kontakt grunneier",
	ukjentTekst: "Appen har ingen opplysninger om dette vannet. Spør grunneier eller servicetorget i Bokn kommune før du fisker.",
	frittTittel: "Fritt fiske",
	frittTekst: `Kommunen oppgir fiskekort bare for Vatnalandsvatnet og fiskeforbud i Torlandsvatnet (${KOMMUNENS_SVAR}). Her kan du fiske uten fiskekort. Vis hensyn til grunneier, dyr på beite og gjerder. Har du spørsmål, kontakt servicetorget i Bokn kommune, tlf. 52 75 25 00.`,
	reglerFiskekort: {
		tittel: "Fiskekort i Bokn",
		avsnitt: [
			"Bokn har ikke fiskekortsoner og ikke noe fiskekart. Kommunen har svart appens eier at fiskekort er pålagt i Vatnalandsvatnet, og at Torlandsvatnet er drikkevannskilde der fisking er forbudt.",
			"De andre vannene vises som fritt fiske ut fra kommunens svar. Kommunen nevner Vatnalandsvatnet, Boknabergvatnet, Arsvatnet og Hognalandsvatnet som favorittvann nær vei.",
			"Spørsmål om fiskekort og fiske: kontakt servicetorget i Bokn kommune.",
		],
		kildeNavn: KOMMUNENS_SVAR,
		kildeLenke: null,
	},
	reglerFiskekortFot: "Appen viser vannene i Bokn som har navn i Kartverkets stedsnavnregister. Kommunen teller flere vann enn dem som har navn der.",
	smittevern: null,
	andreVann: null,
	merkSoneEksempel: null,
	/** «Regler & kort» og infoboksen for en sjøfiskeplass: reglene for fiske i sjøen her, hver med kilde. `null` når kommunen ikke har egne sjøregler i appen. */
	sjøregler: [
		{ tekst: "Ved elver og bekker med laks eller sjøørret er alt fiske forbudt de første 100 m fra munningen. Unntaket er stangfiske fra land i den tida elva er åpen for fiske.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 3", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
		{ laksefredning: true, tekst: "1. mars–30. april er fiske etter laks og sjøørret forbudt i Ryfylkefjordene innenfor en linje mellom Tungenes og Kårstø. Bokn ligger nær linja, og appen har ikke kontrollert den mot kart: sjekk hos Statsforvalteren før du fisker sjøørret i mars og april.", kildeNavn: "Forskrift om fiske etter anadrome laksefisk i sjøen § 2", kildeLenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-797" },
	],
};
