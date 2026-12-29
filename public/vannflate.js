// Vannflata i 3D: flyfotoet viser sjø og innsjøer nesten svarte (eieren 2026-12-22: «i dag er det
// sort fra flyfoto»). Her får vannet farge før kartet tegner bildet: blått som lyser opp det mørke
// vannet uten å dekke det flyfotoet faktisk viser (grunner, skjær, båter og skum er lysere enn fargen
// og står igjen), lysere og grønnere inn mot land, og små bølger og vindstriper som ligger fast i
// terrenget. Hvor vannet er, kommer fra Kartverkets topografiske kart (vannkart.js), som for
// nattlyset. Alt lages i bildet, så kartet har ikke mer å tegne enn før, og ingenting beveger seg.
import { erVannFarge, erVannPiksel, hentKartPiksler } from "./vannkart.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
/**
 * Vannet leses fra kartet på høyst dette nivået (fargene der er sjekket i vannkart.js); finere
 * flyfoto bruker utsnittet av kartruta over seg.
 */
export const MASKE_MAKS_ZOOM = 16;
/** Fargen ute på vannet og inne ved land (RGB). */
const DYP_FARGE = [12, 42, 74];
const GRUNN_FARGE = [30, 86, 104];
/** Så langt fra land (meter) er fargen blitt helt «dyp». */
const GRUNT_BELTE_M = 45;
/** Meter per piksel ved ekvator på zoom 0 (Web Mercator, 256 px). */
const M_PER_PX_Z0 = 156543.03392;
/** Kanten mot land tones over så mange piksler, så flyfoto og kart ikke trenger å treffe helt. */
const KANT_PX = 1.5;
/** Hvor sterkt fargen legges på (0–1). */
const STYRKE = 0.92;
/**
 * Bølgemønstrene: `zoom` er nivået der mønsteret fyller én kartrute (17: ca. 150 m, 14: ca. 1,2 km
 * på Haugalandet), så det ligger fast i terrenget på alle nivåer. `lys` og `mørk` er styrken på
 * bølgetopper og bølgedaler. Det grove gir vindstriper og rolige flak, det fine små krusninger.
 */
const BØLGER = [
	{ zoom: 18, frø: 5, antall: 22, tall: [4, 18], spredning: 1, lys: 0.1, mørk: 0.12 },
	{ zoom: 16, frø: 11, antall: 22, tall: [4, 18], spredning: 1, lys: 0.1, mørk: 0.12 },
	{ zoom: 14, frø: 23, antall: 12, tall: [2, 7], spredning: 1.4, lys: 0.05, mørk: 0.16 },
];
/**
 * Bokstaver og dybdetall som står skrevet i vannet i kartet, er hull i vannet. Hull som er smalere
 * enn omtrent det dobbelte av dette (piksler), tettes der kartet har skrift eller strek.
 */
const TETT_PX = 8;
/** Vannet utvides så mye (piksler), så den mørke stripa langs land i flyfotoet også får farge. */
const UTVID_PX = 1;
/** Fargen på bølgetoppene og i bølgedalene (RGB). */
const TOPP_FARGE = [235, 245, 255];
const DAL_FARGE = [4, 18, 36];
/** Bølgene kommer fra vest-sørvest (grader fra x-aksen i bildet), den vanligste vinden på Haugalandet. */
const BØLGE_RETNING = 20;
/** Et mønster som ville blitt mindre enn dette på skjermen (piksler per gjentakelse), tegnes ikke. */
const MØNSTER_MIN_PX = 48;
/** JPEG-kvaliteten på det ferdige bildet. */
const BILDE_KVALITET = 0.9;
/** Så mange ferdige vannlag (ett per kartrute) huskes; finere flyfoto over samme rute deler dem. */
const HUSK_VANNLAG = 60;

// ---------- Ren logikk (testes i test/vannflate.spec.mjs) ----------

