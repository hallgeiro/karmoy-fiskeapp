// Nattlys i 3D: simulerte lysprikker fra bebyggelse, styrt av NASAs nattlys.
import { erIVann, hentKartPiksler, vannMaske } from "./vannkart.js";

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
const DIS_STYRKE = 0.1;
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
/** Hvitt i midten av lysene. */
const KJERNE_FARGE = "#fffbef";
/**
 * De aller sterkeste lysene (ca. 1 av 10) tegnes ekstra skarpt: større hvit kjerne og, når du er
 * nær (zoom 15+), en liten stråleglans som et gatelys om natta (eieren 2026-12-17: «noen enda skarpere»).
 */
const SKARPT_LYS = 0.9;
/**
 * Radius (piksler) for et lys med størrelse 1 på zoom 14. Lysene er like store i terrenget på alle
 * zoomnivåer. Før ble de større på grove fliser, og mens kartet lastet nye fliser under flyging, ble
 * de grove flisene vist forstørret som lyse firkanter med store prikker (eieren 2026-12-17).
 */
const GRUNN_RADIUS = 1.5;
/**
 * Mindre enn dette (piksler) tegnes ikke et lys; det tegnes så stort, men svakere, så lysmengden
 * blir den samme og grove og fine fliser er like lyse.
 */
const MIN_TEGNET_RADIUS = 0.5;
const GLANS_ZOOM = 15;
/** Gløden rundt et lys rekker høyst så mange ganger lysets radius (stråleglansen kortere). */
const GLØD_MAKS = 5;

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
 * Lager én nattlys-flis (PNG) for z/x/y: svak glød fra NASA og, fra zoom 12, simulerte lysprikker,
 * uten lys over vann.
 * `urlMal` er NASA-adressen og `kartUrlMal` Kartverkets topografiske kart (for vannsjekken), begge
 * med {z}, {x} og {y}.
 */
export async function lagNattlysFlis(urlMal, z, x, y, kartUrlMal) {
	const d = Math.max(0, z - KILDE_ZOOM);
	const nasa = await hentNasaFlis(urlMal, z - d, x >> d, y >> d);
	const del = FLIS_PX / 2 ** d; // hvor stor del av NASA-flisen denne flisen dekker, i piksler
	const ox = (x - ((x >> d) << d)) * del;
	const oy = (y - ((y >> d) << d)) * del;

	const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
	const ctx = lerret.getContext("2d", { willReadFrequently: true });
	// Gløden: utsnittet av NASA-flisen, forstørret og farget varm («source-in» beholder styrken)
	ctx.globalAlpha = DIS_STYRKE;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(nasa.bilde, ox, oy, del, del, 0, 0, FLIS_PX, FLIS_PX);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = "source-in";
	ctx.fillStyle = DIS_FARGE;
	ctx.fillRect(0, 0, FLIS_PX, FLIS_PX);
	ctx.globalCompositeOperation = "source-over";

	// Uten kartet vet vi ikke hvor vannet er; da heller bare gløden enn lys midt i vannet. Gløden
	// viskes også ut over vann på grove fliser, så de ser ut som de fine ved siden av.
	const kart = await hentKartPiksler(z, x, y, kartUrlMal);
	if (kart) {
		if (z >= MIN_ZOOM_PRIKKER) tegnPrikker(ctx, nasa.data, z, x, y, ox, oy, kart);
		viskUtVann(ctx, kart);
	}
	const ut = await lerret.convertToBlob({ type: "image/png" });
	return ut.arrayBuffer();
}

/** Fjerner alt lys (prikker, glød og dis) som ligger over vann i Kartverkets kart. */
function viskUtVann(ctx, kart) {
	const maske = new OffscreenCanvas(FLIS_PX, FLIS_PX);
	maske.getContext("2d", { willReadFrequently: true }).putImageData(new ImageData(vannMaske(kart), FLIS_PX, FLIS_PX), 0, 0);
	ctx.globalCompositeOperation = "destination-out";
	ctx.drawImage(maske, 0, 0);
	ctx.globalCompositeOperation = "source-over";
}

/**
 * Tegnet radius og gjennomsiktighet for et lys med radius r: under MIN_TEGNET_RADIUS tegnes det
 * større og svakere med samme lysmengde (areal ganger styrke).
 */
function tegnetLys(r) {
	if (r >= MIN_TEGNET_RADIUS) return { r, alfa: 1 };
	return { r: MIN_TEGNET_RADIUS, alfa: (r / MIN_TEGNET_RADIUS) ** 2 };
}

