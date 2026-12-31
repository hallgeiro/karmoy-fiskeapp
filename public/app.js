// Tur og Fisk – kart over ferskvann i den valgte kommunen (Leaflet + Kartverket topo).
// Alt kjører i nettleseren: data ligger i SQLite i OPFS (se db-worker.js).
import { kobleFeilfanger } from "/feilfanger.js";
import { hindreSidezoom } from "/sidezoom.js";
import { klar, query, run } from "/db.js";
import { følgFilmer } from "/artfilm.js";
import { bildeGruppe } from "/bilder.js";
import { KARMØY_OMRÅDE, STATUS, esc } from "/felles.js";
import { FRILUFT_SIDE, I_KOMMUNEN, KART_STARTUTSNITT, KOMMUNE_ID, KOMMUNE_NAVN, KOMMUNENR, LAKSEELVER, SJØFISKE, SONER, TEKST } from "/kommune.js";
import { DATAFILER, kobleKommunevalg, settKommunetekster } from "/kommunevalg.js";
import { ESRI_FLYFOTO_URL } from "/nokler.js";
import { lagFlyfotoLag } from "/flyfotolag.js";
import { lagreVisStilag, lagStilag, visStilagValgt } from "/stilag.js";
import { lagVak, nesteVak, ringerAv, ÅPNE_VENT } from "/ringer.js";
import { lagJevnZoom } from "/jevnzoom.js";
import { måkePause, settMåkeZoom, slippMåke } from "/sjopynt.js";
import { finnVaksted, finnVaksteder, meterPerPiksel } from "/vaksted.js";
import { KARTVERKET_TOPO_URL } from "/vannkart.js";
import { filtrerVannliste, vannlisteHtml, åpneGrupper } from "/vannliste.js";
import { RUTE_FARGE, RUTE_KANT, avstandM, heleLinja, hentPosisjon, lesStartsted, områdeMedRute, ruteOverskrift, ruteTekst, stykkeLinje } from "/rute.js";
import { lagVeivalg } from "/veivalg.js";
import { lagEgenTur } from "/egentur.js";
import { visFisketider } from "/fisketider.js";
import { antallForslag, arterVedPlassen, lastSjøplasser, sjøArterHtml } from "/sjofiske.js";
import { FRILUFT_NØKKEL, friluftHtml, lastFriluft } from "/friluft.js";
import { KARMSUNDET_GRENSER, KARMSUNDET_HTML, SKALLDYR_NØKKEL, artTekst, feltHtml, feltIKommunen, fredetHtml, harLokaltTips, lastSkalldyr } from "/skalldyr.js";
import { riktigId } from "/samme-sted.js";
import { antallTips, lagPlasstips } from "/plasstips.js";
import { delteVekter, fellesNåHtml, hentNå, hentVenterAntall, meldRetting, meldVarsel, rettingerHtml, startDeling, tell, venterTekst } from "/deling.js";
import { reglerHtml } from "/regler.js";
import { visStedsvær } from "/stedsvaer.js";
import { kobleFlytting } from "/flytt.js";
import { artListeHtml, artMenyTittel, artSammendrag, artTelling, filterStatusHtml, lagreSett, lesSett, statusRader, tegnforklaringHtml, toppValgHtml } from "/tegnforklaring.js";
import { sjøArkHtml, soneNavn, vannArkHtml } from "/infoboks.js";
import { snittvektHtml } from "/snittvekt.js";
import { hentTidevann, tidevannHtml } from "/tidevann.js";
import { lagToppkart } from "/toppkart.js";
import { lastTopper } from "/topper.js";
import { topplisteHtml, turerTilTopper } from "/toppliste.js";
import { lastKommuneturer, lastTurer, lastTurforslag } from "/turer.js";
import { SHEET_TUR, lagTurkart } from "/turkart.js";
import { lagFølgMeg } from "/folgmeg.js";
import { kobleNødhjelp } from "/nodhjelp.js";
import { delLenke, delSted } from "/del.js";
import {
	antallFor, erfaringerHtml, fangsterHtml, initLogg, kobleListe, merkEndret, oppdaterBackupVarsel,
	tegnFangstpunkt, visMinLogg, åpneErfaringSkjema, åpneFangstSkjema,
} from "/logg.js";

const $ = (sel) => document.querySelector(sel);

// Leaflet-polygoner trenger ekte farger, ikke CSS-variabler
const cssFarge = (v) => getComputedStyle(document.documentElement).getPropertyValue(v.slice(4, -1)).trim();

const KARMOY_BOUNDS = KART_STARTUTSNITT;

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
kobleFeilfanger({ vis: toast, tell });
settKommunetekster();
kobleKommunevalg({ toast });
// Henter kommunens sjøplasser, turer, topper, turforslag og kommunens egne turer med en gang, så service workeren har dem
// lagret til bruk uten nett (de lagres når de hentes, ikke ved installasjonen: bare valgt kommune lastes)
lastSjøplasser();
lastTurer();
lastTopper();
lastTurforslag();
lastKommuneturer();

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
		settKartgrense();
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

/** Minste zoom i kartet, og mens en vei vises: da skal hele veien fra en annen kommune få plass på mobil. */
const MIN_ZOOM = 9;
const MIN_ZOOM_RUTE = 8;

/** Kartets yttergrense som [[sør, vest], [nord, øst]]: kommunens, utvidet til `punkter` ([lng, lat]) når en vei vises. */
const kartgrense = (punkter = []) => områdeMedRute(KARMØY_OMRÅDE, punkter).map(([lng, lat]) => [lat, lng]);

