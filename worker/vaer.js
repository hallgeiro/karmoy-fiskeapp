/**
 * Værvarsel og flo og fjære via appens egen server (plans/serverdel-videre.md, del G). Appen ber om
 * /api/vaer og /api/tidevann, og Workeren henter svaret fra Open-Meteo eller Kartverket første gang
 * og lagrer det en kort stund i Cloudflares hurtigbuffer. Alle som spør i mellomtiden, får samme
 * svar, så færre kall går ut til kildene. Svarene sendes videre uendret; appen leser dem som før,
 * og går rett til kilden hvis serveren ikke svarer (public/varsel.js, public/tidevann.js).
 *
 * /api/farevarsel er farevarslene fra Meteorologisk institutt, på samme måte, men uten direkte reserve.
 *
 * Kilder og lisens: Open-Meteo, Meteorologisk institutt og Kartverkets vannstandstjeneste (alle
 * CC BY 4.0), som i kildetabellen i DESIGN.md.
 */

import { KOMMUNER, SERVER_TIDEVANN_OMRÅDE, STANDARD_KOMMUNE } from "../public/kommuner.js";

// ---------- Oppsett ----------

/**
 * Kommunen værvarselet gjelder: `?kommune=<id>` fra appen, ellers standardkommunen (eldre versjoner
 * av appen spør uten). Bare kommunene i lista godtas, så Workeren ikke henter vær for vilkårlige steder.
 */
export function værKommune(url) {
	const ønsket = url.searchParams.get("kommune") ?? STANDARD_KOMMUNE;
	return KOMMUNER.find((k) => k.id === ønsket && k.værpunkt) ?? null;
}
const VÆR_URL = "https://api.open-meteo.com/v1/forecast";
/** I dag og de to neste dagene, og i går for trykkendringer (samme spørring som appen brukte). */
const VÆR_SPØRRING = { hourly: "surface_pressure,temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation", wind_speed_unit: "ms", timezone: "auto", timeformat: "unixtime", past_days: "1", forecast_days: "3" };
/** Varselet for ett sted (en tur eller en sjøplass): i dag og i morgen, med vindkast. */
const STEDSVÆR_SPØRRING = { hourly: "surface_pressure,temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,precipitation", wind_speed_unit: "ms", timezone: "auto", timeformat: "unixtime", forecast_days: "2" };
/** Appen regner et varsel som ferskt i 30 minutter; serveren holder det halvparten så lenge. */
const VÆR_LEVETID_S = 15 * 60;

/** Farevarslene fra Meteorologisk institutt som gjelder ett punkt (MetAlerts, GeoJSON). */
const FAREVARSEL_URL = "https://api.met.no/weatherapi/metalerts/2.0/current.json";
/** Vilkårene hos api.met.no krever at tjenesten sier hvem den er. Bare appens navn og offentlige adresse. */
const FAREVARSEL_HODER = { "User-Agent": "TurOgFisk/1.0 https://turogfisk.no" };
/** Kilden oppdaterer seg hvert annet minutt; fem minutter gir ferske varsler uten unødige kall. */
const FAREVARSEL_LEVETID_S = 5 * 60;

const TIDEVANN_URL = "https://vannstand.kartverket.no/tideapi.php";
/** Flo og fjære er beregnet på forhånd og endrer seg ikke i løpet av dagen. */
const TIDEVANN_LEVETID_S = 6 * 3600;
const DØGN_MS = 24 * 3600 * 1000;
/** Fra i går til tre døgn fram (hele døgn i UTC), så i dag og i morgen alltid er med. */
const TIDEVANN_FØR_DØGN = 1;
const TIDEVANN_ETTER_DØGN = 3;
/** Haugalandet med margin (kommuner.js); tidevann for andre steder hentes ikke. */
const OMRÅDE = SERVER_TIDEVANN_OMRÅDE;
/** Posisjonen rundes til to desimaler (om lag 1 km), så plasser nær hverandre deler svar. */
const POSISJON_DESIMALER = 2;

const TIDSFRIST_MS = 8000;

// ---------- Ren logikk (testes i test/vaer.spec.mjs) ----------

/** Adressen til Open-Meteo for værvarselet over kommunen: ett punkt midt i den, det samme som appen bruker (STED i public/varsel.js). */
export function værKilde(kommune = KOMMUNER.find((k) => k.id === STANDARD_KOMMUNE)) {
	return `${VÆR_URL}?${new URLSearchParams({ latitude: String(kommune.værpunkt.lat), longitude: String(kommune.værpunkt.lng), ...VÆR_SPØRRING })}`;
}

/** Adressen til Open-Meteo for varselet på ett sted (posisjonen fra lesPosisjon). */
export function stedsværKilde({ lat, lon }) {
	return `${VÆR_URL}?${new URLSearchParams({ latitude: lat, longitude: lon, ...STEDSVÆR_SPØRRING })}`;
}

/** Adressen til Meteorologisk institutt for farevarslene som gjelder posisjonen nå. */
export const farevarselKilde = ({ lat, lon }) => `${FAREVARSEL_URL}?${new URLSearchParams({ lat, lon })}`;

/**
 * Leser lat og lon fra /api/tidevann?lat=…&lon=… og runder dem. Gir null når de mangler eller er
 * utenfor området appen dekker.
 */
