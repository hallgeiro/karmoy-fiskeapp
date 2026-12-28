// Turer: Kartverkets merkede fotruter i Karmøy (Turrutebasen, CC BY 4.0), hentet med
// `npm run tur:hent` til /data/turer.json, og turlista. Kartet viser ingen turer før du velger en
// i lista (eieren 2026-12-21: «turer må velges før de viser»); da tegnes bare den, i kartet og i 3D.
// Brukes av app.js (Leaflet), 3d.js (MapLibre) og gatur.js (stiene i gangveien).

import { esc } from "./felles.js";
import { DATA_MAPPE, I_KOMMUNEN, KOMMUNETURER, STIKART_WMS, TURLENKER } from "./kommune.js";
import { nærmestPåTur, visAvstand } from "./naermeg.js";
import { avstandM } from "./rute.js";
import { forenkle } from "./sok.js";

// ---------- Konstanter ----------

/**
 * Fargen på de navngitte rutene: oransje, ulik vannstatusene, sjøplassene og veien (rosa). Én farge
 * for alle (eieren 2026-12-21: «rotete»): rutene deler stier, og egne farger ga en regnbue der. Den
 * valgte ruta tegnes tykkere, og turlista gir oversikten.
 */
export const TUR_FARGE = "#d9620b";
export const TUR_KANT = "#ffffff";
/** Stier uten navn: dempet, så de navngitte rutene synes best. */
export const TUR_UTEN_NAVN_FARGE = "#8a6a4f";

/**
 * Kommunens turkart: laget «Turstier» i Karmøy kommunes kartbildetjeneste (Norkart GISLINE WMS),
 * samme stier som i kommunekart.com. Eieren 2026-12-18: «Kommunens turkart kan brukes». Bare bilder
 * (ingen navn), men det dekker hele Karmøy, også vest og sør der Turrutebasen nesten ikke har stier.
 * Vises ikke i kartet (eieren 2026-12-21), men gåturen bruker stiene. Bildene hentes via vår Worker,
 * som lager WMS-adressen og mellomlagrer bildet (worker/fliser.js): tjenesten tegner hvert bilde på
 * nytt og ber nettleseren om ikke å lagre dem.
 */
export function kommuneTurkartFlis(z, x, y) {
	return `/fliser/turstier/${z}/${x}/${y}.png`;
}
/** Stikartet til gåturen, eller null i en kommune uten en slik tjeneste (STIKART_WMS i kommunens fil). */
export const stikartFlis = STIKART_WMS ? kommuneTurkartFlis : null;

export const TUR_KILDER = {
	turrutebasen: "https://kartkatalog.geonorge.no/metadata/turrutebasen/d1422d17-6d95-4ef1-96ab-8af31744dd63",
	merkehandboka: "https://www.merkehandboka.no/",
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
		const svar = await fetch(`${DATA_MAPPE}/turer.json`);
		if (!svar.ok) return null;
		lastet = await svar.json();
	} catch {
		return null;
	}
	return lastet;
}

let forslag = null;

/**
 * Turforslagene ({ regnet, kilde, turer }) fra /data/turforslag.json (`npm run turforslag:regn`):
 * kjente turer der appen har regnet gangveien gjennom stedene selv. Null uten nett og lagret kopi.
 */
export async function lastTurforslag() {
	if (forslag) return forslag;
	try {
		const svar = await fetch(`${DATA_MAPPE}/turforslag.json`);
		if (!svar.ok) return null;
		forslag = await svar.json();
	} catch {
		return null;
	}
	return forslag;
}

let kommuneturer = null;

/**
 * Kommunens egne turer ({ hentet, kilde, antall_hos_kommunen, grupper, turer }) fra
 * /data/<kommune>/kommuneturer.json (`npm run kommunetur:hent`): turene kommunen beskriver på nettsiden
 * sin, med traseen lest ut av kommunens turkart. Null for kommuner uten (KOMMUNETURER) og uten nett.
 */
export async function lastKommuneturer() {
	if (!KOMMUNETURER) return null;
	if (kommuneturer) return kommuneturer;
	try {
		const svar = await fetch(`${DATA_MAPPE}/kommuneturer.json`);
		if (!svar.ok) return null;
		kommuneturer = await svar.json();
	} catch {
		return null;
	}
	return kommuneturer;
}

