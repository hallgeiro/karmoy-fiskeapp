// Statistikk og merker for «Min logg». Rene funksjoner uten DOM, så de kan testes.
//
// En fisketur er en dag (YYYY-MM-DD) der brukeren har logget minst én fangst eller erfaring.
// Alt regnes ut fra brukerens egen logg på enheten; ingenting sendes noe sted.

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
	{ id: "første-fisk", ikon: "🎣", navn: "Første fisk", tekst: "Logg din første fangst", felt: "fisk", mål: 1 },
	{ id: "ti-fisk", ikon: "🐟", navn: "Ti på kroken", tekst: "Logg 10 fisk", felt: "fisk", mål: 10 },
	{ id: "femti-fisk", ikon: "🏆", navn: "Femti fisk", tekst: "Logg 50 fisk", felt: "fisk", mål: 50 },
	{ id: "fem-turer", ikon: "🥾", navn: "På tur", tekst: "5 fisketurer", felt: "turer", mål: 5 },
	{ id: "tjuefem-turer", ikon: "🗓️", navn: "Fast gjest", tekst: "25 fisketurer", felt: "turer", mål: 25 },
	{ id: "tre-arter", ikon: "🔍", navn: "Artsjeger", tekst: "Fang 3 ulike arter", felt: "arter", mål: 3 },
	{ id: "kilofisk", ikon: "⚖️", navn: "Kilofisk", tekst: "En fisk på minst 1 kg", felt: "kilofisk", mål: 1 },
	{ id: "fem-vann", ikon: "🧭", navn: "Utforsker", tekst: "Fisk i 5 ulike vann", felt: "vann", mål: 5 },
	{ id: "tjue-vann", ikon: "🗺️", navn: "Karmøy-kjenner", tekst: "Fisk i 20 ulike vann", felt: "vann", mål: 20 },
	{ id: "alle-soner", ikon: "🎫", navn: "Alle soner", tekst: "Fisk i alle 4 fiskekortsonene", felt: "soner", mål: 4 },
	{ id: "sesong", ikon: "🍂", navn: "Hele sesongen", tekst: "Fisketurer i 6 ulike måneder samme år", felt: "måneder", mål: 6 },
	{ id: "ukerekke", ikon: "🔥", navn: "På rad", tekst: "Fisketur 4 uker på rad", felt: "ukerekke", mål: 4 },
	{ id: "morgenfugl", ikon: "🌅", navn: "Morgenfugl", tekst: "Fangst før kl. 06", felt: "morgenfangst", mål: 1 },
	{ id: "nattugle", ikon: "🌙", navn: "Nattugle", tekst: "Fangst etter kl. 22", felt: "kveldsfangst", mål: 1 },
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
