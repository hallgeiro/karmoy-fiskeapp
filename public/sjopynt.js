// Liv ved sjøfiskeplassene: brenning langs stranden (kartet), solglitter på sjøen (3D) og måker som
// av og til seiler over (begge), eieren 2026-12-18. Felles for app.js (Leaflet) og 3d.js (MapLibre);
// her ligger utvalget av steder og innholdet, mens kartene legger elementene ut og fjerner dem.
// Stranden og sjøen finnes i Kartverkets topografiske kart (vannkart.js), som for ringene i vannet.
// Utformingen står i style.css under «Liv ved sjøfiskeplassene». Ingenting ved redusert bevegelse
// (ringerAv i ringer.js).

import { finnRingSteder } from "/ringer.js";
import { erVannPiksel, hentKartPiksler } from "/vannkart.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
/** Zoom for brenningen: fin nok til at kysten ligger riktig (om lag 1,2 m per piksel her). */
export const BRENNING_ZOOM = 16;
/** Område rundt plassen (piksler på BRENNING_ZOOM, om lag 160 m hver vei). */
const BRENNING_RADIUS = 130;
/**
 * Land er lyst i Kartverkets kart (grønt, gult, beige eller hvitt), mens navn og tall i sjøen er
 * mørke: summen av RGB må være over LAND_LYSHET for at en piksel skal regnes som land.
 */
const LAND_LYSHET = 450;
/** Bølgelinjene starter så langt ute (piksler fra land, om lag 40 m) og ruller inn til stranden. */
const BØLGE_UTE = 34;
/**
 * Så mange bølgelinjer er underveis samtidig, og hvor lang tid (ms) én bruker inn til land. Rolig:
 * en ny linje hvert 6. sekund (eieren 2026-12-18: «mye saktere»).
 */
const BØLGER_SAMTIDIG = 2;
const BØLGE_PERIODE = 12000;
/** Bredden på en bølgelinje og på skummet ved stranden (piksler). */
const BØLGE_BREDDE = 1.6;
const SKUM_BREDDE = 4;
/** Dønningen bak hver bølgekam: mørkere blå, så linjene synes også der sjøen er nesten hvit i kartet. */
const DØNNING_AVSTAND = 3.2;
const DØNNING_BREDDE = 2.4;
const DØNNING_FARGE = [30, 100, 150];
/** Høyst så mange bilder i sekundet (sparer batteri; brenningen er rolig). */
const BRENNING_FPS = 15;
const NABOER = [[1, 0], [-1, 0], [0, 1], [0, -1]];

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
 * Avstand til land for hver sjøpiksel rundt `senter`, lest fra Kartverkets kart på BRENNING_ZOOM.
 * Bare den største sammenhengende vannflaten i området regnes med (sjøen), så tjern og bekker på land
 * ikke får brenning. Gir { bredde, avstand (Float32Array, Infinity for land), nv ([lng, lat] for
 * øvre venstre hjørne) } eller null når kartet ikke kan hentes.
 */
async function avstandTilLand(senter) {
	const z = BRENNING_ZOOM;
	const midt = tilPiksel(senter, z);
	const x0 = Math.round(midt.x) - BRENNING_RADIUS;
	const y0 = Math.round(midt.y) - BRENNING_RADIUS;
	const bredde = 2 * BRENNING_RADIUS + 1;
	const ruter = [];
	for (let ty = Math.floor(y0 / FLIS_PX); ty <= Math.floor((y0 + bredde) / FLIS_PX); ty++)
		for (let tx = Math.floor(x0 / FLIS_PX); tx <= Math.floor((x0 + bredde) / FLIS_PX); tx++) ruter.push({ tx, ty, løfte: hentKartPiksler(z, tx, ty) });
	const data = new Map();
	for (const r of ruter) {
		const d = await r.løfte;
		if (!d) return null;
		data.set(`${r.tx}/${r.ty}`, d);
	}
	// 1 = vann, 0 = land (lyst), 2 = annet (tekst, streker): regnes som vann, men ikke som strand
	const type = new Uint8Array(bredde * bredde);
	for (let y = 0; y < bredde; y++)
		for (let x = 0; x < bredde; x++) {
			const gx = x0 + x;
			const gy = y0 + y;
			const tx = Math.floor(gx / FLIS_PX);
			const ty = Math.floor(gy / FLIS_PX);
			const d = data.get(`${tx}/${ty}`);
			const i = ((gy - ty * FLIS_PX) * FLIS_PX + (gx - tx * FLIS_PX)) * 4;
			const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
			type[y * bredde + x] = erVannPiksel(r, g, b, false) ? 1 : r + g + b > LAND_LYSHET ? 0 : 2;
		}
	// Største sammenhengende vannflate (vann og tekst i sjøen)
	const del = new Int32Array(bredde * bredde).fill(-1);
	let størst = -1;
	let størstAntall = 0;
	for (let start = 0, nr = 0; start < type.length; start++) {
		if (!type[start] || del[start] >= 0) continue;
		const kø = [start];
		del[start] = nr;
		for (let k = 0; k < kø.length; k++) {
			const i = kø[k];
			const x = i % bredde;
			const y = (i - x) / bredde;
			for (const [dx, dy] of NABOER) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= bredde || ny >= bredde) continue;
				const j = ny * bredde + nx;
				if (!type[j] || del[j] >= 0) continue;
				del[j] = nr;
				kø.push(j);
			}
		}
		if (kø.length > størstAntall) {
			størstAntall = kø.length;
			størst = nr;
		}
		nr++;
	}
	// Avstand til land med to gjennomganger (avfasing, rett 1 og skrått √2), så bølgelinjene blir runde
	// og ikke kantete; alt utenom sjøen er «land»
	const avstand = new Float32Array(bredde * bredde).fill(Infinity);
	for (let i = 0; i < type.length; i++) if (del[i] !== størst) avstand[i] = 0;
	const forover = [[-1, 0, 1], [-1, -1, Math.SQRT2], [0, -1, 1], [1, -1, Math.SQRT2]];
	const bakover = [[1, 0, 1], [1, 1, Math.SQRT2], [0, 1, 1], [-1, 1, Math.SQRT2]];
	const gå = (naboer, y, x) => {
		const i = y * bredde + x;
		for (const [dx, dy, kost] of naboer) {
			const nx = x + dx;
			const ny = y + dy;
			if (nx < 0 || ny < 0 || nx >= bredde || ny >= bredde) continue;
			const d = avstand[ny * bredde + nx] + kost;
			if (d < avstand[i]) avstand[i] = d;
		}
	};
	for (let y = 0; y < bredde; y++) for (let x = 0; x < bredde; x++) gå(forover, y, x);
	for (let y = bredde - 1; y >= 0; y--) for (let x = bredde - 1; x >= 0; x--) gå(bakover, y, x);
	for (let i = 0; i < type.length; i++) if (del[i] !== størst) avstand[i] = Infinity;
	return { bredde, avstand, nv: fraPiksel(x0, y0, z) };
}

