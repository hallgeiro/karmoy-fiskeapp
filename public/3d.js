// «Se i 3D» – prototype. Ett vann i 3D med terreng, flyfoto og sol for et valgt klokkeslett i dag.
// Egen side (/3d.html?vann=<id>) som ikke påvirker appen. Krever nett: flisene fra Esri og AWS
// lagres ikke for bruk uten nett (Esris vilkår), og service workeren rører dem ikke.
// Plan og valg: plans/3d-visning.md.
import { kobleFeilfanger } from "/feilfanger.js";
import { hindreSidezoom } from "/sidezoom.js";
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";
import { lokalDagStart, lokalDato, solHendelser, solPosisjon } from "/astro.js";
import { tell } from "/deling.js";
import { REGN_MIN_MM, gråere, klokke, lysFor, nattlysStyrke, regnFlis, skyggeStyrke, solTekst, værIkon, værTekst } from "/3d-lys.js";
import { KARMØY_OMRÅDE, STATUS, esc, målAv, visDato } from "/felles.js";
import { APP_NAVN, KART_SENTRUM } from "/kommune.js";
import { ESRI_FLYFOTO_URL, ESRI_RUTE_NØKKEL } from "/nokler.js";
import {
	RUTE_KANT, avstandM, banePunkt, heleLinja, hentRutevalg, hovedKurs, jevnePunkter, kursVed, mykKurs, lesStartsted, retning, ruteOverskrift, ruteSomGeojson, ruteTekst,
} from "/rute.js";
import { erNummerNavn, stedVed } from "/stedsnavn.js";
import { lagVeivalg } from "/veivalg.js";
import { gåturFraAdresse, gåturTekst, lagGåtur } from "/gatur.js";
import { lagNattlysFlis } from "/nattlys.js";
import { lastSjøplasser } from "/sjofiske.js";
import { TUR_FARGE, TUR_KANT, forslagFakta, lastTurer, lastTurforslag, punkterFor, ruteLinje, ruteNr, turNavn, turSomGeojson } from "/turer.js";
import { TOPP_BESØKT_FARGE, TOPP_FARGE, TOPP_MIN_ZOOM, lastTopper, toppTekst, topperSomGeojson, visTopperValgt } from "/topper.js";
import { FLIS_TIDSFRIST_MS, lagTerrengFlis } from "/terreng.js";
import { fartFor, fliserLangs, lagFlisKø, lagFlisminne, sonerFor } from "/flislast.js";
import { finnRingSteder, RINGER_HTML, RINGER_VENT, ringerAv, VAK_VALG, vakPause } from "/ringer.js";
import { finnGlitter, GLITTER_HTML, GLITTER_MIN_SOLHØYDE, GLITTER_TID_MAKS, GLITTER_TID_MIN, GLITTER_VENT_MAKS, glitterSkala, måkePause, slippMåke } from "/sjopynt.js";
import { KARTVERKET_TOPO_URL } from "/vannkart.js";
import { ferskVarsel, værVed } from "/varsel.js";

const $ = (sel) => document.querySelector(sel);

hindreSidezoom();
kobleFeilfanger({ vis: visMelding, tell });

// ---------- Konstanter ----------
const TIDSSONE = "Europe/Oslo";
const MIN_MS = 60000;
const MINUTTER_PER_DØGN = 1440;
const TERRENG_URL = "/fliser/terreng/{z}/{x}/{y}.png"; // AWS Terrain Tiles via Workeren (worker/fliser.js)
const TERRENG_MAKS_ZOOM = 15;
/**
 * Karmøy er flatt; høydene forsterkes litt så terrenget synes. 2 → 1,8 (eieren 2026-12-17, «10 % mindre»),
 * så 1,2 etter sammenligning av ×1,8, ×1,4 og ×1,0 (eieren 2026-12-18: «Bruk 1.2x på høyden»).
 */
const TERRENG_FORSTERKNING = 1.2;
// Nattlys fra NASA GIBS: VIIRS Night Lights 2016 (hvite lys med gjennomsiktighet, maks zoom 8, ca. 600 m).
const NATTLYS_URL = "/fliser/nattlys/{z}/{x}/{y}.png"; // NASA GIBS via Workeren (worker/fliser.js)
const NATTLYS_PROTOKOLL = "nattlys";
/** Høydeflisene går via terreng.js, som retter feilpunkter (dype groper i sjøen). */
const TERRENG_PROTOKOLL = "terreng";
/**
 * Flyfotoet går via et lite minne (flislast.js), så bildene «Fly veien» har hentet foran kameraet,
 * er klare i det kartet ber om dem. Bare i minnet mens siden er åpen; ingenting lagres (Esris vilkår).
 */
const FLYFOTO_PROTOKOLL = "flyfoto";
/** Så mange flyfoto-bilder holdes i minnet (ca. 10 kB hver). */
const FLYFOTO_HUSK = 1200;
/**
 * Lysprikkene lages ned til zoom 16, så de er skarpe også nært (husene ligger fortsatt på et
 * rutenett med ca. 40 m mellom mulige hus); dypere zoom forstørrer dem.
 */
const NATTLYS_MAKS_ZOOM = 16;
const KARMØY_SENTRUM = KART_SENTRUM;
const NABO_RADIUS_M = 4000;
const NABO_MAKS = 8;
const NABO_MIN_ZOOM = 13;
/** Et trykk så nær en vann-sirkel (piksler) regnes som treff; sirklene er små på skrå. */
const TREFF_PX = 20;
const OVERSIKT = { zoom: 10.4, pitch: 45, bearing: 0 };
/** Start-kamera: 72° viser himmel og horisont. «Fly rundt» senker vinkelen, se FLY_PITCH. */
const NÆRBILDE = { zoom: 14.6, pitch: 72, bearing: 20 };
const FLY_TIL_MS = 2500;
/**
 * Fart for «Fly rundt» (sekunder per runde) og «Spill av dagen» (sekunder per døgn). Valget huskes.
 * Sakte er standard: da rekker kartbildene å laste, og telefonen hakker mindre.
 */
const FART = {
	sakte: { rundeSek: 180, døgnSek: 90, veiMps: 120 },
	normal: { rundeSek: 90, døgnSek: 40, veiMps: 250 },
	rask: { rundeSek: 45, døgnSek: 20, veiMps: 500 },
};
const FART_STANDARD = "sakte";
const FART_NØKKEL = "3d-fart";
const PANEL_SAMMEN_NØKKEL = "3d-panel-sammen";
/**
 * Endringer i lagene på terrenget (skygger, nattlys) tegner hele terrenget på nytt, og det ga hakk
 * når dagen ble spilt av. Lysstyrke og fargetone ligger derfor i et fargelag over kartet (CSS,
 * nesten gratis), og terrenglagene endres bare i steg. Stegene er grovere under avspilling.
 */
const SKYGGE_RETNING_STEG = { avspilling: 15, ellers: 1 };
const SKYGGE_STYRKE_STEG = 0.05;
/** Under avspilling endres terrenglagene høyst så ofte. */
const TERRENG_MIN_INTERVALL_MS = 2000;
const NATTLYS_STEG = 0.1;
const LYSSTYRKE_STEG = 0.05;
/**
 * Hvor mye av natt-fargetonen som legges over hele kartet (også over nattlyset). Resten av mørket
 * ligger i flyfotoets lysstyrke under nattlyset, så lysene ikke dempes (eieren 2026-12-17: «enda
 * skarpere»). Før lå alt mørket over kartet og tok to tredjedeler av lysene.
 */
const TONE_OVER_LYS = 0.5;

// ---------- Vær (Open-Meteo, samme varsel som Fisketider) ----------
// Varselet gjelder Karmøy som helhet og timen nærmest klokkeslettet i panelet (eieren 2026-12-17:
// «været i 3D»: skyer, mørkere ved regn og en pil for vindretning).
/** Ved helt overskyet blandes himmelen så mye mot grått, og skyggene dempes så mye. */
const SKY_GRÅ = 0.75;
const SKY_SKYGGE_DEMP = 0.7;
/** Helt overskyet gjør bakken så mye mørkere. */
const SKY_MØRKE = 0.1;
/** Fullt regnbilde ved så mye nedbør (mm i timen); regn regnes fra REGN_MIN_MM (3d-lys.js). */
const REGN_FULL_MM = 3;
/** Kraftig regn gjør bakken så mye mørkere. */
const REGN_MØRKE = 0.25;
/**
 * Regnlagene fra nær til fjern: flisstørrelse (px, ulike tall så mønstrene ikke går i takt), dråper
 * per flis ved kraftig regn, lengde og bredde (px), gjennomsiktighet og tid for ett fall (s).
 * Nære dråper er lengre, sterkere og raskere (eieren 2026-12-17: «for jevnt og uniformt»).
 */
const REGN_LAG = [
	{ str: 223, antall: 8, lengde: [18, 34], bredde: [1, 1.6], alfa: [0.3, 0.65], fall: 0.34 },
	{ str: 167, antall: 14, lengde: [10, 20], bredde: [0.8, 1.2], alfa: [0.25, 0.5], fall: 0.52 },
	{ str: 109, antall: 18, lengde: [5, 11], bredde: [0.6, 0.9], alfa: [0.15, 0.35], fall: 0.78 },
];
/** Svakt regn har så stor andel av dråpene; resten kommer når det regner kraftigere. */
const REGN_MIN_TETTHET = 0.35;
/** Regnet heller høyst så mye (grader) i sterk vind, og så sterk vind (m/s) gir full helling. */
const REGN_MAKS_SKRÅ = 35;
const REGN_FULL_VIND_MS = 12;
/** Regnstyrken rundes til så store steg før dråpene tegnes på nytt. */
const REGN_STEG = 0.25;
/** Gjennomsiktighet for regnlaget: svakt regn REGN_SVAKEST, kraftig 1, i steg på REGN_SYN_STEG. */
const REGN_SVAKEST = 0.45;
const REGN_SYN_STEG = 0.05;
/**
 * Lengste tidssteg (ms) «Spill av dagen» tar i ett bilde. Når et bilde tar lang tid (nye kartbilder
 * lastes), går klokka heller litt saktere enn å hoppe fram.
 */
const MAKS_STEG_MS = 40;
/** Høyere oppløsning gir lite synlig forskjell, men flere piksler per bilde og mer hakking. */
const MAKS_PIKSELTETTHET = 1.5;

