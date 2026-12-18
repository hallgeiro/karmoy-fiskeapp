// Gangvei fra der veien slutter til vannet, utenom annet vann, etter Kartverkets topografiske kart.
// Esri kjenner bare veier (gangmodusen deres stopper ved veien), så det siste stykket var en rett
// linje som kunne gå tvers over et annet vann (eieren 2026-12-18: til Tistreivatnet over Søre
// Brekkevatnet i stedet for over demningen). Her finnes korteste vei i kartbildet: vann er stengt,
// stier og veier er raskest, myr er tyngst. Det er et forslag ut fra kartet, ikke en merket sti.

import { erVannPiksel, hentKartPiksler } from "./vannkart.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
/** Zoomnivå i kartet; grovere når området blir stort (mindre å regne på). */
const GANG_ZOOM = 15;
const GANG_ZOOM_GROV = 14;
/** Større område (piksler på lengste side) enn dette på GANG_ZOOM gir GANG_ZOOM_GROV. */
const MAKS_SIDE_PX = 900;
/** Kant rundt start og mål (meter), så veien kan gå litt utenom. */
const KANT_M = 300;
/** Kostnad per piksel: sti og vei 1, terreng uten sti litt tyngre, myr tyngst. */
const KOST_STI = 1;
const KOST_TERRENG = 1.6;
const KOST_MYR = 2.2;
/** Tynne streker over vann (kraftledninger, tekst) er stengt: vann på begge sider innen så mange piksler. */
const TYNN_PX = 2;
/** Leter så langt (piksler) etter vann når midtpunktet av vannet ikke er vann i kartet. */
const MÅL_SØK_PX = 30;
/** Leter så langt (piksler) etter land når veien slutter i vann i kartet (demning, bro). */
const START_SØK_PX = 12;
/** Forenkling av linja (piksler). */
const FORENKLE_PX = 2;
const JORD_OMKRETS_M = 40075016.686;

// ---------- Ren logikk (testes i test/gangvei.spec.mjs) ----------

/** Rød sti i Kartverkets kart (ca. RGB 200, 40, 40). */
export function erStiPiksel(r, g, b) {
	return r >= 170 && g <= 70 && b <= 70;
}

/** Grå vei (ca. RGB 110, 110, 110). */
export function erVeiPiksel(r, g, b) {
	return Math.abs(r - g) < 12 && Math.abs(g - b) < 12 && r >= 60 && r <= 160;
}

/** Myr (lyseblå skravur, ca. RGB 154, 203, 231). */
function erMyrPiksel(r, g, b) {
	return Math.abs(r - 154) <= 8 && Math.abs(g - 203) <= 8 && Math.abs(b - 231) <= 8;
}

/**
 * Hindringer (vann) og kostnad per piksel for et kartbilde (RGBA, `bredde` × `høyde`). Smale streker
 * med vann på begge sider (kraftledning over vannet, bokstaver) regnes som vann, så veien ikke går
 * over vannet langs dem. Stier gjøres én piksel bredere, for de er stiplet.
 */
export function lagKostkart(rgba, bredde, høyde) {
	const n = bredde * høyde;
	const vann = new Uint8Array(n);
	const kost = new Float32Array(n);
	for (let p = 0; p < n; p++) {
		const [r, g, b] = [rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]];
		vann[p] = erVannPiksel(r, g, b, false) ? 1 : 0;
		kost[p] = erStiPiksel(r, g, b) || erVeiPiksel(r, g, b) ? KOST_STI : erMyrPiksel(r, g, b) ? KOST_MYR : KOST_TERRENG;
	}
	const hindring = Uint8Array.from(vann);
	const erVann = (x, y) => x >= 0 && y >= 0 && x < bredde && y < høyde && vann[y * bredde + x] === 1;
	for (let y = 0; y < høyde; y++) {
		for (let x = 0; x < bredde; x++) {
			const p = y * bredde + x;
			if (vann[p]) continue;
			for (let d = 1; d <= TYNN_PX && !hindring[p]; d++) {
				for (const [dx, dy] of [[d, 0], [0, d], [d, d], [d, -d]]) {
					if (erVann(x + dx, y + dy) && erVann(x - dx, y - dy)) {
						hindring[p] = 1;
						break;
					}
				}
			}
		}
	}
	// Stiplede stier: naboene til en sti-piksel er også sti
	const sti = Uint8Array.from({ length: n }, (_, p) => (erStiPiksel(rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]) ? 1 : 0));
	for (let y = 0; y < høyde; y++) {
		for (let x = 0; x < bredde; x++) {
			const p = y * bredde + x;
			if (sti[p] || (x > 0 && sti[p - 1]) || (x < bredde - 1 && sti[p + 1]) || (y > 0 && sti[p - bredde]) || (y < høyde - 1 && sti[p + bredde])) kost[p] = Math.min(kost[p], KOST_STI);
		}
	}
	return { hindring, kost };
}

