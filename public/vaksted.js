// Finner steder i et vann der et vak får plass uten å gå inn på land (eieren 2026-12-28: «de går
// ofte inn på land i flyfotobildene»). Vannene har ikke omriss i dataene, så vannflaten leses fra
// Kartverkets kart (vannOmråde i vannflate.js, det samme som gir vannet farge i flyfotoet). For hver
// piksel i vannet regnes avstanden til land ut, og vaket får aldri større radius enn den. Felles for
// kartet (app.js) og 3D (3d-ringer.js); ringene selv tegnes i ringer.js.

import { hentKartPiksler, KARTVERKET_TOPO_URL, rutePiksel } from "./vannkart.js";
import { vannOmråde } from "./vannflate.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
/** Meter per piksel ved ekvator på zoom 0 (Web Mercator, 256 px). */
const M_PER_PX_Z0 = 156543.03392;
const M_PER_BREDDEGRAD = 111_320;
/**
 * Kartet leses ett nivå finere enn det som står på skjermen, innenfor disse. På samme nivå som skjermen
 * (14) var små holmer og bukter tegnet så grovt at 40 av 318 vak på Karmøy rørte land, ett nivå
 * finere 10 av 289, og da bare en holme eller selve strandkanten (målt mot nivå 16, 2026-12-28).
 */
const LES_MIN_ZOOM = 11;
const LES_MAKS_ZOOM = 16;
/** Så langt ut fra markøren (skjermpiksler) et vak kan komme. */
export const VAK_MAKS_PX = 100;
/** Markøren dekker vannet innenfor denne avstanden (skjermpiksler), så vakene legges helst utenfor. */
const MARKØR_PX = 20;
/** Radien på et vak (skjermpiksler) når det er god plass. */
const RADIUS_MIN_PX = 13;
const RADIUS_MAKS_PX = 30;
/** I 3D ses vannet på skrå, så vakene er litt større der for å synes. */
export const RADIUS_SKALA_3D = 1.4;
/** Er det ikke plass til et vak med denne radien, blir det ikke noe vak. */
export const RADIUS_MINSTE_PX = 4;
/**
 * Trekkes fra avstanden til land (kartpiksler): vannOmråde legger kanten én piksel inn over land, og
 * flyfoto og kart treffer ikke helt på hverandre.
 */
const STRANDKANT_PX = 3;
/** Står markøren på land, brukes nærmeste vann innen så mange meter. */
const NÆRMESTE_VANN_M = 60;
/** I et lite vann brukes alle steder der det er minst så stor andel av den beste plassen. */
const TRANGT_ANDEL = 0.7;

// ---------- Ren logikk (testes i test/vaksted.spec.mjs) ----------

/**
 * Avstanden til land (piksler) for hver piksel i vannet som henger sammen med `start`; 0 for land og
 * for andre vann. Utenfor bildet regnes som land, for der er kartet ikke lest. Avstanden regnes med
 * steg på 3 (rett) og 4 (skrått) i to runder, delt på 3,2 så den aldri blir lengre enn den ekte.
 * @param {Uint8Array} vann bredde × bredde, 1 for vann
 * @param {number} start indeksen til pikselen der vannet er
 */
export function avstandTilLand(vann, bredde, start) {
	const avstand = new Float32Array(vann.length);
	if (!vann[start]) return avstand;
	const LANGT = 1e6;
	const kø = [start];
	avstand[start] = LANGT;
	while (kø.length) {
		const p = kø.pop();
		const x = p % bredde;
		const naboer = [x > 0 ? p - 1 : -1, x < bredde - 1 ? p + 1 : -1, p - bredde, p + bredde];
		for (const n of naboer) {
			if (n < 0 || n >= vann.length || !vann[n] || avstand[n]) continue;
			avstand[n] = LANGT;
			kø.push(n);
		}
	}
	const ved = (x, y) => (x < 0 || y < 0 || x >= bredde || y >= bredde ? 0 : avstand[y * bredde + x]);
	const runde = (x, y, s) => {
		const p = y * bredde + x;
		if (!avstand[p]) return;
		avstand[p] = Math.min(avstand[p], ved(x - s, y) + 3, ved(x, y - s) + 3, ved(x - s, y - s) + 4, ved(x + s, y - s) + 4);
	};
	for (let y = 0; y < bredde; y++) for (let x = 0; x < bredde; x++) runde(x, y, 1);
	for (let y = bredde - 1; y >= 0; y--) for (let x = bredde - 1; x >= 0; x--) runde(x, y, -1);
	return avstand.map((a) => a / 3.2);
}

