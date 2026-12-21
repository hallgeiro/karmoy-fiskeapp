// Karmøy Fiskevann – kart over ferskvann (Leaflet + Kartverket topo).
// Alt kjører i nettleseren: data ligger i SQLite i OPFS (se db-worker.js).
import { hindreSidezoom } from "/sidezoom.js";
import { klar, query, run } from "/db.js";
import { bildeGruppe } from "/bilder.js";
import { KARMØY_OMRÅDE, STATUS, esc, visDato } from "/felles.js";
import { KART_STARTUTSNITT, SONER } from "/kommune.js";
import { ESRI_FLYFOTO_URL } from "/nokler.js";
import { hentOverføring, lesKode, sendOverføring, slettOverføring } from "/overforing.js";
import { finnRingSteder, RINGER_HTML, RINGER_TID, RINGER_VENT, ringerAv, VAK_VALG, vakPause } from "/ringer.js";
import { måkePause, slippMåke } from "/sjopynt.js";
import { KARTVERKET_TOPO_URL } from "/vannkart.js";
import { RUTE_FARGE, RUTE_KANT, gangtidTekst, lesStartsted, ruteOverskrift, ruteTekst, stykkeLinje } from "/rute.js";
import { lagVeivalg } from "/veivalg.js";
import { gåturTekst, gåturTilAdresse, lagGåtur } from "/gatur.js";
import { visFisketider } from "/fisketider.js";
import { arterVedPlassen, lastSjøplasser, sjøArterHtml } from "/sjofiske.js";
import { erEier, fellesNåHtml, hentFellesTurer, hentNå, meldRetting, meldTur, meldVarsel, oppdaterToppliste, rettingerHtml, slettDeltTur, startDeling, tell, topplisteMeg } from "/deling.js";
import { reglerHtml } from "/regler.js";
import { eksporterBackup, importerBackup, lagBackup } from "/backup.js";
import { artListeHtml, artMenyTittel, artSammendrag, artTelling, filterStatusHtml, lagreSett, lesSett, statusRader, tegnforklaringHtml, toppValgHtml } from "/tegnforklaring.js";
import { sjøArkHtml, soneNavn, vannArkHtml } from "/infoboks.js";
import { hentTidevann, tidevannHtml } from "/tidevann.js";
import { stedVed } from "/stedsnavn.js";
import { TOPP_MIN_ZOOM, lagreVisTopper, lastTopper, toppInfoHtml, toppTekst, visTopperValgt } from "/topper.js";
import { TUR_FARGE, TUR_KANT, forslagFakta, lastTurer, lastTurforslag, punkterFor, ruteDeler, ruteNr, turInfoHtml, turKildeHtml, turlisteHtml, turNavn } from "/turer.js";
import {
	antallFor, erfaringerHtml, fangsterHtml, initLogg, kobleListe, merkEndret, oppdaterBackupVarsel,
	tegnFangstpunkt, visMinLogg, åpneErfaringSkjema, åpneFangstSkjema,
} from "/logg.js";

const $ = (sel) => document.querySelector(sel);

// Leaflet-polygoner trenger ekte farger, ikke CSS-variabler
const cssFarge = (v) => getComputedStyle(document.documentElement).getPropertyValue(v.slice(4, -1)).trim();

const KARMOY_BOUNDS = KART_STARTUTSNITT;

let map;
const lag = new Map(); // id → { vann, marker, flate }
let valgtId = null;
let userMarker = null;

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

hindreSidezoom();

// ---------- Veien til vannet (flyten i veivalg.js, rutene i rute.js) ----------
let ruteLag = null;
let ruteVannId = null;

/** Kartets vei: meldinger som toast, ruta som linjer i Leaflet og teksten i ruteboksen. */
const vei = lagVeivalg({
	melding: (tekst, ms) => (tekst ? toast(tekst, ms) : skjulToast()),
	tegn: tegnRute,
	skjul: () => {
		ruteLag?.remove();
		ruteLag = null;
		ruteVannId = null;
		$("#rute-boks").hidden = true;
	},
	førStartvalg: () => lukkVann(),
});

/**
 * Knappene «Vis veien hit» i infoboksen: fra posisjonen din, sist valgte sted eller et sted i kartet.
 * Tekstene er korte så alle (inntil fire) får plass på én linje på mobil (eieren 2026-12-21); den
 * fulle teksten står i `aria-label` og `title`.
 */
function veiValgHtml(v) {
	const sist = lesStartsted();
	return `<section class="vei-valg" aria-label="Vis veien hit">
		<h3>Vis veien hit</h3>
		<div class="vei-knapper">
			<button type="button" data-vei-fra="posisjon" aria-label="Fra min posisjon" title="Fra min posisjon">Fra meg</button>
			${sist ? `<button type="button" data-vei-fra="sist" aria-label="Fra sist valgte sted" title="Fra sist valgte sted">Fra sist</button>` : ""}
			<button type="button" data-vei-fra="kart" aria-label="Velg sted i kartet" title="Velg sted i kartet">Velg i kart</button>
			${ruteVannId === v.id ? `<button type="button" class="sekundær" data-vei-skjul aria-label="Skjul veien" title="Skjul veien">Skjul</button>` : ""}
		</div>
		<p class="muted">Kjørerute fra Esri. Startstedet sendes til Esri for å regne ut veien.</p>
	</section>`;
}

/**
 * Tegner rutevalget som vises i kartet og viser teksten i ruteboksen. Infoboksen lukkes så veien
 * synes; ruta og gangtiden står i en fast boks til veien skjules (eieren 2026-12-18).
 */
function tegnRute() {
	const { rute, fra, vann: v } = vei;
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
	if (ruteVannId === v.id && vei.fra) {
		søk.set("fra", `${vei.fra.lng},${vei.fra.lat}`);
		søk.set("rute", String(vei.nr));
		if (fly) søk.set("fly", "1");
	}
	return `/3d.html?${søk}`;
}

/** Ruteboksen: side og samlet tid, detaljene med gangtid, «Annen rute» når det finnes flere, «Fly veien i 3D» og «Skjul». */
function visRuteBoks() {
	const { rute, valg, nr, vann } = vei;
	const boks = $("#rute-boks");
	const annen = valg.length > 1 ? `<button type="button" data-rute-annen>Annen rute (${nr + 1} av ${valg.length})</button>` : "";
	boks.innerHTML = `<p class="rute-tittel"><strong>${esc(vann.navn)}</strong> · ${esc(ruteOverskrift(rute))}</p>
		<p class="rute-detalj">${esc(ruteTekst(rute))}</p>
		<div class="vei-knapper">${annen}<a href="${esc(lenke3d(vann, { fly: true }))}" data-se-3d data-rute-3d>Fly veien i 3D</a><button type="button" data-rute-skjul>Skjul veien</button></div>`;
	boks.hidden = false;
}

document.addEventListener("click", (e) => {
	const fra = e.target.closest("#sheet-content [data-vei-fra]");
	if (fra && åpentVann) return vei.fraKilde(fra.dataset.veiFra, åpentVann);
	if (e.target.closest("#sheet-content [data-vei-skjul]")) {
		vei.skjul();
		if (åpentVann) åpneVann(åpentVann);
	}
	if (e.target.closest("#rute-boks [data-rute-annen]")) vei.annen();
	if (e.target.closest("#rute-boks [data-rute-skjul]")) vei.skjul();
});

// ---------- Kart ----------
const KARTLAG_NØKKEL = "kartlag";
function initMap() {
	map = L.map("map", { zoomControl: true, attributionControl: false, maxBounds: KARMØY_OMRÅDE.map(([lng, lat]) => [lat, lng]), minZoom: 9 }).fitBounds(KARMOY_BOUNDS);

	// Kartverkets topografiske kart (CC BY 4.0), mellomlagret via vår Worker (worker/fliser.js).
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
	map.on("click", (e) => vei.trykk(e.latlng) || gåturTrykk(e.latlng) || lukkAlt());
	map.on("zoomend", visTopperEtterZoom);
}

// ---------- Brukerens egne sonemerkinger ----------
// Lagret lokalt i tabellen egne_soner. Gjelder bare vann uten status fra kommunen
// (ukjent_grunneier), og vises tydelig som «din egen merking».
let egne = new Map(); // vann_id → { sone, kilde, opprettet }
let alleVann = [];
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
			// Under en gåtur er et trykk på vannet et sted å gå innom
			if (gåtur.aktiv) return leggTilGåtur({ lng: v.lng, lat: v.lat, navn: v.navn, id: v.id, vann: true });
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
// «Ferskvannsfiske» viser eller skjuler alle vannene (på som standard). Statusradene under skjuler
// en kategori vann; artene viser bare vann med valgt art (ingen valgt = alle).
// Valgene huskes på enheten (localStorage) og berører ikke databasen eller backupen.
const FILTER_NØKKEL = "fiskevann-skjulte";
const ART_NØKKEL = "fiskevann-arter";
const FERSK_NØKKEL = "vis-ferskvann";
let visFersk = true;
try {
	visFersk = localStorage.getItem(FERSK_NØKKEL) !== "0";
} catch {
	/* privat modus */
}

