#!/usr/bin/env node
/**
 * Henter de navngitte toppene i Karmøy kommune fra Kartverkets stedsnavnregister (SSR, CC BY 4.0) og
 * høyden fra Kartverkets terrengmodell (høydedata-API, CC BY 4.0), og skriver public/data/topper.json.
 *
 *   npm run topp:hent
 *
 * Navnet står ofte ved siden av selve toppen. Høyden er derfor det høyeste punktet i et rutenett
 * innen TOPP_SØK_M meter fra navnet, og toppen flyttes dit. Det er en beregning, og appen sier det.
 * Typene er de SSR bruker for høyder i landskapet (se TOPP_TYPER); «Haug» er de fleste på flate Karmøy.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KOMMUNENR = "1149";
const SSR_URL = "https://ws.geonorge.no/stedsnavn/v1/navn";
const HØYDE_URL = "https://ws.geonorge.no/hoydedata/v1/punkt";
/** Navneobjekttypene i SSR som er topper og høyder i landskapet. */
export const TOPP_TYPER = ["Fjell", "Høyde", "Ås", "Hei", "Berg", "Varde", "Haug"];
/** SSR-søket krever en søkestreng; alle navn hentes med én forbokstav om gangen. */
const BOKSTAVER = "abcdefghijklmnopqrstuvwxyzæøå";
const TREFF_PER_SIDE = 500;
/** Rutenett rundt navnet for å finne toppen: ±TOPP_SØK_M meter med TOPP_STEG_M meters avstand. */
const TOPP_SØK_M = 40;
const TOPP_STEG_M = 20;
/** Høyde-API-et tar så mange punkter per kall. */
const PUNKTER_PER_KALL = 50;
const M_PER_GRAD_LAT = 111_320;

/** Punktene i rutenettet rundt [lng, lat], som [lng, lat]. */
export function rutenett([lng, lat], søkM = TOPP_SØK_M, stegM = TOPP_STEG_M) {
	const mx = M_PER_GRAD_LAT * Math.cos((lat * Math.PI) / 180);
	const ut = [];
	for (let dy = -søkM; dy <= søkM; dy += stegM) for (let dx = -søkM; dx <= søkM; dx += stegM) ut.push([lng + dx / mx, lat + dy / M_PER_GRAD_LAT]);
	return ut;
}

/** Det høyeste av punktene { x, y, z } (null-høyder hoppes over), eller null. */
export function høyeste(punkter) {
	return punkter.filter((p) => Number.isFinite(p.z)).reduce((best, p) => (!best || p.z > best.z ? p : best), null);
}

/** Toppene i SSR-svarene: bare typene i TOPP_TYPER, hovednavn i Karmøy, én per stedsnummer. */
export function velgTopper(navn) {
	const unike = new Map();
	for (const n of navn) {
		if (!TOPP_TYPER.includes(n.navneobjekttype)) continue;
		if (!n.kommuner?.some((k) => k.kommunenummer === KOMMUNENR)) continue;
		if (n.navnestatus && n.navnestatus !== "hovednavn") continue;
		unike.set(n.stedsnummer, { id: `t${n.stedsnummer}`, navn: n.skrivemåte, type: n.navneobjekttype, lng: n.representasjonspunkt.øst, lat: n.representasjonspunkt.nord });
	}
	return [...unike.values()].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
}

async function hentJson(url) {
	const svar = await fetch(url);
	if (!svar.ok) throw new Error(`HTTP ${svar.status} fra ${new URL(url).host}`);
	return svar.json();
}

async function hentAlleNavn() {
	const alle = [];
	for (const bokstav of BOKSTAVER) {
		for (let side = 1; ; side++) {
			const q = new URLSearchParams({ sok: `${bokstav}*`, knr: KOMMUNENR, treffPerSide: TREFF_PER_SIDE, side, utkoordsys: 4258 });
			const svar = await hentJson(`${SSR_URL}?${q}`);
			alle.push(...(svar.navn ?? []));
			if ((svar.navn ?? []).length < TREFF_PER_SIDE) break;
		}
	}
	return alle;
}

async function hentHøyder(punkter) {
	const ut = [];
	for (let i = 0; i < punkter.length; i += PUNKTER_PER_KALL) {
		const q = new URLSearchParams({ punkter: JSON.stringify(punkter.slice(i, i + PUNKTER_PER_KALL)), koordsys: 4258 });
		ut.push(...(await hentJson(`${HØYDE_URL}?${q}`)).punkter);
	}
	return ut;
}

const rund = (n) => Math.round(n * 1e5) / 1e5;

async function main() {
	const topper = velgTopper(await hentAlleNavn());
	console.error(`${topper.length} topper i SSR; henter høyder …`);
	const nett = topper.map((t) => rutenett([t.lng, t.lat]));
	const høyder = await hentHøyder(nett.flat());
	let i = 0;
	const ut = topper.map((t, k) => {
		const best = høyeste(høyder.slice(i, (i += nett[k].length)));
		return best ? { ...t, lng: rund(best.x), lat: rund(best.y), moh: Math.round(best.z) } : { ...t, moh: null };
	});
	const data = {
		hentet: new Date().toISOString().slice(0, 10),
		kilde: "Kartverket: stedsnavn (SSR) og terrengmodell (høydedata), CC BY 4.0",
		topper: ut,
	};
	const fil = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "data", "topper.json");
	await fs.writeFile(fil, `${JSON.stringify(data)}\n`);
	const per = Object.fromEntries(TOPP_TYPER.map((t) => [t, ut.filter((x) => x.type === t).length]));
	const høyest = [...ut].sort((a, b) => (b.moh ?? 0) - (a.moh ?? 0)).slice(0, 5);
	console.error(`Skrev ${ut.length} topper til ${path.relative(process.cwd(), fil)}: ${JSON.stringify(per)}`);
	console.error(`  høyest: ${høyest.map((t) => `${t.navn} ${t.moh} moh.`).join(", ")}`);
}

const erHovedprogram = typeof process !== "undefined" && process.argv?.[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (erHovedprogram) {
	main().catch((e) => {
		console.error(`Feil: ${e.message}`);
		process.exit(1);
	});
}
