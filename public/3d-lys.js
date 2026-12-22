// Lys, sol og vær i 3D: rene beregninger uten kart (farger etter solhøyden, styrken på skygger og
// nattlys, tekstene om sol og vær, og regnmønsteret). Flyttet fra 3d.js (plans/rydding.md, steg 5),
// som bruker dem til å stille kartet.

import { SOL_HORISONT } from "./astro.js";
import { I_KOMMUNEN } from "./kommune.js";

const TIDSSONE = "Europe/Oslo";
/** Nedbør (mm i timen) fra dette regnes som regn. */
export const REGN_MIN_MM = 0.1;

// ---------- Farger etter solens høyde ----------
// Stoppunkter fra natt til full dag. Mellom to punkter blandes verdiene lineært.
// tone/toneStyrke legger et svakt fargefilter over bakken (gyllent ved solnedgang, blått om natta).
export const LYS = [
	{ h: -12, himmel: "#060c1c", horisont: "#142342", tone: "#0a1838", toneStyrke: 0.4, lysstyrke: 0.6 },
	{ h: -4, himmel: "#1d3160", horisont: "#c9746c", tone: "#2a2d60", toneStyrke: 0.28, lysstyrke: 0.75 },
	{ h: 2, himmel: "#4f6fa8", horisont: "#ffb36b", tone: "#ff8a3d", toneStyrke: 0.22, lysstyrke: 0.9 },
	{ h: 8, himmel: "#6d9fd6", horisont: "#ffd9a0", tone: "#ffb060", toneStyrke: 0.1, lysstyrke: 1 },
	{ h: 20, himmel: "#5d9be0", horisont: "#d6e8f7", tone: "#ffffff", toneStyrke: 0, lysstyrke: 1 },
];

const tilRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const tilHex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

const bland = (a, b, t) => a + (b - a) * t;

export const blandFarge = (a, b, t) => tilHex(tilRgb(a).map((c, i) => bland(c, tilRgb(b)[i], t)));

/** Lysverdier for en solhøyde (grader), blandet mellom nærmeste stoppunkter i LYS. */
export function lysFor(høyde) {
	if (høyde <= LYS[0].h) return LYS[0];
	const siste = LYS[LYS.length - 1];
	if (høyde >= siste.h) return siste;
	const i = LYS.findIndex((p) => p.h > høyde);
	const [a, b] = [LYS[i - 1], LYS[i]];
	const t = (høyde - a.h) / (b.h - a.h);
	return {
		himmel: blandFarge(a.himmel, b.himmel, t),
		horisont: blandFarge(a.horisont, b.horisont, t),
		tone: blandFarge(a.tone, b.tone, t),
		toneStyrke: bland(a.toneStyrke, b.toneStyrke, t),
		lysstyrke: bland(a.lysstyrke, b.lysstyrke, t),
	};
}

/** Farge blandet mot grått med samme lysstyrke (andel 0–1), for overskyet himmel dag og natt. */
export function gråere(hex, andel) {
	const [r, g, b] = tilRgb(hex);
	const l = 0.299 * r + 0.587 * g + 0.114 * b;
	return blandFarge(hex, tilHex([l, l, l]), andel);
}

// ---------- Skygger og nattlys ----------
// Skyggelegging (hillshade) etter solhøyde i grader, se skyggeStyrke(). Metoden «standard» lar flatt
// terreng stå urørt og gjør bare skråninger lysere eller mørkere: mer kontrast uten at mellomtonene
// blir mørkere (eieren 2026-12-16: «litt mer kontrast»).
const SKYGGE_AV_UNDER = -3;
const SKYGGE_FULL_VED = 6;
const SKYGGE_MAKS = 0.7;
const SKYGGE_DAG = 0.45;
/**
 * Hvor sterkt skyggeleggingen tegnes (0–1) for en solhøyde i grader: av når sola er godt under
 * horisonten, sterkest like etter soloppgang og litt svakere midt på dagen (flyfotoet har egne skygger).
 */
export function skyggeStyrke(høyde) {
	if (høyde <= SKYGGE_AV_UNDER) return 0;
	if (høyde <= SKYGGE_FULL_VED) return SKYGGE_MAKS * ((høyde - SKYGGE_AV_UNDER) / (SKYGGE_FULL_VED - SKYGGE_AV_UNDER));
	return SKYGGE_MAKS - (SKYGGE_MAKS - SKYGGE_DAG) * Math.min(1, (høyde - SKYGGE_FULL_VED) / 40);
}
/** Nattlyset tones inn fra solnedgang (0°) til det er mørkt (−8°). */
const NATTLYS_START = 0;
const NATTLYS_FULL = -8;
const NATTLYS_MAKS = 1;
/** Hvor sterkt nattlyset vises (0–1) for en solhøyde i grader: av om dagen, fullt når det er mørkt. */
export function nattlysStyrke(høyde) {
	if (høyde >= NATTLYS_START) return 0;
	return NATTLYS_MAKS * Math.min(1, (NATTLYS_START - høyde) / (NATTLYS_START - NATTLYS_FULL));
}