const cssFarge = (navn) => getComputedStyle(document.documentElement).getPropertyValue(navn).trim();
const statusFarge = (status) => cssFarge((STATUS[status] ?? STATUS.ukjent_grunneier).cssVar);
/** Farge for et vann eller en sjøfiskeplass (sjøplassene er mørkeblå, som i kartet). */
const fargeFor = (v) => (v.sjø ? cssFarge("--sjo") : statusFarge(v.status));

const KILDE_FLYFOTO = 'Flyfoto: <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Vantor, Earthstar Geographics, GIS User Community';
const KILDE_NATTLYS =
	'Nattlys: <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api" target="_blank" rel="noopener">NASA GIBS</a>, VIIRS Night Lights 2016 (Suomi NPP); lysprikkene er simulert ut fra den';
const KILDE_TERRENG =
	'Høyde: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a> (AWS, ' +
	'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen m.fl.</a>), ' +
	'her <a href="https://www.kartverket.no/" target="_blank" rel="noopener">© Kartverket</a> 10 m terrengmodell (CC BY 4.0)';

// ---------- Vann fra seed.sql ----------
// Bare de første kolonnene trengs: id, navn, status, sone, lat, lng. seed.sql lages av
// scripts/hent-vann.mjs med én INSERT per linje i fast kolonnerekkefølge.
const INSERT_MØNSTER = /VALUES \('([^']+)', '((?:[^']|'')*)', '([a-z_]+)', (?:NULL|'(?:[^']|'')*'), (-?[\d.]+), (-?[\d.]+),/;

/** Leser id, navn, status og punkt for alle vann fra INSERT-linjene i seed.sql. */
function lesVann(sql) {
	const vann = [];
	for (const linje of sql.split("\n")) {
		const m = INSERT_MØNSTER.exec(linje);
		if (!m) continue;
		vann.push({ id: m[1], navn: m[2].replaceAll("''", "'"), status: m[3], lat: Number(m[4]), lng: Number(m[5]) });
	}
	return vann;
}

const vannSomGeojson = (vann) => ({
	type: "FeatureCollection",
	features: vann.map((v) => ({
		type: "Feature",
		geometry: { type: "Point", coordinates: [v.lng, v.lat] },
		properties: { id: v.id, navn: v.navn, farge: statusFarge(v.status) },
	})),
});





// ---------- Tilstand ----------
let kart;
let alleVann = [];
/** Sjøfiskeplassene (tillegg, se sjofiske.js): lastes når 3D åpnes for en sjøplass. */
let sjøPlasser = [];
let valgt = null;
let markør = null;
let naboMarkører = [];
let dagStart; // Date: midnatt i dag, lokal tid
let fart = FART_STANDARD;
/** Satt når stilen er lastet. isStyleLoaded() kan ikke brukes: den er false så lenge fliser lastes. */
let stilKlar = false;
/** Værvarselet (varsel.js) og været ved klokkeslettet i panelet, eller null. */
let varsel3d = null;
let vær = null;
const lysPunkt = () => (valgt ? [valgt.lat, valgt.lng] : [KARMØY_SENTRUM[1], KARMØY_SENTRUM[0]]);

/** Viser en melding øverst; med `ms` forsvinner den av seg selv. */
function visMelding(tekst, ms = 0) {
	const el = $("#melding3d");
	el.textContent = tekst;
	el.hidden = !tekst;
	clearTimeout(visMelding.t);
	if (tekst && ms) visMelding.t = setTimeout(() => (el.hidden = true), ms);
}

// ---------- Sol, himmel og skygger ----------
const tidFraGlider = () => new Date(dagStart.getTime() + Number($("#klokke").value) * MIN_MS);

const avrund = (verdi, steg) => Math.round(verdi / steg) * steg;
/** Sist satte verdier på terrenglagene, så de bare endres når de faktisk blir annerledes. */
const terrengLys = { retning: null, styrke: null, nattlys: null, nattlysSynlig: null, lysstyrke: null };
let sistTerreng = 0;

/** Setter en malingsegenskap bare når verdien er endret (hver endring tegner terrenget på nytt). */
function settTerreng(nøkkel, lag, egenskap, verdi) {
	if (terrengLys[nøkkel] === verdi) return;
	terrengLys[nøkkel] = verdi;
	kart.setPaintProperty(lag, egenskap, verdi);
}


/** Skydekke 0–1 og regn 0–1 ved været i panelet; 0 uten varsel. */
function værStyrke() {
	const sky = vær?.sky != null ? vær.sky / 100 : 0;
	const mm = vær?.nedbør ?? 0;
	const regn = mm >= REGN_MIN_MM ? Math.min(1, mm / REGN_FULL_MM) : 0;
	return { sky, regn };
}

/** Henter værvarselet (lagret eller fra nettet) og viser været. Uten varsel vises ikke noe vær. */
async function hentVær() {
	varsel3d = await ferskVarsel();
	oppdaterSol();
}



/** Vindpila peker dit vinden blåser, sett fra kameraets retning. */
function snuVindpil() {
	if (vær?.vindretning == null || !kart) return;
	const retning = vær.vindretning + 180 - kart.getBearing();
	$("#vaer3d .vind-pil").style.transform = `rotate(${retning}deg)`;
	// Regnet heller dit vinden blåser, sett fra kameraet (bare sidelengs del av vinden)
	const styrke = Math.min(1, (vær.vind ?? 0) / REGN_FULL_VIND_MS);
	const skrå = REGN_MAKS_SKRÅ * styrke * Math.sin((retning * Math.PI) / 180);
	// Hele grader, og bare når den endres: dette kjøres for hvert bilde mens kartet dreier
	const skråEl = kart.getContainer().querySelector(".regn-skrå");
	const transform = `skewX(${Math.round(skrå)}deg)`;
	if (skråEl && skråEl.style.transform !== transform) skråEl.style.transform = transform;
}



/** Tegner regnlagene for en regnstyrke 0–1 (tettere dråper ved kraftig regn). */
let regnTegnet = null;
function tegnRegn(regnlag, regn) {
	const steg = avrund(regn, REGN_STEG);
	if (steg === regnTegnet) return;
	regnTegnet = steg;
	const tetthet = REGN_MIN_TETTHET + (1 - REGN_MIN_TETTHET) * steg;
	regnlag.querySelectorAll(".regn-skrå > i").forEach((el, i) => {
		const lag = REGN_LAG[i];
		el.style.backgroundImage = regnFlis(lag, tetthet, i + 1);
		el.style.setProperty("--h", `${lag.str}px`);
		el.style.setProperty("--fart", `${lag.fall}s`);
	});
}

/**
 * Viser regnet for en regnstyrke 0–1. Under «Spill av dagen» lages ikke lagene og mønstrene på nytt
 * når regnet starter, stopper eller skifter styrke: det tegner store flater på nytt og ga hakk på iPad.
 * Da endres bare gjennomsiktigheten, og mønsteret oppdateres når avspillingen stopper.
 */
function visRegn(regnlag, regn, avspilling) {
	const tørt = regn === 0;
	regnlag.classList.toggle("opphold", tørt);
	if (tørt) {
		if (!avspilling) regnlag.hidden = true;
		return;
	}
	regnlag.hidden = false;
	const synlig = avrund(REGN_SVAKEST + (1 - REGN_SVAKEST) * regn, REGN_SYN_STEG).toFixed(2);
	if (regnlag.style.opacity !== synlig) regnlag.style.opacity = synlig;
	if (!avspilling || regnTegnet === null) tegnRegn(regnlag, regn);
}

function visVær(solHøyde, avspilling = false) {
	const knapp = $("#vaer3d");
	const { regn } = værStyrke();
	const regnlag = kart?.getContainer().querySelector(".regn3d");
	if (regnlag) visRegn(regnlag, regn, avspilling);
	knapp.hidden = !vær;
	if (!vær) return;
	knapp.querySelector(".vaer-ikon").textContent = værIkon(vær, solHøyde);
	knapp.querySelector(".vind-tall").textContent = vær.vind != null ? `${Math.round(vær.vind)} m/s` : "";
	knapp.querySelector(".vind-pil").hidden = vær.vindretning == null;
	knapp.setAttribute("aria-label", værTekst(vær));
	snuVindpil();
}

/** Oppdaterer teksten om sola og himmel, lys og skygger i kartet (grovere steg under avspilling). */
function oppdaterSol({ avspilling = false } = {}) {
	const tid = tidFraGlider();
	const [lat, lng] = lysPunkt();
	const sol = solPosisjon(tid, lat, lng);
	const lys = lysFor(sol.høyde);
	// Solglitteret ved sjøplassene vises bare når sola er oppe (style.css)
	kart?.getContainer().classList.toggle("sol-oppe", sol.høyde > GLITTER_MIN_SOLHØYDE);
	vær = værVed(varsel3d, tid.getTime());
	const { sky, regn } = værStyrke();
	$("#klokke-tekst").textContent = klokke(tid);

	const dag = solHendelser(dagStart, new Date(dagStart.getTime() + MINUTTER_PER_DØGN * MIN_MS), lat, lng);
	const oppNed = dag.opp && dag.ned ? ` · opp ${klokke(dag.opp)} · ned ${klokke(dag.ned)}` : "";
	$("#sol-tekst").textContent = solTekst(sol.høyde, sol.azimut) + oppNed;

	if (!stilKlar) return;
	visVær(sol.høyde, avspilling);
	const himmel = gråere(lys.himmel, SKY_GRÅ * sky);
	const horisont = gråere(lys.horisont, SKY_GRÅ * sky);
	kart.setSky({
		"sky-color": himmel,
		"horizon-color": horisont,
		"fog-color": horisont,
		"sky-horizon-blend": 0.6,
		"horizon-fog-blend": 0.7,
		"fog-ground-blend": 0.85,
	});
	// Mørkere og fargetone: to lag i fargelaget over kartet (svart for mørke, så fargetonen)
	const fargelag = kart.getContainer().querySelector(".tone3d");
	// Mørket ligger i flyfotoet (under nattlyset, se settTerreng under); over kartet bare en svak tone
	fargelag.style.setProperty("--mørke", "0");
	fargelag.style.setProperty("--tone", lys.tone);
	fargelag.style.setProperty("--tone-styrke", String(lys.toneStyrke * TONE_OVER_LYS));
	if (avspilling && performance.now() - sistTerreng < TERRENG_MIN_INTERVALL_MS) return;
	sistTerreng = performance.now();
	// Skyggene følger sola: lav sol gir tydeligere skygger, og de forsvinner i skumringen.
	const retningSteg = avspilling ? SKYGGE_RETNING_STEG.avspilling : SKYGGE_RETNING_STEG.ellers;
	settTerreng("retning", "skygge", "hillshade-illumination-direction", avrund(sol.azimut, retningSteg) % 360);
	settTerreng("styrke", "skygge", "hillshade-exaggeration", avrund(skyggeStyrke(sol.høyde) * (1 - SKY_SKYGGE_DEMP * sky), SKYGGE_STYRKE_STEG));
	const nattlys = avrund(nattlysStyrke(sol.høyde), NATTLYS_STEG);
	settTerreng("nattlys", "nattlys", "raster-opacity", nattlys);
	// Om dagen lyser ingenting: da lages heller ikke nattlys-bildene (hvert bilde tegnes i appen og
	// koster tid mens kameraet flyr)
	const synlig = nattlys > 0 ? "visible" : "none";
	if (terrengLys.nattlysSynlig !== synlig) {
		terrengLys.nattlysSynlig = synlig;
		kart.setLayoutProperty("nattlys", "visibility", synlig);
	}
	// Mørkere bakke uten å dempe lysene: lysstyrken på flyfotoet, i steg (hver endring tegner terrenget)
	const mørkBakke = lys.lysstyrke * (1 - lys.toneStyrke * (1 - TONE_OVER_LYS)) * (1 - SKY_MØRKE * sky) * (1 - REGN_MØRKE * regn);
	settTerreng("lysstyrke", "flyfoto", "raster-brightness-max", avrund(mørkBakke, LYSSTYRKE_STEG));
}



/** Nattlys-flis fra nattlys.js: svak NASA-glød og simulerte lysprikker der det er bebygd. */
async function hentNattlys(params) {
	const [z, x, y] = params.url.slice(`${NATTLYS_PROTOKOLL}://`.length).split("/").map(Number);
	return { data: await lagNattlysFlis(NATTLYS_URL, z, x, y, KARTVERKET_TOPO_URL) };
}

const flyfotoMinne = lagFlisminne(async (z, x, y) => {
	const svar = await fetch(ESRI_FLYFOTO_URL.replace("{z}", z).replace("{x}", x).replace("{y}", y), { signal: AbortSignal.timeout(FLIS_TIDSFRIST_MS) });
	if (!svar.ok) throw new Error(`Flyfoto ${svar.status}`);
	return svar.arrayBuffer();
}, FLYFOTO_HUSK);

/** Flyfoto fra minnet (hentet på forhånd av «Fly veien») eller fra Esri. Kartet får sin egen kopi. */
async function hentFlyfoto(params) {
	const [z, x, y] = params.url.slice(`${FLYFOTO_PROTOKOLL}://`.length).split("/").map(Number);
	return { data: (await flyfotoMinne.hent(z, x, y)).slice(0) };
}

/** Høydeflis fra Terrarium, med feilpunktene rettet (se terreng.js). */
async function hentTerreng(params) {
	const [z, x, y] = params.url.slice(`${TERRENG_PROTOKOLL}://`.length).split("/").map(Number);
	return { data: await lagTerrengFlis(TERRENG_URL, z, x, y) };
}


function settNå() {
	dagStart = lokalDagStart(TIDSSONE, lokalDato(TIDSSONE, Date.now()));
	$("#klokke").value = String(Math.min(MINUTTER_PER_DØGN - 1, Math.floor((Date.now() - dagStart.getTime()) / MIN_MS)));
	oppdaterSol();
}

// ---------- Valgt vann ----------
function lagMarkørElement(v) {
	const el = document.createElement("div");
	el.className = "markør3d";
	el.innerHTML = `<span class="navn">${esc(v.navn)}</span><span class="stang"></span><span class="fot" style="background:${esc(fargeFor(v))}"></span>`;
	return el;
}

/**
 * Navnelapper for de nærmeste vannene rundt det valgte, så du kan trykke deg videre i 3D
 * (eieren 2026-12-16). Bare noen få, fordi hver lapp flyttes i hvert bilde.
 */
function visNaboer(v) {
	for (const m of naboMarkører) m.remove();
	naboMarkører = [];
	if (!v) return;
	// Ved en sjøplass er naboene de andre sjøplassene, ellers vannene
	const naboer = (v.sjø ? sjøPlasser : alleVann)
		.filter((n) => n.id !== v.id)
		.map((n) => ({ n, avstand: avstandM(v, n) }))
		.filter((x) => x.avstand <= NABO_RADIUS_M)
		.sort((a, b) => a.avstand - b.avstand)
		.slice(0, NABO_MAKS);
	for (const { n } of naboer) {
		const el = document.createElement("button");
		el.type = "button";
		el.className = "nabo3d";
		el.setAttribute("aria-label", `Gå til ${n.navn}`);
		el.innerHTML = `<span class="status-prikk" style="background:${esc(fargeFor(n))}"></span>${esc(n.navn)}`;
		el.addEventListener("click", (e) => {
			e.stopPropagation();
			velgVann(n.id);
		});
		naboMarkører.push(new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, -8] }).setLngLat([n.lng, n.lat]).addTo(kart));
	}
}

