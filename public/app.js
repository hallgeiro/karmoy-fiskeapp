// Karmøy Fiskevann – kart over ferskvann (Leaflet + Kartverket topo).
// Alt kjører i nettleseren: data ligger i SQLite i OPFS (se db-worker.js).
import { klar, query, run } from "/db.js";
import { bildeGruppe } from "/bilder.js";
import { artSvg } from "/arter.js";
import { KARMØY_OMRÅDE, STATUS, esc } from "/felles.js";
import { ESRI_FLYFOTO_URL, ESRI_RUTE_NØKKEL } from "/nokler.js";
import { finnRingSteder, RINGER_HTML, RINGER_TID, RINGER_VENT, ringerAv, VAK_VALG, vakPause } from "/ringer.js";
import { måkePause, slippMåke } from "/sjopynt.js";
import { KARTVERKET_TOPO_URL } from "/vannkart.js";
import { RUTE_FARGE, RUTE_KANT, hentPosisjon, hentRutevalg, innenforOmrådet, lagreStartsted, lesStartsted, ruteOverskrift, ruteTekst, stykkeLinje } from "/rute.js";
import { fisketidKortHtml, visFisketider } from "/fisketider.js";
import { MÅNEDER, sesongListeHtml } from "/sesong.js";
import { SJØ_KILDER, lastSjøplasser, sjøArterHtml, sjøInfoHtml, sjøReglerHtml } from "/sjofiske.js";
import { hentTidevann, tidevannHtml } from "/tidevann.js";
import { TUR_FARGE, TUR_KANT, lagreVisTurer, lastTurer, punkterFor, turInfoHtml, turLenkerHtml, turNavn, visTurerValgt } from "/turer.js";
import {
	antallFor, eksporterBackup, erfaringerHtml, fangsterHtml, importerBackup, initLogg, kobleListe, merkEndret, oppdaterBackupVarsel,
	tegnFangstpunkt, visMinLogg, åpneErfaringSkjema, åpneFangstSkjema,
} from "/logg.js";

const $ = (sel) => document.querySelector(sel);

const KILDER = {
	njff: "https://www.njff.no/fiske/fiskeregler",
	fritidsfiske: "https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/fritidsfiske/",
	fiskekart: "https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf",
};
// Kjøpesteder per sone, fra kommunens side om fritidsfiske.
// Samme data som UTSALG/SALG_PER_SONE i scripts/hent-vann.mjs (vannene i databasen har sin egen kopi).
const VIPPS_VEST = {
	type: "vipps", navn: "Vipps", nummer: "629636", mottaker: "Vest-Karmøy grunneierlag",
	info: "Skriv inn Vipps-nummeret i Vipps-appen, så ser du hva kortene koster.",
};
const MX = { type: "butikk", navn: "MX Sport Kopervik", adresse: "Henrik Klausens gt. 2, 4250 Kopervik", telefon: ["52 85 12 88", "946 17 676"] };
const BASEN = { type: "butikk", navn: "Basen Redskaper AS", adresse: "Kanalveien, 4280 Skudeneshavn", telefon: ["52 82 72 70"] };
const SALAR = { type: "butikk", navn: "Salar Sportsfiske", adresse: "Salhusvegen 163, 5538 Haugesund", telefon: ["906 51 829"] };
const KJØPESTEDER = {
	"Vest-Karmøy": [VIPPS_VEST, MX, BASEN],
	"Øst-Karmøy": [MX, BASEN],
	Avaldsnes: [MX],
	"Fastlandet/Fosen": [SALAR],
};
// Grunneierlaget som står for fiskekortsalget i hver sone (Tur- og fiskekart for
// Karmøy kommune og kommunens side om fritidsfiske). Avaldsnes er ikke navngitt der.
const GRUNNEIERLAG = {
	"Vest-Karmøy": "Vest-Karmøy grunneierlag",
	"Øst-Karmøy": "Aust-Karmøy grunneierlag",
	Avaldsnes: null,
	"Fastlandet/Fosen": "Fastlandssiden og Fosen grunneierlag",
};
const grunneierlagHtml = (sone) =>
	GRUNNEIERLAG[sone]
		? `<p class="grunneierlag">Fiskekortene utstedes av <strong>${esc(GRUNNEIERLAG[sone])}</strong>.</p>`
		: `<p class="grunneierlag muted">Kommunen oppgir ikke hvilket grunneierlag som står for denne sonen.</p>`;
