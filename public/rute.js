// Veien til vannet: kjørerute fra Esri routing, felles for det vanlige kartet og 3D.
import { START_OMRÅDE } from "./kommuner.js";
import { erVannVed } from "./vannkart.js";
//
// Esri sine ruter følger veinettet og slutter ved nærmeste vei, ofte 1–3 km fra vannet (Esri har
// ikke stiene i terrenget). Det siste stykket følger derfor stiene i kartet fram til vannkanten
// (gangveiLangsStier i gatur.js; eieren 2026-12-25: «ruten skal følge stier til vannet»), og er en rett
// linje bare når kartet mangler eller vannet ikke kan nås. Startstedet er posisjonen din eller et sted
// du velger i kartet; uten startsted på Haugalandet (START_OMRÅDE) lages ingen rute. Esri tillater ikke
// lagring av rutene, så de holdes bare i minnet mens de vises.

const RUTE_URL = "https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World/solve";
/** Klar farge som synes på både kart og flyfoto. */
export const RUTE_FARGE = "#ff2bd6";
export const RUTE_KANT = "#ffffff";
/** Kortere enn dette mellom veiens ende og vannet regnes som framme. */
const SISTE_STYKKE_MIN_M = 50;
const POSISJON_TIDSFRIST = 15000;
const MERIDIAN_M_PER_GRAD = 111320;
/** Luft (grader) mellom veien og kartets yttergrense, så hele veien får plass over ruteboksen nederst. */
const RUTE_MARG_GRADER = 0.4;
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
/**
 * Flere rutevalg (eieren 2026-12-18: ruta kom fra feil side av Nedre Buadalsvatnet). Esri flytter et
 * mål til nærmeste vei; mål midt i vannet gir derfor bare veien nærmest midten. Vi ber i tillegg om
 * ruter til punkter i åtte retninger, så langt ut fra midten, og lar gåstykket gå derfra til vannet. I tillegg
 * kommer stedene der stiene til vannet møter veien (stistarterTil i gatur.js, høyst åtte).
 */
const RETNINGER = ["nord", "nordøst", "øst", "sørøst", "sør", "sørvest", "vest", "nordvest"];
const MÅL_AVSTANDER_M = [600, 1500];
/** Ruter som ender ved veien innenfor så mange meter fra hverandre, regnes som samme rute. */
const SAMME_VEI_M = 150;
/** Så mange av de raskeste rutene (regnet i luftlinje) får regnet ut gåstykket før de beste velges. */
const MAKS_KANDIDATER = 10;
/** Så mange rutevalg vises høyst. */
export const MAKS_RUTEVALG = 5;
/** To ruter fra samme side er samme rute når gåstykkene når vannet innenfor så mange meter fra hverandre. */
const SAMME_ANKOMST_M = 200;
/** To linjer nærmere hverandre enn dette (meter) er samme vei eller sti. */
const SAMME_LINJE_M = 20;
const LINJE_STEG_M = 10;
/** Går mer enn så stor del av gåstykket på sti eller vei i kartet, sier teksten bare «langs stier i kartet». */
const HELT_PÅ_STI = 0.9;
/** Mindre enn dette, og teksten sier at det ikke er sti i kartet. */
const NESTEN_UTEN_STI = 0.1;

// ---------- Ren logikk (testes i test/rute.spec.mjs) ----------

