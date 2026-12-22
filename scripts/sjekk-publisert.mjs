#!/usr/bin/env node
// Sjekker den publiserte appen etter en sammenslåing (gjennomgangen 2026-12-21, punkt T4):
// 1) venter til versjon.json på nettet viser minst versjonen som nettopp ble slått sammen, og
// 2) spør forsiden, service workeren, vanndataene, godkjenningssiden, en adresse som ikke finnes,
//    serveren (/api/turer og /api/arter) og et kartbilde (/fliser/).
// Kjøres av .github/workflows/etter-publisering.yml. For hånd:
//   node scripts/sjekk-publisert.mjs                 venter på versjonen i dette repoet
//   node scripts/sjekk-publisert.mjs --uten-versjon  bare spørringene, uten å vente på versjonen
// Skriptet leser bare; det sender ingenting til serveren og bruker ingen nøkkel.
import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { APP_ADRESSE, APP_NAVN, KART_SENTRUM } from "../public/kommune.js";
import { KOMMUNER } from "../public/kommuner.js";

// ---------- Grenser ----------

/** Cloudflare bruker vanligvis ett til to minutter på å publisere; etter dette regnes det som feil. */
const VENT_MAKS_MS = 10 * 60_000;
const VENT_PAUSE_MS = 15_000;
const NETT_TIDSFRIST_MS = 20_000;
/** Zoomnivået på kartbildet som hentes: hele kommunen på et par bilder. */
const FLIS_ZOOM = 10;

// ---------- Hjelpere ----------

/** Tallet N i versjonen «1.0.N» (også «1.0.N+»), eller null når teksten ikke er en versjon. */
export function versjonstall(versjon) {
	const treff = /^\d+\.\d+\.(\d+)\+?$/.exec(String(versjon ?? ""));
	return treff ? Number(treff[1]) : null;
}

/** Kartbildet (Web Mercator) som dekker et punkt [lengde, bredde] på et zoomnivå. */
export function flisFor([lng, lat], z) {
	const n = 2 ** z;
	const rad = (lat * Math.PI) / 180;
	return { z, x: Math.floor(((lng + 180) / 360) * n), y: Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n) };
}

/**
 * Spørringene mot den publiserte appen. Hver har en adresse, statusen som ventes, og `krav`, som
 * får svaret og teksten og gir en feiltekst når noe mangler (ellers ingenting).
 */
export function lagSjekker({ appNavn = APP_NAVN, sentrum = KART_SENTRUM } = {}) {
	const flis = flisFor(sentrum, FLIS_ZOOM);
	const json = (tekst) => {
		try {
			return JSON.parse(tekst);
		} catch {
			return null;
		}
	};
	return [
		{ navn: "forsiden", sti: "/", status: 200, krav: (_svar, tekst) => (tekst.includes(`<title>${appNavn}</title>`) ? null : "fant ikke tittelen i siden") },
		{ navn: "service workeren (bruk uten nett)", sti: "/sw.js", status: 200, krav: (_svar, tekst) => (tekst.includes("SHELL_FILES") ? null : "fila ser ikke ut som service workeren") },
		{ navn: "lista over kommunene", sti: "/kommuner.js", status: 200, krav: (_svar, tekst) => (tekst.includes("KOMMUNER") ? null : "fant ikke lista over kommunene") },
		...KOMMUNER.filter((k) => k.klar).map((k) => ({
			navn: `vanndataene for ${k.navn}`,
			sti: `/data/${k.id}/seed.sql`,
			status: 200,
			krav: (_svar, tekst) => (tekst.includes("INSERT INTO ferskvann") ? null : "fant ingen vann i fila"),
		})),
		{ navn: "3D-siden", sti: "/3d", status: 200, krav: () => null },
		{
			navn: "godkjenningssiden med sikkerhetsregler",
			sti: "/godkjenn",
			status: 200,
			krav: (svar) => (svar.headers.get("content-security-policy")?.includes("default-src 'self'") ? null : "sikkerhetsreglene (Content-Security-Policy) mangler"),
		},
		{ navn: "en adresse som ikke finnes", sti: "/finnes-ikke-sjekk", status: 404, krav: () => null },
		{ navn: "serveren: delte turer", sti: "/api/turer", status: 200, krav: (_svar, tekst) => (Array.isArray(json(tekst)?.turer) ? null : "svaret har ingen liste over turer") },
		{ navn: "serveren: meldte arter", sti: "/api/arter", status: 200, krav: (_svar, tekst) => (typeof json(tekst)?.steder === "object" ? null : "svaret har ingen liste over steder") },
		{
			navn: "et kartbilde",
			sti: `/fliser/topo/${flis.z}/${flis.x}/${flis.y}.png`,
			status: 200,
			krav: (svar) => (svar.headers.get("content-type")?.startsWith("image/") ? null : `svaret er ikke et bilde (${svar.headers.get("content-type")})`),
		},
	];
}

