// Vannene i Etne med status fra en kilde appen har lest, for scripts/hent-vann.mjs (se feltene i
// karmoy.mjs).
//
// Kilden er Stordalsvatnet Fiskelags tilbud «Velkommen til Stordalsvatnet i Etne» på Inatur
// (https://www.inatur.no/fiske/537c6751e4b026d425952cad, lest 2026-12-22): fiskekort må løses.
// Arter: ørret (aure) og røye; ål er fredet.
//
// Ikke tatt med, fordi kilden ikke er lest (bare utdrag i søk, se dokumentet «Fiskekort og regler på
// Haugalandet»): kommunens side om innlandsfiske, Midtre Etnefjell Jakt- og fiskelag (priser 2025),
// Rullestadvatnet og Etneelva. Heller ikke blogg-opplysninger om Ytre Etnefjell, Ongelsvatnet og
// Flotevatnet.

export const STATUS_KILDE = "Etne har ikke fiskekart; fiskekort i Stordalsvatnet fra Stordalsvatnet Fiskelag på Inatur (lest 2026-12-22).";

/** Kilden slik den står i tekst som vises i appen. */
const INATUR_LEST = "Inatur, lest 22.12.2026";

/** Punktet er fra Kartverkets stedsnavnregister (SSR). Artene står i beskrivelsen (se vindafjord.mjs). */
export const GODKJENTE_VANN = [{ navn: "Stordalsvatnet", sone: "Stordalsvatnet", punkt: [59.70957, 6.11296] }];

export const FORBUDSVANN = [];

/** Det Inatur sier om Stordalsvatnet. */
export const BESKRIVELSER = {
	Stordalsvatnet: `Om lag 12 km langt, 7 km fra Etne sentrum, med ørret (aure) og røye. I tiden 15. juni–15. august må du også betale fiskeravgift til staten. Ål er fredet (${INATUR_LEST}).`,
};