/** Avstand i meter mellom to punkter { lng, lat } (flat tilnærming; godt nok over noen mil). */
export function avstandM(a, b) {
	const dx = (a.lng - b.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
	return Math.hypot(dx, a.lat - b.lat) * MERIDIAN_M_PER_GRAD;
}

/**
 * Stedene ({ lng, lat }) som ligger innen `radiusM` meter fra et av `punkter` ([lng, lat]: ett punkt
 * eller en hel linje), de nærmeste først og høyst `maks`. Brukes til navnelappene i 3D.
 */
export function stederNær(steder, punkter, { radiusM, maks }) {
	const avstandTil = (s) => {
		let minst = Infinity;
		for (const [lng, lat] of punkter) minst = Math.min(minst, avstandM(s, { lng, lat }));
		return minst;
	};
	return steder
		.map((s) => ({ s, avstand: avstandTil(s) }))
		.filter((x) => x.avstand <= radiusM)
		.sort((a, b) => a.avstand - b.avstand)
		.slice(0, maks)
		.map((x) => x.s);
}

/** Om et punkt { lng, lat } ligger der veien kan starte: i alle kommunene appen dekker, ikke bare den valgte. */
export function innenforOmrådet({ lng, lat }) {
	const [[v, s], [ø, n]] = START_OMRÅDE;
	return lng >= v && lng <= ø && lat >= s && lat <= n;
}

/**
 * Kartets yttergrense mens en vei vises: `område` ([[vest, sør], [øst, nord]]) utvidet så `punkter`
 * ([lng, lat]) får plass med RUTE_MARG_GRADER rundt. Grensa følger den valgte kommunen, og en vei fra
 * en annen kommune ville ellers ligge utenfor det kartet kan vise.
 */
export function områdeMedRute(område, punkter) {
	let [[v, s], [ø, n]] = område;
	for (const [lng, lat] of punkter) {
		v = Math.min(v, lng - RUTE_MARG_GRADER);
		ø = Math.max(ø, lng + RUTE_MARG_GRADER);
		s = Math.min(s, lat - RUTE_MARG_GRADER);
		n = Math.max(n, lat + RUTE_MARG_GRADER);
	}
	return [[v, s], [ø, n]];
}

// ---------- Hele turen i 3D ----------

/** Bredden på verden i MapLibre ved zoom 0 (piksler) og jordas omkrets (meter). */
const VERDEN_PX = 512;
const OMKRETS_M = 40075017;
/** Avstanden fra kameraet til midten av bildet, i skjermhøyder (MapLibres synsvinkel, 36,87°). */
const KAMERA_AVSTAND = 1.5;
/** Så høyt over bakken kan turen gå (andel av turens utstrekning, og høyst meter) og fortsatt synes. */
const HØYDE_ANDEL = 0.2;
const HØYDE_MAKS_M = 800;

/**
 * Kamera ({ center, zoom }) som viser hele turen så stor som mulig når kartet ses på skrå, med nord
 * opp. MapLibres fitBounds regner som om kartet ble sett rett ovenfra, og en lang tur fra nord til sør
 * fylte da bare halve plassen (eieren 2026-12-26).
 * @param {number[][]} punkter turen som [lng, lat]
 * @param {{ bredde: number, høyde: number, luft: { top: number, bottom: number, left: number, right: number }, pitch: number, maksZoom: number }} valg skjermen i piksler, vinkelen i grader
 */
export function kameraForTur(punkter, { bredde, høyde, luft, pitch, maksZoom }) {
	const mercator = ([lng, lat]) => [(lng + 180) / 360, 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)];
	const p = punkter.map(mercator);
	const midt = (i) => (Math.min(...p.map((q) => q[i])) + Math.max(...p.map((q) => q[i]))) / 2;
	const spenn = (i) => Math.max(...p.map((q) => q[i])) - Math.min(...p.map((q) => q[i]));
	const perMeter = 1 / (OMKRETS_M * Math.cos((punkter[0][1] * Math.PI) / 180));
	const løft = Math.min(HØYDE_ANDEL * Math.hypot(spenn(0), spenn(1)), HØYDE_MAKS_M * perMeter);
	const [sin, cos] = [Math.sin((pitch * Math.PI) / 180), Math.cos((pitch * Math.PI) / 180)];
	const d = KAMERA_AVSTAND * høyde;
	const mål = { v: luft.left - bredde / 2, h: bredde / 2 - luft.right, o: høyde / 2 - luft.top, n: luft.bottom - høyde / 2 };

	/** Turens ytterkanter på skjermen fra midten (opp er pluss), eller null når noe er bak kameraet. */
	const ytterkanter = (c, s) => {
		const k = { v: Infinity, h: -Infinity, o: -Infinity, n: Infinity };
		for (const [mx, my] of p) {
			const x = (mx - c[0]) * s;
			const y = (c[1] - my) * s;
			for (const z of [0, løft * s]) {
				const dybde = d + y * sin - z * cos;
				if (dybde < d / 10) return null;
				const opp = (d * (y * cos + z * sin)) / dybde;
				k.v = Math.min(k.v, (d * x) / dybde);
				k.h = Math.max(k.h, (d * x) / dybde);
				k.o = Math.max(k.o, opp);
				k.n = Math.min(k.n, opp);
			}
		}
		return k;
	};

	/** Midten som gir turen lik luft på alle kanter ved denne zoomen, eller null når den ikke får plass. */
	const midtFor = (zoom) => {
		const s = VERDEN_PX * 2 ** zoom;
		let c = [midt(0), midt(1)];
		for (let i = 0; i < 25; i++) {
			const k = ytterkanter(c, s);
			if (!k) return null;
			const [dx, dy] = [(k.v + k.h - mål.v - mål.h) / 2, (k.o + k.n - mål.o - mål.n) / 2];
			if (Math.hypot(dx, dy) < 1) return k.h - k.v <= mål.h - mål.v && k.o - k.n <= mål.o - mål.n ? c : null;
			c = [c[0] + dx / s, c[1] - dy / cos / s];
		}
		return null;
	};

	let [lav, høy] = [0, maksZoom];
	let c = midtFor(maksZoom);
	if (c) lav = maksZoom;
	while (høy - lav > 0.02) {
		const zoom = (lav + høy) / 2;
		const funnet = midtFor(zoom);
		if (funnet) [lav, c] = [zoom, funnet];
		else høy = zoom;
	}
	if (!c) return null;
	const lat = (Math.atan(Math.exp((0.5 - c[1]) * 2 * Math.PI)) * 360) / Math.PI - 90;
	return { center: [c[0] * 360 - 180, lat], zoom: lav };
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
	return lesEnRute(rute, fra, til);
}