const kartsøk = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.adresse ? `${s.navn}, ${s.adresse}` : `${s.navn} Karmøy`)}`;
const telLenke = (t) => `<a class="tel" href="tel:+47${t.replace(/\s/g, "")}">${esc(t)}</a>`;

/** Én linje per kjøpested: Vipps med nummer og kopier-knapp, butikk med adresse, telefon og kart. */
function kjøpestedHtml(s) {
	if (s.type === "vipps")
		return `<li class="salg salg-vipps">
			<span><strong>Vipps ${esc(s.nummer)}</strong>${s.mottaker ? `<small>${esc(s.mottaker)}</small>` : ""}${s.info ? `<small>${esc(s.info)}</small>` : ""}</span>
			${s.lenke ? `<a href="${esc(s.lenke)}" target="_blank" rel="noopener">Åpne Vipps</a>` : ""}
			<button type="button" data-kopier="${esc(s.nummer)}">Kopier nr.</button></li>`;
	return `<li class="salg">
		<span><strong>${esc(s.navn)}</strong>${s.adresse ? `<small>${esc(s.adresse)}</small>` : s.sted ? `<small>${esc(s.sted)}</small>` : ""}${
			s.telefon?.length ? `<small>Tlf. ${s.telefon.map(telLenke).join(" / ")}</small>` : ""
		}</span>
		<a href="${esc(s.lenke || kartsøk(s))}" target="_blank" rel="noopener">${s.lenke ? "Nettside" : "Vis på kart"}</a></li>`;
}

// Leaflet-polygoner trenger ekte farger, ikke CSS-variabler
const cssFarge = (v) => getComputedStyle(document.documentElement).getPropertyValue(v.slice(4, -1)).trim();

const BARN_INFO = `<strong>Barn under 16 år</strong> fisker gratis med stang og håndsnøre i innlandsvann fra 1. januar til 20. august.
	Gjelder ikke i vassdrag med laks eller sjøørret, og ikke i vann med fiskeforbud.`;

const KARMOY_BOUNDS = [
	[59.1, 5.1],
	[59.45, 5.45],
];

let map;
const lag = new Map(); // id → { vann, marker, flate }
let valgtId = null;
let userMarker = null;

/** «Henter veien …» står til svaret kommer (flere rutekall kan ta noen sekunder). */
const HENTER_VEI_MS = 20000;

function skjulToast() {
	clearTimeout(toast.t);
	$("#toast").hidden = true;
}

function toast(msg, ms = 3500) {
	const el = $("#toast");
	el.textContent = msg;
	el.hidden = false;
	clearTimeout(toast.t);
	toast.t = setTimeout(() => (el.hidden = true), ms);
}

// ---------- Veien til vannet (Esri routing, se rute.js) ----------
let ruteLag = null;
let ruteVannId = null;
/** Rutevalgene til ulike sider av vannet (raskeste først), hvilket som vises, og hvor og hvor til. */
let ruteValg = [];
let ruteNr = 0;
let ruteFra = null;
let ruteVann = null;
/** Vannet du velger startsted for (etter «Velg sted i kartet»), ellers null. */
let startValgFor = null;

/** Knappene «Vis veien hit» i infoboksen: fra posisjonen din, sist valgte sted eller et sted i kartet. */
function veiValgHtml(v) {
	const sist = lesStartsted();
	return `<section class="vei-valg" aria-label="Vis veien hit">
		<h3>Vis veien hit</h3>
		<div class="vei-knapper">
			<button type="button" data-vei-fra="posisjon">Fra min posisjon</button>
			${sist ? `<button type="button" data-vei-fra="sist">Fra sist valgte sted</button>` : ""}
			<button type="button" data-vei-fra="kart">Velg sted i kartet</button>
			${ruteVannId === v.id ? `<button type="button" class="sekundær" data-vei-skjul>Skjul veien</button>` : ""}
		</div>
		<p class="muted">Kjørerute fra Esri. Startstedet sendes til Esri for å regne ut veien.</p>
	</section>`;
}

function skjulVeien() {
	ruteLag?.remove();
	ruteLag = null;
	ruteVannId = null;
	ruteValg = [];
	$("#rute-boks").hidden = true;
}

/**
 * Henter rutevalgene fra `fra` ({ lng, lat }) til vannet `v` og tegner det raskeste. Infoboksen lukkes
 * så veien synes; ruta og gangtiden står i en fast boks til veien skjules (eieren 2026-12-18).
 */
async function visVeien(fra, v) {
	if (!innenforOmrådet(fra)) return toast("Startstedet er for langt fra Karmøy. Velg et sted i kartet i nærheten.", 6000);
	toast("Henter veien …", HENTER_VEI_MS);
	let valg;
	try {
		valg = await hentRutevalg(fra, v, ESRI_RUTE_NØKKEL, { sjø: v.sjø });
	} catch (e) {
		return toast(`Fant ikke veien: ${e.message}`, 6000);
	}
	skjulToast();
	skjulVeien();
	ruteValg = valg;
	ruteNr = 0;
	ruteFra = fra;
	ruteVann = v;
	tegnRute();
}

/** Tegner rutevalget `ruteNr` i kartet og viser teksten i ruteboksen. */
function tegnRute() {
	const rute = ruteValg[ruteNr];
	const fra = ruteFra;
	const v = ruteVann;
	ruteLag?.remove();
	const tilLatLng = ([lng, lat]) => [lat, lng];
	const linje = rute.vei.map(tilLatLng);
	const deler = [];
	if (linje.length) {
		deler.push(L.polyline(linje, { color: RUTE_KANT, weight: 9, opacity: 0.9, interactive: false }));
		deler.push(L.polyline(linje, { color: RUTE_FARGE, weight: 5, interactive: false }));
	}
	// Rette stykker i terrenget (til veien og fra veien til vannet): stiplet
	for (const stykke of [rute.første, rute.siste]) {
		if (!stykke) continue;
		const strek = stykkeLinje(stykke).map(tilLatLng);
		deler.push(L.polyline(strek, { color: RUTE_KANT, weight: 6, opacity: 0.8, dashArray: "1 12", lineCap: "round", interactive: false }));
		deler.push(L.polyline(strek, { color: RUTE_FARGE, weight: 4, dashArray: "1 12", lineCap: "round", interactive: false }));
	}
	deler.push(L.circleMarker([fra.lat, fra.lng], { radius: 7, color: RUTE_KANT, weight: 3, fillColor: RUTE_FARGE, fillOpacity: 1, interactive: false }));
	ruteLag = L.layerGroup(deler).addTo(map);
	ruteVannId = v.id;
	lukkVann();
	// Plass til tittelen øverst og meldingen og menyen nederst
	map.fitBounds(L.latLngBounds([[fra.lat, fra.lng], ...linje, [v.lat, v.lng]]), { paddingTopLeft: [40, 90], paddingBottomRight: [40, 260] });
	visRuteBoks();
}

/**
 * Lenke til 3D for vannet `v`. Vises en rute dit, får 3D med seg startstedet og hvilket rutevalg som
 * er valgt, så 3D viser samme rute (eieren 2026-12-18). Selve ruta lagres ikke (Esri tillater det
 * ikke); 3D henter den på nytt med samme startsted. `fly` starter «Fly veien» med en gang.
 */
function lenke3d(v, { fly = false } = {}) {
	const søk = new URLSearchParams({ vann: v.id });
	if (ruteVannId === v.id && ruteFra) {
		søk.set("fra", `${ruteFra.lng},${ruteFra.lat}`);
		søk.set("rute", String(ruteNr));
		if (fly) søk.set("fly", "1");
	}
	return `/3d.html?${søk}`;
}

/** Ruteboksen: side og samlet tid, detaljene med gangtid, «Annen rute» når det finnes flere, «Fly veien i 3D» og «Skjul». */
function visRuteBoks() {
	const rute = ruteValg[ruteNr];
	const boks = $("#rute-boks");
	const annen = ruteValg.length > 1 ? `<button type="button" data-rute-annen>Annen rute (${ruteNr + 1} av ${ruteValg.length})</button>` : "";
	boks.innerHTML = `<p class="rute-tittel"><strong>${esc(ruteVann.navn)}</strong> · ${esc(ruteOverskrift(rute))}</p>
		<p class="rute-detalj">${esc(ruteTekst(rute))}</p>
		<div class="vei-knapper">${annen}<a href="${esc(lenke3d(ruteVann, { fly: true }))}" data-se-3d data-rute-3d>Fly veien i 3D</a><button type="button" data-rute-skjul>Skjul veien</button></div>`;
	boks.hidden = false;
}

async function veiFra(kilde, v) {
	if (!navigator.onLine) return toast("Veien hentes fra nettet. Prøv igjen når du har dekning.");
	if (kilde === "sist") return visVeien(lesStartsted(), v);
	if (kilde === "kart") {
		startValgFor = v;
		lukkVann();
		return toast("Trykk i kartet der du starter.", 8000);
	}
	toast("Finner posisjonen din …");
	try {
		await visVeien(await hentPosisjon(), v);
	} catch (e) {
		toast(e.message, 6000);
	}
}

function velgStartIKartet(ll) {
	const v = startValgFor;
	startValgFor = null;
	const sted = { lng: ll.lng, lat: ll.lat };
	lagreStartsted(sted);
	visVeien(sted, v);
}

document.addEventListener("click", (e) => {
	const fra = e.target.closest("#sheet-content [data-vei-fra]");
	if (fra && åpentVann) return veiFra(fra.dataset.veiFra, åpentVann);
	if (e.target.closest("#sheet-content [data-vei-skjul]")) {
		skjulVeien();
		if (åpentVann) åpneVann(åpentVann);
	}
	if (e.target.closest("#rute-boks [data-rute-annen]")) {
		ruteNr = (ruteNr + 1) % ruteValg.length;
		tegnRute();
	}
	if (e.target.closest("#rute-boks [data-rute-skjul]")) skjulVeien();
});

// ---------- Kart ----------
const KARTLAG_NØKKEL = "kartlag";
function initMap() {
	map = L.map("map", { zoomControl: true, attributionControl: false, maxBounds: KARMØY_OMRÅDE.map(([lng, lat]) => [lat, lng]), minZoom: 9 }).fitBounds(KARMOY_BOUNDS);

	// Kartverkets topografiske kart (CC BY 4.0). Merk rekkefølgen {z}/{y}/{x}.
	// crossOrigin: siden bruker COEP require-corp; Kartverket svarer med CORS-header.
	// Kildene vises bak knappen «© Kilder» ved kartknappene (se index.html)
	const kart = L.tileLayer(KARTVERKET_TOPO_URL, {
		maxZoom: 18,
		crossOrigin: true,
	});
	// Flyfoto fra Esri World Imagery (Kartverkets «Norge i bilder» er bare for Norge digitalt-partnere).
	// Nøkkelen og vilkårene står i nokler.js.
	const flyfoto = L.tileLayer(ESRI_FLYFOTO_URL, {
		maxZoom: 18,
		crossOrigin: true,
	});
	const kartlag = { Kart: kart, Flyfoto: flyfoto };
	let valgt = "Kart";
	try {
		if (localStorage.getItem(KARTLAG_NØKKEL) === "Flyfoto") valgt = "Flyfoto";
	} catch {
		/* privat modus */
	}
	kartlag[valgt].addTo(map);

	// Én rund knapp under «Min posisjon» bytter mellom kart og flyfoto (tar mindre plass enn en meny).
	// Knappen viser det du bytter TIL.
	const knapp = $("#kartlag");
	const visKnapp = () => {
		const tilFlyfoto = valgt === "Kart";
		knapp.setAttribute("aria-label", tilFlyfoto ? "Vis flyfoto" : "Vis vanlig kart");
		knapp.title = tilFlyfoto ? "Flyfoto" : "Kart";
		// SVG-elementer har ikke .hidden-egenskapen, så attributtet settes direkte
		knapp.querySelector(".ikon-flyfoto").toggleAttribute("hidden", !tilFlyfoto);
		knapp.querySelector(".ikon-kart").toggleAttribute("hidden", tilFlyfoto);
	};
	visKnapp();
	knapp.addEventListener("click", () => {
		map.removeLayer(kartlag[valgt]);
		valgt = valgt === "Kart" ? "Flyfoto" : "Kart";
		kartlag[valgt].addTo(map);
		visKnapp();
		try {
			localStorage.setItem(KARTLAG_NØKKEL, valgt);
		} catch {
			/* privat modus */
		}
	});

	// Mens du velger startsted for veien, er et trykk i kartet startstedet (ellers lukkes paneler)
	map.on("click", (e) => (startValgFor ? velgStartIKartet(e.latlng) : lukkAlt()));
}

const ARTER_KILDE = {
	fiskekart: `<a href="${KILDER.fiskekart}" target="_blank" rel="noopener">kommunens fiskekart</a>`,
	gbif: `fiskefunn i <a href="https://www.gbif.org/" target="_blank" rel="noopener">GBIF</a> (NINA, Vannmiljø, Artsobservasjoner m.fl.)`,
};
/** «GBIF 2024» (nyeste funn) under arter med funn i GBIF, ellers «Fiskekartet». */
function artFunn(v, art) {
	const g = v.arter_gbif?.[art];
	if (!g) return `<small class="art-funn">${String(v.arter_kilde ?? "").includes("fiskekart") ? "Fiskekartet" : ""}</small>`;
	const [fra, til, n] = g;
	// Bare nyeste år vises; hele spennet og antall funn ligger i verktøytipset
	return `<small class="art-funn" title="${n} funn i GBIF${fra != null ? `, ${fra === til ? fra : `${fra}–${til}`}` : ""}">GBIF ${til ?? "år ukjent"}</small>`;
}

const artKilde = (k) => {
	const deler = String(k ?? "").split(",").map((x) => ARTER_KILDE[x]).filter(Boolean);
	return deler.length ? `Kilde: ${deler.join(" og ")}.` : "";
};

// ---------- Brukerens egne sonemerkinger ----------
// Lagret lokalt i tabellen egne_soner. Gjelder bare vann uten status fra kommunen
// (ukjent_grunneier), og vises tydelig som «din egen merking».
let egne = new Map(); // vann_id → { sone, kilde, opprettet }
let alleVann = [];
const SONER = ["Vest-Karmøy", "Øst-Karmøy", "Avaldsnes", "Fastlandet/Fosen"];
const soneNavn = (sone) => (sone === "Fastlandet/Fosen" ? "Fastlandssiden og Fosen" : sone);
const egenSone = (v) => (v.status === "ukjent_grunneier" ? egne.get(v.id) : undefined);

async function lastEgneSoner() {
	egne = new Map((await query("SELECT vann_id, sone, kilde, opprettet FROM egne_soner")).map((r) => [r.vann_id, r]));
}

// ---------- Vann brukeren har fisket i ----------
// Vann med minst én fangst eller erfaring i loggen får en lilla ring på kartet (kan slås av i
// tegnforklaringen). Statusfargen beholdes, siden den viser hva som er lov.
const FISKET_NØKKEL = "visFisketVann";
let fisket = new Set();
let visFisket = true;
try {
	visFisket = localStorage.getItem(FISKET_NØKKEL) !== "0";
} catch {
	/* privat modus */
}
async function lastFisket() {
	const rader = await query("SELECT vann_id FROM fangster WHERE vann_id IS NOT NULL UNION SELECT vann_id FROM erfaringer WHERE vann_id IS NOT NULL");
	fisket = new Set(rader.map((r) => r.vann_id));
}
const visesSomFisket = (v) => visFisket && fisket.has(v.id);

function markerIcon(v) {
	const s = STATUS[v.status];
	const valgt = (v.id === valgtId ? " selected" : "") + (visesSomFisket(v) ? " fisket" : "");
	if (s.forbud)
		return L.divIcon({ className: `vann-marker${valgt}`, html: '<span class="pin pin-forbud">!</span>', iconSize: [34, 34], iconAnchor: [17, 17] });
	if (v.status === "fiskekort")
		return L.divIcon({ className: `vann-marker${valgt}`, html: '<span class="pin pin-fiskekort"></span>', iconSize: [26, 26], iconAnchor: [13, 13] });
	if (egenSone(v))
		return L.divIcon({ className: `vann-marker${valgt}`, html: '<span class="pin pin-egen"></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
	return L.divIcon({ className: `vann-marker${valgt}`, html: '<span class="pin pin-ukjent"></span>', iconSize: [14, 14], iconAnchor: [7, 7] });
}

function flateStil(v) {
	const egen = egenSone(v);
	const farge = cssFarge(egen ? STATUS.fiskekort.farge : STATUS[v.status].farge);
	const valgt = v.id === valgtId;
	const fisketVann = visesSomFisket(v);
	return {
		color: fisketVann ? cssFarge("var(--fisket)") : farge, weight: valgt || fisketVann ? 3 : egen ? 2 : 1.5, fillColor: farge,
		fillOpacity: egen ? (valgt ? 0.25 : 0.12) : valgt ? 0.45 : 0.25,
		dashArray: egen ? "6 5" : null,
	};
}

// Forbud øverst, deretter fiskekort, så ukjente. Vann du har fisket i løftes litt innenfor sin gruppe.
const REKKEFØLGE = { forbud_vasspest: 2000, forbud_drikkevann: 2000, forbud_annet: 2000, fiskekort: 1000, ukjent_grunneier: 0 };
const zIndeks = (v) => REKKEFØLGE[v.status] + (visesSomFisket(v) ? 500 : 0);

function leggTilVann(vann) {
	for (const v of vann) {
		const s = STATUS[v.status];
		const åpne = (e) => {
			L.DomEvent.stopPropagation(e);
			åpneVann(v);
		};
		const flate = v.geometri ? L.geoJSON(v.geometri, { style: () => flateStil(v) }).on("click", åpne).addTo(map) : null;
		const marker = L.marker([v.lat, v.lng], {
			icon: markerIcon(v),
			title: v.navn,
			alt: `${v.navn} – ${s.forklaring}`,
			keyboard: true,
			riseOnHover: true,
			zIndexOffset: zIndeks(v),
		})
			.bindTooltip(v.navn, { direction: "top", offset: [0, -12], className: "vann-label" })
			.on("click", åpne)
			.addTo(map);
		lag.set(v.id, { vann: v, marker, flate });
	}
}

// ---------- Filter i tegnforklaringen ----------
// Statusradene skjuler en kategori vann; artene viser bare vann med valgt art (ingen valgt = alle).
// Valgene huskes på enheten (localStorage) og berører ikke databasen eller backupen.
const FILTER_NØKKEL = "fiskevann-skjulte";
const ART_NØKKEL = "fiskevann-arter";

/** Hvilken rad i tegnforklaringen et vann hører til. */
function kategori(v) {
	if (STATUS[v.status].forbud) return "forbud";
	if (v.status === "fiskekort") return "fiskekort";
	return egenSone(v) ? "egen" : "ukjent";
}

function lesSett(nøkkel) {
	try {
		return new Set(JSON.parse(localStorage.getItem(nøkkel)));
	} catch {
		return new Set(); // ingen lagret valg, eller lagring er ikke tilgjengelig
	}
}
function lagreSett(nøkkel, sett) {
	try {
		localStorage.setItem(nøkkel, JSON.stringify([...sett]));
	} catch {
		/* valget gjelder da bare til siden lastes på nytt */
	}
}
const skjulte = lesSett(FILTER_NØKKEL);
const valgteArter = lesSett(ART_NØKKEL);

const erSynlig = (v) => !skjulte.has(kategori(v)) && (!valgteArter.size || v.arter.some((a) => valgteArter.has(a)));

/** Legg til eller fjern markør og flate for hvert vann etter filtrene. Returnerer antall synlige vann. */
function brukFilter() {
	let synlige = 0;
	for (const { vann, marker, flate } of lag.values()) {
		const vis = erSynlig(vann);
		if (vis) synlige++;
		for (const lagEl of [marker, flate]) {
			if (!lagEl || map.hasLayer(lagEl) === vis) continue;
			if (vis) lagEl.addTo(map);
			else map.removeLayer(lagEl);
		}
	}
	return synlige;
}

function visTegnforklaring(vann) {
	const antall = {};
	for (const v of vann) antall[kategori(v)] = (antall[kategori(v)] ?? 0) + 1;
	const rader = [
		{ id: "fiskekort", pin: "pin-fiskekort", tekst: "", navn: "Fiskekort", info: "Godkjent fiskevann" },
		{ id: "forbud", pin: "pin-forbud", tekst: "!", navn: "Fiskeforbud", info: "Vasspest, drikkevann m.m." },
		{ id: "egen", pin: "pin-egen", tekst: "", navn: "Din egen merking", info: "Ikke bekreftet av kommunen", finnes: egne.size > 0 },
		{ id: "ukjent", pin: "pin-ukjent", tekst: "", navn: "Ukjent fiskerett", info: "Kontakt grunneier" },
	].filter((r) => r.finnes ?? true);
	// Sjøfiske er et tillegg (av som standard), ikke et filter på vannene
	const sjøRad = `<li class="legend-sjo"><button type="button" data-sjo aria-pressed="${visSjø}">
		<span class="pin pin-sjo"></span>
		<span>Sjøfiske fra land<small>Tillegg: kommunens sjøfiskeplasser${sjøPlasser.length ? ` (${sjøPlasser.length})` : ""}</small></span>
		<span class="filter-tegn" aria-hidden="true"></span></button></li>`;
	const turRad = `<li class="legend-tur"><button type="button" data-tur aria-pressed="${visTurer}">
		<span class="pin pin-tur"></span>
		<span>Turstier<small>Tillegg: merkede stier fra Kartverket</small></span>
		<span class="filter-tegn" aria-hidden="true"></span></button></li>`;
	$("#legend-list").innerHTML =
		rader
			.map(
				(r) => `<li><button type="button" data-filter="${r.id}" aria-pressed="${!skjulte.has(r.id)}">
					<span class="pin ${r.pin}">${r.tekst}</span>
					<span>${r.navn}<small>${r.info} (${antall[r.id] ?? 0})</small></span>
					<span class="filter-tegn" aria-hidden="true"></span></button></li>`,
			)
			.join("") + `<li class="legend-hint">Trykk på en rad for å skjule eller vise den på kartet.</li>` + sjøRad + turRad;

	// Arter som finnes i dataene, flest vann først. Vann uten kjente arter har ingen art å velge.
	// Menyen (<details>) ligger i index.html og beholder åpen/lukket mens innholdet tegnes på nytt.
	const perArt = new Map();
	for (const v of vann) for (const a of v.arter) perArt.set(a, (perArt.get(a) ?? 0) + 1);
	const arter = [...perArt].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], "nb"));
	$("#art-liste").innerHTML = arter
		.map(
			([a, n]) => `<button type="button" data-art="${esc(a)}" aria-pressed="${valgteArter.has(a)}">
				${artSvg(a, 40)}<span>${esc(a)}<small>(${n})</small></span><span class="filter-tegn" aria-hidden="true"></span></button>`,
		)
		.join("");
	$("#art-sammendrag").textContent = !valgteArter.size ? "Alle" : valgteArter.size <= 2 ? [...valgteArter].join(", ") : `${valgteArter.size} valgt`;

	const noeSkjult = rader.some((r) => skjulte.has(r.id)) || valgteArter.size > 0;
	const synlige = brukFilter();
	$("#filter-status").innerHTML = noeSkjult
		? `Viser ${synlige} av ${vann.length} vann${valgteArter.size ? " (vann uten kjente arter skjules)" : ""}. <button type="button" class="lenke-knapp" data-filter-alle>Vis alle</button>`
		: "";
	$("#nav-legend").classList.toggle("har-filter", noeSkjult);
}

$("#legend").addEventListener("click", (e) => {
	if (e.target.closest("[data-sjo]")) return veksleSjø();
	if (e.target.closest("[data-tur]")) return veksleTurer();
	const rad = e.target.closest("[data-filter]");
	const art = e.target.closest("[data-art]");
	if (rad) skjulte.has(rad.dataset.filter) ? skjulte.delete(rad.dataset.filter) : skjulte.add(rad.dataset.filter);
	else if (art) valgteArter.has(art.dataset.art) ? valgteArter.delete(art.dataset.art) : valgteArter.add(art.dataset.art);
	else if (e.target.closest("[data-filter-alle]")) {
		skjulte.clear();
		valgteArter.clear();
	} else return;
	lagreSett(FILTER_NØKKEL, skjulte);
	lagreSett(ART_NØKKEL, valgteArter);
	visTegnforklaring(alleVann);
});

// ---------- Ringer i vannet (se ringer.js) ----------
// Eget, ikke-klikkbart lag under markøren for hvert sted; fjernes når ringene er borte.

/** Minste zoom kartet flyr til når et vann åpnes. */
const VANN_ZOOM = 14;
const vannZoom = () => Math.max(map.getZoom(), VANN_ZOOM);
let ringer = [];
let ringerFor = null;

/**
 * Legg ringer (eller skum, med `slag`) på ett sted, med forsinkelse `vent` sekunder. Uten `slag.tid`
 * blir laget stående til nyeRinger fjerner det (skummet går så lenge plassen står åpen).
 */
function ringerVed(lat, lng, vent = 0, slag = { klasse: "vann-ringer", html: RINGER_HTML, tid: RINGER_TID }) {
	const lag = L.marker([lat, lng], {
		icon: L.divIcon({ className: slag.klasse, html: slag.html, iconSize: [0, 0] }),
		interactive: false,
		keyboard: false,
		zIndexOffset: -1000,
	}).addTo(map);
	lag.getElement()?.style.setProperty("--sted-vent", `${vent}s`);
	ringer.push(lag);
	if (!slag.tid) return lag;
	setTimeout(() => {
		lag.remove();
		ringer = ringer.filter((r) => r !== lag);
	}, slag.tid + vent * 1000);
	return lag;
}

let vakTidtaker = null;
let måkeTidtaker = null;
let sjøVakt = null;
/** Hvor ofte (ms) det sjekkes om sjøplassen fortsatt står åpen, så skummet fjernes når den lukkes. */
const SJØ_VAKT_MS = 1500;

/** Fjern ringer, skum og måker som står igjen, og husk hvilket vann eller hvilken plass som gjelder nå. */
function nyeRinger(id) {
	clearTimeout(vakTidtaker);
	clearTimeout(måkeTidtaker);
	clearInterval(sjøVakt);
	for (const r of ringer) r.remove();
	for (const m of $("#map").querySelectorAll(".maake")) m.remove();
	ringer = [];
	ringerFor = id;
}

/**
 * Fiskevak: så lenge vannet `v` står åpent, kommer et enkelt ringsett et tilfeldig sted i vannet med
 * ujevne mellomrom (vakPause). Stopper når infoboksen lukkes eller et annet vann åpnes.
 */
function planleggVak(v) {
	clearTimeout(vakTidtaker);
	vakTidtaker = setTimeout(async () => {
		const åpent = () => stårÅpen(v.id);
		if (!åpent()) return;
		const midt = map.latLngToLayerPoint([v.lat, v.lng]);
		const [sted] = await finnRingSteder(
			[v.lng, v.lat],
			(dx, dy) => {
				const q = map.layerPointToLatLng(midt.add([dx, dy]));
				return [q.lng, q.lat];
			},
			VAK_VALG,
		);
		if (!åpent()) return;
		if (sted) ringerVed(sted[1], sted[0]);
		planleggVak(v);
	}, vakPause());
}

/** Står plassen eller vannet `id` fortsatt åpent i infoboksen? */
const stårÅpen = (id) => ringerFor === id && åpentVann?.id === id && !$("#sheet").hidden && !ringerAv();

/**
 * Liv ved en sjøfiskeplass (sjopynt.js): måker som av og til seiler over så lenge plassen står åpen.
 * Ikke fiskevak her, og brenningen langs stranden er tatt bort igjen (eieren 2026-12-18).
 */
function visSjøpynt(p) {
	if (ringerAv()) return;
	nyeRinger(p.id);
	sjøVakt = setInterval(() => stårÅpen(p.id) || nyeRinger(null), SJØ_VAKT_MS);
	planleggMåke(p);
}

/** Retningen til forrige måke, så neste kommer fra en annen kant (null = første ved denne plassen). */
let måkeRetning = null;

/** Måker over sjøfiskeplassen `p` med ujevne mellomrom, så lenge den står åpen. */
function planleggMåke(p, første = true) {
	if (første) måkeRetning = null;
	clearTimeout(måkeTidtaker);
	måkeTidtaker = setTimeout(
		() => {
			if (!stårÅpen(p.id)) return;
			if (!map.isMoving?.()) måkeRetning = slippMåke($("#map"), map.latLngToContainerPoint([p.lat, p.lng]), måkeRetning);
			planleggMåke(p, false);
		},
		første ? FØRSTE_MÅKE_MS * (0.5 + Math.random()) : måkePause(),
	);
}
/** Første måke kommer litt etter at plassen er åpnet (om lag 1–4 s). */
const FØRSTE_MÅKE_MS = 2500;

async function visRinger(v) {
	if (ringerAv()) return;
	nyeRinger(v.id);
	ringerVed(v.lat, v.lng);
	// Pikslene regnes på zoomen kartet flyr til (åpneVann), ikke den det står på nå.
	const zoom = vannZoom();
	const midt = map.project([v.lat, v.lng], zoom);
	const steder = await finnRingSteder([v.lng, v.lat], (dx, dy) => {
		const p = map.unproject(midt.add([dx, dy]), zoom);
		return [p.lng, p.lat];
	});
	if (ringerFor !== v.id) return; // et annet vann er åpnet i mellomtiden
	steder.forEach(([lng, lat], i) => ringerVed(lat, lng, RINGER_VENT[i]));
	planleggVak(v);
}

// ---------- Turstier (tillegg, se turer.js) ----------
let visTurer = visTurerValgt();
let turData = null;
let turLag = null;
let valgtTur = null;
/** Usynlig bred strek over hver sti, så den er lett å treffe med fingeren. */
const TUR_TREFF_PX = 18;
const TUR_BREDDE = 3;
const TUR_VALGT_BREDDE = 5;
/** Korte stier zoomes ikke lenger inn enn dette (Kartverkets kart blir uskarpt over zoom 17). */
const TUR_MAKS_ZOOM = 16;

/** Tegner turstiene i kartet etter `visTurer`; den valgte ruta (`valgtTur`) tegnes tykkere. */
async function tegnTurer() {
	turLag?.remove();
	turLag = null;
	if (!visTurer) return;
	turData ??= await lastTurer();
	if (!turData) return toast("Turstiene hentes fra nettet. Prøv igjen når du har dekning.");
	const valgte = new Set(valgtTur === null ? [] : turData.ruter.filter((r) => r.deler.includes(valgtTur) && (r.navn || r.deler.length === 1)).flatMap((r) => r.deler));
	if (valgtTur !== null && !valgte.size) valgte.add(valgtTur);
	const deler = [];
	turData.deler.forEach((d, i) => {
		const linje = d.linje.map(([lng, lat]) => [lat, lng]);
		const bredde = valgte.has(i) ? TUR_VALGT_BREDDE : TUR_BREDDE;
		deler.push(L.polyline(linje, { color: TUR_KANT, weight: bredde + 3, opacity: 0.85, interactive: false }));
		deler.push(L.polyline(linje, { color: TUR_FARGE, weight: bredde, interactive: false }));
		deler.push(
			L.polyline(linje, { color: TUR_FARGE, weight: TUR_TREFF_PX, opacity: 0, className: "tur-treff" })
				.bindTooltip(turNavn(turData, i), { sticky: true })
				.on("click", (e) => {
					L.DomEvent.stopPropagation(e);
					åpneTur(i);
				}),
		);
	});
	turLag = L.layerGroup(deler).addTo(map);
}

/** Tegner turstiene uten utheving når en tursti ikke lenger er åpen. */
function avvelgTur() {
	if (valgtTur === null) return;
	valgtTur = null;
	tegnTurer();
}

async function veksleTurer() {
	visTurer = !visTurer;
	lagreVisTurer(visTurer);
	if (!visTurer) valgtTur = null;
	await tegnTurer();
	visTegnforklaring(alleVann);
}

/** Infoboksen for en tursti: rutene den hører til (Kartverket), lenker og «Se i 3D». */
function åpneTur(i) {
	åpentVann = null;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = null;
	oppfrisk(forrige);
	valgtTur = i;
	tegnTurer();
	const punkter = punkterFor(turData, i);
	const midt = punkter[Math.floor(punkter.length / 2)];
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${midt[1]}&lon=${midt[0]}`;
	$("#sheet-content").innerHTML = `
		<h2>${esc(turNavn(turData, i))}</h2>
		${turInfoHtml(turData, i)}
		<div class="actions">
			<a href="/3d.html?tur=${i}" data-se-3d>Se i 3D</a>
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			${turLenkerHtml()}
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
		</div>`;
	const sheet = $("#sheet");
	sheet.hidden = false;
	sheet.scrollTop = 0;
	const bred = matchMedia("(min-width: 720px)").matches;
	map.flyToBounds(
		L.latLngBounds(punkter.map(([lng, lat]) => [lat, lng])),
		// Infoboksen ligger til venstre på bred skjerm og nederst på mobil
		bred ? { paddingTopLeft: [460, 60], paddingBottomRight: [60, 60], maxZoom: TUR_MAKS_ZOOM, duration: 0.6 } : { paddingTopLeft: [30, 70], paddingBottomRight: [30, sheet.offsetHeight + 30], maxZoom: TUR_MAKS_ZOOM, duration: 0.6 },
	);
	history.replaceState(null, "", `#tur-${i}`);
}