/** Rutene som stibit nr. `i` hører til; navngitte først. */
export function ruterFor(data, i) {
	return data.ruter.filter((r) => r.deler.includes(i)).sort((a, b) => (a.navn === null) - (b.navn === null));
}

/**
 * Nummeret (i `data.ruter`) på ruta som vises for stibit nr. `i`. `nr` velger en bestemt rute (fra
 * turlista, eller «Også del av» i infoboksen) når biten hører til den; ellers den første navngitte
 * ruta biten hører til, eller -1 når ingen har navn.
 */
export function ruteNr(data, i, nr = -1) {
	if (data.ruter[nr]?.navn && data.ruter[nr].deler.includes(i)) return nr;
	const rute = ruterFor(data, i).find((r) => r.navn);
	return rute ? data.ruter.indexOf(rute) : -1;
}

/** Stibitene som vises sammen med bit nr. `i`: hele ruta, eller bare biten når ruta ikke har navn. */
export function ruteDeler(data, i, nr = -1) {
	const n = ruteNr(data, i, nr);
	return n < 0 ? [i] : data.ruter[n].deler;
}

/** Kort navn på stibit nr. `i`: rutenavnene (eller ruta `nr`), eller «Merket sti» når ingen har navn. */
export function turNavn(data, i, nr = -1) {
	if (data.ruter[nr]?.navn && data.ruter[nr].deler.includes(i)) return data.ruter[nr].navn;
	const navn = ruterFor(data, i)
		.map((r) => r.navn)
		.filter(Boolean);
	return navn.length ? navn.join(" / ") : "Merket sti";
}

/** Alle punkter i ruta (eller stibiten når ruta ikke har navn), for å vise den i kartet. */
export function punkterFor(data, i, nr = -1) {
	return ruteDeler(data, i, nr).flatMap((d) => data.deler[d].linje);
}

/** Fargen til stibit nr. `i`: oransje når den hører til en navngitt rute, ellers dempet. */
export function turFarge(data, i) {
	return ruterFor(data, i).some((r) => r.navn) ? TUR_FARGE : TUR_UTEN_NAVN_FARGE;
}

/**
 * De navngitte rutene til turlista, sortert på navn: `nr` i `data.ruter`, `del` (en stibit i ruta,
 * for adressen `#tur-<del>`) og opplysningene fra Turrutebasen.
 */
export function navngitteRuter(data) {
	return data.ruter
		.map((r, nr) => ({ ...r, nr, del: r.deler[0] }))
		.filter((r) => r.navn)
		.sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
}

/** Ruta som stibit nr. `i` hører til (eller ruta `nr`), som GeoJSON for MapLibre: bare den valgte turen vises. */
export function turSomGeojson(data, i, nr = -1) {
	return {
		type: "FeatureCollection",
		features: ruteDeler(data, i, nr).map((d) => ({ type: "Feature", properties: { navn: turNavn(data, d, nr) }, geometry: { type: "LineString", coordinates: data.deler[d].linje } })),
	};
}

const avstand2 = (a, b) => (a[0] - b[0]) ** 2 + ((a[1] - b[1]) * 2) ** 2; // grovt; bredde teller dobbelt på 59° N

/**
 * Ruta som stibit nr. `i` hører til (eller ruta `nr`, se ruteNr), som én sammenhengende linje [lng, lat] å fly langs. Bitene i
 * Turrutebasen ligger ikke i rekkefølge og kan peke begge veier; her settes de sammen ved å ta
 * nærmeste ledige bit fra enden hver gang (snudd når det passer). Starter i en ende av ruta når den
 * har ender, ellers i den første biten. Hull mellom bitene blir rette streker.
 */
