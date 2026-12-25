// Gåtur fra A til B langs stier (plans/turer.md, del B): du trykker startsted, steder du vil innom og
// mål i kartet, eller på et vann eller en sjøplass, og appen regner gangveien mellom hvert punkt i
// Kartverkets kart (gangvei.js). Stier og Kartverkets merkede turstier foretrekkes, vann og sjø går
// den utenom. Det er et forslag ut fra kartet, ikke en merket rute. Brukes av kartet (app.js) og 3D.

import { gangveiMellom, stistarterVed } from "./gangvei.js";
import { gangtidTekst } from "./rute.js";
import { erNummerNavn } from "./stedsnavn.js";
import { lastTurer, stikartFlis } from "./turer.js";

/** Skilletegn mellom punktene i adressen til 3D (?gatur=…). */
const SKILLE = "~";
const DESIMALER = 5;
/** To linjer regnes som samme vei når de ligger nærmere hverandre enn dette. */
const AVSTIKKER_TOLERANSE_M = 10;
/** Kortere felles stykke enn dette er et vanlig hjørne, ikke en avstikker. */
const AVSTIKKER_MIN_M = 20;
const AVSTIKKER_STEG_M = 5;
const M_PER_GRAD = 111_320;

// ---------- Avstikker ved et punkt underveis ----------

/** Avstand i meter mellom to punkter [lng, lat] (flat projeksjon, godt nok på korte avstander). */
function meter([a, b], [c, d]) {
	return Math.hypot((c - a) * M_PER_GRAD * Math.cos((b * Math.PI) / 180), (d - b) * M_PER_GRAD);
}

/** Punktet `d` meter fra starten av linja, og nummeret til hjørnet like før. */
function punktLangs(linje, d) {
	let igjen = d;
	for (let i = 1; i < linje.length; i++) {
		const lengde = meter(linje[i - 1], linje[i]);
		if (igjen <= lengde && lengde > 0) {
			const t = igjen / lengde;
			return { p: [linje[i - 1][0] + t * (linje[i][0] - linje[i - 1][0]), linje[i - 1][1] + t * (linje[i][1] - linje[i - 1][1])], i: i - 1 };
		}
		igjen -= lengde;
	}
	return { p: linje.at(-1), i: linje.length - 1 };
}

/**
 * Tar bort avstikkeren ved et punkt underveis. Ligger punktet litt utenfor stien, går etappen inn
 * til punktet og neste etappe samme vei ut igjen; det blir en blindvei brukeren ikke la inn (eieren
 * 2026-12-21). `inn` og `ut` er etappene ({ linje, km }) før og etter punktet. Der de følger samme
 * vei, kuttes begge, og turen går rett forbi. Gir [inn, ut], uendret når det ikke er noen avstikker.
 */
export function kuttAvstikker(inn, ut) {
	const bak = [...inn.linje].reverse();
	const lengde = (l) => l.reduce((sum, p, i) => (i ? sum + meter(l[i - 1], p) : 0), 0);
	const maks = Math.min(lengde(bak), lengde(ut.linje));
	let felles = 0;
	for (let d = AVSTIKKER_STEG_M; d <= maks; d += AVSTIKKER_STEG_M) {
		if (meter(punktLangs(bak, d).p, punktLangs(ut.linje, d).p) > AVSTIKKER_TOLERANSE_M) break;
		felles = d;
	}
	if (felles < AVSTIKKER_MIN_M) return [inn, ut];
	const a = punktLangs(bak, felles);
	const b = punktLangs(ut.linje, felles);
	// Etappene møtes der de skiller lag
	const møte = [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2];
	return [
		{ ...inn, linje: [...bak.slice(a.i + 1).reverse(), møte], km: Math.max(0, inn.km - felles / 1000) },
		{ ...ut, linje: [møte, ...ut.linje.slice(b.i + 1)], km: Math.max(0, ut.km - felles / 1000) },
	];
}

// ---------- Gåstykket til et vann ----------