// ---------- Tekster om sol og vær ----------
const RETNINGER = ["nord", "nordøst", "øst", "sørøst", "sør", "sørvest", "vest", "nordvest"];
export const kompass = (grader) => RETNINGER[Math.round(grader / 45) % RETNINGER.length];
const klokkeFormat = new Intl.DateTimeFormat("nb-NO", { timeZone: TIDSSONE, hour: "2-digit", minute: "2-digit" });
export const klokke = (dato) => klokkeFormat.format(dato);
/** Kort tekst om sola (én linje i panelet) for en høyde og kompassretning i grader. */
export function solTekst(høyde, azimut) {
	if (høyde >= 1) return `Sola ${Math.round(høyde)}° i ${kompass(azimut)}`;
	if (høyde > SOL_HORISONT) return `Sola ved horisonten i ${kompass(azimut)}`;
	return `Sola under horisonten (${Math.round(høyde)}°)`;
}
/** Skydekke (%) for ikonene: delvis skyet fra første, overskyet fra andre (som i Fisketider). */
export const SKY_DELVIS_PST = 25;
export const SKY_OVERSKYET_PST = 75;
export function værIkon(v, solHøyde) {
	if ((v.nedbør ?? 0) >= REGN_MIN_MM) return "regn";
	if ((v.sky ?? 0) >= SKY_OVERSKYET_PST) return "sky";
	if ((v.sky ?? 0) >= SKY_DELVIS_PST) return solHøyde > 0 ? "delvisSky" : "sky";
	return solHøyde > 0 ? "sol" : "måne";
}
/** «Vær kl. 14: overskyet (80 %), regn 1,2 mm, 7 °C, vind 5 m/s fra sørvest.» */
export function værTekst(v) {
	const deler = [];
	if (v.sky != null) deler.push(`${v.sky >= SKY_OVERSKYET_PST ? "overskyet" : v.sky >= SKY_DELVIS_PST ? "delvis skyet" : "lite skyer"} (${Math.round(v.sky)} %)`);
	if ((v.nedbør ?? 0) >= REGN_MIN_MM) deler.push(`regn ${v.nedbør.toLocaleString("nb", { maximumFractionDigits: 1 })} mm i timen`);
	if (v.temp != null) deler.push(`${Math.round(v.temp)} °C`);
	if (v.vind != null) deler.push(`vind ${Math.round(v.vind)} m/s${v.vindretning != null ? ` fra ${kompass(v.vindretning)}` : ""}`);
	return `Vær kl. ${klokke(new Date(v.tid)).slice(0, 2)} ${I_KOMMUNEN}: ${deler.join(", ")}. Pila viser hvor vinden blåser. Varsel: Open-Meteo.`;
}

// ---------- Regnmønster ----------
/** Tilfeldige tall som blir like hver gang (samme dråpemønster), fra et frø. */
export function tilfeldig(frø) {
	let t = frø >>> 0;
	return () => {
		t = (t + 0x6d2b79f5) >>> 0;
		let x = Math.imul(t ^ (t >>> 15), 1 | t);
		x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
		return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Ett regnlag som SVG-flis (data-URL) med dråper av ulik lengde, bredde og styrke. Hver dråpe er en
 * smal stripe som svinner oppover (fart). Dråper som går over nederste kant tegnes også øverst, så
 * flisen kan gjentas uten skjøt.
 */
export function regnFlis(lag, tetthet, frø) {
	const r = tilfeldig(frø);
	const mellom = ([a, b]) => a + (b - a) * r();
	let streker = "";
	for (let i = 0; i < Math.round(lag.antall * tetthet); i++) {
		const x = r() * lag.str;
		const y = r() * lag.str;
		const lengde = mellom(lag.lengde);
		const bredde = mellom(lag.bredde);
		const stil = `width="${bredde.toFixed(2)}" height="${lengde.toFixed(1)}" rx="${(bredde / 2).toFixed(2)}" fill-opacity="${mellom(lag.alfa).toFixed(2)}"`;
		for (const dy of y + lengde > lag.str ? [0, -lag.str] : [0]) streker += `<rect x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" ${stil}/>`;
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lag.str}" height="${lag.str}"><defs><linearGradient id="d" x2="0" y2="1"><stop offset="0" stop-color="#e4ecff" stop-opacity="0"/><stop offset="1" stop-color="#eef3ff"/></linearGradient></defs><g fill="url(#d)">${streker}</g></svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