/** Tilfeldige tall som blir like hver gang, fra et frø (samme som regnmønsteret i 3d-lys.js). */
function tilfeldig(frø) {
	let t = frø >>> 0;
	return () => {
		t = (t + 0x6d2b79f5) >>> 0;
		let x = Math.imul(t ^ (t >>> 15), 1 | t);
		x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
		return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Gjennomsnittet rundt hver piksel (rute med side 2·radius + 1), regnet rad for rad og så kolonne
 * for kolonne. Utenfor bildet gjelder kantpikselen, så et vann som fortsetter i naboruta, ikke får
 * en «strand» langs kanten.
 * @param {Float32Array} verdier bredde × bredde verdier
 */
export function jevnUt(verdier, bredde, radius) {
	const r = Math.max(0, Math.round(radius));
	if (r === 0) return verdier;
	const ut = new Float32Array(verdier.length);
	const mellom = new Float32Array(verdier.length);
	// Plassen i linja for hvert steg fra −r−1 til bredde + r, klemt inn i bildet (regnet ut én gang)
	const klemt = new Int32Array(bredde + 2 * r + 2);
	for (let i = 0; i < klemt.length; i++) klemt[i] = Math.max(0, Math.min(bredde - 1, i - r - 1));
	const vindu = 2 * r + 1;
	for (const [fra, til, steg, linjeSteg] of [[verdier, mellom, 1, bredde], [mellom, ut, bredde, 1]]) {
		for (let linje = 0; linje < bredde; linje++) {
			const start = linje * linjeSteg;
			let sum = 0;
			for (let i = 1; i <= vindu; i++) sum += fra[start + klemt[i] * steg];
			for (let i = 0; i < bredde; i++) {
				til[start + i * steg] = sum / vindu;
				sum += fra[start + klemt[i + vindu + 1] * steg] - fra[start + klemt[i + 1] * steg];
			}
		}
	}
	return ut;
}

/**
 * Om en farge i Kartverkets kart er fjære som ligger tørr ved lavvann (grålig blågrønn, ca.
 * 214,231,231 på zoom 17 og 217,241,241 på zoom 15, sjekket ved Hemnes 2026-12-22). I flyfotoet
 * er den like mørk som sjøen utenfor.
 */
export function erFjæreFarge(r, g, b) {
	return r >= 205 && r <= 222 && g >= 226 && g <= 245 && Math.abs(g - b) <= 2 && g - r >= 12;
}

/** Mørkere enn dette (0–255) er en farge i kartet skrift, vei eller strek, ikke en flate med land. */
const SKRIFT_LYSHET = 185;
/** Så mye mer blått enn rødt har de blå strekene i sjøen (dybdekurver) og kanten rundt blå skrift. */
const BLÅLIG = 15;

/**
 * Om en piksel som ikke har vannfarge, likevel kan ligge i vann: skrift og tall (mørke), blå
 * streker og den lyse kanten rundt navn på vann. Land er lyse flater uten blåskjær.
 */
export function kanStåIVann(r, g, b) {
	return 0.3 * r + 0.59 * g + 0.11 * b < SKRIFT_LYSHET || b - r >= BLÅLIG || erVannPiksel(r, g, b, false);
}

/**
 * Vannet i en kartrute som 1 (vann) og 0 (land). Først flatene med vannfarge og fjæra, uten de
 * tynneste strekene (bekker og kanten rundt skrift som står på land). Så tettes hullene etter skrift
 * og tall som står i vannet: bare piksler som kan være skrift, og bare der det er vann på begge
 * sider innen TETT_PX. Til slutt flyttes kanten litt inn over land (UTVID_PX).
 * @param {Uint8ClampedArray} kartData kartruta som RGBA
 */
export function vannOmråde(kartData) {
	const antall = FLIS_PX * FLIS_PX;
	// Gjennomsnittet over en rute er over 0 når noe i ruta er vann, og 1 bare når alt er det
	const NOE = 0.001;
	const ALT = 0.999;
	const terskel = (verdier, grense) => {
		for (let p = 0; p < antall; p++) verdier[p] = verdier[p] > grense ? 1 : 0;
		return verdier;
	};
	const utvid = (verdier, radius) => terskel(jevnUt(verdier, FLIS_PX, radius), NOE);
	const krymp = (verdier, radius) => terskel(jevnUt(verdier, FLIS_PX, radius), ALT);
	const farget = new Float32Array(antall);
	for (let p = 0; p < antall; p++) {
		const [r, g, b] = [kartData[p * 4], kartData[p * 4 + 1], kartData[p * 4 + 2]];
		farget[p] = erVannFarge(r, g, b) || erFjæreFarge(r, g, b) ? 1 : 0;
	}
	const flater = utvid(krymp(farget, 1), 1);
	const omgitt = krymp(utvid(flater, TETT_PX), TETT_PX);
	const vann = new Float32Array(antall);
	for (let p = 0; p < antall; p++) vann[p] = flater[p] || (omgitt[p] && kanStåIVann(kartData[p * 4], kartData[p * 4 + 1], kartData[p * 4 + 2])) ? 1 : 0;
	// Det som står igjen av hull, er de lyse kantene på bokstavene
	return utvid(krymp(utvid(vann, 1), 1), UTVID_PX);
}

/** Hvor mange piksler det grunne beltet er bredt på zoom `z` ved breddegraden `lat`. */
export function grunnBeltePx(z, lat) {
	return GRUNT_BELTE_M / ((M_PER_PX_Z0 * Math.cos((lat * Math.PI) / 180)) / 2 ** z);
}

/**
 * Vannlaget for en kartrute som RGBA: gjennomsiktig over land, og over vann fargen som går fra
 * GRUNN_FARGE ved land til DYP_FARGE `beltePx` piksler ute. `vann` er vannet fra vannOmråde().
 */
export function vannlagPiksler(vann, beltePx) {
	const antall = FLIS_PX * FLIS_PX;
	const kant = jevnUt(vann, FLIS_PX, KANT_PX);
	// To runder gir en myk overgang; halve beltet i hver, så overgangen er ferdig beltePx ute
	const dyp = jevnUt(jevnUt(vann, FLIS_PX, beltePx / 2), FLIS_PX, beltePx / 2);
	const ut = new Uint8ClampedArray(antall * 4);
	for (let p = 0; p < antall; p++) {
		if (kant[p] === 0) continue;
		// Ved strandkanten er halvparten av naboene vann (0,5), ute på vannet alle (1)
		const t = Math.max(0, Math.min(1, (dyp[p] - 0.5) * 2));
		const myk = t * t * (3 - 2 * t);
		for (let k = 0; k < 3; k++) ut[p * 4 + k] = GRUNN_FARGE[k] + (DYP_FARGE[k] - GRUNN_FARGE[k]) * myk;
		ut[p * 4 + 3] = 255 * STYRKE * Math.min(1, kant[p] * 2);
	}
	return ut;
}

/**
 * Bølgehøydene −1 til 1 for et mønster på størrelse × størrelse piksler, som en sum av bølger med
 * hele antall bølgelengder over mønsteret. Derfor kan mønsteret gjentas uten skjøt. Retningene ligger
 * rundt BØLGE_RETNING, så toppene blir lange striper på tvers av vinden.
 */
export function bølgeHøyder({ frø, antall, tall: [minst, flest], spredning }, størrelse) {
	const r = tilfeldig(frø);
	const bølger = Array.from({ length: antall }, () => {
		const vinkel = (BØLGE_RETNING * Math.PI) / 180 + (r() - 0.5) * 2 * spredning;
		const lengde = minst + (flest - minst) * r();
		// Fasen i hele piksler, så sinus kan slås opp i en tabell i stedet for å regnes ut for hver piksel
		return { kx: Math.round(Math.cos(vinkel) * lengde), ky: Math.round(Math.sin(vinkel) * lengde), fase: Math.floor(r() * størrelse), vekt: 0.5 + r() };
	});
	const sumVekt = bølger.reduce((s, b) => s + b.vekt, 0);
	const sinus = Float32Array.from({ length: størrelse }, (_, i) => Math.sin((2 * Math.PI * i) / størrelse));
	// Summen av mange bølger holder seg rundt en tredjedel av det største mulige; skaleres opp og klippes
	const SKALA = 3;
	const høyder = new Float32Array(størrelse * størrelse);
	for (const b of bølger) {
		const vekt = (b.vekt / sumVekt) * SKALA;
		for (let y = 0; y < størrelse; y++) {
			const rad = b.ky * y + b.fase;
			for (let x = 0; x < størrelse; x++) høyder[y * størrelse + x] += vekt * sinus[(((b.kx * x + rad) % størrelse) + størrelse) % størrelse];
		}
	}
	return høyder.map((h) => Math.max(-1, Math.min(1, h)));
}

/** Bølgemønsteret som RGBA: hvite topper og mørkeblå daler, begge delvis gjennomsiktige. */
export function bølgePiksler(bølge, størrelse) {
	const høyder = bølgeHøyder(bølge, størrelse);
	const ut = new Uint8ClampedArray(størrelse * størrelse * 4);
	for (let p = 0; p < høyder.length; p++) {
		const h = høyder[p];
		const farge = h > 0 ? TOPP_FARGE : DAL_FARGE;
		for (let k = 0; k < 3; k++) ut[p * 4 + k] = farge[k];
		ut[p * 4 + 3] = 255 * (h > 0 ? bølge.lys : bølge.mørk) * h * h;
	}
	return ut;
}

/**
 * Utsnittet av kartruta på masken sitt nivå som flyfotoet z/x/y dekker: kartrutas z, x og y, og
 * utsnittets hjørne og side i piksler.
 */
export function maskeUtsnitt(z, x, y) {
	const d = Math.max(0, z - MASKE_MAKS_ZOOM);
	const side = FLIS_PX / 2 ** d;
	return { z: z - d, x: x >> d, y: y >> d, fraX: (x - ((x >> d) << d)) * side, fraY: (y - ((y >> d) << d)) * side, side };
}

// ---------- Nettleser ----------

/** Breddegraden midt i kartruta z/y (Web Mercator). */
const breddegrad = (z, y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / 2 ** z))) * 180) / Math.PI;