/**
 * Gangveien fra der bilveien slutter til et vann eller en plass, langs de samme stiene som «Lag egen
 * tur»: Kartverkets kart, merkede turstier og kommunens turkart. `fra` og `til` er [lng, lat]. Uten
 * `tilPunkt` slutter den ved vannkanten der stien når vannet, uansett hvor i vannet `til` ligger (eieren
 * 2026-12-25). Gir { linje, km, stiAndel } eller null, som gangveiMellom.
 */
export async function gangveiLangsStier(fra, til, { tilPunkt = false } = {}) {
	return gangveiMellom(fra, til, { tilVann: !tilPunkt, ...(await stikilder()) });
}

/** Stedene [lng, lat] der stiene til vannet `vann` ([lng, lat]) møter kjørbar vei (stistarterVed). */
export async function stistarterTil(vann) {
	return stistarterVed(vann, await stikilder());
}

/** Kartverkets merkede turstier og kommunens stikart, som gangveien foretrekker. */
async function stikilder() {
	return { stier: (await lastTurer())?.deler.map((d) => d.linje) ?? [], stiFliser: stikartFlis };
}

// ---------- Gåturen ----------

/**
 * Lager gåturen for én visning.
 * - `tegn()`: tegn punktene og etappene som de er nå, og teksten i turboksen.
 * - `stier()`: Kartverkets merkede turstier som linjer (fra turer.json), eller null.
 * - `beregn(fra, til, valg)`: kan byttes ut i testene (standard: gangveiMellom).
 */
export function lagGåtur({ tegn, stier = async () => null, beregn = gangveiMellom }) {
	/** Etappene slik de ble regnet ut, før avstikkere er tatt bort. */
	let rå = [];
	/** Punkter som flyttes inn på en sti (se leggTil): løftet er ferdig når punktet står der det skal. */
	const flyttes = new WeakMap();
	const tur = {
		/** Om trykk i kartet legger til punkter. */
		aktiv: false,
		/** Punktene { lng, lat, navn, id?, vann? } i rekkefølge; `vann` betyr at målet er vannkanten. */
		punkter: [],
		/**
		 * Gangveien til hvert punkt etter det første: { linje, km } eller null (ingen vei funnet).
		 * Avstikkere ved punkter underveis er tatt bort (kuttAvstikker); `rå` har etappene som de ble regnet.
		 */
		etapper: [],
		/** Antall etapper som regnes ut nå. */
		regner: 0,

		start() {
			rå = [];
			Object.assign(tur, { aktiv: true, punkter: [], etapper: [] });
			tegn();
		},

		/** Slutter å legge til punkter; turen blir stående. */
		ferdig() {
			tur.aktiv = false;
			tegn();
		},

		/** Fjerner turen. */
		avslutt() {
			rå = [];
			Object.assign(tur, { aktiv: false, punkter: [], etapper: [] });
			tegn();
		},

		/**
		 * Legger til et punkt og regner gangveien fra forrige. Gir false når turen ikke er aktiv. `flytt` er
		 * et løfte om et bedre sted ({ lng, lat }, nærmeste sti) eller null: punktet vises med en gang der du
		 * trykket, og flyttes før gangveien til og fra det regnes ut.
		 */
		async leggTil(punkt, flytt = null) {
			if (!tur.aktiv) return false;
			tur.punkter.push(punkt);
			if (flytt) {
				const flyttet = flytt.then((sted) => {
					if (!sted || !tur.punkter.includes(punkt)) return;
					Object.assign(punkt, { lng: sted.lng, lat: sted.lat });
					tegn();
				}, () => {});
				flyttes.set(punkt, flyttet);
			}
			const i = tur.punkter.length - 1;
			if (i === 0) {
				tegn();
				return true;
			}
			tur.regner++;
			tegn();
			const etappe = await regnEtappe(i);
			tur.regner--;
			// Punktet kan være angret mens etappen ble regnet ut
			if (tur.punkter[i] === punkt) {
				rå[i - 1] = etappe;
				oppdaterEtapper();
			}
			tegn();
			return true;
		},

		/** Fjerner siste punkt. */
		angre() {
			tur.punkter.pop();
			rå.length = Math.max(0, tur.punkter.length - 1);
			oppdaterEtapper();
			tegn();
		},

		/** Hele turen som én linje [lng, lat] (etapper uten vei blir rette streker). */
		get linje() {
			const ut = [];
			tur.punkter.forEach((p, i) => {
				if (i === 0) return ut.push([p.lng, p.lat]);
				const e = tur.etapper[i - 1];
				ut.push(...(e ? e.linje : [[p.lng, p.lat]]));
			});
			return ut;
		},

		/** Samlet lengde i km (bare etapper med gangvei). */
		get km() {
			return tur.etapper.reduce((sum, e) => sum + (e?.km ?? 0), 0);
		},
	};

	/**
	 * Lager `etapper` av de rå etappene: ved hvert punkt underveis som ikke er et vann, tas avstikkeren
	 * bort. Til et vann er turen fram til vannkanten og tilbake nettopp det brukeren ba om.
	 */
	function oppdaterEtapper() {
		const ut = [...rå];
		for (let k = 1; k < ut.length; k++) {
			if (!ut[k - 1] || !ut[k] || tur.punkter[k]?.vann) continue;
			[ut[k - 1], ut[k]] = kuttAvstikker(ut[k - 1], ut[k]);
		}
		tur.etapper = ut;
	}

	/** Etappe til punkt nr. `i`: fra der forrige etappe sluttet (vannkanten når forrige var et vann). */
	async function regnEtappe(i) {
		const til = tur.punkter[i];
		await Promise.all([flyttes.get(tur.punkter[i - 1]), flyttes.get(til)]);
		// Punktet kan være angret mens det ble flyttet
		if (tur.punkter[i] !== til) return null;
		const forrige = rå[i - 2];
		const fraPunkt = tur.punkter[i - 1];
		const fra = fraPunkt.vann && forrige ? forrige.linje.at(-1) : [fraPunkt.lng, fraPunkt.lat];
		try {
			// Kartverkets merkede turstier og kommunens turkart foretrekkes
			const valg = { stier: (await stier()) ?? [], stiFliser: stikartFlis };
			const vei = await beregn(fra, [til.lng, til.lat], { ...valg, tilVann: !!til.vann });
			// Små vann synes ikke alltid som vann i kartet; gå da til selve punktet
			return vei ?? (til.vann ? await beregn(fra, [til.lng, til.lat], { ...valg, tilVann: false }) : null);
		} catch {
			return null;
		}
	}
	return tur;
}

