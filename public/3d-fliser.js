// Kartbildene i 3D: nattlys, flyfoto og høyder hentes gjennom egne protokoller, så appen kan rette
// høydene, lage lysprikkene og huske flyfoto «Fly veien» har hentet på forhånd. Delt ut av 3d.js
// (gjennomgangen 2026-12-21).
import { FLYFOTO_HUSK, FLYFOTO_PROTOKOLL, NATTLYS_PROTOKOLL, NATTLYS_URL, TERRENG_PROTOKOLL, TERRENG_URL } from "/3d-felles.js";
import { lagFlisminne } from "/flislast.js";
import { flismåte } from "/flismaate.js";
import { lagNattlysFlis } from "/nattlys.js";
import { ESRI_FLYFOTO_URL } from "/nokler.js";
import { FLIS_TIDSFRIST_MS, lagTerrengFlis } from "/terreng.js";
import { medVannflate } from "/vannflate.js";
import { KARTVERKET_TOPO_URL } from "/vannkart.js";

/** Nattlys-flis fra nattlys.js: svak NASA-glød og simulerte lysprikker der det er bebygd. */
export async function hentNattlys(params) {
	const [z, x, y] = params.url.slice(`${NATTLYS_PROTOKOLL}://`.length).split("/").map(Number);
	return { data: await flismåte.gjør("nattlys", lagNattlysFlis, NATTLYS_URL, z, x, y, KARTVERKET_TOPO_URL) };
}

export const flyfotoMinne = lagFlisminne(async (z, x, y) => {
	const svar = await fetch(ESRI_FLYFOTO_URL.replace("{z}", z).replace("{x}", x).replace("{y}", y), { signal: AbortSignal.timeout(FLIS_TIDSFRIST_MS) });
	if (!svar.ok) throw new Error(`Flyfoto ${svar.status}`);
	// Vannet farges før bildet huskes, så bildene «Fly veien» henter på forhånd, er helt ferdige
	return flismåte.gjør("vannflate", medVannflate, await svar.arrayBuffer(), z, x, y, KARTVERKET_TOPO_URL);
}, FLYFOTO_HUSK);

/** Flyfoto fra minnet (hentet på forhånd av «Fly veien») eller fra Esri. Kartet får sin egen kopi. */
export async function hentFlyfoto(params) {
	const [z, x, y] = params.url.slice(`${FLYFOTO_PROTOKOLL}://`.length).split("/").map(Number);
	return { data: (await flyfotoMinne.hent(z, x, y)).slice(0) };
}

/** Høydeflis fra Terrarium, med feilpunktene rettet (se terreng.js). */
export async function hentTerreng(params) {
	const [z, x, y] = params.url.slice(`${TERRENG_PROTOKOLL}://`.length).split("/").map(Number);
	return { data: await lagTerrengFlis(TERRENG_URL, z, x, y) };
}