// ---------- Sjøfiske fra land (tillegg, se sjofiske.js) ----------
const SJØ_NØKKEL = "vis-sjofiske";
let visSjø = false;
try {
	visSjø = localStorage.getItem(SJØ_NØKKEL) === "1";
} catch {
	/* privat modus */
}
let sjøPlasser = [];
let sjøLag = null;
const SJØ_IKON = () => L.divIcon({ className: "vann-marker sjo-marker", html: '<span class="pin pin-sjo"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });

/** Viser eller skjuler sjøfiskeplassene i kartet etter `visSjø`. */
async function tegnSjø() {
	sjøLag?.remove();
	sjøLag = null;
	if (!visSjø) return;
	if (!sjøPlasser.length) sjøPlasser = await lastSjøplasser();
	if (!sjøPlasser.length) return toast("Sjøfiskeplassene hentes fra nettet. Prøv igjen når du har dekning.");
	sjøLag = L.layerGroup(
		sjøPlasser.map((p) =>
			L.marker([p.lat, p.lng], { icon: SJØ_IKON(), title: p.navn, keyboard: true, zIndexOffset: -500 }).on("click", (e) => {
				L.DomEvent.stopPropagation(e);
				åpneSjø(p);
			}),
		),
	).addTo(map);
}

async function veksleSjø() {
	visSjø = !visSjø;
	try {
		localStorage.setItem(SJØ_NØKKEL, visSjø ? "1" : "0");
	} catch {
		/* privat modus */
	}
	await tegnSjø();
	visTegnforklaring(alleVann);
}

/** Infoboksen for en sjøfiskeplass: kommunens tekst, reglene i sjøen og veien dit. */
/** Flo og fjære for sjøplassen som er åpen (byttes mellom i dag og i morgen uten ny henting). */
let tidevann = null;
document.addEventListener("click", (e) => {
	const knapp = e.target.closest("#sheet-content [data-tidevann-dag]");
	if (!knapp || !tidevann) return;
	$("#sheet-content [data-tidevann]").innerHTML = tidevannHtml(tidevann, Date.now(), Number(knapp.dataset.tidevannDag));
});

function åpneSjø(p, fane = "info") {
	avvelgTur();
	åpentVann = p;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = p.id;
	oppfrisk(forrige);
	const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${p.lat}&lon=${p.lng}&markerLat=${p.lat}&markerLon=${p.lng}`;
	const info = `
		<section class="sjo-tidevann" aria-label="Flo og fjære"><h3>Flo og fjære</h3><div data-tidevann><p class="muted">Henter fra Kartverket …</p></div></section>
		${sjøInfoHtml(p, { medArter: visSjø })}
		${veiValgHtml(p)}
		<div class="actions">
			<a href="${gmaps}" target="_blank" rel="noopener">Veibeskrivelse</a>
			<a href="${esc(lenke3d(p))}" class="secondary" data-se-3d>Se i 3D</a>
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			<a href="${SJØ_KILDER.fiskekart}" target="_blank" rel="noopener" class="secondary">Kommunens fiskekart</a>
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
		</div>`;
	// Samme faner og loggknapp som for vannene (eieren 2026-12-18: «Ta loggføring neste»)
	$("#sheet-content").innerHTML = `
		<h2>${esc(p.navn)}</h2>
		${fisketidKortHtml(p)}
		<button type="button" class="knapp-stor logg-hurtig" data-ny="fangst">+ Logg fangst</button>
		<div class="faner" role="tablist" aria-label="Om plassen">
			<button type="button" role="tab" data-fane="info">Info &amp; regler</button>
			<button type="button" role="tab" data-fane="erfaringer">Erfaringer <span class="antall" data-antall="erfaringer"></span></button>
			<button type="button" role="tab" data-fane="fangster">Fangster <span class="antall" data-antall="fangster"></span></button>
		</div>
		<div class="fane-innhold" role="tabpanel" data-panel="info">${info}</div>
		<div class="fane-innhold" role="tabpanel" data-panel="erfaringer" hidden></div>
		<div class="fane-innhold" role="tabpanel" data-panel="fangster" hidden></div>`;
	visFane(fane);
	oppdaterAntall(p);
	// Arter du har logget her, med i fiskelisten (merket «Din fangst»)
	if (visSjø)
		query("SELECT DISTINCT art FROM fangster WHERE vann_id = ?", [p.id]).then((rader) => {
			const el = $("#sheet-content [data-sjo-arter]");
			if (!el || åpentVann !== p || !rader.length) return;
			el.innerHTML = sjøArterHtml(p, rader.map((r) => r.art));
		});
	tidevann = null;
	hentTidevann(p).then((data) => {
		const el = $("#sheet-content [data-tidevann]");
		if (!el || åpentVann !== p) return;
		tidevann = data;
		el.innerHTML = tidevannHtml(data);
	});
	const sheet = $("#sheet");
	sheet.hidden = false;
	sheet.scrollTop = 0;
	visSjøpynt(p);
	const zoom = vannZoom();
	const bred = matchMedia("(min-width: 720px)").matches;
	const offset = bred ? L.point(-200, 0) : L.point(0, sheet.offsetHeight / 2);
	map.flyTo(map.unproject(map.project([p.lat, p.lng], zoom).add(offset), zoom), zoom, { duration: 0.6 });
	history.replaceState(null, "", `#${p.id}`);
}

// ---------- Infoboks for ett vann ----------
function oppfrisk(id) {
	const l = lag.get(id);
	if (!l) return;
	l.marker.setIcon(markerIcon(l.vann));
	l.marker.setZIndexOffset(zIndeks(l.vann));
	l.flate?.setStyle(flateStil(l.vann));
}

function salgHtml(v) {
	const salg = v.salg?.length ? v.salg : KJØPESTEDER[v.sone] ?? [];
	return `<h3>Kjøp fiskekort</h3>
		${grunneierlagHtml(v.sone)}
		<ul class="salg-liste">${salg.map(kjøpestedHtml).join("")}</ul>
		<p class="muted">Kommunen oppgir ikke priser – spør i butikken${salg.some((s) => s.type === "vipps") ? " eller se prisen i Vipps" : ""}.</p>`;
}

let åpentVann = null;
const arkBilder = bildeGruppe();

async function oppdaterAntall(v) {
	const n = await antallFor(v.id);
	for (const el of document.querySelectorAll("#sheet-content [data-antall]")) el.textContent = n[el.dataset.antall] ? `(${n[el.dataset.antall]})` : "";
}

/** Vis én av fanene i infoarket; Erfaringer og Fangster hentes fra databasen. */
async function visFane(fane) {
	const v = åpentVann;
	for (const b of document.querySelectorAll("#sheet-content [data-fane]")) b.setAttribute("aria-selected", String(b.dataset.fane === fane));
	for (const p of document.querySelectorAll("#sheet-content [data-panel]")) p.hidden = p.dataset.panel !== fane;
	const panel = $(`#sheet-content [data-panel="${fane}"]`);
	if (fane === "info") return;
	arkBilder.frigi();
	panel.innerHTML = fane === "fangster" ? await fangsterHtml(v, !v.sjø && STATUS[v.status].forbud) : await erfaringerHtml(v);
	arkBilder.fyll(panel);
}

function åpneVann(v, fane = "info") {
	avvelgTur();
	åpentVann = v;
	arkBilder.frigi();
	lukkPanel("#logg");
	lukkPanel("#kilder");
	const forrige = valgtId;
	valgtId = v.id;
	oppfrisk(forrige);
	oppfrisk(v.id);
	visRinger(v);
	lukkPanel("#regler");
	lukkPanel("#fisketider");
	lukkPanel("#legend");

	const s = STATUS[v.status];
	const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${v.lat},${v.lng}`;
	const se3d = lenke3d(v);
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=14&lat=${v.lat}&lon=${v.lng}&markerLat=${v.lat}&markerLon=${v.lng}`;
	const areal = v.areal_m2 ? (v.areal_m2 >= 100_000 ? `${(v.areal_m2 / 1e6).toLocaleString("nb", { maximumFractionDigits: 2 })} km²` : `${(v.areal_m2 / 1000).toLocaleString("nb", { maximumFractionDigits: 1 })} daa`) : null;

	let status;
	if (s.forbud)
		status = `<div class="alert alert-danger" role="alert"><span class="icon" aria-hidden="true">⛔</span><div><strong>${esc(s.forklaring)}</strong>${esc(v.advarsel)}</div></div>`;
	else if (v.status === "fiskekort")
		status = `<div class="badge badge-fiskekort">✓ Godkjent fiskevann · Sone ${esc(v.sone)}${v.kartnr ? ` · Nr. ${esc(v.kartnr)} i fiskekartet` : ""}</div>${salgHtml(v)}`;
	else if (egenSone(v)) {
		const e = egenSone(v);
		status = `<div class="egen-merking">
				<div class="badge badge-egen">✎ Din egen merking – ikke bekreftet av kommunen</div>
				<p>Du har merket vannet som del av <strong>${esc(soneNavn(e.sone))}</strong>.${e.kilde ? ` Kilde: «${esc(e.kilde)}».` : ""}
				Vannet er ikke med i kommunens fiskekart – er du usikker, spør grunneier.</p>
				<button type="button" class="lenkeknapp" data-fjern-sone>Fjern merkingen</button>
			</div>
			${salgHtml({ salg: null, sone: e.sone })}`;
	} else
		status = `<div class="alert alert-ukjent"><span class="icon" aria-hidden="true">?</span><div><strong>Ukjent fiskerett – kontakt grunneier</strong>
			Vannet er ikke med i kommunens fiskekart. Fiskeretten tilhører grunneier, så spør om lov før du fisker.</div></div>
			<button type="button" class="knapp-stor sekundær" data-merk-sone>Merk som del av fiskekortsone …</button>
			<div class="alert alert-info"><span class="icon" aria-hidden="true">ℹ</span><div>${BARN_INFO}</div></div>`;

	const måned = new Date().getMonth() + 1;
	const sesong = sesongListeHtml(v.arter, måned);
	const arter = `<section class="arter-blokk" aria-label="Arter i vannet"><h3>Arter i vannet</h3>${
		v.arter.length
			? `<ul class="arter">${v.arter.map((a) => `<li>${artSvg(a, 112)}<span>${esc(a)}</span>${artFunn(v, a)}</li>`).join("")}</ul>${
					s.forbud ? `<p class="muted">Artene finnes i vannet, men det er ikke lov å fiske her.</p>` : ""
				}<p class="arter-kilde">${artKilde(v.arter_kilde)}</p>${sesong ? `<div class="sesong"><h4>Nå i ${MÅNEDER[måned - 1]}</h4>${sesong}</div>` : ""}`
			: `<p class="muted arter-ukjent">Arter ikke registrert – verken kommunens fiskekart eller fiskefunn i GBIF har opplysninger om dette vannet.</p>`
	}</section>`;
	const info = `
		${arter}
		${s.forbud ? "" : status}
		${v.beskrivelse ? `<p>${esc(v.beskrivelse)}</p>` : ""}
		<dl>
			${v.adkomst ? `<dt>Parkering og adkomst</dt><dd>${esc(v.adkomst)}<br><small class="muted">Fra kommunens fiskekart – kan være utdatert.</small></dd>` : ""}
			${areal ? `<dt>Areal</dt><dd>${areal}</dd>` : ""}
		</dl>
		${veiValgHtml(v)}
		<div class="actions">
			<a href="${gmaps}" target="_blank" rel="noopener">Veibeskrivelse</a>
			<a href="${esc(se3d)}" class="secondary" data-se-3d>Se i 3D</a>
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
			<a href="${KILDER.fiskekart}" target="_blank" rel="noopener" class="secondary">Kommunens fiskekart</a>
		</div>`;

	$("#sheet-content").innerHTML = `
		${s.forbud ? status : ""}
		<h2>${esc(v.navn)}</h2>
		${s.forbud ? "" : fisketidKortHtml(v)}
		${s.forbud ? "" : `<button type="button" class="knapp-stor logg-hurtig" data-ny="fangst">+ Logg fangst</button>`}
		<div class="faner" role="tablist" aria-label="Om vannet">
			<button type="button" role="tab" data-fane="info">Info &amp; fiskekort</button>
			<button type="button" role="tab" data-fane="erfaringer">Erfaringer <span class="antall" data-antall="erfaringer"></span></button>
			<button type="button" role="tab" data-fane="fangster">Fangster <span class="antall" data-antall="fangster"></span></button>
		</div>
		<div class="fane-innhold" role="tabpanel" data-panel="info">${info}</div>
		<div class="fane-innhold" role="tabpanel" data-panel="erfaringer" hidden></div>
		<div class="fane-innhold" role="tabpanel" data-panel="fangster" hidden></div>`;
	visFane(fane);
	oppdaterAntall(v);

	const sheet = $("#sheet");
	sheet.hidden = false;
	sheet.scrollTop = 0;

	// Flytt kartet så vannet ikke havner bak infoboksen
	const zoom = vannZoom();
	const bred = matchMedia("(min-width: 720px)").matches;
	const offset = bred ? L.point(-200, 0) : L.point(0, sheet.offsetHeight / 2);
	map.flyTo(map.unproject(map.project([v.lat, v.lng], zoom).add(offset), zoom), zoom, { duration: 0.6 });

	history.replaceState(null, "", `#vann-${v.id}`);
}

function lukkVann() {
	if ($("#sheet").hidden) return;
	$("#sheet").hidden = true;
	åpentVann = null;
	arkBilder.frigi();
	const forrige = valgtId;
	valgtId = null;
	oppfrisk(forrige);
	avvelgTur();
	history.replaceState(null, "", location.pathname);
}

// ---------- Regler & fiskekort ----------
function visRegler(info) {
	const lagring = { opfs: "lagret i nettleseren (OPFS)", "opfs-sahpool": "lagret i nettleseren (OPFS)", minne: "ikke lagret – hentes på nytt ved hvert besøk" };
	$("#regler-content").innerHTML = `
		<ul class="regler">
			<li><h3>👧 Barn og unge</h3>
				<p>Barn under 16 år fisker gratis med stang og håndsnøre i innlandsvann fra 1. januar til 20. august
				(gjelder ikke lakse- og sjøørretførende vassdrag). <a href="${KILDER.njff}" target="_blank" rel="noopener">Kilde: NJFF</a></p></li>
			<li><h3>🎫 De 4 fiskekortsonene</h3>
				<p><strong>Vest-Karmøy</strong> (bl.a. Vipps 629636), <strong>Øst-Karmøy</strong>, <strong>Avaldsnes</strong>,
				samt <strong>Fastlandssiden og Fosen</strong>.</p>
				<p>Utsalgssteder lokalt er bl.a. MX Sport Kopervik, Basen Redskaper AS og Salar Sportsfiske.
				<a href="${KILDER.fritidsfiske}" target="_blank" rel="noopener">Kilde: Karmøy kommune</a></p>
				${Object.entries(KJØPESTEDER)
					.map(([sone, steder]) => `<h4>${esc(sone === "Fastlandet/Fosen" ? "Fastlandssiden og Fosen" : sone)}</h4>${grunneierlagHtml(sone)}<ul class="salg-liste">${steder.map(kjøpestedHtml).join("")}</ul>`)
					.join("")}
				<p class="muted">Fiskekortsalget drives av grunneierlagene, ikke kommunen, og fiskeretten i vannene utenfor fiskekortsonene tilhører grunneierne. Spør om pris i butikkene eller se prisen i Vipps (Vest-Karmøy).</p>
				<p class="pins-forklaring"><span class="pin pin-fiskekort"></span> Grønne vann på kartet er godkjente fiskevann.</p></li>
			<li class="regel-advarsel"><h3>🦠 Smittevern (vasspest)</h3>
				<p>Tørk eller desinfiser alltid vadere, håv og sluker før du flytter deg til et nytt vann på Karmøy,
				og fisk <strong>aldri</strong> i vann merket med rødt forbud.
				<a href="${KILDER.fiskekart}" target="_blank" rel="noopener">Kilde: Tur- og fiskekart for Karmøy (PDF)</a></p>
				<p class="pins-forklaring"><span class="pin pin-forbud">!</span> Røde vann har fiskeforbud.</p></li>
			<li><h3>🌊 Sjøfiske fra land</h3>
				${sjøReglerHtml()}
				<p class="pins-forklaring"><span class="pin pin-sjo"></span> Kommunens sjøfiskeplasser slås på under Tegnforklaring («Sjøfiske fra land»).</p></li>
			<li><h3>🐟 Laks og sjøørret</h3>
				<p>Fiske etter anadrom fisk i elver/vassdrag krever statlig fiskeravgift (for personer over 18 år) i tillegg til eget fiskekort.</p></li>
			<li><h3>🏡 Andre vann</h3>
				<p class="pins-forklaring"><span class="pin pin-ukjent"></span> Gule/grå vann er ikke med i fiskekartet. Fiskeretten tilhører grunneier – spør om lov før du fisker.</p></li>
		</ul>
		<div class="actions"><button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder og lisenser</button></div>
		<p class="kilde">Vann og kartdata: OpenStreetMap-bidragsytere (ODbL) og Kartverket. Fiskevann-data er ${lagring[info?.lagring] ?? "ikke lastet"}.
		Sjekk alltid kommunens fiskekart før du drar – reglene kan endre seg.</p>`;
}

function åpnePanel(sel) {
	const el = $(sel);
	el.hidden = false;
	el.scrollTop = 0;
	$(`[aria-controls="${sel.slice(1)}"]`)?.setAttribute("aria-expanded", "true");
}
function lukkPanel(sel) {
	$(sel).hidden = true;
	$(`[aria-controls="${sel.slice(1)}"]`)?.setAttribute("aria-expanded", "false");
}
function veksle(sel) {
	if ($(sel).hidden) {
		lukkAlt();
		åpnePanel(sel);
		if (sel === "#logg") visMinLogg();
		if (sel === "#fisketider") visFisketider();
		if (sel === "#regler") history.replaceState(null, "", "#regler");
	} else {
		lukkPanel(sel);
		if (sel === "#regler") history.replaceState(null, "", location.pathname);
	}
}
function lukkAlt() {
	lukkVann();
	lukkPanel("#regler");
	lukkPanel("#fisketider");
	lukkPanel("#legend");
	lukkPanel("#logg");
	lukkPanel("#kilder");
	if (location.hash === "#regler") history.replaceState(null, "", location.pathname);
}

$("#nav-fisketider").addEventListener("click", () => veksle("#fisketider"));
$("#nav-regler").addEventListener("click", () => veksle("#regler"));
$("#nav-legend").addEventListener("click", () => veksle("#legend"));
$("#nav-logg").addEventListener("click", () => veksle("#logg"));
// «© Kilder» ligger i knapperaden i vann-infoboksen og nederst i «Regler & kort»
document.addEventListener("click", (e) => e.target.closest("[data-vis-kilder]") && veksle("#kilder"));
// «Gode tider i dag» i infoboksen åpner Fisketider
document.addEventListener("click", (e) => e.target.closest("[data-vis-fisketider]") && veksle("#fisketider"));
// «Se i 3D» henter flyfoto og høydedata fra nettet (Esri tillater ikke lagring), så den åpnes bare med nett
document.addEventListener("click", (e) => {
	if (!e.target.closest("[data-se-3d]") || navigator.onLine) return;
	e.preventDefault();
	toast("«Se i 3D» krever nett. Det vanlige kartet virker uten nett.");
});

// Fangstlogg: faner, «+ Logg fangst», «+ Ny erfaring», backup
kobleListe($("#sheet-content"));
kobleListe($("#logg-content"));
document.addEventListener("click", (e) => {
	const fane = e.target.closest("#sheet-content [data-fane]");
	if (fane) return visFane(fane.dataset.fane);
	const ny = e.target.closest("[data-ny]");
	if (ny) {
		const vann = ny.closest("#sheet") ? åpentVann : null;
		return ny.dataset.ny === "fangst" ? åpneFangstSkjema(vann) : åpneErfaringSkjema(vann);
	}
	if (e.target.closest("[data-merk-sone]") && åpentVann) return åpneSoneSkjema(åpentVann);
	if (e.target.closest("[data-fjern-sone]") && åpentVann) return fjernEgenSone(åpentVann);
	if (e.target.closest("[data-eksporter]")) {
		const knapp = e.target.closest("[data-eksporter]");
		knapp.disabled = true;
		eksporterBackup()
			.catch((err) => toast(`Backup feilet: ${err.message}`, 8000))
			.finally(() => (knapp.disabled = false));
	}
});
document.addEventListener("change", (e) => {
	if (!e.target.matches("[data-importer]") || !e.target.files[0]) return;
	importerBackup(e.target.files[0]).catch((err) => toast(`Gjenoppretting feilet: ${err.message}`, 8000));
	e.target.value = "";
});

function åpneSoneSkjema(v) {
	$("#skjema-innhold").innerHTML = `<form class="skjema" novalidate>
		<h2>Merk ${esc(v.navn)} som del av fiskekortsone</h2>
		<p class="muted">Bruk dette når du vet at vannet har samme regler som en fiskekortsone, f.eks. fordi grunneierlaget har bekreftet det.
		Merkingen lagres bare på denne enheten og vises som «din egen merking», ikke som bekreftet av kommunen.</p>
		<label class="felt">Sone
			<select name="sone" required>
				<option value="">Velg sone …</option>
				${SONER.map((s) => `<option value="${esc(s)}">${esc(soneNavn(s))}</option>`).join("")}
			</select>
		</label>
		<label class="felt">Hvor har du det fra? (valgfritt)
			<input name="kilde" maxlength="200" placeholder="f.eks. Avklart med Vest-Karmøy grunneierlag, mai 2026">
		</label>
		<p class="skjema-feil" role="alert" hidden></p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">Lagre merking</button></div>
	</form>`;
	$("#skjema").showModal();
	const form = $("#skjema form");
	$("[data-avbryt]", form).addEventListener("click", () => $("#skjema").close());
	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		if (!form.sone.value) {
			$(".skjema-feil", form).textContent = "Velg en sone.";
			$(".skjema-feil", form).hidden = false;
			return;
		}
		await run("INSERT OR REPLACE INTO egne_soner (vann_id, sone, kilde) VALUES (?, ?, ?)", [v.id, form.sone.value, form.kilde.value.trim() || null]);
		await merkEndret();
		$("#skjema").close();
		await egneSonerEndret(v);
		toast(`${v.navn} er merket som del av ${soneNavn(form.sone.value)} (din egen merking).`);
	});
}

