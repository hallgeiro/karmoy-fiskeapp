// Nattlys i 3D: simulerte lysprikker fra bebyggelse, styrt av NASAs nattlys.
//
// NASA-bildet (VIIRS Night Lights 2016, ca. 600 m per piksel) sier hvor lyst det er om natta, ikke
// hvor husene står. Prikkene er derfor SIMULERT: tilfeldige «hus» der tettheten følger lysstyrken
// hos NASA (eieren 2026-12-16: «simulere bebyggelse med lysprikker der NASA har lyståke»).
// Husene ligger på et fast rutenett i verden (definert på zoom 14), så samme prikk står på samme
// sted på alle zoomnivåer og hver gang. Under prikkene ligger en svak rest av NASA-gløden.

/** NASA-bildene finnes til og med denne zoomen; dypere zoom lages av forelderflisen. */
export const KILDE_ZOOM = 8;
/** Zoomnivået rutenettet for husene er definert på. */
export const PRIKK_ZOOM = 14;
/** Én mulig prikk per celle på CELLE_PX × CELLE_PX piksler på zoom 14 (ca. 40 m på Karmøy). */
export const CELLE_PX = 8;
/** Under denne zoomen blir prikkene for små til å synes; da vises bare gløden. */
const MIN_ZOOM_PRIKKER = 12;
/** NASA-lysstyrke (0–1) under dette gir ingen hus; svakt lys er ofte veier, båter eller spredt lys. */
const TERSKEL = 0.08;
/** Lysstyrken der tettheten når maksimum, målt fra terskelen. */
const SPENN = 0.6;
/** Høyst denne andelen av cellene får lys, selv midt i byen. */
const MAKS_ANDEL = 0.55;
/** Hvor mye av NASA-gløden som blir igjen under prikkene. */
const DIS_STYRKE = 0.22;
const DIS_FARGE = "#ffb45c";
/** Varme lysfarger: gatelys, vinduer og lysere LED. */
const FARGER = ["#ffe2a8", "#ffc978", "#fff6e0"];
const FLIS_PX = 256;
// Variasjon mellom prikkene (eieren 2026-12-16: «noen mer intense, og litt ulik størrelse»).
// Fordelingen er skjev: de fleste er små og dempede, noen få store og sterke.
const STØRRELSE_MIN = 0.6;
const STØRRELSE_MAKS = 2.2;
const STYRKE_MIN = 0.35;
/** Hvor mye sterkere og større prikkene blir der NASA-lyset er sterkt (sentrum) enn i utkanten. */
const SENTRUM_TILLEGG = 0.35;
/** Prikker sterkere enn dette får en nesten hvit kjerne. */
const STERK_KJERNE = 0.75;
const KJERNE_FARGE = "#fffbef";

// ---------- Ren logikk (testes i test/nattlys.spec.mjs) ----------

/**
 * Deterministisk «tilfeldig» tall i [0, 1) for en celle (heltall gx, gy) og en kanal. Samme
 * celle gir alltid samme tall, så husene ikke flytter seg mellom zoomnivåer eller besøk.
 */
export function hash01(gx, gy, kanal = 0) {
	let h = Math.imul(gx | 0, 374761393) ^ Math.imul(gy | 0, 668265263) ^ Math.imul(kanal + 1, 2246822519);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

/** Andelen celler som får et lys (0 til MAKS_ANDEL) for en NASA-lysstyrke 0–1. */
export function lysAndel(intensitet) {
	if (intensitet <= TERSKEL) return 0;
	return MAKS_ANDEL * Math.min(1, (intensitet - TERSKEL) / SPENN) ** 1.3;
}

/**
 * Huset i cellen (gx, gy) på zoom 14-rutenettet, eller null. `dx`, `dy` (0–1) er plasseringen
 * inne i cellen, så prikkene ikke står på rad. `størrelse` (ganges med grunnradien) og `styrke`
 * (0–1, gjennomsiktighet) varierer: tredjepotens gir mange små og dempede og få store og sterke,
 * og sterkt NASA-lys (sentrum) løfter begge litt.
 */
export function husICelle(gx, gy, intensitet) {
	if (hash01(gx, gy) >= lysAndel(intensitet)) return null;
	const sentrum = SENTRUM_TILLEGG * Math.min(1, intensitet);
	const u = Math.min(1, hash01(gx, gy, 4) + sentrum * 0.5);
	const v = Math.min(1, hash01(gx, gy, 5) + sentrum);
	return {
		dx: hash01(gx, gy, 1),
		dy: hash01(gx, gy, 2),
		farge: FARGER[Math.floor(hash01(gx, gy, 3) * FARGER.length)],
		størrelse: STØRRELSE_MIN + (STØRRELSE_MAKS - STØRRELSE_MIN) * u ** 3,
		styrke: STYRKE_MIN + (1 - STYRKE_MIN) * v ** 2,
	};
}

/**
 * Om en farge fra Kartverkets topografiske kart er vann. Kartverket tegner sjø og innsjøer i lyse
 * blåtoner (sjø ca. RGB 166,229,255 til 230,255,255, innsjøer ca. 224,254,254); land, myr og hvitt
 * har lite blått i forhold til rødt. Sjekket mot kartruter ved Kopervik og Buadal 2026-12-16.
 */
export function erVannFarge(r, g, b) {
	return b >= 245 && g >= 220 && b - r >= 18 && r <= 235;
}

/** Punktene rundt en prikk (piksler) som sjekkes mot vann; flertallet avgjør. */
const VANN_NABOER = [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3]];

