// Tegnforklaringen: radene for vannstatus (filtre), tilleggene sjøfiske og topper, turlista, artsmenyen og
// teksten «Viser X av Y vann». Flyttet fra app.js (plans/rydding.md, steg 4); app.js holder filtrene
// og tegner kartet, her lages HTML-en og valgene lagres.

import { artSvg } from "./arter.js";
import { esc } from "./felles.js";

/** Radene for vannstatus. «Din egen merking» vises bare når brukeren har merket et vann. */
export function statusRader(harEgne) {
	return [
		{ id: "fiskekort", pin: "pin-fiskekort", tekst: "", navn: "Fiskekort", info: "Godkjent fiskevann" },
		{ id: "forbud", pin: "pin-forbud", tekst: "!", navn: "Fiskeforbud", info: "Vasspest, drikkevann m.m." },
		{ id: "egen", pin: "pin-egen", tekst: "", navn: "Din egen merking", info: "Ikke bekreftet av kommunen", finnes: harEgne },
		{ id: "ukjent", pin: "pin-ukjent", tekst: "", navn: "Ukjent fiskerett", info: "Kontakt grunneier" },
	].filter((r) => r.finnes ?? true);
}

/** Et lagret sett (filtervalg) fra localStorage; tomt når ingenting er lagret eller lagring mangler. */
export function lesSett(nøkkel) {
	try {
		return new Set(JSON.parse(localStorage.getItem(nøkkel)));
	} catch {
		return new Set();
	}
}

export function lagreSett(nøkkel, sett) {
	try {
		localStorage.setItem(nøkkel, JSON.stringify([...sett]));
	} catch {
		/* valget gjelder da bare til siden lastes på nytt */
	}
}

/** Én rad som slår et tillegg av og på (sjøfiske, topper); ikke gjennomstreket når den er av. */
function tilleggRad(klasse, data, på, pin, navn, info) {
	return `<li class="${klasse}"><button type="button" ${data} aria-pressed="${på}">
		<span class="pin ${pin}"></span>
		<span>${navn}<small>${info}</small></span>
		<span class="filter-tegn" aria-hidden="true"></span></button></li>`;
}

/**
 * Lista i tegnforklaringen: statusradene med antall vann (`antall` per rad-id), hjelpeteksten og
 * tilleggene. `skjulte` er radene som er skjult i kartet.
 */
export function tegnforklaringHtml({ rader, antall, skjulte, visSjø, antallSjø, visTopper = false, antallTopper = 0 }) {
	const status = rader
		.map(
			(r) => `<li><button type="button" data-filter="${r.id}" aria-pressed="${!skjulte.has(r.id)}">
					<span class="pin ${r.pin}">${r.tekst}</span>
					<span>${r.navn}<small>${r.info} (${antall[r.id] ?? 0})</small></span>
					<span class="filter-tegn" aria-hidden="true"></span></button></li>`,
		)
		.join("");
	// Sjøfiske og topper er tillegg (av som standard), ikke filtre på vannene
	return (
		status +
		`<li class="legend-hint">Trykk på en rad for å skjule eller vise den på kartet.</li>` +
		tilleggRad("legend-sjo", "data-sjo", visSjø, "pin-sjo", "Sjøfiske fra land", `Tillegg: kommunens sjøfiskeplasser${antallSjø ? ` (${antallSjø})` : ""}`) +
		// Turer er ikke et lag i kartet: du velger én i turlista (eieren 2026-12-21)
		`<li class="legend-tur"><button type="button" data-vis-turliste><span class="pin pin-tur"></span><span>Turer<small>Velg en tur i lista, eller lag din egen</small></span></button></li>` +
		tilleggRad("legend-topp", "data-topp", visTopper, "pin-topp", "Topper og topptelling", `Tillegg: navngitte topper fra Kartverket${antallTopper ? ` (${antallTopper})` : ""}, merk dem du har vært på`)
	);
}

/** Artene i vannene med antall vann, flest først. Vann uten kjente arter har ingen art å velge. */
export function artTelling(vann) {
	const perArt = new Map();
	for (const v of vann) for (const a of v.arter) perArt.set(a, (perArt.get(a) ?? 0) + 1);
	return [...perArt].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], "nb"));
}

/** Én knapp i artsmenyen med tegning og antall steder. */
function artKnapp([a, n], valgte) {
	return `<button type="button" data-art="${esc(a)}" aria-pressed="${valgte.has(a)}">
				${artSvg(a, 40)}<span>${esc(a)}<small>(${n})</small></span><span class="filter-tegn" aria-hidden="true"></span></button>`;
}

/**
 * Artsmenyen: én knapp per art med tegning og antall vann. Med `sjøArter` (når «Sjøfiske fra land»
 * er på) kommer fisken kommunens tekst nevner ved sjøplassene etter ferskvannsartene, under egne
 * overskrifter, med antall plasser.
 */
export function artListeHtml(arter, valgte, sjøArter = []) {
	const fersk = arter.map((art) => artKnapp(art, valgte)).join("");
	if (!sjøArter.length) return fersk;
	return `<h3 class="art-gruppe">Ferskvann <small>(antall vann)</small></h3>${fersk}
		<h3 class="art-gruppe">Sjøfiske fra land <small>(antall plasser)</small></h3>${sjøArter.map((art) => artKnapp(art, valgte)).join("")}`;
}

/** Teksten på artsmenyen: «Alle», én eller to arter, eller «3 valgt». */
export function artSammendrag(valgte) {
	if (!valgte.size) return "Alle";
	return valgte.size <= 2 ? [...valgte].join(", ") : `${valgte.size} valgt`;
}

/**
 * «Viser X av Y vann» med «Vis alle» når et filter er på. Med `sjø` ({ synlige, totalt }) og artsfilter
 * står også sjøplassene der (artsfilteret gjelder dem; statusradene gjelder bare vannene).
 */
export function filterStatusHtml(synlige, totalt, medArter, sjø = null) {
	const vann = `${synlige} av ${totalt} vann`;
	const tekst = medArter && sjø ? `${vann} og ${sjø.synlige} av ${sjø.totalt} sjøplasser (steder uten kjente arter skjules)` : `${vann}${medArter ? " (vann uten kjente arter skjules)" : ""}`;
	return `Viser ${tekst}. <button type="button" class="lenke-knapp" data-filter-alle>Vis alle</button>`;
}
