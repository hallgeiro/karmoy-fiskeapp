// Statistikk og merker for «Min logg». Rene funksjoner uten DOM, så de kan testes.
//
// En fisketur er en dag (YYYY-MM-DD) der brukeren har logget minst én fangst eller erfaring.
// Alt regnes ut fra brukerens egen logg på enheten; ingenting sendes noe sted.

import { KOMMUNE_NAVN } from "./kommune.js";

const dag = (s) => String(s ?? "").slice(0, 10);
const time = (s) => Number(String(s ?? "").slice(11, 13));

/** Mandag i uka som tidsstempel, for å telle uker uten å tenke på årsskifter. */
const mandag = (dato) => {
	const d = new Date(`${dag(dato)}T12:00:00Z`);
	return d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400000;
};

/** Lengste rekke med uker på rad med minst én fisketur. */
export function lengsteUkerekke(datoer) {
	const uker = [...new Set(datoer.map(mandag))].sort((a, b) => a - b);
	let best = 0;
	let nå = 0;
	for (let i = 0; i < uker.length; i++) {
		nå = i > 0 && Math.round((uker[i] - uker[i - 1]) / 604800000) === 1 ? nå + 1 : 1;
		best = Math.max(best, nå);
	}
	return best;
}

/**
 * Tall til «Min logg».
 * @param {{fangster: object[], erfaringer: object[], vann: Map<string, object>, år: number}} data
 */
export function statistikk({ fangster, erfaringer, vann, år }) {
	const turdager = [...new Set([...fangster, ...erfaringer].map((x) => dag(x.dato)).filter(Boolean))].sort();
	const iÅr = (x) => dag(x.dato).startsWith(`${år}-`);
	const turerPerMåned = Array(12).fill(0);
	for (const d of turdager) if (d.startsWith(`${år}-`)) turerPerMåned[Number(d.slice(5, 7)) - 1]++;
	const fiskedeVann = new Set([...fangster, ...erfaringer].map((x) => x.vann_id).filter((id) => id && vann.has(id)));
	return {
		turer: turdager.length,
		turerIÅr: turerPerMåned.reduce((s, n) => s + n, 0),
		fiskIÅr: fangster.filter(iÅr).length,
		turerPerMåned,
		lengsteUkerekke: lengsteUkerekke(turdager.filter((d) => d.startsWith(`${år}-`))), // bare i år
		fiskedeVann: fiskedeVann.size,
		antallVann: vann.size,
	};
}

/** Tallene merkene sjekkes mot, regnet ut fra et utvalg av loggen. */
function tall(fangster, erfaringer, vann) {
	const alle = [...fangster, ...erfaringer];
	const turdager = new Set(alle.map((x) => dag(x.dato)).filter(Boolean));
	const månederPerÅr = new Map();
	for (const d of turdager) {
		const å = d.slice(0, 4);
		if (!månederPerÅr.has(å)) månederPerÅr.set(å, new Set());
		månederPerÅr.get(å).add(d.slice(5, 7));
	}
	const soner = new Set(alle.map((x) => vann.get(x.vann_id)?.sone).filter(Boolean));
	return {
		fisk: fangster.length,
		turer: turdager.size,
		arter: new Set(fangster.map((f) => f.art.trim().toLowerCase())).size,
		vann: new Set(alle.map((x) => x.vann_id).filter(Boolean)).size,
		soner: soner.size,
		kilofisk: fangster.filter((f) => (f.vekt_gram ?? 0) >= 1000).length,
		morgenfangst: fangster.filter((f) => time(f.dato) < 6).length,
		kveldsfangst: fangster.filter((f) => time(f.dato) >= 22).length,
		måneder: Math.max(0, ...[...månederPerÅr.values()].map((s) => s.size)),
		ukerekke: lengsteUkerekke([...turdager]),
	};
}

/** Merkene. `mål` er tallet som må nås for verdien `felt`. */
export const MERKER = [
	{ id: "første-fisk", ikon: "stang", navn: "Første fisk", tekst: "Logg din første fangst", felt: "fisk", mål: 1 },
	{ id: "ti-fisk", ikon: "fisk", navn: "Ti på kroken", tekst: "Logg 10 fisk", felt: "fisk", mål: 10 },
	{ id: "femti-fisk", ikon: "pokal", navn: "Femti fisk", tekst: "Logg 50 fisk", felt: "fisk", mål: 50 },
	{ id: "fem-turer", ikon: "støvel", navn: "På tur", tekst: "5 fisketurer", felt: "turer", mål: 5 },
	{ id: "tjuefem-turer", ikon: "kalender", navn: "Fast gjest", tekst: "25 fisketurer", felt: "turer", mål: 25 },
	{ id: "tre-arter", ikon: "lupe", navn: "Artsjeger", tekst: "Fang 3 ulike arter", felt: "arter", mål: 3 },
	{ id: "kilofisk", ikon: "vekt", navn: "Kilofisk", tekst: "En fisk på minst 1 kg", felt: "kilofisk", mål: 1 },
	{ id: "fem-vann", ikon: "kompass", navn: "Utforsker", tekst: "Fisk i 5 ulike vann", felt: "vann", mål: 5 },
	{ id: "tjue-vann", ikon: "kart", navn: `${KOMMUNE_NAVN}-kjenner`, tekst: "Fisk i 20 ulike vann", felt: "vann", mål: 20 },
	{ id: "alle-soner", ikon: "kort", navn: "Alle soner", tekst: "Fisk i alle 4 fiskekortsonene", felt: "soner", mål: 4 },
	{ id: "sesong", ikon: "blad", navn: "Hele sesongen", tekst: "Fisketurer i 6 ulike måneder samme år", felt: "måneder", mål: 6 },
	{ id: "ukerekke", ikon: "flamme", navn: "På rad", tekst: "Fisketur 4 uker på rad", felt: "ukerekke", mål: 4 },
	{ id: "morgenfugl", ikon: "soloppgang", navn: "Morgenfugl", tekst: "Fangst før kl. 06", felt: "morgenfangst", mål: 1 },
	{ id: "nattugle", ikon: "måne", navn: "Nattugle", tekst: "Fangst etter kl. 22", felt: "kveldsfangst", mål: 1 },
];