export function lesPosisjon(url) {
	const tall = (navn) => (/^-?\d{1,3}(\.\d{1,8})?$/.test(url.searchParams.get(navn) ?? "") ? Number(url.searchParams.get(navn)) : NaN);
	const [lat, lon] = [tall("lat"), tall("lon")];
	if (!(lat >= OMRÅDE.sør && lat <= OMRÅDE.nord && lon >= OMRÅDE.vest && lon <= OMRÅDE.øst)) return null;
	return { lat: lat.toFixed(POSISJON_DESIMALER), lon: lon.toFixed(POSISJON_DESIMALER) };
}

/** Adressen til Kartverket for flo og fjære ved posisjonen, for døgnene rundt `nå`. */
export function tidevannKilde({ lat, lon }, nå = new Date()) {
	const midnatt = Date.UTC(nå.getUTCFullYear(), nå.getUTCMonth(), nå.getUTCDate());
	const tid = (ms) => new Date(ms).toISOString().slice(0, 16);
	const q = new URLSearchParams({
		tide_request: "locationdata",
		lat,
		lon,
		datatype: "TAB",
		refcode: "CD",
		lang: "nb",
		fromtime: tid(midnatt - TIDEVANN_FØR_DØGN * DØGN_MS),
		totime: tid(midnatt + TIDEVANN_ETTER_DØGN * DØGN_MS),
		tzone: "0",
	});
	return `${TIDEVANN_URL}?${q}`;
}

// ---------- Forespørselen ----------

const STIER = ["/api/vaer", "/api/tidevann", "/api/farevarsel"];

const feil = (tekst, status) => new Response(tekst, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Henter `kildeUrl` og lagrer svaret under `nøkkel` i `levetid` sekunder. Bare svar med innholdstypen
 * som begynner på `type`, lagres og sendes videre.
 */
async function mellomlagret({ nøkkel, kildeUrl, levetid, type, hoder = {} }, { cache, ventPå = () => {}, hent = fetch }) {
	const forespørsel = new Request(nøkkel);
	const lagret = await cache?.match(forespørsel);
	if (lagret) return lagret;
	let svar;
	try {
		svar = await hent(kildeUrl, { headers: hoder, signal: AbortSignal.timeout(TIDSFRIST_MS) });
	} catch {
		return feil("Kilden svarer ikke.", 502);
	}
	const fikk = svar.headers.get("Content-Type") ?? "";
	if (!svar.ok || !fikk.includes(type)) return feil("Kilden ga ikke et gyldig svar.", 502);
	const ut = new Response(svar.body, { status: 200, headers: { "Content-Type": fikk, "Cache-Control": `public, max-age=${levetid}` } });
	if (cache) ventPå(cache.put(forespørsel, ut.clone()));
	return ut;
}

/**
 * Svarer på GET /api/vaer, GET /api/tidevann og GET /api/farevarsel, eller gir null for andre adresser. `cache` er
 * Cloudflares hurtigbuffer (caches.default), `ventPå` er ctx.waitUntil; begge kan byttes ut i testene.
 * @param {Request} request
 * @param {{ cache?: Cache, ventPå?: (p: Promise<unknown>) => void, hent?: typeof fetch, nå?: Date }} [valg]
 * @returns {Promise<Response | null>}
 */
export async function svarVær(request, valg = {}) {
	const url = new URL(request.url);
	if (!STIER.includes(url.pathname)) return null;
	if (request.method !== "GET") return feil("Bare GET.", 405);
	const forStedet = url.pathname === "/api/vaer" && url.searchParams.has("lat");
	if (url.pathname === "/api/vaer" && !forStedet) {
		const kommune = værKommune(url);
		if (!kommune) return feil("Ukjent kommune.", 400);
		return mellomlagret({ nøkkel: `${url.origin}/api/vaer/${kommune.id}`, kildeUrl: værKilde(kommune), levetid: VÆR_LEVETID_S, type: "json" }, valg);
	}
	const posisjon = lesPosisjon(url);
	if (!posisjon) return feil("Posisjonen mangler eller er utenfor området appen dekker.", 400);
	if (forStedet) return mellomlagret({ nøkkel: `${url.origin}/api/vaer/${posisjon.lat}/${posisjon.lon}`, kildeUrl: stedsværKilde(posisjon), levetid: VÆR_LEVETID_S, type: "json" }, valg);
	if (url.pathname === "/api/farevarsel") {
		return mellomlagret({ nøkkel: `${url.origin}/api/farevarsel/${posisjon.lat}/${posisjon.lon}`, kildeUrl: farevarselKilde(posisjon), levetid: FAREVARSEL_LEVETID_S, type: "json", hoder: FAREVARSEL_HODER }, valg);
	}
	const nå = valg.nå ?? new Date();
	// Dagen er med i nøkkelen, så et svar fra i går aldri brukes i dag
	const nøkkel = `${url.origin}/api/tidevann/${posisjon.lat}/${posisjon.lon}/${nå.toISOString().slice(0, 10)}`;
	return mellomlagret({ nøkkel, kildeUrl: tidevannKilde(posisjon, nå), levetid: TIDEVANN_LEVETID_S, type: "xml" }, valg);
}