/** Slår ferskvannsfiske av eller på og husker valget. */
function settVisFersk(på) {
	visFersk = på;
	try {
		localStorage.setItem(FERSK_NØKKEL, på ? "1" : "0");
	} catch {
		/* valget gjelder da bare til siden lastes på nytt */
	}
}

/** Hvilken rad i tegnforklaringen et vann hører til. */
function kategori(v) {
	if (STATUS[v.status].forbud) return "forbud";
	if (v.status === "fiskekort") return "fiskekort";
	return egenSone(v) ? "egen" : "ukjent";
}

const skjulte = lesSett(FILTER_NØKKEL);
const valgteArter = lesSett(ART_NØKKEL);

/**
 * Artene som filtrerer kartet nå: de valgte som står i artsmenyen. Sjøartene står der bare når
 * «Sjøfiske fra land» er på og ferskvannsartene bare når «Ferskvannsfiske» er på, så en lagret
 * art fra et valg som er av, ikke skjuler stedene i det andre.
 */
let aktiveArter = new Set();

const erSynlig = (v) => visFersk && !skjulte.has(kategori(v)) && (!aktiveArter.size || v.arter.some((a) => aktiveArter.has(a)));
const erSjøSynlig = (p) => !aktiveArter.size || arterVedPlassen(p).some((a) => aktiveArter.has(a));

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

/** Vis eller skjul sjøplassene etter artene. Returnerer antall synlige plasser. */
function brukSjøFilter() {
	let synlige = 0;
	for (const { plass, marker } of sjøMarkører) {
		const vis = erSjøSynlig(plass);
		if (vis) synlige++;
		if (!sjøLag || sjøLag.hasLayer(marker) === vis) continue;
		if (vis) sjøLag.addLayer(marker);
		else sjøLag.removeLayer(marker);
	}
	return synlige;
}

function visTegnforklaring(vann) {
	const antall = {};
	for (const v of vann) antall[kategori(v)] = (antall[kategori(v)] ?? 0) + 1;
	const rader = statusRader(egne.size > 0);
	$("#legend-list").innerHTML = tegnforklaringHtml({ rader, antall, skjulte, visFersk, antallFersk: vann.length, visSjø, antallSjø: sjøPlasser.length });
	$("#turliste-valg").innerHTML = toppValgHtml(visTopper, topper.length);
	// Menyen (<details>) ligger i index.html og beholder åpen/lukket mens innholdet tegnes på nytt
	const ferskArter = visFersk ? artTelling(vann) : [];
	const sjøArter = visSjø ? artTelling(sjøPlasser.map((p) => ({ arter: arterVedPlassen(p) }))) : [];
	const iMenyen = new Set([...ferskArter, ...sjøArter].map(([a]) => a));
	aktiveArter = new Set([...valgteArter].filter((a) => iMenyen.has(a)));
	$("#art-liste").innerHTML = artListeHtml(ferskArter, aktiveArter, sjøArter);
	$("#art-meny-tittel").textContent = artMenyTittel(visFersk, visSjø);
	$("#art-sammendrag").textContent = artSammendrag(aktiveArter);

	// Statusradene teller bare som filter når ferskvannsfiske er på (ellers vises de ikke)
	const noeSkjult = (visFersk && rader.some((r) => skjulte.has(r.id))) || aktiveArter.size > 0;
	const synlige = brukFilter();
	const sjø = visSjø && sjøMarkører.length ? { synlige: brukSjøFilter(), totalt: sjøMarkører.length } : null;
	$("#filter-status").innerHTML = noeSkjult && (visFersk || sjø) ? filterStatusHtml(synlige, vann.length, aktiveArter.size > 0, sjø, visFersk) : "";
	$("#fiske-knapp").classList.toggle("har-filter", noeSkjult);
}

