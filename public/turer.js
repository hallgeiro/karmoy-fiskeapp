// Turer: Kartverkets merkede fotruter i Karmøy (Turrutebasen, CC BY 4.0), hentet med
// `npm run tur:hent` til /data/turer.json, og turlista. Kartet viser ingen turer før du velger en
// i lista (eieren 2026-12-21: «turer må velges før de viser»); da tegnes bare den, i kartet og i 3D.
// Brukes av app.js (Leaflet), 3d.js (MapLibre) og gatur.js (stiene i gangveien).

import { esc } from "./felles.js";
import { DATA_MAPPE, I_KOMMUNEN, KOMMUNETURER, STIKART_WMS, TURLENKER } from "./kommune.js";
import { nærmestPåTur, visAvstand } from "./naermeg.js";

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

/**
 * Kommunens turer i turlista, delt inn som hos kommunen: én nedtrekk per gruppe (bygd), og bare
 * gruppene som har turer (eieren 2026-12-22: «samme inndeling som dem med nedtrekk»).
 */
function kommuneturerHtml(data) {
	if (!data?.turer.length) return "";
	const grupper = data.grupper
		.map((g) => ({ ...g, turer: data.turer.filter((t) => t.gruppe === g.id) }))
		.filter((g) => g.turer.length)
		.map(
			(g) => `<details class="tur-gruppe">
				<summary>${esc(g.navn)} <small>${g.turer.length} ${g.turer.length === 1 ? "tur" : "turer"}</small></summary>
				<ul class="turliste">${g.turer
					.map((t) => RAD.kommune(t))
					.join("")}</ul>
			</details>`,
		)
		.join("");
	return `<h3>Turer fra ${esc(data.kilde.navn)}</h3>
		${grupper}
		<p class="muted">Turene <a href="${esc(data.kilde.lenke)}" target="_blank" rel="noopener">kommunen beskriver</a>, delt inn som der. Appen har lest stien ut av kommunens turkart; starten er P-merket i kartet og er omtrentlig. ${data.turer.length} av ${data.antall_hos_kommunen} turer er med: de der appen fant stien og lengden stemmer med kommunens.</p>`;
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

/**
 * Radene i turlista, én funksjon per slag, så lista etter slag og «Nærmest meg» har de samme knappene.
 * `foran` er avstanden som settes først i linja under navnet.
 */
const turRad = (attributter, prikk, navn, under) => `<li><button type="button" ${attributter}><span class="prikk-tur${prikk}"></span><span><strong>${esc(navn)}</strong><small>${under}</small></span></button></li>`;
const RAD = {
	egen: (t, foran = "") => turRad(`data-egen-tur="${t.id}"`, " prikk-egen", t.navn, `${foran}${km(t.km)} · din egen tur`),
	forslag: (t, foran = "") => turRad(`data-forslag="${esc(t.id)}"`, " prikk-forslag", t.navn, `${foran}${forslagFakta(t)}`),
	kommune: (t, foran = "") => turRad(`data-forslag="${esc(t.id)}"`, " prikk-kommune", t.navn, `${foran}${[kommuneturLengde(t), GRADERING[t.gradering]].filter(Boolean).join(" · ")}`),
	felles: (t, foran = "") => turRad(`data-felles-tur="${t.id}"`, " prikk-felles", t.navn, `${foran}${km(t.km)} · meldt av en bruker`),
	rute: (r, foran = "") => turRad(`data-tur-del="${r.del}" data-tur-rute="${r.nr}"`, "", r.navn, `${foran}${ruteFakta(r)}${r.vedlikehold ? ` · ${esc(r.vedlikehold)}` : ""}`),
};

/**
 * Alle turene i turlista som én liste, de nærmeste først. Avstanden er i luftlinje fra `nær` ({ lng, lat })
 * til det nærmeste punktet på turen, ikke til starten: Kartverkets ruter har ingen oppgitt start.
 */
export function turerNærHtml(nær, data, egne, forslag = null, felles = [], kommune = null) {
	const alle = [
		...egne.map((t) => ({ t, rad: RAD.egen, linjer: [t.linje] })),
		...(forslag?.turer ?? []).map((t) => ({ t, rad: RAD.forslag, linjer: [t.linje] })),
		...(kommune?.turer ?? []).map((t) => ({ t, rad: RAD.kommune, linjer: [t.linje] })),
		...felles.map((t) => ({ t, rad: RAD.felles, linjer: [t.linje] })),
		...(data ? navngitteRuter(data) : []).map((t) => ({ t, rad: RAD.rute, linjer: t.deler.map((d) => data.deler[d].linje) })),
	]
		.map((x) => ({ ...x, meter: nærmestPåTur(x.linjer, nær).meter }))
		.sort((a, b) => a.meter - b.meter);
	if (!alle.length) return `<p class="muted">Turene hentes fra nettet. Prøv igjen når du har dekning.</p>`;
	return `<h3>Nærmest deg</h3>
		<ul class="turliste">${alle.map((x) => x.rad(x.t, `${visAvstand(x.meter)} unna · `)).join("")}</ul>
		<p class="muted">Avstanden er i luftlinje til det nærmeste punktet på turen, ikke til starten.</p>`;
}

/**
 * Turlista: dine egne turer (tabellen egne_turer, `egne`), turforslagene (`forslag`, se lastTurforslag),
 * kommunens turer (`kommune`, se lastKommuneturer), turer brukerne har delt (`felles`, deling.js) og
 * Kartverkets navngitte ruter. Knappene har
 * `data-egen-tur` (id), `data-forslag` (id til et turforslag eller en av kommunens turer), `data-felles-tur` (id),
 * `data-tur-del` og `data-tur-rute` (stibit og rutenummer) og `data-ny-tur`.
 */
export function turlisteHtml(data, egne, forslag = null, felles = [], kommune = null) {
	const mine = egne.length
		? `<ul class="turliste">${egne
				.map((t) => RAD.egen(t))
				.join("")}</ul>`
		: `<p class="muted">Ingen ennå. Trykk «Lag egen tur», trykk i kartet der du vil gå, og lagre turen med et navn.</p>`;
	const merkede = data
		? `<ul class="turliste">${navngitteRuter(data)
				.map((r) => RAD.rute(r))
				.join("")}</ul>
			<p class="muted">Rutene som lag og foreninger har meldt inn til <a href="${TUR_KILDER.turrutebasen}" target="_blank" rel="noopener">Kartverkets turrutebase</a>. Mange stier ${esc(I_KOMMUNEN)} er ikke med${andreTurkilderHtml()}.</p>`
		: `<p class="muted">Turene hentes fra nettet. Prøv igjen når du har dekning.</p>`;
	const forslagHtml = forslag?.turer.length
		? `<h3>Turforslag</h3>
			<ul class="turliste">${forslag.turer
				.map((t) => RAD.forslag(t))
				.join("")}</ul>
			<p class="muted">Kjente turer fra DNT og andre. Traseen er regnet ut av appen gjennom stedene, ikke turens eget spor.</p>`
		: "";
	// Turer andre har laget og delt, godkjent av eieren (deling.js): egen prikk, aldri lik Kartverkets
	const delte = felles.length
		? `<h3>Meldt av brukere</h3><ul class="turliste">${felles
				.map((t) => RAD.felles(t))
				.join("")}</ul>
			<p class="muted">Turer andre har laget i appen og delt. Appens eier har sett på dem, men de er ikke merkede stier.</p>`
		: "";
	return `<h3>Mine turer</h3>
		${mine}
		<div class="actions"><button type="button" data-ny-tur>Lag egen tur</button></div>
		${forslagHtml}
		${kommuneturerHtml(kommune)}
		${delte}
		<h3>Merkede turer (Kartverket)</h3>
		${merkede}`;
}