// ---------- Dine fangster ----------
// Fangstene ligger bare på telefonen (SQLite i OPFS, som «Min logg»). Fangster med lagret
// fiskeplass vises med 🐟 der de ble tatt; antallet i vannet står under navnet (eieren 2026-12-17).

/** Fangstmerker vises bare så nær det valgte vannet, og høyst så mange (hvert merke flyttes i hvert bilde). */
const FANGST_RADIUS_M = 5000;
const FANGST_MAKS = 40;
let fangster = [];
let fangstMarkører = [];

/** Henter fangstene fra den lokale databasen. Går det ikke (f.eks. ingen lagring), vises ingen. */
async function hentFangster() {
	try {
		const { query } = await import("/db.js");
		fangster = await query("SELECT id, vann_id, vann_navn, dato, art, vekt_gram, lengde_cm, lat, lng FROM fangster ORDER BY dato DESC");
	} catch {
		fangster = [];
	}
	visFangster(valgt);
}

/** «Ørret · 450 g · 12. juni 2026, 18:30 · Stakkestadvatnet» */
function fangstTekst(f) {
	return [f.art, målAv(f), visDato(f.dato), f.vann_navn].filter(Boolean).join(" · ");
}

function visFangster(v) {
	for (const m of fangstMarkører) m.remove();
	fangstMarkører = [];
	const linje = $("#vann-fangster");
	linje.hidden = true;
	if (!v) return;
	const her = fangster.filter((f) => f.vann_id === v.id);
	if (her.length) {
		linje.textContent = `🐟 ${her.length === 1 ? "1 fangst" : `${her.length} fangster`} her · siste ${visDato(her[0].dato.slice(0, 10))}`;
		linje.hidden = false;
	}
	const nære = fangster.filter((f) => f.lat != null && f.lng != null && avstandM(v, f) <= FANGST_RADIUS_M).slice(0, FANGST_MAKS);
	for (const f of nære) {
		const el = document.createElement("button");
		el.type = "button";
		el.className = "fangst3d";
		el.textContent = "🐟";
		el.title = fangstTekst(f);
		el.setAttribute("aria-label", `Din fangst: ${fangstTekst(f)}`);
		el.addEventListener("click", (e) => {
			e.stopPropagation();
			visMelding(`Din fangst: ${fangstTekst(f)}`, MELDING_MS);
		});
		fangstMarkører.push(new maplibregl.Marker({ element: el }).setLngLat([f.lng, f.lat]).addTo(kart));
	}
}

function visValgt(v) {
	valgt = v;
	$("#vann-navn").textContent = v ? v.navn : "Se i 3D";
	const statusTekst = (x) => (x.sjø ? `Sjøfiskeplass nr. ${x.nr} – gratis fra land` : (STATUS[x.status] ?? STATUS.ukjent_grunneier).forklaring);
	$("#vann-status").innerHTML = v ? `<span class="status-prikk" style="background:${esc(fargeFor(v))}"></span>${esc(statusTekst(v))}` : "Trykk på et vann";
	document.title = v ? `${v.navn} i 3D – ${APP_NAVN}` : `Se i 3D – ${APP_NAVN}`;
	// Tilbake til kartet med samme vann åpent (app.js åpner #vann-<id>)
	$("#tilbake").href = !v ? "/" : v.sjø ? `/#${encodeURIComponent(v.id)}` : `/#vann-${encodeURIComponent(v.id)}`;
	markør?.remove();
	markør = null;
	if (kart.getLayer("vann-ring")) kart.setFilter("vann-ring", ["!=", ["get", "id"], v?.id ?? ""]);
	visNaboer(v);
	visFangster(v);
	if (!v) return;
	markør = new maplibregl.Marker({ element: lagMarkørElement(v), anchor: "bottom" }).setLngLat([v.lng, v.lat]).addTo(kart);
}

// ---------- Ringer i vannet (se ringer.js) ----------
// Når kameraet har kommet fram til vannet, brer ringer seg ut ved vannet og et par steder til. I 3D
// ligger ringene flatt på vannflaten (pitchAlignment «map»), så de følger perspektivet.
/**
 * I 3D er ringene mindre og saktere (3d.css), og stedene må ha vann helt ut til kanten av ringene.
 * Strengere sjekk, så flere punkter prøves.
 */
const RINGER_3D_VALG = { kant: 24, minPx: 30, maksPx: 90, antall: 60 };
/** Hvor lenge ringene på ett sted står i 3D (må være minst like lang som den lengste ringen i 3d.css). */
const RINGER_3D_TID = 4000;
let ringer3d = [];
let ringerFor3d = null;

/**
 * Legg ringer (eller glitter, med `slag`) på ett sted, med forsinkelse `vent` sekunder. Uten
 * `slag.tid` blir markøren stående til et annet vann velges. Glitteret står rett mot kameraet.
 */
function ringerVed3d([lng, lat], vent = 0, slag = { klasse: "vann-ringer", html: RINGER_HTML, tid: RINGER_3D_TID, flat: true }) {
	const el = document.createElement("div");
	el.className = slag.klasse;
	el.innerHTML = slag.html;
	el.style.setProperty("--sted-vent", `${vent}s`);
	const m = new maplibregl.Marker({ element: el, ...(slag.flat ? { pitchAlignment: "map", rotationAlignment: "map" } : {}) }).setLngLat([lng, lat]).addTo(kart);
	ringer3d.push(m);
	if (!slag.tid) return el;
	setTimeout(() => {
		m.remove();
		ringer3d = ringer3d.filter((r) => r !== m);
	}, slag.tid + vent * 1000);
	return el;
}