const somLerret = (piksler, størrelse) => {
	const lerret = new OffscreenCanvas(størrelse, størrelse);
	lerret.getContext("2d", { willReadFrequently: true }).putImageData(new ImageData(piksler, størrelse, størrelse), 0, 0);
	return lerret;
};

let mønstre = null;
/**
 * Bølgemønstrene som lerret, laget første gang de trengs. Ett om gangen med en pause mellom, så
 * siden ikke står stille mens alle regnes ut.
 */
function bølgeMønstre() {
	mønstre ??= (async () => {
		const ut = [];
		for (const bølge of BØLGER) {
			ut.push({ zoom: bølge.zoom, lerret: somLerret(bølgePiksler(bølge, FLIS_PX), FLIS_PX) });
			await new Promise((videre) => setTimeout(videre));
		}
		return ut;
	})();
	return mønstre;
}

/** Ferdige vannlag per kartrute: lerret, eller null når ruta er uten vann. */
const vannlag = new Map();
async function hentVannlag(z, x, y, kartUrlMal) {
	const nøkkel = `${z}/${x}/${y}`;
	if (vannlag.has(nøkkel)) return vannlag.get(nøkkel);
	const kart = await hentKartPiksler(z, x, y, kartUrlMal);
	// Uten kartet vet vi ikke hvor vannet er; det huskes ikke, så neste forsøk henter på nytt
	if (!kart) return null;
	const vann = vannOmråde(kart);
	const lag = vann.includes(1) ? somLerret(vannlagPiksler(vann, grunnBeltePx(z, breddegrad(z, y))), FLIS_PX) : null;
	vannlag.set(nøkkel, lag);
	if (vannlag.size > HUSK_VANNLAG) vannlag.delete(vannlag.keys().next().value);
	return lag;
}

