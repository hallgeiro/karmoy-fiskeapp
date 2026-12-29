// Sol, himmel, skygger og vær i 3D: lyset følger klokkeslettet i panelet, og været (skyer, regn,
// vind) kommer fra samme varsel som Fisketider. Delt ut av 3d.js (gjennomgangen 2026-12-21).
import { $, lysPunkt, MIN_MS, MINUTTER_PER_DØGN, TIDSSONE, tilstand } from "/3d-felles.js";
import { gråere, klokke, lysFor, nattlysStyrke, REGN_MIN_MM, regnFlis, skyggeStyrke, solTekst, værIkon, værTekst } from "/3d-lys.js";
import { lokalDagStart, lokalDato, solHendelser, solPosisjon } from "/astro.js";
import { ikon } from "/ikoner.js";
import { GLITTER_MIN_SOLHØYDE } from "/sjopynt.js";
import { ferskVarsel, værVed } from "/varsel.js";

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
/** Stiene over flyfotoet mørkner med bakken, men aldri mer enn dette, så de kan ses om natta. */
const STIER_MIN_LYS = 0.55;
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
 * Regnlagene, nær og fjern: flisstørrelse (px, ulike tall så mønstrene ikke går i takt), dråper
 * per flis ved kraftig regn, lengde og bredde (px), gjennomsiktighet og tid for ett fall (s).
 * Nære dråper er lengre, sterkere og raskere (eieren 2026-12-17: «for jevnt og uniformt»). Bare to
 * lag: hvert av dem dekker hele skjermen og koster like mye i hvert bilde (eieren 2026-12-29).
 */
