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
// Ikke tatt med: det en privat turblogg skriver om Førlandsvatnet, Nesavatnet og Breiavatnet (avtale
// med grunneier, etter en brosjyre fra 2013). Kommunens egen side kunne ikke åpnes; et søketreff
// derfra kaller Toskatjørn privat, mens HOJFF har det med i felleskortet. Appen følger HOJFF, som
// utsteder kortet.

/** Kilden slik den står i tekst som vises i appen. */
const HOJFF = "Haugesund og Omegn Jeger- og Fiskerforening på Inatur, lest 22.12.2026";

export const STATUS_KILDE = "Haugesund har ikke fiskekart; status fra Haugesundskortet (HOJFF) og Vigdar Grunneigarlag på Inatur (desember 2026).";

export const GODKJENTE_VANN = [
	{ navn: "Eivindsvatnet", sone: "Haugesundskortet", punkt: [59.41752, 5.30824], beskrivelse: `Ørret av varierende størrelse og god bestand av røye. Tre flytebrygger med tilrettelagt adkomst for bevegelseshemmede (${HOJFF}).` },
	{ navn: "Gåsavatnet", sone: "Haugesundskortet", punkt: [59.41046, 5.31401], beskrivelse: `Ørret av middels god kvalitet (${HOJFF}).` },
	{ navn: "Toskatjørn", sone: "Haugesundskortet", punkt: [59.4115, 5.34915], beskrivelse: `Småfallen ørret og suter. Suter er en fremmed art som er satt ut: får du en, skal den ikke settes ut igjen (${HOJFF}).` },
	{
		navn: "Løkavatnet",
		sone: "Haugesundskortet",
		punkt: [59.40546, 5.33069],
		beskrivelse: `Ørret, karuss, suter og gjedde. Gjedde hører ikke hjemme her: ingen gjedder skal slippes ut igjen, og de må ikke flyttes til andre vann. Kilden kaller vannet «Løkavatnet – Vassbrekkevatnet» (${HOJFF}).`,
	},
	{ navn: "Vigdarvatnet", sone: "Vigdarvassdraget", punkt: [59.4961, 5.3699], beskrivelse: "Vigdarvatnet ligger for det meste i Sveio. Fisk over 500 g skal settes tilbake, og garnfiske krever egen avtale (Vigdar Grunneigarlag på Inatur, lest 22.12.2026)." },
];

const DRIKKEVANN = `Fiske er ikke tillatt i Stakkastadvatnet og Krokavatnet: de er drikkevann (${HOJFF}).`;
const KVALAVASSDRAGET = `Kvalavassdraget (Arkavatnet, Røyrvatnet, Skeisvatnet og Urdadalsvatnet) er anadromt vassdrag. Her gjelder egne regler, og det er for tiden ikke åpnet for fiske (${HOJFF}).`;

export const FORBUDSVANN = [
	{ navn: "Stakkestadvatnet", status: "forbud_drikkevann", punkt: [59.4589, 5.37871], advarsel: DRIKKEVANN },
	{ navn: "Krokavatn", status: "forbud_drikkevann", punkt: [59.43433, 5.33538], advarsel: DRIKKEVANN },
	{ navn: "Tornesvatn", status: "forbud_vasspest", punkt: [59.44315, 5.2596], advarsel: `Fiske er ikke tillatt i Tornesvatnet på grunn av vasspest (${HOJFF}). Ikke flytt båt, utstyr, vann eller planter til andre vassdrag – vasspest sprer seg lett med plantebiter.` },
	{ navn: "Arkavatnet", status: "forbud_annet", punkt: [59.42666, 5.29247], advarsel: KVALAVASSDRAGET },
	{ navn: "Røyrvatnet", status: "forbud_annet", punkt: [59.42514, 5.28348], advarsel: KVALAVASSDRAGET },
	{ navn: "Skeisvatnet", status: "forbud_annet", punkt: [59.42783, 5.27883], advarsel: KVALAVASSDRAGET },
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