$("#legend").addEventListener("click", (e) => {
	if (e.target.closest("[data-sjo]")) return veksleSjø();
	if (e.target.closest("[data-fersk]")) {
		settVisFersk(!visFersk);
		return visTegnforklaring(alleVann);
	}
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

// ---------- Turer: turlista, Kartverkets ruter og dine egne (se turer.js) ----------
// Kartet viser ingen turer før du velger en i turlista (eieren 2026-12-21); da tegnes bare den.
let turData = null;
let turforslag = null;
let turLag = null;
/** Den åpne turen: { del, nr } for en rute fra Kartverket, { egen: id } for din egen, { forslag: id }, eller null. */
let valgtTur = null;
/** Radene i egne_turer, med `punkter` og `linje` lest fra JSON. */
let egneTurer = [];
/** Godkjente turer fra brukerne (deling.js); tom uten nett. */
let fellesTurer = [];
/** Id-ene til egne turer du har sendt inn, så knappen ikke tilbys igjen (bare på denne enheten). */
const DELTE_TURER = "delteTurer";
const delteTurer = () => {
	try {
		return JSON.parse(localStorage.getItem(DELTE_TURER)) ?? [];
	} catch {
		return [];
	}
};
/** Egne turer som er delt med alle fra eierens enhet (godkjent med en gang), så de ikke sendes igjen. */
const EIER_DELTE_TURER = "eierDelteTurer";
const eierDelteTurer = () => {
	try {
		return JSON.parse(localStorage.getItem(EIER_DELTE_TURER)) ?? [];
	} catch {
		return [];
	}
};
/** Turer eieren har slettet hos seg, som skal fjernes for alle når det er nett: [{ navn, linje }]. */
const EIER_SLETTEDE_TURER = "eierSlettedeTurer";
const eierSlettedeTurer = () => {
	try {
		return JSON.parse(localStorage.getItem(EIER_SLETTEDE_TURER)) ?? [];
	} catch {
		return [];
	}
};
const TUR_BREDDE = 5;
/** Korte turer zoomes ikke lenger inn enn dette (Kartverkets kart blir uskarpt over zoom 17). */
const TUR_MAKS_ZOOM = 16;
/** Infoboksen for en tur er lav på mobil, så turen synes over den (se .sheet-tur i style.css). */
const SHEET_TUR = "sheet-tur";

/**
 * Stedsnavnene punktene i en egen tur er oppkalt etter («sør for Strigvatnet»), som etiketter der
 * stedene ligger. Kartet viser ikke alle navnene selv (eieren 2026-12-21). Hvert navn vises én gang.
 */
function stedEtiketter(punkter) {
	// Et punkt med navnet ditt får etiketten på selve punktet
	const steder = new Map(punkter.filter((p) => p.sted || p.egetNavn).map((p) => (p.egetNavn ? [p.navn, p] : [p.sted.navn, p.sted])));
	return [...steder.values()].map((s) =>
		L.marker([s.lat, s.lng], { icon: L.divIcon({ className: s.egetNavn ? "sted-etikett ved-punkt" : "sted-etikett", html: `<span>${esc(s.navn)}</span>`, iconSize: [0, 0] }), interactive: false, keyboard: false, zIndexOffset: 2900 }),
	);
}

/**
 * Tegner linjene ([lng, lat]) til den valgte turen; uten linjer er kartet fritt for turer. Med
 * `punkter` (en egen tur) vises også stedsnavnene punktene er oppkalt etter.
 */
function tegnTur(linjer, punkter = []) {
	turLag?.remove();
	turLag = null;
	if (!linjer?.length) return;
	const ll = linjer.map((l) => l.map(([lng, lat]) => [lat, lng]));
	// Alle kantene først, så fargen: ellers dekker kanten til neste bit enden av forrige (stiplet)
	turLag = L.layerGroup([
		...ll.map((l) => L.polyline(l, { color: TUR_KANT, weight: TUR_BREDDE + 4, opacity: 0.9, interactive: false })),
		...ll.map((l) => L.polyline(l, { color: TUR_FARGE, weight: TUR_BREDDE, interactive: false })),
		...stedEtiketter(punkter),
	]).addTo(map);
}

/** Tar bort turen fra kartet når den ikke lenger er åpen. */
function avvelgTur() {
	$("#sheet").classList.remove(SHEET_TUR);
	if (valgtTur === null) return;
	valgtTur = null;
	tegnTur(null);
}

async function lastEgneTurer() {
	const rader = await query("SELECT * FROM egne_turer ORDER BY navn COLLATE NOCASE").catch(() => []);
	egneTurer = rader.map((r) => ({ ...r, punkter: JSON.parse(r.punkter), linje: JSON.parse(r.linje) }));
	await lastEgneSteder();
}

/** Fyller turlista: dine egne turer og Kartverkets navngitte ruter. */
async function visTurliste() {
	turData ??= await lastTurer();
	turforslag ??= await lastTurforslag();
	await lastEgneTurer();
	$("#turliste-content").innerHTML = turlisteHtml(turData, egneTurer, turforslag, andresTurer());
	// Turene fra brukerne kommer fra nettet; lista tegnes på nytt når de er hentet
	const nye = await hentFellesTurer();
	if (JSON.stringify(nye) === JSON.stringify(fellesTurer)) return;
	fellesTurer = nye;
	$("#turliste-content").innerHTML = turlisteHtml(turData, egneTurer, turforslag, andresTurer());
}

/** Delte turer uten dem du har på enheten selv (samme navn og linje), så de ikke står to ganger. */
function andresTurer() {
	const egne = new Set(egneTurer.map((t) => `${t.navn}|${t.linje.length}`));
	return fellesTurer.filter((t) => !egne.has(`${t.navn}|${t.linje.length}`));
}

/**
 * På eierens enhet deles alle egne turer med alle (eieren 2026-12-21: «turer som jeg lager … tas med
 * for alle»). Kjøres ved oppstart og når en tur lagres; turer som er delt, sendes ikke igjen.
 */
async function delEiersTurer() {
	if (!erEier() || !navigator.onLine) return;
	// Slettede først, så en rettet tur med samme navn ikke blir stående to ganger
	for (const t of eierSlettedeTurer()) {
		if (!(await slettDeltTur(t))) return;
		localStorage.setItem(EIER_SLETTEDE_TURER, JSON.stringify(eierSlettedeTurer().filter((x) => JSON.stringify(x) !== JSON.stringify(t))));
	}
	await lastEgneTurer();
	const delte = new Set(eierDelteTurer());
	for (const t of egneTurer.filter((x) => !delte.has(x.id))) {
		const svar = await meldTur(t);
		if (svar.status !== "godkjent") return;
		delte.add(t.id);
		localStorage.setItem(EIER_DELTE_TURER, JSON.stringify([...delte]));
	}
}

/** Klargjør infoboksen for en tur: lukker vann, topper og paneler. */
function tømInfoboks() {
	avvelgTopp();
	åpentVann = null;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend", "#turliste"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = null;
	oppfrisk(forrige);
}

/** Viser infoboksen for en tur (lav på mobil) og flytter kartet så hele turen synes over eller ved siden av den. */
function visTurArk(html, punkter) {
	$("#sheet-content").innerHTML = html;
	const sheet = $("#sheet");
	sheet.classList.add(SHEET_TUR);
	sheet.hidden = false;
	sheet.scrollTop = 0;
	const bred = matchMedia("(min-width: 720px)").matches;
	// Kartet bak infoboksen og menyen nederst (menyen ligger også over kartet). offsetTop, for
	// infoboksen glir opp med transform når den åpnes.
	const under = $("#map").getBoundingClientRect().bottom - sheet.offsetTop;
	map.flyToBounds(
		L.latLngBounds(punkter.map(([lng, lat]) => [lat, lng])),
		// Infoboksen ligger til venstre på bred skjerm og nederst på mobil
		bred ? { paddingTopLeft: [460, 60], paddingBottomRight: [60, 60], maxZoom: TUR_MAKS_ZOOM, duration: 0.6 } : { paddingTopLeft: [30, 70], paddingBottomRight: [30, under + 30], maxZoom: TUR_MAKS_ZOOM, duration: 0.6 },
	);
}

/** Åpner ruta som stibit nr. `i` hører til (ruta `nr` når den er valgt i lista) fra Kartverket. */
function åpneTur(i, nr = -1) {
	const n = ruteNr(turData, i, nr);
	tømInfoboks();
	valgtTur = { del: i, nr: n };
	tell("tur", `${i}-${n}`);
	tegnTur(ruteDeler(turData, i, n).map((d) => turData.deler[d].linje));
	const punkter = punkterFor(turData, i, n);
	const midt = punkter[Math.floor(punkter.length / 2)];
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${midt[1]}&lon=${midt[0]}`;
	// Ruta står i adressen når stibiten også hører til en annen rute
	const egenRute = n >= 0 && n !== ruteNr(turData, i);
	const til3d = `/3d.html?tur=${i}${egenRute ? `&amp;rute=${n}` : ""}`;
	visTurArk(
		`<h2><span class="prikk-tur"></span>${esc(turNavn(turData, i, n))}</h2>
		${turInfoHtml(turData, i, n)}
		<div class="actions">
			<a href="${til3d}&amp;fly=1" data-se-3d>Fly turen i 3D</a>
			<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
			<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
		</div>
		${turKildeHtml(turData, norgeskart)}`,
		punkter,
	);
	history.replaceState(null, "", `#tur-${i}${egenRute ? `-${n}` : ""}`);
}

/** Åpner en egen tur (egne_turer): navnet, lengden og 3D. */
function åpneEgenTur(id) {
	const t = egneTurer.find((x) => x.id === id);
	if (!t) return;
	tømInfoboks();
	valgtTur = { egen: id };
	tegnTur([t.linje], t.punkter);
	const til3d = `/3d.html?gatur=${encodeURIComponent(gåturTilAdresse(t.punkter))}&amp;navn=${encodeURIComponent(t.navn)}`;
	const km = t.km.toLocaleString("nb", { maximumFractionDigits: 1 });
	visTurArk(
		`<h2><span class="prikk-tur prikk-egen"></span>${esc(t.navn)}</h2>
		<p class="tur-fakta">Ca. ${km} km · ${gangtidTekst(t.km)}</p>
		<p class="muted">Din egen tur${erEier() ? "" : ", lagret bare på denne enheten"}. ${t.punkter.map((p) => esc(p.navn)).join(" → ")}.</p>
		<div class="actions">
			<a href="${til3d}&amp;fly=1" data-se-3d>Fly turen i 3D</a>
			<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
			<button type="button" class="secondary" data-endre-egen-tur="${t.id}">Forleng eller endre turen</button>
			<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
		</div>
		${
			erEier()
				? `<p class="muted">${eierDelteTurer().includes(t.id) ? "Turen er delt med alle og står i turlista hos andre under «Meldt av brukere»." : "Turen deles med alle når du har nett."} Du er appens eier, så den trenger ikke godkjenning. Sletter du turen, forsvinner den for andre også.</p>`
				: delteTurer().includes(t.id)
				? `<p class="muted">Du har sendt turen til godkjenning. Den vises under «Meldt av brukere» i turlista når appens eier har godkjent den.</p>`
				: `<p class="muted del-tur-tekst">Er turen fin for andre? Du kan dele den med alle. Navnet, punktene og linja sendes; ikke start turen hjemme hos deg. Appens eier godkjenner før den vises. <button type="button" class="lenke-knapp" data-del-egen-tur="${t.id}">Del turen med alle</button></p>`
		}
		<p class="muted">Gangveien er regnet ut fra Kartverkets kart; et forslag, ikke en merket rute. <button type="button" class="lenke-knapp" data-slett-egen-tur="${t.id}">Slett turen</button></p>`,
		t.linje,
	);
	history.replaceState(null, "", location.pathname);
}

/** Åpner et turforslag: kjent tur der appen har regnet gangveien gjennom stedene (turforslag.json). */
function åpneForslag(id) {
	const t = turforslag?.turer.find((x) => x.id === id);
	if (!t) return;
	tømInfoboks();
	valgtTur = { forslag: id };
	tegnTur([t.linje], t.punkter);
	// 3D viser traseen som står i forslaget, ikke en ny utregning fra start og mål
	const til3d = `/3d.html?forslag=${encodeURIComponent(t.id)}`;
	const kilde = t.kilde.lenke ? `<a href="${esc(t.kilde.lenke)}" target="_blank" rel="noopener">${esc(t.kilde.navn)}</a>` : esc(t.kilde.navn);
	visTurArk(
		`<h2><span class="prikk-tur prikk-forslag"></span>${esc(t.navn)}</h2>
		<p class="tur-fakta">${forslagFakta(t)} · ${gangtidTekst(t.km)}</p>
		<p>${esc(t.beskrivelse)}</p>
		<div class="actions">
			<a href="${til3d}&amp;fly=1" data-se-3d>Fly turen i 3D</a>
			<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
			<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
		</div>
		<details class="tur-mer">
			<summary>Om traseen og kilden</summary>
			<p class="muted">Turen er fra ${kilde}. Sporet derfra brukes ikke. Appen har funnet ${t.punkter.map((p) => esc(p.navn)).join(" → ")} i Kartverkets stedsnavn og regnet gangveien mellom dem i Kartverkets kart, så traseen kan avvike fra den kjente turen. Høydeforskjeller er ikke med.</p>
		</details>`,
		t.linje,
	);
	history.replaceState(null, "", `#forslag-${id}`);
}

/** Åpner en tur som brukerne har meldt inn og eieren godkjent (deling.js). */
function åpneFellesTur(id) {
	const t = fellesTurer.find((x) => x.id === id);
	if (!t) return;
	tømInfoboks();
	valgtTur = { felles: id };
	tell("tur", `f${id}`);
	tegnTur([t.linje], t.punkter);
	const til3d = `/3d.html?gatur=${encodeURIComponent(gåturTilAdresse(t.punkter))}&amp;navn=${encodeURIComponent(t.navn)}`;
	const km = t.km.toLocaleString("nb", { maximumFractionDigits: 1 });
	visTurArk(
		`<h2><span class="prikk-tur prikk-felles"></span>${esc(t.navn)}</h2>
		<p class="tur-fakta">Ca. ${km} km · ${gangtidTekst(t.km)}</p>
		<div class="badge badge-meldt">Meldt av en bruker – ikke en merket sti fra Kartverket</div>
		<p class="muted">${t.punkter.map((p) => esc(p.navn)).join(" → ")}.</p>
		<div class="actions">
			<a href="${til3d}&amp;fly=1" data-se-3d>Fly turen i 3D</a>
			<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
			<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
		</div>
		<p class="muted">Laget i appen av en bruker og godkjent av appens eier ${esc(visDato(t.dato))}. Gangveien er regnet ut fra Kartverkets kart; sjekk terrenget selv.</p>`,
		t.linje,
	);
	history.replaceState(null, "", location.pathname);
}

/** Sender en egen tur til godkjenning (to trykk: først forklaring, så sending). */
async function delEgenTur(knapp) {
	const t = egneTurer.find((x) => x.id === Number(knapp.dataset.delEgenTur));
	if (!t) return;
	if (!knapp.dataset.bekreft) {
		knapp.dataset.bekreft = "1";
		knapp.textContent = "Trykk igjen for å sende";
		return;
	}
	knapp.disabled = true;
	knapp.textContent = "Sender …";
	const svar = await meldTur(t);
	toast(svar.melding);
	if (!svar.ok) {
		knapp.disabled = false;
		delete knapp.dataset.bekreft;
		knapp.textContent = "Del turen med alle";
		return;
	}
	localStorage.setItem(DELTE_TURER, JSON.stringify([...delteTurer(), t.id]));
	knapp.closest("p").textContent = "Du har sendt turen til godkjenning. Den vises under «Meldt av brukere» i turlista når appens eier har godkjent den.";
}

/** Lagrer gåturen som en egen tur med navnet `navn`, og åpner den. */
async function lagreGåtur(navn) {
	const punkter = gåtur.punkter.map(({ lng, lat, navn, id, vann, sted, egetNavn, topp }) => ({ lng, lat, navn, id, vann, sted, egetNavn, topp }));
	const verdier = [navn, JSON.stringify(punkter), JSON.stringify(gåtur.linje), gåtur.km];
	// En tur som ble åpnet med «Forleng eller endre turen», lagres over den gamle
	const endret = endrerTur?.id ?? null;
	if (endret !== null) await run("UPDATE egne_turer SET navn = ?, punkter = ?, linje = ?, km = ? WHERE id = ?", [...verdier, endret]);
	else await run("INSERT INTO egne_turer (navn, punkter, linje, km) VALUES (?, ?, ?, ?)", verdier);
	await merkEndret();
	gåtur.avslutt();
	await lastEgneTurer();
	toast(endret !== null ? "Endringene i turen er lagret." : "Turen er lagret i Turer.");
	await delEiersTurer();
	const ny = egneTurer.find((t) => t.id === endret) ?? egneTurer.reduce((a, b) => (b.id > a.id ? b : a));
	åpneEgenTur(ny.id);
}

document.addEventListener("click", async (e) => {
	if (e.target.closest("[data-vis-turliste]")) {
		lukkAlt();
		await visTurliste();
		return åpnePanel("#turliste");
	}
	const rute = e.target.closest("[data-tur-rute]");
	if (rute) return åpneTur(Number(rute.dataset.turDel ?? valgtTur?.del), Number(rute.dataset.turRute));
	const egen = e.target.closest("[data-egen-tur]");
	if (egen) return åpneEgenTur(Number(egen.dataset.egenTur));
	const forslag = e.target.closest("[data-forslag]");
	if (forslag) return åpneForslag(forslag.dataset.forslag);
	const felles = e.target.closest("[data-felles-tur]");
	if (felles) return åpneFellesTur(Number(felles.dataset.fellesTur));
	const del = e.target.closest("[data-del-egen-tur]");
	if (del) return delEgenTur(del);
	if (e.target.closest("[data-ny-tur]")) {
		lukkAlt();
		vei.skjul();
		return gåtur.start();
	}
	const endre = e.target.closest("[data-endre-egen-tur]");
	if (endre) return endreEgenTur(Number(endre.dataset.endreEgenTur));
	const slett = e.target.closest("[data-slett-egen-tur]");
	if (!slett) return;
	// To trykk, så turen ikke slettes ved et uhell
	if (!slett.dataset.bekreft) {
		slett.dataset.bekreft = "1";
		slett.textContent = "Trykk igjen for å slette";
		return;
	}
	const id = Number(slett.dataset.slettEgenTur);
	const tur = egneTurer.find((x) => x.id === id);
	await run("DELETE FROM egne_turer WHERE id = ?", [id]);
	await merkEndret();
	lukkAlt();
	// På eierens enhet er turen delt med alle: fjern den der også (med en gang, eller når nettet er tilbake)
	const delt = erEier() && tur && eierDelteTurer().includes(id);
	if (delt) {
		localStorage.setItem(EIER_SLETTEDE_TURER, JSON.stringify([...eierSlettedeTurer(), { navn: tur.navn, linje: tur.linje }]));
		localStorage.setItem(EIER_DELTE_TURER, JSON.stringify(eierDelteTurer().filter((x) => x !== id)));
		await delEiersTurer();
	}
	toast(!delt ? "Turen er slettet." : eierSlettedeTurer().length ? "Turen er slettet. Den fjernes for andre når du har nett." : "Turen er slettet, også for andre.");
});

// ---------- Gåtur fra A til B (flyten i gatur.js, gangveien i gangvei.js) ----------
let gåturLag = null;
const gåtur = lagGåtur({
	tegn: tegnGåtur,
	// Kartverkets merkede turstier foretrekkes, også når tillegget «Turstier» er av
	stier: async () => (turData ??= await lastTurer())?.deler.map((d) => d.linje) ?? null,
});

/** Et trykk nærmere en topp enn dette får spørsmålet «Mente du toppen …?» (eieren 2026-12-21). */
const TOPP_NÆR_M = 250;
/** Forslaget om å gå til en topp like ved siste punkt: { punkt, topp }, eller null. */
let toppForslag = null;
/** Den lagrede turen som forlenges eller endres: { id, navn }, eller null for en ny tur. */
let endrerTur = null;

/** Nærmeste topp innen TOPP_NÆR_M fra punktet, eller null. Toppene lastes ved behov. */
async function toppNær({ lng, lat }) {
	if (!topper.length) topper = (await lastTopper())?.topper ?? [];
	const mPerLng = 111_320 * Math.cos((lat * Math.PI) / 180);
	const avstand = (t) => Math.hypot((t.lng - lng) * mPerLng, (t.lat - lat) * 111_320);
	const nær = topper.filter((t) => avstand(t) <= TOPP_NÆR_M).sort((a, b) => avstand(a) - avstand(b))[0];
	return nær ?? null;
}

/** Et trykk i kartet under en gåtur: neste punkt. Gir true når trykket ble brukt. */
function gåturTrykk({ lng, lat }) {
	if (!gåtur.aktiv) return false;
	// Et sted du har gitt navn før: turen går til stedet og får navnet ditt
	const eget = egetStedVedTrykk({ lng, lat });
	if (eget) {
		leggTilGåtur(punktFraEgetSted(eget));
		return true;
	}
	const punkt = { lng, lat, navn: `Punkt ${gåtur.punkter.length + 1}` };
	leggTilGåtur(punkt);
	// Punktet får navn etter nærmeste stedsnavn hos Kartverket, f.eks. «sør for Strigvatnet»
	stedVed(punkt).then((treff) => {
		// Har du gitt punktet et eget navn i mellomtiden, står det
		if (!treff || !gåtur.punkter.includes(punkt) || punkt.egetNavn) return;
		Object.assign(punkt, { navn: treff.navn, sted: treff.sted ?? undefined });
		tegnGåtur();
	});
	// Ligger en topp like ved, spør appen om det var den du mente
	toppNær(punkt).then((topp) => {
		if (!topp || gåtur.punkter.at(-1) !== punkt) return;
		toppForslag = { punkt, topp };
		tegnGåtur();
	});
	return true;
}

// ---------- Egne steder (navn du har gitt punkter) ----------
/** Et trykk nærmere et sted du har gitt navn enn dette, går til stedet. */
const EGET_STED_NÆR_M = 40;
const STEDSNAVN_MAKS = 40;
/** Radene i egne_steder: { id, navn, lng, lat }. */
let egneSteder = [];
/** Punktet (nummer i turen) som får navn nå, eller null. */
let navngir = null;

async function lastEgneSteder() {
	egneSteder = await query("SELECT id, navn, lng, lat FROM egne_steder ORDER BY id").catch(() => []);
}

const meterMellom = (a, b) => Math.hypot((a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 111_320);

/** Nærmeste av stedene dine innen EGET_STED_NÆR_M fra punktet, eller null. */
function egetStedNær(punkt) {
	const nær = egneSteder.filter((s) => meterMellom(s, punkt) <= EGET_STED_NÆR_M).sort((a, b) => meterMellom(a, punkt) - meterMellom(b, punkt))[0];
	return nær ?? null;
}

/** Et trykk nærmere et av stedene dine enn dette på skjermen, går til stedet (uansett zoom). */
const EGET_STED_NÆR_PX = 24;

/** Stedet et trykk i kartet treffer: innen EGET_STED_NÆR_PX på skjermen eller EGET_STED_NÆR_M i terrenget. */
function egetStedVedTrykk(punkt) {
	const trykk = map.latLngToContainerPoint([punkt.lat, punkt.lng]);
	const px = (s) => trykk.distanceTo(map.latLngToContainerPoint([s.lat, s.lng]));
	const nær = egneSteder.filter((s) => px(s) <= EGET_STED_NÆR_PX).sort((a, b) => px(a) - px(b))[0];
	return nær ?? egetStedNær(punkt);
}

const punktFraEgetSted = (s) => ({ lng: s.lng, lat: s.lat, navn: s.navn, egetNavn: true });

/**
 * Gir punkt nr. `i` i turen navnet `navn` og husker stedet (egne_steder), så nye turer som starter
 * ved eller går innom det, får samme navn. Ligger et av stedene dine her fra før, får det nytt navn.
 */
async function navngiPunkt(i, navn) {
	const punkt = gåtur.punkter[i];
	if (!punkt || !navn) return;
	const fra = egetStedNær(punkt);
	if (fra) await run("UPDATE egne_steder SET navn = ? WHERE id = ?", [navn, fra.id]);
	else await run("INSERT INTO egne_steder (navn, lng, lat) VALUES (?, ?, ?)", [navn, punkt.lng, punkt.lat]);
	await merkEndret();
	await lastEgneSteder();
	Object.assign(punkt, { navn, egetNavn: true, sted: undefined });
	navngir = null;
	tegnGåtur();
}

/** Glemmer stedet ved punkt nr. `i`; punktet i turen beholder navnet til det endres. */
async function glemEgetSted(i) {
	const fra = gåtur.punkter[i] && egetStedNær(gåtur.punkter[i]);
	if (!fra) return;
	await run("DELETE FROM egne_steder WHERE id = ?", [fra.id]);
	await merkEndret();
	await lastEgneSteder();
	navngir = null;
	tegnGåtur();
	toast(`«${fra.navn}» er ikke lenger blant stedene dine.`);
}

/** Skjemaet for navnet på punkt nr. `i` (HTML), vist i boksen for turen. */
function navngiSkjemaHtml(i) {
	const p = gåtur.punkter[i];
	const lagret = egetStedNær(p);
	return `<form class="gatur-lagre" data-gatur-navn-skjema="${i}">
		<label for="punkt-navn"><strong>Navn på punkt ${i + 1}</strong></label>
		<input id="punkt-navn" name="navn" required maxlength="${STEDSNAVN_MAKS}" value="${esc(p.egetNavn ? p.navn : "")}" placeholder="F.eks. Parkeringsplassen" />
		<p class="rute-detalj">Stedet huskes på denne enheten og er med i backup. Nye turer som starter her eller går innom, får navnet.</p>
		<div class="vei-knapper"><button type="submit">Lagre navnet</button>${lagret ? `<button type="button" data-gatur-glem-sted="${i}">Glem stedet</button>` : ""}<button type="button" data-gatur-lagre-avbryt>Avbryt</button></div>
	</form>`;
}

/** Stedene dine som merker i kartet mens du lager en tur; et trykk legger stedet til i turen. */
function egneStedMerker() {
	if (!gåtur.aktiv) return [];
	return egneSteder.map((s) =>
		L.marker([s.lat, s.lng], { icon: L.divIcon({ className: "sted-etikett eget-sted", html: `<span>${esc(s.navn)}</span>`, iconSize: [0, 0] }), keyboard: false, zIndexOffset: 2950 }).on("click", (e) => {
			L.DomEvent.stopPropagation(e);
			if (gåtur.aktiv) leggTilGåtur(punktFraEgetSted(s));
		}),
	);
}

/** Målet for turen når den er startet fra en topp («Lag tur hit»): { lng, lat, navn }, eller null. */
let turMålVenter = null;

/** Starter «Lag egen tur» med toppen som mål; du velger selv hvor turen starter (eieren 2026-12-21). */
function lagTurTilTopp(id) {
	const t = topper.find((x) => x.id === id);
	if (!t) return;
	lukkAlt();
	vei.skjul();
	gåtur.start();
	turMålVenter = { lng: t.lng, lat: t.lat, navn: t.navn, topp: true };
	tegnGåtur();
}
document.addEventListener("click", (e) => {
	const knapp = e.target.closest("[data-tur-til-topp]");
	if (knapp) lagTurTilTopp(knapp.dataset.turTilTopp);
});

/** Bytter siste punkt med toppen som ble foreslått, så turen går helt opp. */
async function gåTilToppen() {
	if (!toppForslag || gåtur.punkter.at(-1) !== toppForslag.punkt) return;
	const { topp } = toppForslag;
	toppForslag = null;
	gåtur.angre();
	await leggTilGåtur({ lng: topp.lng, lat: topp.lat, navn: topp.navn, topp: true });
}

/** Åpner en lagret tur i «Lag egen tur», så den kan forlenges eller endres og lagres på nytt. */
async function endreEgenTur(id) {
	const t = egneTurer.find((x) => x.id === id);
	if (!t) return;
	lukkAlt();
	vei.skjul();
	gåtur.start();
	endrerTur = { id: t.id, navn: t.navn };
	for (const p of t.punkter) await leggTilGåtur({ ...p });
}

/** Legger til et punkt og viser hele turen når gangveien er regnet ut. */
async function leggTilGåtur(punkt) {
	await gåtur.leggTil(punkt);
	// «Lag tur hit» fra en topp: første punkt er starten, så går turen til toppen
	if (turMålVenter && gåtur.punkter.length === 1) {
		const mål = turMålVenter;
		turMålVenter = null;
		return leggTilGåtur({ ...mål });
	}
	if (gåtur.punkter.length < 2 || gåtur.regner) return;
	const bred = matchMedia("(min-width: 720px)").matches;
	const boks = $("#gatur-boks").offsetHeight;
	map.flyToBounds(
		L.latLngBounds(gåtur.linje.map(([lng, lat]) => [lat, lng])),
		// Turboksen ligger nederst; la turen synes over den
		{ paddingTopLeft: bred ? [60, 80] : [30, 80], paddingBottomRight: bred ? [80, boks + 100] : [70, boks + 100], maxZoom: 16, duration: 0.6 },
	);
}

/** Tegner punktene og gangveien, og teksten og knappene i turboksen. */
function tegnGåtur() {
	gåturLag?.remove();
	gåturLag = null;
	const finnes = gåtur.aktiv || gåtur.punkter.length > 0;
	const boks = $("#gatur-boks");
	if (toppForslag && gåtur.punkter.at(-1) !== toppForslag.punkt) toppForslag = null;
	if (!finnes) {
		turMålVenter = null;
		endrerTur = null;
		boks.hidden = true;
		return;
	}
	const tilLatLng = ([lng, lat]) => [lat, lng];
	const deler = [];
	gåtur.punkter.forEach((p, i) => {
		const e = i > 0 ? gåtur.etapper[i - 1] : undefined;
		if (e) {
			const linje = e.linje.map(tilLatLng);
			deler.push(L.polyline(linje, { color: RUTE_KANT, weight: 8, opacity: 0.9, interactive: false }));
			deler.push(L.polyline(linje, { color: RUTE_FARGE, weight: 4, interactive: false }));
		} else if (e === null) {
			// Ingen gangvei funnet: rett strek, stiplet, så det synes at den ikke er en vei
			const forrige = gåtur.punkter[i - 1];
			deler.push(L.polyline([[forrige.lat, forrige.lng], [p.lat, p.lng]], { color: RUTE_FARGE, weight: 3, dashArray: "2 10", interactive: false }));
		}
		deler.push(L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "gatur-punkt", html: `<span>${i + 1}</span>`, iconSize: [26, 26] }), interactive: false, keyboard: false, zIndexOffset: 3000 }));
	});
	gåturLag = L.layerGroup([...deler, ...stedEtiketter(gåtur.punkter.filter((p) => !(gåtur.aktiv && p.egetNavn && egetStedNær(p)))), ...egneStedMerker()]).addTo(map);

	const n = gåtur.punkter.length;
	// Hvert punkt er en knapp: trykk for å gi stedet et eget navn (ikke vann og sjøplasser)
	const navn = gåtur.punkter.map((p, i) => (p.id || p.topp ? esc(p.navn) : `<button type="button" class="punkt-navn" data-gatur-navngi="${i}" title="Gi stedet et eget navn">${esc(p.navn)}</button>`)).join(" → ");
	if (navngir !== null && !gåtur.punkter[navngir]) navngir = null;
	if (navngir !== null) {
		boks.innerHTML = navngiSkjemaHtml(navngir);
		boks.hidden = false;
		return;
	}
	const hjelp = !n
		? turMålVenter
			? `Trykk i kartet der du starter, eller på et av stedene dine. Turen går til ${turMålVenter.navn}.`
			: "Trykk i kartet der du starter, eller på et vann eller en sjøplass."
		: n === 1
			? "Trykk der du vil gå. Flere trykk legger til steder å gå innom."
			: gåtur.regner
				? "Regner ut gangveien …"
				: gåturTekst(gåtur) ?? "Fant ingen gangvei.";
	const uten = gåtur.etapper.some((e) => e === null) ? `<p class="rute-detalj">Fant ingen gangvei for en del av turen (stiplet). Vann og sjø kan være i veien; prøv et punkt til.</p>` : "";
	const kanLagres = n > 1 && !gåtur.regner && gåtur.etapper.some(Boolean);
	const knapper = [
		n ? `<button type="button" data-gatur-angre>Angre</button>` : "",
		n > 1 && !gåtur.regner ? `<a href="/3d.html?gatur=${encodeURIComponent(gåturTilAdresse(gåtur.punkter))}&fly=1" data-se-3d>Fly turen i 3D</a>` : "",
		kanLagres ? `<button type="button" data-gatur-lagre>Lagre som tur</button>` : "",
		gåtur.aktiv ? `<button type="button" data-gatur-ferdig>Ferdig</button>` : `<button type="button" data-gatur-fortsett>Legg til</button>`,
		`<button type="button" data-gatur-avslutt>Fjern turen</button>`,
	].join("");
	const tilTopp = toppForslag
		? `<p class="rute-detalj topp-forslag">Mente du toppen <strong>${esc(toppTekst(toppForslag.topp))}</strong>? <button type="button" class="topp-knapp" data-gatur-til-topp>Gå til toppen</button></p>`
		: "";
	boks.innerHTML = `<p class="rute-tittel"><strong>${endrerTur ? esc(endrerTur.navn) : turMålVenter ? `Tur til ${esc(turMålVenter.navn)}` : "Egen tur"}</strong>${n ? ` · ${navn}` : ""}</p>
		<p class="rute-detalj">${esc(hjelp)}</p>${tilTopp}${uten}
		${n ? `<p class="rute-detalj">Trykk på et punkt over for å gi stedet ditt eget navn.</p>` : ""}
		${n > 1 ? `<p class="rute-detalj">Etter Kartverkets kart: stier og merkede turstier foretrekkes, vann og sjø går den utenom. Et forslag, ikke en merket rute; stigning er ikke med.</p>` : ""}
		<div class="vei-knapper">${knapper}</div>`;
	boks.hidden = false;
}

