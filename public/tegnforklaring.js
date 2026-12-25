// Fiskepanelet (fiskeikonet oppe til høyre): valgene ferskvannsfiske (med radene for vannstatus under) og
// sjøfiske, artsmenyen og
// teksten «Viser X av Y vann». Flyttet fra app.js (plans/rydding.md, steg 4); app.js holder filtrene
// og tegner kartet, her lages HTML-en og valgene lagres.

import { artSvg } from "./arter.js";
import { esc } from "./felles.js";

/** Radene for vannstatus. «Din egen merking» vises bare når brukeren har merket et vann. */
export function statusRader(harEgne, { harFritt = false, harUsikkert = false, harUkjent = true } = {}) {
	return [
		// «Godkjent fiskevann» er ordet i fiskekartet til kommuner med soner; ellers sier kommunen bare at kort er påbudt
		{ id: "fiskekort", pin: "pin-fiskekort", tekst: "", navn: "Fiskekort", info: harFritt ? "Fiskekort påbudt" : "Godkjent fiskevann" },
		{ id: "forbud", pin: "pin-forbud", tekst: "!", navn: "Fiskeforbud", info: "Vasspest, drikkevann m.m." },
		{ id: "fritt", pin: "pin-fritt", tekst: "", navn: "Fritt fiske", info: "Ifølge kommunen", finnes: harFritt },
		{ id: "usikkert", pin: "pin-usikkert", tekst: "?", navn: "Usikkert", info: "Kildene er uklare – sjekk først", finnes: harUsikkert },
		{ id: "egen", pin: "pin-egen", tekst: "", navn: "Din egen merking", info: "Ikke bekreftet av kommunen", finnes: harEgne },
		{ id: "ukjent", pin: "pin-ukjent", tekst: "", navn: "Ukjent fiskerett", info: "Kontakt grunneier", finnes: harUkjent },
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

/** Én rad som slår et valg av og på (ferskvannsfiske, sjøfiske, topper); ikke gjennomstreket når den er av. */
function tilleggRad(klasse, data, på, pin, navn, info) {
	return `<li class="${klasse}"><button type="button" ${data} aria-pressed="${på}">
		<span class="pin ${pin}"></span>
		<span>${navn}<small>${info}</small></span>
		<span class="filter-tegn" aria-hidden="true"></span></button></li>`;
}

/**
 * Lista i fiskepanelet: valget «Ferskvannsfiske» med statusradene under (antall vann per rad-id i
 * `antall`; `skjulte` er radene som er skjult i kartet), valget «Sjøfiske fra land» og, i kommunene som har
 * det, valget «Friluftsområder». `sjøFraKart` er sann når sjøplassene er fra kommunens eget fiskekart (Karmøy);
 * ellers er de satt sammen fra kilder som nevner fiske, og raden sier det. `antallSjøForslag` er plassene uten
 * kilde for fiske (oransje); de får sin egen linje under når sjøfiske er på. Under den står tipsene fra brukerne
 * (`antallSjøTips`, lilla) og knappen for å sende et tips. Under «Ferskvannsfiske» står knappen som åpner
 * vannlista (vannliste.js) når kommunen har vann.
 * «Krabbe og hummer» (skalldyr.js) finnes i alle kommunene; `skalldyrTekst` sier om kommunen har egne områder, og
 * `skalldyrRåd` (HTML) er kostholdsrådet som vises når valget er på.
 * Statusradene vises bare når ferskvannsfiske er på (eieren 2026-12-21: «fiskekorten kan være valg
 * under ferskvannsfiske»).
 */
export function tegnforklaringHtml({ rader, antall, skjulte, visFersk = true, antallFersk = 0, visSjø, antallSjø, antallSjøForslag = 0, antallSjøTips = 0, harSjø = true, sjøFraKart = true, harFriluft = false, visFriluft = false, antallFriluft = 0, harLakseelver = false, visSkalldyr = false, skalldyrTekst = "", skalldyrRåd = "" }) {
	const status = rader
		.map(
			(r) => `<li class="legend-under"><button type="button" data-filter="${r.id}" aria-pressed="${!skjulte.has(r.id)}">
					<span class="pin ${r.pin}">${r.tekst}</span>
					<span>${r.navn}<small>${r.info} (${antall[r.id] ?? 0})</small></span>
					<span class="filter-tegn" aria-hidden="true"></span></button></li>`,
		)
		.join("");
	const under = visFersk ? status + `<li class="legend-hint legend-under">Trykk på en rad for å skjule eller vise den på kartet.</li>` : "";
	return (
		tilleggRad("legend-fersk", "data-fersk", visFersk, "pin-fersk", "Ferskvannsfiske", `Vann og tjern${antallFersk ? ` (${antallFersk})` : ""}`) +
		(antallFersk ? `<li class="legend-under legend-vannliste"><button type="button" class="lenke-knapp" data-vannliste aria-controls="vannliste">Velg vann fra liste …</button></li>` : "") +
		(harLakseelver ? `<li class="legend-under legend-vannliste"><button type="button" class="lenke-knapp" data-lakseelver>Lakseelver og fisketider …</button></li>` : "") +
		under +
		(harSjø ? tilleggRad("legend-sjo", "data-sjo", visSjø, "pin-sjo", "Sjøfiske fra land", `${sjøFraKart ? "Kommunens sjøfiskeplasser" : "Plasser der en kilde nevner fiske"}${antallSjø ? ` (${antallSjø})` : ""}`) : "") +
		(harSjø && visSjø && antallSjøForslag
			? `<li class="legend-under legend-forslag"><span class="pin pin-sjo pin-sjo-forslag"></span><span>Forslag<small>Offentlige steder ved sjøen uten kilde for fiske (${antallSjøForslag})</small></span></li>`
			: "") +
		(harSjø && visSjø && antallSjøTips
			? `<li class="legend-under legend-tips"><span class="pin pin-sjo pin-sjo-tips"></span><span>Tips fra brukere<small>Godkjent av appens eier, ikke kontrollert mot en kilde (${antallSjøTips})</small></span></li>`
			: "") +
		(harSjø && visSjø ? `<li class="legend-under legend-tips-knapp"><button type="button" class="lenke-knapp" data-tips-plass>Tips om en fiskeplass som mangler …</button></li>` : "") +
		tilleggRad("legend-skalldyr", "data-skalldyr", visSkalldyr, "pin-skalldyr", "Krabbe og hummer", "Områder der fiskerne tar dem, og hummerfredning") +
		(visSkalldyr
			? `<li class="legend-under legend-fredet"><span class="pin pin-hummerfredet"></span><span>Fredet for hummer<small>Teiner, ruser og garn er forbudt, også til krabbe</small></span></li>
				<li class="legend-hint legend-under">${skalldyrTekst ? `${esc(skalldyrTekst)} ` : ""}${skalldyrRåd}</li>
				<li class="legend-under legend-vannliste"><button type="button" class="lenke-knapp" data-skalldyr-regler>Regler for krabbe og hummer …</button></li>`
			: "") +
		(harFriluft ? tilleggRad("legend-friluft", "data-friluft", visFriluft, "pin-friluft", "Friluftsområder", `Offentlige områder fra Friluftsrådet Vest${antallFriluft ? ` (${antallFriluft})` : ""}, ikke en liste over fiskeplasser`) : "")
	);
}

/**
 * Radene øverst i turlista (turikonet): toppene av og på i kartet med knappen som åpner topplista
 * (toppliste.js), og stiene på flyfotoet av og på (stilag.js).
 */
export function toppValgHtml(visTopper, antallTopper = 0, visStier = true) {
	return (
		tilleggRad("legend-topp", "data-topp", visTopper, "pin-topp", "Topper og topptelling", `Navngitte topper fra Kartverket${antallTopper ? ` (${antallTopper})` : ""}, merk dem du har vært på`) +
		`<li class="legend-vannliste"><button type="button" class="lenke-knapp" data-toppliste aria-controls="toppliste">Velg topp fra liste …</button></li>` +
		tilleggRad("legend-stilag", "data-stilag", visStier, "pin-stilag", "Stier på flyfoto", "De stiplede stiene i kartet, lagt over flyfotoet og 3D")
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
 * Artsmenyen: én knapp per art med tegning og antall steder. `arter` er ferskvannsartene (tom når
 * «Ferskvannsfiske» er av) og `sjøArter` fisken kommunens tekst nevner ved sjøplassene (tom når
 * «Sjøfiske fra land» er av). Er begge valgene på, står gruppene under hver sin overskrift.
 */
export function artListeHtml(arter, valgte, sjøArter = []) {
	const fersk = arter.map((art) => artKnapp(art, valgte)).join("");
	const sjø = sjøArter.map((art) => artKnapp(art, valgte)).join("");
	if (!arter.length && !sjøArter.length) return `<p class="muted">Slå på «Ferskvannsfiske» eller «Sjøfiske fra land» for å velge arter.</p>`;
	if (!sjøArter.length) return fersk;
	const sjøGruppe = `<h3 class="art-gruppe">Sjøfiske fra land <small>(antall plasser)</small></h3>${sjø}`;
	if (!arter.length) return sjøGruppe;
	return `<h3 class="art-gruppe">Ferskvann <small>(antall vann)</small></h3>${fersk}
		${sjøGruppe}`;
}

/**
 * Tittelen på artsmenyen etter hva som er valgt (eieren 2026-12-21): «Arter sjø», «Arter ferskvann»
 * eller «Alle arter» når begge er på.
 */
export function artMenyTittel(visFersk, visSjø) {
	if (visFersk && visSjø) return "Alle arter";
	if (visSjø) return "Arter sjø";
	return visFersk ? "Arter ferskvann" : "Arter";
}

/** Artene som er valgt, etter tittelen på artsmenyen: tomt (ingen valgt), én eller to arter, eller «3 valgt». */
export function artSammendrag(valgte) {
	if (!valgte.size) return "";
	return valgte.size <= 2 ? [...valgte].join(", ") : `${valgte.size} valgt`;
}

/**
 * «Viser X av Y vann» med «Vis alle» når et filter er på. Med `sjø` ({ synlige, totalt }) og artsfilter
 * står også sjøplassene der (artsfilteret gjelder dem; statusradene gjelder bare vannene). Med
 * `visFersk` usann (ferskvannsfiske er av) nevnes bare sjøplassene.
 */
export function filterStatusHtml(synlige, totalt, medArter, sjø = null, visFersk = true) {
	const vann = `${synlige} av ${totalt} vann`;
	const plasser = sjø ? `${sjø.synlige} av ${sjø.totalt} sjøplasser` : "";
	let tekst = `${vann}${medArter ? " (vann uten kjente arter skjules)" : ""}`;
	if (!visFersk) tekst = `${plasser} (steder uten kjente arter skjules)`;
	else if (medArter && sjø) tekst = `${vann} og ${plasser} (steder uten kjente arter skjules)`;
	return `Viser ${tekst}. <button type="button" class="lenke-knapp" data-filter-alle>Vis alle</button>`;
}
