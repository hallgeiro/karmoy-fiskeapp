// Turstier: Kartverkets merkede fotruter i Karmøy (Turrutebasen, CC BY 4.0), hentet med
// `npm run tur:hent` til /data/turer.json. Et tillegg i kartet og i 3D, av som standard
// (plans/turer.md, del A). Brukes av app.js (Leaflet) og 3d.js (MapLibre).

import { esc } from "./felles.js";

// ---------- Konstanter ----------

/** Nøkkelen i localStorage for «vis turstier»; deles av kartet og 3D. */
export const TUR_NØKKEL = "vis-turer";
/** Fargen på turstiene: oransje, ulik vannstatusene, sjøplassene og veien (rosa). */
export const TUR_FARGE = "#d9620b";
export const TUR_KANT = "#ffffff";
/**
 * Farger for de navngitte rutene, så de skilles fra hverandre (eieren 2026-12-18). Unngår rødt
 * (stier og forbud i kartet), grønt (fiskekort), blått (vann og sjøplasser) og rosa (veien).
 */
export const TUR_FARGER = ["#d9620b", "#7b4fd6", "#00897b", "#8d5524", "#b8860b", "#3949ab", "#c2185b", "#5d7a1f"];
/** Stier uten navn: dempet, så de navngitte rutene synes best. */
export const TUR_UTEN_NAVN_FARGE = "#8a6a4f";
/** Turstiene vises fra denne zoomen; på oversiktskartet blir de bare rot (eieren 2026-12-18). */
export const TUR_MIN_ZOOM = 12;

/**
 * Kommunens turkart: laget «Turstier» i Karmøy kommunes kartbildetjeneste (Norkart GISLINE WMS),
 * samme stier som i kommunekart.com. Eieren 2026-12-18: «Kommunens turkart kan brukes». Bare bilder
 * (ingen navn), men det dekker hele Karmøy, også vest og sør der Turrutebasen nesten ikke har stier.
 * Tjenesten sender CORS (*), så bildene kan brukes med COEP og leses i gangveien.
 */
export const KOMMUNE_TURKART_WMS = "https://wms.gisline.no/wms-Karmoy";
const KOMMUNE_TURKART_LAG = "Turstier";
const WEB_MERCATOR_HALV = 20037508.342789244;
const FLIS = 256;
const wmsAdresse = (bbox) =>
	`${KOMMUNE_TURKART_WMS}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${KOMMUNE_TURKART_LAG}&STYLES=&SRS=EPSG:3857&BBOX=${bbox}&WIDTH=${FLIS}&HEIGHT=${FLIS}&FORMAT=image/png&TRANSPARENT=true`;
/** Flismal for MapLibre (3D). */
export const KOMMUNE_TURKART_FLISMAL = wmsAdresse("{bbox-epsg-3857}");

/** Adressen til kommunens turkart for kartflis z/x/y (Web Mercator, som Kartverkets fliser). */
export function kommuneTurkartFlis(z, x, y) {
	const størrelse = (2 * WEB_MERCATOR_HALV) / 2 ** z;
	const vest = -WEB_MERCATOR_HALV + x * størrelse;
	const nord = WEB_MERCATOR_HALV - y * størrelse;
	return wmsAdresse(`${vest},${nord - størrelse},${vest + størrelse},${nord}`);
}

export const TUR_KILDER = {
	turrutebasen: "https://kartkatalog.geonorge.no/metadata/turrutebasen/d1422d17-6d95-4ef1-96ab-8af31744dd63",
	merkehandboka: "https://www.merkehandboka.no/",
	kommunekart: "https://kommunekart.com/klient/karm%C3%B8y/turstier",
	utno: "https://ut.no/utforsker/kommune/17396/karmy/turforslag",
	kommunen: "https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/",
};

/**
 * Gradering etter Merkehåndboka, som Turrutebasens kodeliste viser til (lest i WFS-skjemaet
 * 2026-12-18). Kodene S og I står uten forklaring i kodelista og vises derfor ikke som gradering.
 */
const GRADERING = { G: "Grønn – enkel", B: "Blå – middels", R: "Rød – krevende" };