async function fjernEgenSone(v) {
	if (!confirm(`Fjerne din merking av ${v.navn}?`)) return;
	await run("DELETE FROM egne_soner WHERE vann_id = ?", [v.id]);
	await merkEndret();
	await egneSonerEndret(v);
	toast("Merkingen er fjernet.");
}

async function egneSonerEndret(v) {
	await lastEgneSoner();
	oppfrisk(v.id);
	visTegnforklaring(alleVann);
	if (åpentVann?.id === v.id) åpneVann(v);
}

/** Kalles når fangster/erfaringer er endret: oppdater det som vises. */
async function påEndring({ fane } = {}) {
	// Sonemerkinger kan ha endret seg (gjenoppretting fra backup)
	const før = egne;
	const fisketFør = fisket;
	await lastEgneSoner();
	await lastFisket();
	for (const id of new Set([...før.keys(), ...egne.keys(), ...fisketFør, ...fisket])) oppfrisk(id);
	visTegnforklaring(alleVann);
	if (åpentVann && !$("#sheet").hidden) {
		const aktiv = fane ?? $("#sheet-content [aria-selected=true]")?.dataset.fane ?? "info";
		await visFane(aktiv);
		await oppdaterAntall(åpentVann);
	}
	if (!$("#logg").hidden) await visMinLogg();
	await tegnFangstpunkt();
}
document.querySelectorAll("[data-lukk]").forEach((b) => b.addEventListener("click", lukkAlt));
document.addEventListener("keydown", (e) => e.key === "Escape" && !$("#skjema").open && lukkAlt());
document.addEventListener("click", async (e) => {
	const knapp = e.target.closest("[data-kopier]");
	if (!knapp) return;
	try {
		await navigator.clipboard.writeText(knapp.dataset.kopier);
		toast(`Kopierte ${knapp.dataset.kopier} – lim inn i Vipps.`);
	} catch {
		toast(`Vipps-nummer: ${knapp.dataset.kopier}`);
	}
});

