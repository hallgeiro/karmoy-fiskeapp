// Veien til vannet: kjørerute fra Esri routing, felles for det vanlige kartet og 3D.
import { KARMØY_OMRÅDE } from "./felles.js";
import { erVannVed } from "./vannkart.js";
//
// Esri sine ruter følger veinettet og slutter ved nærmeste vei, ofte 1–3 km fra vannet (Esri har
// ikke stiene i terrenget). Det siste stykket vises derfor som en stiplet rett linje med lengde,
// ikke som en sti vi ikke kjenner (eieren 2026-12-16). Startstedet er posisjonen din eller et sted
// du velger i kartet; uten startsted i nærheten av Karmøy lages ingen rute. Esri tillater ikke
// lagring av rutene, så de holdes bare i minnet mens de vises.

const RUTE_URL = "https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World/solve";
/** Klar farge som synes på både kart og flyfoto. */
export const RUTE_FARGE = "#ff2bd6";
export const RUTE_KANT = "#ffffff";
/** Kortere enn dette mellom veiens ende og vannet regnes som framme. */
const SISTE_STYKKE_MIN_M = 50;
const POSISJON_TIDSFRIST = 15000;
const MERIDIAN_M_PER_GRAD = 111320;
const STARTSTED_NØKKEL = "rute-startsted";
/** Steg (meter) og zoomnivå i Kartverket-kartet når strandkanten letes fram. */
const STRAND_STEG_M = 8;
const STRAND_ZOOM = 15;
/**
 * Gangfart (km/t) for gangtiden i terrenget: DNTs tommelfingerregel for merket sti i fjellet med
 * 10 kg sekk, uten pauser. DNT legger til 15 min per 100 m stigning; den har vi ikke med, for i det
 * vanlige kartet kjenner vi ikke høydene. Uten sti går det ofte saktere (eieren 2026-12-17).
 */
export const GANGFART_KMT = 3.5;
/** Gangtiden rundes opp til nærmeste så mange minutter; den er et grovt anslag. */
const GANGTID_STEG_MIN = 5;

// ---------- Ren logikk (testes i test/rute.spec.mjs) ----------