/**
 * Gjør om en forskyvning (dx, dy) i skjermpiksler til et punkt på bakken rundt `senter`, som om
 * kameraet så rett ned: piksler blir meter etter målestokken midt i bildet, dreid etter kompasset.
 * Uten dette strekker perspektivet avstandene oppover i bildet, og stedene havnet langt unna.
 */
/** Meter per skjermpiksel på tvers midt i bildet ved [lng, lat]. */
function meterPerPx3d([lng, lat]) {
	const midt = kart.project([lng, lat]);
	return kart.unproject([midt.x + 50, midt.y]).distanceTo(kart.unproject([midt.x - 50, midt.y])) / 100;
}

function bakkePunkt([lng, lat]) {
	const meterPerPx = meterPerPx3d([lng, lat]);
	const b = (kart.getBearing() * Math.PI) / 180;
	const meterPerGrad = 111_320;
	return (dx, dy) => {
		const øst = (dx * Math.cos(b) - dy * Math.sin(b)) * meterPerPx;
		const nord = (-dx * Math.sin(b) - dy * Math.cos(b)) * meterPerPx;
		return [lng + øst / (meterPerGrad * Math.cos((lat * Math.PI) / 180)), lat + nord / meterPerGrad];
	};
}

let vakTidtaker3d = null;
let måkeTidtaker3d = null;
/** Første måke kommer litt etter at kameraet har landet (om lag 1–4 s). */
const FØRSTE_MÅKE_MS = 2500;

/** Retningen til forrige måke, så neste kommer fra en annen kant (null = første ved denne plassen). */
let måkeRetning3d = null;

/** Måker over sjøfiskeplassen `v` med ujevne mellomrom, så lenge den er valgt. */
function planleggMåke3d(v, første = true) {
	if (første) måkeRetning3d = null;
	clearTimeout(måkeTidtaker3d);
	måkeTidtaker3d = setTimeout(
		() => {
			if (ringerFor3d !== v.id || ringerAv()) return;
			// Også under «Fly veien» og «Fly rundt» (eieren): måken flyr over skjermen mens kameraet beveger seg
			måkeRetning3d = slippMåke(kart.getContainer(), kart.project([v.lng, v.lat]), måkeRetning3d);
			planleggMåke3d(v, false);
		},
		første ? FØRSTE_MÅKE_MS * (0.5 + Math.random()) : måkePause(),
	);
}

/**
 * Fiskevak i 3D: så lenge vannet `v` er valgt, kommer et enkelt ringsett et tilfeldig sted i vannet
 * med ujevne mellomrom. Hopper over mens kameraet beveger seg («Fly rundt», «Fly veien»), og stopper
 * når et annet vann velges.
 */
function planleggVak3d(v) {
	clearTimeout(vakTidtaker3d);
	vakTidtaker3d = setTimeout(async () => {
		if (ringerFor3d !== v.id || ringerAv()) return;
		if (!kameraGår()) {
			const [sted] = await finnRingSteder([v.lng, v.lat], bakkePunkt([v.lng, v.lat]), { ...RINGER_3D_VALG, ...VAK_VALG, maksPx: RINGER_3D_VALG.maksPx * 1.4 });
			if (ringerFor3d !== v.id) return;
			if (sted && !kameraGår()) ringerVed3d(sted);
		}
		planleggVak3d(v);
	}, vakPause());
}

/** Ringer ved vannet `v` når kameraet står stille (etter flyturen dit). */
function visRinger3d(v) {
	if (!v || ringerAv()) return;
	ringerFor3d = v.id;
	const vis = async () => {
		if (ringerFor3d !== v.id) return; // et annet vann er valgt i mellomtiden
		for (const r of ringer3d) r.remove();
		ringer3d = [];
		for (const m of kart.getContainer().querySelectorAll(".maake")) m.remove();
		// Sjøfiskeplassene ligger på land: solglitter på sjøen og måker, ingen ringer eller fiskevak
		if (v.sjø) {
			planleggMåke3d(v);
			const steder = await finnGlitter([v.lng, v.lat], bakkePunkt([v.lng, v.lat]));
			if (ringerFor3d !== v.id) return;
			for (const p of steder) {
				const el = ringerVed3d(p, 0, { klasse: "sjo-glitter", html: GLITTER_HTML, tid: 0 });
				el.style.setProperty("--glitter-vent", `${(Math.random() * GLITTER_VENT_MAKS).toFixed(2)}s`);
				el.style.setProperty("--glitter-tid", `${(GLITTER_TID_MIN + Math.random() * (GLITTER_TID_MAKS - GLITTER_TID_MIN)).toFixed(2)}s`);
			}
			return;
		}
		ringerVed3d([v.lng, v.lat]);
		const steder = await finnRingSteder([v.lng, v.lat], bakkePunkt([v.lng, v.lat]), RINGER_3D_VALG);
		if (ringerFor3d !== v.id) return;
		steder.forEach((p, i) => ringerVed3d(p, RINGER_VENT[i]));
		planleggVak3d(v);
	};
	if (kart.isMoving()) kart.once("moveend", vis);
	else vis();
}

function velgVann(id) {
	const v = alleVann.find((x) => x.id === id) ?? sjøPlasser.find((x) => x.id === id);
	if (!v) return;
	stoppFly();
	tur3d = null;
	vei.skjul();
	history.replaceState(null, "", `?vann=${encodeURIComponent(id)}`);
	visValgt(v);
	visMelding("");
	// Ringene når kameraet har landet (flyTo er ikke i gang ennå før neste bilde, så isMoving() hjelper
	// ikke her). ringerFor3d settes først, så en avbrutt flytur til et annet vann ikke gir ringer der.
	ringerFor3d = v.id;
	kart.flyTo({ center: [v.lng, v.lat], ...NÆRBILDE, duration: FLY_TIL_MS });
	kart.once("moveend", () => ringerFor3d === v.id && visRinger3d(v));
	oppdaterSol();
}

// ---------- Veien til vannet (Esri, se rute.js) ----------
/** Avstand mellom kamerapunktene langs veien i «Fly veien». */
const VEI_STEG_M = 150;
/** Kameraet ser mot punktet så mange steg fram, så det svinger i god tid. */
const VEI_SE_FRAM = 5;
/** Kameraet snur bare når veien har skiftet retning mer enn dette (grader). */
const VEI_SNU_GRADER = 30;
/** En sving fordeles over så mange steg før og etter (myke svinger, eieren 2026-12-21). */
const VEI_SVING_STEG = 3;
const VEI_ZOOM = 15.2;
/**
 * Før «Fly veien» starter, venter kameraet over startpunktet til kartbildene der er lastet, så turen
 * ikke begynner rutete og uklar (eieren 2026-12-21). Går nettet tregt, flyr det likevel etter så lang tid.
 */
const VEI_VENT_MAKS_MS = 12000;
/**
 * Kartbildene «Fly veien» henter på forhånd (flislast.js): hvilke flisnivåer kartet bruker hvor, målt
 * i meter fra punktet kameraet ser på (`fra`–`til` framover, negativt er mot kameraet) og til hver
 * side (`side0` + `sideBred` · bredde/høyde på skjermen). Målt med kartets egen utregning
 * (`coveringTiles`) med kameraet som i flyturen (VEI_ZOOM, FLY_PITCH) på 390 × 844 og 1280 × 800, med
 * litt overlapp: de fineste bildene ligger nærmest kameraet, de grovere mot horisonten.
 */
const VEI_FLYFOTO_SONER = [
	{ z: 14, fra: 1000, til: 3000, side0: 830, sideBred: 1100 },
	{ z: 15, fra: -200, til: 1700, side0: 270, sideBred: 950 },
	{ z: 16, fra: -1000, til: 500, side0: 140, sideBred: 550 },
	{ z: 17, fra: -1000, til: -300, side0: 120, sideBred: 270 },
];
/** Høydene finnes til nivå 15 (TERRENG_MAKS_ZOOM), så nivå 15 dekker alt nær kameraet. */
const VEI_TERRENG_SONER = [
	{ z: 14, fra: 1000, til: 3000, side0: 830, sideBred: 1100 },
	{ z: 15, fra: -1300, til: 1700, side0: 270, sideBred: 950 },
];
/** Kartbildene hentes så mange sekunder flytid foran kameraet, så mange om gangen. */
const VEI_HENT_FRAM_S = 30;
const VEI_HENT_SAMTIDIG = 10;
/**
 * Høyst så mange kartbilder og høydefliser hentes foran kameraet, under halvparten av det minnene
 * rommer (FLYFOTO_HUSK og HUSK_FLISER i terreng.js). Minnet glemmer det som lengst har ligget urørt,
 * og det er bildene kameraet snart kommer til: på bred skjerm ble 420 av 1871 bilder glemt og hentet
 * på nytt på veien Skudeneshavn–Kalstø (målt 2026-12-21).
 */
const VEI_FLYFOTO_FORAN = 500;
const VEI_TERRENG_FORAN = 150;
/**
 * Full fart når bildene er hentet så mange sekunder foran kameraet. Henger nettet etter, sakker
 * kameraet gradvis (over VEI_FART_MYK_MS) ned mot VEI_MIN_FART av farten i stedet for å fly over
 * tomme ruter.
 */
const VEI_BUFFER_S = 2;
const VEI_MIN_FART = 0.1;
const VEI_FART_MYK_MS = 800;
/** Tar et bilde lenger enn dette, flytter kameraet seg som om det tok så lang tid (ingen hopp). */
const VEI_MAKS_BILDE_MS = 50;
const MELDING_MS = 9000;
/**
 * Veien i 3D: dempet rosa og tynnere enn i kartet, så flyfotoet synes rundt den (eieren 2026-12-18).
 * Kartet beholder den sterke RUTE_FARGE, som må synes over de mange fargene der.
 */
const RUTE_FARGE_3D = "#e2559f";
const RUTE_KANT_3D_OPASITET = 0.75;
/** Veien i 3D (flyten i veivalg.js): meldinger nederst, ruta som lag i kartet og teksten i panelet. */
const vei = lagVeivalg({
	melding: (tekst, ms) => visMelding(tekst, ms),
	tegn: () => visRutevalg(),
	// Til en tur går veien til der turen starter, som til en sjøplass: ett mål, selve punktet
	hent: async (fra, mål) => {
		const valg = await hentRutevalg(fra, mål, ESRI_RUTE_NØKKEL, { sjø: mål.sjø });
		return mål.turStart ? valg.map((r) => ({ ...r, tilTur: true })) : valg;
	},
	// Veien tas bort; turen som vises (om noen) blir stående
	skjul: () => {
		stoppVeiFly();
		gåturRute = tur3d;
		if (stilKlar) kart.getSource("rute").setData(tur3d?.iRuteLag ? ruteSomGeojson(tur3d) : { type: "FeatureCollection", features: [] });
		visVeiValg();
	},
});
/** Startsted og rutevalg fra kartet (?fra=&rute=&fly=), vises når kartet er lastet. */
let startRute = null;
let veiRunde = 0;
const flyrVeien = () => $("#fly-veien").getAttribute("aria-pressed") === "true";

