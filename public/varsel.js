// Værvarselet for den valgte kommunen fra Open-Meteo, felles for «Fisketider» og 3D.
// Varselet lagres på telefonen, så siste varsel kan brukes uten nett.

import { KOMMUNE_ID, KOMMUNE_NAVN, TIDSSONE, VÆRPUNKT } from "./kommune.js";

/** Ett punkt midt i kommunen (kommune.js); varselet gjelder hele kommunen. */
export const STED = { navn: `${KOMMUNE_NAVN} kommune`, ...VÆRPUNKT, tidssone: TIDSSONE };
const VARSEL_URL = "https://api.open-meteo.com/v1/forecast";
/** Samme varsel via appens egen server, som mellomlagrer det (worker/vaer.js). Prøves først. */
const VARSEL_EGEN_URL = `/api/vaer?kommune=${KOMMUNE_ID}`;
const NETT_TIDSFRIST_MS = 10000;
/** Dager framover i varselet: i dag og de to neste (samme som tabellen i Fisketider). */
const VARSEL_DAGER = 3;
/** Varselet hentes på nytt når det er eldre enn dette. */
export const VARSEL_GYLDIG_MS = 30 * 60000;
/** Et lagret varsel brukes uten nett så lenge det ikke er eldre enn dette. */
const VARSEL_LAGRET_MAKS_MS = 3 * 86400000;
const NØKKEL_VARSEL = "fisketider-varsel";
const TIME_MS = 3600000;

// ---------- Ren logikk (testes i test/varsel.spec.mjs) ----------

/**
 * Været i timen nærmest tidspunktet `ms`: skydekke (%), nedbør (mm), vind (m/s), vindretning (grader,
 * der vinden kommer fra) og temperatur (°C). null hvis varselet mangler eller ikke dekker tidspunktet.
 */
export function værVed(varsel, ms) {
	const tider = varsel?.tider;
	if (!Array.isArray(tider) || !tider.length) return null;
	let i = 0;
	for (let j = 1; j < tider.length; j++) if (Math.abs(tider[j] - ms) < Math.abs(tider[i] - ms)) i = j;
	if (Math.abs(tider[i] - ms) > TIME_MS) return null;
	const verdi = (liste) => (Array.isArray(liste) && Number.isFinite(liste[i]) ? liste[i] : null);
	return { tid: tider[i], sky: verdi(varsel.sky), nedbør: verdi(varsel.nedbør), vind: verdi(varsel.vind), vindretning: verdi(varsel.vindretning), temp: verdi(varsel.temp) };
}

// ---------- Nettleser ----------

function lesLagret(nøkkel) {
	try {
		return JSON.parse(localStorage.getItem(nøkkel));
	} catch {
		return null; // ingenting lagret, eller lagring er ikke tilgjengelig
	}
}
function lagre(nøkkel, verdi) {
	try {
		localStorage.setItem(nøkkel, JSON.stringify(verdi));
	} catch {
		/* varselet gjelder da bare til siden lastes på nytt */
	}
}

const varselNøkkel = (s) => `${s.lat.toFixed(2)},${s.lng.toFixed(2)}`;

async function hentJson(url) {
	const stopp = new AbortController();
	const frist = setTimeout(() => stopp.abort(), NETT_TIDSFRIST_MS);
	try {
		const svar = await fetch(url, { signal: stopp.signal });
		if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
		return await svar.json();
	} finally {
		clearTimeout(frist);
	}
}

/** Timeserie for lufttrykk, temperatur, vind, skydekke og nedbør: i går (for trykkendringer), i dag og to dager framover. */
async function hentVarsel(s) {
	const q = new URLSearchParams({ latitude: s.lat, longitude: s.lng, hourly: "surface_pressure,temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation", wind_speed_unit: "ms", timezone: "auto", timeformat: "unixtime", past_days: 1, forecast_days: VARSEL_DAGER });
	// Egen server først (færre kall til Open-Meteo); svarer den ikke, hentes varselet rett fra kilden
	const j = await hentJson(VARSEL_EGEN_URL).catch(() => hentJson(`${VARSEL_URL}?${q}`));
	return lesVarsel(j);
}