/** «Ca. 8,5 km, ca. 2 t 30 min å gå» for en tur, eller null før det finnes en etappe. */
export function gåturTekst(tur) {
	if (!tur.etapper.some(Boolean)) return null;
	const km = tur.km.toLocaleString("nb", { maximumFractionDigits: 1 });
	return `Ca. ${km} km, ${gangtidTekst(tur.km)}`;
}

/** Navnet på et punkt slik det står i adressen: uten komma og skilletegn. */
const navnTilAdresse = (navn) => encodeURIComponent(navn).replaceAll(SKILLE, "%7E");

/**
 * Punktene som tekst for adressen til 3D: vann og sjøplasser med id, andre som «lng,lat», med
 * navnet bak («lng,lat,navn») når punktet har fått et eget navn.
 */
export function gåturTilAdresse(punkter) {
	return punkter
		.map((p) => p.id ?? `${p.lng.toFixed(DESIMALER)},${p.lat.toFixed(DESIMALER)}${erNummerNavn(p.navn) ? "" : `,${navnTilAdresse(p.navn)}`}`)
		.join(SKILLE);
}

/** Leser punktene fra adressen; `finn(id)` gir vannet eller sjøplassen med id. Ukjente id-er hoppes over. */
export function gåturFraAdresse(tekst, finn) {
	if (!tekst) return [];
	return tekst
		.split(SKILLE)
		.map((del) => {
			const [lngTekst, latTekst, navn] = del.split(",");
			const [lng, lat] = [lngTekst, latTekst].map(Number);
			if (Number.isFinite(lng) && Number.isFinite(lat)) return { lng, lat, navn: navn ? decodeURIComponent(navn) : "Punkt" };
			const v = finn(del);
			return v ? { lng: v.lng, lat: v.lat, navn: v.navn, id: v.id, vann: !v.sjø } : null;
		})
		.filter(Boolean);
}
