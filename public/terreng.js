// Høydefliser til 3D: feil i Terrarium-flisene rettes før kartet tegner dem.
// Noen fliser på fineste nivå (zoom 15) har enkeltpunkter på −5 000 til −17 000 m midt i sjøen, på
// rette linjer (i Karmsundet sør for Kopervik og lenger sør på begge sider av øya). Kartet tegnet dem
// som dype groper som så ut som en stiplet strek over vannet (eieren 2026-12-17: «annen type
// striper»). Slike punkter byttes ut med medianen av gyldige naboer; fliser uten feil går urørt videre.

import { flisarbeid } from "./flisarbeid.js";

// ---------- Konstanter ----------
const FLIS_PX = 256;
/** Terrarium: høyde = R·256 + G + B/256 − 32768 (meter). */
const TERRARIUM_FORSKYVNING = 32768;
/** Et punkt under denne høyden (meter) som også ligger så mye under naboene, regnes som feil. */
const FEIL_UNDER_M = -50;
const FEIL_SPRANG_M = 50;
/**
 * Så mange ferdige fliser huskes (terrenget og skyggeleggingen ber om de samme flisene, og «Fly veien»
 * henter høydene foran kameraet, se flislast.js).
 */
const HUSK_FLISER = 400;
/**
 * Svarer ikke kilden innen dette, gis flisa opp. En forespørsel som blir hengende, holdt ellers
 * plassen sin i køen til «Fly veien» for alltid, og kartet ventet på det samme svaret.
 */
export const FLIS_TIDSFRIST_MS = 15000;

// ---------- Terrarium-format ----------
/** Høydene (meter) i en Terrarium-flis gitt som RGBA-piksler. */
export function lesTerrarium(rgba) {
	const høyder = new Float32Array(rgba.length / 4);
	for (let i = 0; i < høyder.length; i++) {
		const p = i * 4;
		høyder[i] = rgba[p] * 256 + rgba[p + 1] + rgba[p + 2] / 256 - TERRARIUM_FORSKYVNING;
	}
	return høyder;
}

/** Skriver høydene som Terrarium-piksler (helt ugjennomsiktige) inn i `rgba`. */
export function skrivTerrarium(høyder, rgba) {
	for (let i = 0; i < høyder.length; i++) {
		const v = Math.round((høyder[i] + TERRARIUM_FORSKYVNING) * 256);
		const p = i * 4;
		rgba[p] = (v >> 16) & 0xff;
		rgba[p + 1] = (v >> 8) & 0xff;
		rgba[p + 2] = v & 0xff;
		rgba[p + 3] = 255;
	}
	return rgba;
}

// ---------- Retting ----------
/** Leter så langt ut (punkter) etter naboer med gyldig høyde. */
const MAKS_NABOAVSTAND = 2;

/**
 * Medianen av naboene til (x, y) som ikke selv er under FEIL_UNDER_M, først de nærmeste åtte og så
 * et steg lenger ut. `null` når ingen nabo er gyldig (et jevnt dypt område skal ikke endres).
 */
function naboMedian(høyder, bredde, x, y) {
	const rader = høyder.length / bredde;
	for (let r = 1; r <= MAKS_NABOAVSTAND; r++) {
		const naboer = [];
		for (let yy = Math.max(0, y - r); yy <= Math.min(rader - 1, y + r); yy++) {
			for (let xx = Math.max(0, x - r); xx <= Math.min(bredde - 1, x + r); xx++) {
				const h = høyder[yy * bredde + xx];
				if (h >= FEIL_UNDER_M) naboer.push(h);
			}
		}
		if (naboer.length === 0) continue;
		naboer.sort((a, b) => a - b);
		const midt = naboer.length >> 1;
		return naboer.length % 2 ? naboer[midt] : (naboer[midt - 1] + naboer[midt]) / 2;
	}
	return null;
}

/**
 * Retter enkeltpunkter som stikker langt ned (feil i høydemodellen) ved å bruke medianen av gyldige
 * naboer. Feilene ligger som linjer én til to punkter brede, så det finnes riktige naboer like ved.
 * Endrer `høyder` og gir tilbake hvor mange punkter som ble rettet.
 */
export function rettHull(høyder, bredde) {
	const rader = høyder.length / bredde;
	const kilde = Float32Array.from(høyder);
	let rettet = 0;
	for (let y = 0; y < rader; y++) {
		for (let x = 0; x < bredde; x++) {
			const i = y * bredde + x;
			if (kilde[i] >= FEIL_UNDER_M) continue;
			const median = naboMedian(kilde, bredde, x, y);
			if (median === null || kilde[i] > median - FEIL_SPRANG_M) continue;
			høyder[i] = median;
			rettet++;
		}
	}
	return rettet;
}

// ---------- Fliser til kartet ----------
const huskede = new Map();

/**
 * Henter høydeflisa z/x/y fra `urlMal` (med {z}, {x} og {y}) og gir den tilbake som Terrarium-PNG,
 * rettet om den hadde feil. Kaster feil når flisa ikke kan hentes, så kartet melder fra som før.
 */
export function lagTerrengFlis(urlMal, z, x, y) {
	const nøkkel = `${z}/${x}/${y}`;
	let flis = huskede.get(nøkkel);
	if (!flis) {
		flis = flisarbeid("terreng", urlMal.replace("{z}", z).replace("{x}", x).replace("{y}", y));
		flis.catch(() => huskede.delete(nøkkel));
		huskede.set(nøkkel, flis);
		if (huskede.size > HUSK_FLISER) huskede.delete(huskede.keys().next().value);
	}
	return flis;
}

/** Henter høydeflisa på adressen `url` og retter den. Kjøres i flisarbeider.js. */
export async function rettTerrengFlis(url) {
	const svar = await fetch(url, { signal: AbortSignal.timeout(FLIS_TIDSFRIST_MS) });
	if (!svar.ok) throw new Error(`Høydeflis ${svar.status}`);
	const data = await svar.arrayBuffer();
	// Uten fargetilpasning og forhåndsmultiplisering: pikslene er tall, ikke farger
	const bilde = await createImageBitmap(new Blob([data]), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
	const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
	const ctx = lerret.getContext("2d", { willReadFrequently: true });
	ctx.drawImage(bilde, 0, 0, FLIS_PX, FLIS_PX);
	bilde.close();
	const piksler = ctx.getImageData(0, 0, FLIS_PX, FLIS_PX);
	const høyder = lesTerrarium(piksler.data);
	if (rettHull(høyder, FLIS_PX) === 0) return data;
	skrivTerrarium(høyder, piksler.data);
	ctx.putImageData(piksler, 0, 0);
	return (await lerret.convertToBlob({ type: "image/png" })).arrayBuffer();
}