document.addEventListener("click", (e) => {
	if (!e.target.closest("#gatur-boks")) return;
	if (e.target.closest("[data-gatur-angre]")) gåtur.angre();
	if (e.target.closest("[data-gatur-ferdig]")) gåtur.ferdig();
	if (e.target.closest("[data-gatur-fortsett]")) {
		gåtur.aktiv = true;
		tegnGåtur();
	}
	if (e.target.closest("[data-gatur-til-topp]")) gåTilToppen();
	if (e.target.closest("[data-gatur-avslutt]")) gåtur.avslutt();
	if (e.target.closest("[data-gatur-lagre]")) visLagreGåtur();
	const navngi = e.target.closest("[data-gatur-navngi]");
	if (navngi) {
		navngir = Number(navngi.dataset.gaturNavngi);
		tegnGåtur();
		$("#punkt-navn")?.focus();
	}
	const glem = e.target.closest("[data-gatur-glem-sted]");
	if (glem) glemEgetSted(Number(glem.dataset.gaturGlemSted));
	if (e.target.closest("[data-gatur-lagre-avbryt]")) {
		navngir = null;
		tegnGåtur();
	}
});

const TURNAVN_MAKS = 80;
/** Skjemaet for å lagre gåturen med et navn (forslag: første og siste punkt). */
function visLagreGåtur() {
	const første = gåtur.punkter[0].navn;
	const siste = gåtur.punkter.at(-1).navn;
	$("#gatur-boks").innerHTML = `<form class="gatur-lagre" data-gatur-lagre-skjema>
		<label for="gatur-navn"><strong>Navn på turen</strong></label>
		<input id="gatur-navn" name="navn" required maxlength="${TURNAVN_MAKS}" value="${esc(endrerTur?.navn ?? `${første} – ${siste}`)}" />
		<p class="rute-detalj">Turen lagres bare på denne enheten og er med i backup. Du finner den i Turer.</p>
		<div class="vei-knapper"><button type="submit">Lagre</button><button type="button" data-gatur-lagre-avbryt>Avbryt</button></div>
	</form>`;
	$("#gatur-navn").select();
}
document.addEventListener("submit", (e) => {
	const skjema = e.target.closest("[data-gatur-navn-skjema]");
	if (!skjema) return;
	e.preventDefault();
	navngiPunkt(Number(skjema.dataset.gaturNavnSkjema), skjema.navn.value.trim());
});
document.addEventListener("submit", (e) => {
	if (!e.target.closest("[data-gatur-lagre-skjema]")) return;
	e.preventDefault();
	const navn = e.target.navn.value.trim();
	if (navn) lagreGåtur(navn);
});