/** Setter yttergrensa og minste zoom etter veien som vises, eller tilbake til kommunens uten vei. */
function settKartgrense(punkter = []) {
	map.setMinZoom(punkter.length ? MIN_ZOOM_RUTE : MIN_ZOOM);
	map.setMaxBounds(kartgrense(punkter));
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
	// Stykkene til fots (til veien, og langs stien til vannet): stiplet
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
	settKartgrense([[fra.lng, fra.lat], ...rute.vei, [v.lng, v.lat]]);
	// Plass til tittelen øverst og meldingen og menyen nederst
	map.fitBounds(L.latLngBounds([...heleLinja(rute).map(tilLatLng), [fra.lat, fra.lng], [v.lat, v.lng]]), { paddingTopLeft: [40, 90], paddingBottomRight: [40, 260] });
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
/** Under dette zoomtrinnet vises hele kommunen: merkene tegnes små, så de ikke dekker hverandre. */
const MERKER_SMÅ_UNDER = 11;
/** Fra dette zoomtrinnet er vannene langt nok fra hverandre til at merkene har full størrelse. */
const MERKER_FULL_FRA = 12.5;
const merkeTrinn = (zoom) => (zoom < MERKER_SMÅ_UNDER ? "liten" : zoom < MERKER_FULL_FRA ? "middels" : "full");

/** Om de stiplede stiene ligger over flyfotoet (raden «Stier på flyfoto» i turlista). */
let visStier = visStilagValgt();
/** Viser eller skjuler stilaget etter valget og kartlaget; settes av initMap. */
let visStilag = () => {};

/** Lager Leaflet-kartet med Kartverkets kart eller flyfoto og knappen som bytter mellom dem. */
function initMap() {
	const map = L.map("map", { zoomControl: true, attributionControl: false, maxBounds: kartgrense(), minZoom: MIN_ZOOM }).fitBounds(KARMOY_BOUNDS);
	// Størrelsen på vannmerkene følger zoomen (style.css: #map[data-merker])
	const settMerkeTrinn = () => (map.getContainer().dataset.merker = merkeTrinn(map.getZoom()));
	map.on("zoomend", settMerkeTrinn);
	settMerkeTrinn();
	// Måkene ved sjøfiskeplassene vokser når du zoomer inn; zoomanim sier fra om den nye zoomen med en gang
	map.on("zoom", () => settMåkeZoom(map.getContainer(), map.getZoom()));
	map.on("zoomanim", (e) => settMåkeZoom(map.getContainer(), e.zoom));
	settMåkeZoom(map.getContainer(), map.getZoom());

	// Kartverkets topografiske kart (CC BY 4.0), mellomlagret via vår Worker (worker/fliser.js).
	// Kildene vises bak knappen «© Kilder» ved kartknappene (se index.html)
	const kart = L.tileLayer(KARTVERKET_TOPO_URL, {
		maxZoom: 18,
		crossOrigin: true,
	});
	// Flyfoto fra Esri World Imagery (Kartverkets «Norge i bilder» er bare for Norge digitalt-partnere).
	// Nøkkelen og vilkårene står i nokler.js.
	// Sjø og innsjøer er nesten svarte i flyfotoet; laget gir dem farge (flyfotolag.js).
	const flyfoto = lagFlyfotoLag(L, ESRI_FLYFOTO_URL, KARTVERKET_TOPO_URL, { maxZoom: 18 });
	const kartlag = { Kart: kart, Flyfoto: flyfoto };
	let valgt = "Kart";
	try {
		if (localStorage.getItem(KARTLAG_NØKKEL) === "Flyfoto") valgt = "Flyfoto";
	} catch {
		/* privat modus */
	}
	kartlag[valgt].addTo(map);
	// Skriften i Kartverkets kart er bare skarp på hele zoomnivåer; flyfotoet har ikke skrift
	const jevnZoom = lagJevnZoom(L, map, () => valgt === "Kart");

	// Stiene fra kartet over flyfotoet (stilag.js); i det vanlige kartet er de tegnet fra før
	const stilag = lagStilag(L, { maxZoom: 18, zIndex: 2 });
	visStilag = () => (valgt === "Flyfoto" && visStier ? stilag.addTo(map) : stilag.remove());
	visStilag();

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
		visStilag();
		visKnapp();
		jevnZoom.land();
		try {
			localStorage.setItem(KARTLAG_NØKKEL, valgt);
		} catch {
			/* privat modus */
		}
	});

	// Mens du velger startsted for veien, er et trykk i kartet startstedet (ellers lukkes paneler)
	map.on("click", (e) => brukTrykk(e.latlng) || lukkAlt());
	return map;
}
/** Kartet lages med en gang fila lastes, så delene under (toppene, turene) kan få det med seg. */
const map = initMap();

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
	if (v.status === "fritt")
		return L.divIcon({ className: `vann-marker${valgt}`, html: '<span class="pin pin-fritt"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });
	if (v.status === "usikkert")
		return L.divIcon({ className: `vann-marker${valgt}`, html: '<span class="pin pin-usikkert">?</span>', iconSize: [24, 24], iconAnchor: [12, 12] });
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

// Forbud øverst, deretter fiskekort, usikre vann, fritt fiske og ukjente. Vann du har fisket i løftes litt innenfor sin gruppe.
const REKKEFØLGE = { forbud_vasspest: 2000, forbud_drikkevann: 2000, forbud_annet: 2000, fiskekort: 1000, usikkert: 500, fritt: 200, ukjent_grunneier: 0 };
const zIndeks = (v) => REKKEFØLGE[v.status] + (visesSomFisket(v) ? 500 : 0);

function leggTilVann(vann) {
	for (const v of vann) {
		const s = STATUS[v.status];
		const åpne = (e) => {
			L.DomEvent.stopPropagation(e);
			// Under en gåtur er et trykk på vannet et sted å gå innom
			if (egentur.aktiv) return egentur.leggTil({ lng: v.lng, lat: v.lat, navn: v.navn, id: v.id, vann: true });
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
	if (v.status === "fritt") return "fritt";
	if (v.status === "usikkert") return "usikkert";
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

/** Statusradene som finnes blant vannene (tegnforklaringen og vannlista), og antall vann per rad-id. */
function raderFor(vann) {
	const antall = {};
	for (const v of vann) antall[kategori(v)] = (antall[kategori(v)] ?? 0) + 1;
	// «Ukjent fiskerett» vises ikke i en kommune der alle vann har status fra kommunen
	const rader = statusRader(egne.size > 0, { harFritt: antall.fritt > 0, harUsikkert: antall.usikkert > 0, harUkjent: antall.ukjent > 0 || !antall.fritt });
	return { rader, antall };
}

function visTegnforklaring(vann) {
	const { rader, antall } = raderFor(vann);
	$("#legend-list").innerHTML = tegnforklaringHtml({ rader, antall, skjulte, visFersk, antallFersk: vann.length, visSjø, antallSjø: sjøPlasser.length - antallForslag(sjøPlasser) - antallTips(sjøPlasser), antallSjøForslag: antallForslag(sjøPlasser), antallSjøTips: antallTips(sjøPlasser), harSjø: SJØFISKE, sjøFraKart: !TEKST.sjøregler, harFriluft: Boolean(FRILUFT_SIDE), visFriluft, antallFriluft: friluftOmråder.length, harLakseelver: LAKSEELVER.length > 0, visSkalldyr, skalldyrTekst: skalldyrTekst(), skalldyrRåd: KARMSUNDET_HTML });
	$("#turliste-valg").innerHTML = toppValgHtml(toppkart.vises, toppkart.antall, visStier);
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
	brukFriluftFilter();
}

$("#legend").addEventListener("click", (e) => {
	if (e.target.closest("[data-sjo]")) return veksleSjø();
	if (e.target.closest("[data-vannliste]")) return veksle("#vannliste");
	if (e.target.closest("[data-lakseelver]")) return visLakseelver();
	if (e.target.closest("[data-skalldyr]")) return veksleSkalldyr();
	if (e.target.closest("[data-skalldyr-regler]")) return visSkalldyrRegler();
	if (e.target.closest("[data-tips-plass]")) return plasstips.start();
	if (e.target.closest("[data-friluft]")) return veksleFriluft();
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

// ---------- Vak i vannet (se ringer.js og vaksted.js) ----------
// Eget, ikke-klikkbart lag under markøren for hvert sted; fjernes når ringene er borte.

/** Minste zoom kartet flyr til når et vann åpnes. */
const VANN_ZOOM = 14;
const ELV_ZOOM = 14;
const vannZoom = () => Math.max(map.getZoom(), VANN_ZOOM);
let ringer = [];
let ringerFor = null;

/** Legg et vak på `sted` ({ lng, lat, radiusM } fra finnVaksted), med forsinkelse `vent` sekunder. */
function visVak({ lng, lat, radiusM }, vent = 0) {
	const { el, start } = lagVak(vent);
	const lag = L.marker([lat, lng], {
		icon: L.divIcon({ className: "vak-sted", html: el, iconSize: [0, 0] }),
		interactive: false,
		keyboard: false,
		zIndexOffset: -1000,
	}).addTo(map);
	ringer.push(lag);
	start(
		() => radiusM / meterPerPiksel(map.getZoom(), lat),
		() => {
			lag.remove();
			ringer = ringer.filter((r) => r !== lag);
		},
	);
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
 * Fiskevak: så lenge vannet `v` står åpent, kommer et vak et tilfeldig sted i vannet med ujevne
 * mellomrom (nesteVak), av og til like ved det forrige (`forrige`). Stopper når infoboksen lukkes
 * eller et annet vann åpnes.
 */
function planleggVak(v, forrige = null) {
	clearTimeout(vakTidtaker);
	const { igjen, pause } = nesteVak();
	vakTidtaker = setTimeout(async () => {
		if (!stårÅpen(v.id)) return;
		const sted = await finnVaksted([v.lng, v.lat], meterPerPiksel(map.getZoom(), v.lat), { nær: igjen ? forrige : null });
		if (!stårÅpen(v.id)) return;
		if (sted) visVak(sted);
		planleggVak(v, sted);
	}, pause);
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

/** Noen vak når vannet `v` åpnes, og så et nytt av og til så lenge det står åpent. */
async function visRinger(v) {
	if (ringerAv()) return;
	nyeRinger(v.id);
	// Størrelsen regnes på zoomen kartet flyr til (åpneVann), ikke den det står på nå.
	const steder = await finnVaksteder([v.lng, v.lat], meterPerPiksel(vannZoom(), v.lat), ÅPNE_VENT.length);
	if (ringerFor !== v.id) return; // et annet vann er åpnet i mellomtiden
	steder.forEach((sted, i) => visVak(sted, ÅPNE_VENT[i]));
	planleggVak(v);
}

// ---------- Turer og «Lag egen tur» (turkart.js og egentur.js) ----------
/** Tømmer infoboksen før noe annet enn et vann åpnes der: lukker vannet og panelene (ikke tur og topp). */
function klargjørInfoboks() {
	åpentVann = null;
	åpnetFraListe = null;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend", "#turliste", "#vannliste", "#toppliste"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = null;
	oppfrisk(forrige);
}

/** Vannene og toppene med navn og punkt; punktene i en tur får navn etter dem når Kartverkets stedsnavn ikke svarer. */
const kjenteSteder = async () => [...alleVann, ...(await toppkart.alle())];
const turkart = lagTurkart({
	map,
	toast,
	// Klargjør infoboksen for en tur: lukker vann, topper og paneler
	tømInfoboks: () => {
		toppkart.avvelg();
		klargjørInfoboks();
	},
	lukkAlt,
	åpneTurliste: () => {
		lukkAlt();
		veksle("#turliste");
	},
	nyTur: () => egentur.startNy(),
	endreTur: (id) => egentur.endre(id),
	lastEgneSteder: () => egentur.lastSteder(),
	kjenteSteder,
});

// ---------- Sjøfiske fra land (valg i tegnforklaringen, se sjofiske.js) ----------
const SJØ_NØKKEL = "vis-sjofiske";
/** Tipsene tegnes over sjøplassene med kilde (z −500), men under vannene. */
const TIPS_Z = -400;
let visSjø = false;
try {
	// Valget huskes på tvers av kommunene, men gjelder bare der kommunen har sjøfiskeplasser
	visSjø = SJØFISKE && localStorage.getItem(SJØ_NØKKEL) === "1";
} catch {
	/* privat modus */
}
let sjøPlasser = [];
let sjøLag = null;
/** Markøren for hver sjøplass, så artsfilteret kan skjule og vise dem. */
let sjøMarkører = [];
/** Forslagene ligger ofte ved et friluftsmerke (z 300) og tegnes over det, så det oransje synes. */
const FORSLAG_Z = 400;
/** Merket for en sjøplass (ruta): blå når en kilde nevner fiske, oransje når plassen bare er et forslag. */
const SJØ_IKON = (p) => L.divIcon({ className: `vann-marker sjo-marker${p.forslag ? " sjo-forslag" : ""}`, html: `<span class="pin pin-sjo${p.forslag ? " pin-sjo-forslag" : ""}"></span>`, iconSize: [20, 20], iconAnchor: [10, 10] });

/** Merket for en plass en bruker har tipset om (plasstips.js): lilla, så det skilles fra plassene med kilde. */
const TIPS_IKON = () => L.divIcon({ className: "vann-marker sjo-marker sjo-tips", html: '<span class="pin pin-sjo pin-sjo-tips"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });

/**
 * «Tips om en fiskeplass» i fiskepanelet: brukeren trykker i kartet der plassen er og fyller ut et
 * kort skjema. Tipset vises først når eieren har godkjent det.
 */
const plasstips = lagPlasstips({
	kommune: KOMMUNE_ID,
	boks: $("#tips-boks"),
	dialog: $("#skjema"),
	innhold: $("#skjema-innhold"),
	toast,
	førValg: () => lukkAlt(),
	merk: ({ lat, lng }) => {
		const merke = L.marker([lat, lng], { icon: TIPS_IKON(), interactive: false, keyboard: false }).addTo(map);
		return () => merke.remove();
	},
});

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
		marker: L.marker([p.lat, p.lng], { icon: SJØ_IKON(p), title: p.forslag ? `${p.navn} (forslag)` : p.navn, keyboard: true, zIndexOffset: p.forslag ? FORSLAG_Z : -500 }).on("click", (e) => {
			L.DomEvent.stopPropagation(e);
			if (egentur.aktiv) return egentur.leggTil({ lng: p.lng, lat: p.lat, navn: p.navn, id: p.id });
			åpneSjø(p);
		}),
	}));
	for (const m of sjøMarkører) if (m.plass.tips) m.marker.setIcon(TIPS_IKON()).setZIndexOffset(TIPS_Z);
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

// ---------- Friluftsområder (valg i tegnforklaringen, se friluft.js) ----------
let visFriluft = Boolean(FRILUFT_SIDE);
try {
	// På til brukeren slår det av
	visFriluft = Boolean(FRILUFT_SIDE) && localStorage.getItem(FRILUFT_NØKKEL) !== "0";
} catch {
	/* privat modus */
}
let friluftOmråder = [];
let friluftLag = null;
/** Markøren for hvert område, så `brukFriluftFilter` kan skjule og vise dem. */
let friluftMarkører = [];
/** Områder uten veibeskrivelse står ved et stedsnavn og får stiplet kant (omtrentlig sted). */
const FRILUFT_IKON = (o) => L.divIcon({ className: "friluft-marker", html: `<span class="pin pin-friluft${o.omtrentlig ? " pin-omtrentlig" : ""}"></span>`, iconSize: [20, 20], iconAnchor: [10, 10] });

/** Viser eller skjuler friluftsområdene i kartet etter `visFriluft`. */
async function tegnFriluft() {
	friluftLag?.remove();
	friluftLag = null;
	friluftMarkører = [];
	if (!FRILUFT_SIDE) return;
	if (!friluftOmråder.length) friluftOmråder = await lastFriluft();
	if (!visFriluft) return;
	friluftMarkører = friluftOmråder.map((område) => ({
		område,
		marker: L.marker([område.lat, område.lng], { icon: FRILUFT_IKON(område), title: område.navn, keyboard: true, zIndexOffset: 300 }).bindPopup(friluftHtml(område), { maxWidth: 260 }),
	}));
	friluftLag = L.layerGroup().addTo(map);
	brukFriluftFilter();
}

/**
 * Er området også en sjøfiskeplass som vises nå (`friluft` i sjofiske.json), står bare fiskeplassen i
 * kartet, så stedet ikke får to merker (eieren 2026-12-23). Fiskeplassen lenker til områdesiden.
 */
function brukFriluftFilter() {
	if (!friluftLag) return;
	const somFiskeplass = new Set(sjøMarkører.filter(({ plass }) => erSjøSynlig(plass)).map(({ plass }) => plass.friluft));
	for (const { område, marker } of friluftMarkører) {
		if (somFiskeplass.has(område.id)) friluftLag.removeLayer(marker);
		else friluftLag.addLayer(marker);
	}
}

async function veksleFriluft() {
	visFriluft = !visFriluft;
	try {
		localStorage.setItem(FRILUFT_NØKKEL, visFriluft ? "1" : "0");
	} catch {
		/* privat modus */
	}
	await tegnFriluft();
	visTegnforklaring(alleVann);
}

// ---------- Krabbe og hummer (valg i tegnforklaringen, se skalldyr.js) ----------
let visSkalldyr = false;
try {
	visSkalldyr = localStorage.getItem(SKALLDYR_NØKKEL) === "1";
} catch {
	/* privat modus */
}
let skalldyrData = null;
let skalldyrLag = null;
/** Feltene ligger under fredningsområdene, og begge under vannflatene og markørene (overlayPane er 400). */
const SKALLDYR_FLATER = { felt: 390, fredet: 395 };
for (const [navn, z] of Object.entries(SKALLDYR_FLATER)) map.createPane(`skalldyr-${navn}`).style.zIndex = z;

/** Sant når trykket i kartet ble brukt til å peke ut et punkt (tips, startsted eller egen tur). */
const brukTrykk = (punkt) => plasstips.trykk(punkt) || vei.trykk(punkt) || egentur.trykk(punkt);

/** Én flate i kartet med navnelapp og vindu. Mens du peker ut punkter i kartet, brukes trykket til det. */
function skalldyrFlate(type, område, lapp, html) {
	return L.polygon(område.områder, { pane: `skalldyr-${type}`, className: `skalldyr-flate skalldyr-${type}${område.lokalt ? " skalldyr-lokalt" : ""}` })
		.bindTooltip(lapp, { permanent: true, direction: "center", className: `skalldyr-lapp skalldyr-lapp-${område.lokalt ? "lokalt" : type}`, interactive: false })
		.on("click", (e) => {
			L.DomEvent.stopPropagation(e);
			if (brukTrykk(e.latlng)) return;
			L.popup({ maxWidth: 250, autoPanPaddingTopLeft: [10, 70], autoPanPaddingBottomRight: [70, 10] }).setLatLng(e.latlng).setContent(html).openOn(map);
		});
}

/** Viser eller skjuler områdene for krabbe og hummer etter `visSkalldyr`. */
async function tegnSkalldyr() {
	skalldyrLag?.remove();
	skalldyrLag = null;
	if (!visSkalldyr) return;
	skalldyrData ??= await lastSkalldyr();
	if (!skalldyrData) return toast("Områdene for krabbe og hummer hentes fra nettet. Prøv igjen når du har dekning.");
	skalldyrLag = L.layerGroup([
		...skalldyrData.felt.map((f) => skalldyrFlate("felt", f, f.lokalt ? `${artTekst(f)} (lokalt tips)` : artTekst(f), feltHtml(f))),
		...skalldyrData.fredet.map((o) => skalldyrFlate("fredet", o, "Hummerfredning", fredetHtml(o))),
		...KARMSUNDET_GRENSER.map(({ linje, lapp }) =>
			L.polyline(linje, { pane: "skalldyr-fredet", className: "skalldyr-grense", interactive: false })
				.bindTooltip(lapp, { permanent: true, direction: "center", className: "skalldyr-lapp skalldyr-lapp-grense", interactive: false })),
	]).addTo(map);
}

/** Sier fra når kommunen ikke har noen egne områder, så et tomt kart ikke leses som at det ikke er krabbe der. */
function skalldyrTekst() {
	if (!skalldyrData || feltIKommunen(skalldyrData, KOMMUNENR)) return "";
	return `Fiskeridirektoratet har ingen registrerte områder for krabbe eller hummer ${I_KOMMUNEN}. Kartet viser dem i nabokommunene${harLokaltTips(skalldyrData, KOMMUNENR) ? ", og et lokalt tips i lilla" : ""}.`;
}

async function veksleSkalldyr() {
	visSkalldyr = !visSkalldyr;
	try {
		localStorage.setItem(SKALLDYR_NØKKEL, visSkalldyr ? "1" : "0");
	} catch {
		/* privat modus */
	}
	await tegnSkalldyr();
	visTegnforklaring(alleVann);
}

/** Åpner «Regler & kort» ved avsnittet om krabbe og hummer, fra fiskemenyen og fra vinduet i kartet. */
function visSkalldyrRegler() {
	map.closePopup();
	veksle("#regler");
	$("#skalldyr")?.scrollIntoView({ block: "start" });
}
map.getContainer().addEventListener("click", (e) => e.target.closest("[data-skalldyr-regler]") && visSkalldyrRegler());

/** Flo og fjære for sjøplassen som er åpen (byttes mellom i dag og i morgen uten ny henting). */
let tidevann = null;
document.addEventListener("click", (e) => {
	const knapp = e.target.closest("#sheet-content [data-tidevann-dag]");
	if (!knapp || !tidevann) return;
	$("#sheet-content [data-tidevann]").innerHTML = tidevannHtml(tidevann, Date.now(), Number(knapp.dataset.tidevannDag));
});

function åpneSjø(p, fane = "info") {
	tell("sjo", p.id);
	turkart.avvelg();
	toppkart.avvelg();
	åpentVann = p;
	arkBilder.frigi();
	for (const panel of ["#logg", "#kilder", "#regler", "#fisketider", "#legend", "#turliste", "#vannliste", "#toppliste"]) lukkPanel(panel);
	const forrige = valgtId;
	valgtId = p.id;
	oppfrisk(forrige);
	$("#sheet-content").innerHTML = sjøArkHtml(p, { veiValg: veiValgHtml(p), se3d: lenke3d(p), område: friluftOmråder.find((o) => o.id === p.friluft) });
	visFane(fane);
	oppdaterAntall(p);
	hentNå().then((ny) => ny && åpentVann === p && oppdaterFellesNå());
	// Arter du har logget her, med i fiskelisten (merket «Din fangst»)
	query("SELECT DISTINCT art FROM fangster WHERE vann_id = ?", [p.id]).then((rader) => {
		const el = $("#sheet-content [data-sjo-arter]");
		if (!el || åpentVann !== p || !rader.length) return;
		el.innerHTML = sjøArterHtml(p, rader.map((r) => r.art));
	});
	visStedsvær($("#sheet-content"), p);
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

// ---------- Topper og topptelling (tillegg; kartet og infoboksen i toppkart.js) ----------
const toppkart = lagToppkart({
	map,
	toast,
	klargjørInfoboks: () => {
		turkart.avvelg();
		klargjørInfoboks();
	},
	// Under en gåtur er et trykk på toppen et sted å gå innom
	påTrykk: (t) => {
		if (!egentur.aktiv) return false;
		egentur.leggTil({ lng: t.lng, lat: t.lat, navn: t.navn });
		return true;
	},
	påValgEndret: () => visTegnforklaring(alleVann),
	turerTil: async (t) => (await lastToppturer()).get(t.id) ?? [],
	åpneTur: (id) => turkart.åpneForslagFraAdresse(id),
});

const egentur = lagEgenTur({ map, toast, turkart, toppkart, kjenteSteder, lukkAlt, skjulVei: () => vei.skjul() });

// ---------- Infoboks for ett vann ----------
function oppfrisk(id) {
	const l = lag.get(id);
	if (!l) return;
	l.marker.setIcon(markerIcon(l.vann));
	l.marker.setZIndexOffset(zIndeks(l.vann));
	l.flate?.setStyle(flateStil(l.vann));
}

let åpentVann = null;
/** Lista («#vannliste» eller «#toppliste») det som står åpent, ble valgt i: da går «Lukk» tilbake dit. Ellers null. */
let åpnetFraListe = null;
const arkBilder = bildeGruppe();

async function oppdaterAntall(v) {
	const n = await antallFor(v.id);
	for (const el of document.querySelectorAll("#sheet-content [data-antall]")) el.textContent = n[el.dataset.antall] ? `(${n[el.dataset.antall]})` : "";
}

/** Snittvekten i vannet av dine egne fangster og dem andre har delt (snittvekt.js). */
async function oppdaterSnittvekt(v) {
	const fangster = await query("SELECT art, vekt_gram, delt_vekt_gram FROM fangster WHERE vann_id = ? AND vekt_gram IS NOT NULL ORDER BY dato DESC", [v.id]);
	const el = $("#sheet-content [data-snittvekt]");
	if (el && åpentVann === v) el.innerHTML = snittvektHtml(v.id, fangster, { delte: delteVekter(v.id, kjenteArter(v)) });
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

function åpneVann(v, fane = "info", fraListe = false) {
	åpnetFraListe = fraListe ? "#vannliste" : null;
	// Et vann som åpnes fra loggen eller en lenke skal synes i kartet, også når ferskvannsfiske er av
	if (!visFersk) {
		settVisFersk(true);
		visTegnforklaring(alleVann);
	}
	turkart.avvelg();
	toppkart.avvelg();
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
	lukkPanel("#vannliste");

	$("#sheet-content").innerHTML = vannArkHtml(v, { egen: egenSone(v), veiValg: veiValgHtml(v), se3d: lenke3d(v) });
	tell("vann", v.id);
	visFane(fane);
	oppdaterAntall(v);
	oppdaterSnittvekt(v);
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
	åpnetFraListe = null;
	arkBilder.frigi();
	const forrige = valgtId;
	valgtId = null;
	oppfrisk(forrige);
	turkart.avvelg();
	toppkart.avvelg();
	history.replaceState(null, "", location.pathname);
}

// ---------- Regler & fiskekort (tekstene i regler.js) og panelene ----------
function visRegler(info) {
	$("#regler-content").innerHTML = reglerHtml(info?.lagring);
}

/** «Lakseelver og fisketider» i fiskemenyen: åpner «Regler & kort» ved avsnittet om elvene. */
function visLakseelver() {
	veksle("#regler");
	$("#lakseelver")?.scrollIntoView({ block: "start" });
}

// «Vis i kartet» ved en lakseelv: kartet flytter seg dit, og en merkelapp viser navnet til du trykker et annet sted
$("#regler-content").addEventListener("click", (e) => {
	const elv = LAKSEELVER.find((l) => l.navn === e.target.closest("[data-elv]")?.dataset.elv);
	if (!elv) return;
	lukkAlt();
	map.setView([elv.lat, elv.lng], ELV_ZOOM);
	L.popup({ autoPan: false }).setLatLng([elv.lat, elv.lng]).setContent(`<b>${esc(elv.navn)}</b><br>Fisket kan være delt i soner. Se fiskekortet.`).openOn(map);
});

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
		if (sel === "#turliste") visTurlista();
		if (sel === "#vannliste") visVannliste();
		if (sel === "#toppliste") visToppliste();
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
	lukkPanel("#vannliste");
	lukkPanel("#toppliste");
	if (location.hash === "#regler") history.replaceState(null, "", location.pathname);
}

$("#nav-fisketider").addEventListener("click", () => veksle("#fisketider"));
$("#nav-regler").addEventListener("click", () => veksle("#regler"));
$("#fiske-knapp").addEventListener("click", () => veksle("#legend"));
$("#nav-logg").addEventListener("click", () => veksle("#logg"));
$("#turer-knapp").addEventListener("click", () => veksle("#turliste"));

// ---------- Vannlista (vannliste.js): velg et vann uten å lete i kartet ----------
/** Hvor langt ned i lista (vannlista eller topplista) brukeren var da noe ble åpnet, så «Lukk» kommer tilbake dit. */
let listeRull = 0;

/** Tegner vannlista på nytt (status, egne merkinger og «fisket» kan ha endret seg) og beholder søket og de åpne gruppene. */
function visVannliste() {
	const åpne = åpneGrupper($("#vannliste-content"));
	$("#vannliste-content").innerHTML = vannlisteHtml(alleVann, { rader: raderFor(alleVann).rader, kategori, egenSone, fisket, åpne, nær: nærFra["#vannliste"] });
	filtrerVannliste($("#vannliste-content"), $("#vannliste-søk").value);
}
$("#vannliste-søk").addEventListener("input", (e) => filtrerVannliste($("#vannliste-content"), e.target.value));
$("#vannliste-content").addEventListener("click", (e) => {
	const v = lag.get(e.target.closest("[data-vann]")?.dataset.vann)?.vann;
	if (!v) return;
	listeRull = $("#vannliste").scrollTop;
	åpneVann(v, "info", true);
});

// ---------- «Nærmest meg» i vannlista, topplista og turlista (naermeg.js) ----------
/** Posisjonen listene er sortert etter ({ lng, lat }), eller null når lista er gruppert som vanlig. */
const nærFra = { "#vannliste": null, "#toppliste": null, "#turliste": null };
const TEGN_LISTE = { "#vannliste": () => visVannliste(), "#toppliste": () => visToppliste(), "#turliste": () => turkart.visListe(nærFra["#turliste"]) };
document.addEventListener("click", async (e) => {
	const knapp = e.target.closest("[data-naer]");
	if (!knapp) return;
	const liste = knapp.dataset.naer;
	if (liste === "#turliste") {
		turerNærmestFørst = !nærFra[liste];
		visTurstatus("");
	}
	if (nærFra[liste]) nærFra[liste] = null;
	else {
		knapp.disabled = true;
		knapp.textContent = "Finner deg …";
		nærFra[liste] = await hentPosisjon().catch((err) => void toast(err.message) ?? null);
		knapp.disabled = false;
		knapp.textContent = "Nærmest meg";
	}
	knapp.setAttribute("aria-pressed", String(nærFra[liste] !== null));
	await TEGN_LISTE[liste]();
});

// ---------- Turlista: turene som starter nærmest deg, øverst når lista åpnes (eieren 2026-12-28) ----------
/** Usann når brukeren selv har slått av «Nærmest meg» i turlista; gjelder til appen lastes på nytt. */
let turerNærmestFørst = true;
/** Har du flyttet deg mindre enn dette, tegnes ikke lista på nytt. */
const FLYTTET_M = 100;
/** Hvor langt ned i turlista brukeren var da en tur ble åpnet, så «Lukk» kommer tilbake dit. */
let turlisteRull = 0;

function visTurstatus(tekst) {
	$("#turliste-status").textContent = tekst;
	$("#turliste-status").hidden = !tekst;
}

/**
 * Tegner turlista med en gang, og sorterer den etter posisjonen når den er funnet. Får ikke appen
 * posisjonen, blir turene stående etter slag. Åpner brukeren en gruppe imens, flyttes ikke lista.
 */
async function visTurlista() {
	const før = nærFra["#turliste"];
	const tegnet = turkart.visListe(før);
	if (!turerNærmestFørst) return tegnet;
	const knapp = $('[data-naer="#turliste"]');
	const åpneFør = åpneGrupper($("#turliste-content")).size;
	if (!før) {
		knapp.disabled = true;
		visTurstatus("Finner turene som starter nærmest deg …");
	}
	const her = await hentPosisjon().catch(() => null);
	await tegnet;
	knapp.disabled = false;
	// Slått av «Nærmest meg» mens posisjonen ble hentet
	if (!turerNærmestFørst) return;
	if (!her) return visTurstatus(før ? "" : "Fant ikke posisjonen din, så turene er gruppert i stedet.");
	visTurstatus("");
	if (før ? avstandM(før, her) < FLYTTET_M : åpneGrupper($("#turliste-content")).size > åpneFør) return;
	nærFra["#turliste"] = her;
	knapp.setAttribute("aria-pressed", "true");
	await turkart.visListe(her);
}
// I fangefasen: turen åpnes av en lytter på dokumentet, som lukker lista
$("#turliste-content").addEventListener("click", () => (turlisteRull = $("#turliste").scrollTop), true);
$("#turliste [data-toppliste]").addEventListener("click", () => veksle("#toppliste"));

// ---------- Topplista (toppliste.js): toppene i kommunen, de med tur øverst ----------
/** Turene appen har til toppene (turforslag og kommunens turer), regnet ut første gang de trengs. */
let toppturer = null;
async function lastToppturer() {
	toppturer ??= turerTilTopper(await toppkart.alle(), await lastTurforslag(), await lastKommuneturer());
	return toppturer;
}

/** Tegner topplista på nytt (besøkene kan ha endret seg) og beholder søket og de åpne gruppene. */
async function visToppliste() {
	const åpne = åpneGrupper($("#toppliste-content"));
	const [topper, turer] = [await toppkart.alle(), await lastToppturer()];
	$("#toppliste-content").innerHTML = topplisteHtml(topper, { turer, besøkte: toppkart.besøkte, åpne, nær: nærFra["#toppliste"] });
	filtrerVannliste($("#toppliste-content"), $("#toppliste-søk").value);
}
$("#toppliste-søk").addEventListener("input", (e) => filtrerVannliste($("#toppliste-content"), e.target.value));
$("#toppliste-content").addEventListener("click", async (e) => {
	const id = e.target.closest("[data-topp-id]")?.dataset.toppId;
	if (!id) return;
	listeRull = $("#toppliste").scrollTop;
	await toppkart.åpneId(id);
	åpnetFraListe = "#toppliste";
});
$("#turliste-valg").addEventListener("click", (e) => {
	if (e.target.closest("[data-topp]")) toppkart.veksle();
	if (e.target.closest("[data-stilag]")) {
		visStier = !visStier;
		lagreVisStilag(visStier);
		visStilag();
		e.target.closest("[data-stilag]").setAttribute("aria-pressed", String(visStier));
	}
});
// ---------- Eierens knapp: det som venter på godkjenning ----------

/** Så ofte spørres serveren på nytt når appen hentes fram igjen. */
const VENTER_SJEKK_MS = 10 * 60 * 1000;
let venterSjekket = 0;

/**
 * Viser knappen til godkjenningssiden på enheten der eierens nøkkel er lagt inn, med tallet på det
 * som venter. Andre ser aldri knappen: uten nøkkel spørres ikke serveren.
 */
async function visVenter() {
	if (Date.now() - venterSjekket < VENTER_SJEKK_MS) return;
	venterSjekket = Date.now();
	const svar = await hentVenterAntall();
	if (!svar) return;
	const { tall, tekst } = venterTekst(svar);
	const knapp = $("#godkjenn-knapp");
	knapp.hidden = false;
	knapp.title = tekst;
	knapp.setAttribute("aria-label", tekst);
	$("#godkjenn-tall").textContent = tall;
	$("#godkjenn-tall").hidden = !tall;
}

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
});
// Backup, gjenoppretting og «Flytt til ny telefon» i Min logg (flytt.js)
kobleFlytting({ toast, påEndring });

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
			<input name="kilde" maxlength="200" placeholder="${esc(TEKST.merkSoneEksempel ?? "")}">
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
		await oppdaterSnittvekt(åpentVann);
	}
	if (!$("#logg").hidden) await visMinLogg();
	await tegnFangstpunkt();
	// Toppbesøk kan ha kommet fra en backup
	await toppkart.lastBesøk();
	if (toppkart.vises) toppkart.tegn();
}
/**
 * Lukker det som er åpent; en åpen tur lukkes tilbake til turlista, ikke helt ut (eieren 2026-12-21),
 * og et vann eller en topp som ble valgt i vannlista eller topplista, tilbake til den.
 */
function lukkÅpent() {
	const fraTur = !$("#sheet").hidden && $("#sheet").classList.contains(SHEET_TUR);
	const fraListe = $("#sheet").hidden ? null : åpnetFraListe;
	lukkAlt();
	if (fraTur) {
		veksle("#turliste");
		$("#turliste").scrollTop = turlisteRull;
		turlisteRull = 0;
	}
	if (fraListe) {
		veksle(fraListe);
		$(fraListe).scrollTop = listeRull;
	}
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

// ---------- Følg meg på turen (folgmeg.js) og nødhjelp (nodhjelp.js) ----------
const følgMeg = lagFølgMeg({
	map,
	toast,
	førStart: () => {
		lukkAlt();
		userMarker?.remove();
		userMarker = null;
	},
});
document.addEventListener("click", (e) => e.target.closest("[data-folg-tur]") && følgMeg.start(turkart.åpen()));
kobleNødhjelp({ toast });

// ---------- Del stedet eller turen som er åpen (del.js) ----------
$("[data-del-sted]").addEventListener("click", () => {
	const lenke = delLenke({ kommune: KOMMUNE_ID, anker: location.hash, lenke3d: $("#sheet-content a[data-se-3d].secondary:not([href*='fly=1'])")?.getAttribute("href") });
	if (lenke) delSted({ navn: $("#sheet-content h2").textContent.trim(), lenke, toast });
});

// ---------- Min posisjon ----------
$("#locate").addEventListener("click", () => {
	if (følgMeg.aktiv) return følgMeg.sentrer();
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

/** Tar bort «Henter vannene …» (index.html) når vannene er tegnet, eller når oppstarten har feilet. */
const skjulLaster = () => $("#laster")?.remove();

async function init() {
	visRegler(null);
	if (location.hash === "#regler") åpnePanel("#regler");

	let info, vann;
	try {
		info = await klar;
	} catch (e) {
		skjulLaster();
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
	if (!vann.length) toast(info.frakoblet ? `Vannene i ${KOMMUNE_NAVN} er ikke lastet ennå – koble til nett én gang.` : "Ingen vann er lastet inn ennå.", 6000);
	if (info.lagring === "minne") console.warn("OPFS er ikke tilgjengelig; data lagres ikke lokalt.");

	// Minste vann sist, så de ligger øverst og kan klikkes
	alleVann = vann;
	await lastEgneSoner().catch(() => {});
	await lastFisket().catch(() => {});
	leggTilVann(vann.reverse());
	skjulLaster();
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
	initLogg({ map, vann: new Map([...vann, ...sjøPlasser].map((v) => [v.id, v])), åpneVann: åpne, åpneTopp: (id) => toppkart.åpneId(id), toast, lagring: info.lagring, påEndring, påDelt: () => åpentVann && oppdaterSnittvekt(åpentVann), visSjø: () => visSjø });
	// Godkjente arter, fangstrapporter og varsler fra brukerne, og delte fangster som venter på nett
	startDeling(() => {
		oppdaterFellesNå();
		if (åpentVann) oppdaterSnittvekt(åpentVann);
	});
	visVenter();
	document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && visVenter());
	tell("start");
	turkart.delEiersTurer();
	addEventListener("online", turkart.delEiersTurer);
	toppkart.synkToppliste();
	addEventListener("online", toppkart.synkToppliste);
	oppdaterBackupVarsel();

	await tegnSjø();
	await tegnFriluft();
	await tegnSkalldyr();
	visTegnforklaring(alleVann);
	// Fra 3D: tilbake fra en tur går til turlista (#turer). Nettleserens egen tilbakeknapp går til turen som var åpen
	const tur = location.hash.match(/^#tur-(\d+)(?:-(\d+))?$/);
	if (tur) await turkart.åpneTurFraAdresse(Number(tur[1]), tur[2] ? Number(tur[2]) : -1);
	const brukertur = location.hash.match(/^#(egentur|fellestur)-(\d+)$/);
	if (brukertur?.[1] === "egentur") await turkart.åpneEgenTurFraAdresse(Number(brukertur[2]));
	if (brukertur?.[1] === "fellestur") await turkart.åpneFellesTurFraAdresse(Number(brukertur[2]));
	if (location.hash === "#turer") {
		veksle("#turliste");
		// Lista er åpnet; adressen skal ikke åpne den igjen når den er lukket
		history.replaceState(null, "", location.pathname);
	}
	if (location.hash === "#vannliste") veksle("#vannliste");
	if (location.hash === "#toppliste") veksle("#toppliste");
	const forslag = location.hash.match(/^#forslag-([a-z0-9-]+)$/);
	if (forslag) await turkart.åpneForslagFraAdresse(forslag[1]);
	// Fra 3D eller Min logg: vis toppene og åpne toppen
	const topp = location.hash.match(/^#topp-(t\d+)$/);
	if (topp && !toppkart.vises) toppkart.slåPå();
	await toppkart.lastBesøk();
	await toppkart.tegn();
	if (topp) toppkart.åpneId(riktigId(topp[1]));
	visTegnforklaring(vann);
	const m = location.hash.match(/^#vann-([a-z0-9-]+)$/);
	const vannId = m && riktigId(m[1]);
	if (vannId && lag.has(vannId)) åpneVann(lag.get(vannId).vann);
	const sjø = location.hash.match(/^#((?:sjo|tips)-\d+)$/);
	if (sjø) {
		const p = (await lastSjøplasser()).find((x) => x.id === sjø[1]);
		if (p) åpneSjø(p);
	}
}

følgFilmer();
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
	const registrer = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
	// kommune.js venter på kommunens innstillinger før denne fila kjører, og da kan siden alt være ferdig lastet
	if (document.readyState === "complete") registrer();
	else window.addEventListener("load", registrer);
	// Ny versjon av appen har tatt over: last siden på nytt én gang, så gamle og nye
	// filer ikke blandes. Ikke mens et skjema er åpent – da kan man miste det man skrev.
	const haddeKontroller = !!navigator.serviceWorker.controller;
	// Første besøk: service workeren tar over etter at kommunens datafiler er hentet. Hent dem en gang
	// til, så de blir lagret og appen virker uten nett alt etter første besøk.
	if (!haddeKontroller) navigator.serviceWorker.addEventListener("controllerchange", () => DATAFILER.forEach((fil) => fetch(fil).catch(() => {})), { once: true });
	let lastetPåNytt = false;
	navigator.serviceWorker.addEventListener("controllerchange", () => {
		if (!haddeKontroller || lastetPåNytt) return;
		if (document.querySelector("#skjema")?.open) return toast("Appen er oppdatert – last siden på nytt når du er ferdig.", 8000);
		lastetPåNytt = true;
		location.reload();
	});
}
