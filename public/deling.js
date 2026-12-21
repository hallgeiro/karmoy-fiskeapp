// Felles data fra brukerne (eieren 2026-12-21): arter du har fått et sted der de ikke er kjent fra
// før, og turer du har laget. Bare det du selv velger å dele, sendes til serverdelen
// (worker/index.js); eieren godkjenner før noe vises for andre. Resten av loggen blir på enheten.
import { silhuettNøkkel } from "./arter.js";
import { esc } from "./felles.js";

// ---------- Oppsett ----------

const API = "/api";
/** Godkjente arter lagres på enheten, så de vises også uten nett. */
const ARTER_LAGER = "fellesArter";
/** Artsmeldinger som ikke er sendt ennå (uten nett). */
const KØ_LAGER = "delingsKø";
const MAKS_KØ = 100;
const NETT_TIDSFRIST = 8000;

/** Svar fra serveren som betyr at meldingen aldri kan sendes: den tas ut av køen. */
const GIR_OPP = new Set([400, 403, 404, 413]);

const les = (nøkkel, standard) => {
	try {
		return JSON.parse(localStorage.getItem(nøkkel)) ?? standard;
	} catch {
		return standard;
	}
};
const skriv = (nøkkel, verdi) => {
	try {
		localStorage.setItem(nøkkel, JSON.stringify(verdi));
	} catch {
		// Fullt lager eller privat modus: det er bare en kopi, appen virker uten
	}
};

async function api(sti, valg = {}) {
	const ctrl = new AbortController();
	const tid = setTimeout(() => ctrl.abort(), NETT_TIDSFRIST);
	try {
		const res = await fetch(`${API}${sti}`, {
			...valg,
			signal: ctrl.signal,
			headers: { "Content-Type": "application/json", ...(valg.headers ?? {}) },
		});
		const data = await res.json().catch(() => ({}));
		return { status: res.status, ok: res.ok, data };
	} finally {
		clearTimeout(tid);
	}
}

// ---------- Arter ----------

/** To artsnavn er samme art (samme navn eller samme tegning, f.eks. «Brunørret» og «Ørret»). */
export function sammeArt(a, b) {
	const x = String(a ?? "").trim().toLowerCase();
	const y = String(b ?? "").trim().toLowerCase();
	if (!x || !y) return false;
	return x === y || (silhuettNøkkel(x) !== "fisk" && silhuettNøkkel(x) === silhuettNøkkel(y));
}

let fellesArter = les(ARTER_LAGER, { steder: {} }).steder ?? {};

/**
 * Godkjente arter brukerne har meldt på et sted: [{ art, antall, sist }]. Fra siste henting (også
 * uten nett); tom liste når ingen er meldt.
 */
export const meldteArter = (stedId) => fellesArter[stedId] ?? [];

/** Henter godkjente arter fra serveren. Feiler stille uten nett; da brukes forrige kopi. */
export async function hentFellesArter() {
	try {
		const { ok, data } = await api("/arter");
		if (!ok || typeof data?.steder !== "object") return false;
		fellesArter = data.steder;
		skriv(ARTER_LAGER, data);
		return true;
	} catch {
		return false;
	}
}

/** Forklaringen under artslista når brukerne har meldt arter der. */
export const MELDT_KILDE = "«Meldt av brukere» er fangster andre har delt, godkjent av appens eier – ikke kommunens eller GBIFs data.";

/** Merket på en art brukerne har meldt: antall meldinger og siste dag i verktøytipset. */
export const meldtMerke = (m) =>
	`<small class="art-meldt" title="${esc(`${m.antall} ${m.antall === 1 ? "melding" : "meldinger"}, sist ${m.sist ?? "ukjent dato"}`)}">Meldt av brukere${m.antall > 1 ? ` (${m.antall})` : ""}</small>`;

/**
 * Om en art er ny for stedet: ikke i kommunens eller GBIFs liste (`kjente`) og ikke godkjent fra
 * brukerne før. Bare da tilbys deling, så eieren slipper å godkjenne ørret i hvert vann.
 */
export function nyArtHer(art, stedId, kjente = []) {
	if (!String(art ?? "").trim() || !stedId) return false;
	return ![...kjente, ...meldteArter(stedId).map((m) => m.art)].some((k) => sammeArt(k, art));
}

/**
 * Legger en artsmelding i køen og prøver å sende den. Bare art, sted (id og navn) og dag sendes.
 * @param {{ art: string, sted: string, stedsnavn: string, dag: string }} melding
 */
export function meldArt({ art, sted, stedsnavn, dag }) {
	const kø = les(KØ_LAGER, []);
	if (!kø.some((m) => m.art === art && m.sted === sted && m.dag === dag)) kø.push({ art, sted, stedsnavn, dag });
	skriv(KØ_LAGER, kø.slice(-MAKS_KØ));
	return sendKø();
}

/** Antall artsmeldinger som venter på nett. */
export const iKø = () => les(KØ_LAGER, []).length;

let sender = null;
/** Sender det som ligger i køen. Det som ikke kom fram på grunn av nett eller fartsgrense, blir liggende. */
export function sendKø() {
	sender ??= (async () => {
		const kø = les(KØ_LAGER, []);
		const igjen = [];
		for (const m of kø) {
			try {
				const { ok, status } = await api("/art", { method: "POST", body: JSON.stringify(m) });
				if (!ok && !GIR_OPP.has(status)) igjen.push(m);
			} catch {
				igjen.push(m);
			}
		}
		// Nye meldinger kan ha kommet til mens vi sendte
		const nye = les(KØ_LAGER, []).filter((m) => !kø.some((k) => k.art === m.art && k.sted === m.sted && k.dag === m.dag));
		skriv(KØ_LAGER, [...igjen, ...nye]);
		return { sendt: kø.length - igjen.length, igjen: igjen.length + nye.length };
	})().finally(() => (sender = null));
	return sender;
}

// ---------- Turer ----------

/**
 * Melder inn en av dine egne turer (fra egne_turer). Bare navn, punktenes navn og posisjon,
 * linja og lengden sendes. Krever nett.
 * @returns {Promise<{ ok: boolean, melding: string }>}
 */
export async function meldTur({ navn, punkter, linje, km }) {
	try {
		const { ok, data } = await api("/tur", {
			method: "POST",
			body: JSON.stringify({ navn, km, linje, punkter: punkter.map((p) => ({ lng: p.lng, lat: p.lat, navn: p.navn })) }),
		});
		if (ok) return { ok: true, melding: "Turen er sendt. Den vises for alle når den er godkjent." };
		return { ok: false, melding: data?.feil ?? "Turen ble ikke sendt." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

/** Godkjente turer fra brukerne: [{ id, navn, km, punkter, linje, dato }]. Tom liste uten nett. */
export async function hentFellesTurer() {
	try {
		const { ok, data } = await api("/turer");
		return ok && Array.isArray(data?.turer) ? data.turer : [];
	} catch {
		return [];
	}
}

// ---------- Oppstart ----------

/** Henter godkjente arter og sender køen ved oppstart og når nettet kommer tilbake. */
export function startDeling(påNyeArter = () => {}) {
	const oppdater = async () => {
		if (iKø()) await sendKø();
		if (await hentFellesArter()) påNyeArter();
	};
	addEventListener("online", oppdater);
	return oppdater();
}