/** Om punktet (px, py) i en 256 × 256-flis ligger i vann ifølge Kartverkets kart (flertall av naboene). */
export function erIVann(kartData, px, py) {
	let vann = 0;
	for (const [dx, dy] of VANN_NABOER) {
		const x = Math.max(0, Math.min(FLIS_PX - 1, Math.round(px + dx)));
		const y = Math.max(0, Math.min(FLIS_PX - 1, Math.round(py + dy)));
		const i = (y * FLIS_PX + x) * 4;
		if (erVannFarge(kartData[i], kartData[i + 1], kartData[i + 2])) vann++;
	}
	return vann * 2 > VANN_NABOER.length;
}

// ---------- Nettleser: lage fliser ----------

/** NASA-lysstyrke 0–1 for én piksel: gjennomsiktighet ganger lysstyrke. */
function piksel(data, x, y) {
	const cx = Math.max(0, Math.min(FLIS_PX - 1, x));
	const cy = Math.max(0, Math.min(FLIS_PX - 1, y));
	const i = (cy * FLIS_PX + cx) * 4;
	return (data[i + 3] / 255) * (Math.max(data[i], data[i + 1], data[i + 2]) / 255);
}

/** Lysstyrke med bilineær interpolasjon, så tettheten ikke får synlige 600 m-ruter. */
function intensitetVed(data, x, y) {
	const x0 = Math.floor(x - 0.5);
	const y0 = Math.floor(y - 0.5);
	const tx = x - 0.5 - x0;
	const ty = y - 0.5 - y0;
	const øvre = piksel(data, x0, y0) * (1 - tx) + piksel(data, x0 + 1, y0) * tx;
	const nedre = piksel(data, x0, y0 + 1) * (1 - tx) + piksel(data, x0 + 1, y0 + 1) * tx;
	return øvre * (1 - ty) + nedre * ty;
}

/** NASA-fliser (zoom ≤ 8) som bilde og pikseldata; deles av alle dypere fliser under dem. */
const nasaFliser = new Map();
function hentNasaFlis(urlMal, z, x, y) {
	const nøkkel = `${z}/${x}/${y}`;
	if (!nasaFliser.has(nøkkel)) {
		const løfte = (async () => {
			const url = urlMal.replace("{z}", z).replace("{x}", x).replace("{y}", y);
			const svar = await fetch(url);
			if (!svar.ok) throw new Error(`Nattlys: HTTP ${svar.status}`);
			const bilde = await createImageBitmap(await svar.blob());
			const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
			const ctx = lerret.getContext("2d", { willReadFrequently: true });
			ctx.drawImage(bilde, 0, 0);
			return { bilde, data: ctx.getImageData(0, 0, FLIS_PX, FLIS_PX).data };
		})();
		// En feil skal ikke bli liggende i hurtigbufferen; neste forsøk henter på nytt
		løfte.catch(() => nasaFliser.delete(nøkkel));
		nasaFliser.set(nøkkel, løfte);
	}
	return nasaFliser.get(nøkkel);
}

/**
 * Kartverkets kartrute z/x/y som pikseldata, brukt til å holde lysprikkene unna vann (eieren
 * 2026-12-16: «lyspunkter er i vannene»). Gir null hvis ruta ikke kan hentes; da tegnes prikkene
 * uten vannsjekk.
 */
