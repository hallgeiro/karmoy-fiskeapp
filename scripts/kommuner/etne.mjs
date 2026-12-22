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
// Midtre Etnefjell: Midtre Etnefjell Jakt- og fiskelags tilbud «Ørretfiske i Midtre Etnefjella» på
// Inatur (https://www.inatur.no/fiske/69d6541af4867921172097e0, lest 2026-12-22) har et kart med
// grensa for området. Grensa er hentet som flate fra Inaturs åpne karttjeneste
// (https://ags.inatur.cloudgis.no/arcgis/rest/services/inatur/Open-Inatur/MapServer, laget «Flate»,
// tilbudsid 69d6541af4867921172097e0) samme dag: 51 punkter, altså grovt tegnet. Vannene i Etne med
// Kartverkets punkt mer enn 300 m innenfor grensa står i GODKJENTE_VANN (18 vann). De som har punktet
// nærmere grensa enn 300 m, på innsiden eller utsiden, står i USIKRE_VANN (11 vann), fordi appen bare
// har ett punkt per vann og grensa er grov. Området går også inn i Sauda; de vannene er ikke med.
// Kontaktpersonen Inatur oppgir for laget, er en privatperson og tas ikke med.
//
// Sørfjellet har fiskekort (kommunens side «Innlandsfiske» og etnefjellet.no, lest 2026-12-22), men
// kildene sier ikke hvilke vann som hører til, og området står ikke på Inatur. De vannene er derfor
// ikke ført inn her; kortet og prisen står i «Regler & kort» (public/kommuner/etne.js).
//
// Ikke tatt med: blogg-opplysninger om Ytre Etnefjell, Ongelsvatnet og Flotevatnet, og Rullestadvatnet
// (kommunen nevner vannet, men ikke kort).

export const STATUS_KILDE = "Etne har ikke fiskekart; fiskekort i Stordalsvatnet fra Stordalsvatnet Fiskelag (Inatur og stordalsvatnet.no, lest 2026-12-22). Midtre Etnefjell etter grensa i Midtre Etnefjell Jakt- og fiskelags tilbud på Inatur (lest 2026-12-22; vann nær grensa er usikre). Sørfjellet har fiskekort, men kildene sier ikke hvilke vann.";

/** Kilden slik den står i tekst som vises i appen. */
const INATUR_LEST = "Inatur, lest 22.12.2026";

const MIDTRE_ETNEFJELL = "Midtre Etnefjell";

/**
 * Punktene er fra Kartverkets stedsnavnregister (SSR). Artene står i beskrivelsen (se vindafjord.mjs).
 * Vannene i Midtre Etnefjell ligger mer enn 300 m innenfor grensa i Inaturs kart (se øverst).
 */
export const GODKJENTE_VANN = [
	{ navn: "Stordalsvatnet", sone: "Stordalsvatnet", punkt: [59.70957, 6.11296] },
	{ navn: "Austmannavatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.67938, 6.1229] },
	{ navn: "Djupavatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.68846, 6.14503] },
	{ navn: "Grindheimsvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.63436, 6.11024] },
	{ navn: "Indra Jordavatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.61985, 6.14955] },
	{ navn: "Jørnåsvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.64043, 6.09685] },
	{ navn: "Kjeringvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.66358, 6.20079] },
	{ navn: "Krokavatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.62996, 6.16261] },
	{ navn: "Krokavatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.67092, 6.20633] },
	{ navn: "Kvamstjørna", sone: MIDTRE_ETNEFJELL, punkt: [59.68856, 6.1301] },
	{ navn: "Kvartelstjørn", sone: MIDTRE_ETNEFJELL, punkt: [59.64081, 6.09338] },
	{ navn: "Løkjelsvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.6604, 6.13803] },
	{ navn: "Mjåvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.68333, 6.16512] },
	{ navn: "Nedra Avelsvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.65163, 6.17746] },
	{ navn: "Strypetjørna", sone: MIDTRE_ETNEFJELL, punkt: [59.64619, 6.07435] },
	{ navn: "Tredja Gardlagvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.67874, 6.20875] },
	{ navn: "Tvillingtjørnane", sone: MIDTRE_ETNEFJELL, punkt: [59.69255, 6.13673] },
	{ navn: "Ytra Jordavatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.62342, 6.13546] },
	{ navn: "Øvra Avelsvatnet", sone: MIDTRE_ETNEFJELL, punkt: [59.64619, 6.1843] },
];

const NÆR_GRENSA = `Vannet ligger ved grensa for fiskekortet i Midtre Etnefjell, slik den er tegnet i kartet til Midtre Etnefjell Jakt- og fiskelag på Inatur. Grensa er grovt tegnet, så appen vet ikke om kortet gjelder her. Se kartet på Inatur eller spør laget før du fisker (${INATUR_LEST}).`;

/** Vann med Kartverkets punkt nærmere enn 300 m fra grensa i Inaturs kart: oransje, med det kilden sier. */
export const USIKRE_VANN = [
	{ navn: "Andra Garlagvatnet", punkt: [59.67765, 6.21795], merknad: NÆR_GRENSA },
	{ navn: "Bakkavatnet", punkt: [59.64151, 6.20591], merknad: NÆR_GRENSA },
	{ navn: "Basurdevatnet", punkt: [59.6338, 6.08039], merknad: NÆR_GRENSA },
	{ navn: "Fiskedalstjørna", punkt: [59.63297, 6.18595], merknad: NÆR_GRENSA },
	{
		navn: "Flåtevatnet",
		punkt: [59.70129, 6.17288],
		merknad: `${NÆR_GRENSA} I omtalen av turruta fra Olalia til Seljestad på etnefjellet.no (2023) står det at strekningen fra Flåtevatnet til Vaulo er uten fiskekort.`,
	},
	{ navn: "Gardlagvatna", punkt: [59.67818, 6.2137], merknad: NÆR_GRENSA },
	{ navn: "Høgenuttjørnane", punkt: [59.68058, 6.09159], merknad: NÆR_GRENSA },
	{ navn: "Krypstjørna", punkt: [59.69257, 6.12608], merknad: NÆR_GRENSA },
	{ navn: "Langatjørna", punkt: [59.66635, 6.21589], merknad: NÆR_GRENSA },
	{ navn: "Mørkavatnet", punkt: [59.68784, 6.19491], merknad: NÆR_GRENSA },
	{ navn: "Osatjørna", punkt: [59.64304, 6.0751], merknad: NÆR_GRENSA },
];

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
