// Stilaget over flyfoto: de stiplede stiene (røde) og traktorveiene (grå) i Kartverkets topografiske kart, lest ut av kartbildet
// som et eget gjennomsiktig lag (eieren 2026-12-25: «burde være på et eget lag som kan legges opp på
// flyfotoene og brukes når ruter skal finnes og velges»). Samme kartbilder som kartet viser, så laget
// har nøyaktig de samme stiene, i alle kommunene. Brukes i kartet (Leaflet) og i 3D (MapLibre), og til
// å flytte punktene i «Lag egen tur» inn på nærmeste sti.

import { flismåte } from "./flismaate.js";
import { erVannPiksel, hentKartPiksler, rutePiksel } from "./vannkart.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
const STILAG_NØKKEL = "stilag";
/** Kartet tegner stiene fra dette nivået; lenger ute er laget tomt. */
export const STILAG_MIN_ZOOM = 12;
/** Finere enn dette hentes ikke egne kartruter i 3D; de samme rutene brukes til fargen på vannet (vannflate.js). */
export const STILAG_MAKS_ZOOM_3D = 16;

/** Rødfargen i kartet (ca. RGB 195, 30, 40): så mye mer rødt enn grønt og blått har en hel sti-piksel. */
const RØD_FULL = 125;
/** Mindre forskjell enn dette er bakke, høydekurver (brune) og hus. */
const RØD_MIN = 55;
/** Høydekurver og hus er brune: grønt og blått er ulike. I rødt er de nesten like. */
const BRUN_FORSKJELL = 34;
/** Traktorvei: grått (kanalene høyst så ulike), full dekning ved GRÅ_FULL og ingen ved GRÅ_LYS. */
const GRÅ_FORSKJELL = 30;
const GRÅ_FULL = 125;
const GRÅ_LYS = 200;
/** Den mørkeste pikselen i en strek i en traktorvei ligger mellom disse; tekst og kraftledninger er svartere. */
const GRÅ_SVART = 95;
const GRÅ_TYDELIG = 150;
/** Strekene i en traktorvei ligger så tett (piksler mellom midtpunktene), og minst så mange på rekke. */
const REKKE_AVSTAND = 14;
const REKKE_MIN = 4;
/** Dekning som regnes som en tydelig sti-piksel (0–1). */
const TYDELIG = 0.45;
/** Streken i en stiplet sti er høyst så lang (piksler, med litt å gå på der to stier møtes); veier er lengre. */
const BIT_MAKS_LENGDE = 24;
/** En strek har høyst så mye rødt per piksel lengde; veier og symboler har mer. */
const BIT_MAKS_TYKKELSE = 1.7;
/** Biter så korte er prikkene i en utydelig sti; de er like brede som lange. */
const PRIKK_LENGDE = 4;
/** Ser etter vann så langt (piksler) fra biten, og så stor del av det må være vann for at den er en ferjerute. */
const VANN_AVSTAND = 4;
const VANN_ANDEL = 0.7;

/** Lys gul strek med mørk kant: synes både på skog, lyng og svaberg, og er ulik turene (oransje) og veien (rosa). */
const STI_RGB = [255, 236, 130];
const KANT_RGB = [38, 22, 10];
const KANT_DEKNING = 0.75;
/** Streken er så bred (radius i piksler), og kanten går så langt utenfor. */
const STREK_RADIUS = 1;
const KANT_RADIUS = 2;

/** Søket etter nærmeste sti for et trykk gjøres på dette nivået, det samme som gangveien regnes på. */
const SNAPP_ZOOM = 15;

// ---------- Ren logikk (testes i test/stilag.spec.mjs) ----------

/** Hvor mye av en kartpiksel som er sti-rød, fra 0 (ingenting) til 1. */
export function stiDekning(r, g, b) {
	if (Math.abs(g - b) > BRUN_FORSKJELL) return 0;
	return Math.max(0, Math.min(1, (r - Math.max(g, b) - RØD_MIN) / (RØD_FULL - RØD_MIN)));
}

/**
 * Hvor mye av en kartpiksel som er grå traktorvei (ca. RGB 120, 120, 120), fra 0 til 1. Traktorveiene er
 * stiplet som stiene; vanlige veier er heltrukne og tas bort i finnStier.
 */