// ---------- Sjøfiske fra land (valg i tegnforklaringen, se sjofiske.js) ----------
const SJØ_NØKKEL = "vis-sjofiske";
let visSjø = false;
try {
	visSjø = localStorage.getItem(SJØ_NØKKEL) === "1";
} catch {
	/* privat modus */
}
let sjøPlasser = [];
let sjøLag = null;
/** Markøren for hver sjøplass, så artsfilteret kan skjule og vise dem. */
let sjøMarkører = [];
const SJØ_IKON = () => L.divIcon({ className: "vann-marker sjo-marker", html: '<span class="pin pin-sjo"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });

/** Viser eller skjuler sjøfiskeplassene i kartet etter `visSjø`. */
async function tegnSjø() {
	sjøLag?.remove();
	sjøLag = null;
	sjøMarkører = [];
	if (!visSjø) return;
	if (!sjøPlasser.length) sjøPlasser = await lastSjøplasser();
	if (!sjøPlasser.length) return toast("Sjøfiskeplassene hentes fra nettet. Prøv igjen når du har dekning.");
	sjøMarkører = sjøPlasser.map((p) => ({
		plass: p,
		marker: L.marker([p.lat, p.lng], { icon: SJØ_IKON(), title: p.navn, keyboard: true, zIndexOffset: -500 }).on("click", (e) => {
			L.DomEvent.stopPropagation(e);
			if (gåtur.aktiv) return leggTilGåtur({ lng: p.lng, lat: p.lat, navn: p.navn, id: p.id });
			åpneSjø(p);
		}),
	}));
	// Artsfilteret gjelder også her; visTegnforklaring kjøres etterpå og oppdaterer teksten
	sjøLag = L.layerGroup(sjøMarkører.filter(({ plass }) => erSjøSynlig(plass)).map(({ marker }) => marker)).addTo(map);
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
	tell("sjo", p.id);
	avvelgTur();
	avvelgTopp();
	åpentVann = p;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend", "#turliste"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = p.id;
	oppfrisk(forrige);
	$("#sheet-content").innerHTML = sjøArkHtml(p, { veiValg: veiValgHtml(p), se3d: lenke3d(p) });
	visFane(fane);
	oppdaterAntall(p);
	hentNå().then((ny) => ny && åpentVann === p && oppdaterFellesNå());
	// Arter du har logget her, med i fiskelisten (merket «Din fangst»)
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

// ---------- Topper og topptelling (tillegg, se topper.js) ----------
let visTopper = visTopperValgt();
let topper = [];
let toppLag = null;
/** Besøkene dine (tabellen toppbesok), per topp. */
let toppbesøk = new Map();
let åpenTopp = null;

async function lastToppbesøk() {
	const rader = await query("SELECT * FROM toppbesok ORDER BY dato DESC, id DESC").catch(() => []);
	toppbesøk = new Map();
	for (const r of rader) toppbesøk.set(r.topp_id, [...(toppbesøk.get(r.topp_id) ?? []), r]);
}

const toppIkon = (t) =>
	L.divIcon({ className: `topp-marker${toppbesøk.has(t.id) ? " besokt" : ""}${åpenTopp?.id === t.id ? " selected" : ""}`, html: "<span></span>", iconSize: [18, 16], iconAnchor: [9, 12] });

/** Toppene i kartet etter `visTopper`; de du har vært på, er gull. */
async function tegnTopper() {
	toppLag?.remove();
	toppLag = null;
	if (!visTopper) return;
	if (!topper.length) topper = (await lastTopper())?.topper ?? [];
	if (!topper.length) return toast("Toppene hentes fra nettet. Prøv igjen når du har dekning.");
	toppLag = L.layerGroup(
		topper.map((t) =>
			L.marker([t.lat, t.lng], { icon: toppIkon(t), title: toppTekst(t), keyboard: true, zIndexOffset: -800 }).on("click", (e) => {
				L.DomEvent.stopPropagation(e);
				if (gåtur.aktiv) return leggTilGåtur({ lng: t.lng, lat: t.lat, navn: t.navn });
				åpneTopp(t);
			}),
		),
	);
	visTopperEtterZoom();
}

/** Toppene vises først når du zoomer inn (eller når en topp er åpen). */
function visTopperEtterZoom() {
	if (!toppLag) return;
	const vis = map.getZoom() >= TOPP_MIN_ZOOM || åpenTopp !== null;
	if (vis && !map.hasLayer(toppLag)) toppLag.addTo(map);
	if (!vis && map.hasLayer(toppLag)) toppLag.remove();
}

async function veksleTopper() {
	visTopper = !visTopper;
	lagreVisTopper(visTopper);
	await tegnTopper();
	visTegnforklaring(alleVann);
	if (visTopper && map.getZoom() < TOPP_MIN_ZOOM) toast("Zoom inn for å se toppene.");
}

/** Åpner toppen med id-en (fra Min logg eller adressen); slår på tillegget om det er av. */
async function åpneToppId(id) {
	if (!topper.length) topper = (await lastTopper())?.topper ?? [];
	const t = topper.find((x) => x.id === id);
	if (!t) return toast("Fant ikke toppen. Den kan ha fått nytt navn hos Kartverket.");
	if (!visTopper) {
		visTopper = true;
		lagreVisTopper(true);
		visTegnforklaring(alleVann);
	}
	åpneTopp(t);
}

/** Infoboksen for en topp: høyden, besøkene dine, «Jeg har vært her» og 3D. */
function åpneTopp(t) {
	avvelgTur();
	åpentVann = null;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend", "#turliste"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = null;
	oppfrisk(forrige);
	åpenTopp = t;
	tegnTopper();
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${t.lat}&lon=${t.lng}`;
	$("#sheet-content").innerHTML = `
		<h2><span class="prikk-topp${toppbesøk.has(t.id) ? " besokt" : ""}" aria-hidden="true"></span>${esc(t.navn)}</h2>
		${toppInfoHtml(t, toppbesøk.get(t.id) ?? [])}
		<div class="actions">
			<button type="button" data-toppbesok>✓ Jeg har vært her</button>
			<a href="/3d.html?topp=${esc(t.id)}&amp;fly=1" data-se-3d>Fly rundt i 3D</a>
			<a href="/3d.html?topp=${esc(t.id)}" class="secondary" data-se-3d>Se i 3D</a>
			<button type="button" class="secondary" data-tur-til-topp="${esc(t.id)}">Lag tur hit</button>
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
		</div>`;
	const sheet = $("#sheet");
	sheet.hidden = false;
	sheet.scrollTop = 0;
	const zoom = Math.max(map.getZoom(), 14);
	const bred = matchMedia("(min-width: 720px)").matches;
	const offset = bred ? L.point(-200, 0) : L.point(0, sheet.offsetHeight / 2);
	map.flyTo(map.unproject(map.project([t.lat, t.lng], zoom).add(offset), zoom), zoom, { duration: 0.6 });
	history.replaceState(null, "", `#topp-${t.id}`);
}

/** Lukker toppen uten å røre resten av infoboksen (kalles når noe annet åpnes eller boksen lukkes). */
function avvelgTopp() {
	if (!åpenTopp) return;
	åpenTopp = null;
	tegnTopper();
}

/** Skjemaet «Jeg har vært her»: dato (i dag) og et valgfritt notat. */
function åpneToppbesøkSkjema(t) {
	const iDag = new Date().toLocaleDateString("sv");
	$("#skjema-innhold").innerHTML = `<form class="skjema" novalidate>
		<h2>Jeg har vært på ${esc(t.navn)}</h2>
		<label class="felt">Dato
			<input type="date" name="dato" value="${iDag}" max="${iDag}" required>
		</label>
		<label class="felt">Notat (valgfritt)
			<input name="notat" maxlength="200" placeholder="f.eks. Med hunden, fin utsikt">
		</label>
		<p class="skjema-feil" role="alert" hidden></p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">Lagre</button></div>
	</form>`;
	$("#skjema").showModal();
	const form = $("#skjema form");
	$("[data-avbryt]", form).addEventListener("click", () => $("#skjema").close());
	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dato.value)) {
			$(".skjema-feil", form).textContent = "Velg en dato.";
			$(".skjema-feil", form).hidden = false;
			return;
		}
		const første = !toppbesøk.has(t.id);
		await run("INSERT INTO toppbesok (topp_id, topp_navn, dato, notat) VALUES (?, ?, ?, ?)", [t.id, t.navn, form.dato.value, form.notat.value.trim() || null]);
		await merkEndret();
		$("#skjema").close();
		await toppbesøkEndret(t);
		const antall = new Set([...toppbesøk.keys()].filter((id) => topper.some((x) => x.id === id))).size;
		toast(første ? `${t.navn} er med i topptellingen din: ${antall} av ${topper.length} topper.` : `Nytt besøk på ${t.navn} er lagret.`);
	});
}

