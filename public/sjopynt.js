// Liv ved sjøfiskeplassene: skumkant langs stranden (kartet), solglitter på sjøen (3D) og måker som
// av og til seiler over (begge), eieren 2026-12-18. Felles for app.js (Leaflet) og 3d.js (MapLibre);
// her ligger utvalget av steder og innholdet, mens kartene legger elementene ut og fjerner dem.
// Stranden og sjøen finnes i Kartverkets topografiske kart (vannkart.js), som for ringene i vannet.
// Utformingen står i style.css under «Liv ved sjøfiskeplassene». Ingenting ved redusert bevegelse
// (ringerAv i ringer.js).

import { finnRingSteder } from "/ringer.js";
import { erVannPiksel, hentKartPiksler } from "/vannkart.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
/** Zoom for strandsøket: fin nok til at stranden ligger riktig (om lag 1,2 m per piksel her). */
const STRAND_ZOOM = 16;
/** Avstand (piksler på STRAND_ZOOM) mellom punktene som prøves, og til naboene som avgjør strand. */
const STRAND_STEG = 3;
const STRAND_NABO = 4;
/**
 * Land må fortsette så langt innover (piksler), ellers er det tekst eller en strek i sjøen. Land er
 * dessuten lyst (grønt, gult, beige eller hvitt i Kartverkets kart), mens navn og tall i sjøen er
 * mørke: summen av RGB må være over LAND_LYSHET.
 */
const LAND_LYSHET = 450;
/** Utover fra stranden må det være vann så langt (piksler, om lag 40 m), så tjern og bekker på land ikke får skum. */
const STRAND_SJØ_DYBDE = [8, 16, 24, 32];
const STRAND_LAND_DYBDE = [6, 10, 14];
const NABOER = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Skumkant: så mange skumdotter langs stranden, og avstand fra plassen og mellom dottene (skjermpiksler). */
const SKUM_ANTALL = 24;
const SKUM_RADIUS_PX = 100;
const SKUM_MELLOM_PX = 9;
/** Én skumdott: en myk, lys stripe som skyller inn mot land og trekker seg tilbake (CSS). */
export const SKUM_HTML = '<div class="skum-vei"><span></span></div>';

/** Solglitter i 3D: så mange glimt, og bare når sola står over denne høyden (grader). */
export const GLITTER_ANTALL = 9;
export const GLITTER_MIN_SOLHØYDE = 1;
/** Ett glimt: en liten firtakket stjerne som blinker (CSS). */
export const GLITTER_HTML = '<svg viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0 -6 L1 -1 L6 0 L1 1 L0 6 L-1 1 L-6 0 L-1 -1 Z"/></svg>';
/** Valg for å finne steder i sjøen for glitteret (finnRingSteder): ikke inntil land. */
export const GLITTER_VALG = { kant: 8, minPx: 30, maksPx: 170, antall: 50, medMidt: false, steder: GLITTER_ANTALL };

/**
 * Måke sett nedenfra: lange, smale vinger som er svakt bøyd i albuen, mørke vingespisser og en kort
 * kropp med hale. Vingene slår sakte (CSS). Liten: om lag 28 px bred.
 */
export const MÅKE_HTML = `<svg viewBox="0 0 56 20" aria-hidden="true">
	<g class="maake-vinge maake-venstre"><path d="M27 9 C22 6.2 17 5.4 12 6.4 C8 7.2 4 7.6 0.5 6.6 C4 9.6 9 10.4 14 9.8 C18.5 9.3 23 10.4 26.5 12 Z"/><path class="maake-spiss" d="M0.5 6.6 C2.6 7.6 5 7.8 7.4 7.4 L6.6 9.6 C4.2 9.4 2.2 8.4 0.5 6.6 Z"/></g>
	<g class="maake-vinge maake-hoyre"><path d="M29 9 C34 6.2 39 5.4 44 6.4 C48 7.2 52 7.6 55.5 6.6 C52 9.6 47 10.4 42 9.8 C37.5 9.3 33 10.4 29.5 12 Z"/><path class="maake-spiss" d="M55.5 6.6 C53.4 7.6 51 7.8 48.6 7.4 L49.4 9.6 C51.8 9.4 53.8 8.4 55.5 6.6 Z"/></g>
	<path class="maake-kropp" d="M28 5.6 C29.6 5.6 30.4 7.4 30.4 9.4 C30.4 12 29.6 14 28 16.6 C26.4 14 25.6 12 25.6 9.4 C25.6 7.4 26.4 5.6 28 5.6 Z"/>
</svg>`;
/** Pause mellom måkene (ms): ujevn, så de bare dukker opp av og til. */
const MÅKE_PAUSE_MIN = 9000;
const MÅKE_PAUSE_MAKS = 26000;
/** Hvor lenge en måke bruker over kartet (ms); må være lik animasjonen i CSS. */
export const MÅKE_TID = 9000;

