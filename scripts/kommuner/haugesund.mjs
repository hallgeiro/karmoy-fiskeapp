// Vannene i Haugesund med status fra kildene, for scripts/hent-vann.mjs (se feltene i karmoy.mjs).
//
// Kilde 1: «Haugesundskortet» på Inatur (https://www.inatur.no/fiske/65d46402a6d3604af4091beb),
// lagt ut av Haugesund og Omegn Jeger- og Fiskerforening (HOJFF), lest 2026-12-22. Gratis felleskort
// for Eivindsvatnet, Gåsavatnet, Toskatjørn og «Løkavatnet – Vassbrekkevatnet». Fiskereglene der sier:
//   - «Arkavatnet, Røyrvatnet, Skeisvatnet, Uradalsvannet (Kvalavassdraget) er definert som anadromt
//     vassdrag – her gjelder egne regler og det er for tiden ikke åpnet for fiske.»
//   - «Sandvatnet, Kallandsvatnet, Kværnvatnet, Langtjørna, Holmalivatnet er privat og omfattes av
//     grunneiernes egne ordninger.»
//   - «Fiske er ikke tillat i Stakkestadvatnet, Krokavatn (drikkevann) og Tornesvatn (vasspest).»
// Kilde 2: «Fiske i Vigdarvassdraget» på Inatur (https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be),
// Vigdar Grunneigarlag, lest samme dag: Vigdarvatnet ligger delvis i Haugesund.
//
// Hvilke vann som menes, er lest av kartet på Inatur-siden: de fire merkene står i Eivindsvatnet, i
// Gåsavatnet sør for Eivindsvatnet (ikke Gåsavatnet ved Førland), i Løkavatnet ved Skåredalen og i
// Toskatjørn. Kartverkets «Vassbrekkevatnet» lenger sør har ikke noe merke og er ikke tatt med.
// Punktene er Kartverkets (SSR), og navnene i appen er Kartverkets skrivemåte.
//
// Kilde 3: Haugesund kommunes side «Tur og friluftsliv», avsnittet «Fiske i ferskvann»
// (https://www.haugesund.kommune.no/natur-og-miljo/tur-og-friluftsliv/, sist endret 21.08.2026, lest
// 2026-12-22): fiske er tillatt i Eivindsvatnet, «Gåsvatnet» og Løkavatnet, fangstrapport skal leveres
// til HOJFF uansett hvor du fisker, Skeisvatnet undersøkes for vasspest, Stakkestadvatnet og
// Krokavatnet er drikkevannskilde og krisedrikkevannskilde, og Toskatjørn «er et privat vann, hvor du
// må ha grunneiers tillatelse for å fiske».
//
// Kildene er uenige om Toskatjørn: HOJFF har det med i felleskortet, kommunen kaller det privat.
// Eieren 2026-12-22: «Ta med godkjent med kortet». Vannet står derfor som godkjent med
// Haugesundskortet, og beskrivelsen sier hva kommunen skriver.
//
// Ikke tatt med: det en privat turblogg skriver om Førlandsvatnet, Nesavatnet og Breiavatnet (avtale
// med grunneier, etter en brosjyre fra 2013).

/** Kilden slik den står i tekst som vises i appen. */
const HOJFF = "Haugesund og Omegn Jeger- og Fiskerforening på Inatur, lest 22.12.2026";
const KOMMUNEN = "Haugesund kommune, lest 22.12.2026";

export const STATUS_KILDE = "Haugesund har ikke fiskekart; status fra Haugesundskortet (HOJFF) og Vigdar Grunneigarlag på Inatur (desember 2026).";

export const GODKJENTE_VANN = [
	{ navn: "Eivindsvatnet", sone: "Haugesundskortet", punkt: [59.41752, 5.30824], beskrivelse: `Ørret av varierende størrelse og god bestand av røye. Tre flytebrygger med tilrettelagt adkomst for bevegelseshemmede (${HOJFF}).` },
	{ navn: "Gåsavatnet", sone: "Haugesundskortet", punkt: [59.41046, 5.31401], beskrivelse: `Ørret av middels god kvalitet (${HOJFF}).` },
	{
		navn: "Toskatjørn",
		sone: "Haugesundskortet",
		punkt: [59.4115, 5.34915],
		beskrivelse: `Småfallen ørret og suter. Suter er en fremmed art som er satt ut: får du en, skal den ikke settes ut igjen (${HOJFF}). Kommunen skriver at Toskatjørn er et privat vann der du må ha grunneiers tillatelse (${KOMMUNEN}); foreningen har det likevel med i kortet.`,
	},
	{
		navn: "Løkavatnet",
		sone: "Haugesundskortet",
		punkt: [59.40546, 5.33069],
		beskrivelse: `Ørret, karuss, suter og gjedde. Gjedde hører ikke hjemme her: ingen gjedder skal slippes ut igjen, og de må ikke flyttes til andre vann. Kilden kaller vannet «Løkavatnet – Vassbrekkevatnet» (${HOJFF}). Vannet er under sterkt press fra gjedda, og fiske som senker gjeddebestanden, er ønskelig (${KOMMUNEN}).`,
	},
	{ navn: "Vigdarvatnet", sone: "Vigdarvassdraget", punkt: [59.4961, 5.3699], beskrivelse: "Vigdarvatnet ligger for det meste i Sveio. Fisk over 500 g skal settes tilbake, og garnfiske krever egen avtale (Vigdar Grunneigarlag på Inatur, lest 22.12.2026)." },
];