/** Viser valgene for veien: startsted, og «Fly veien» / «Skjul veien» når veien vises. */
function visVeiValg() {
	$("#vei-fra-sist").hidden = !lesStartsted();
	const { valg, nr } = vei;
	const rute = vei.rute ?? gåturRute;
	$("#fly-veien").hidden = !rute;
	$("#skjul-veien").hidden = !rute;
	// En tur fra turlista: «Fly turen» står framme ved «Fly rundt», ikke gjemt under «Veien» (eieren 2026-12-21)
	const turVises = !vei.rute && !!gåturRute;
	$("#fly-turen").hidden = !turVises;
	// «Fortsett» etter en stopp underveis, så lenge samme rute vises (eieren 2026-12-21)
	if (veiPause && veiPause.rute !== rute) veiPause = null;
	$("#fortsett-fly").hidden = !veiPause;
	$("#annen-rute").hidden = valg.length < 2;
	$("#annen-rute").textContent = `Annen rute (${nr + 1}/${valg.length})`;
	// Ruta og gangtiden står i panelet til veien skjules (eieren 2026-12-18)
	const tekst = $("#rute3d");
	tekst.hidden = !rute;
	if (vei.rute) tekst.innerHTML = `<strong>${esc(ruteOverskrift(rute))}</strong> ${esc(ruteTekst(rute))}${vei.vann.turStart && tur3d ? ` <strong>Så turen:</strong> ${esc(tur3d.tekst)}` : ""}`;
	else if (gåturRute) tekst.innerHTML = `<strong>Gåtur</strong> ${esc(gåturRute.tekst)}`;
}

/**
 * Viser veien fra `fra` til vannet som er valgt, rutevalg nr. `nr` (fra kartet via ?rute=; 0 er
 * raskeste). Gir true når ruta vises.
 */
async function visVeien(fra, nr = 0) {
	if (!valgt) return visMelding("Velg et vann først.", MELDING_MS);
	return vei.vis(fra, valgt, nr);
}

/** Leser ?fra=lng,lat&rute=n&fly=1 fra kartet. Gir null når det ikke er noe startsted. */
function ruteFraAdressen(søk) {
	const [lng, lat] = (søk.get("fra") ?? "").split(",").map(Number);
	if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
	const nr = Number.parseInt(søk.get("rute") ?? "0", 10);
	return { fra: { lng, lat }, nr: nr >= 0 ? nr : 0, fly: søk.get("fly") === "1" };
}

/** Tegner rutevalget som vises og flytter kameraet så hele ruta synes. */
function visRutevalg() {
	const { rute, fra } = vei;
	stoppVeiFly();
	kart.getSource("rute").setData(ruteSomGeojson(rute));
	visVeiValg();
	const mål = vei.vann;
	const turen = mål.turStart && tur3d ? tur3d.vei : [];
	// Veien til en tur vises sammen med hele turen (eieren 2026-12-21)
	if (turen.length && tur3d.iRuteLag) {
		const data = ruteSomGeojson(rute);
		data.features.push(...ruteSomGeojson(tur3d).features);
		kart.getSource("rute").setData(data);
	}
	const punkter = [[fra.lng, fra.lat], ...heleLinja(rute), [mål.lng, mål.lat], ...turen];
	const lng = punkter.map((p) => p[0]);
	const lat = punkter.map((p) => p[1]);
	stoppFly();
	kart.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], {
		padding: { top: 90, bottom: $(".panel3d").offsetHeight + 30, left: 40, right: 70 },
		pitch: FLY_PITCH,
		bearing: retning([fra.lng, fra.lat], [mål.lng, mål.lat]),
		duration: FLY_TIL_MS,
	});
}

/** Målet for veien når en tur vises og ikke noe vann er valgt: der turen starter. */
function turMål() {
	if (!tur3d?.vei.length) return null;
	const [lng, lat] = tur3d.vei[0];
	return { lng, lat, sjø: true, turStart: true };
}

function veiFra(kilde) {
	const mål = valgt ?? turMål();
	if (!mål) return visMelding("Velg et vann først.", MELDING_MS);
	return vei.fraKilde(kilde, mål);
}

/**
 * Der «Fly veien» ble stoppet underveis: ruta og hvor langt kameraet var kommet (punktnummer med
 * desimal, se banePunkt). «Fortsett» flyr videre derfra (eieren 2026-12-21) så lenge samme rute
 * vises; «Fly veien» begynner fra starten.
 */
let veiPause = null;
/** Ruta som flys nå og hvor langt kameraet er kommet, mens «Fly veien» går. */
let veiSted = null;
/** Henter kartbilder og høyder foran kameraet mens «Fly veien» går (flislast.js). */
let veiKøer = [];
let veiRaf = null;

/**
 * Køene som henter flyfoto og høyder langs `p` før kameraet kommer dit, inn i de samme minnene som
 * kartet leser fra. Kameraet begynner ved punkt `fraSteg`, og bare veien derfra hentes. Før hentet
 * «Fortsett» hele veien fra starten på nytt (2179 kartbilder etter 20 km til Kalstø), og kameraet
 * krøp i minstefart til køen hadde tatt igjen kameraet («stopper nesten opp», eieren 2026-12-21).
 */
function lagVeiKøer(p, kurs, fraSteg) {
	const forhold = window.innerWidth / window.innerHeight;
	return [
		lagFlisKø(fliserLangs(p, kurs, sonerFor(VEI_FLYFOTO_SONER, forhold), fraSteg), (f) => flyfotoMinne.hent(f.z, f.x, f.y), VEI_HENT_SAMTIDIG, VEI_FLYFOTO_FORAN),
		lagFlisKø(fliserLangs(p, kurs, sonerFor(VEI_TERRENG_SONER, forhold), fraSteg), (f) => lagTerrengFlis(TERRENG_URL, f.z, f.x, f.y), VEI_HENT_SAMTIDIG, VEI_TERRENG_FORAN),
	];
}

/**
 * «Fly veien»: kameraet følger veien i én jevn bevegelse og ser litt fram langs den, så det siste
 * stykket i terrenget, og ender over vannet. Farten følger fartsvalget. Posisjonen regnes ut for
 * hvert bilde langs en myk bane gjennom punktene (banePunkt); før gikk kameraet i rette steg på
 * VEI_STEG_M med en liten stans og knekk mellom hvert («den hakker litt», eieren 2026-12-21).
 * Kartbildene hentes foran kameraet (lagVeiKøer), og farten sakker hvis de ikke rekker fram.
 * Med `fortsett` begynner turen der den sist ble stoppet (veiPause).
 */
function startVeiFly({ fortsett = false } = {}) {
	const rute = vei.rute ?? gåturRute;
	if (!rute) return;
	stoppFly();
	stoppVeiFly();
	$("#fly-veien").setAttribute("aria-pressed", "true");
	$("#fly-veien").textContent = "Stopp";
	const runde = ++veiRunde;
	// Med veien til en tur flyr kameraet først veien og så hele turen
	const turen = vei.rute && vei.vann.turStart && tur3d ? tur3d.vei : [];
	const p = jevnePunkter([...heleLinja(rute), ...turen], VEI_STEG_M);
	const kurs = mykKurs(hovedKurs(p, VEI_SE_FRAM, VEI_SNU_GRADER), VEI_SVING_STEG);
	const sist = p.length - 1;
	let u = fortsett && veiPause?.rute === rute ? Math.min(veiPause.u, sist) : 0;
	veiPause = null;
	veiSted = { rute, u };
	const køer = lagVeiKøer(p, kurs, Math.floor(u));
	veiKøer = køer;
	const stegPerSek = () => FART[fart].veiMps / VEI_STEG_M;
	const hentFram = () => køer.forEach((kø) => kø.fram(Math.ceil(u + stegPerSek() * VEI_HENT_FRAM_S), Math.floor(u)));
	hentFram();
	let andel = 1;
	let forrige = null;
	const bilde = (nå) => {
		if (runde !== veiRunde) return;
		const ms = forrige === null ? 0 : Math.min(nå - forrige, VEI_MAKS_BILDE_MS);
		forrige = nå;
		const buffer = Math.min(...køer.map((kø) => kø.klarTil())) - u;
		andel += (fartFor(buffer, stegPerSek() * VEI_BUFFER_S, VEI_MIN_FART) - andel) * Math.min(1, ms / VEI_FART_MYK_MS);
		const i = Math.min(Math.floor(u), sist - 1);
		const stegM = i < 0 ? 1 : Math.max(1, avstandM({ lng: p[i][0], lat: p[i][1] }, { lng: p[i + 1][0], lat: p[i + 1][1] }));
		u = Math.min(sist, u + (FART[fart].veiMps * andel * ms) / 1000 / stegM);
		veiSted.u = u;
		kart.jumpTo({ center: banePunkt(p, u), bearing: kursVed(kurs, u) });
		if (u >= sist) {
			// Framme: fortsett med «Fly rundt» rundt vannet til brukeren trykker Stopp (eieren 2026-12-17)
			stoppVeiFly({ framme: true });
			startFly({ zoom: NÆRBILDE.zoom });
			return;
		}
		hentFram();
		veiRaf = requestAnimationFrame(bilde);
	};
	kart.easeTo({ center: banePunkt(p, u), zoom: VEI_ZOOM, pitch: FLY_PITCH, bearing: kursVed(kurs, u), duration: FLY_TIL_MS });
	kart.once("moveend", async () => {
		if (runde !== veiRunde) return;
		lasterKartet = true;
		visPanel();
		await ventPåKartbildene(VEI_VENT_MAKS_MS);
		if (runde !== veiRunde) return;
		lasterKartet = false;
		visPanel();
		veiRaf = requestAnimationFrame(bilde);
	});
	visVeiValg();
	visPanel();
}

/** Sann mens kameraet flytter seg, også i «Fly veien» (som flytter det bilde for bilde). */
const kameraGår = () => kart.isMoving() || flyrVeien();

