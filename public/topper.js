// Topper og topptelling: navngitte fjell, høyder, åser, heier, berg, varder og hauger i Karmøy fra
// Kartverkets stedsnavn (SSR), med høyde fra Kartverkets terrengmodell. Hentet med
// `npm run topp:hent` til /data/topper.json (plans/turer.md, del D). Et tillegg i kartet og i 3D, av
// som standard. Hvilke topper du har vært på, lagres bare på enheten (tabellen toppbesok).

import { esc, visDato } from "./felles.js";
import { DATA_MAPPE } from "./kommune.js";

// ---------- Konstanter ----------

/** Nøkkelen i localStorage for «vis topper»; deles av kartet og 3D. */
export const TOPP_NØKKEL = "vis-topper";
/** Toppene vises fra denne zoomen; over hele Karmøy blir 300 trekanter bare rot. */
export const TOPP_MIN_ZOOM = 12;
/** Brun som stiene i kommunens turkart, ulik vannstatusene. Gull for topper du har vært på. */
export const TOPP_FARGE = "#6d4c2f";
export const TOPP_BESØKT_FARGE = "#d4a017";
/** Høyden er regnet ut i hent-topper.mjs: høyeste punkt innen denne avstanden fra navnet. */
export const TOPP_SØK_M = 40;

export const TOPP_KILDER = {
	stedsnavn: "https://www.kartverket.no/api-og-data/stedsnavndata",
	høydedata: "https://ws.geonorge.no/hoydedata/v1/",
};

// ---------- Data ----------

let lastet = null;

/** Toppene ({ hentet, kilde, topper }) fra /data/topper.json; null uten nett og uten lagret kopi. */
export async function lastTopper() {
	if (lastet) return lastet;
	try {
		const svar = await fetch(`${DATA_MAPPE}/topper.json`);
		if (!svar.ok) return null;
		lastet = await svar.json();
	} catch {
		return null;
	}
	return lastet;
}

/** Om toppene skal vises (valget huskes på enheten). */
export function visTopperValgt() {
	try {
		return localStorage.getItem(TOPP_NØKKEL) === "1";
	} catch {
		return false;
	}
}

export function lagreVisTopper(på) {
	try {
		localStorage.setItem(TOPP_NØKKEL, på ? "1" : "0");
	} catch {
		/* privat modus */
	}
}

/**
 * Topptellingen: hvor mange ulike topper du har vært på av alle, og de besøkte toppene med siste
 * dato, sist besøkt først. `besøk` er radene fra toppbesok. Besøk på topper som ikke lenger finnes i
 * dataene (navnet kan ha blitt endret hos Kartverket), telles ikke, men vises med navnet de hadde.
 */
export function toppTelling(topper, besøk) {
	const finnes = new Map(topper.map((t) => [t.id, t]));
	const perTopp = new Map();
	for (const b of besøk) {
		const før = perTopp.get(b.topp_id);
		if (før) {
			før.ganger++;
			if (b.dato > før.sist) før.sist = b.dato;
			continue;
		}
		perTopp.set(b.topp_id, { id: b.topp_id, topp: finnes.get(b.topp_id) ?? null, navn: finnes.get(b.topp_id)?.navn ?? b.topp_navn, sist: b.dato, ganger: 1 });
	}
	const liste = [...perTopp.values()].sort((a, b) => (a.sist < b.sist ? 1 : a.sist > b.sist ? -1 : 0));
	return { besøkt: liste.filter((x) => x.topp).length, totalt: topper.length, liste };
}

/**
 * Id-ene til toppene du har vært på, som et Set. `spør` er `query` fra db.js; den sendes inn fordi
 * kartet har databasen åpen, mens 3D-siden bare laster den når toppene skal vises. Kaster når
 * databasen ikke kan leses.
 */
export async function besøkteTopper(spør) {
	return new Set((await spør("SELECT DISTINCT topp_id FROM toppbesok")).map((r) => r.topp_id));
}

/** Toppene som GeoJSON for MapLibre (3D), med `id`, `navn`, `moh` og `besøkt` som egenskaper. */
export function topperSomGeojson(topper, besøkte = new Set()) {
	return {
		type: "FeatureCollection",
		features: topper.map((t) => ({ type: "Feature", properties: { id: t.id, navn: t.navn, moh: t.moh, besøkt: besøkte.has(t.id) }, geometry: { type: "Point", coordinates: [t.lng, t.lat] } })),
	};
}

// ---------- Tekst ----------

/** «Dyrafjellet, ca. 171 moh.» (høyden kan mangle når terrengmodellen ikke ga svar). */
export function toppTekst(t) {
	return t.moh == null ? t.navn : `${t.navn}, ca. ${t.moh} moh.`;
}

/** Infoboksen for en topp: type, høyde med forbehold og besøkene dine. */
export function toppInfoHtml(t, besøk) {
	const høyde =
		t.moh == null
			? `<p class="muted">Høyden er ikke kjent.</p>`
			: `<p><b>ca. ${t.moh} moh.</b> <span class="muted">· beregnet: høyeste punkt innen ${TOPP_SØK_M} m fra navnet i Kartverkets terrengmodell. Navnet kan stå litt ved siden av selve toppen.</span></p>`;
	const mine = besøk.length
		? `<ul class="topp-besok">${besøk
				.map((b) => `<li><span>✓ ${esc(visDato(b.dato))}${b.notat ? ` · ${esc(b.notat)}` : ""}</span><button type="button" class="lenke-knapp" data-slett-toppbesok="${b.id}">Fjern</button></li>`)
				.join("")}</ul>`
		: `<p class="muted">Du har ikke merket at du har vært her.</p>`;
	// SSR skiller ikke gravhauger fra andre hauger; appen kan ikke vite hvilke det er (ikke gjett)
	const haug = t.type === "Haug" ? `<p class="muted">En «haug» i Kartverkets stedsnavn er en liten høyde. Noen kan være gravhauger; det skiller ikke stedsnavnene på.</p>` : "";
	return `<p><span class="badge badge-topp">${esc(t.type)}</span> <span class="muted">Navn fra Kartverkets stedsnavn</span></p>
		${høyde}${haug}
		<h3>Dine besøk</h3>
		${mine}
		<p class="muted">Besøkene lagres bare på denne enheten og er med i backupen. Ingen sjekker at du har vært der; det er din egen telling.</p>`;
}