const DRIKKEVANN = `Fiske er ikke tillatt i Stakkastadvatnet og Krokavatnet: de er drikkevannskilde og krisedrikkevannskilde (${KOMMUNEN}; ${HOJFF}).`;
const KVALAVASSDRAGET = `Kvalavassdraget (Arkavatnet, Røyrvatnet, Skeisvatnet og Urdadalsvatnet) er anadromt vassdrag. Her gjelder egne regler, og det er for tiden ikke åpnet for fiske (${HOJFF}).`;

export const FORBUDSVANN = [
	{ navn: "Stakkestadvatnet", status: "forbud_drikkevann", punkt: [59.4589, 5.37871], advarsel: DRIKKEVANN },
	{ navn: "Krokavatn", status: "forbud_drikkevann", punkt: [59.43433, 5.33538], advarsel: DRIKKEVANN },
	{ navn: "Tornesvatn", status: "forbud_vasspest", punkt: [59.44315, 5.2596], advarsel: `Fiske er ikke tillatt i Tornesvatnet på grunn av vasspest (${HOJFF}). Ikke flytt båt, utstyr, vann eller planter til andre vassdrag – vasspest sprer seg lett med plantebiter.` },
	{ navn: "Arkavatnet", status: "forbud_annet", punkt: [59.42666, 5.29247], advarsel: KVALAVASSDRAGET },
	{ navn: "Røyrvatnet", status: "forbud_annet", punkt: [59.42514, 5.28348], advarsel: KVALAVASSDRAGET },
	{ navn: "Skeisvatnet", status: "forbud_annet", punkt: [59.42783, 5.27883], advarsel: `${KVALAVASSDRAGET} Kommunen skriver at fiske i Skeisvatnet ikke er tillatt mens vannet undersøkes for vasspest (${KOMMUNEN}).` },
	{ navn: "Uradalsvannet", status: "forbud_annet", punkt: [59.43462, 5.28256], advarsel: KVALAVASSDRAGET },
];

const PRIVAT = `Privat vann med grunneiernes egne ordninger; ikke med i Haugesundskortet (${HOJFF}).`;
/** Vannene kilden nevner som private. De står som «kontakt grunneier», med kildens ord som beskrivelse. */
export const BESKRIVELSER = {
	Sandvatnet: PRIVAT,
	Kallandsvatnet: PRIVAT,
	Langatjørna: PRIVAT,
	Holmalivatnet: PRIVAT,
	// Haugesund har to vann med dette navnet, og kilden sier ikke hvilket: begge får teksten
	Kvernavatnet: `Kilden nevner «Kværnvatnet» som privat vann med grunneiernes egne ordninger. Haugesund har to vann som heter Kvernavatnet, og kilden sier ikke hvilket av dem (${HOJFF}).`,
};

/**
 * Friluftsområder hos Friluftsrådet Vest uten veibeskrivelse (sett 2026-12-22): stedsnavnet hos
 * Kartverket som området plasseres ved, så det kan vises i kartet som omtrentlig. `side` er siste
 * ledd i adressen til områdesiden, `øy` at stedet er en øy eller holme, eller ligger på en.
 */
export const FRILUFT_STEDER = [
	{ side: "vibrandsoy", stedsnavn: "Vibrandsøya", type: "Holme i sjø", øy: true },
];