export function ruteLinje(data, i, nr = -1) {
	const deler = ruteDeler(data, i, nr).map((d) => data.deler[d].linje);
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

/** «4,9 km · Grønn – enkel · Natursti» for en rute; gradering står som «ikke oppgitt» når den mangler. */
export function ruteFakta(r) {
	const deler = [km(r.km), GRADERING[r.gradering] ?? "Gradering ikke oppgitt"];
	if (SPESIAL[r.type]) deler.push(SPESIAL[r.type]);
	return deler.join(" · ");
}

/**
 * Infoboksen for stibit nr. `i` (ruta `nr`, se ruteNr): lengde, gradering og hvem som vedlikeholder
 * ruta, andre ruter biten også hører til (knapper med `data-tur-rute`), og kildene samlet nederst så
 * boksen er kort. Lengden er summen av bitene i ruta i Turrutebasen (kan telle en strekning to ganger).
 */
export function turInfoHtml(data, i, nr = -1) {
	const n = ruteNr(data, i, nr);
	const rute = data.ruter[n];
	const andre = ruterFor(data, i).filter((r) => r.navn && r !== rute);
	const følger = FØLGER[data.deler[i].følger];
	const uten = ruterFor(data, i).find((r) => !r.navn);
	const vedlikehold = rute?.vedlikehold ?? uten?.vedlikehold;
	return `
		${rute ? `<p class="tur-fakta">${ruteFakta(rute)}</p>` : `<p class="tur-fakta">Merket sti uten navn${følger ? ` · går på ${følger}` : ""}</p>`}
		${vedlikehold ? `<p class="muted tur-vedlikehold">Vedlikeholdes av ${esc(vedlikehold)}</p>` : ""}
		${andre.length ? `<p class="tur-andre">Også del av ${andre.map((r) => `<button type="button" class="chip-knapp" data-tur-rute="${data.ruter.indexOf(r)}">${esc(r.navn)}</button>`).join(" ")}</p>` : ""}`;
}

/** «Ca. 6 km én vei · oppgitt 6,1 km» for et turforslag. */
export function forslagFakta(t) {
	const oppgitt = t.oppgitt ? ` · oppgitt ${km(t.oppgitt.km)}${t.oppgitt.tur_retur ? " tur/retur" : ""}` : "";
	const rundtur = t.punkter.length > 1 && t.punkter[0].navn === t.punkter.at(-1).navn;
	return `Ca. ${km(t.km)}${rundtur ? " rundtur" : " én vei"}${oppgitt}`;
}

/** Hvordan kommunen oppgir lengden på en tur (oppgitt.slag i kommuneturer.json). */
const OPPGITT_SLAG = { tr: " tur/retur", rundtur: "", en_vei: " én vei" };

/** «Ca. 2,6 km én vei» eller «Ca. 6,4 km rundtur» for en av kommunens turer: lengden appen har målt i turkartet. */
export function kommuneturLengde(t) {
	return `Ca. ${km(t.km)}${t.rundtur ? " rundtur" : " én vei"}`;
}

/**
 * Alt kommunen oppgir om turen, på én linje: «Kommunen oppgir 5,2 km tur/retur · 2 timer · Blå – middels
 * · 538 moh.». Det kommunen ikke oppgir, står ikke.
 */
export function kommuneturOppgitt(t) {
	const deler = [`Kommunen oppgir ${km(t.oppgitt.km)}${OPPGITT_SLAG[t.oppgitt.slag] ?? ""}`];
	if (t.tid) deler.push(esc(t.tid));
	if (GRADERING[t.gradering]) deler.push(GRADERING[t.gradering]);
	if (t.tilrettelagt) deler.push("tilrettelagt");
	if (t.moh) deler.push(`${t.moh} moh.`);
	return deler.join(" · ");
}

/** Kilden og lenkene til flere turer, sammenfoldet nederst i infoboksen for en tursti. */
export function turKildeHtml(data, norgeskart) {
	return `<details class="tur-mer">
		<summary>Kilde og flere turer</summary>
		<p class="muted">Fra <a href="${TUR_KILDER.turrutebasen}" target="_blank" rel="noopener">Kartverkets turrutebase</a> (hentet ${esc(data.hentet)}).${STIKART_WMS ? " De brune stiene uten navn er fra kommunens turkart." : ""} Gradering etter <a href="${TUR_KILDER.merkehandboka}" target="_blank" rel="noopener">Merkehåndboka</a>.</p>
		<p class="muted">Turforslag og turmål står hos andre; appen lenker bare dit.</p>
		<div class="actions">
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			${turLenkerHtml()}
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
		</div>
	</details>`;
}

/** Kommunens lenker under turlista (TURLENKER i kommunens fil): turkart, UT.no, DNT, Komoot og kommunens turside. */
export function turLenkerHtml() {
	return TURLENKER.map((l) => `<a href="${esc(l.lenke)}" target="_blank" rel="noopener" class="secondary">${esc(l.navn)}</a>`).join("\n\t\t");
}

/** «se kommunens turkart, UT.no og Komoot» med lenker, eller tom tekst når kommunen ikke har noen. */
function andreTurkilderHtml() {
	const lenker = TURLENKER.filter((l) => l.kort).map((l) => `<a href="${esc(l.lenke)}" target="_blank" rel="noopener">${esc(l.kort)}</a>`);
	if (!lenker.length) return "";
	return `; se ${lenker.length > 1 ? `${lenker.slice(0, -1).join(", ")} og ${lenker.at(-1)}` : lenker[0]}`;
}

// ---------- Turlista ----------

/** Så mange turer vises når lista står etter avstand; resten kommer med «Vis alle». Kortere lister har heller ikke søk og lengdevalg. */
export const ANTALL_FØRST = 10;

/** Valgene over lista: en tur er med når `har(x)` er sann (x fra alleTurer). Lengden er den som står på raden. */
const TURVALG = [
	{ id: "kort", navn: "Under 3 km", har: (x) => x.km < 3 },
	{ id: "middels", navn: "3–6 km", har: (x) => x.km >= 3 && x.km <= 6 },
	{ id: "lang", navn: "Over 6 km", har: (x) => x.km > 6 },
	{ id: "mine", navn: "Mine", har: (x) => x.slag === "egen" },
];

/** To stiender nærmere hverandre enn dette er samme sted: et lite hull mellom to biter, ikke en ende på ruta. */
const SAMME_ENDE_M = 30;

const somPunkt = ([lng, lat]) => ({ lng, lat });

/**
 * Stedene en av Kartverkets ruter kan startes fra: endene av stibitene der ingen annen bit fortsetter.
 * Turrutebasen oppgir ikke start. Tom liste for en rundtur uten ender.
 */
export function ruteEnder(data, rute) {
	const biter = rute.deler.map((d) => data.deler[d].linje);
	const ender = biter.flatMap((l, bit) => [l[0], l.at(-1)].map((p) => ({ ...somPunkt(p), bit })));
	return ender.filter((e, i) => ender.every((f, j) => i === j || avstandM(e, f) > (f.bit === e.bit ? 0 : SAMME_ENDE_M)));
}

/** Meter i luftlinje fra `nær` til starten av turen; for Kartverkets ruter til den nærmeste enden, eller nærmeste punkt på en rundtur. */
function meterTilStart({ slag, t }, data, nær) {
	if (slag !== "rute") return avstandM(nær, somPunkt(t.linje[0]));
	const ender = ruteEnder(data, t);
	if (!ender.length) return nærmestPåTur(t.deler.map((d) => data.deler[d].linje), nær).meter;
	return Math.min(...ender.map((p) => avstandM(nær, p)));
}

/** Alle turene i turlista som én liste: { slag, t, km, gruppe } der `slag` er nøkkelen i RAD og `gruppe` bygda til en av kommunens turer. */
function alleTurer(data, egne, forslag, felles, kommune) {
	const bygd = new Map((kommune?.grupper ?? []).map((g) => [g.id, g.navn]));
	return [
		...egne.map((t) => ({ slag: "egen", t })),
		...(forslag?.turer ?? []).map((t) => ({ slag: "forslag", t })),
		...(kommune?.turer ?? []).map((t) => ({ slag: "kommune", t, gruppe: bygd.get(t.gruppe) })),
		...felles.map((t) => ({ slag: "felles", t })),
		...(data ? navngitteRuter(data) : []).map((t) => ({ slag: "rute", t })),
	].map((x) => ({ ...x, km: Math.round(x.t.km * 10) / 10 }));
}

/**
 * Kommunen fører samme tur under to bygder når den kan gås fra begge. I lista etter avstand står den én
 * gang, med begge bygdene. Samme navn med en annen start eller lengde er en annen tur.
 */
function slåSammenBygder(turer) {
	const sett = new Map();
	for (const x of turer) {
		const nøkkel = x.slag === "kommune" ? `${x.t.navn}|${x.km}|${x.t.linje[0]}` : x;
		const før = sett.get(nøkkel);
		sett.set(nøkkel, før ? { ...før, gruppe: `${før.gruppe} og ${x.gruppe}` } : x);
	}
	return [...sett.values()];
}

/**
 * Radene i turlista, én funksjon per slag: bare det som skiller turene fra hverandre. Hvem som
 * vedlikeholder ruta, og at gradering mangler, står i infoboksen. Avstanden til starten står til høyre når
 * lista er sortert etter den.
 */
const turRad = (attributter, prikk, navn, under, meter) =>
	`<li><button type="button" ${attributter}><span class="prikk-tur${prikk}"></span><span><strong>${esc(navn)}</strong><small>${under}</small></span>${meter == null ? "" : `<span class="tur-avstand">${visAvstand(meter)}<small>unna</small></span>`}</button></li>`;
const RAD = {
	egen: ({ t, meter }) => turRad(`data-egen-tur="${t.id}"`, " prikk-egen", t.navn, `${km(t.km)} · din egen tur`, meter),
	forslag: ({ t, meter }) => turRad(`data-forslag="${esc(t.id)}"`, " prikk-forslag", t.navn, forslagFakta(t), meter),
	// Bygda står på raden bare når lista går etter avstand; ellers er den overskriften
	kommune: ({ t, meter, gruppe }) => turRad(`data-forslag="${esc(t.id)}"`, " prikk-kommune", t.navn, [kommuneturLengde(t), GRADERING[t.gradering], meter != null && gruppe && esc(gruppe)].filter(Boolean).join(" · "), meter),
	felles: ({ t, meter }) => turRad(`data-felles-tur="${t.id}"`, " prikk-felles", t.navn, `${km(t.km)} · meldt av en bruker`, meter),
	rute: ({ t, meter }) => turRad(`data-tur-del="${t.del}" data-tur-rute="${t.nr}"`, "", t.navn, [km(t.km), GRADERING[t.gradering], SPESIAL[t.type]].filter(Boolean).join(" · "), meter),
};

/**
 * Knappene for lengde og egne turer over lista; tom når lista er så kort at den ikke trenger dem.
 * «Mine» er med når du har egne turer. `valg` er id-en til den som er valgt.
 */
export function turvalgHtml(data, egne, forslag, felles, kommune, valg = null) {
	const turer = alleTurer(data, egne, forslag, felles, kommune);
	if (turer.length <= ANTALL_FØRST) return "";
	return TURVALG.filter((v) => v.id !== "mine" || egne.length)
		.map((v) => `<button type="button" data-turvalg="${v.id}" aria-pressed="${v.id === valg}">${v.navn}</button>`)
		.join("");
}

/** Gruppene i lista når den står etter slag, i rekkefølge, med teksten om kilden. Kommunens turer har én gruppe per bygd. */
function turgrupper(data, kommune) {
	return [
		{ id: "mine", navn: "Mine turer", har: (x) => x.slag === "egen" },
		{ id: "forslag", navn: "Turforslag", har: (x) => x.slag === "forslag", om: "Kjente turer fra DNT og andre. Traseen er regnet ut av appen gjennom stedene, ikke turens eget spor." },
		...(kommune?.grupper ?? []).map((g) => ({ id: `kommune-${g.id}`, navn: esc(g.navn), kommune: true, har: (x) => x.slag === "kommune" && x.t.gruppe === g.id })),
		{ id: "felles", navn: "Meldt av brukere", har: (x) => x.slag === "felles", om: "Turer andre har laget i appen og delt. Appens eier har sett på dem, men de er ikke merkede stier." },
		{
			id: "merkede",
			navn: "Merkede turer (Kartverket)",
			har: (x) => x.slag === "rute",
			om: `Rutene som lag og foreninger har meldt inn til <a href="${TUR_KILDER.turrutebasen}" target="_blank" rel="noopener">Kartverkets turrutebase</a>. Mange stier ${esc(I_KOMMUNEN)} er ikke med${data ? andreTurkilderHtml() : ""}.`,
		},
	];
}

/** Overskriften over kommunens bygder, og hvor turene er fra. */
const kommuneOverskrift = (kommune) => `<h3>Turer fra ${esc(kommune.kilde.navn)}</h3>`;
const kommuneKilde = (kommune) =>
	`<p class="muted">Turene <a href="${esc(kommune.kilde.lenke)}" target="_blank" rel="noopener">kommunen beskriver</a>, delt inn som der. Appen har lest stien ut av kommunens turkart; starten er P-merket i kartet og er omtrentlig. ${kommune.turer.length} av ${kommune.antall_hos_kommunen} turer er med: de der appen fant stien og lengden stemmer med kommunens.</p>`;

/** Lista etter slag: ett nedtrekk per gruppe. Et søk eller et valg åpner gruppene med treff (`data-åpnet-av-søk`, se åpneGrupper). */
function grupperteTurerHtml(turer, data, kommune, åpne, filtrert) {
	const grupper = turgrupper(data, kommune)
		.map((g) => ({ ...g, turer: turer.filter(g.har) }))
		.filter((g) => g.turer.length);
	const nedtrekk = (g) => {
		const selvÅpnet = åpne.has(g.id);
		const åpen = selvÅpnet ? " open" : filtrert || grupper.length === 1 ? " open data-åpnet-av-søk" : "";
		return `<details class="vannliste-gruppe tur-gruppe" data-gruppe="${esc(g.id)}"${åpen}>
			<summary>${g.navn} <small>${g.turer.length} ${g.turer.length === 1 ? "tur" : "turer"}</small></summary>
			<ul class="turliste">${g.turer.map((x) => RAD[x.slag](x)).join("")}</ul>
			${g.om ? `<p class="muted">${g.om}</p>` : ""}
		</details>`;
	};
	const bygder = grupper.filter((g) => g.kommune);
	const etter = grupper.findIndex((g) => ["felles", "merkede"].includes(g.id));
	const før = grupper.slice(0, etter < 0 ? undefined : etter).filter((g) => !g.kommune);
	const sist = etter < 0 ? [] : grupper.slice(etter);
	return [
		...før.map(nedtrekk),
		...(bygder.length ? [kommuneOverskrift(kommune), ...bygder.map(nedtrekk), kommuneKilde(kommune)] : []),
		...sist.map(nedtrekk),
	].join("");
}

/**
 * Turlista: dine egne turer (tabellen egne_turer, `egne`), turforslagene (`forslag`, se lastTurforslag),
 * turer brukerne har delt (`felles`, deling.js), kommunens turer (`kommune`, se lastKommuneturer) og
 * Kartverkets navngitte ruter (`data`). Med `nær` ({ lng, lat }) er det én liste med turene som starter
 * nærmest deg først, og bare de ANTALL_FØRST første til `visAlle`; uten står de etter slag i nedtrekk,
 * der `åpne` er id-ene til dem brukeren har åpnet. `søk` og `valg` (id i TURVALG) begrenser lista.
 *
 * Knappene har `data-egen-tur` (id), `data-forslag` (id til et turforslag eller en av kommunens turer),
 * `data-felles-tur` (id), `data-tur-del` og `data-tur-rute` (stibit og rutenummer) og `data-vis-alle-turer`.
 */
export function turlisteHtml(data, egne, forslag = null, felles = [], kommune = null, { nær = null, søk = "", valg = null, visAlle = false, åpne = new Set() } = {}) {
	const alle = alleTurer(data, egne, forslag, felles, kommune);
	const uten = data ? "" : `<p class="muted">De merkede turene hentes fra nettet. Prøv igjen når du har dekning.</p>`;
	if (!alle.length) return uten || `<p class="muted">Appen har ingen turer ${esc(I_KOMMUNEN)} ennå.</p>`;
	const ord = forenkle(søk).split(/\s+/).filter(Boolean);
	const har = TURVALG.find((v) => v.id === valg)?.har ?? (() => true);
	const turer = alle.filter((x) => {
		const tekst = forenkle(`${x.t.navn} ${x.gruppe ?? ""}`);
		return har(x) && ord.every((o) => tekst.includes(o));
	});
	if (!turer.length) return `<p class="muted">Ingen turer passer til søket eller valget.</p>${uten}`;
	if (!nær) return grupperteTurerHtml(turer, data, kommune, åpne, ord.length > 0 || valg !== null) + uten;
	const sortert = slåSammenBygder(turer).map((x) => ({ ...x, meter: meterTilStart(x, data, nær) })).sort((a, b) => a.meter - b.meter);
	const vist = visAlle ? sortert : sortert.slice(0, ANTALL_FØRST);
	return `<ul class="turliste">${vist.map((x) => RAD[x.slag](x)).join("")}</ul>
		${vist.length < sortert.length ? `<div class="actions"><button type="button" class="secondary" data-vis-alle-turer>Vis alle ${sortert.length} turene</button></div>` : ""}
		<p class="muted">Avstanden er i luftlinje til starten av turen.${data ? " Kartverkets ruter har ingen oppgitt start; for dem gjelder den enden som er nærmest deg." : ""}</p>${uten}`;
}
