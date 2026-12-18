// Flo og fjære for sjøfiskeplassene, fra Kartverkets vannstandstjeneste (CC BY 4.0).
// Eieren 2026-12-18: «har fisketider noe å bety i sjø?» – i sjøen betyr tidevannet mye, så
// infoboksen for en sjøplass viser de neste flo- og fjæretidene for akkurat den plassen.
// Tidevannet er lite rundt Karmøy (om lag 30 cm mellom flo og fjære), og teksten sier det.

import { esc } from "./felles.js";

// ---------- Konstanter ----------
export const TIDEVANN_KILDE = "https://vannstand.kartverket.no/tideapi_no.html";
const API = "https://vannstand.kartverket.no/tideapi.php";
/** Så mange timer fram hentes og vises. */
const TIMER_FRAM = 30;
/** Så mange flo/fjære vises. */
const MAKS_TIDER = 4;
const LAGRET_NØKKEL = "tidevann-";
const TIDSFRIST_MS = 8000;
const TIME_MS = 3600 * 1000;

// ---------- Ren logikk (testes i test/tidevann.spec.mjs) ----------

/**
 * Leser Kartverkets svar (datatype TAB, XML) til { tider: [{ tid, cm, flo }], stasjon }. `tid` er
 * millisekunder, `flo` er true for flo (high) og false for fjære (low). Tom liste uten data.
 */
export function lesTidevann(xml) {
	const tider = [...xml.matchAll(/<waterlevel value="(-?[\d.]+)" time="([^"]+)" flag="(high|low)"\s*\/>/g)].map((m) => ({
		tid: Date.parse(m[2]),
		cm: Number(m[1]),
		flo: m[3] === "high",
	}));
	const stasjon = xml.match(/<location [^>]*descr="([^"]*)"/)?.[1] ?? "";
	return { tider, stasjon };
}

/** De neste tidene etter `nå`, høyst MAKS_TIDER. */
export function nesteTider(tider, nå) {
	return tider.filter((t) => t.tid >= nå).slice(0, MAKS_TIDER);
}

/** «kl. 16.36» i norsk tid. */
const klokke = (ms) => new Date(ms).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" });
/** «i dag», «i morgen» eller ukedag. */
function dag(ms, nå) {
	const d = (x) => new Date(x).toLocaleDateString("nb-NO", { timeZone: "Europe/Oslo" });
	if (d(ms) === d(nå)) return "i dag";
	if (d(ms) === d(nå + 24 * TIME_MS)) return "i morgen";
	return new Date(ms).toLocaleDateString("nb-NO", { weekday: "long", timeZone: "Europe/Oslo" });
}

/** HTML for flo og fjære, eller en kort tekst når data mangler. */
export function tidevannHtml(data, nå = Date.now()) {
	const neste = data ? nesteTider(data.tider, nå) : [];
	if (!neste.length) return `<p class="muted">Flo og fjære hentes fra Kartverket når du har nett.</p>`;
	const cm = data.tider.map((t) => t.cm);
	const forskjell = Math.round(Math.max(...cm) - Math.min(...cm));
	return `<ul class="tidevann">${neste
		.map((t) => `<li><strong>${t.flo ? "Flo" : "Fjære"}</strong> ${esc(dag(t.tid, nå))} kl. ${esc(klokke(t.tid))} <small>(${Math.round(t.cm)} cm)</small></li>`)
		.join("")}</ul>
		<p class="muted">Om lag ${forskjell} cm mellom flo og fjære her – lite tidevann.
		Høyde over sjøkartnull. <a href="${TIDEVANN_KILDE}" target="_blank" rel="noopener">Kilde: Kartverket</a> (beregnet, ikke målt).</p>`;
}

// ---------- Nettleser ----------

/**
 * Flo og fjære for en sjøplass de neste TIMER_FRAM timene. Lagres per plass, så det siste svaret
 * vises uten nett (så lenge tidene ikke er passert). null når ingenting finnes.
 */
export async function hentTidevann(p, nå = Date.now()) {
	const nøkkel = LAGRET_NØKKEL + p.id;
	let lagret = null;
	try {
		lagret = JSON.parse(localStorage.getItem(nøkkel));
	} catch {
		/* privat modus */
	}
	if (lagret && nesteTider(lagret.tider, nå).length >= MAKS_TIDER) return lagret;
	const tid = (ms) => new Date(ms).toISOString().slice(0, 16);
	const q = new URLSearchParams({
		tide_request: "locationdata",
		lat: String(p.lat),
		lon: String(p.lng),
		datatype: "TAB",
		refcode: "CD",
		lang: "nb",
		fromtime: tid(nå - TIME_MS),
		totime: tid(nå + TIMER_FRAM * TIME_MS),
		tzone: "0",
	});
	try {
		const svar = await fetch(`${API}?${q}`, { signal: AbortSignal.timeout(TIDSFRIST_MS) });
		if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
		const data = lesTidevann(await svar.text());
		if (!data.tider.length) return lagret;
		try {
			localStorage.setItem(nøkkel, JSON.stringify(data));
		} catch {
			/* full eller privat */
		}
		return data;
	} catch {
		return lagret;
	}
}