/** Indeksen til vannpikselen nærmest midten av bildet, høyst `maksPx` unna; −1 når det ikke er noen. */
export function nærmesteVann(vann, bredde, maksPx) {
	const midt = Math.floor(bredde / 2);
	let best = -1;
	let bestAvstand = maksPx;
	const rekkevidde = Math.ceil(maksPx);
	for (let y = Math.max(0, midt - rekkevidde); y <= Math.min(bredde - 1, midt + rekkevidde); y++) {
		for (let x = Math.max(0, midt - rekkevidde); x <= Math.min(bredde - 1, midt + rekkevidde); x++) {
			const avstand = Math.hypot(x - midt, y - midt);
			if (!vann[y * bredde + x] || avstand > bestAvstand) continue;
			best = y * bredde + x;
			bestAvstand = avstand;
		}
	}
	return best;
}

/**
 * Velg et tilfeldig sted for et vak i `flate` (fra hentVannflate): { x, y, radius } i kartpiksler,
 * eller null når det ikke er plass. `skjermPx` er hvor mange kartpiksler én skjermpiksel er. Med
 * `nær` ({ x, y }) kommer vaket like ved det forrige, som når fisken svømmer videre. `unngå` er vak
 * ({ x, y, radius }) det nye ikke skal ligge oppå. `skala` gjør vakene større (3D).
 */
export function velgVaksted({ avstand, bredde }, skjermPx, { nær = null, unngå = [], skala = 1, tilfeldig = Math.random } = {}) {
	const ønsket = (RADIUS_MIN_PX + tilfeldig() * (RADIUS_MAKS_PX - RADIUS_MIN_PX)) * skala * skjermPx;
	const midt = Math.floor(bredde / 2);
	const fra = nær ?? { x: midt, y: midt };
	const [innerst, ytterst] = nær ? [RADIUS_MIN_PX, 2 * RADIUS_MAKS_PX] : [MARKØR_PX, VAK_MAKS_PX];
	const steder = [];
	for (let p = 0; p < avstand.length; p++) {
		const plass = avstand[p] - STRANDKANT_PX;
		if (plass < RADIUS_MINSTE_PX * skjermPx) continue;
		const [x, y] = [p % bredde, Math.floor(p / bredde)];
		const unna = Math.hypot(x - fra.x, y - fra.y) / skjermPx;
		if (unngå.some((v) => Math.hypot(x - v.x, y - v.y) < v.radius + Math.min(ønsket, plass))) continue;
		if (unna <= ytterst) steder.push({ x, y, plass, unna });
	}
	const utenfor = steder.filter((s) => s.unna >= innerst);
	const aktuelle = utenfor.length || nær ? utenfor : steder;
	const størst = aktuelle.reduce((m, s) => Math.max(m, s.plass), 0);
	const grense = Math.min(ønsket, størst * TRANGT_ANDEL);
	const gode = aktuelle.filter((s) => s.plass >= grense);
	if (!gode.length) return null;
	const { x, y, plass } = gode[Math.min(gode.length - 1, Math.floor(tilfeldig() * gode.length))];
	return { x, y, radius: Math.min(ønsket, plass) };
}

// ---------- Nettleser ----------