/**
 * Er du med på felles toppliste (deling.js), sendes antall topper du har vært på når det er endret.
 * Bare tallet; ikke hvilke topper. Kjøres ved oppstart og når du merker eller fjerner et besøk.
 */
async function synkToppliste() {
	if (!topplisteMeg()) return;
	const alle = topper.length ? topper : ((await lastTopper())?.topper ?? []);
	if (!alle.length) return;
	const finnes = new Set(alle.map((t) => t.id));
	const rader = await query("SELECT DISTINCT topp_id FROM toppbesok").catch(() => null);
	if (rader) await oppdaterToppliste(rader.filter((r) => finnes.has(r.topp_id)).length);
}

async function toppbesøkEndret(t) {
	await lastToppbesøk();
	synkToppliste();
	if (åpenTopp?.id === t.id) åpneTopp(t);
	else tegnTopper();
	if (!$("#logg").hidden) await visMinLogg();
}

document.addEventListener("click", async (e) => {
	if (e.target.closest("#sheet-content [data-toppbesok]") && åpenTopp) return åpneToppbesøkSkjema(åpenTopp);
	const slett = e.target.closest("#sheet-content [data-slett-toppbesok]");
	if (slett && åpenTopp) {
		if (!confirm(`Fjerne besøket på ${åpenTopp.navn}?`)) return;
		await run("DELETE FROM toppbesok WHERE id = ?", [Number(slett.dataset.slettToppbesok)]);
		await merkEndret();
		await toppbesøkEndret(åpenTopp);
		toast("Besøket er fjernet.");
	}
});

