// Vannene i Vindafjord med status fra kilder som er lest på selve siden (2026-12-22), for
// scripts/hent-vann.mjs (se feltene i karmoy.mjs).
//
// Kilder:
// - Vindafjord kommune, «Fiske i ferskvatn» (sist endret 13.08.2024):
//   https://www.vindafjord.kommune.no/vakre-vindafjord/opplev-vindafjord/fjell-og-fjord/fiske-i-ferskvatn/
//   Kommunen skriver at lista ikke er komplett. Punktene er sjekket mot kartlenkene på siden.
// - Vatsvatnet Grunneigarlag, «Innlandsfiske i Vatsvassdraget» på Inatur:
//   https://www.inatur.no/fiske/60eea59c18ed4d00033b5d57 (Storavatnet/Vatsvatnet, Landavatnet og
//   Røyrtjørna).
//
// Kommunen og Inatur oppgir privatpersoner med mobilnummer som selgere og kontakter. De tas ikke med
// (eieren 2026-12-22); kjøpestedene i public/kommuner/vindafjord.js lenker til kommunens side.
//
// Artene og parkeringen står i beskrivelsene og ikke i `arter` og `adkomst`, fordi appen viser de
// feltene som «Fiskekartet» og «Fra kommunens fiskekart».
//
// Ikke tatt med: blogg-opplysningen om Vatnakvamsvatnet (20 kr per dag i postkasse); den står ikke
// hos kommunen.

/** Kildene slik de står i tekst som vises i appen. */
const KOMMUNEN = "Vindafjord kommune, sist endret 13.08.2024";
const INATUR_LEST = "Inatur, lest 22.12.2026";

export const STATUS_KILDE = "Vindafjord har ikke fiskekart; status fra kommunens side «Fiske i ferskvatn» (sist endret 13.08.2024) og Vatsvatnet Grunneigarlag på Inatur (lest 2026-12-22).";

const BJORDAL = `Ørret (aure). Parkering i Bjordal (parkeringsavgift) eller i Skjold (${KOMMUNEN}).`;

/** Vannene med fiskekort. Punktene er fra Kartverkets stedsnavnregister (SSR). */
export const GODKJENTE_VANN = [
	// Vatsvassdraget: «Storavatnet (Vatsvatnet)» på Inatur; SSR har navnet Vatsvatnet
	{ navn: "Vatsvatnet", sone: "Vatsvassdraget", punkt: [59.51262, 5.71404] },
	{ navn: "Landavatnet", sone: "Vatsvassdraget", punkt: [59.53853, 5.70978] },
	{ navn: "Røyrtjørna", sone: "Vatsvassdraget", punkt: [59.52636, 5.6884] },
	{ navn: "Fjellgardsvatnet", sone: "Fjellgardsvatnet", punkt: [59.56308, 6.02552] },
	// «Øklandsvatnet» hos kommunen; SSR og kommunens kartlenke har «Auklandsvatnet»
	{ navn: "Auklandsvatnet", sone: "Øklandsvatnet", punkt: [59.58312, 5.84611] },
	// Bjordalsvassdraget: «Holmavatnet, Longåsdalsvatnet og Bjordalsvatnet». SSR har tre Holmavatnet i
	// kommunen; dette er det som ligger 1,4 km sør for Bjordalsvatnet, og beskrivelsen står her og
	// ikke i BESKRIVELSER, som går på navn. SSR skriver «Langåsdalsvatnet»
	{ navn: "Bjordalsvatnet", sone: "Bjordalsvassdraget", punkt: [59.54161, 5.58678] },
	{ navn: "Holmavatnet", sone: "Bjordalsvassdraget", punkt: [59.52971, 5.59403], beskrivelse: BJORDAL },
	{ navn: "Langåsdalsvatnet", sone: "Bjordalsvassdraget", punkt: [59.5447, 5.62414] },
	{ navn: "Grautvatnet", sone: "Grautvatnet", punkt: [59.55956, 5.59124] },
];