/** Meter per skjermpiksel i et Leaflet-kart på zoom `z` ved breddegraden `lat`. */
export const meterPerPiksel = (z, lat) => (M_PER_PX_Z0 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;

/** Vannflaten rundt et vann, lest fra kartet. Den siste huskes, for vakene kommer igjen i samme vann. */
let sistLest = { nøkkel: "", flate: null };

/**
 * Les vannet rundt [lng, lat] fra Kartverkets kart på zoom `z`, som et kvadrat med `halv` piksler til
 * hver side. Gir null når det ikke er vann der, eller når en kartrute ikke kan hentes (uten nett).
 */
async function hentVannflate([lng, lat], z, halv) {
	const nøkkel = `${lng},${lat},${z},${halv}`;
	if (sistLest.nøkkel === nøkkel) return sistLest.flate;
	const midt = rutePiksel(lng, lat, z);
	const fraX = midt.x * FLIS_PX + Math.floor(midt.px) - halv;
	const fraY = midt.y * FLIS_PX + Math.floor(midt.py) - halv;
	const bredde = 2 * halv + 1;
	const ruter = [];
	for (let y = Math.floor(fraY / FLIS_PX); y * FLIS_PX < fraY + bredde; y++) {
		for (let x = Math.floor(fraX / FLIS_PX); x * FLIS_PX < fraX + bredde; x++) ruter.push({ x, y });
	}
	const kart = await Promise.all(ruter.map((r) => hentKartPiksler(z, r.x, r.y, KARTVERKET_TOPO_URL)));
	if (kart.includes(null)) return null;
	const vann = new Uint8Array(bredde * bredde);
	for (const [i, r] of ruter.entries()) {
		const område = vannOmråde(kart[i]);
		const [ruteX, ruteY] = [r.x * FLIS_PX - fraX, r.y * FLIS_PX - fraY];
		for (let y = Math.max(0, -ruteY); y < Math.min(FLIS_PX, bredde - ruteY); y++) {
			for (let x = Math.max(0, -ruteX); x < Math.min(FLIS_PX, bredde - ruteX); x++) vann[(y + ruteY) * bredde + x + ruteX] = område[y * FLIS_PX + x];
		}
		// En pause mellom kartrutene, så kartet ikke hakker mens de regnes ut
		await new Promise((videre) => setTimeout(videre));
	}
	const mpp = meterPerPiksel(z, lat);
	const start = nærmesteVann(vann, bredde, NÆRMESTE_VANN_M / mpp);
	const flate = start < 0 ? null : { avstand: avstandTilLand(vann, bredde, start), bredde, halv, mpp };
	sistLest = { nøkkel, flate };
	return flate;
}

/** Steder for vakene som kommer når et vann åpnes: opptil `antall`, færre når det er trangt. Se finnVaksted. */
export async function finnVaksteder(senter, skjermMpp, antall, valg = {}) {
	const steder = [];
	while (steder.length < antall) {
		const sted = await finnVaksted(senter, skjermMpp, { ...valg, unngå: steder });
		if (!sted) break;
		steder.push(sted);
	}
	return steder;
}

/**
 * Finn et sted for et vak i vannet ved `senter` ([lng, lat]): { lng, lat, radiusM }, eller null når
 * det ikke er plass eller kartet ikke kan hentes. `skjermMpp` er meter per skjermpiksel, så vaket blir
 * passe stort på skjermen. `nær` er et tidligere sted herfra; da kommer vaket like ved. `unngå` er
 * tidligere steder vaket ikke skal ligge oppå, og `skala` gjør det større (RADIUS_SKALA_3D).
 */
export async function finnVaksted(senter, skjermMpp, { nær = null, unngå = [], skala = 1 } = {}) {
	const [lng, lat] = senter;
	const skjermZoom = Math.log2(meterPerPiksel(0, lat) / skjermMpp);
	const z = Math.max(LES_MIN_ZOOM, Math.min(LES_MAKS_ZOOM, Math.round(skjermZoom) + 1));
	const mpp = meterPerPiksel(z, lat);
	const skjermPx = skjermMpp / mpp;
	// Hele tall, så den samme flaten kan brukes igjen selv om kartet er zoomet litt
	const halv = Math.ceil(VAK_MAKS_PX + RADIUS_MAKS_PX * RADIUS_SKALA_3D) * Math.ceil(skjermPx);
	const flate = await hentVannflate(senter, z, halv);
	if (!flate) return null;
	const perLng = M_PER_BREDDEGRAD * Math.cos((lat * Math.PI) / 180);
	const iFlaten = (s) => ({ x: halv + ((s.lng - lng) * perLng) / mpp, y: halv - ((s.lat - lat) * M_PER_BREDDEGRAD) / mpp, radius: s.radiusM / mpp });
	const sted = velgVaksted(flate, skjermPx, { nær: nær && iFlaten(nær), unngå: unngå.map(iFlaten), skala });
	if (!sted) return null;
	return { lng: lng + ((sted.x - halv) * mpp) / perLng, lat: lat - ((sted.y - halv) * mpp) / M_PER_BREDDEGRAD, radiusM: sted.radius * mpp };
}
