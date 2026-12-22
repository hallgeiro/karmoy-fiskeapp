// Flo og fjære for sjøfiskeplassene, fra Kartverkets vannstandstjeneste (CC BY 4.0).
// Eieren 2026-12-18: «har fisketider noe å bety i sjø?» – i sjøen betyr tidevannet mye, så
// infoboksen for en sjøplass viser flo og fjære for akkurat den plassen: i dag, med valg for i
// morgen («Bruk bare i dag, men med valg for å se i morgen for å gjøre informasjonen ryddigere»).

import { esc } from "./felles.js";

// ---------- Konstanter ----------
export const TIDEVANN_KILDE = "https://vannstand.kartverket.no/tideapi_no.html";
const API = "https://vannstand.kartverket.no/tideapi.php";
/** Samme tabell via appens egen server, som mellomlagrer den (worker/vaer.js). Prøves først. */
const EGEN_API = "/api/tidevann";
const TIDSSONE = "Europe/Oslo";
const LAGRET_NØKKEL = "tidevann-";
const TIDSFRIST_MS = 8000;
const TIME_MS = 3600 * 1000;
const DØGN_MS = 24 * TIME_MS;
/** Henter fra et døgn før til to døgn etter nå, så hele i dag og i morgen er med uansett klokkeslett. */
const HENT_FØR_MS = DØGN_MS;
const HENT_ETTER_MS = 2 * DØGN_MS;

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

/** Datoen (ÅÅÅÅ-MM-DD) i norsk tid. */
const dato = (ms) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: TIDSSONE });
/** «16:36» i norsk tid. */
const klokke = (ms) => new Date(ms).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: TIDSSONE });

/** Flo og fjære i dag (`dag` = 0) eller i morgen (`dag` = 1), sett fra `nå`. */
export function tiderForDag(tider, nå, dag = 0) {
	const ønsket = dato(nå + dag * DØGN_MS);
	return tider.filter((t) => dato(t.tid) === ønsket);
}

/**
 * HTML for flo og fjære én dag, med knappene «I dag» og «I morgen» (data-tidevann-dag). Tider som
 * er passert i dag, vises svakere. En kort tekst når data mangler.
 */
export function tidevannHtml(data, nå = Date.now(), dag = 0) {
	const tider = data ? tiderForDag(data.tider, nå, dag) : [];
	if (!data?.tider.length) return `<p class="muted">Flo og fjære hentes fra Kartverket når du har nett.</p>`;
	const knapp = (d, tekst) => `<button type="button" data-tidevann-dag="${d}" aria-pressed="${d === dag}">${tekst}</button>`;
	const cm = data.tider.map((t) => t.cm);
	const forskjell = Math.round(Math.max(...cm) - Math.min(...cm));
	const liste = tider.length
		? `<ul class="tidevann">${tider
				.map((t) => `<li${t.tid < nå ? ' class="forbi"' : ""}><strong>${t.flo ? "Flo" : "Fjære"}</strong> kl. ${esc(klokke(t.tid))} <small>(${Math.round(t.cm)} cm)</small></li>`)
				.join("")}</ul>`
		: `<p class="muted">Ingen tider for ${dag ? "i morgen" : "i dag"} ennå.</p>`;
	return `<div class="tidevann-dager" role="group" aria-label="Velg dag">${knapp(0, "I dag")}${knapp(1, "I morgen")}</div>
		${liste}
		<p class="muted">Om lag ${forskjell} cm mellom flo og fjære her – lite tidevann. Høyde over sjøkartnull.
		<a href="${TIDEVANN_KILDE}" target="_blank" rel="noopener">Kilde: Kartverket</a> (beregnet, ikke målt).</p>`;
}

// ---------- Nettleser ----------

/**
 * Flo og fjære for en sjøplass i dag og i morgen. Lagres per plass, så svaret fra i dag vises uten
 * nett. null når ingenting finnes.
 */
export async function hentTidevann(p, nå = Date.now()) {
	const nøkkel = LAGRET_NØKKEL + p.id;
	let lagret = null;
	try {
		lagret = JSON.parse(localStorage.getItem(nøkkel));
	} catch {
		/* privat modus */
	}
	if (lagret?.hentet && dato(lagret.hentet) === dato(nå)) return lagret;
	const tid = (ms) => new Date(ms).toISOString().slice(0, 16);
	const q = new URLSearchParams({
		tide_request: "locationdata",
		lat: String(p.lat),
		lon: String(p.lng),
		datatype: "TAB",
		refcode: "CD",
		lang: "nb",
		fromtime: tid(nå - HENT_FØR_MS),
		totime: tid(nå + HENT_ETTER_MS),
		tzone: "0",
	});
	try {
		const hent = async (url) => {
			const svar = await fetch(url, { signal: AbortSignal.timeout(TIDSFRIST_MS) });
			if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
			return svar.text();
		};
		// Egen server først (færre kall til Kartverket); svarer den ikke, hentes tabellen rett fra kilden
		const xml = await hent(`${EGEN_API}?${new URLSearchParams({ lat: String(p.lat), lon: String(p.lng) })}`).catch(() => hent(`${API}?${q}`));
		const data = { ...lesTidevann(xml), hentet: nå };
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