/** Vannene der kommunen oppgir fritt fiske. */
export const FRITT_VANN = [
	{ navn: "Ølmedalsvatnet", punkt: [59.4934, 5.99217] },
	{ navn: "Børkjelandsvatnet", punkt: [59.48645, 5.97189] },
	{ navn: "Gjerdesdalsvatnet", punkt: [59.50593, 5.77555] },
	// «Malasetvatnet (også kalla Moldesæthervatnet)»
	{ navn: "Malasetvatnet", punkt: [59.52934, 5.56442] },
];

/** Vann der kilden ikke gir et klart svar for hele vannet: oransje, med det kilden sier. */
export const USIKRE_VANN = [
	{
		navn: "Stokkadalsvatnet",
		punkt: [59.47521, 5.81396],
		merknad: `Kommunen oppgir fritt fiske fra én grunneiers eiendom, ikke for hele vannet. Spør grunneier der du vil fiske (${KOMMUNEN}).`,
	},
];

export const FORBUDSVANN = [];

const VASSDRAGET = `Vatsvassdraget har brunørret, røye, laks, sjøørret og ål. Sjøørret og ål er fredet og skal settes ut igjen (${INATUR_LEST}).`;
const IMSLAND = "Parkering ved Imsland skule og ved Imsland samfunnshus";

/** Det kildene sier om hvert vann. Nøkkelen er navnet i SSR, og vannet må være det eneste med det navnet. */
export const BESKRIVELSER = {
	Vatsvatnet: `Også kalt Storavatnet. ${VASSDRAGET} Laks kan bare fiskes 1.–31. august. Fisk ikke nærmere enn 100 m fra der elvene renner inn og ut. Parkering etter avtale med grunneierne (${KOMMUNEN}).`,
	Landavatnet: VASSDRAGET,
	Røyrtjørna: VASSDRAGET,
	Fjellgardsvatnet: `Ørret (aure) og røye. Parkering langs fylkesveg 745 (${KOMMUNEN}).`,
	Auklandsvatnet: `Kommunen kaller vannet Øklandsvatnet. Ørret (aure). Parkering på Opheim, samme plass som for Olalia (avgift); det er 1–1,5 time å gå til vannet. Grunneierne har laget en uteplass ved vannet (${KOMMUNEN}).`,
	Bjordalsvatnet: `${BJORDAL} Båt kan leies.`,
	Langåsdalsvatnet: `Kommunen kaller vannet Longåsdalsvatnet. ${BJORDAL} Longåsdalshytta er åpen for alle; overnatting må bestilles.`,
	Grautvatnet: `Ørret (aure). Parkering i Bjordal (parkeringsavgift) (${KOMMUNEN}).`,
	Ølmedalsvatnet: `Ørret (aure) og røye. ${IMSLAND} (${KOMMUNEN}).`,
	Børkjelandsvatnet: `Ørret (aure). ${IMSLAND} (${KOMMUNEN}).`,
	Gjerdesdalsvatnet: `Ørret (aure) og røye. Du trenger ikke fiskekort, fordi bestanden er blitt så stor. Rasteplass ved fylkesveg 46 (${KOMMUNEN}).`,
	Malasetvatnet: `Også kalt Moldesæthervatnet. Ørret (aure). Ikke tilrettelagt parkering (${KOMMUNEN}).`,
	Stokkadalsvatnet: `Ørret (aure) og røye. Egen parkering ved fylkesvegen. Vindafjord Jakt- og Fiskelag låner ut båt og kano (${KOMMUNEN}).`,
};

/**
 * Friluftsområder hos Friluftsrådet Vest uten veibeskrivelse (sett 2026-12-22): stedsnavnet hos
 * Kartverket som området plasseres ved, så det kan vises i kartet som omtrentlig. `side` er siste
 * ledd i adressen til områdesiden, `øy` at stedet er en øy eller holme, eller ligger på en.
 */
export const FRILUFT_STEDER = [
	{ side: "eikas", stedsnavn: "Eikås", type: "Gard", merknad: "Friluftsrådet Vest kaller Eikås et turutgangspunkt. Merket står ved gården Eikås." },
	{ side: "glopsoya", stedsnavn: "Glopsøya", type: "Øy i sjø", øy: true },
	{ side: "romsa", stedsnavn: "Romsa", type: "Øy i sjø", øy: true },
];
