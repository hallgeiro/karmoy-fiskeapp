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
/** Gåturer (gatur.js) kan være lange: større enn dette på GANG_ZOOM_GROV gir GANG_ZOOM_GROVEST. */
const MAKS_SIDE_GROV_PX = 2400;
const GANG_ZOOM_GROVEST = 13;
/** Kant rundt start og mål (meter), så veien kan gå litt utenom. */
const KANT_M = 300;
/**
 * Kostnad per piksel, for gåturer (eieren 2026-12-18: «på stier») og for gåstykket fra veien til vannet
 * (eieren 2026-12-25: «ruten skal følge stier til vannet»): stier billigere enn vei, terreng og myr mye
 * tyngre, og Kartverkets merkede turstier (turer.json) billigst, så veien følger dem der de finnes.
 */
export const KOST_GÅTUR = { sti: 0.8, vei: 1.2, terreng: 2.6, myr: 3.6, merket: 0.6 };
/** Piksler i et stikart (kommunens turkart) med mer dekning enn dette regnes som sti. */
const STI_ALFA_MIN = 40;
/** Røde piksler med minst så mange røde naboer (av 8) er bred vei (riksvei), ellers sti. */
const BRED_VEI_NABOER = 6;
/** Tynne streker over vann (kraftledninger, tekst) er stengt: vann på begge sider innen så mange piksler. */
const TYNN_PX = 2;
/** Leter så langt (piksler) etter vann når midtpunktet av vannet ikke er vann i kartet. */
const MÅL_SØK_PX = 30;
/** Leter så langt (piksler) etter land når veien slutter i vann i kartet (demning, bro). */
const START_SØK_PX = 12;
/** Forenkling av linja (piksler). */
const FORENKLE_PX = 2;
/** En piksel på gangveien regnes som sti når det er sti eller vei så nær (piksler); stiene er stiplet. */
const STI_NÆR_PX = 2;
/** Veier er grå (RGB 110, lysere i kanten); kraftledninger har mest mørkere piksler enn dette. */
const VEI_GRÅ_MIN = 105;
/** En sammenhengende strek med minst så mange veigrå piksler er en vei det går an å kjøre på. */
const KJØREVEI_MIN_PX = 30;
/** Stistarter (stistarterVed): zoomnivå, hvor langt fra vannet det letes (meter), avstanden mellom dem og antallet. */
const STISTART_ZOOM = 14;
const STISTART_RADIUS_M = 2500;
const STISTART_AVSTAND_M = 400;
const MAKS_STISTARTER = 8;
/** Så stor del av veien fra vannet må gå på sti for at stedet regnes som starten på en sti. */
const STISTART_ANDEL = 0.7;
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
 * over vannet langs dem. Stier gjøres én piksel bredere, for de er stiplet. `merket` er en maske over
 * merkede turstier (tegnStier); de er billigst, men aldri over vann.
 */
export function lagKostkart(rgba, bredde, høyde, k = KOST_GÅTUR, merket = null) {
	const n = bredde * høyde;
	const vann = new Uint8Array(n);
	const kost = new Float32Array(n);
	const rød = Uint8Array.from({ length: n }, (_, p) => (erStiPiksel(rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]) ? 1 : 0));
	for (let p = 0; p < n; p++) {
		const [r, g, b] = [rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]];
		vann[p] = erVannPiksel(r, g, b, false) ? 1 : 0;
		if (rød[p]) {
			// Riksveier er brede røde bånd; stiene er tynne, stiplede streker
			const x = p % bredde;
			let naboer = 0;
			for (const d of [-bredde - 1, -bredde, -bredde + 1, -1, 1, bredde - 1, bredde, bredde + 1]) {
				const q = p + d;
				if (q >= 0 && q < n && Math.abs((q % bredde) - x) <= 1 && rød[q]) naboer++;
			}
			kost[p] = naboer >= BRED_VEI_NABOER ? k.vei : k.sti;
		} else kost[p] = erVeiPiksel(r, g, b) ? k.vei : erMyrPiksel(r, g, b) ? k.myr : k.terreng;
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
	const sti = rød;
	for (let y = 0; y < høyde; y++) {
		for (let x = 0; x < bredde; x++) {
			const p = y * bredde + x;
			if (sti[p] || (x > 0 && sti[p - 1]) || (x < bredde - 1 && sti[p + 1]) || (y > 0 && sti[p - bredde]) || (y < høyde - 1 && sti[p + bredde])) kost[p] = Math.min(kost[p], k.sti);
		}
	}
	if (merket) for (let p = 0; p < n; p++) if (merket[p] && !hindring[p]) kost[p] = Math.min(kost[p], k.merket);
	return { hindring, kost };
}