// ---------- Min posisjon ----------
$("#locate").addEventListener("click", () => {
	if (!("geolocation" in navigator)) return toast("Nettleseren støtter ikke posisjon.");
	const btn = $("#locate");
	btn.classList.add("busy");
	navigator.geolocation.getCurrentPosition(
		(pos) => {
			btn.classList.remove("busy");
			const ll = [pos.coords.latitude, pos.coords.longitude];
			if (userMarker) userMarker.setLatLng(ll);
			else
				userMarker = L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 })
					.addTo(map)
					.bindTooltip("Du er her");
			map.flyTo(ll, Math.max(map.getZoom(), 13));
		},
		(err) => {
			btn.classList.remove("busy");
			toast(err.code === err.PERMISSION_DENIED ? "Du har ikke gitt tilgang til posisjon." : "Fant ikke posisjonen din.");
		},
		{ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
	);
});

// ---------- Oppstart ----------
function tilVann(r) {
	return {
		...r,
		arter: r.arter ? r.arter.split(",").map((a) => a.trim()).filter(Boolean) : [],
		salg: r.salg ? JSON.parse(r.salg) : null,
		arter_gbif: r.arter_gbif ? JSON.parse(r.arter_gbif) : null,
		geometri: r.geometri ? JSON.parse(r.geometri) : null,
	};
}

