// Turstier: Kartverkets merkede fotruter i Karmøy (Turrutebasen, CC BY 4.0), hentet med
// `npm run tur:hent` til /data/turer.json. Et tillegg i kartet og i 3D, av som standard
// (plans/turer.md, del A). Brukes av app.js (Leaflet) og 3d.js (MapLibre).

import { esc } from "/felles.js";

// ---------- Konstanter ----------

/** Nøkkelen i localStorage for «vis turstier»; deles av kartet og 3D. */
export const TUR_NØKKEL = "vis-turer";
/** Fargen på turstiene: oransje, ulik vannstatusene, sjøplassene og veien (rosa). */
export const TUR_FARGE = "#d9620b";
export const TUR_KANT = "#ffffff";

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

/** Turstiene som GeoJSON for MapLibre, med `i` (nummeret på biten) og `navn` som egenskaper. */
export function turerSomGeojson(data) {
	return {
		type: "FeatureCollection",
		features: data.deler.map((d, i) => ({ type: "Feature", properties: { i, navn: turNavn(data, i) }, geometry: { type: "LineString", coordinates: d.linje } })),
	};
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
		<p class="muted">Fra <a href="${TUR_KILDER.turrutebasen}" target="_blank" rel="noopener">Kartverkets turrutebase</a> (hentet ${esc(data.hentet)}). Stiene meldes inn av lag og foreninger, og ikke alle stier på Karmøy er med. Gradering etter <a href="${TUR_KILDER.merkehandboka}" target="_blank" rel="noopener">Merkehåndboka</a>.</p>
		<h3>Flere turer</h3>
		<p>Turforslag og turmål står hos andre; appen lenker bare dit.</p>`;
}

/** Lenkene i knapperaden for en tursti. */
export function turLenkerHtml() {
	return `<a href="${TUR_KILDER.kommunekart}" target="_blank" rel="noopener" class="secondary">Kommunens turkart</a>
		<a href="${TUR_KILDER.utno}" target="_blank" rel="noopener" class="secondary">Turforslag på UT.no</a>
		<a href="${TUR_KILDER.kommunen}" target="_blank" rel="noopener" class="secondary">Kommunen: Ut på tur</a>`;
}