// ---------- Infoboks for ett vann ----------
function oppfrisk(id) {
	const l = lag.get(id);
	if (!l) return;
	l.marker.setIcon(markerIcon(l.vann));
	l.marker.setZIndexOffset(zIndeks(l.vann));
	l.flate?.setStyle(flateStil(l.vann));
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
	// Et vann som åpnes fra loggen eller en lenke skal synes i kartet, også når ferskvannsfiske er av
	if (!visFersk) {
		settVisFersk(true);
		visTegnforklaring(alleVann);
	}
	avvelgTur();
	avvelgTopp();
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

	$("#sheet-content").innerHTML = vannArkHtml(v, { egen: egenSone(v), veiValg: veiValgHtml(v), se3d: lenke3d(v) });
	tell("vann", v.id);
	visFane(fane);
	oppdaterAntall(v);
	// Ferske varsler og fangstrapport (mellomlagres i ett minutt)
	hentNå().then((ny) => ny && åpentVann === v && oppdaterFellesNå());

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
	avvelgTopp();
	history.replaceState(null, "", location.pathname);
}

// ---------- Regler & fiskekort (tekstene i regler.js) og panelene ----------
function visRegler(info) {
	$("#regler-content").innerHTML = reglerHtml(info?.lagring);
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
		if (sel === "#turliste") visTurliste();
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
	lukkPanel("#turliste");
	if (location.hash === "#regler") history.replaceState(null, "", location.pathname);
}