/** Henter en adresse med tidsfrist og et tall bak, så svaret ikke kommer fra en hurtigbuffer. */
async function hentFersk(hent, adresse) {
	const skille = adresse.includes("?") ? "&" : "?";
	return hent(`${adresse}${skille}sjekk=${Date.now()}`, { signal: AbortSignal.timeout(NETT_TIDSFRIST_MS), redirect: "follow" });
}

// ---------- Sjekkene ----------

/**
 * Venter til den publiserte versjonen er minst `ventet` (tallet N i 1.0.N). Kommer det flere
 * sammenslåinger tett, kan en versjon bli hoppet over; derfor «minst» og ikke «lik».
 * @returns {Promise<{ ok: boolean, tekst: string }>}
 */
export async function ventPåVersjon({ adresse, ventet, hent = fetch, maksMs = VENT_MAKS_MS, pauseMs = VENT_PAUSE_MS, nå = Date.now, sov = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
	const start = nå();
	let sist = "ingen svar";
	for (;;) {
		try {
			const svar = await hentFersk(hent, `${adresse}/versjon.json`);
			const data = svar.ok ? await svar.json() : null;
			const ute = versjonstall(data?.versjon);
			sist = data?.versjon ? `v${data.versjon} (${data.commit})` : `status ${svar.status}`;
			if (ute !== null && ute >= ventet) return { ok: true, tekst: `${sist} er ute` };
		} catch (e) {
			sist = `feil: ${e.message}`;
		}
		if (nå() - start >= maksMs) return { ok: false, tekst: `ventet på v1.0.${ventet} i ${Math.round(maksMs / 60_000)} minutter, men ute er ${sist}` };
		await sov(pauseMs);
	}
}

/**
 * Kjører spørringene. @returns {Promise<{ navn: string, ok: boolean, tekst: string }[]>}
 */
export async function kjørSjekker({ adresse, sjekker = lagSjekker(), hent = fetch }) {
	return Promise.all(
		sjekker.map(async ({ navn, sti, status, krav }) => {
			try {
				const svar = await hentFersk(hent, adresse + sti);
				const tekst = await svar.text();
				if (svar.status !== status) return { navn, ok: false, tekst: `${sti} ga status ${svar.status}, ventet ${status}` };
				const mangel = krav(svar, tekst);
				return mangel ? { navn, ok: false, tekst: `${sti}: ${mangel}` } : { navn, ok: true, tekst: `${sti} ga ${status}` };
			} catch (e) {
				return { navn, ok: false, tekst: `${sti}: ${e.message}` };
			}
		}),
	);
}

// ---------- Kjøring ----------

async function hoved() {
	const utenVersjon = process.argv.includes("--uten-versjon");
	let alleOk = true;
	if (!utenVersjon) {
		const ventet = Number(execSync("git rev-list --count HEAD").toString().trim());
		console.log(`Venter på at v1.0.${ventet} eller nyere er ute på ${APP_ADRESSE} …`);
		const versjon = await ventPåVersjon({ adresse: APP_ADRESSE, ventet });
		console.log(`${versjon.ok ? "OK  " : "FEIL"} versjonen: ${versjon.tekst}`);
		alleOk = versjon.ok;
	}
	for (const r of await kjørSjekker({ adresse: APP_ADRESSE })) {
		console.log(`${r.ok ? "OK  " : "FEIL"} ${r.navn}: ${r.tekst}`);
		alleOk &&= r.ok;
	}
	if (!alleOk) {
		console.error("Den publiserte appen svarer ikke som ventet. Se linjene merket FEIL over.");
		process.exit(1);
	}
	console.log("Den publiserte appen svarer som ventet.");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await hoved();