/** Sann mens «Fly veien» venter på kartbildene ved startpunktet (teksten i panelet sier det). */
let lasterKartet = false;

/**
 * Venter til kartet er ferdig tegnet med alle kartbilder og høyder der kameraet står («idle»), men
 * aldri lenger enn `maksMs`. Må kalles når kameraet står stille; da tegnes kartet ferdig og «idle» kommer.
 */
function ventPåKartbildene(maksMs) {
	return new Promise((ferdig) => {
		const tidsfrist = setTimeout(() => {
			kart.off("idle", klar);
			ferdig(false);
		}, maksMs);
		function klar() {
			clearTimeout(tidsfrist);
			ferdig(true);
		}
		kart.once("idle", klar);
		kart.triggerRepaint();
	});
}

/**
 * Stopper «Fly veien». Underveis huskes stedet, så «Fortsett» kan fly videre derfra; `framme` er
 * sann når turen er ferdig, og da er det ikke noe å fortsette på.
 */
function stoppVeiFly({ framme = false } = {}) {
	if (!flyrVeien()) return;
	$("#fly-veien").setAttribute("aria-pressed", "false");
	$("#fly-veien").textContent = "Fly veien";
	// Også stoppet før kameraet rakk å flytte seg (mens kartet lastet): da fortsetter det fra starten
	veiPause = !framme && veiSted ? { ...veiSted } : null;
	veiSted = null;
	veiRunde++;
	cancelAnimationFrame(veiRaf);
	veiKøer.forEach((kø) => kø.stopp());
	veiKøer = [];
	lasterKartet = false;
	kart.stop();
	visVeiValg();
	visPanel();
}

/**
 * Panelet folder seg sammen til «Stopp» og fart mens kameraet flyr, så det ikke er i veien
 * (eieren 2026-12-17: «knappen nederst tar mye plass og kommer i veien»).
 */
function visPanel() {
	const flyrNå = flyr() || flyrVeien();
	$(".panel3d").classList.toggle("flyr", flyrNå);
	if (lasterKartet && flyrVeien()) $("#flyr-tekst").textContent = "Laster kartet … (Stopp)";
	else $("#flyr-tekst").textContent = flyrVeien() ? "Stopp «Fly veien»" : "Stopp «Fly rundt»";
}

// ---------- Fly rundt og spill av dagen ----------
/** Øker ved hver start og stopp; en ventende «moveend» fra en gammel runde gjør da ingenting. */
let flyRunde = 0;
const flyr = () => $("#fly-rundt").getAttribute("aria-pressed") === "true";
/** Grader per steg i «Fly rundt»; nytt fartsvalg slår inn ved neste steg. */
const FLY_STEG_GRADER = 30;
/**
 * Kameravinkel mens «Fly rundt» går (eieren 2026-12-16). Start-vinkelen (NÆRBILDE, 72°) viser himmel
 * og nattlys i horisonten, men koster nesten dobbelt så mye per bilde som 62°.
 */
const FLY_PITCH = 62;
/** «Fly rundt» fra lenger unna enn dette zoomer inn hit først (NÆRBILDE er 14,6). */
const FLY_MIN_ZOOM = 13;
const FLY_START_MS = 800;
let tidRaf = null;

/**
 * «Fly rundt» lar MapLibre rotere kameraet i korte, lineære steg (easeTo). Da regnes posisjonen ut i
 * samme bilde som tegnes; da koden selv snudde kameraet i hvert bilde, ble gangen ujevn («hopp»).
 */
/**
 * Starter «Fly rundt». `zoom` flytter kameraet til den zoomen først (etter «Fly veien»).
 */
function startFly({ zoom = null } = {}) {
	stoppVeiFly();
	// Langt unna går kameraet i ring rundt et lite punkt; zoom inn først (eieren 2026-12-18)
	if (zoom === null && kart.getZoom() < FLY_MIN_ZOOM) zoom = FLY_MIN_ZOOM;
	const knapp = $("#fly-rundt");
	knapp.setAttribute("aria-pressed", "true");
	const runde = ++flyRunde;
	const neste = () => {
		if (runde !== flyRunde) return;
		const varighet = (FART[fart].rundeSek * 1000 * FLY_STEG_GRADER) / 360;
		kart.easeTo({ bearing: kart.getBearing() + FLY_STEG_GRADER, duration: varighet, easing: (t) => t });
		kart.once("moveend", neste);
	};
	// Lavere vinkel mens kameraet går rundt (færre kartbilder mot horisonten, mindre hakking),
	// og vannet midt i bildet så kameraet går i ring rundt det
	const pitch = Math.min(kart.getPitch(), FLY_PITCH);
	kart.easeTo({ ...(valgt ? { center: [valgt.lng, valgt.lat] } : {}), ...(zoom === null ? {} : { zoom }), pitch, duration: zoom === null ? FLY_START_MS : FLY_TIL_MS });
	kart.once("moveend", neste);
	visPanel();
}

/**
 * Stopper «Fly rundt». Kameraet blir stående med den vinkelen det har, så man kan se på vannet og
 * terrenget derfra (eieren 2026-12-18; før vippet det tilbake til 72°). Vinkelen endres med to fingre
 * eller kompasset.
 */
function stoppFly() {
	if (!flyr()) return;
	$("#fly-rundt").setAttribute("aria-pressed", "false");
	flyRunde++;
	kart.stop();
	visPanel();
}

function visTidKnapp(spiller) {
	const knapp = $("#spill-tid");
	knapp.setAttribute("aria-pressed", String(spiller));
	knapp.setAttribute("aria-label", spiller ? "Stopp" : "Spill av dagen");
	knapp.title = spiller ? "Stopp" : "Spill av dagen";
	knapp.querySelector(".ikon-spill").toggleAttribute("hidden", spiller);
	knapp.querySelector(".ikon-pause").toggleAttribute("hidden", !spiller);
}

function startTid() {
	visTidKnapp(true);
	const glider = $("#klokke");
	let minutter = Number(glider.value);
	let forrige = performance.now();
	const steg = (nå) => {
		const minutterPerMs = MINUTTER_PER_DØGN / (FART[fart].døgnSek * 1000);
		minutter = (minutter + Math.min(nå - forrige, MAKS_STEG_MS) * minutterPerMs) % MINUTTER_PER_DØGN;
		forrige = nå;
		glider.value = String(Math.floor(minutter));
		oppdaterSol({ avspilling: true });
		tidRaf = requestAnimationFrame(steg);
	};
	tidRaf = requestAnimationFrame(steg);
}

function stoppTid() {
	visTidKnapp(false);
	if (tidRaf) cancelAnimationFrame(tidRaf);
	tidRaf = null;
	oppdaterSol(); // siste lys stemmer med klokkeslettet der avspillingen stoppet
}

function lesFart() {
	try {
		const lagret = localStorage.getItem(FART_NØKKEL);
		if (lagret in FART) return lagret;
	} catch {
		/* privat modus */
	}
	return FART_STANDARD;
}

const FART_NAVN = { sakte: "Sakte", normal: "Normal", rask: "Rask" };

function velgFart(ny) {
	fart = ny;
	// Én knapp som bytter fart ved trykk (sparer en rad i panelet)
	for (const b of document.querySelectorAll("[data-fart-syklus]")) {
		b.textContent = FART_NAVN[ny];
		b.setAttribute("aria-label", `Fart: ${FART_NAVN[ny]}. Trykk for å bytte.`);
		b.title = "Fart for Fly rundt, Fly veien og Spill av dagen";
	}
	try {
		localStorage.setItem(FART_NØKKEL, ny);
	} catch {
		/* privat modus */
	}
}