/**
 * Leser et svar med flere ruter (én per `RouteName`, se hentRutevalg). Alle får gåstykket fra veiens
 * ende mot `til` (midten av vannet); det kortes av ved vannkanten etterpå. Tom liste uten ruter.
 */
export function lesEsriRuter(svar, fra, til) {
	if (svar?.error) throw new Error(svar.error.message || `Esri-feil ${svar.error.code}`);
	return (svar?.routes?.features ?? []).map((rute) => lesEnRute(rute, fra, til));
}

function lesEnRute(rute, fra, til) {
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

/**
 * Overskrift for et rutevalg, f.eks. «Fra vest: ca. 25 min i alt». Uten `side` (rute mot midten av
 * vannet) bare tiden. Tiden rundes til hele 5 minutter, som gangtiden.
 */
export function ruteOverskrift(rute) {
	const min = Math.max(GANGTID_STEG_MIN, Math.round(samletMinutter(rute) / GANGTID_STEG_MIN) * GANGTID_STEG_MIN);
	const tid = min < 60 ? `${min} min` : `${Math.floor(min / 60)} t${min % 60 ? ` ${min % 60} min` : ""}`;
	return rute.side ? `Fra ${rute.side}: ca. ${tid} i alt` : `Ca. ${tid} i alt`;
}

/** Hva gåstykket følger, i parentes: stier i kartet, delvis stier, eller ingen sti. */
function stiTekst({ km, stiAndel = 0 }) {
	if (stiAndel >= HELT_PÅ_STI) return "(langs stier i kartet)";
	if (stiAndel < NESTEN_UTEN_STI) return "(ingen sti i kartet, utenom vann)";
	return `(langs stier i kartet, men ca. ${tall(Math.max(0.1, km * (1 - stiAndel)), 1)} km uten sti)`;
}

/** Kort tekst om ruta, f.eks. «Kjøring ca. 7 min (4,6 km), så ca. 3,0 km i terrenget uten vei.» */
export function ruteTekst(rute) {
	const RETT = rute.siste?.linje
		? stiTekst(rute.siste)
		: rute.siste?.overVann
			? "(rett linje over vann – gå rundt)"
			: "(rett linje, ikke sti)";
	const MÅL = rute.tilTur ? "der turen starter" : rute.tilPlass ? "fiskeplassen" : "vannkanten";
	if (!rute.vei.length) {
		return rute.siste ? `Ingen vei å kjøre herfra: ca. ${tall(rute.siste.km, 1)} km ${rute.siste.linje ? "til fots" : "i terrenget"} til ${MÅL} ${RETT}, ${gangtidTekst(rute.siste.km)}.` : "Du er framme.";
	}
	const deler = [];
	if (rute.første) deler.push(`ca. ${tall(rute.første.km, 1)} km til veien (${gangtidTekst(rute.første.km)})`);
	deler.push(`kjøring ca. ${Math.max(1, Math.round(rute.minutter))} min (${tall(rute.km, 1)} km)`);
	if (rute.siste) deler.push(`så ca. ${tall(rute.siste.km, 1)} km ${rute.siste.linje ? "til fots" : "i terrenget"} til ${MÅL} ${RETT}, ${gangtidTekst(rute.siste.km)}`);
	const tekst = deler.join(", ");
	return `${tekst[0].toUpperCase()}${tekst.slice(1)}.`;
}

/** Gangtid i minutter for `km` i terrenget (GANGFART_KMT), rundet opp til GANGTID_STEG_MIN. */
export function gangMinutter(km) {
	const minutter = (km / GANGFART_KMT) * 60;
	return Math.max(GANGTID_STEG_MIN, Math.ceil(minutter / GANGTID_STEG_MIN) * GANGTID_STEG_MIN);
}

/** «ca. 50 min å gå» eller «ca. 1 t 25 min å gå». */
export function gangtidTekst(km) {
	const min = gangMinutter(km);
	if (min < 60) return `ca. ${min} min å gå`;
	const rest = min % 60;
	return `ca. ${Math.floor(min / 60)} t${rest ? ` ${rest} min` : ""} å gå`;
}

/** Samlet tid i minutter: kjøring pluss gange i terrenget (ikke rundet, til sortering). */
export function samletMinutter(rute) {
	const gange = (rute.første?.km ?? 0) + (rute.siste?.km ?? 0);
	return rute.minutter + (gange / GANGFART_KMT) * 60;
}

/** Punktet der veien slutter (eller startstedet når det ikke er noen vei), som [lng, lat]. */
function veiSlutt(rute) {
	return rute.vei.length ? rute.vei[rute.vei.length - 1] : rute.siste?.fra ?? null;
}

/** Om to ruter når vannet samme sted. Uten gangvei på begge vet vi det ikke, og regner dem som like. */
function sammeAnkomst(a, b) {
	if (!a.siste?.linje || !b.siste?.linje) return true;
	const [p, q] = [a.siste.til, b.siste.til];
	return avstandM({ lng: p[0], lat: p[1] }, { lng: q[0], lat: q[1] }) < SAMME_ANKOMST_M;
}

/** Det nærmeste av `punkter` til `p` (alle [lng, lat]): nummeret `i` og avstanden `m` i meter. */
function nærmestIndeks([lng, lat], punkter) {
	let best = { i: -1, m: Infinity };
	punkter.forEach(([x, y], i) => {
		const m = avstandM({ lng, lat }, { lng: x, lat: y });
		if (m < best.m) best = { i, m };
	});
	return best;
}

/**
 * Tar bort det som både kjøres og gås. Begynner stien et stykke før der Esri slutter, går gåstykket
 * tilbake langs bilveien; da slutter kjøringen der gåstykket forlater den. Lengde og tid for kjøringen
 * kortes like mye som linja.
 */
export function kuttTilbakeLangsVeien(rute) {
	if (!rute.vei.length || !rute.siste?.linje) return rute;
	const vei = jevnePunkter(rute.vei, LINJE_STEG_M);
	const gå = jevnePunkter(rute.siste.linje, LINJE_STEG_M);
	let skille = null;
	for (let j = 0; j < gå.length; j++) {
		const { i, m } = nærmestIndeks(gå[j], vei);
		if (m > SAMME_LINJE_M) break;
		skille = { i, j };
	}
	// Minst ett punkt av bilveien skal stå igjen, og noen få meter er ikke verdt å kutte
	if (!skille || skille.i < 1 || (vei.length - 1 - skille.i) * LINJE_STEG_M < SISTE_STYKKE_MIN_M) return rute;
	const andel = skille.i / (vei.length - 1);
	const linje = [vei[skille.i], ...gå.slice(skille.j + 1)];
	const km = Math.max(0, rute.siste.km - (skille.j * LINJE_STEG_M) / 1000);
	return {
		...rute,
		vei: vei.slice(0, skille.i + 1),
		km: rute.km * andel,
		minutter: rute.minutter * andel,
		siste: km * 1000 >= SISTE_STYKKE_MIN_M ? { ...rute.siste, fra: linje[0], linje, km } : null,
	};
}

/**
 * Velger rutevalgene som vises: raskeste først (kjøring pluss gange), høyst `maks`. To ruter regnes som
 * samme når veien slutter samme sted (innen SAMME_VEI_M), eller når de kommer fra samme side og når vannet
 * samme sted (innen SAMME_ANKOMST_M). Slik blir forslagene ulike, men to stier fra samme side til hver sin
 * del av vannet vises begge (eieren 2026-12-25).
 */
export function velgRutevalg(ruter, maks = MAKS_RUTEVALG) {
	const valgt = [];
	for (const rute of [...ruter].sort((a, b) => samletMinutter(a) - samletMinutter(b))) {
		const slutt = veiSlutt(rute);
		const sammeSom = (r) => {
			if (r.side && r.side === rute.side && sammeAnkomst(r, rute)) return true;
			const s = veiSlutt(r);
			return s && slutt && avstandM({ lng: s[0], lat: s[1] }, { lng: slutt[0], lat: slutt[1] }) < SAMME_VEI_M;
		};
		if (valgt.some(sammeSom)) continue;
		valgt.push(rute);
		if (valgt.length === maks) break;
	}
	return valgt;
}

/** Punktet `meter` fra `fra` ([lng, lat]) i kompassretningen `grader`. */
function punktIRetning([lng, lat], grader, meter) {
	const r = (grader * Math.PI) / 180;
	const dLat = (meter * Math.cos(r)) / MERIDIAN_M_PER_GRAD;
	const dLng = (meter * Math.sin(r)) / (MERIDIAN_M_PER_GRAD * Math.cos((lat * Math.PI) / 180));
	return [lng + dLng, lat + dLat];
}

/** «nord», «sørvest» osv. for en kompassretning i grader. */
export function sideFor(grader) {
	return RETNINGER[Math.round((((grader % 360) + 360) % 360) / (360 / RETNINGER.length)) % RETNINGER.length];
}

/**
 * Målene som sendes til Esri for `vann` ({ lng, lat }): midten og punkter i alle retninger
 * (MÅL_AVSTANDER_M ut), som [lng, lat].
 */
export function rutemål(vann) {
	const midt = [vann.lng, vann.lat];
	const mål = [midt];
	for (let i = 0; i < RETNINGER.length; i++) {
		for (const m of MÅL_AVSTANDER_M) mål.push(punktIRetning(midt, (i * 360) / RETNINGER.length, m));
	}
	return mål;
}

/** Punktene i et stykke i terrenget: gangveien langs stiene når den finnes, ellers rett linje. */
export function stykkeLinje(stykke) {
	return stykke.linje ?? [stykke.fra, stykke.til];
}

/** Hele strekningen som én linje av [lng, lat]: første stykke, veien og siste stykke. */
export function heleLinja(rute) {
	const linje = [...(rute.første ? [rute.første.fra] : []), ...rute.vei];
	if (rute.siste) linje.push(...(linje.length ? [] : [rute.siste.fra]), ...stykkeLinje(rute.siste).slice(1));
	return linje;
}

/** Ruta som GeoJSON: veien (type «vei») og rette stykker i terrenget (type «terreng»). */
export function ruteSomGeojson(rute) {
	const linje = (coordinates, type) => ({ type: "Feature", properties: { type }, geometry: { type: "LineString", coordinates } });
	const features = [];
	if (rute.vei.length) features.push(linje(rute.vei, "vei"));
	for (const stykke of [rute.første, rute.siste]) if (stykke) features.push(linje(stykkeLinje(stykke), "terreng"));
	return { type: "FeatureCollection", features };
}

/** Kompassretning i grader (0 = nord) fra a til b, punktene som [lng, lat]. */
export function retning(a, b) {
	const dx = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
	return ((Math.atan2(dx, b[1] - a[1]) * 180) / Math.PI + 360) % 360;
}

/**
 * Kameraretningen ved hvert punkt for «Fly veien»: retningen mot punktet `seFram` steg fram, men
 * kameraet snur bare når den har endret seg mer enn `terskel` grader siden forrige sving. Da følger
 * det hovedretningen og ikke hver lille sving i veien (eieren 2026-12-18).
 */
export function hovedKurs(punkter, seFram, terskel) {
	const sist = punkter.length - 1;
	let kurs = null;
	return punkter.map((p, i) => {
		const mål = retning(p, punkter[Math.min(i + seFram, sist)]);
		if (i === sist && kurs !== null) return kurs;
		const forskjell = kurs === null ? Infinity : Math.abs(((mål - kurs + 540) % 360) - 180);
		if (forskjell > terskel) kurs = mål;
		return kurs;
	});
}

/**
 * Gjør svingene i en kursliste (grader, én per punkt) myke: hver kurs blir gjennomsnittet av kursene
 * `bredde` steg før og etter, så en sving fordeles jevnt over flere steg i stedet for å skje i ett
 * (eieren 2026-12-21: «retningsendring … veldig brått»). Kursene «rulles ut» først, så et hopp fra
 * 350° til 10° regnes som 20° og ikke 340°.
 */
export function mykKurs(kurs, bredde) {
	const ut = [kurs[0]];
	for (let i = 1; i < kurs.length; i++) ut.push(ut[i - 1] + (((kurs[i] - kurs[i - 1] + 540) % 360) - 180));
	return ut.map((_, i) => {
		const fra = Math.max(0, i - bredde);
		const til = Math.min(ut.length - 1, i + bredde);
		let sum = 0;
		for (let j = fra; j <= til; j++) sum += ut[j];
		return ((sum / (til - fra + 1)) % 360 + 360) % 360;
	});
}

/**
 * Punktet [lng, lat] på en myk bane gjennom `punkter` ved `u`: heltallet er punktnummeret og
 * desimalen hvor langt mot neste punkt (2,5 er midt mellom punkt 2 og 3). Banen går gjennom alle
 * punktene (Catmull–Rom), men uten knekk i dem, så kameraet i «Fly veien» ikke rykker sidelengs i
 * hver sving på veien (eieren 2026-12-21: «den hakker litt»).
 */
export function banePunkt(punkter, u) {
	const sist = punkter.length - 1;
	const t = Math.max(0, Math.min(sist, u));
	const i = Math.min(Math.floor(t), Math.max(0, sist - 1));
	const f = t - i;
	const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((n) => punkter[Math.max(0, Math.min(sist, n))]);
	const akse = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
	return [akse(0), akse(1)];
}

/**
 * Kursen (grader, 0–360) ved `u` mellom kursene i lista (én per punkt, som i `banePunkt`), den
 * korteste veien rundt, så 350° → 10° går over nord.
 */
export function kursVed(kurs, u) {
	const sist = kurs.length - 1;
	const t = Math.max(0, Math.min(sist, u));
	const i = Math.min(Math.floor(t), Math.max(0, sist - 1));
	const neste = kurs[Math.min(sist, i + 1)];
	const sving = ((neste - kurs[i] + 540) % 360) - 180;
	return (((kurs[i] + sving * (t - i)) % 360) + 360) % 360;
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
async function sluttVedStrandkanten(rute, erVann = (p) => erVannVed(p, STRAND_ZOOM)) {
	if (!rute.siste) return rute;
	const kant = await finnStrandkant(rute.siste.fra, rute.siste.til, erVann);
	const m = avstandM({ lng: rute.siste.fra[0], lat: rute.siste.fra[1] }, { lng: kant[0], lat: kant[1] });
	return { ...rute, siste: m >= SISTE_STYKKE_MIN_M ? { fra: rute.siste.fra, til: kant, km: m / 1000 } : null };
}

/** Andeler av veien fra punktet kameraet ser på og bak til kameraet, der sikten prøves. */
const SIKT_PRØVER = [0.3, 0.55, 0.8, 1];
const GRADER_TIL_RAD = Math.PI / 180;
const M_PER_GRAD_BREDDE = 111320;

/**
 * Kameravinkelen (grader fra loddrett) som gir fri sikt fra kameraet til punktet det ser på. Kameraet
 * står `avstand` meter fra `midt` ([lng, lat]), bak det i forhold til `kurs` (grader), og jo større
 * vinkel, jo lavere og lenger bak. I en bratt bakke kan bakken bak punktet være høyere enn kameraet,
 * særlig når kameraet flyr nær terrenget: da ser kameraet inn i bakken. Vinklene i `vinkler` prøves
 * i rekkefølge (den ønskede først, så brattere ned), og den første der siktlinja går minst `klaring`
 * meter over bakken ved kameraet (og forholdsvis mindre nærmere punktet), velges. Passer ingen,
 * brukes den siste. `høyde(lng, lat)` gir bakkens høyde i meter, eller null der den ikke er kjent
 * (da regnes sikten som fri).
 */
export function friVinkel({ midt, kurs, avstand, vinkler, klaring, høyde }) {
	const bakken = høyde(midt[0], midt[1]);
	if (bakken == null) return vinkler[0];
	const [sin, cos] = [Math.sin(kurs * GRADER_TIL_RAD), Math.cos(kurs * GRADER_TIL_RAD)];
	const mPerGradLengde = M_PER_GRAD_BREDDE * Math.cos(midt[1] * GRADER_TIL_RAD);
	const fri = (vinkel) => {
		const bak = avstand * Math.sin(vinkel * GRADER_TIL_RAD);
		const opp = avstand * Math.cos(vinkel * GRADER_TIL_RAD);
		return SIKT_PRØVER.every((andel) => {
			const h = høyde(midt[0] - (bak * andel * sin) / mPerGradLengde, midt[1] - (bak * andel * cos) / M_PER_GRAD_BREDDE);
			return h == null || bakken + opp * andel - h >= klaring * andel;
		});
	};
	return vinkler.find(fri) ?? vinkler.at(-1);
}

// ---------- Nettleser ----------

/**
 * Inntil MAKS_RUTEVALG ruter fra `fra` til vannet `vann` ({ lng, lat }), raskeste først (kjøring pluss
 * gange). Med `sjø` er `vann` en sjøfiskeplass: én rute til selve plassen. Ellers går alle målene
 * i rutemål() i ett kall til Esri (`RouteName` per rute); Esri teller hver
 * rute (20 000 gratis i måneden). Hver rute får `side`: retningen fra vannet til der veien slutter.
 * `gangvei(fra, til, { tilPunkt })` gir gåstykket langs stiene, og `stistarter(vann)` stedene der de møter
 * veien (gatur.js). `hent` (Esri-kallet) og `erVann` kan byttes ut i testene.
 */
export async function hentRutevalg(fra, vann, nøkkel, { hent = hentEsri, erVann = (p) => erVannVed(p, STRAND_ZOOM), gangvei, stistarter = async () => [], sjø = false }) {
	// En sjøfiskeplass ligger på land ved sjøen: ett mål (selve plassen), og gåstykket går helt dit
	const mål = sjø ? [[vann.lng, vann.lat]] : [...rutemål(vann), ...(await stistarter([vann.lng, vann.lat]))];
	const stopp = mål.flatMap((mål, i) => [
		{ geometry: { x: fra.lng, y: fra.lat }, attributes: { Name: "start", RouteName: String(i) } },
		{ geometry: { x: mål[0], y: mål[1] }, attributes: { Name: "mål", RouteName: String(i) } },
	]);
	const ruter = lesEsriRuter(await hent(JSON.stringify({ features: stopp }), nøkkel), fra, vann);
	if (!ruter.length) throw new Error("Esri fant ingen rute");
	const midt = [vann.lng, vann.lat];
	const medSide = (r) => {
		const slutt = veiSlutt(r);
		return { ...r, side: slutt ? sideFor(retning(midt, slutt)) : undefined };
	};
	// Én rute til plassen; siden («fra nord») sier lite når det ikke er noe å velge mellom. Gåstykket
	// følger stiene og går rundt viker og vann (eieren 2026-12-18, Stoknes).
	if (sjø) {
		const tilPlass = await Promise.all(ruter.map((r) => gåLangsSti({ ...r, tilPlass: true }, midt, erVann, gangvei, { tilPunkt: true })));
		return velgRutevalg(tilPlass);
	}
	// Uten `side` slås bare ruter som slutter samme sted sammen her: stiene må regnes ut før vi vet om de er ulike
	const kandidater = velgRutevalg(await Promise.all(ruter.map((r) => sluttVedStrandkanten(r, erVann))), MAKS_KANDIDATER);
	const langsSti = [];
	for (const r of kandidater) {
		// Kandidatene kommer etter luftlinje, som er det korteste det kan bli: resten kan ikke slå de valgte
		const valgt = velgRutevalg(langsSti);
		if (valgt.length === MAKS_RUTEVALG && samletMinutter(r) >= samletMinutter(valgt.at(-1))) break;
		langsSti.push(medSide(await gåLangsSti(r, midt, erVann, gangvei)));
	}
	return velgRutevalg(langsSti);
}

/**
 * Bytter det rette gåstykket med gangveien langs stiene, utenom vann. Finnes ingen, beholdes den rette
 * linja, med `overVann` når den krysser et annet vann, så teksten sier fra. Med `tilPunkt` er målet selve
 * punktet (en sjøfiskeplass på land), ikke vannet det ligger i.
 */
async function gåLangsSti(rute, midt, erVann, gangvei, { tilPunkt = false } = {}) {
	const stykke = rute.siste;
	if (!stykke) return rute;
	const vei = await gangvei(stykke.fra, midt, { tilPunkt });
	if (vei) return kuttTilbakeLangsVeien({ ...rute, siste: { ...vei, fra: stykke.fra, til: vei.linje.at(-1) } });
	// Det siste punktet ligger ved målvannet; resten av linja skal være land
	const punkter = jevnePunkter([stykke.fra, stykke.til], STRAND_STEG_M).slice(0, -2);
	for (const p of punkter) if ((await erVann(p)) === true) return { ...rute, siste: { ...stykke, overVann: true } };
	return rute;
}

/** Esri-kallet: `stopp` er stoppene som tekst (JSON eller «x,y;x,y»), svaret som objekt. */
async function hentEsri(stopp, nøkkel) {
	const q = new URLSearchParams({ f: "json", outSR: "4326", returnDirections: "false", stops: stopp, token: nøkkel });
	const svar = await fetch(RUTE_URL, { method: "POST", body: q });
	if (!svar.ok) throw new Error(`Esri svarte ${svar.status}`);
	return svar.json();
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