/** «#rrggbb» som rgba-farge med gjennomsiktighet a (0–1), til fargeoverganger. */
function medAlfa(hex, a) {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** Liten stråleglans (kryss som svinner utover) rundt et skarpt lys med radius r. */
function tegnGlans(ctx, px, py, r) {
	const lengde = r * 2.2;
	ctx.lineWidth = Math.max(0.6, r * 0.22);
	ctx.lineCap = "round";
	for (const [dx, dy] of [[1, 0], [0, 1]]) {
		const strek = ctx.createLinearGradient(px - dx * lengde, py - dy * lengde, px + dx * lengde, py + dy * lengde);
		strek.addColorStop(0, "transparent");
		strek.addColorStop(0.5, KJERNE_FARGE);
		strek.addColorStop(1, "transparent");
		ctx.strokeStyle = strek;
		ctx.globalAlpha = 0.85;
		ctx.beginPath();
		ctx.moveTo(px - dx * lengde, py - dy * lengde);
		ctx.lineTo(px + dx * lengde, py + dy * lengde);
		ctx.stroke();
	}
}

/** Tegner husene i flisen z/x/y. Cellene er globale (zoom 14), så prikkene står fast. */
function tegnPrikker(ctx, data, z, x, y, ox, oy, vannKart) {
	const skala = 2 ** (PRIKK_ZOOM - z); // zoom 14-piksler per flis-piksel
	const cellePx = CELLE_PX / skala;
	const celler = FLIS_PX / cellePx;
	const tilNasa = 1 / 2 ** (z - KILDE_ZOOM); // flis-piksel → NASA-piksel
	// Like stor i terrenget på alle zoomnivåer: 1,5 px på zoom 14, 6 px på zoom 16, 0,375 px på zoom 12
	const radius = GRUNN_RADIUS / skala;
	// Lys i nabocellene utenfor flisen tegnes også, så gløden fra et lys nær kanten fortsetter over
	// i flisen ved siden av. Uten dette ble gløden kuttet i flisekanten og ga mørke streker (rutenett).
	const kant = Math.ceil(tegnetLys(radius * STØRRELSE_MAKS * GLØD_MAKS).r / cellePx);
	for (let j = -kant; j < celler + kant; j++) {
		for (let i = -kant; i < celler + kant; i++) {
			const intensitet = intensitetVed(data, ox + (i + 0.5) * cellePx * tilNasa, oy + (j + 0.5) * cellePx * tilNasa);
			const hus = husICelle(x * celler + i, y * celler + j, intensitet);
			if (!hus) continue;
			const px = (i + hus.dx) * cellePx;
			const py = (j + hus.dy) * cellePx;
			if (erIVann(vannKart, px, py)) continue;
			const lys = tegnetLys(radius * hus.størrelse);
			const r = lys.r;
			// Myk glød som svinner utover; sterke lys får større og tydeligere glød
			const halo = tegnetLys(radius * hus.størrelse * (GLØD_MAKS / 2) * (1 + hus.styrke));
			const gr = halo.r;
			const glød = ctx.createRadialGradient(px, py, 0, px, py, gr);
			glød.addColorStop(0, hus.farge);
			glød.addColorStop(1, medAlfa(hus.farge, 0));
			ctx.globalAlpha = 0.35 * hus.styrke * halo.alfa;
			ctx.fillStyle = glød;
			ctx.beginPath();
			ctx.arc(px, py, gr, 0, Math.PI * 2);
			ctx.fill();
			// Selve lyset: hvitt i midten, lysfargen utover og myk kant, så det ser ut som et lys og
			// ikke som en flat skive når det er stort
			const punkt = ctx.createRadialGradient(px, py, 0, px, py, r);
			punkt.addColorStop(0, KJERNE_FARGE);
			punkt.addColorStop(0.3, hus.farge);
			punkt.addColorStop(0.7, medAlfa(hus.farge, 0.7));
			punkt.addColorStop(1, medAlfa(hus.farge, 0));
			ctx.globalAlpha = Math.min(1, 0.15 + hus.styrke) * lys.alfa;
			ctx.fillStyle = punkt;
			ctx.beginPath();
			ctx.arc(px, py, r, 0, Math.PI * 2);
			ctx.fill();
			// De aller sterkeste får en skarp hvit kjerne og, nært, en liten stråleglans
			if (hus.styrke > SKARPT_LYS) {
				const kjerne = tegnetLys(r * 0.22 * Math.sqrt(lys.alfa));
				ctx.globalAlpha = kjerne.alfa;
				ctx.fillStyle = KJERNE_FARGE;
				ctx.beginPath();
				ctx.arc(px, py, kjerne.r, 0, Math.PI * 2);
				ctx.fill();
				if (z >= GLANS_ZOOM) tegnGlans(ctx, px, py, r);
			}
			ctx.globalAlpha = 1;
		}
	}
}