$("#nav-fisketider").addEventListener("click", () => veksle("#fisketider"));
$("#nav-regler").addEventListener("click", () => veksle("#regler"));
$("#fiske-knapp").addEventListener("click", () => veksle("#legend"));
$("#nav-logg").addEventListener("click", () => veksle("#logg"));
$("#turer-knapp").addEventListener("click", () => veksle("#turliste"));
$("#turliste-valg").addEventListener("click", (e) => e.target.closest("[data-topp]") && veksleTopper());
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

// ---------- Meldt av brukere nå: varsler og fangstrapport i infoboksen (deling.js) ----------

/** Kjente arter for et vann eller en sjøplass (kildenes), så rapporten ikke viser ugodkjente arter. */
const kjenteArter = (v) => (v.sjø ? arterVedPlassen(v) : v.arter ?? []);

/** Tegner blokken på nytt for stedet som er åpent (etter ny henting eller et nytt varsel). */
function oppdaterFellesNå() {
	const el = $("#sheet-content [data-felles-naa]");
	if (!el || !åpentVann) return;
	const åpen = el.querySelector("details")?.open;
	el.innerHTML = fellesNåHtml(åpentVann.id, kjenteArter(åpentVann));
	if (åpen) el.querySelector("details").open = true;
	// Rettinger tegnes bare på nytt når skjemaet er lukket, så ingen tekst du skriver forsvinner
	const rett = $("#sheet-content [data-rettinger]");
	if (rett && !rett.querySelector("details")?.open) rett.innerHTML = rettingerHtml(åpentVann.id);
}

document.addEventListener("click", async (e) => {
	const send = e.target.closest("[data-send-retting]");
	if (!send || !åpentVann) return;
	const skjema = send.closest(".meld-retting");
	send.disabled = true;
	const svar = await meldRetting({
		sted: åpentVann.id,
		stedsnavn: åpentVann.navn,
		felt: skjema.querySelector("[name=retting_felt]").value,
		tekst: skjema.querySelector("[name=retting_tekst]").value,
	});
	toast(svar.melding);
	send.disabled = false;
	if (!svar.ok) return;
	skjema.querySelector("[name=retting_tekst]").value = "";
	skjema.open = false;
});

document.addEventListener("click", async (e) => {
	const knapp = e.target.closest("[data-meld-forhold]");
	if (!knapp || !åpentVann) return;
	knapp.disabled = true;
	const svar = await meldVarsel({ sted: åpentVann.id, stedsnavn: åpentVann.navn, type: knapp.dataset.meldForhold });
	toast(svar.melding);
	knapp.disabled = false;
	if (svar.ok) oppdaterFellesNå();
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
		eksporterBackup({ toast })
			.catch((err) => toast(`Backup feilet: ${err.message}`, 8000))
			.finally(() => (knapp.disabled = false));
	}
});
// ---------- Flytt til ny telefon (overforing.js) ----------

/** Dialogen «Flytt til ny telefon»: send loggen herfra med en kode, eller hent den hit med koden. */
function åpneOverføring() {
	$("#skjema-innhold").innerHTML = `<div class="skjema overforing">
		<h2>Flytt til ny telefon</h2>
		<p class="muted">Loggen og bildene krypteres på denne telefonen før de sendes, med en kode som bare vises her. Serveren kan ikke lese dem. Kopien slettes når den nye telefonen har hentet den, og uansett etter 24 timer.</p>
		<h3>På den gamle telefonen</h3>
		<div data-overforing-send>
			<button type="button" class="knapp-stor" data-send-overforing>Lag kode og send loggen</button>
		</div>
		<h3>På den nye telefonen</h3>
		<label class="felt">Koden fra den gamle telefonen
			<input name="kode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" maxlength="20">
		</label>
		<button type="button" class="knapp-stor sekundær" data-hent-overforing>Hent loggen hit</button>
		<p class="skjema-feil" role="alert" hidden></p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Lukk</button></div>
	</div>`;
	$("#skjema").showModal();
	const boks = $("#skjema .overforing");
	const visFeil = (tekst) => {
		$(".skjema-feil", boks).textContent = tekst;
		$(".skjema-feil", boks).hidden = !tekst;
	};
	$("[data-avbryt]", boks).addEventListener("click", () => $("#skjema").close());

	$("[data-send-overforing]", boks).addEventListener("click", async (e) => {
		const knapp = e.currentTarget;
		knapp.disabled = true;
		knapp.textContent = "Krypterer og sender …";
		visFeil("");
		try {
			const { blob, innhold } = await lagBackup();
			const { kode, utløper } = await sendOverføring(blob);
			const til = new Date(utløper).toLocaleString("nb", { weekday: "long", hour: "2-digit", minute: "2-digit" });
			$("[data-overforing-send]", boks).innerHTML = `<p>Skriv denne koden på den nye telefonen:</p>
				<p class="overforing-kode" data-kode>${esc(kode)}</p>
				<p class="muted">Sendt: ${esc(innhold)}. Koden virker til ${esc(til)} og vises ikke igjen når du lukker dette vinduet. Loggen blir liggende på denne telefonen også.</p>`;
		} catch (err) {
			visFeil(err.message);
			knapp.disabled = false;
			knapp.textContent = "Lag kode og send loggen";
		}
	});

	$("[data-hent-overforing]", boks).addEventListener("click", async (e) => {
		const knapp = e.currentTarget;
		const kode = lesKode($("[name=kode]", boks).value);
		if (!kode) return visFeil("Koden har tolv tegn, f.eks. K7QM-2XRA-9HTP.");
		knapp.disabled = true;
		knapp.textContent = "Henter …";
		visFeil("");
		try {
			const zip = await hentOverføring(kode);
			// importerBackup spør før noe erstattes; kopien slettes først når loggen er på plass
			if (await importerBackup(zip, { toast, påEndring })) {
				await slettOverføring(kode);
				$("#skjema").close();
			}
		} catch (err) {
			visFeil(err.message);
		}
		knapp.disabled = false;
		knapp.textContent = "Hent loggen hit";
	});
}

document.addEventListener("click", (e) => e.target.closest("[data-overforing]") && åpneOverføring());

document.addEventListener("change", (e) => {
	if (!e.target.matches("[data-importer]") || !e.target.files[0]) return;
	importerBackup(e.target.files[0], { toast, påEndring }).catch((err) => toast(`Gjenoppretting feilet: ${err.message}`, 8000));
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
	// Toppbesøk kan ha kommet fra en backup
	await lastToppbesøk();
	if (visTopper) tegnTopper();
}
/** Lukker det som er åpent; en åpen tur lukkes tilbake til turlista, ikke helt ut (eieren 2026-12-21). */
function lukkÅpent() {
	const fraTur = !$("#sheet").hidden && $("#sheet").classList.contains(SHEET_TUR);
	lukkAlt();
	if (fraTur) veksle("#turliste");
}
document.querySelectorAll("[data-lukk]").forEach((b) => b.addEventListener("click", lukkÅpent));
document.addEventListener("keydown", (e) => e.key === "Escape" && !$("#skjema").open && lukkÅpent());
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
	initLogg({ map, vann: new Map([...vann, ...sjøPlasser].map((v) => [v.id, v])), åpneVann: åpne, åpneTopp: (id) => åpneToppId(id), toast, lagring: info.lagring, påEndring, visSjø: () => visSjø });
	// Godkjente arter, fangstrapporter og varsler fra brukerne, og delte fangster som venter på nett
	startDeling(oppdaterFellesNå);
	tell("start");
	delEiersTurer();
	addEventListener("online", delEiersTurer);
	synkToppliste();
	addEventListener("online", synkToppliste);
	oppdaterBackupVarsel();

	await tegnSjø();
	// Fra 3D («tilbake» fra en tur): åpne turen; #turer åpner turlista
	const tur = location.hash.match(/^#tur-(\d+)(?:-(\d+))?$/);
	if (tur) turData ??= await lastTurer();
	if (tur && turData?.deler[Number(tur[1])]) åpneTur(Number(tur[1]), tur[2] ? Number(tur[2]) : -1);
	if (location.hash === "#turer") veksle("#turliste");
	const forslag = location.hash.match(/^#forslag-([a-z0-9-]+)$/);
	if (forslag && (turforslag ??= await lastTurforslag())) åpneForslag(forslag[1]);
	// Fra 3D eller Min logg: vis toppene og åpne toppen
	const topp = location.hash.match(/^#topp-(t\d+)$/);
	if (topp && !visTopper) {
		visTopper = true;
		lagreVisTopper(true);
	}
	await lastToppbesøk();
	await tegnTopper();
	if (topp) åpneToppId(topp[1]);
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