/** Hva stien går på, fra kodelista «RuteFølger» i Turrutebasen. */
const FØLGER = {
	ST: "sti",
	US: "utydelig sti",
	IT: "terreng uten tydelig spor",
	TR: "traktorvei",
	SB: "skogsbilvei",
	TV: "turvei",
	LT: "tilrettelagt løype",
	GS: "gang- og sykkelvei",
	SV: "sykkelvei",
	SF: "sykkelfelt",
	FO: "fortau",
	BV: "bilvei",
	VV: "over vann",
};

/** Spesielle fotruter, fra kodelista «SpesialFotrutetype». */
const SPESIAL = { NT: "Natursti", KT: "Kultursti", KY: "Kyststi", HF: "Historisk ferdselsvei", TR: "Trimløype" };

// ---------- Data ----------

let lastet = null;

/** Turstiene ({ hentet, ruter, deler }) fra /data/turer.json; null uten nett og uten lagret kopi. */
export async function lastTurer() {
	if (lastet) return lastet;
	try {
		const svar = await fetch("/data/turer.json");
		if (!svar.ok) return null;
		lastet = await svar.json();
	} catch {
		return null;
	}
	return lastet;
}

/** Om turstiene skal vises (valget huskes på enheten). */
export function visTurerValgt() {
	try {
		return localStorage.getItem(TUR_NØKKEL) === "1";
	} catch {
		return false;
	}
}

export function lagreVisTurer(på) {
	try {
		localStorage.setItem(TUR_NØKKEL, på ? "1" : "0");
	} catch {
		/* privat modus */
	}
}

/** Rutene som stibit nr. `i` hører til; navngitte først. */
export function ruterFor(data, i) {
	return data.ruter.filter((r) => r.deler.includes(i)).sort((a, b) => (a.navn === null) - (b.navn === null));
}

/** Kort navn på stibit nr. `i`: rutenavnene, eller «Merket sti» når ingen har navn. */
export function turNavn(data, i) {
	const navn = ruterFor(data, i)
		.map((r) => r.navn)
		.filter(Boolean);
	return navn.length ? navn.join(" / ") : "Merket sti";
}

/** Alle punkter i ruta (eller stibiten når ruta ikke har navn), for å vise den i kartet. */
export function punkterFor(data, i) {
	const rute = ruterFor(data, i).find((r) => r.navn);
	const deler = rute ? rute.deler : [i];
	return deler.flatMap((d) => data.deler[d].linje);
}

/** Fargen til stibit nr. `i`: den første navngitte ruta den hører til, ellers dempet. */
export function turFarge(data, i) {
	const navngitte = data.ruter.filter((r) => r.navn);
	const nr = navngitte.findIndex((r) => r.deler.includes(i));
	return nr < 0 ? TUR_UTEN_NAVN_FARGE : TUR_FARGER[nr % TUR_FARGER.length];
}

/** Turstiene som GeoJSON for MapLibre, med `i` (nummeret på biten), `navn` og `farge` som egenskaper. */
export function turerSomGeojson(data) {
	return {
		type: "FeatureCollection",
		features: data.deler.map((d, i) => ({ type: "Feature", properties: { i, navn: turNavn(data, i), farge: turFarge(data, i), navngitt: ruterFor(data, i).some((r) => r.navn) }, geometry: { type: "LineString", coordinates: d.linje } })),
	};
}

const avstand2 = (a, b) => (a[0] - b[0]) ** 2 + ((a[1] - b[1]) * 2) ** 2; // grovt; bredde teller dobbelt på 59° N

/**
 * Ruta som stibit nr. `i` hører til, som én sammenhengende linje [lng, lat] å fly langs. Bitene i
 * Turrutebasen ligger ikke i rekkefølge og kan peke begge veier; her settes de sammen ved å ta
 * nærmeste ledige bit fra enden hver gang (snudd når det passer). Starter i en ende av ruta når den
 * har ender, ellers i den første biten. Hull mellom bitene blir rette streker.
 */