// ---------- Kart ----------
function lagStil(vann) {
	return {
		version: 8,
		// Uten overganger: terrenget mellomlagrer bakken som bilde ved første bilde av en overgang,
		// så med overgang ble lysendringene tegnet ett steg for sent.
		transition: { duration: 0, delay: 0 },
		sources: {
			flyfoto: { type: "raster", tiles: [`${FLYFOTO_PROTOKOLL}://{z}/{x}/{y}`], tileSize: 256, maxzoom: 19, attribution: KILDE_FLYFOTO },
			terreng: { type: "raster-dem", tiles: [`${TERRENG_PROTOKOLL}://{z}/{x}/{y}`], encoding: "terrarium", tileSize: 256, maxzoom: TERRENG_MAKS_ZOOM, attribution: KILDE_TERRENG },
			// MapLibre anbefaler egen kilde for skyggelegging, med de samme flisene
			skygge: { type: "raster-dem", tiles: [`${TERRENG_PROTOKOLL}://{z}/{x}/{y}`], encoding: "terrarium", tileSize: 256, maxzoom: TERRENG_MAKS_ZOOM },
			nattlys: {
				type: "raster",
				tiles: [`${NATTLYS_PROTOKOLL}://{z}/{x}/{y}`],
				tileSize: 256,
				maxzoom: NATTLYS_MAKS_ZOOM,
				attribution: KILDE_NATTLYS,
			},
			vann: { type: "geojson", data: vannSomGeojson(vann) },
			rute: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Rute: Esri" },
			turer: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Turstier: © Kartverket (Turrutebasen)" },
			topper: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Topper: © Kartverket (stedsnavn, høydedata)" },
		},
		layers: [
			{ id: "flyfoto", type: "raster", source: "flyfoto", paint: { "raster-fade-duration": 200 } },
			{
				id: "skygge",
				type: "hillshade",
				source: "skygge",
				paint: {
					"hillshade-method": "standard",
					"hillshade-illumination-anchor": "map",
					"hillshade-shadow-color": "#050a12",
					"hillshade-highlight-color": "#fffaf0",
					"hillshade-accent-color": "#0d1a2b",
				},
			},
			{ id: "nattlys", type: "raster", source: "nattlys", paint: { "raster-opacity": 0, "raster-fade-duration": 0 } },
			// Den valgte turen fra turlista (?tur=…): under veien, så veien alltid synes
			{ id: "tur-kant", type: "line", source: "turer", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": TUR_KANT, "line-opacity": 0.8, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 3.5, 15, 7] } },
			{ id: "tur", type: "line", source: "turer", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": TUR_FARGE, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 2, 15, 4.5] } },
			// Veien: hvit kant og klar farge; det siste stykket i terrenget stiplet
			{ id: "rute-kant", type: "line", source: "rute", filter: ["==", ["get", "type"], "vei"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": RUTE_KANT, "line-opacity": RUTE_KANT_3D_OPASITET, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3, 15, 6.5] } },
			{ id: "rute", type: "line", source: "rute", filter: ["==", ["get", "type"], "vei"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": RUTE_FARGE_3D, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.8, 15, 4] } },
			{ id: "rute-terreng", type: "line", source: "rute", filter: ["==", ["get", "type"], "terreng"], layout: { "line-cap": "round" }, paint: { "line-color": RUTE_FARGE_3D, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 15, 3.5], "line-dasharray": [0.5, 2.5] } },
			// Toppene (tillegg, slås på i kartet): brune prikker, gull der du har vært
			{
				id: "topp",
				type: "circle",
				source: "topper",
				minzoom: TOPP_MIN_ZOOM - 1,
				paint: {
					"circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 15, 6],
					"circle-color": ["case", ["get", "besøkt"], TOPP_BESØKT_FARGE, TOPP_FARGE],
					"circle-stroke-color": "#ffffff",
					"circle-stroke-width": 1.5,
				},
			},
			{
				id: "vann-ring",
				type: "circle",
				source: "vann",
				paint: {
					"circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 4, 15, 9],
					"circle-color": ["get", "farge"],
					"circle-stroke-color": "#ffffff",
					"circle-stroke-width": 2,
					"circle-pitch-alignment": "map",
				},
			},
		],
		terrain: { source: "terreng", exaggeration: TERRENG_FORSTERKNING },
	};
}

function lagKart(vann, start) {
	maplibregl.addProtocol(NATTLYS_PROTOKOLL, hentNattlys);
	maplibregl.addProtocol(TERRENG_PROTOKOLL, hentTerreng);
	maplibregl.addProtocol(FLYFOTO_PROTOKOLL, hentFlyfoto);
	kart = new maplibregl.Map({
		container: "kart3d",
		style: lagStil(vann),
		center: start ? [start.lng, start.lat] : KARMØY_SENTRUM,
		...(start ? NÆRBILDE : OVERSIKT),
		maxPitch: 85,
		maxBounds: KARMØY_OMRÅDE,
		pixelRatio: Math.min(window.devicePixelRatio || 1, MAKS_PIKSELTETTHET),
		// Forbeholdet sto før nederst i panelet; nå ligger det sammen med kildene bak ⓘ
		attributionControl: { compact: true, customAttribution: `Krever nett. Høyder er forsterket ×${TERRENG_FORSTERKNING.toLocaleString("nb")} for å synes bedre. Vær: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0).` },
	});
	kart.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
	// Fargelaget for lysstyrke og fargetone ligger rett over kartbildet og under markøren
	const fargelag = document.createElement("div");
	fargelag.className = "tone3d";
	kart.getCanvas().after(fargelag);
	// Regnstriper over kartet når varselet har regn
	const regnlag = document.createElement("div");
	regnlag.className = "regn3d";
	regnlag.hidden = true;
	regnlag.innerHTML = `<div class="regn-byge"><div class="regn-skrå">${REGN_LAG.map(() => "<i></i>").join("")}</div></div>`;
	fargelag.after(regnlag);
	kart.on("rotate", snuVindpil);

	let flyfotoFeil = false;
	kart.on("error", (e) => {
		// Uten listener skriver MapLibre feilen til konsollen; her vises en melding i stedet
		if (flyfotoFeil || !navigator.onLine) return;
		if (e.sourceId === "flyfoto" || e.sourceId === "terreng" || e.sourceId === "skygge") {
			flyfotoFeil = true;
			visMelding("Noen kartbilder lastes ikke. Sjekk nettet og prøv igjen.");
		}
	});
	kart.once("load", () => {
		stilKlar = true;
		// Kildeteksten starter åpen i MapLibre; lukk den så den ikke dekker kartet (ⓘ åpner den)
		kart.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
		visValgt(start);
		oppdaterSol();
		visTurer3d();
		visTopper3d();
		if (startGåtur?.punkter.length > 1) visGåtur3d(startGåtur.punkter, startGåtur.fly, startGåtur.navn);
		if (startForslag) visForslag3d(startForslag.id, startForslag.fly);
		// Fra ruteboksen i kartet: vis samme rutevalg, og fly veien med en gang når det er bedt om
		if (start && startRute) visVeien(startRute.fra, startRute.nr).then((vist) => vist && startRute.fly && startVeiFly());
	});
	kart.once("idle", () => {
		performance.mark("3d-klar");
		visRinger3d(valgt);
	});

	kart.on("click", (e) => {
		// Etter «Velg i kartet» er trykket startstedet for veien
		if (vei.trykk(e.lngLat)) return;
		const { x, y } = e.point;
		const boks = [[x - TREFF_PX, y - TREFF_PX], [x + TREFF_PX, y + TREFF_PX]];
		const treff = kart.queryRenderedFeatures(boks, { layers: ["vann-ring"] });
		if (!treff.length) {
			const topp = kart.queryRenderedFeatures(boks, { layers: ["topp"] })[0];
			if (topp) return visMelding(`▲ ${toppTekst(topp.properties)}${topp.properties.besøkt ? " · du har vært her" : ""}`, MELDING_MS);
			const sti = kart.queryRenderedFeatures(boks, { layers: ["tur"] })[0];
			if (sti) visMelding(`${sti.properties.navn} – merket tur (Kartverket)`, MELDING_MS);
			return;
		}
		// Nærmeste sirkel til trykket, hvis flere er innenfor
		const nærmest = treff
			.map((f) => ({ id: f.properties.id, p: kart.project(f.geometry.coordinates) }))
			.sort((a, b) => Math.hypot(a.p.x - x, a.p.y - y) - Math.hypot(b.p.x - x, b.p.y - y))[0];
		velgVann(nærmest.id);
	});
	// Navnelappene for nabovann ligger oppå hverandre på avstand; vis dem bare når du er nær
	const visNabolapper = () => kart.getContainer().classList.toggle("nabo-skjult", kart.getZoom() < NABO_MIN_ZOOM);
	kart.on("zoom", visNabolapper);
	kart.once("load", visNabolapper);
	// Solglitteret blir mindre jo lenger ut det zoomes (eieren: for stort langt unna)
	const skalerGlitter = () => kart.getContainer().style.setProperty("--glitter-skala", glitterSkala(kart.getZoom()).toFixed(2));
	kart.on("zoom", skalerGlitter);
	kart.once("load", skalerGlitter);
	for (const lag of ["vann-ring", "tur", "topp"]) {
		kart.on("mouseenter", lag, () => (kart.getCanvas().style.cursor = "pointer"));
		kart.on("mouseleave", lag, () => (kart.getCanvas().style.cursor = ""));
	}
	// Stopp «Fly rundt» og «Fly veien» når brukeren tar på kartet selv (kameraets egne easeTo-steg
	// har ingen originalEvent)
	for (const hendelse of ["dragstart", "zoomstart", "rotatestart", "pitchstart"]) {
		kart.on(hendelse, (e) => {
			if (!e.originalEvent) return;
			stoppFly();
			stoppVeiFly();
		});
	}
}

// ---------- Oppstart ----------
function koble() {
	$("#klokke").addEventListener("input", () => {
		stoppTid();
		oppdaterSol();
	});
	$("#naa").addEventListener("click", () => {
		stoppTid();
		settNå();
	});
	$("#spill-tid").addEventListener("click", () => (tidRaf ? stoppTid() : startTid()));
	$("#vaer3d").addEventListener("click", () => vær && visMelding(værTekst(vær), MELDING_MS));
	velgFart(lesFart());
	const fartRekke = Object.keys(FART);
	for (const b of document.querySelectorAll("[data-fart-syklus]")) {
		b.addEventListener("click", () => velgFart(fartRekke[(fartRekke.indexOf(fart) + 1) % fartRekke.length]));
	}
	$("#stopp-flyging").addEventListener("click", () => {
		stoppFly();
		stoppVeiFly();
	});
	// ▾ folder panelet sammen til bare klokkeslett-raden; valget huskes
	const settSammen = (sammen) => {
		$(".panel3d").classList.toggle("sammen", sammen);
		$("#panel-sammen").setAttribute("aria-expanded", String(!sammen));
		$("#panel-sammen").setAttribute("aria-label", sammen ? "Vis knappene" : "Skjul knappene");
		$("#panel-sammen").title = sammen ? "Vis knappene" : "Skjul knappene";
	};
	try {
		settSammen(localStorage.getItem(PANEL_SAMMEN_NØKKEL) === "1");
	} catch {
		/* privat modus */
	}
	$("#panel-sammen").addEventListener("click", () => {
		const sammen = !$(".panel3d").classList.contains("sammen");
		settSammen(sammen);
		try {
			localStorage.setItem(PANEL_SAMMEN_NØKKEL, sammen ? "1" : "0");
		} catch {
			/* privat modus */
		}
	});
	// Kildeteksten nederst i kartet skal stå over panelet, uansett hvor høyt panelet er
	new ResizeObserver(([e]) => document.documentElement.style.setProperty("--panel-h", `${Math.ceil(e.target.offsetHeight)}px`)).observe($(".panel3d"));
	$("#fly-rundt").addEventListener("click", () => (flyr() ? stoppFly() : startFly()));
	$("#vei-knapp").addEventListener("click", () => {
		const åpen = $("#vei-knapp").getAttribute("aria-expanded") === "true";
		$("#vei-knapp").setAttribute("aria-expanded", String(!åpen));
		$("#vei-valg").hidden = åpen;
		visVeiValg();
	});
	for (const b of document.querySelectorAll("[data-vei-fra]")) b.addEventListener("click", () => veiFra(b.dataset.veiFra));
	$("#fly-veien").addEventListener("click", () => (flyrVeien() ? stoppVeiFly() : startVeiFly()));
	$("#fly-turen").addEventListener("click", () => startVeiFly());
	$("#fortsett-fly").addEventListener("click", () => startVeiFly({ fortsett: true }));
	$("#annen-rute").addEventListener("click", () => vei.annen());
	$("#skjul-veien").addEventListener("click", () => {
		vei.skjul();
		visMelding("");
	});
	// Ikke bruk batteri på animasjoner når siden ikke vises
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) return;
		stoppFly();
		stoppVeiFly();
		stoppTid();
	});
	// Statusfargene er ulike i lys og mørk modus
	matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
		if (!stilKlar) return;
		kart.getSource("vann").setData(vannSomGeojson(alleVann));
		visValgt(valgt);
	});
}

