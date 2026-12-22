// Vannene i Vindafjord med status fra en kilde appen har lest, for scripts/hent-vann.mjs (se feltene
// i karmoy.mjs).
//
// Kilden er Vatsvatnet Grunneigarlags tilbud «Innlandsfiske i Vatsvassdraget» på Inatur
// (https://www.inatur.no/fiske/60eea59c18ed4d00033b5d57, lest 2026-12-22): fiskekortet gjelder
// Storavatnet (Vatsvatnet), Landavatnet og Røyrtjørna. Arter: ørret, røye, laks, sjøørret og ål.
//
// Ikke tatt med, fordi kilden ikke er lest (bare utdrag i søk, se dokumentet «Fiskekort og regler på
// Haugalandet»): kommunens liste over Fjellgardsvatnet, Øklandsvatnet, Bjordalsvassdraget og
// Grautvatnet (fiskekort hos grunneier) og Ølmedalsvatnet, Børkjelandsvatnet og Gjerdesdalsvatnet
// (fritt fiske). Heller ikke blogg-opplysninger om Stokkadalsvatnet og Vatnakvamsvatnet.

/** Kilden slik den står i tekst som vises i appen. */
const INATUR_LEST = "Inatur, lest 22.12.2026";

export const STATUS_KILDE = "Vindafjord har ikke fiskekart; fiskekort i Vatsvassdraget fra Vatsvatnet Grunneigarlag på Inatur (lest 2026-12-22).";

/**
 * Vannene Inatur-tilbudet nevner. Punktene er fra Kartverkets stedsnavnregister (SSR). Artene står i
 * beskrivelsen og ikke i `arter`, fordi appen viser `arter` fra konfigurasjonen som «Fiskekartet».
 */
export const GODKJENTE_VANN = [
	// «Storavatnet (Vatsvatnet)» på Inatur; SSR har navnet Vatsvatnet
	{ navn: "Vatsvatnet", sone: "Vatsvassdraget", punkt: [59.51262, 5.71404] },
	{ navn: "Landavatnet", sone: "Vatsvassdraget", punkt: [59.53853, 5.70978] },
	{ navn: "Røyrtjørna", sone: "Vatsvassdraget", punkt: [59.52636, 5.6884] },
];

export const FORBUDSVANN = [];

const VASSDRAGET = `Vatsvassdraget har brunørret, røye, laks, sjøørret og ål. Sjøørret og ål er fredet og skal settes ut igjen (${INATUR_LEST}).`;
/** Det Inatur sier om vassdraget. */
export const BESKRIVELSER = {
	Vatsvatnet: `Også kalt Storavatnet. ${VASSDRAGET} Laks kan bare fiskes 1.–31. august. Fisk ikke nærmere enn 100 m fra der elvene renner inn og ut.`,
	Landavatnet: VASSDRAGET,
	Røyrtjørna: VASSDRAGET,
};