/** Hvor stor del (0–1) av gangveien `vei` ({ x, y } per piksel) som går på en sti eller vei i kartet. */
export function stiAndel(vei, { kost }, bredde, høyde, k = KOST_GÅTUR) {
	const grense = Math.fround(Math.max(k.sti, k.vei, k.merket));
	const nærSti = ({ x, y }) => {
		for (let yy = Math.max(0, y - STI_NÆR_PX); yy <= Math.min(høyde - 1, y + STI_NÆR_PX); yy++) {
			for (let xx = Math.max(0, x - STI_NÆR_PX); xx <= Math.min(bredde - 1, x + STI_NÆR_PX); xx++) if (kost[yy * bredde + xx] <= grense) return true;
		}
		return false;
	};
	return vei.filter(nærSti).length / vei.length;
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

/** Første piksel på land langs linja fra `fra` mot `mot` ({ x, y }); -1 når det ikke finnes. */
function landMot(hindring, bredde, høyde, fra, mot) {
	const steg = Math.ceil(Math.hypot(mot.x - fra.x, mot.y - fra.y));
	for (let i = 0; i <= steg; i++) {
		const x = Math.round(fra.x + ((mot.x - fra.x) * i) / (steg || 1));
		const y = Math.round(fra.y + ((mot.y - fra.y) * i) / (steg || 1));
		if (x >= 0 && y >= 0 && x < bredde && y < høyde && !hindring[y * bredde + x]) return y * bredde + x;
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
 * Korteste gangvei i et kartbilde fra
 * `start` til land ved vannet som `mål` ligger i, begge { x, y } i piksler. Med `tilPunkt` er målet
 * selve punktet `mål` (nærmeste land), som for en sjøfiskeplass på land ved sjøen. Gir pikslene langs
 * veien fra start til målet, eller null når det ikke kan nås (eller start er i vann).
 */
export function finnGangvei(rgba, bredde, høyde, start, mål, { tilPunkt = false, kostkart = lagKostkart(rgba, bredde, høyde) } = {}) {
	const { hindring, kost } = kostkart;
	// Veien slutter ofte på en demning eller langs vannet; start da på nærmeste land
	// Starter du i et vann (et vann du har vært innom), går veien ut på land i retning målet
	const s = nærmesteLand(hindring, bredde, høyde, start.x, start.y) >= 0 ? nærmesteLand(hindring, bredde, høyde, start.x, start.y) : landMot(hindring, bredde, høyde, start, mål);
	if (s < 0) return null;
	const punkt = tilPunkt ? nærmesteLand(hindring, bredde, høyde, mål.x, mål.y) : -1;
	if (tilPunkt && punkt < 0) return null;
	const vannet = tilPunkt ? null : målvann(hindring, bredde, høyde, mål.x, mål.y);
	if (!tilPunkt && !vannet) return null;
	const ved = (p) => (tilPunkt ? p === punkt : vedVann(vannet, bredde, p));
	let slutt = -1;
	const forrige = spre(kostkart, bredde, høyde, [s], (p) => {
		if (!ved(p)) return true;
		slutt = p;
		return null;
	});
	return slutt < 0 ? null : sporTilbake(forrige, slutt, bredde).reverse();
}

/** Om pikselen `p` har en nabo (opp, ned, til siden) i masken `vannet`. */
function vedVann(vannet, bredde, p) {
	const x = p % bredde;
	return !!((x > 0 && vannet[p - 1]) || (x < bredde - 1 && vannet[p + 1]) || vannet[p - bredde] || vannet[p + bredde]);
}

/** Pikslene ({ x, y }) fra `p` tilbake til starten etter `forrige` fra spre(). */
function sporTilbake(forrige, p, bredde) {
	const ut = [];
	for (let q = p; q >= 0; q = forrige[q]) ut.push({ x: q % bredde, y: Math.floor(q / bredde) });
	return ut;
}

/**
 * Billigste vei (Dijkstra, åtte retninger uten å skjære hjørner mot vann) fra pikslene `starter` og utover.
 * `besøk(p, forrige)` kalles for hver piksel, de billigste først: true går videre derfra, false stopper bare
 * der, og null avslutter. Gir `forrige`: pikselen veien kom fra (-1 for startene).
 */
function spre({ hindring, kost }, bredde, høyde, starter, besøk) {
	const avstand = new Float64Array(bredde * høyde).fill(Infinity);
	const forrige = new Int32Array(bredde * høyde).fill(-1);
	const haug = new Haug();
	for (const s of starter) {
		avstand[s] = 0;
		haug.legg(0, s);
	}
	while (!haug.tom) {
		const [d, p] = haug.ta();
		if (d > avstand[p]) continue;
		const videre = besøk(p, forrige);
		if (videre === null) return forrige;
		if (!videre) continue;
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
	return forrige;
}

/**
 * Maske over kjørbare veier: sammenhengende grå streker (gårds- og boligveier) og brede røde bånd
 * (fylkesveier). Traktorveier er stiplet i kartet og blir korte biter, og kraftledninger har nesten ikke
 * den grå veifargen; begge faller utenom.
 */
export function kjørevei(rgba, bredde, høyde) {
	const n = bredde * høyde;
	const strek = Uint8Array.from({ length: n }, (_, p) => (erVeiPiksel(rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]) ? 1 : 0));
	const maske = new Uint8Array(n);
	const sett = new Uint8Array(n);
	for (let start = 0; start < n; start++) {
		if (!strek[start] || sett[start]) continue;
		const biten = [start];
		sett[start] = 1;
		let veifarge = 0;
		for (let i = 0; i < biten.length; i++) {
			const p = biten[i];
			if (rgba[p * 4] >= VEI_GRÅ_MIN) veifarge++;
			const x = p % bredde;
			for (let dy = -bredde; dy <= bredde; dy += bredde) {
				for (let dx = -1; dx <= 1; dx++) {
					const q = p + dy + dx;
					if (q < 0 || q >= n || x + dx < 0 || x + dx >= bredde || !strek[q] || sett[q]) continue;
					sett[q] = 1;
					biten.push(q);
				}
			}
		}
		if (veifarge >= KJØREVEI_MIN_PX && veifarge > biten.length / 2) for (const p of biten) maske[p] = 1;
	}
	return maske;
}

/**
 * Der stiene fra vannet `mål` ({ x, y }) ligger i, møter en vei det går an å kjøre på: pikslene { x, y },
 * de nærmeste vannet (langs stien) først, minst `avstandPx` fra hverandre og høyst `maks`.
 */
export function finnStistarter(rgba, bredde, høyde, mål, { kostkart = lagKostkart(rgba, bredde, høyde), avstandPx, maks }) {
	const { hindring } = kostkart;
	const vannet = målvann(hindring, bredde, høyde, mål.x, mål.y);
	if (!vannet) return [];
	const bredden = [];
	for (let p = 0; p < vannet.length; p++) if (!hindring[p] && vedVann(vannet, bredde, p)) bredden.push(p);
	const vei = kjørevei(rgba, bredde, høyde);
	const ut = [];
	spre(kostkart, bredde, høyde, bredden, (p, forrige) => {
		if (!vei[p]) return true;
		const her = { x: p % bredde, y: Math.floor(p / bredde) };
		if (ut.some((s) => Math.hypot(s.x - her.x, s.y - her.y) < avstandPx)) return false;
		if (stiAndel(sporTilbake(forrige, p, bredde), kostkart, bredde, høyde) >= STISTART_ANDEL) ut.push(her);
		return ut.length < maks ? false : null;
	});
	return ut;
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

/**
 * Maske over kartbildet der linjene `stier` ([[lng, lat], …]) går, tre piksler brede. `tilPx` gjør et
 * punkt om til { x, y } i bildet.
 */
function tegnStier(stier, bredde, høyde, tilPx) {
	const maske = new Uint8Array(bredde * høyde);
	const sett = (x, y) => {
		for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
			const [xx, yy] = [x + dx, y + dy];
			if (xx >= 0 && yy >= 0 && xx < bredde && yy < høyde) maske[yy * bredde + xx] = 1;
		}
	};
	for (const linje of stier) {
		for (let i = 1; i < linje.length; i++) {
			const a = tilPx(linje[i - 1]);
			const b = tilPx(linje[i]);
			const steg = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
			if ((a.x < -steg && b.x < -steg) || (a.y < -steg && b.y < -steg) || (a.x > bredde + steg && b.x > bredde + steg) || (a.y > høyde + steg && b.y > høyde + steg)) continue;
			for (let s = 0; s <= steg; s++) sett(Math.round(a.x + ((b.x - a.x) * s) / steg), Math.round(a.y + ((b.y - a.y) * s) / steg));
		}
	}
	return maske;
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
 * Kartbildet (Kartverket) som dekker verdenspikslene fra `min` til `maks` på zoom z, med merkede turstier
 * `stier` ([[lng, lat], …]) og stikartet `stiFliser` som maske. `lokal` gjør verdenspiksler om til piksler i
 * bildet og `punkt` piksler til [lng, lat]. Null når en kartrute mangler.
 */
async function hentUtsnitt(z, min, maks, { stier, stiFliser }) {
	const [x0, x1] = [Math.floor(min.x / FLIS_PX), Math.floor(maks.x / FLIS_PX)];
	const [y0, y1] = [Math.floor(min.y / FLIS_PX), Math.floor(maks.y / FLIS_PX)];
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
	const merket = stier ? tegnStier(stier, bredde, høyde, (p) => lokal(verdenPx(p, z))) : null;
	// Stier fra et kartlag med bare stiene (kommunens turkart): alle synlige piksler er sti
	if (merket && stiFliser) {
		const stiData = await Promise.all(ruter.map(({ tx, ty }) => hentKartPiksler(z, tx, ty, stiFliser)));
		ruter.forEach(({ tx, ty }, i) => {
			const d = stiData[i];
			if (!d) return; // uten kommunens kart: bare Kartverkets kart og turstier
			const ox = (tx - x0) * FLIS_PX;
			const oy = (ty - y0) * FLIS_PX;
			for (let p = 0; p < FLIS_PX * FLIS_PX; p++) if (d[p * 4 + 3] > STI_ALFA_MIN) merket[(oy + Math.floor(p / FLIS_PX)) * bredde + ox + (p % FLIS_PX)] = 1;
		});
	}
	const punkt = (p) => lengdeBredde({ x: p.x + x0 * FLIS_PX, y: p.y + y0 * FLIS_PX }, z);
	return { rgba, bredde, høyde, merket, lokal, punkt };
}

/**
 * Stedene [lng, lat] der stiene fra vannet som `vann` ([lng, lat]) ligger i, møter kjørbar vei. Brukes som
 * mål for bilveien, så turen starter der stien gjør det (eieren 2026-12-25: to stier fra Åkrehamn til
 * Vaulen, der den sørlige begynner i Myrdalvegen). Tom liste uten kart eller stier.
 */
export async function stistarterVed(vann, { stier = [], stiFliser = null } = {}) {
	const midt = verdenPx(vann, STISTART_ZOOM);
	const mpp = meterPerPx(STISTART_ZOOM, vann[1]);
	const r = STISTART_RADIUS_M / mpp;
	const utsnitt = await hentUtsnitt(STISTART_ZOOM, { x: midt.x - r, y: midt.y - r }, { x: midt.x + r, y: midt.y + r }, { stier, stiFliser });
	if (!utsnitt) return [];
	const { rgba, bredde, høyde, merket, lokal, punkt } = utsnitt;
	const kostkart = lagKostkart(rgba, bredde, høyde, KOST_GÅTUR, merket);
	return finnStistarter(rgba, bredde, høyde, lokal(midt), { kostkart, avstandPx: STISTART_AVSTAND_M / mpp, maks: MAKS_STISTARTER }).map(punkt);
}

/**
 * Gangvei mellom to punkter [lng, lat] i Kartverkets kart, for gåturer og veien til et vann (gatur.js). Med `tilVann`
 * er målet land ved vannet som `til` ligger i; ellers selve punktet. Ligger `fra` i et vann, går
 * veien ut på land mot målet. Lange strekninger regnes på et grovere zoomnivå. Gir
 * { linje, km, stiAndel } (stiAndel: hvor stor del som går på sti eller vei i kartet, 0–1), eller null når
 * kartet mangler eller målet ikke kan nås.
 */
export async function gangveiMellom(fra, til, { tilVann = false, kostnader = KOST_GÅTUR, stier = null, stiFliser = null } = {}) {
	const vann = til;
	const tilPunkt = !tilVann;
	const lat = (fra[1] + vann[1]) / 2;
	const side = (zz) => {
		const a = verdenPx(fra, zz);
		const b = verdenPx(vann, zz);
		return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) + (2 * KANT_M) / meterPerPx(zz, lat);
	};
	let z = GANG_ZOOM;
	if (side(z) > MAKS_SIDE_PX) z = GANG_ZOOM_GROV;
	if (side(z) > MAKS_SIDE_GROV_PX) z = GANG_ZOOM_GROVEST;
	const a = verdenPx(fra, z);
	const b = verdenPx(vann, z);
	const kant = KANT_M / meterPerPx(z, lat);
	const utsnitt = await hentUtsnitt(z, { x: Math.min(a.x, b.x) - kant, y: Math.min(a.y, b.y) - kant }, { x: Math.max(a.x, b.x) + kant, y: Math.max(a.y, b.y) + kant }, { stier, stiFliser });
	if (!utsnitt) return null;
	const { rgba, bredde, høyde, merket, lokal, punkt } = utsnitt;
	const kostkart = lagKostkart(rgba, bredde, høyde, kostnader, merket);
	const vei = finnGangvei(rgba, bredde, høyde, lokal(a), lokal(b), { tilPunkt, kostkart });
	if (!vei) return null;
	const linje = forenkle(vei).map(punkt);
	// Startpunktet selv, når veien begynner like ved (ikke midt i et vann man har vært innom)
	const start = lokal(a);
	if (Math.hypot(vei[0].x - start.x, vei[0].y - start.y) <= START_SØK_PX) linje[0] = fra;
	if (tilPunkt) linje[linje.length - 1] = vann;
	let piksler = 0;
	for (let i = 1; i < vei.length; i++) piksler += Math.hypot(vei[i].x - vei[i - 1].x, vei[i].y - vei[i - 1].y);
	return { linje, km: (piksler * meterPerPx(z, lat)) / 1000, stiAndel: stiAndel(vei, kostkart, bredde, høyde, kostnader) };
}