// ---------- Gåtur fra kartet (gatur.js) ----------
/** Punktene fra kartet (?gatur=…), regnes ut når kartet er lastet. */
let startGåtur = null;
/** Turforslaget fra turlista (?forslag=<id>): { id, fly }, eller null. */
let startForslag = null;
/** Gåturen som vises, i samme form som en rute ({ vei: linje }) så «Fly veien» kan fly den. */
let gåturRute = null;
/**
 * Turen 3D er åpnet for (gåtur, turforslag eller merket tur). Den blir stående når veien dit vises
 * og skjules igjen; `iRuteLag` er sann når den tegnes i laget «rute» (ikke for merkede turer).
 */
let tur3d = null;

/**
 * Regner gangveien mellom punktene på nytt (som i kartet), tegner den og flytter kameraet så hele
 * turen synes. Med `fly` starter «Fly veien» med en gang.
 */
async function visGåtur3d(punkter, fly, navn = "Gåtur") {
	tur3d = null;
	vei.skjul();
	visMelding("Regner ut gåturen …");
	const tur = lagGåtur({ tegn: () => {}, stier: async () => (await lastTurer())?.deler.map((d) => d.linje) ?? null });
	tur.start();
	for (const p of punkter) await tur.leggTil(p);
	tur.ferdig();
	if (!tur.etapper.some(Boolean)) return visMelding("Fant ingen gangvei for turen. Sjekk nettet og prøv igjen.", MELDING_MS);
	visMelding("");
	// Punkter uten eget navn får nærmeste stedsnavn fra Kartverket (eieren 2026-12-21)
	const navnene = await Promise.all(punkter.map(async (p) => (erNummerNavn(p.navn) ? ((await stedVed(p))?.navn ?? p.navn) : p.navn)));
	visGåturLinje({ linje: tur.linje, tekst: gåturTekst(tur), navn, status: navnene.join(" → ") }, fly);
}

/**
 * Viser et turforslag fra turlista (?forslag=<id>) med traseen som står i turforslag.json. Den
 * regnes ikke på nytt fra start og mål: forslaget kan gå via punkter eieren har vist, og da ville
 * 3D ellers vist en annen vei enn kartet (eieren 2026-12-21).
 */
async function visForslag3d(id, fly) {
	tur3d = null;
	vei.skjul();
	const t = (await lastTurforslag())?.turer.find((x) => x.id === id);
	if (!t) return visMelding("Fant ikke turen. Sjekk nettet og prøv igjen.", MELDING_MS);
	$("#tilbake").href = `/#forslag-${encodeURIComponent(t.id)}`;
	visGåturLinje({ linje: t.linje, tekst: forslagFakta(t), navn: t.navn, status: t.punkter.map((p) => p.navn).join(" → ") }, fly);
}

/** Tegner en ferdig gåtur ({ linje, tekst, navn, status }) og flytter kameraet så hele turen synes. */
function visGåturLinje({ linje, tekst, navn, status }, fly) {
	tur3d = gåturRute = { vei: linje, første: null, siste: null, tekst, iRuteLag: true };
	$("#vann-navn").textContent = navn;
	$("#vann-status").innerHTML = `<span class="status-prikk" style="background:${RUTE_FARGE_3D}"></span>${esc(status)}`;
	document.title = `${navn} i 3D – ${APP_NAVN}`;
	kart.getSource("rute").setData(ruteSomGeojson(gåturRute));
	visVeiValg();
	const lng = gåturRute.vei.map((p) => p[0]);
	const lat = gåturRute.vei.map((p) => p[1]);
	kart.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], {
		padding: { top: 90, bottom: $(".panel3d").offsetHeight + 30, left: 40, right: 70 },
		pitch: FLY_PITCH,
		duration: FLY_TIL_MS,
	});
	if (fly) startVeiFly();
}

// ---------- Turer (turlista i kartet, se turer.js) ----------
/** Stibiten fra kartet (?tur=<nr>, «Se i 3D» i infoboksen for en tur), eller null. */
let startTur = null;
/** Ruta (?rute=<nr>) når stibiten hører til flere; -1 gir den første navngitte. */
let startTurRute = -1;
/** «Fly turen i 3D» (?tur=<nr>&fly=1): fly langs turen når den vises. */
let startTurFly = false;

/**
 * Tegner turen når 3D er åpnet for en tur fra turlista; andre turer vises ikke (eieren 2026-12-21).
 * Navnet står øverst, og kameraet viser hele ruta.
 */
async function visTurer3d() {
	if (startTur === null) return;
	const data = await lastTurer();
	if (!data) return visMelding("Fant ikke turen. Sjekk nettet og prøv igjen.", MELDING_MS);
	if (!data.deler[startTur] || valgt) return;
	const nr = ruteNr(data, startTur, startTurRute);
	kart.getSource("turer").setData(turSomGeojson(data, startTur, nr));
	const navn = turNavn(data, startTur, nr);
	$("#vann-navn").textContent = navn;
	$("#vann-status").innerHTML = `<span class="status-prikk" style="background:${TUR_FARGE}"></span>Merket tur · Kartverket`;
	$("#tilbake").href = `/#tur-${startTur}${nr >= 0 && nr !== ruteNr(data, startTur) ? `-${nr}` : ""}`;
	document.title = `${navn} i 3D – ${APP_NAVN}`;
	// «Fly veien» flyr langs turen, satt sammen til én linje
	tur3d = gåturRute = { vei: ruteLinje(data, startTur, nr), første: null, siste: null, tekst: navn, iRuteLag: false };
	visVeiValg();
	const punkter = punkterFor(data, startTur, nr);
	const lng = punkter.map((p) => p[0]);
	const lat = punkter.map((p) => p[1]);
	kart.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], {
		padding: { top: 90, bottom: $(".panel3d").offsetHeight + 30, left: 40, right: 70 },
		pitch: FLY_PITCH,
		duration: FLY_TIL_MS,
	});
	if (startTurFly) kart.once("moveend", () => startVeiFly());
}

// ---------- Topper (tillegg, se topper.js) ----------
/** Toppen fra kartet (?topp=<id>, «Se i 3D» i infoboksen for en topp), eller null. */
let startTopp = null;
/** «Fly rundt i 3D» (?topp=<id>&fly=1): gå i ring rundt toppen når kameraet er der. */
let startToppFly = false;

/** Toppene du har vært på (tabellen toppbesok), eller ingen når databasen ikke kan åpnes. */
async function besøkteTopper() {
	try {
		const { query } = await import("/db.js");
		return new Set((await query("SELECT DISTINCT topp_id FROM toppbesok")).map((r) => r.topp_id));
	} catch {
		return new Set();
	}
}

/**
 * Tegner toppene når tillegget er slått på i kartet (valget deles via localStorage), eller når 3D er
 * åpnet for en topp. Da vises navnet og høyden øverst, og kameraet flyr til toppen.
 */
async function visTopper3d() {
	if (!visTopperValgt() && startTopp === null) return;
	const data = await lastTopper();
	if (!data) return visMelding("Fant ikke toppene. Sjekk nettet og prøv igjen.", MELDING_MS);
	const besøkte = await besøkteTopper();
	kart.getSource("topper").setData(topperSomGeojson(data.topper, besøkte));
	const t = data.topper.find((x) => x.id === startTopp);
	if (!t || valgt) return;
	$("#vann-navn").textContent = t.navn;
	$("#vann-status").innerHTML = `<span class="status-prikk" style="background:${besøkte.has(t.id) ? TOPP_BESØKT_FARGE : TOPP_FARGE}"></span>${esc(t.type)}${t.moh == null ? "" : ` · ca. ${t.moh} moh.`}${besøkte.has(t.id) ? " · du har vært her" : ""}`;
	$("#tilbake").href = `/#topp-${encodeURIComponent(t.id)}`;
	document.title = `${t.navn} i 3D – ${APP_NAVN}`;
	const el = document.createElement("div");
	el.className = "markør3d toppmerke3d";
	el.innerHTML = `<span class="navn">▲ ${esc(toppTekst(t))}</span><span class="stang"></span><span class="fot" style="background:${besøkte.has(t.id) ? TOPP_BESØKT_FARGE : TOPP_FARGE}"></span>`;
	markør?.remove();
	markør = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([t.lng, t.lat]).addTo(kart);
	kart.easeTo({ center: [t.lng, t.lat], ...NÆRBILDE, duration: FLY_TIL_MS });
	if (startToppFly) kart.once("moveend", () => startFly());
}

async function start() {
	koble();
	settNå();
	if (!navigator.onLine) visMelding("3D-visningen krever nett. Det vanlige kartet virker uten nett.");
	try {
		const svar = await fetch("/data/seed.sql");
		if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
		alleVann = lesVann(await svar.text());
	} catch {
		visMelding("Fant ikke listen over vann. Sjekk nettet og prøv igjen.");
	}
	const søk = new URLSearchParams(location.search);
	const id = søk.get("vann");
	startRute = ruteFraAdressen(søk);
	const gatur = søk.get("gatur");
	if (gatur?.includes("sjo-")) sjøPlasser = await lastSjøplasser();
	const tur = Number.parseInt(søk.get("tur") ?? "", 10);
	startTur = Number.isInteger(tur) && tur >= 0 ? tur : null;
	startTurFly = startTur !== null && søk.get("fly") === "1";
	const turRute = Number.parseInt(søk.get("rute") ?? "", 10);
	startTurRute = Number.isInteger(turRute) ? turRute : -1;
	if (id?.startsWith("sjo-")) sjøPlasser = await lastSjøplasser();
	startTopp = søk.get("topp");
	startToppFly = startTopp !== null && søk.get("fly") === "1";
	const startVann = alleVann.find((v) => v.id === id) ?? sjøPlasser.find((v) => v.id === id) ?? null;
	if (id && !startVann && alleVann.length) visMelding("Fant ikke vannet. Trykk på et vann i kartet.");
	if (gatur) startGåtur = { punkter: gåturFraAdresse(gatur, (x) => alleVann.find((v) => v.id === x) ?? sjøPlasser.find((v) => v.id === x)), fly: søk.get("fly") === "1", navn: søk.get("navn") || undefined };
	const forslag = søk.get("forslag");
	if (forslag) startForslag = { id: forslag, fly: søk.get("fly") === "1" };
	if (!id && startTur === null && startTopp === null && !gatur && !forslag && alleVann.length) visMelding("Trykk på et vann for å se det nærmere.");
	valgt = startVann;
	try {
		lagKart(alleVann, startVann);
		hentFangster();
		hentVær();
		tell("3d");
	} catch {
		visMelding("Nettleseren kan ikke vise 3D-kart (WebGL mangler eller er slått av).");
	}
}

start();
