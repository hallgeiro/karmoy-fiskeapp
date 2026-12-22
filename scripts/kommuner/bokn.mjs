// Vannene i Bokn med status fra kommunen, for scripts/hent-vann.mjs (se feltene i karmoy.mjs).
//
// Kilden er Bokn kommunes svar på e-post til appens eier (2026-12-21): kommunen har 46 vann, om lag
// 20 med fisk. Fiskekort er pålagt i Vatnalandsvatnet. Torlandsvatnet er drikkevannskilde, og
// fisking er forbudt. Favorittvann nær vei: Vatnalandsvatnet, Boknabergvatnet, Arsvatnet og
// Hognalandsvatnet. Kontakten kommunen oppga for fiskekortet, er en privatperson og tas ikke med
// (eieren 2026-12-22); appen viser til servicetorget (public/kommuner/bokn.js).
//
// Vannene kommunen ikke nevner, får statusen «fritt» (STANDARD_STATUS i public/kommuner/bokn.js):
// eieren leser kommunens svar slik at de er frie å fiske i (2026-12-22).
//
// Ikke tatt med: tips fra fiskeforum (fiskersiden.no, 2006–2013) om fiskekort i Boknabergvatnet og
// Arsvatnet og om grunneiers tillatelse i Gunnarstadvatnet. De er gamle, ikke bekreftet, og sier noe
// annet enn kommunens svar fra 2026.

/** Kilden slik den står i tekst som vises i appen. */
const KOMMUNENS_SVAR = "Bokn kommune, desember 2026";

export const STATUS_KILDE = "Bokn har ikke fiskekart; status fra kommunens svar til appens eier (desember 2026).";

export const GODKJENTE_VANN = [{ navn: "Vatnalandsvatnet", sone: "Bokn", punkt: [59.19499, 5.43702] }];

export const FORBUDSVANN = [
	{
		navn: "Torlandsvatnet",
		status: "forbud_drikkevann",
		punkt: [59.2088, 5.42918],
		advarsel: `Torlandsvatnet er drikkevannskilde, og fisking er forbudt (${KOMMUNENS_SVAR}).`,
	},
];

/** SSR har også «Vatlandsvatnet» 200 m vest for punktet, i samme vann i Kartverkets kart. */
export const SAMME_VANN = { Vatlandsvatnet: "Vatnalandsvatnet" };

const FAVORITT = `Et av favorittvannene, nær vei (${KOMMUNENS_SVAR}).`;
/** Vannene kommunen nevner som favoritter nær vei. */
export const BESKRIVELSER = { Vatnalandsvatnet: FAVORITT, Boknabergvatnet: FAVORITT, Arsvatnet: FAVORITT, Hognalandsvatnet: FAVORITT };

/**
 * Friluftsområder hos Friluftsrådet Vest uten veibeskrivelse (sett 2026-12-22): stedsnavnet hos
 * Kartverket som området plasseres ved, så det kan vises i kartet som omtrentlig. `side` er siste
 * ledd i adressen til områdesiden, `øy` at stedet er en øy eller holme, eller ligger på en.
 */
export const FRILUFT_STEDER = [
	{ side: "nordre-vagholmen", stedsnavn: "Nordre Vågholmen", type: "Holme i sjø", øy: true },
];