/** Vannet som (x, y) ligger i (eller nærmeste vann innen MÅL_SØK_PX), som maske; null uten vann. */
function målvann(hindring, bredde, høyde, x, y) {
	let start = -1;
	for (let r = 0; r <= MÅL_SØK_PX && start < 0; r++) {
		for (let dy = -r; dy <= r && start < 0; dy++) {
			for (let dx = -r; dx <= r; dx++) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx >= 0 && ny >= 0 && nx < bredde && ny < høyde && hindring[ny * bredde + nx]) {
					start = ny * bredde + nx;
					break;
				}
			}
		}
	}
	if (start < 0) return null;
	const maske = new Uint8Array(bredde * høyde);
	const kø = [start];
	maske[start] = 1;
	while (kø.length) {
		const p = kø.pop();
		const px = p % bredde;
		for (const q of [px > 0 ? p - 1 : -1, px < bredde - 1 ? p + 1 : -1, p - bredde, p + bredde]) {
			if (q >= 0 && q < maske.length && !maske[q] && hindring[q]) {
				maske[q] = 1;
				kø.push(q);
			}
		}
	}
	return maske;
}

/** Nærmeste piksel som ikke er vann, innen START_SØK_PX fra (x, y); -1 når det ikke finnes. */
function nærmesteLand(hindring, bredde, høyde, x, y) {
	for (let r = 0; r <= START_SØK_PX; r++) {
		for (let dy = -r; dy <= r; dy++) {
			for (let dx = -r; dx <= r; dx++) {
				if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
				const nx = x + dx;
				const ny = y + dy;
				if (nx >= 0 && ny >= 0 && nx < bredde && ny < høyde && !hindring[ny * bredde + nx]) return ny * bredde + nx;
			}
		}
	}
	return -1;
}

/** Enkel binærhaug for (kostnad, piksel). */
class Haug {
	constructor() {
		this.k = [];
		this.p = [];
	}
	get tom() {
		return this.k.length === 0;
	}
	legg(k, p) {
		const { k: ks, p: ps } = this;
		let i = ks.length;
		ks.push(k);
		ps.push(p);
		while (i > 0) {
			const f = (i - 1) >> 1;
			if (ks[f] <= ks[i]) break;
			[ks[f], ks[i]] = [ks[i], ks[f]];
			[ps[f], ps[i]] = [ps[i], ps[f]];
			i = f;
		}
	}
	ta() {
		const { k: ks, p: ps } = this;
		const ut = [ks[0], ps[0]];
		const k = ks.pop();
		const p = ps.pop();
		if (ks.length) {
			ks[0] = k;
			ps[0] = p;
			let i = 0;
			for (;;) {
				const a = 2 * i + 1;
				const b = a + 1;
				let m = i;
				if (a < ks.length && ks[a] < ks[m]) m = a;
				if (b < ks.length && ks[b] < ks[m]) m = b;
				if (m === i) break;
				[ks[m], ks[i]] = [ks[i], ks[m]];
				[ps[m], ps[i]] = [ps[i], ps[m]];
				i = m;
			}
		}
		return ut;
	}
}

/**
 * Korteste gangvei (Dijkstra, åtte retninger uten å skjære hjørner mot vann) i et kartbilde fra
 * `start` til land ved vannet som `mål` ligger i, begge { x, y } i piksler. Med `tilPunkt` er målet
 * selve punktet `mål` (nærmeste land), som for en sjøfiskeplass på land ved sjøen. Gir pikslene langs
 * veien fra start til målet, eller null når det ikke kan nås (eller start er i vann).
 */
export function finnGangvei(rgba, bredde, høyde, start, mål, { tilPunkt = false } = {}) {
	const { hindring, kost } = lagKostkart(rgba, bredde, høyde);
	// Veien slutter ofte på en demning eller langs vannet; start da på nærmeste land
	const s = nærmesteLand(hindring, bredde, høyde, start.x, start.y);
	if (s < 0) return null;
	const punkt = tilPunkt ? nærmesteLand(hindring, bredde, høyde, mål.x, mål.y) : -1;
	if (tilPunkt && punkt < 0) return null;
	const vannet = tilPunkt ? null : målvann(hindring, bredde, høyde, mål.x, mål.y);
	if (!tilPunkt && !vannet) return null;
	const avstand = new Float64Array(bredde * høyde).fill(Infinity);
	const forrige = new Int32Array(bredde * høyde).fill(-1);
	const haug = new Haug();
	avstand[s] = 0;
	haug.legg(0, s);
	const ved = (p) => {
		if (tilPunkt) return p === punkt;
		const x = p % bredde;
		return (x > 0 && vannet[p - 1]) || (x < bredde - 1 && vannet[p + 1]) || vannet[p - bredde] || vannet[p + bredde];
	};
	while (!haug.tom) {
		const [d, p] = haug.ta();
		if (d > avstand[p]) continue;
		if (ved(p)) {
			const ut = [];
			for (let q = p; q >= 0; q = forrige[q]) ut.push({ x: q % bredde, y: Math.floor(q / bredde) });
			return ut.reverse();
		}
		const x = p % bredde;
		const y = (p - x) / bredde;
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				if (!dx && !dy) continue;
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= bredde || ny >= høyde) continue;
				const q = ny * bredde + nx;
				if (hindring[q]) continue;
				if (dx && dy && (hindring[y * bredde + nx] || hindring[ny * bredde + x])) continue;
				const nd = d + (dx && dy ? Math.SQRT2 : 1) * ((kost[p] + kost[q]) / 2);
				if (nd < avstand[q]) {
					avstand[q] = nd;
					forrige[q] = p;
					haug.legg(nd, q);
				}
			}
		}
	}
	return null;
}