/**
 * Status for hvert merke: hvor langt brukeren har kommet, og datoen merket ble tatt.
 * Datoen finnes ved å spille loggen av i tidsrekkefølge, dag for dag.
 */
export function beregnMerker({ fangster, erfaringer, vann }) {
	const nå = tall(fangster, erfaringer, vann);
	const dager = [...new Set([...fangster, ...erfaringer].map((x) => dag(x.dato)).filter(Boolean))].sort();
	const tatt = new Map();
	for (const d of dager) {
		const igjen = MERKER.filter((m) => !tatt.has(m.id) && nå[m.felt] >= m.mål);
		if (!igjen.length) break;
		const t = tall(
			fangster.filter((f) => dag(f.dato) <= d),
			erfaringer.filter((e) => dag(e.dato) <= d),
			vann,
		);
		for (const m of igjen) if (t[m.felt] >= m.mål) tatt.set(m.id, d);
	}
	return MERKER.map((m) => ({
		...m,
		verdi: Math.min(nå[m.felt], m.mål),
		oppnådd: nå[m.felt] >= m.mål,
		dato: tatt.get(m.id) ?? null,
	}));
}

/** Største fisk: tyngst først, ellers lengst. */
const større = (a, b) => (a.vekt_gram ?? 0) > (b.vekt_gram ?? 0) || ((a.vekt_gram ?? 0) === (b.vekt_gram ?? 0) && (a.lengde_cm ?? 0) > (b.lengde_cm ?? 0));

/** År som har minst én fangst eller erfaring, nyeste først. */
export function årMedData(fangster, erfaringer) {
	return [...new Set([...fangster, ...erfaringer].map((x) => Number(dag(x.dato).slice(0, 4))).filter(Boolean))].sort((a, b) => b - a);
}

/**
 * Oppsummering av ett år: turer, fisk, arter, største fisk, beste måned, mest besøkte vann,
 * nye vann (første gang i loggen) og merker tatt dette året.
 */
export function årsoppsummering({ fangster, erfaringer, vann, år }) {
	const iÅr = (x) => dag(x.dato).startsWith(`${år}-`);
	const f = fangster.filter(iÅr);
	const e = erfaringer.filter(iÅr);
	const turdager = [...new Set([...f, ...e].map((x) => dag(x.dato)))].sort();

	const turerPerMåned = Array(12).fill(0);
	for (const d of turdager) turerPerMåned[Number(d.slice(5, 7)) - 1]++;
	const besteMånedIndeks = turerPerMåned.reduce((best, n, i) => (n > turerPerMåned[best] ? i : best), 0);

	const arter = new Map();
	for (const x of f) {
		const navn = x.art.trim();
		const nøkkel = navn.toLowerCase();
		arter.set(nøkkel, { art: arter.get(nøkkel)?.art ?? navn, n: (arter.get(nøkkel)?.n ?? 0) + 1 });
	}

	// Turer per vann: én tur per vann og dag
	const besøk = new Map();
	for (const x of [...f, ...e]) {
		if (!x.vann_id) continue;
		const b = besøk.get(x.vann_id) ?? { id: x.vann_id, navn: vann.get(x.vann_id)?.navn ?? x.vann_navn ?? "Ukjent vann", dager: new Set() };
		b.dager.add(dag(x.dato));
		besøk.set(x.vann_id, b);
	}
	const mestBesøkt = [...besøk.values()].sort((a, b) => b.dager.size - a.dager.size)[0];
	const førÅret = new Set([...fangster, ...erfaringer].filter((x) => dag(x.dato) < `${år}-01-01`).map((x) => x.vann_id));

	return {
		år,
		turer: turdager.length,
		fisk: f.length,
		totalVekt: f.reduce((s, x) => s + (x.vekt_gram ?? 0), 0),
		arter: [...arter.values()].sort((a, b) => b.n - a.n),
		største: f.reduce((best, x) => (!best || større(x, best) ? x : best), null),
		besteMåned: turdager.length ? { måned: besteMånedIndeks, turer: turerPerMåned[besteMånedIndeks] } : null,
		mestBesøkt: mestBesøkt ? { id: mestBesøkt.id, navn: mestBesøkt.navn, turer: mestBesøkt.dager.size } : null,
		vann: besøk.size,
		nyeVann: [...besøk.keys()].filter((id) => !førÅret.has(id)).length,
		lengsteUkerekke: lengsteUkerekke(turdager),
		førsteTur: turdager[0] ?? null,
		sisteTur: turdager.at(-1) ?? null,
		merker: beregnMerker({ fangster, erfaringer, vann }).filter((m) => m.dato?.startsWith(`${år}-`)),
	};
}

/** Fremdrift mot sesongmålet. `mål` er { turer, fisk } der hvert tall kan mangle. */
export function målFremdrift(mål, { turer, fisk }) {
	const del = (verdi, m) => (m > 0 ? { verdi, mål: m, prosent: Math.min(100, Math.round((verdi / m) * 100)), nådd: verdi >= m } : null);
	return { turer: del(turer, mål?.turer), fisk: del(fisk, mål?.fisk) };
}
