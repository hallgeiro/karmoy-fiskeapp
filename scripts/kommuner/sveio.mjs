// Vannene i Sveio med status fra kildene, for scripts/hent-vann.mjs (se feltene i karmoy.mjs).
//
// Kilden er «Fiske i Vigdarvassdraget» på Inatur (https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be),
// lagt ut av Vigdar Grunneigarlag, lest 2026-12-22, med grunneierlagets oversiktskart
// («vigdarvassdraget oversikt.pdf», vedlagt på siden). Kartet lister 16 «fiskeplasser» med nummer:
// Vigdarvatnet, Åsevatnet, Mannavatnet, Nordskogvatnet, Hinderlivatnet, Nesevatnet, Haukåsvatnet,
// Litlavatnet, Bjellandsvatnet, «Liavatent», Eileråsvatnet, Holmavatnet, Stutatrevatnet, Mørkavatnet,
// Krossvikevatnet og Gullhaugevatnet. Siden sier at vassdraget har 30 vann, at fisk over 500 g skal
// settes tilbake, og at garnfiske krever egen avtale.
//
// Punktene er Kartverkets (SSR), og navnene i appen er Kartverkets skrivemåte («Stutatrævatnet»,
// «Gulhaugavatnet»). Sveio har to vann som heter Holmavatnet og fem som heter Mørkavatnet: de riktige
// er lest av oversiktskartet (nr. 12 ved Stutatrævatnet, nr. 14 sør for det, ved Fjon).
//
// Kontaktpersonen Inatur oppgir for grunneierlaget, er en privatperson og tas ikke med.
//
// Ikke tatt med: Maritjørna–Govatnet (eget kort ifølge mittfiske.no, sist vist for 2022) og
// Liervatnet og Joavatnet (en privat turblogg skriver at fisket er gratis). Brukerskrevne nettsteder
// er pekepinn, ikke kilde for status.

/** Kilden slik den står i tekst som vises i appen. */
const VIGDAR = "Vigdar Grunneigarlag på Inatur, lest 22.12.2026";

export const STATUS_KILDE = "Sveio har ikke fiskekart; status fra Vigdar Grunneigarlags oversikt over fiskeplassene i Vigdarvassdraget (Inatur, desember 2026).";

const SONE = "Vigdarvassdraget";

export const GODKJENTE_VANN = [
	{
		nr: 1,
		navn: "Vigdarvatnet",
		sone: SONE,
		punkt: [59.4961, 5.3699],
		beskrivelse: `Det største vannet i vassdraget, over 7 km², med ørret og røye. Kartverkets punkt for vannet står i sørenden. Vigdarvatnet nås lett fra E39 og fv. 47, med gode parkeringsplasser (${VIGDAR}). Medlemmer av Sveio Jakt, Fiske og Naturvern Forening fisker gratis her med medlemskortet (njff.no, lest 22.12.2026).`,
	},
	{ nr: 2, navn: "Åsevatnet", sone: SONE, punkt: [59.5534, 5.34252] },
	{ nr: 3, navn: "Mannavatnet", sone: SONE, punkt: [59.5444, 5.37151] },
	{ nr: 4, navn: "Nordskogvatnet", sone: SONE, punkt: [59.55958, 5.33597] },
	{ nr: 5, navn: "Hinderlivatnet", sone: SONE, punkt: [59.55625, 5.37944] },
	{ nr: 6, navn: "Nesevatnet", sone: SONE, punkt: [59.55132, 5.44181] },
	{ nr: 7, navn: "Haukåsvatnet", sone: SONE, punkt: [59.55834, 5.43027] },
	{ nr: 8, navn: "Litlavatnet", sone: SONE, punkt: [59.49829, 5.41655] },
	{ nr: 9, navn: "Bjellandsvatnet", sone: SONE, punkt: [59.55345, 5.38333] },
	{ nr: 10, navn: "Liavatnet", sone: SONE, punkt: [59.55176, 5.41506] },
	{ nr: 11, navn: "Eileråsvatnet", sone: SONE, punkt: [59.49706, 5.3901] },
	{ nr: 12, navn: "Holmavatnet", sone: SONE, punkt: [59.52066, 5.41906] },
	{ nr: 13, navn: "Stutatrevatnet", sone: SONE, punkt: [59.51986, 5.41329] /* SSR «Stutatrævatnet» */ },
	{ nr: 14, navn: "Mørkavatnet", sone: SONE, punkt: [59.51338, 5.43071] },
	{ nr: 15, navn: "Krossvikevatnet", sone: SONE, punkt: [59.54139, 5.42688] },
	{ nr: 16, navn: "Gullhaugevatnet", sone: SONE, punkt: [59.51842, 5.43318] /* SSR «Gulhaugavatnet» */ },
];

export const FORBUDSVANN = [];

/**
 * Friluftsområder hos Friluftsrådet Vest uten veibeskrivelse (sett 2026-12-22): stedsnavnet hos
 * Kartverket som området plasseres ved, så det kan vises i kartet som omtrentlig. `side` er siste
 * ledd i adressen til områdesiden, `øy` at stedet er en øy eller holme, eller ligger på en.
 */
export const FRILUFT_STEDER = [
	{ side: "slettene", stedsnavn: "Hjelløya", type: "Øy i sjø", merknad: "Friluftsrådet Vest skriver at området ligger dels på fastlandet og dels på Hjelløya. Merket står på Hjelløya." },
];

// ---------- Turforslag ----------
// Nipastien fra Stølen i Auklandshamn over Emberlandsnipen til Haukås, slik Haugesund Turistforening
// (DNT) beskriver turen i et turreferat (publisert 16.12.2025, lest 2026-12-22): parkering ved Stølen,
// opp om dagsturhytta Nipastova til toppen, ned mot Emberland, og sti om Tveita til Haukås, 12,5 km.
// Bare stedene og lengden er brukt. Nipastova står ikke i Kartverkets stedsnavn og er ikke med som
// punkt, og målet er garden Haukås (kilden endte ved bussterminalen der). Stinettet ligger i
// Kartverkets turrutebase («Nipastien – turstinett rundt Emberlandsnipen»), så gangveien følger det.

export const TURFORSLAG_KILDER = {
	dnt: { navn: "DNT Haugesund Turistforening, Nipastien i Sveio", lenke: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/aktuelt/nipastien/" },
};

/** Turene (se feltene i scripts/kommuner/karmoy.mjs). */
export const TURFORSLAG = [
	{
		id: "nipastien-stolen-haukas",
		navn: "Nipastien: Stølen–Emberlandsnipen–Haukås",
		kilde: "dnt",
		beskrivelse:
			"Fra Stølen i Auklandshamn opp til Emberlandsnipen (271 moh.), ned til Emberland og videre på sti om Tveita til Haukås. Turen går fra A til B, så kilden anbefaler to biler. Dagsturhytta Nipastova, som ligger på veien opp, står ikke i Kartverkets stedsnavn og er ikke med som punkt.",
		oppgitt: { km: 12.5, tur_retur: false },
		steder: [
			{ navn: "Stølen", type: "Adressenavn" },
			{ navn: "Emberlandsnipen" },
			{ navn: "Emberland", type: "Gard" },
			{ navn: "Tveita", type: "Gard", nær: [59.5687, 5.4141] },
			{ navn: "Haukås", type: "Gard" },
		],
	},
];