/**
 * Brenning ved en sjøfiskeplass: bølgelinjer som følger kysten, ruller inn mot land én etter én og
 * blir til en lys skumkant der de når stranden. Tegnes i et lerret (canvas) med én piksel per
 * kartpiksel på BRENNING_ZOOM; kartet viser det skalert. Gir { lerret, nv, start, stopp } eller null
 * (uten nett, eller ingen sjø i nærheten).
 */
export async function lagBrenning(senter) {
	const felt = await avstandTilLand(senter);
	if (!felt) return null;
	const { bredde, avstand, nv } = felt;
	// Bare pikslene nær land tegnes
	const nær = [];
	for (let i = 0; i < avstand.length; i++) if (avstand[i] > 0 && avstand[i] <= BØLGE_UTE) nær.push(i);
	if (!nær.length) return null;
	const lerret = document.createElement("canvas");
	lerret.width = lerret.height = bredde;
	const ctx = lerret.getContext("2d");
	const bilde = ctx.createImageData(bredde, bredde);
	const px = bilde.data;
	let ramme = null;
	let sist = 0;
	const tegn = (t) => {
		ramme = requestAnimationFrame(tegn);
		if (t - sist < 1000 / BRENNING_FPS) return;
		sist = t;
		const fase = (t % BØLGE_PERIODE) / BØLGE_PERIODE;
		// Bølgelinjene: avstanden fra land der hver linje er nå (fra BØLGE_UTE inn mot 0)
		const linjer = Array.from({ length: BØLGER_SAMTIDIG }, (_, k) => BØLGE_UTE * (1 - ((fase + k / BØLGER_SAMTIDIG) % 1)));
		// Skummet blusser opp når en linje når land, og legger seg igjen
		const nærmeste = Math.min(...linjer);
		const skum = 0.35 + 0.6 * Math.max(0, 1 - nærmeste / 6);
		for (const i of nær) {
			const d = avstand[i];
			let hvit = d <= SKUM_BREDDE ? skum * (1 - (d - 1) / (SKUM_BREDDE + 1)) : 0;
			let mørk = 0;
			for (const c of linjer) {
				// Linjene blir tydeligere jo nærmere land de kommer
				const styrke = 0.3 + 0.6 * (1 - c / BØLGE_UTE);
				const kam = (d - c) / BØLGE_BREDDE;
				const dønning = (d - c - DØNNING_AVSTAND) / DØNNING_BREDDE;
				hvit = Math.max(hvit, Math.exp(-kam * kam) * styrke);
				mørk = Math.max(mørk, Math.exp(-dønning * dønning) * styrke * 0.45);
			}
			const [r, g, b] = hvit >= mørk ? [255, 255, 255] : DØNNING_FARGE;
			px[i * 4] = r;
			px[i * 4 + 1] = g;
			px[i * 4 + 2] = b;
			px[i * 4 + 3] = Math.round(Math.max(hvit, mørk) * 245);
		}
		ctx.putImageData(bilde, 0, 0);
	};
	return {
		lerret,
		nv,
		start: () => (ramme ??= requestAnimationFrame(tegn)),
		stopp: () => {
			cancelAnimationFrame(ramme);
			ramme = null;
		},
	};
}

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