async function init() {
	initMap();
	visRegler(null);
	if (location.hash === "#regler") åpnePanel("#regler");

	let info, vann;
	try {
		info = await klar;
	} catch (e) {
		toast(`Databasen kunne ikke starte: ${e.message}`, 8000);
		return;
	}
	try {
		vann = (await query("SELECT * FROM ferskvann ORDER BY areal_m2")).map(tilVann);
	} catch {
		vann = []; // ingen vann-data ennå (f.eks. første besøk uten nett) – loggen virker likevel
	}
	window.__dbInfo = info; // for feilsøking
	if (info.frakoblet) toast("Du er frakoblet – viser lagrede data.");
	if (info.tregtNett) toast("Tregt nett – viser lagrede vann. Nye vann-data sjekkes neste gang.");
	if (!vann.length) toast(info.frakoblet ? "Ingen vann lastet ennå – koble til nett én gang." : "Ingen vann er lastet inn ennå.", 6000);
	if (info.lagring === "minne") console.warn("OPFS er ikke tilgjengelig; data lagres ikke lokalt.");

	// Minste vann sist, så de ligger øverst og kan klikkes
	alleVann = vann;
	await lastEgneSoner().catch(() => {});
	await lastFisket().catch(() => {});
	leggTilVann(vann.reverse());
	$("#vis-fisket").checked = visFisket;
	$("#vis-fisket").addEventListener("change", (e) => {
		visFisket = e.target.checked;
		try {
			localStorage.setItem(FISKET_NØKKEL, visFisket ? "1" : "0");
		} catch {
			/* privat modus */
		}
		for (const id of fisket) oppfrisk(id);
	});
	visTegnforklaring(vann);
	visRegler(info);
	// Sjøplassene er med i loggen (navn, «gå til») også når tillegget er av i kartet
	sjøPlasser = await lastSjøplasser();
	const åpne = (v, fane) => (v.sjø ? åpneSjø(v, fane) : åpneVann(v, fane));
	initLogg({ map, vann: new Map([...vann, ...sjøPlasser].map((v) => [v.id, v])), åpneVann: åpne, toast, lagring: info.lagring, påEndring, visSjø: () => visSjø });
	oppdaterBackupVarsel();

	await tegnSjø();
	// Fra 3D («tilbake» fra en tursti): vis turstiene og åpne stien
	const tur = location.hash.match(/^#tur-(\d+)$/);
	if (tur && !visTurer) {
		visTurer = true;
		lagreVisTurer(true);
	}
	await tegnTurer();
	if (tur && turData?.deler[Number(tur[1])]) åpneTur(Number(tur[1]));
	visTegnforklaring(vann);
	const m = location.hash.match(/^#vann-([a-z0-9-]+)$/);
	if (m && lag.has(m[1])) åpneVann(lag.get(m[1]).vann);
	const sjø = location.hash.match(/^#(sjo-\d+)$/);
	if (sjø) {
		const p = (await lastSjøplasser()).find((x) => x.id === sjø[1]);
		if (p) åpneSjø(p);
	}
}

init();

// ---------- Versjon ----------
// public/versjon.json skrives av scripts/versjon.mjs ved hver publisering.
async function visVersjon() {
	try {
		const v = await (await fetch("/versjon.json", { cache: "no-cache" })).json();
		const dato = (iso, opt = {}) => new Date(iso).toLocaleDateString("nb", { day: "2-digit", month: "2-digit", year: "numeric", ...opt });
		$("#versjon").textContent = `v${v.versjon} · oppdatert ${dato(v.oppdatert)}`;
		$("#versjon").title = `Appen ble sist oppdatert ${new Date(v.oppdatert).toLocaleString("nb")}`;
		$("#versjon-detaljer").textContent =
			`Appversjon ${v.versjon}${v.commit ? ` (${v.commit})` : ""}, oppdatert ${new Date(v.oppdatert).toLocaleString("nb", { dateStyle: "long", timeStyle: "short" })}.` +
			(v.vanndata ? ` Vann- og artsdata hentet ${dato(v.vanndata, { month: "long", day: "numeric" })}.` : "");
	} catch {
		/* ingen versjonsfil (lokal utvikling uten npm run dev) */
	}
}
visVersjon();

// Tittelen tar plass på små skjermer: vis den når appen åpnes, og la den gli bort etter 4 sekunder.
// Versjonen står også under «© Kilder».
setTimeout(() => $(".title-pill").classList.add("skjult"), 4000);

// ---------- PWA ----------
if ("serviceWorker" in navigator) {
	window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
	// Ny versjon av appen har tatt over: last siden på nytt én gang, så gamle og nye
	// filer ikke blandes. Ikke mens et skjema er åpent – da kan man miste det man skrev.
	const haddeKontroller = !!navigator.serviceWorker.controller;
	let lastetPåNytt = false;
	navigator.serviceWorker.addEventListener("controllerchange", () => {
		if (!haddeKontroller || lastetPåNytt) return;
		if (document.querySelector("#skjema")?.open) return toast("Appen er oppdatert – last siden på nytt når du er ferdig.", 8000);
		lastetPåNytt = true;
		location.reload();
	});
}