/** Om utsnittet av vannlaget har noe vann i seg (ser på hver fjerde piksel). */
function utsnittHarVann(lag, { fraX, fraY, side }) {
	if (side === FLIS_PX) return true;
	const s = Math.max(1, Math.round(side));
	const data = lag.getContext("2d", { willReadFrequently: true }).getImageData(Math.round(fraX), Math.round(fraY), s, s).data;
	for (let p = 3; p < data.length; p += 16) if (data[p] > 0) return true;
	return false;
}

/**
 * Flyfotoet for flis z/x/y med farget vannflate. Bildet kommer urørt tilbake når flisa er uten vann,
 * når Kartverkets kart ikke kan hentes, eller når noe går galt underveis: heller mørkt vann enn
 * ingen flis.
 * @param {ArrayBuffer} foto flyfotoet som det kom fra kilden (JPEG)
 * @param {string} kartUrlMal Kartverkets topografiske kart med {z}, {x} og {y}
 * @returns {Promise<ArrayBuffer>}
 */
export async function medVannflate(foto, z, x, y, kartUrlMal) {
	try {
		const utsnitt = maskeUtsnitt(z, x, y);
		const lag = await hentVannlag(utsnitt.z, utsnitt.x, utsnitt.y, kartUrlMal);
		if (!lag || !utsnittHarVann(lag, utsnitt)) return foto;
		const bilde = await createImageBitmap(new Blob([foto]));
		const vann = new OffscreenCanvas(FLIS_PX, FLIS_PX);
		const v = vann.getContext("2d", { willReadFrequently: true });
		v.imageSmoothingQuality = "high";
		v.drawImage(lag, utsnitt.fraX, utsnitt.fraY, utsnitt.side, utsnitt.side, 0, 0, FLIS_PX, FLIS_PX);
		// Bølgene bare der det er vann («source-atop»), flyttet så mønsteret ligger fast i terrenget
		v.globalCompositeOperation = "source-atop";
		for (const { zoom, lerret } of await bølgeMønstre()) {
			const skala = 2 ** (z - zoom);
			const periode = FLIS_PX * skala;
			if (periode < MØNSTER_MIN_PX) continue;
			const mønster = v.createPattern(lerret, "repeat");
			mønster.setTransform(new DOMMatrix().translate(-((x * FLIS_PX) % periode), -((y * FLIS_PX) % periode)).scale(skala));
			v.fillStyle = mønster;
			v.fillRect(0, 0, FLIS_PX, FLIS_PX);
		}
		const { width: bredde, height: høyde } = bilde;
		const lerret = new OffscreenCanvas(bredde, høyde);
		const ctx = lerret.getContext("2d", { willReadFrequently: true });
		ctx.drawImage(bilde, 0, 0);
		bilde.close();
		// «screen» lyser opp det mørke vannet til fargen, men lar alt som er lysere enn den, stå
		ctx.globalCompositeOperation = "screen";
		ctx.drawImage(vann, 0, 0, bredde, høyde);
		return await (await lerret.convertToBlob({ type: "image/jpeg", quality: BILDE_KVALITET })).arrayBuffer();
	} catch {
		return foto;
	}
}