export function traktorveiDekning(r, g, b) {
	if (Math.max(r, g, b) - Math.min(r, g, b) > GRÅ_FORSKJELL) return 0;
	return Math.max(0, Math.min(1, (GRÅ_LYS - g) / (GRÅ_LYS - GRÅ_FULL)));
}

/**
 * Stiene og de stiplede traktorveiene i en kartrute (RGBA, 256 × 256) som dekning per piksel (0–1).
 * Riksveier, symboler (teltplass, verneområde) og ferjeruter er også røde, og veier og tekst er også grå.
 * En stiplet sti er korte, tynne biter på land, så biter som er lange, tykke eller omgitt av vann, tas bort.
 */
export function finnStier(kart) {
	const n = FLIS_PX * FLIS_PX;
	const rød = new Float32Array(n);
	const grå = new Float32Array(n);
	for (let p = 0; p < n; p++) {
		const [r, g, b] = [kart[p * 4], kart[p * 4 + 1], kart[p * 4 + 2]];
		rød[p] = stiDekning(r, g, b);
		grå[p] = traktorveiDekning(r, g, b);
	}
	const ut = new Float32Array(n);
	const behold = (biter, dekning) => {
		for (const p of biter.flat()) ut[p] = Math.max(ut[p], dekning[p]);
	};
	behold(finnBiter(rød).filter((bit) => erStiBit(bit, rød) && !erPåVann(bit, kart)), rød);
	const veiBiter = finnBiter(grå).filter((bit) => erStiBit(bit, grå) && erTraktorveiBit(bit, kart) && !erPåVann(bit, kart));
	behold(iRekke(veiBiter), grå);
	return ut;
}

/** De sammenhengende bitene (lister med piksler) der dekningen er over 0. */
function finnBiter(dekning) {
	const sett = new Uint8Array(dekning.length);
	const biter = [];
	for (let p = 0; p < dekning.length; p++) {
		if (!dekning[p] || sett[p]) continue;
		const bit = [p];
		sett[p] = 1;
		for (let i = 0; i < bit.length; i++) {
			for (const q of naboer(bit[i])) {
				if (!dekning[q] || sett[q]) continue;
				sett[q] = 1;
				bit.push(q);
			}
		}
		biter.push(bit);
	}
	return biter;
}

/** Om en grå bit har traktorveiens farge: minst én hel grå piksel og ingen svarte (tekst, kraftledning). */
function erTraktorveiBit(bit, kart) {
	let mørkest = 255;
	for (const p of bit) mørkest = Math.min(mørkest, kart[p * 4 + 1]);
	return mørkest >= GRÅ_SVART && mørkest <= GRÅ_TYDELIG;
}

/** Bitene som ligger på rekke med andre, som strekene i en stiplet linje; løse biter er tekst og symboler. */
function iRekke(biter) {
	const midt = biter.map((bit) => {
		let [x, y] = [0, 0];
		for (const p of bit) {
			x += p % FLIS_PX;
			y += Math.floor(p / FLIS_PX);
		}
		return { x: x / bit.length, y: y / bit.length };
	});
	const nær = midt.map((a, i) => midt.flatMap((b, k) => (k !== i && Math.hypot(a.x - b.x, a.y - b.y) <= REKKE_AVSTAND ? [k] : [])));
	const sett = new Set();
	return biter.filter((_, i) => {
		// Hele rekka biten hører til
		if (sett.has(i)) return true;
		const rekke = new Set([i]);
		for (const a of rekke) for (const b of nær[a]) rekke.add(b);
		if (rekke.size < REKKE_MIN) return false;
		for (const a of rekke) sett.add(a);
		return true;
	});
}