/** Forenkler en linje av { x, y } (Douglas–Peucker) med toleranse `tol` piksler. */
export function forenkle(punkter, tol = FORENKLE_PX) {
	if (punkter.length < 3) return punkter;
	const [a, b] = [punkter[0], punkter[punkter.length - 1]];
	const lengde = Math.hypot(b.x - a.x, b.y - a.y) || 1;
	let maks = 0;
	let i = 0;
	for (let k = 1; k < punkter.length - 1; k++) {
		const p = punkter[k];
		const d = Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / lengde;
		if (d > maks) {
			maks = d;
			i = k;
		}
	}
	if (maks <= tol) return [a, b];
	return [...forenkle(punkter.slice(0, i + 1), tol).slice(0, -1), ...forenkle(punkter.slice(i), tol)];
}

/** Verdenspiksel (flate Web Mercator-koordinater) for [lng, lat] på zoom z. */
function verdenPx([lng, lat], z) {
	const n = 2 ** z * FLIS_PX;
	const φ = (lat * Math.PI) / 180;
	return { x: ((lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2) * n };
}

/** [lng, lat] for en verdenspiksel på zoom z. */
function lengdeBredde({ x, y }, z) {
	const n = 2 ** z * FLIS_PX;
	return [(x / n) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI];
}

/** Meter per piksel på zoom z ved breddegraden lat. */
function meterPerPx(z, lat) {
	return (JORD_OMKRETS_M * Math.cos((lat * Math.PI) / 180)) / (2 ** z * FLIS_PX);
}

// ---------- Nettleser ----------

/**
 * Gangvei fra `fra` (der veien slutter) til vannet som `vann` ligger i, begge [lng, lat]. Gir
 * { linje, km } (linja som [lng, lat] fra `fra` til vannkanten), eller null når kartet mangler eller
 * vannet ikke kan nås. Med `tilPunkt` går veien til selve punktet `vann` (en sjøfiskeplass på land).
 * Henter kartrutene i området fra Kartverket (de samme som kartet viser).
 */
export async function gangveiTil(fra, vann, { tilPunkt = false } = {}) {
	const lat = (fra[1] + vann[1]) / 2;
	let z = GANG_ZOOM;
	const side = (zz) => {
		const a = verdenPx(fra, zz);
		const b = verdenPx(vann, zz);
		return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) + (2 * KANT_M) / meterPerPx(zz, lat);
	};
	if (side(z) > MAKS_SIDE_PX) z = GANG_ZOOM_GROV;
	const a = verdenPx(fra, z);
	const b = verdenPx(vann, z);
	const kant = KANT_M / meterPerPx(z, lat);
	const [x0, x1] = [Math.floor((Math.min(a.x, b.x) - kant) / FLIS_PX), Math.floor((Math.max(a.x, b.x) + kant) / FLIS_PX)];
	const [y0, y1] = [Math.floor((Math.min(a.y, b.y) - kant) / FLIS_PX), Math.floor((Math.max(a.y, b.y) + kant) / FLIS_PX)];
	const bredde = (x1 - x0 + 1) * FLIS_PX;
	const høyde = (y1 - y0 + 1) * FLIS_PX;
	const rgba = new Uint8ClampedArray(bredde * høyde * 4);
	const ruter = [];
	for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) ruter.push({ tx, ty });
	const data = await Promise.all(ruter.map(({ tx, ty }) => hentKartPiksler(z, tx, ty)));
	if (data.some((d) => !d)) return null;
	ruter.forEach(({ tx, ty }, i) => {
		const ox = (tx - x0) * FLIS_PX;
		const oy = (ty - y0) * FLIS_PX;
		for (let r = 0; r < FLIS_PX; r++) rgba.set(data[i].subarray(r * FLIS_PX * 4, (r + 1) * FLIS_PX * 4), ((oy + r) * bredde + ox) * 4);
	});
	const lokal = (p) => ({ x: Math.round(p.x - x0 * FLIS_PX), y: Math.round(p.y - y0 * FLIS_PX) });
	const vei = finnGangvei(rgba, bredde, høyde, lokal(a), lokal(b), { tilPunkt });
	if (!vei) return null;
	const linje = forenkle(vei).map((p) => lengdeBredde({ x: p.x + x0 * FLIS_PX, y: p.y + y0 * FLIS_PX }, z));
	linje[0] = fra;
	if (tilPunkt) linje[linje.length - 1] = vann;
	let piksler = 0;
	for (let i = 1; i < vei.length; i++) piksler += Math.hypot(vei[i].x - vei[i - 1].x, vei[i].y - vei[i - 1].y);
	return { linje, km: (piksler * meterPerPx(z, lat)) / 1000 };
}