async function hentVannKart(kartUrlMal, z, x, y) {
	if (!kartUrlMal) return null;
	try {
		const url = kartUrlMal.replace("{z}", z).replace("{x}", x).replace("{y}", y);
		const svar = await fetch(url);
		if (!svar.ok) return null;
		const bilde = await createImageBitmap(await svar.blob());
		const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
		const ctx = lerret.getContext("2d", { willReadFrequently: true });
		ctx.drawImage(bilde, 0, 0, FLIS_PX, FLIS_PX);
		return ctx.getImageData(0, 0, FLIS_PX, FLIS_PX).data;
	} catch {
		return null;
	}
}

/**
 * Lager én nattlys-flis (PNG) for z/x/y: svak glød fra NASA og, fra zoom 12, simulerte lysprikker.
 * `urlMal` er NASA-adressen og `kartUrlMal` Kartverkets topografiske kart (for vannsjekken), begge
 * med {z}, {x} og {y}.
 */
export async function lagNattlysFlis(urlMal, z, x, y, kartUrlMal = null) {
	const d = Math.max(0, z - KILDE_ZOOM);
	const nasa = await hentNasaFlis(urlMal, z - d, x >> d, y >> d);
	const del = FLIS_PX / 2 ** d; // hvor stor del av NASA-flisen denne flisen dekker, i piksler
	const ox = (x - ((x >> d) << d)) * del;
	const oy = (y - ((y >> d) << d)) * del;

	const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
	const ctx = lerret.getContext("2d");
	// Gløden: utsnittet av NASA-flisen, forstørret og farget varm («source-in» beholder styrken)
	ctx.globalAlpha = DIS_STYRKE;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(nasa.bilde, ox, oy, del, del, 0, 0, FLIS_PX, FLIS_PX);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = "source-in";
	ctx.fillStyle = DIS_FARGE;
	ctx.fillRect(0, 0, FLIS_PX, FLIS_PX);
	ctx.globalCompositeOperation = "source-over";

	if (z >= MIN_ZOOM_PRIKKER) tegnPrikker(ctx, nasa.data, z, x, y, ox, oy, await hentVannKart(kartUrlMal, z, x, y));
	const ut = await lerret.convertToBlob({ type: "image/png" });
	return ut.arrayBuffer();
}

/** Tegner husene i flisen z/x/y. Cellene er globale (zoom 14), så prikkene står fast. */
function tegnPrikker(ctx, data, z, x, y, ox, oy, vannKart) {
	const skala = 2 ** (PRIKK_ZOOM - z); // zoom 14-piksler per flis-piksel
	const cellePx = CELLE_PX / skala;
	const celler = FLIS_PX / cellePx;
	const tilNasa = 1 / 2 ** (z - KILDE_ZOOM); // flis-piksel → NASA-piksel
	const radius = Math.max(0.7, 1.5 / Math.sqrt(skala));
	const medGlød = z >= PRIKK_ZOOM - 1;
	for (let j = 0; j < celler; j++) {
		for (let i = 0; i < celler; i++) {
			const intensitet = intensitetVed(data, ox + (i + 0.5) * cellePx * tilNasa, oy + (j + 0.5) * cellePx * tilNasa);
			const hus = husICelle(x * celler + i, y * celler + j, intensitet);
			if (!hus) continue;
			const px = (i + hus.dx) * cellePx;
			const py = (j + hus.dy) * cellePx;
			if (vannKart && erIVann(vannKart, px, py)) continue;
			const r = radius * hus.størrelse;
			ctx.fillStyle = hus.farge;
			if (medGlød) {
				// Myk glød som svinner utover; sterke lys får større og tydeligere glød
				const gr = r * (2 + 2.5 * hus.styrke);
				const glød = ctx.createRadialGradient(px, py, 0, px, py, gr);
				glød.addColorStop(0, hus.farge);
				glød.addColorStop(1, "transparent");
				ctx.globalAlpha = 0.45 * hus.styrke;
				ctx.fillStyle = glød;
				ctx.beginPath();
				ctx.arc(px, py, gr, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = hus.farge;
			}
			ctx.globalAlpha = hus.styrke;
			ctx.beginPath();
			ctx.arc(px, py, r, 0, Math.PI * 2);
			ctx.fill();
			// De sterkeste lysene får en nesten hvit kjerne
			if (hus.styrke > STERK_KJERNE) {
				ctx.globalAlpha = 1;
				ctx.fillStyle = KJERNE_FARGE;
				ctx.beginPath();
				ctx.arc(px, py, r * 0.45, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		}
	}
}