/** Om en sammenhengende bit (piksler) er en strek eller prikk i en stiplet sti. */
function erStiBit(bit, dekning) {
	let [x0, x1, y0, y1, mengde] = [FLIS_PX, 0, FLIS_PX, 0, 0];
	for (const p of bit) {
		const x = p % FLIS_PX;
		const y = (p - x) / FLIS_PX;
		[x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
		mengde += dekning[p];
	}
	const lengde = Math.max(x1 - x0, y1 - y0) + 1;
	return lengde <= BIT_MAKS_LENGDE && (lengde <= PRIKK_LENGDE || mengde / lengde <= BIT_MAKS_TYKKELSE);
}

/** Om det meste rundt biten er vann i kartet (ferjerute). */
function erPåVann(bit, kart) {
	let [vann, alle] = [0, 0];
	for (const p of bit) {
		const x = p % FLIS_PX;
		const y = (p - x) / FLIS_PX;
		for (const [dx, dy] of [[-VANN_AVSTAND, 0], [VANN_AVSTAND, 0], [0, -VANN_AVSTAND], [0, VANN_AVSTAND]]) {
			if (x + dx < 0 || x + dx >= FLIS_PX || y + dy < 0 || y + dy >= FLIS_PX) continue;
			const q = ((y + dy) * FLIS_PX + x + dx) * 4;
			alle++;
			if (erVannPiksel(kart[q], kart[q + 1], kart[q + 2], false)) vann++;
		}
	}
	return alle > 0 && vann / alle >= VANN_ANDEL;
}

/** Nabopikslene (opptil 8) til piksel `p` i ruta. */
function naboer(p) {
	const x = p % FLIS_PX;
	const y = (p - x) / FLIS_PX;
	const ut = [];
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			if ((dx || dy) && x + dx >= 0 && x + dx < FLIS_PX && y + dy >= 0 && y + dy < FLIS_PX) ut.push((y + dy) * FLIS_PX + x + dx);
		}
	}
	return ut;
}

/** Bildet av stiene (RGBA): lys strek med mørk kant, gjennomsiktig ellers. null når ruta er uten stier. */
export function stilagPiksler(dekning) {
	const strek = new Float32Array(dekning.length);
	const kant = new Float32Array(dekning.length);
	let noe = false;
	for (let p = 0; p < dekning.length; p++) {
		if (!dekning[p]) continue;
		noe = true;
		const x = p % FLIS_PX;
		const y = (p - x) / FLIS_PX;
		for (let dy = -KANT_RADIUS; dy <= KANT_RADIUS; dy++) {
			for (let dx = -KANT_RADIUS; dx <= KANT_RADIUS; dx++) {
				if (x + dx < 0 || x + dx >= FLIS_PX || y + dy < 0 || y + dy >= FLIS_PX) continue;
				const q = (y + dy) * FLIS_PX + x + dx;
				const avstand = Math.hypot(dx, dy);
				if (avstand <= STREK_RADIUS) strek[q] = Math.max(strek[q], dekning[p] * (avstand ? 0.6 : 1));
				if (avstand <= KANT_RADIUS) kant[q] = Math.max(kant[q], dekning[p] * KANT_DEKNING * (avstand > STREK_RADIUS ? 0.6 : 1));
			}
		}
	}
	if (!noe) return null;
	const ut = new Uint8ClampedArray(dekning.length * 4);
	for (let p = 0; p < dekning.length; p++) {
		const a = strek[p] + kant[p] * (1 - strek[p]);
		if (!a) continue;
		for (let k = 0; k < 3; k++) ut[p * 4 + k] = (STI_RGB[k] * strek[p] + KANT_RGB[k] * kant[p] * (1 - strek[p])) / a;
		ut[p * 4 + 3] = a * 255;
	}
	return ut;
}

/** Nærmeste piksel { x, y } til (x, y) der `erSti(x, y)` er sann, innen `maks` piksler; ellers null. */
export function nærmesteSti(erSti, x, y, maks) {
	let best = null;
	let bestAvstand = maks;
	const r = Math.ceil(maks);
	for (let dy = -r; dy <= r; dy++) {
		for (let dx = -r; dx <= r; dx++) {
			const avstand = Math.hypot(dx, dy);
			if (avstand > bestAvstand || (best && avstand === bestAvstand) || !erSti(x + dx, y + dy)) continue;
			best = { x: x + dx, y: y + dy };
			bestAvstand = avstand;
		}
	}
	return best;
}

// ---------- Valget (deles mellom kartet og 3D) ----------

/** Om stiene skal vises på flyfotoet. På til brukeren slår det av. */
export function visStilagValgt() {
	try {
		return localStorage.getItem(STILAG_NØKKEL) !== "av";
	} catch {
		return true;
	}
}

export function lagreVisStilag(på) {
	try {
		localStorage.setItem(STILAG_NØKKEL, på ? "på" : "av");
	} catch {
		/* valget gjelder da bare til siden lastes på nytt */
	}
}