/** Avstand i meter mellom to punkter { lng, lat } (flat tilnærming; godt nok over noen mil). */
export function avstandM(a, b) {
	const dx = (a.lng - b.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
	return Math.hypot(dx, a.lat - b.lat) * MERIDIAN_M_PER_GRAD;
}

/** Om et punkt { lng, lat } ligger innenfor området appen dekker. */
export function innenforOmrådet({ lng, lat }) {
	const [[v, s], [ø, n]] = KARMØY_OMRÅDE;
	return lng >= v && lng <= ø && lat >= s && lat <= n;
}

/** Rett stykke i terrenget mellom to punkter [lng, lat], eller null når det er for kort til å vises. */
function terrengStykke(a, b) {
	const m = avstandM({ lng: a[0], lat: a[1] }, { lng: b[0], lat: b[1] });
	return m >= SISTE_STYKKE_MIN_M ? { fra: a, til: b, km: m / 1000 } : null;
}

/**
 * Leser Esri-svaret (f=json, outSR=4326) til { vei, km, minutter, første, siste }. `vei` er
 * punktene [lng, lat] langs veien. `første` (fra startstedet til veien) og `siste` (fra veiens ende
 * til vannet) er rette stykker i terrenget, eller null. Ligger startstedet nærmere vannet enn noen
 * vei, gir Esri en tom rute; da er `vei` tom og hele strekningen ett stykke i terrenget.
 */
export function lesEsriRute(svar, fra, til) {
	if (svar?.error) throw new Error(svar.error.message || `Esri-feil ${svar.error.code}`);
	const rute = svar?.routes?.features?.[0];
	if (!rute) throw new Error("Esri fant ingen rute");
	const start = [fra.lng, fra.lat];
	const mål = [til.lng, til.lat];
	const vei = (rute.geometry?.paths ?? []).flat();
	if (vei.length < 2) return { vei: [], km: 0, minutter: 0, første: null, siste: terrengStykke(start, mål) };
	return {
		vei,
		km: rute.attributes.Total_Kilometers,
		minutter: rute.attributes.Total_TravelTime,
		første: terrengStykke(start, vei[0]),
		siste: terrengStykke(vei[vei.length - 1], mål),
	};
}

const tall = (x, desimaler) => x.toLocaleString("nb", { maximumFractionDigits: desimaler, minimumFractionDigits: desimaler });

/** Kort tekst om ruta, f.eks. «Kjøring ca. 7 min (4,6 km), så ca. 3,0 km i terrenget uten vei.» */
export function ruteTekst(rute) {
	const RETT = "(rett linje, ikke sti)";
	if (!rute.vei.length) {
		return rute.siste ? `Ingen vei å kjøre herfra: ca. ${tall(rute.siste.km, 1)} km i terrenget til vannkanten ${RETT}, ${gangtidTekst(rute.siste.km)}.` : "Du er framme.";
	}
	const deler = [];
	if (rute.første) deler.push(`ca. ${tall(rute.første.km, 1)} km til veien (${gangtidTekst(rute.første.km)})`);
	deler.push(`kjøring ca. ${Math.max(1, Math.round(rute.minutter))} min (${tall(rute.km, 1)} km)`);
	if (rute.siste) deler.push(`så ca. ${tall(rute.siste.km, 1)} km i terrenget til vannkanten ${RETT}, ${gangtidTekst(rute.siste.km)}`);
	const tekst = deler.join(", ");
	return `${tekst[0].toUpperCase()}${tekst.slice(1)}.`;
}

/** Gangtid i minutter for `km` i terrenget (GANGFART_KMT), rundet opp til GANGTID_STEG_MIN. */
export function gangMinutter(km) {
	const minutter = (km / GANGFART_KMT) * 60;
	return Math.max(GANGTID_STEG_MIN, Math.ceil(minutter / GANGTID_STEG_MIN) * GANGTID_STEG_MIN);
}

/** «ca. 50 min å gå» eller «ca. 1 t 25 min å gå». */
function gangtidTekst(km) {
	const min = gangMinutter(km);
	if (min < 60) return `ca. ${min} min å gå`;
	const rest = min % 60;
	return `ca. ${Math.floor(min / 60)} t${rest ? ` ${rest} min` : ""} å gå`;
}

/** Hele strekningen som én linje av [lng, lat]: første stykke, veien og siste stykke. */
export function heleLinja(rute) {
	const linje = [...(rute.første ? [rute.første.fra] : []), ...rute.vei];
	if (rute.siste) linje.push(...(linje.length ? [] : [rute.siste.fra]), rute.siste.til);
	return linje;
}

/** Ruta som GeoJSON: veien (type «vei») og rette stykker i terrenget (type «terreng»). */
export function ruteSomGeojson(rute) {
	const linje = (coordinates, type) => ({ type: "Feature", properties: { type }, geometry: { type: "LineString", coordinates } });
	const features = [];
	if (rute.vei.length) features.push(linje(rute.vei, "vei"));
	for (const stykke of [rute.første, rute.siste]) if (stykke) features.push(linje([stykke.fra, stykke.til], "terreng"));
	return { type: "FeatureCollection", features };
}

/** Kompassretning i grader (0 = nord) fra a til b, punktene som [lng, lat]. */
export function retning(a, b) {
	const dx = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
	return ((Math.atan2(dx, b[1] - a[1]) * 180) / Math.PI + 360) % 360;
}

/**
 * Punkter med jevn avstand (`stegM` meter) langs en linje av [lng, lat], med første og siste
 * punkt. Brukes til «Fly veien», så kameraet beveger seg like fort langs hele veien.
 */
export function jevnePunkter(linje, stegM) {
	const ut = [linje[0]];
	let igjen = stegM;
	for (let i = 1; i < linje.length; i++) {
		let [ax, ay] = linje[i - 1];
		const [bx, by] = linje[i];
		let lengde = avstandM({ lng: ax, lat: ay }, { lng: bx, lat: by });
		while (lengde >= igjen && lengde > 0) {
			const t = igjen / lengde;
			ax += (bx - ax) * t;
			ay += (by - ay) * t;
			ut.push([ax, ay]);
			lengde -= igjen;
			igjen = stegM;
		}
		igjen -= lengde;
	}
	const siste = linje[linje.length - 1];
	const forrige = ut[ut.length - 1];
	if (forrige[0] !== siste[0] || forrige[1] !== siste[1]) ut.push(siste);
	return ut;
}

/**
 * Strandkanten langs et rett stykke: går fra `til` (vannets punkt, ute i vannet) mot `fra` i steg
 * på `stegM` meter og gir det første punktet som ikke er vann. Baklengs, så et annet vann på veien
 * ikke stopper linja. Er `til` ikke vann (eller kartet mangler), blir `til` stående.
 * `erVann` er en (async) sjekk for et punkt [lng, lat] som gir true, false eller null.
 */
export async function finnStrandkant(fra, til, erVann, stegM = STRAND_STEG_M) {
	const punkter = jevnePunkter([til, fra], stegM);
	if ((await erVann(punkter[0])) !== true) return til;
	for (let i = 1; i < punkter.length; i++) {
		const vann = await erVann(punkter[i]);
		if (vann === null) return til;
		if (!vann) return punkter[i];
	}
	return til;
}

/** Lar det siste stykket i terrenget slutte ved strandkanten (Kartverkets kart), og regner om lengden. */
async function sluttVedStrandkanten(rute) {
	if (!rute.siste) return rute;
	const kant = await finnStrandkant(rute.siste.fra, rute.siste.til, (p) => erVannVed(p, STRAND_ZOOM));
	const m = avstandM({ lng: rute.siste.fra[0], lat: rute.siste.fra[1] }, { lng: kant[0], lat: kant[1] });
	return { ...rute, siste: m >= SISTE_STYKKE_MIN_M ? { fra: rute.siste.fra, til: kant, km: m / 1000 } : null };
}

// ---------- Nettleser ----------

/** Henter kjøreruta fra `fra` til `til` ({ lng, lat }) hos Esri. */
export async function hentRute(fra, til, nøkkel) {
	const q = new URLSearchParams({
		f: "json",
		outSR: "4326",
		returnDirections: "false",
		stops: `${fra.lng},${fra.lat};${til.lng},${til.lat}`,
		token: nøkkel,
	});
	const svar = await fetch(`${RUTE_URL}?${q}`);
	if (!svar.ok) throw new Error(`Esri svarte ${svar.status}`);
	return sluttVedStrandkanten(lesEsriRute(await svar.json(), fra, til));
}

/** Posisjonen din som { lng, lat }; avviser med en norsk melding hvis den ikke kan hentes. */
export function hentPosisjon() {
	return new Promise((ok, avvis) => {
		if (!navigator.geolocation) return avvis(new Error("Nettleseren kan ikke finne posisjonen din."));
		navigator.geolocation.getCurrentPosition(
			(p) => ok({ lng: p.coords.longitude, lat: p.coords.latitude }),
			(e) => avvis(new Error(e.code === e.PERMISSION_DENIED ? "Du har ikke gitt lov til å bruke posisjonen." : "Fant ikke posisjonen din.")),
			{ enableHighAccuracy: true, timeout: POSISJON_TIDSFRIST, maximumAge: 60000 },
		);
	});
}

/** Sist valgte startsted i kartet ({ lng, lat }), eller null. Lagres bare på denne enheten. */
export function lesStartsted() {
	try {
		const s = JSON.parse(localStorage.getItem(STARTSTED_NØKKEL));
		return s && Number.isFinite(s.lng) && Number.isFinite(s.lat) ? s : null;
	} catch {
		return null;
	}
}

export function lagreStartsted(sted) {
	try {
		localStorage.setItem(STARTSTED_NØKKEL, JSON.stringify({ lng: sted.lng, lat: sted.lat }));
	} catch {
		/* privat modus */
	}
}