// ---------- Turforslag ----------
// «Haugesund på langs» i Byheiene, slik Haugesund Turistforening (DNT) beskriver turene i artikkelen
// om arrangementet 26. april 2026 (lest 2026-12-22; eieren pekte på siden samme dag). Bare navnet, lengden
// og toppene i rekkefølge er brukt. Artikkelen har ikke kart eller spor, så traseen mellom toppene er
// appens egen utregning. Dato, påmelding og buss er ikke med: de gjelder bare arrangementsdagen.
//
// Navnene er Kartverkets skrivemåte (SSR). Kilden skriver «Mosskarsfjellet» (SSR: Mosskardsfjellet) og
// «Orkjå» (SSR: Arka, med Arkjå som annen skrivemåte, 172 moh. ved Djupadalen; at det er samme topp,
// er appens tolkning). «Svartups» mellom Nuten og Orkjå og «Ullvangtunet» i Djupadalen står ikke i
// SSR og er ikke med som punkter. Kilden sier ikke hvor turen ender etter Skjenarefjellet (bussen til
// start går fra Raglamyr), så forslagene ender på den siste toppen.
//
// «8 fine turer i Haugesund» fra samme forening (lest 2026-12-22): bare Kyststien har start og mål som
// står i SSR. Kvalarunden ligger alt i Kartverkets turrutebase. De andre (Tjelltjørn rundt, Mosskarfjell
// og Vardafjellet, Kringsjå, dagsturhytta på Vibrandsøy, Haugane rundt, Eivindsvatnet rundt og Nuten fra
// ridesenteret) starter på steder som ikke står i SSR (parkeringsplasser, en kai, et ridesenter) eller har
// ingen stedsnavn i beskrivelsen; de står i plans/README.md.

export const TURFORSLAG_KILDER = {
	påLangs: { navn: "DNT Haugesund Turistforening, Haugesund på langs 2026", lenke: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/aktuelt/haugesundpalangs2026/" },
	turtips: { navn: "DNT Haugesund Turistforening, 8 fine turer i Haugesund", lenke: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/turforslag-i-haugesund/" },
};

/** Toppene i «originalen» fra nord til sør, i kildens rekkefølge (uten Svartups, som ikke står i SSR). */
const PÅ_LANGS_TOPPER = [
	{ navn: "Nuten", type: "Fjell" },
	{ navn: "Arka", type: "Ås" },
	{ navn: "Mosskardsfjellet" },
	{ navn: "Vardafjellet", type: "Fjell" },
	{ navn: "Storasundfjellet" },
	{ navn: "Skjenarefjellet" },
];

/** Turene (se feltene i scripts/kommuner/karmoy.mjs). */
export const TURFORSLAG = [
	{
		id: "haugesund-pa-langs",
		navn: "Haugesund på langs – originalen",
		kilde: "påLangs",
		beskrivelse:
			"Fra Skokland i nord til Skjenarefjellet i sør over toppene i Byheiene: Nuten, Arka (kilden skriver Orkjå), Mosskardsfjellet, Vardafjellet, Storasundfjellet og Skjenarefjellet. Kilden nevner også Svartups mellom Nuten og Orkjå og at turen går om Ullvangtunet i Djupadalen; de står ikke i Kartverkets stedsnavn og er ikke med som punkter. Kilden sier ikke hvor turen ender etter den siste toppen.",
		oppgitt: { km: 12, tur_retur: false },
		steder: [{ navn: "Skokland", type: "Gard" }, ...PÅ_LANGS_TOPPER],
	},
	{
		id: "haugesund-pa-langs-den-lange",
		navn: "Haugesund på langs – den lange",
		kilde: "påLangs",
		beskrivelse:
			"Byheiene rundt: fra Toskatjørn over Stora Trongjo, Steinsfjellet, Stakk og Jøtnafjell til Nuten, og derfra samme vei som originalen sørover til Skjenarefjellet. Svartups og Ullvangtunet, som kilden nevner, står ikke i Kartverkets stedsnavn og er ikke med som punkter.",
		oppgitt: { km: 20, tur_retur: false },
		steder: [{ navn: "Toskatjørn", vann: true }, { navn: "Stora Trongjo" }, { navn: "Steinsfjellet", type: "Fjell" }, { navn: "Stakk", type: "Haug" }, { navn: "Jøtnafjell" }, ...PÅ_LANGS_TOPPER],
	},
	{
		id: "kyststien-killingoy-kvalen",
		navn: "Kyststien Killingøy–Kvalen",
		kilde: "turtips",
		beskrivelse: "Langs sjøkanten på gruslagt sti og vei fra Killingøy til fyrlykta på Kvalen. Kilden kaller målet Kvalen fyr; i Kartverkets stedsnavn heter det Kvalen lykt.",
		oppgitt: { km: 2.3, tur_retur: false },
		steder: [
			{ navn: "Killingøy", type: "Adressenavn" },
			// Den stiplede stien langs sjøen forbi Krosshaugen og Lahammaren, ikke fylkesveien
			{ via: [5.25596, 59.42798] },
			{ via: [5.25603, 59.42884] },
			{ via: [5.25483, 59.4297] },
			{ via: [5.25257, 59.43137] },
			{ via: [5.25098, 59.4321] },
			{ navn: "Kvalen lykt" },
		],
	},
];