// ---------- Nettleser ----------

/** Tegner stiene i kartrute z/x/y på et lerret; null uten stier eller når kartet ikke kan hentes. */
async function stiLerret(z, x, y) {
	const kart = await hentKartPiksler(z, x, y);
	const piksler = kart && stilagPiksler(finnStier(kart));
	if (!piksler) return null;
	const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
	lerret.getContext("2d", { willReadFrequently: true }).putImageData(new ImageData(piksler, FLIS_PX, FLIS_PX), 0, 0);
	return lerret;
}

/** Leaflet-laget med stiene, til å legge over flyfotoet. `L` er Leaflet. */
export function lagStilag(L, valg = {}) {
	const Lag = L.GridLayer.extend({
		createTile({ x, y, z }, ferdig) {
			const flis = document.createElement("canvas");
			flis.width = flis.height = FLIS_PX;
			flismåte.gjør("stiBilde", stiBilde, z, x, y).then(
				(bilde) => {
					if (bilde) flis.getContext("2d").drawImage(bilde, 0, 0);
					bilde?.close();
					ferdig(null, flis);
				},
				(feil) => ferdig(feil, flis),
			);
			return flis;
		},
	});
	return new Lag({ minZoom: STILAG_MIN_ZOOM, className: "stilag", ...valg });
}

/** Stiene i en kartrute som ImageBitmap, eller null uten stier. */
export async function stiBilde(z, x, y) {
	return (await stiLerret(z, x, y))?.transferToImageBitmap() ?? null;
}

/** Stiene i en kartrute som PNG, gjennomsiktig der det ikke er sti. */
export async function stiPng(z, x, y) {
	const lerret = (await stiLerret(z, x, y)) ?? new OffscreenCanvas(FLIS_PX, FLIS_PX);
	lerret.getContext("2d", { willReadFrequently: true }); // et lerret uten tegneflate kan ikke lagres som bilde
	return (await lerret.convertToBlob({ type: "image/png" })).arrayBuffer();
}

/** Kilden til stilaget i 3D (MapLibre-protokoll «<navn>://z/x/y»): PNG, gjennomsiktig der det ikke er sti. */
export async function hentStiflis(params) {
	const [z, x, y] = params.url.split("://")[1].split("/").map(Number);
	return { data: await flismåte.gjør("stiPng", stiPng, z, x, y) };
}

/**
 * Nærmeste sti i kartet til punktet { lng, lat }, innen `maksM` meter: { lng, lat } på stien, eller null
 * når det ikke er noen sti så nær eller kartet ikke kan hentes.
 */
export async function stiVed({ lng, lat }, maksM) {
	const { x, y, px, py } = rutePiksel(lng, lat, SNAPP_ZOOM);
	const verden = 2 ** SNAPP_ZOOM * FLIS_PX;
	const meterPerPx = (40075016.686 * Math.cos((lat * Math.PI) / 180)) / verden;
	const maks = maksM / meterPerPx;
	const [vx, vy] = [Math.floor(x * FLIS_PX + px), Math.floor(y * FLIS_PX + py)];
	const flis = (v) => Math.floor(v / FLIS_PX);
	const ruter = new Map();
	const hent = [];
	for (let ty = flis(vy - maks); ty <= flis(vy + maks); ty++) {
		for (let tx = flis(vx - maks); tx <= flis(vx + maks); tx++) {
			hent.push(hentKartPiksler(SNAPP_ZOOM, tx, ty).then((kart) => kart && ruter.set(`${tx}/${ty}`, finnStier(kart))));
		}
	}
	await Promise.all(hent);
	const erSti = (gx, gy) => {
		const [tx, ty] = [flis(gx), flis(gy)];
		return (ruter.get(`${tx}/${ty}`)?.[(gy - ty * FLIS_PX) * FLIS_PX + gx - tx * FLIS_PX] ?? 0) >= TYDELIG;
	};
	const treff = nærmesteSti(erSti, vx, vy, maks);
	if (!treff) return null;
	return {
		lng: ((treff.x + 0.5) / verden) * 360 - 180,
		lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * (treff.y + 0.5)) / verden))) * 180) / Math.PI,
	};
}
