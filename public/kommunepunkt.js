// Hvilken kommune et punkt ligger i, slått opp hos Kartverket. Brukes av kommunevalget til å foreslå
// kommunen brukeren står i. Kommunenes kartområder overlapper, så det kan ikke regnes ut fra boksene.

import { KOMMUNER } from "./kommuner.js";

const PUNKT_URL = "https://ws.geonorge.no/kommuneinfo/v1/punkt";
const TIDSFRIST_MS = 6000;
/** WGS84, det telefonens posisjon oppgis i. */
const KOORDSYS = "4326";

/**
 * Finner kommunen punktet { lat, lng } ligger i. Gir { navn, kommune }, der `kommune` er oppføringen
 * i KOMMUNER, eller null når kommunen ikke er med i appen. Gir null uten nett, ved feil og når
 * punktet ikke ligger i en norsk kommune (til havs). `hent` kan byttes ut i testene.
 */
export async function kommuneVed(punkt, hent = fetch) {
	const q = new URLSearchParams({ nord: punkt.lat.toFixed(5), ost: punkt.lng.toFixed(5), koordsys: KOORDSYS });
	try {
		const svar = await hent(`${PUNKT_URL}?${q}`, { signal: AbortSignal.timeout(TIDSFRIST_MS) });
		if (!svar.ok) return null;
		const { kommunenavn, kommunenummer } = await svar.json();
		if (!kommunenummer) return null;
		return { navn: kommunenavn ?? "", kommune: KOMMUNER.find((k) => k.nr === kommunenummer) ?? null };
	} catch {
		return null;
	}
}

/**
 * Teksten brukeren får etter oppslaget. `funn` er svaret fra kommuneVed, `valgt` id-en til kommunen
 * som er valgt nå.
 */
export function forslagstekst(funn, valgt) {
	if (!funn) return "Fant ikke kommunen din. Velg i lista.";
	if (!funn.kommune) return `Du er i ${funn.navn}, som appen ikke dekker. Velg en kommune i lista.`;
	if (!funn.kommune.klar) return `Du er i ${funn.kommune.navn}. Den kommunen er ikke klar i appen ennå.`;
	if (funn.kommune.id === valgt) return `Du er i ${funn.kommune.navn}, som er valgt.`;
	return `Du er i ${funn.kommune.navn}. Trykk på ${funn.kommune.navn} i lista for å bytte.`;
}