// ---------- Hjelpere ----------
/** Tilfeldig pause før neste måke. */
export const måkePause = () => MÅKE_PAUSE_MIN + Math.random() * (MÅKE_PAUSE_MAKS - MÅKE_PAUSE_MIN);

/** Meter per piksel i et vanlig webkart (Web Mercator) på zoom `z` ved breddegrad `lat`. */
export const meterPerPiksel = (z, lat) => (156_543.034 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;

/** Global piksel (x, y) på zoom z for [lng, lat], og tilbake. */
function tilPiksel([lng, lat], z) {
	const n = FLIS_PX * 2 ** z;
	const φ = (lat * Math.PI) / 180;
	return { x: ((lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2) * n };
}
function fraPiksel(x, y, z) {
	const n = FLIS_PX * 2 ** z;
	return [(x / n) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI];
}

/**
 * Finn steder langs stranden rundt en sjøfiskeplass for skumkanten. `radiusM` og `mellomM` er
 * søkeradius og minste avstand mellom stedene i meter. Strand er en vannpiksel med land like ved, der
 * landet fortsetter innover (så tekst og streker i sjøen ikke regnes som land). Gir steder med
 * [lng, lat] og `vinkel` (grader, som CSS rotate med nord opp) som peker inn mot land, eller [] når
 * kartet ikke kan hentes.
 */
export async function finnStrand(senter, { radiusM, mellomM, antall = SKUM_ANTALL }) {
	const z = STRAND_ZOOM;
	const mpp = meterPerPiksel(z, senter[1]);
	const r = Math.round(radiusM / mpp);
	const midt = tilPiksel(senter, z);
	const kant = r + STRAND_NABO + Math.max(STRAND_LAND_DYBDE.at(-1), STRAND_SJØ_DYBDE.at(-1));
	const ruter = new Map();
	for (let ty = Math.floor((midt.y - kant) / FLIS_PX); ty <= Math.floor((midt.y + kant) / FLIS_PX); ty++)
		for (let tx = Math.floor((midt.x - kant) / FLIS_PX); tx <= Math.floor((midt.x + kant) / FLIS_PX); tx++) ruter.set(`${tx}/${ty}`, hentKartPiksler(z, tx, ty));
	const data = new Map();
	for (const [nøkkel, løfte] of ruter) {
		const d = await løfte;
		if (!d) return [];
		data.set(nøkkel, d);
	}
	/** Farge i kartet ved global piksel (x, y), eller null utenfor rutene. */
	const farge = (x, y) => {
		const tx = Math.floor(x / FLIS_PX);
		const ty = Math.floor(y / FLIS_PX);
		const d = data.get(`${tx}/${ty}`);
		if (!d) return null;
		const i = ((y - ty * FLIS_PX) * FLIS_PX + (x - tx * FLIS_PX)) * 4;
		return [d[i], d[i + 1], d[i + 2]];
	};
	const erVann = (x, y) => {
		const f = farge(x, y);
		return !f || erVannPiksel(...f, false);
	};
	const erLand = (x, y) => {
		const f = farge(x, y);
		return !!f && !erVannPiksel(...f, false) && f[0] + f[1] + f[2] > LAND_LYSHET;
	};
	const strand = [];
	for (let dy = -r; dy <= r; dy += STRAND_STEG)
		for (let dx = -r; dx <= r; dx += STRAND_STEG) {
			if (dx * dx + dy * dy > r * r) continue;
			const x = Math.round(midt.x + dx);
			const y = Math.round(midt.y + dy);
			if (!erVann(x, y)) continue;
			let nx = 0;
			let ny = 0;
			for (const [ax, ay] of NABOER) {
				if (!erLand(x + ax * STRAND_NABO, y + ay * STRAND_NABO)) continue;
				nx += ax;
				ny += ay;
			}
			if (!nx && !ny) continue;
			const l = Math.hypot(nx, ny);
			const landInnover = STRAND_LAND_DYBDE.every((d) => erLand(Math.round(x + (nx / l) * d), Math.round(y + (ny / l) * d)));
			const sjøUtover = STRAND_SJØ_DYBDE.every((d) => erVann(Math.round(x - (nx / l) * d), Math.round(y - (ny / l) * d)));
			if (landInnover && sjøUtover) strand.push({ x, y, vinkel: (Math.atan2(ny, nx) * 180) / Math.PI });
		}
	// Spred dottene: tilfeldig rekkefølge, og hopp over steder for nær et som alt er valgt
	const mellom = mellomM / mpp;
	const valgt = [];
	for (let i = strand.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[strand[i], strand[j]] = [strand[j], strand[i]];
	}
	for (const s of strand) {
		if (valgt.length >= antall) break;
		if (valgt.every((v) => Math.hypot(v.x - s.x, v.y - s.y) >= mellom)) valgt.push(s);
	}
	return valgt.map((s) => ({ sted: fraPiksel(s.x, s.y, z), vinkel: s.vinkel }));
}

/** Søkeradius og avstand mellom skumdottene i meter for en målestokk (meter per skjermpiksel). */
export const skumAvstander = (meterPerPx) => ({ radiusM: SKUM_RADIUS_PX * meterPerPx, mellomM: SKUM_MELLOM_PX * meterPerPx });

/** Steder for solglitter på sjøen rundt `senter`, se finnRingSteder (tilLngLat som der). */
export const finnGlitter = (senter, tilLngLat) => finnRingSteder(senter, tilLngLat, GLITTER_VALG);

/** Utenfor kanten av kartet (piksler) der måken starter og slutter. */
const MÅKE_UTENFOR_PX = 40;

/**
 * Send en måke over kartet i `beholder` (kartets element), forbi `punkt` (skjermpiksler, plassen),
 * fra en tilfeldig side og litt på skrå. Måken vender hodet i flyretningen og fjernes når den er over.
 */
export function slippMåke(beholder, punkt) {
	const { clientWidth: bredde, clientHeight: høyde } = beholder;
	const motVenstre = Math.random() < 0.5;
	const y = Math.max(MÅKE_UTENFOR_PX, Math.min(høyde - MÅKE_UTENFOR_PX, punkt.y - 30 - Math.random() * 70));
	const skrå = (Math.random() - 0.5) * 90;
	const fra = { x: motVenstre ? bredde + MÅKE_UTENFOR_PX : -MÅKE_UTENFOR_PX, y: y - skrå / 2 };
	const til = { x: motVenstre ? -MÅKE_UTENFOR_PX : bredde + MÅKE_UTENFOR_PX, y: y + skrå / 2 };
	const el = document.createElement("div");
	el.className = "maake";
	el.setAttribute("aria-hidden", "true");
	el.innerHTML = MÅKE_HTML;
	el.style.setProperty("--fra-x", `${fra.x}px`);
	el.style.setProperty("--fra-y", `${fra.y}px`);
	el.style.setProperty("--til-x", `${til.x}px`);
	el.style.setProperty("--til-y", `${til.y}px`);
	// Tegningen har hodet opp; drei den så hodet peker i flyretningen
	el.style.setProperty("--maake-vinkel", `${(Math.atan2(til.y - fra.y, til.x - fra.x) * 180) / Math.PI + 90}deg`);
	el.style.setProperty("--slag-vent", `${(-Math.random() * 2).toFixed(2)}s`);
	beholder.append(el);
	setTimeout(() => el.remove(), MÅKE_TID);
	return el;
}