export const REGN_LAG = [
	{ str: 331, antall: 14, lengde: [18, 34], bredde: [1, 1.6], alfa: [0.25, 0.55], fall: 0.5 },
	{ str: 227, antall: 55, lengde: [5, 18], bredde: [0.6, 1.2], alfa: [0.12, 0.4], fall: 0.75 },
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
/** Værvarselet (varsel.js), eller null. */
let varsel3d = null;
/** Nedbøren (mm i timen) målingen (3d-maling.js) vil ha i stedet for varselet, eller null. */
let fastNedbør = null;

/** Viser regn som ved `mm` nedbør i timen (0 er opphold), uansett varsel. Bare for målingen. */
export function settFastNedbør(mm) {
	fastNedbør = mm;
	oppdaterSol();
}

// ---------- Sol, himmel og skygger ----------
const tidFraGlider = () => new Date(tilstand.dagStart.getTime() + Number($("#klokke").value) * MIN_MS);

const avrund = (verdi, steg) => Math.round(verdi / steg) * steg;
/** Sist satte verdier på terrenglagene, så de bare endres når de faktisk blir annerledes. */
const terrengLys = { retning: null, styrke: null, nattlys: null, nattlysSynlig: null, lysstyrke: null };
let sistTerreng = 0;

/** Setter en malingsegenskap bare når verdien er endret (hver endring tegner terrenget på nytt). */
function settTerreng(nøkkel, lag, egenskap, verdi) {
	if (terrengLys[nøkkel] === verdi) return;
	terrengLys[nøkkel] = verdi;
	tilstand.kart.setPaintProperty(lag, egenskap, verdi);
}


/** Skydekke 0–1 og regn 0–1 ved været i panelet; 0 uten varsel. */
function værStyrke() {
	const sky = tilstand.vær?.sky != null ? tilstand.vær.sky / 100 : 0;
	const mm = tilstand.vær?.nedbør ?? 0;
	const regn = mm >= REGN_MIN_MM ? Math.min(1, mm / REGN_FULL_MM) : 0;
	return { sky, regn };
}

/** Henter værvarselet (lagret eller fra nettet) og viser været. Uten varsel vises ikke noe vær. */
export async function hentVær() {
	varsel3d = await ferskVarsel();
	oppdaterSol();
}



/** Vindpila peker dit vinden blåser, sett fra kameraets retning. */
export function snuVindpil() {
	if (tilstand.vær?.vindretning == null || !tilstand.kart) return;
	const retning = tilstand.vær.vindretning + 180 - tilstand.kart.getBearing();
	$("#vaer3d .vind-pil").style.transform = `rotate(${retning}deg)`;
	// Regnet heller dit vinden blåser, sett fra kameraet (bare sidelengs del av vinden)
	const styrke = Math.min(1, (tilstand.vær.vind ?? 0) / REGN_FULL_VIND_MS);
	const skrå = REGN_MAKS_SKRÅ * styrke * Math.sin((retning * Math.PI) / 180);
	// Hele grader, og bare når den endres: dette kjøres for hvert bilde mens kartet dreier
	const skråEl = tilstand.kart.getContainer().querySelector(".regn-skrå");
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
	// På dråpelagene, ikke rundt dem (se 3d.css)
	for (const el of regnlag.querySelectorAll(".regn-skrå > i")) if (el.style.opacity !== synlig) el.style.opacity = synlig;
	if (!avspilling || regnTegnet === null) tegnRegn(regnlag, regn);
}

function visVær(solHøyde, avspilling = false) {
	const knapp = $("#vaer3d");
	const { regn } = værStyrke();
	const regnlag = tilstand.kart?.getContainer().querySelector(".regn3d");
	if (regnlag) visRegn(regnlag, regn, avspilling);
	knapp.hidden = !tilstand.vær;
	if (!tilstand.vær) return;
	knapp.querySelector(".vaer-ikon").innerHTML = ikon(værIkon(tilstand.vær, solHøyde));
	knapp.querySelector(".vind-tall").textContent = tilstand.vær.vind != null ? `${Math.round(tilstand.vær.vind)} m/s` : "";
	knapp.querySelector(".vind-pil").hidden = tilstand.vær.vindretning == null;
	knapp.setAttribute("aria-label", værTekst(tilstand.vær));
	snuVindpil();
}

/** Oppdaterer teksten om sola og himmel, lys og skygger i kartet (grovere steg under avspilling). */
export function oppdaterSol({ avspilling = false } = {}) {
	const tid = tidFraGlider();
	const [lat, lng] = lysPunkt();
	const sol = solPosisjon(tid, lat, lng);
	const lys = lysFor(sol.høyde);
	// Solglitteret ved sjøplassene vises bare når sola er oppe (style.css)
	tilstand.kart?.getContainer().classList.toggle("sol-oppe", sol.høyde > GLITTER_MIN_SOLHØYDE);
	tilstand.vær = værVed(varsel3d, tid.getTime());
	if (fastNedbør !== null) tilstand.vær = { tid: tid.getTime(), ...tilstand.vær, nedbør: fastNedbør };
	const { sky, regn } = værStyrke();
	$("#klokke-tekst").textContent = klokke(tid);

	const dag = solHendelser(tilstand.dagStart, new Date(tilstand.dagStart.getTime() + MINUTTER_PER_DØGN * MIN_MS), lat, lng);
	const oppNed = dag.opp && dag.ned ? ` · opp ${klokke(dag.opp)} · ned ${klokke(dag.ned)}` : "";
	$("#sol-tekst").textContent = solTekst(sol.høyde, sol.azimut) + oppNed;

	if (!tilstand.stilKlar) return;
	visVær(sol.høyde, avspilling);
	const himmel = gråere(lys.himmel, SKY_GRÅ * sky);
	const horisont = gråere(lys.horisont, SKY_GRÅ * sky);
	tilstand.kart.setSky({
		"sky-color": himmel,
		"horizon-color": horisont,
		"fog-color": horisont,
		"sky-horizon-blend": 0.6,
		"horizon-fog-blend": 0.7,
		"fog-ground-blend": 0.85,
	});
	// Mørkere og fargetone: to lag i fargelaget over kartet (svart for mørke, så fargetonen)
	const fargelag = tilstand.kart.getContainer().querySelector(".tone3d");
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
		tilstand.kart.setLayoutProperty("nattlys", "visibility", synlig);
	}
	// Mørkere bakke uten å dempe lysene: lysstyrken på flyfotoet, i steg (hver endring tegner terrenget)
	const mørkBakke = lys.lysstyrke * (1 - lys.toneStyrke * (1 - TONE_OVER_LYS)) * (1 - SKY_MØRKE * sky) * (1 - REGN_MØRKE * regn);
	settTerreng("lysstyrke", "flyfoto", "raster-brightness-max", avrund(mørkBakke, LYSSTYRKE_STEG));
	settTerreng("stilys", "stilag", "raster-brightness-max", avrund(Math.max(STIER_MIN_LYS, mørkBakke), LYSSTYRKE_STEG));
}



export function settNå() {
	tilstand.dagStart = lokalDagStart(TIDSSONE, lokalDato(TIDSSONE, Date.now()));
	$("#klokke").value = String(Math.min(MINUTTER_PER_DØGN - 1, Math.floor((Date.now() - tilstand.dagStart.getTime()) / MIN_MS)));
	oppdaterSol();
}
