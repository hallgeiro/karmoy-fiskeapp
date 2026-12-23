// Søk etter vann og topper i alle kommunene. Hver kommune har et lite register (/data/<id>/sok.json,
// laget av scripts/lag-sok.mjs) med bare navn og id. Registrene hentes først når brukeren søker, så
// oppstarten laster fortsatt bare den valgte kommunens data.

import { KOMMUNER } from "./kommuner.js";

/** Så mange treff vises. */
export const MAKS_TREFF = 12;
/** Kortere søk enn dette gir for mange treff til å være til hjelp. */
export const MINSTE_SØK = 2;
const TIDSFRIST_MS = 8000;

/** Små bokstaver, uten aksenter. æ, ø og å beholdes: de er egne bokstaver på norsk. */
export function forenkle(tekst) {
	return tekst
		.toLowerCase()
		.normalize("NFD")
		.replace(/a\u030a/g, "å")
		.replace(/[\u0300-\u036f]/g, "")
		.trim();
}

/**
 * Finner navn som inneholder søket. `registre` er [{ kommune, vann, topper }], der `kommune` er
 * oppføringen i KOMMUNER. Treff som begynner med søket kommer først, så vann før topper, så
 * alfabetisk. Et sted på kommunegrensa ligger i begge kommunenes register med samme id og gir ett
 * treff: i den valgte kommunen (`valgt`) når det finnes der, med alle kommunene i `kommuner`.
 * Gir høyst MAKS_TREFF av formen { type: "vann" | "topp", id, navn, kommune, kommuner }.
 */
export function søk(tekst, registre, valgt = null) {
	const q = forenkle(tekst);
	if (q.length < MINSTE_SØK) return [];
	const treff = new Map();
	for (const { kommune, vann, topper } of registre) {
		for (const [type, liste] of [
			["vann", vann],
			["topp", topper],
		]) {
			for (const [id, navn] of liste) {
				const plass = forenkle(navn).indexOf(q);
				if (plass < 0) continue;
				const før = treff.get(id);
				if (!før) treff.set(id, { type, id, navn, kommune, kommuner: [kommune], først: plass === 0 });
				else {
					før.kommuner.push(kommune);
					if (kommune.id === valgt) før.kommune = kommune;
				}
			}
		}
	}
	const sortert = [...treff.values()].sort((a, b) => b.først - a.først || (a.type === b.type ? 0 : a.type === "vann" ? -1 : 1) || a.navn.localeCompare(b.navn, "nb") || a.kommune.navn.localeCompare(b.kommune.navn, "nb"));
	return sortert.slice(0, MAKS_TREFF).map(({ først, ...t }) => t);
}

let lastet = null;

/**
 * Henter registrene for alle klare kommuner, én gang. Kommuner som ikke svarer (uten nett og ikke
 * lagret fra før), utelates; `mangler` sier hvilke. `hent` kan byttes ut i testene.
 * @returns {Promise<{ registre: object[], mangler: string[] }>}
 */
export function hentRegistre(hent = fetch) {
	lastet ??= Promise.all(
		KOMMUNER.filter((k) => k.klar).map(async (kommune) => {
			try {
				const svar = await hent(`/data/${kommune.id}/sok.json`, { signal: AbortSignal.timeout(TIDSFRIST_MS) });
				if (!svar.ok) return { kommune, feil: true };
				return { kommune, ...(await svar.json()) };
			} catch {
				return { kommune, feil: true };
			}
		}),
	).then((alle) => {
		const mangler = alle.filter((r) => r.feil).map((r) => r.kommune.navn);
		// Mangler noe, prøves det igjen neste gang brukeren søker
		if (mangler.length) lastet = null;
		return { registre: alle.filter((r) => !r.feil), mangler };
	});
	return lastet;
}

/** Adressen som åpner treffet når appen starter (se slutten av app.js). */
export const treffAdresse = (treff) => `#${treff.type === "vann" ? "vann" : "topp"}-${treff.id}`;
