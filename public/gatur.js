// Gåtur fra A til B langs stier (plans/turer.md, del B): du trykker startsted, steder du vil innom og
// mål i kartet, eller på et vann eller en sjøplass, og appen regner gangveien mellom hvert punkt i
// Kartverkets kart (gangvei.js). Stier og Kartverkets merkede turstier foretrekkes, vann og sjø går
// den utenom. Det er et forslag ut fra kartet, ikke en merket rute. Brukes av kartet (app.js) og 3D.

import { KOST_GÅTUR, gangveiMellom } from "./gangvei.js";
import { gangtidTekst } from "./rute.js";
import { kommuneTurkartFlis } from "./turer.js";

/** Skilletegn mellom punktene i adressen til 3D (?gatur=…). */
const SKILLE = "~";
const DESIMALER = 5;

/**
 * Lager gåturen for én visning.
 * - `tegn()`: tegn punktene og etappene som de er nå, og teksten i turboksen.
 * - `stier()`: Kartverkets merkede turstier som linjer (fra turer.json), eller null.
 * - `beregn(fra, til, valg)`: kan byttes ut i testene (standard: gangveiMellom).
 */
export function lagGåtur({ tegn, stier = async () => null, beregn = gangveiMellom }) {
	const tur = {
		/** Om trykk i kartet legger til punkter. */
		aktiv: false,
		/** Punktene { lng, lat, navn, id?, vann? } i rekkefølge; `vann` betyr at målet er vannkanten. */
		punkter: [],
		/** Gangveien til hvert punkt etter det første: { linje, km } eller null (ingen vei funnet). */
		etapper: [],
		/** Antall etapper som regnes ut nå. */
		regner: 0,

		start() {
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
			Object.assign(tur, { aktiv: false, punkter: [], etapper: [] });
			tegn();
		},

		/** Legger til et punkt og regner gangveien fra forrige. Gir false når turen ikke er aktiv. */
		async leggTil(punkt) {
			if (!tur.aktiv) return false;
			tur.punkter.push(punkt);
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
			if (tur.punkter[i] === punkt) tur.etapper[i - 1] = etappe;
			tegn();
			return true;
		},

		/** Fjerner siste punkt. */
		angre() {
			tur.punkter.pop();
			tur.etapper.length = Math.max(0, tur.punkter.length - 1);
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

	/** Etappe til punkt nr. `i`: fra der forrige etappe sluttet (vannkanten når forrige var et vann). */
	async function regnEtappe(i) {
		const til = tur.punkter[i];
		const forrige = tur.etapper[i - 2];
		const fraPunkt = tur.punkter[i - 1];
		const fra = fraPunkt.vann && forrige ? forrige.linje.at(-1) : [fraPunkt.lng, fraPunkt.lat];
		try {
			// Kartverkets merkede turstier og kommunens turkart foretrekkes
			const valg = { kostnader: KOST_GÅTUR, stier: (await stier()) ?? [], stiFliser: kommuneTurkartFlis };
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

/** Punktene som tekst for adressen til 3D: vann og sjøplasser med id, andre som «lng,lat». */
export function gåturTilAdresse(punkter) {
	return punkter.map((p) => p.id ?? `${p.lng.toFixed(DESIMALER)},${p.lat.toFixed(DESIMALER)}`).join(SKILLE);
}

/** Leser punktene fra adressen; `finn(id)` gir vannet eller sjøplassen med id. Ukjente id-er hoppes over. */
export function gåturFraAdresse(tekst, finn) {
	if (!tekst) return [];
	return tekst
		.split(SKILLE)
		.map((del) => {
			const [lng, lat] = del.split(",").map(Number);
			if (Number.isFinite(lng) && Number.isFinite(lat)) return { lng, lat, navn: "Punkt" };
			const v = finn(del);
			return v ? { lng: v.lng, lat: v.lat, navn: v.navn, id: v.id, vann: !v.sjø } : null;
		})
		.filter(Boolean);
}
