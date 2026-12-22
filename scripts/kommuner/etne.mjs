// Vannene i Etne med status fra en kilde appen har lest, for scripts/hent-vann.mjs (se feltene i
// karmoy.mjs).
//
// Kilden er Stordalsvatnet Fiskelags tilbud «Velkommen til Stordalsvatnet i Etne» på Inatur
// (https://www.inatur.no/fiske/537c6751e4b026d425952cad, lest 2026-12-22): fiskekort må løses.
// Arter: ørret (aure) og røye; ål er fredet.
//
// Fiskelagets egen side (https://stordalsvatnet.no/fiskekort-13774s.html, lest samme dag): årskort
// 250 kr, ukeskort 100 kr, gratis til og med fylte 16 år, også i Perfish-appen.
//
// Etnefjella har fiskekort (kommunens side «Innlandsfiske» og etnefjellet.no, lest 2026-12-22), men
// kildene sier ikke hvilke vann som hører til Sørfjellet og Midtre Etnefjell. Fjellvannene er derfor
// ikke ført inn her; kortene og prisene står i «Regler & kort» (public/kommuner/etne.js).
//
// Ikke tatt med: blogg-opplysninger om Ytre Etnefjell, Ongelsvatnet og Flotevatnet, og Rullestadvatnet
// (kommunen nevner vannet, men ikke kort).

export const STATUS_KILDE = "Etne har ikke fiskekart; fiskekort i Stordalsvatnet fra Stordalsvatnet Fiskelag (Inatur og stordalsvatnet.no, lest 2026-12-22). Etnefjella har fiskekort, men kildene sier ikke hvilke vann.";

/** Kilden slik den står i tekst som vises i appen. */
const INATUR_LEST = "Inatur, lest 22.12.2026";

/** Punktet er fra Kartverkets stedsnavnregister (SSR). Artene står i beskrivelsen (se vindafjord.mjs). */
export const GODKJENTE_VANN = [{ navn: "Stordalsvatnet", sone: "Stordalsvatnet", punkt: [59.70957, 6.11296] }];

export const FORBUDSVANN = [];

/** Det Inatur sier om Stordalsvatnet. */
export const BESKRIVELSER = {
	Stordalsvatnet: `Om lag 12 km langt, 7 km fra Etne sentrum, med ørret (aure) og røye. Båt og garn kan leies (Etne kommune). I tiden 15. juni–15. august må du også betale fiskeravgift til staten. Ål er fredet (${INATUR_LEST}).`,
};

/**
 * Friluftsområder hos Friluftsrådet Vest uten veibeskrivelse (sett 2026-12-22): stedsnavnet hos
 * Kartverket som området plasseres ved, så det kan vises i kartet som omtrentlig. `side` er siste
 * ledd i adressen til områdesiden, `øy` at stedet er en øy eller holme, eller ligger på en.
 */
export const FRILUFT_STEDER = [
	{ side: "taraldsoya", stedsnavn: "Taraldsøya", type: "Øy i sjø", øy: true },
];