/** Svaret fra Open-Meteo på appens form. Kaster feil når tidene eller lufttrykket mangler. */
function lesVarsel(j) {
	const h = j?.hourly;
	const gyldig = Array.isArray(h?.time) && h.time.length > 24 && h.time.every(Number.isFinite) && Array.isArray(h.surface_pressure) && h.surface_pressure.length === h.time.length;
	if (!gyldig) throw new Error("Uventet svar fra værtjenesten");
	const valgfri = (liste) => (Array.isArray(liste) && liste.length === h.time.length ? liste : null);
	return {
		tider: h.time.map((t) => t * 1000),
		trykk: h.surface_pressure,
		temp: Array.isArray(h.temperature_2m) && h.temperature_2m.length === h.time.length ? h.temperature_2m : h.time.map(() => null),
		// Vind, skydekke og nedbør er tilleggsdata: mangler de, vises resten som før
		vind: valgfri(h.wind_speed_10m),
		kast: valgfri(h.wind_gusts_10m),
		vindretning: valgfri(h.wind_direction_10m),
		sky: valgfri(h.cloud_cover),
		nedbør: valgfri(h.precipitation),
		tidssone: typeof j.timezone === "string" ? j.timezone : STED.tidssone,
		hentet: Date.now(),
		fraCache: false,
	};
}

/** Varselet for ett punkt i kartet, i dag og i morgen, med vindkast. Lagres ikke på telefonen. Kaster feil uten nett. */
export async function hentStedsvarsel({ lat, lng }) {
	const posisjon = { lat: lat.toFixed(2), lon: lng.toFixed(2) };
	const q = new URLSearchParams({ latitude: posisjon.lat, longitude: posisjon.lon, hourly: "surface_pressure,temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,precipitation", wind_speed_unit: "ms", timezone: "auto", timeformat: "unixtime", forecast_days: 2 });
	return lesVarsel(await hentJson(`/api/vaer?${new URLSearchParams(posisjon)}`).catch(() => hentJson(`${VARSEL_URL}?${q}`)));
}

/** Farevarslene fra Meteorologisk institutt som gjelder ett punkt i kartet (GeoJSON). Kaster feil når de ikke kan hentes. */
export async function hentFarevarsler({ lat, lng }) {
	const svar = await hentJson(`/api/farevarsel?${new URLSearchParams({ lat: lat.toFixed(2), lon: lng.toFixed(2) })}`);
	if (!Array.isArray(svar?.features)) throw new Error("Uventet svar om farevarsler");
	return svar.features;
}

/** Siste lagrede varsel for stedet, eller null hvis det ikke finnes eller er for gammelt. */
export function lagretVarsel(s = STED) {
	const c = lesLagret(NØKKEL_VARSEL);
	if (!c || c.nøkkel !== varselNøkkel(s) || !Array.isArray(c.varsel?.tider) || Date.now() - c.varsel.hentet > VARSEL_LAGRET_MAKS_MS) return null;
	return { ...c.varsel, fraCache: true };
}

/** Henter varselet for kommunen og lagrer det. Kaster feil uten nett. */
export async function hentOgLagreVarsel() {
	const varsel = await hentVarsel(STED);
	lagre(NØKKEL_VARSEL, { nøkkel: varselNøkkel(STED), varsel });
	return varsel;
}

/** Et ferskt varsel: det lagrede hvis det er nyere enn VARSEL_GYLDIG_MS, ellers hentet på nytt (lagret uten nett). */
export async function ferskVarsel() {
	const lagret = lagretVarsel();
	if (lagret && Date.now() - lagret.hentet < VARSEL_GYLDIG_MS) return lagret;
	try {
		return await hentOgLagreVarsel();
	} catch {
		return lagret;
	}
}