export function ruteLinje(data, i) {
	const rute = ruterFor(data, i).find((r) => r.navn);
	const deler = (rute ? rute.deler : [i]).map((d) => data.deler[d].linje);
	if (deler.length === 1) return deler[0];
	// En ende er et endepunkt som ingen andre biter starter eller slutter ved
	const ender = deler.flatMap((l) => [l[0], l.at(-1)]);
	const nærmeste = (p) => Math.min(...ender.filter((q) => q !== p).map((q) => avstand2(p, q)));
	let start = 0;
	let snu = false;
	let lengst = -1;
	deler.forEach((l, k) => {
		for (const [p, r] of [[l[0], false], [l.at(-1), true]]) {
			const d = nærmeste(p);
			if (d > lengst) [lengst, start, snu] = [d, k, r];
		}
	});
	const brukt = new Set([start]);
	const ut = snu ? [...deler[start]].reverse() : [...deler[start]];
	while (brukt.size < deler.length) {
		const ende = ut.at(-1);
		let best = null;
		deler.forEach((l, k) => {
			if (brukt.has(k)) return;
			for (const [p, r] of [[l[0], false], [l.at(-1), true]]) {
				const d = avstand2(ende, p);
				if (!best || d < best.d) best = { d, k, r };
			}
		});
		brukt.add(best.k);
		const neste = best.r ? [...deler[best.k]].reverse() : deler[best.k];
		ut.push(...(best.d === 0 ? neste.slice(1) : neste));
	}
	return ut;
}

// ---------- Tekst ----------

const km = (n) => `${n.toLocaleString("nb", { maximumFractionDigits: 1 })} km`;

/** Én rute: navn, lengde, gradering, type og vedlikehold, slik Turrutebasen oppgir dem. */
function ruteHtml(r) {
	const linjer = [];
	if (SPESIAL[r.type]) linjer.push(SPESIAL[r.type]);
	linjer.push(GRADERING[r.gradering] ? `Gradering: ${GRADERING[r.gradering]}` : "Gradering: ikke oppgitt");
	if (r.vedlikehold) linjer.push(`Vedlikeholdes av ${esc(r.vedlikehold)}`);
	return `<li><strong>${esc(r.navn)}</strong> · ${km(r.km)}<br><small class="muted">${linjer.join(" · ")}</small></li>`;
}

/**
 * Infoboksen for stibit nr. `i`: rutene den hører til, hva den går på, og lenker til flere turer.
 * Lengden er summen av bitene i ruta i Turrutebasen (kan telle en strekning to ganger).
 */
export function turInfoHtml(data, i) {
	const ruter = ruterFor(data, i);
	const navngitte = ruter.filter((r) => r.navn);
	const del = data.deler[i];
	const følger = FØLGER[del.følger];
	const uten = ruter.find((r) => !r.navn);
	return `
		<p class="badge badge-tur">Merket sti · Kartverket</p>
		${navngitte.length ? `<ul class="tur-ruter">${navngitte.map(ruteHtml).join("")}</ul>` : `<p>Merket sti uten navn i Kartverkets turrutebase.${uten?.vedlikehold ? ` Vedlikeholdes av ${esc(uten.vedlikehold)}.` : ""}</p>`}
		${følger ? `<p class="muted">Denne delen går på ${følger}.</p>` : ""}
		<p class="muted">Fra <a href="${TUR_KILDER.turrutebasen}" target="_blank" rel="noopener">Kartverkets turrutebase</a> (hentet ${esc(data.hentet)}). De brune stiene uten navn er fra kommunens turkart. Gradering etter <a href="${TUR_KILDER.merkehandboka}" target="_blank" rel="noopener">Merkehåndboka</a>.</p>
		<h3>Flere turer</h3>
		<p>Turforslag og turmål står hos andre; appen lenker bare dit.</p>`;
}

/** Lenkene i knapperaden for en tursti. */
export function turLenkerHtml() {
	return `<a href="${TUR_KILDER.kommunekart}" target="_blank" rel="noopener" class="secondary">Kommunens turkart</a>
		<a href="${TUR_KILDER.utno}" target="_blank" rel="noopener" class="secondary">Turforslag på UT.no</a>
		<a href="${TUR_KILDER.kommunen}" target="_blank" rel="noopener" class="secondary">Kommunen: Ut på tur</a>`;
}
