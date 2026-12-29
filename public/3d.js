// «Se i 3D» – prototype. Ett vann i 3D med terreng, flyfoto og sol for et valgt klokkeslett i dag.
// Egen side (/3d.html?vann=<id>) som ikke påvirker appen. Krever nett: flisene fra Esri og AWS
// lagres ikke for bruk uten nett (Esris vilkår), og service workeren rører dem ikke.
// Plan og valg: plans/3d-visning.md.
// Sida er delt i flere filer: 3d-felles.js (tilstand og konstanter), 3d-himmel.js (sol og vær),
// 3d-fliser.js (kartbildene), 3d-ringer.js, 3d-fly.js (veien og kameraet), 3d-turer.js og 3d-navn.js
// (navnelappene rundt det som vises og langs flyturen).
import { $, fargeFor, kantFor, prikkStil, FART, FLY_TIL_MS, FLYFOTO_MAKS_ZOOM, FLYFOTO_PROTOKOLL, KARMØY_SENTRUM, KOMMUNE_UTSNITT, MELDING_MS, NABO_MIN_ZOOM, NATTLYS_MAKS_ZOOM, NATTLYS_PROTOKOLL, NÆRBILDE, OVERSIKT, OVERSIKT_LUFT_PX, PANEL_SAMMEN_NØKKEL, settTilbake, STILAG_PROTOKOLL, TERRENG_FORSTERKNING, TERRENG_MAKS_ZOOM, TERRENG_PROTOKOLL, tilstand, TREFF_PX, visMelding } from "/3d-felles.js";
import { hentFlyfoto, hentNattlys, hentTerreng } from "/3d-fliser.js";
import { byttAvstand, flyr, flyrVeien, lesAvstand, lesFart, RUTE_FARGE_3D, RUTE_KANT_3D_OPASITET, ruteFraAdressen, settAvstand, startFly, startTid, startVeiFly, stoppFly, stoppTid, stoppVeiFly, tidRaf, vei, veiFra, velgFart, visVeien, visVeiValg } from "/3d-fly.js";
import { kobleNavn, skjulNavn, visNavnRundt } from "/3d-navn.js";
import { hentVær, oppdaterSol, REGN_LAG, settNå, snuVindpil } from "/3d-himmel.js";
import { værTekst } from "/3d-lys.js";
import { ringerFor, ringerFor3d, visRinger3d } from "/3d-ringer.js";
import { visForslag3d, visGåtur3d, visTopp3d, visTopper3d, visTurer3d } from "/3d-turer.js";
import { lastVann, statusTekst, vannSomGeojson } from "/3d-vann.js";
import { klar, query } from "/db.js";
import { tell } from "/deling.js";
import { kobleFeilfanger } from "/feilfanger.js";
import { esc, KARMØY_OMRÅDE, målAv, visDato } from "/felles.js";
import { gåturFraAdresse } from "/gatur.js";
import { ikon } from "/ikoner.js";
import { APP_NAVN } from "/kommune.js";
import { avstandM, RUTE_KANT } from "/rute.js";
import { hindreSidezoom } from "/sidezoom.js";
import { lastSjøplasser } from "/sjofiske.js";
import { glitterSkala, MÅKE_FULL_ZOOM_3D, settMåkeZoom } from "/sjopynt.js";
import { lastTopper, TOPP_BESØKT_FARGE, TOPP_FARGE, TOPP_MIN_ZOOM } from "/topper.js";
import { hentStiflis, STILAG_MAKS_ZOOM_3D, STILAG_MIN_ZOOM, visStilagValgt } from "/stilag.js";
import { TUR_FARGE, TUR_KANT } from "/turer.js";
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";

hindreSidezoom();
kobleFeilfanger({ vis: visMelding, tell });

/** Høyere oppløsning gir lite synlig forskjell, men flere piksler per bilde og mer hakking. */
const MAKS_PIKSELTETTHET = 1.5;

/** Så lenge venter 3D på databasen med vannene før kartet vises uten dem. */
const DATABASE_TIDSFRIST_MS = 8000;

const KILDE_FLYFOTO = 'Flyfoto: <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Vantor, Earthstar Geographics, GIS User Community';
const KILDE_NATTLYS =
	'Nattlys: <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api" target="_blank" rel="noopener">NASA GIBS</a>, VIIRS Night Lights 2016 (Suomi NPP); lysprikkene er simulert ut fra den';
const KILDE_TERRENG =
	'Høyde: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a> (AWS, ' +
	'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen m.fl.</a>), ' +
	'her <a href="https://www.kartverket.no/" target="_blank" rel="noopener">© Kartverket</a> 10 m terrengmodell (CC BY 4.0)';

// ---------- Valgt vann ----------
function lagMarkørElement(v) {
	const el = document.createElement("div");
	el.className = "markør3d";
	el.innerHTML = `<span class="navn">${esc(v.navn)}</span><span class="stang"></span><span class="fot${v.egen ? " egen" : ""}" style="${esc(prikkStil(v))}"></span>`;
	return el;
}

/**
 * Navnelapper for de nærmeste vannene rundt det valgte, så du kan trykke deg videre i 3D
 * (eieren 2026-12-16). Ved en sjøplass er naboene de andre sjøplassene.
 */
function visNaboer(v) {
	if (!v) return skjulNavn();
	visNavnRundt({ punkter: [[v.lng, v.lat]], slag: v.sjø ? "sjø" : "vann", uten: [v.id] });
}

// ---------- Dine fangster ----------
// Fangstene ligger bare på telefonen (SQLite i OPFS, som «Min logg»). Fangster med lagret
// fiskeplass vises med 🐟 der de ble tatt; antallet i vannet står under navnet (eieren 2026-12-17).

/** Fangstmerker vises bare så nær det valgte vannet, og høyst så mange (hvert merke flyttes i hvert bilde). */
const FANGST_RADIUS_M = 5000;
const FANGST_MAKS = 40;
let fangster = [];
let fangstMarkører = [];

/** Henter fangstene fra den lokale databasen. Går det ikke (f.eks. ingen lagring), vises ingen. */
async function hentFangster() {
	try {
		fangster = await query("SELECT id, vann_id, vann_navn, dato, art, vekt_gram, lengde_cm, lat, lng FROM fangster ORDER BY dato DESC");
	} catch {
		fangster = [];
	}
	visFangster(tilstand.valgt);
}

/** «Ørret · 450 g · 12. juni 2026, 18:30 · Stakkestadvatnet» */
function fangstTekst(f) {
	return [f.art, målAv(f), visDato(f.dato), f.vann_navn].filter(Boolean).join(" · ");
}

function visFangster(v) {
	for (const m of fangstMarkører) m.remove();
	fangstMarkører = [];
	const linje = $("#vann-fangster");
	linje.hidden = true;
	if (!v) return;
	const her = fangster.filter((f) => f.vann_id === v.id);
	if (her.length) {
		linje.innerHTML = `${ikon("fisk", 16)} ${her.length === 1 ? "1 fangst" : `${her.length} fangster`} her · siste ${esc(visDato(her[0].dato.slice(0, 10)))}`;
		linje.hidden = false;
	}
	const nære = fangster.filter((f) => f.lat != null && f.lng != null && avstandM(v, f) <= FANGST_RADIUS_M).slice(0, FANGST_MAKS);
	for (const f of nære) {
		const el = document.createElement("button");
		el.type = "button";
		el.className = "fangst3d";
		el.innerHTML = ikon("fisk", 16);
		el.title = fangstTekst(f);
		el.setAttribute("aria-label", `Din fangst: ${fangstTekst(f)}`);
		el.addEventListener("click", (e) => {
			e.stopPropagation();
			visMelding(`Din fangst: ${fangstTekst(f)}`, MELDING_MS);
		});
		fangstMarkører.push(new maplibregl.Marker({ element: el }).setLngLat([f.lng, f.lat]).addTo(tilstand.kart));
	}
}

function visValgt(v) {
	tilstand.valgt = v;
	tilstand.topp = null;
	$("#vann-navn").textContent = v ? v.navn : "Se i 3D";
	$("#vann-status").innerHTML = v ? `<span class="status-prikk${v.egen ? " egen" : ""}" style="${esc(prikkStil(v))}"></span>${esc(statusTekst(v))}` : "Trykk på et vann";
	document.title = v ? `${v.navn} i 3D – ${APP_NAVN}` : `Se i 3D – ${APP_NAVN}`;
	// Tilbake til kartet med samme vann åpent (app.js åpner #vann-<id>)
	settTilbake(!v ? "/" : v.sjø ? `/#${encodeURIComponent(v.id)}` : `/#vann-${encodeURIComponent(v.id)}`);
	tilstand.markør?.remove();
	tilstand.markør = null;
	if (tilstand.kart.getLayer("vann-ring")) tilstand.kart.setFilter("vann-ring", ["!=", ["get", "id"], v?.id ?? ""]);
	// Toppen som var åpen (visTopper3d), har ikke merket sitt lenger og får prikken igjen
	if (tilstand.kart.getLayer("topp")) tilstand.kart.setFilter("topp", null);
	visNaboer(v);
	visFangster(v);
	if (!v) return;
	tilstand.markør = new maplibregl.Marker({ element: lagMarkørElement(v), anchor: "bottom" }).setLngLat([v.lng, v.lat]).addTo(tilstand.kart);
}

function velgVann(id) {
	const v = tilstand.alleVann.find((x) => x.id === id) ?? tilstand.sjøPlasser.find((x) => x.id === id);
	if (!v) return;
	stoppFly();
	tilstand.tur3d = null;
	vei.skjul();
	history.replaceState(null, "", `?vann=${encodeURIComponent(id)}`);
	visValgt(v);
	visMelding("");
	// Ringene når kameraet har landet (flyTo er ikke i gang ennå før neste bilde, så isMoving() hjelper
	// ikke her). ringerFor3d settes først, så en avbrutt flytur til et annet vann ikke gir ringer der.
	ringerFor(v.id);
	tilstand.kart.flyTo({ center: [v.lng, v.lat], ...NÆRBILDE, duration: FLY_TIL_MS });
	tilstand.kart.once("moveend", () => ringerFor3d === v.id && visRinger3d(v));
	oppdaterSol();
}

/** Rydder bort det som er valgt (vann, topp, tur og veien dit) før noe annet enn et vann vises. */
function forlatValgt(adresse) {
	stoppFly();
	tilstand.tur3d = null;
	vei.skjul();
	ringerFor(null);
	history.replaceState(null, "", adresse);
	visValgt(null);
	visMelding("");
}

/** Går til en topp fra et vann, en tur eller en annen topp (eieren 2026-12-23). */
async function velgTopp(id) {
	const t = (await lastTopper())?.topper.find((x) => x.id === id);
	if (!t) return;
	forlatValgt(`?topp=${encodeURIComponent(id)}`);
	visTopp3d(t);
	oppdaterSol();
}

/** Går tilbake til turen 3D ble åpnet for; streken står i kartet også etter et hopp til et vann eller en topp. */
function velgTur() {
	forlatValgt(`?tur=${tilstand.startTur}&rute=${tilstand.startTurRute}`);
	tilstand.startTurFly = false;
	visTurer3d();
	oppdaterSol();
}

// ---------- Kart ----------
/** Prikken til et vann og en sjøfiskeplass; fargene følger med i dataene (vannSomGeojson). */
const VANNPRIKK = {
	"circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 4, 15, 9],
	"circle-color": ["get", "farge"],
	"circle-stroke-color": ["get", "kant"],
	"circle-stroke-width": 2,
	"circle-pitch-alignment": "map",
};

function lagStil(vann) {
	return {
		version: 8,
		// Uten overganger: terrenget mellomlagrer bakken som bilde ved første bilde av en overgang,
		// så med overgang ble lysendringene tegnet ett steg for sent.
		transition: { duration: 0, delay: 0 },
		sources: {
			flyfoto: { type: "raster", tiles: [`${FLYFOTO_PROTOKOLL}://{z}/{x}/{y}`], tileSize: 256, maxzoom: FLYFOTO_MAKS_ZOOM, attribution: KILDE_FLYFOTO },
			terreng: { type: "raster-dem", tiles: [`${TERRENG_PROTOKOLL}://{z}/{x}/{y}`], encoding: "terrarium", tileSize: 256, maxzoom: TERRENG_MAKS_ZOOM, attribution: KILDE_TERRENG },
			// MapLibre anbefaler egen kilde for skyggelegging, med de samme flisene
			skygge: { type: "raster-dem", tiles: [`${TERRENG_PROTOKOLL}://{z}/{x}/{y}`], encoding: "terrarium", tileSize: 256, maxzoom: TERRENG_MAKS_ZOOM },
			nattlys: {
				type: "raster",
				tiles: [`${NATTLYS_PROTOKOLL}://{z}/{x}/{y}`],
				tileSize: 256,
				maxzoom: NATTLYS_MAKS_ZOOM,
				attribution: KILDE_NATTLYS,
			},
			stilag: { type: "raster", tiles: [`${STILAG_PROTOKOLL}://{z}/{x}/{y}`], tileSize: 256, minzoom: STILAG_MIN_ZOOM, maxzoom: STILAG_MAKS_ZOOM_3D, attribution: "Stier: © Kartverket" },
			vann: { type: "geojson", data: vannSomGeojson(vann, fargeFor, kantFor) },
			rute: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Rute: Esri" },
			turer: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Turstier: © Kartverket (Turrutebasen)" },
			// Sjøfiskeplassene med navnelapp (3d-navn.js); prikken viser hvor på stranda plassen er
			sjo: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
			topper: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Topper: © Kartverket (stedsnavn, høydedata)" },
		},
		layers: [
			{ id: "flyfoto", type: "raster", source: "flyfoto", paint: { "raster-fade-duration": 200 } },
			{
				id: "skygge",
				type: "hillshade",
				source: "skygge",
				paint: {
					"hillshade-method": "standard",
					"hillshade-illumination-anchor": "map",
					"hillshade-shadow-color": "#050a12",
					"hillshade-highlight-color": "#fffaf0",
					"hillshade-accent-color": "#0d1a2b",
				},
			},
			// De stiplede stiene fra kartet; valget «Stier på flyfoto» deles med kartet (localStorage)
			{ id: "stilag", type: "raster", source: "stilag", layout: { visibility: visStilagValgt() ? "visible" : "none" }, paint: { "raster-fade-duration": 0 } },
			{ id: "nattlys", type: "raster", source: "nattlys", paint: { "raster-opacity": 0, "raster-fade-duration": 0 } },
			// Den valgte turen fra turlista (?tur=…): under veien, så veien alltid synes
			{ id: "tur-kant", type: "line", source: "turer", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": TUR_KANT, "line-opacity": 0.8, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 3.5, 15, 7] } },
			{ id: "tur", type: "line", source: "turer", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": TUR_FARGE, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 2, 15, 4.5] } },
			// Veien: hvit kant og klar farge; det siste stykket i terrenget stiplet
			{ id: "rute-kant", type: "line", source: "rute", filter: ["==", ["get", "type"], "vei"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": RUTE_KANT, "line-opacity": RUTE_KANT_3D_OPASITET, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3, 15, 6.5] } },
			{ id: "rute", type: "line", source: "rute", filter: ["==", ["get", "type"], "vei"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": RUTE_FARGE_3D, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.8, 15, 4] } },
			{ id: "rute-terreng", type: "line", source: "rute", filter: ["==", ["get", "type"], "terreng"], layout: { "line-cap": "round" }, paint: { "line-color": RUTE_FARGE_3D, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 15, 3.5], "line-dasharray": [0.5, 2.5] } },
			// Toppene (tillegg, slås på i kartet): brune prikker, gull der du har vært
			{
				id: "topp",
				type: "circle",
				source: "topper",
				minzoom: TOPP_MIN_ZOOM - 1,
				paint: {
					"circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 15, 6],
					"circle-color": ["case", ["get", "besøkt"], TOPP_BESØKT_FARGE, TOPP_FARGE],
					"circle-stroke-color": "#ffffff",
					"circle-stroke-width": 1.5,
				},
			},
			// Sjøfiskeplassene: som vannprikkene, bare så nær at navnelappene også vises
			{ id: "sjo-ring", type: "circle", source: "sjo", minzoom: NABO_MIN_ZOOM, paint: VANNPRIKK },
			{
				id: "vann-ring",
				type: "circle",
				source: "vann",
				paint: VANNPRIKK,
			},
		],
		terrain: { source: "terreng", exaggeration: TERRENG_FORSTERKNING },
	};
}

/**
 * Oversikten (uten valgt vann) er laget for Karmøy. I en liten kommune (Utsira) ble det meste av
 * bildet hav, så der zoomer kameraet inn til kommunen fyller skjermen. Større kommuner står som før.
 */
function zoomInnPåLitenKommune() {
	const zoom = tilstand.kart.cameraForBounds(KOMMUNE_UTSNITT, { padding: OVERSIKT_LUFT_PX })?.zoom;
	if (zoom > OVERSIKT.zoom) tilstand.kart.setZoom(zoom);
}

function lagKart(vann, start) {
	maplibregl.addProtocol(NATTLYS_PROTOKOLL, hentNattlys);
	maplibregl.addProtocol(TERRENG_PROTOKOLL, hentTerreng);
	maplibregl.addProtocol(FLYFOTO_PROTOKOLL, hentFlyfoto);
	maplibregl.addProtocol(STILAG_PROTOKOLL, hentStiflis);
	tilstand.kart = new maplibregl.Map({
		container: "kart3d",
		style: lagStil(vann),
		center: start ? [start.lng, start.lat] : KARMØY_SENTRUM,
		...(start ? NÆRBILDE : OVERSIKT),
		maxPitch: 85,
		maxBounds: KARMØY_OMRÅDE,
		pixelRatio: Math.min(window.devicePixelRatio || 1, MAKS_PIKSELTETTHET),
		// Forbeholdet sto før nederst i panelet; nå ligger det sammen med kildene bak ⓘ
		attributionControl: { compact: true, customAttribution: `Krever nett. Høyder er forsterket ×${TERRENG_FORSTERKNING.toLocaleString("nb")} for å synes bedre. Fargen og bølgene på vannet er lagt på av appen. Vær: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0).` },
	});
	// MapLibre åpner kildeteksten når kartet lages og lar den stå til kartet røres. Den er lang og
	// dekket kartet mens det lastet (eieren 2026-12-21), så den lukkes med en gang; ⓘ åpner den.
	tilstand.kart.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
	if (!start) zoomInnPåLitenKommune();
	tilstand.kart.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
	// Fargelaget for lysstyrke og fargetone ligger rett over kartbildet og under markøren
	const fargelag = document.createElement("div");
	fargelag.className = "tone3d";
	tilstand.kart.getCanvas().after(fargelag);
	// Regnstriper over kartet når varselet har regn
	const regnlag = document.createElement("div");
	regnlag.className = "regn3d";
	regnlag.hidden = true;
	regnlag.innerHTML = `<div class="regn-byge"><div class="regn-skrå">${REGN_LAG.map(() => "<i></i>").join("")}</div></div>`;
	fargelag.after(regnlag);
	tilstand.kart.on("rotate", snuVindpil);

	let flyfotoFeil = false;
	tilstand.kart.on("error", (e) => {
		// Uten listener skriver MapLibre feilen til konsollen; her vises en melding i stedet
		if (flyfotoFeil || !navigator.onLine) return;
		if (e.sourceId === "flyfoto" || e.sourceId === "terreng" || e.sourceId === "skygge") {
			flyfotoFeil = true;
			visMelding("Noen kartbilder lastes ikke. Sjekk nettet og prøv igjen.");
		}
	});
	tilstand.kart.once("load", () => {
		tilstand.stilKlar = true;
		visValgt(start);
		oppdaterSol();
		visTurer3d();
		visTopper3d();
		if (tilstand.startGåtur?.punkter.length > 1) visGåtur3d(tilstand.startGåtur.punkter, tilstand.startGåtur.fly, tilstand.startGåtur.navn);
		if (tilstand.startForslag) visForslag3d(tilstand.startForslag.id, tilstand.startForslag.fly);
		// Fra ruteboksen i kartet: vis samme rutevalg, og fly veien med en gang når det er bedt om
		if (start && tilstand.startRute) visVeien(tilstand.startRute.fra, tilstand.startRute.nr).then((vist) => vist && tilstand.startRute.fly && startVeiFly());
	});
	tilstand.kart.once("idle", () => {
		performance.mark("3d-klar");
		visRinger3d(tilstand.valgt);
	});

	tilstand.kart.on("click", (e) => {
		// Etter «Velg i kartet» er trykket startstedet for veien
		if (vei.trykk(e.lngLat)) return;
		const { x, y } = e.point;
		const boks = [[x - TREFF_PX, y - TREFF_PX], [x + TREFF_PX, y + TREFF_PX]];
		const treff = tilstand.kart.queryRenderedFeatures(boks, { layers: ["vann-ring", "sjo-ring", "topp"] });
		if (!treff.length) {
			const sti = tilstand.kart.queryRenderedFeatures(boks, { layers: ["tur"] })[0];
			if (!sti) return;
			if (!tilstand.tur3d) return velgTur();
			return visMelding(`${sti.properties.navn} – merket tur (Kartverket)`, MELDING_MS);
		}
		// Nærmeste sirkel til trykket, hvis flere er innenfor
		const nærmest = treff
			.map((f) => ({ id: f.properties.id, topp: f.layer.id === "topp", p: tilstand.kart.project(f.geometry.coordinates) }))
			.sort((a, b) => Math.hypot(a.p.x - x, a.p.y - y) - Math.hypot(b.p.x - x, b.p.y - y))[0];
		if (nærmest.topp) velgTopp(nærmest.id);
		else velgVann(nærmest.id);
	});
	// Navnelappene for nabovann ligger oppå hverandre på avstand; vis dem bare når du er nær
	const visNabolapper = () => tilstand.kart.getContainer().classList.toggle("nabo-skjult", tilstand.kart.getZoom() < NABO_MIN_ZOOM);
	tilstand.kart.on("zoom", visNabolapper);
	tilstand.kart.once("load", visNabolapper);
	// Solglitteret blir mindre jo lenger ut det zoomes (eieren: for stort langt unna)
	const skalerGlitter = () => tilstand.kart.getContainer().style.setProperty("--glitter-skala", glitterSkala(tilstand.kart.getZoom()).toFixed(2));
	tilstand.kart.on("zoom", skalerGlitter);
	tilstand.kart.once("load", skalerGlitter);
	const skalerMåker = () => settMåkeZoom(tilstand.kart.getContainer(), tilstand.kart.getZoom(), MÅKE_FULL_ZOOM_3D);
	tilstand.kart.on("zoom", skalerMåker);
	tilstand.kart.once("load", skalerMåker);
	for (const lag of ["vann-ring", "sjo-ring", "tur", "topp"]) {
		tilstand.kart.on("mouseenter", lag, () => (tilstand.kart.getCanvas().style.cursor = "pointer"));
		tilstand.kart.on("mouseleave", lag, () => (tilstand.kart.getCanvas().style.cursor = ""));
	}
	// Stopp «Fly rundt» og «Fly veien» når brukeren tar på kartet selv (kameraets egne easeTo-steg
	// har ingen originalEvent)
	for (const hendelse of ["dragstart", "zoomstart", "rotatestart", "pitchstart"]) {
		tilstand.kart.on(hendelse, (e) => {
			if (!e.originalEvent) return;
			stoppFly();
			stoppVeiFly();
		});
	}
}

// ---------- Oppstart ----------
function koble() {
	$("#klokke").addEventListener("input", () => {
		stoppTid();
		oppdaterSol();
	});
	$("#naa").addEventListener("click", () => {
		stoppTid();
		settNå();
	});
	$("#spill-tid").addEventListener("click", () => (tidRaf ? stoppTid() : startTid()));
	$("#vaer3d").addEventListener("click", () => tilstand.vær && visMelding(værTekst(tilstand.vær), MELDING_MS));
	velgFart(lesFart());
	const fartRekke = Object.keys(FART);
	for (const b of document.querySelectorAll("[data-fart-syklus]")) {
		b.addEventListener("click", () => velgFart(fartRekke[(fartRekke.indexOf(tilstand.fart) + 1) % fartRekke.length]));
	}
	settAvstand(lesAvstand());
	for (const b of document.querySelectorAll("[data-avstand-syklus]")) b.addEventListener("click", byttAvstand);
	$("#stopp-flyging").addEventListener("click", () => {
		stoppFly();
		stoppVeiFly();
	});
	// ▾ folder panelet sammen til bare klokkeslett-raden; valget huskes
	const settSammen = (sammen) => {
		$(".panel3d").classList.toggle("sammen", sammen);
		$("#panel-sammen").setAttribute("aria-expanded", String(!sammen));
		$("#panel-sammen").setAttribute("aria-label", sammen ? "Vis knappene" : "Skjul knappene");
		$("#panel-sammen").title = sammen ? "Vis knappene" : "Skjul knappene";
	};
	try {
		settSammen(localStorage.getItem(PANEL_SAMMEN_NØKKEL) === "1");
	} catch {
		/* privat modus */
	}
	$("#panel-sammen").addEventListener("click", () => {
		const sammen = !$(".panel3d").classList.contains("sammen");
		settSammen(sammen);
		try {
			localStorage.setItem(PANEL_SAMMEN_NØKKEL, sammen ? "1" : "0");
		} catch {
			/* privat modus */
		}
	});
	// Kildeteksten nederst i kartet skal stå over panelet, uansett hvor høyt panelet er
	new ResizeObserver(([e]) => document.documentElement.style.setProperty("--panel-h", `${Math.ceil(e.target.offsetHeight)}px`)).observe($(".panel3d"));
	$("#fly-rundt").addEventListener("click", () => (flyr() ? stoppFly() : startFly()));
	$("#vei-knapp").addEventListener("click", () => {
		const åpen = $("#vei-knapp").getAttribute("aria-expanded") === "true";
		$("#vei-knapp").setAttribute("aria-expanded", String(!åpen));
		$("#vei-valg").hidden = åpen;
		visVeiValg();
	});
	for (const b of document.querySelectorAll("[data-vei-fra]")) b.addEventListener("click", () => veiFra(b.dataset.veiFra));
	$("#fly-veien").addEventListener("click", () => (flyrVeien() ? stoppVeiFly() : startVeiFly()));
	$("#fly-turen").addEventListener("click", () => startVeiFly());
	$("#fortsett-fly").addEventListener("click", () => startVeiFly({ fortsett: true }));
	$("#annen-rute").addEventListener("click", () => vei.annen());
	$("#skjul-veien").addEventListener("click", () => {
		vei.skjul();
		visMelding("");
	});
	// Ikke bruk batteri på animasjoner når siden ikke vises
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) return;
		stoppFly();
		stoppVeiFly();
		stoppTid();
	});
	// Statusfargene er ulike i lys og mørk modus
	matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
		if (!tilstand.stilKlar) return;
		tilstand.kart.getSource("vann").setData(vannSomGeojson(tilstand.alleVann, fargeFor, kantFor));
		// En topp eller en tur har ingen statusfarger og skal bli stående
		if (tilstand.valgt) visValgt(tilstand.valgt);
	});
}

async function start() {
	koble();
	kobleNavn({ velgVann, velgTopp });
	settNå();
	if (!navigator.onLine) visMelding("3D-visningen krever nett. Det vanlige kartet virker uten nett.");
	try {
		// Venter på at databasen er klar (den avviser ved feil), men aldri lenger enn fristen: kartet
		// skal komme opp også uten vannene
		await Promise.race([klar, new Promise((_løs, avvis) => setTimeout(() => avvis(new Error("databasen svarer ikke")), DATABASE_TIDSFRIST_MS))]);
		tilstand.alleVann = await lastVann(query);
	} catch {
		visMelding("Fant ikke listen over vann. Last siden på nytt, eller åpne det vanlige kartet først.");
	}
	const søk = new URLSearchParams(location.search);
	if (søk.has("maling")) (await import("/3d-maling.js")).startMåling();
	const id = søk.get("vann");
	tilstand.startRute = ruteFraAdressen(søk);
	const gatur = søk.get("gatur");
	if (gatur?.includes("sjo-") || gatur?.includes("tips-")) tilstand.sjøPlasser = await lastSjøplasser();
	const tur = Number.parseInt(søk.get("tur") ?? "", 10);
	tilstand.startTur = Number.isInteger(tur) && tur >= 0 ? tur : null;
	tilstand.startTurFly = tilstand.startTur !== null && søk.get("fly") === "1";
	const turRute = Number.parseInt(søk.get("rute") ?? "", 10);
	tilstand.startTurRute = Number.isInteger(turRute) ? turRute : -1;
	if (id?.startsWith("sjo-") || id?.startsWith("tips-")) tilstand.sjøPlasser = await lastSjøplasser();
	tilstand.startTopp = søk.get("topp");
	tilstand.startToppFly = tilstand.startTopp !== null && søk.get("fly") === "1";
	const startVann = tilstand.alleVann.find((v) => v.id === id) ?? tilstand.sjøPlasser.find((v) => v.id === id) ?? null;
	if (id && !startVann && tilstand.alleVann.length) visMelding("Fant ikke vannet. Trykk på et vann i kartet.");
	if (gatur) tilstand.startGåtur = { punkter: gåturFraAdresse(gatur, (x) => tilstand.alleVann.find((v) => v.id === x) ?? tilstand.sjøPlasser.find((v) => v.id === x)), fly: søk.get("fly") === "1", navn: søk.get("navn") || undefined };
	const forslag = søk.get("forslag");
	if (forslag) tilstand.startForslag = { id: forslag, fly: søk.get("fly") === "1" };
	if (!id && tilstand.startTur === null && tilstand.startTopp === null && !gatur && !forslag && tilstand.alleVann.length) visMelding("Trykk på et vann for å se det nærmere.");
	tilstand.valgt = startVann;
	try {
		lagKart(tilstand.alleVann, startVann);
		hentFangster();
		hentVær();
		tell("3d");
	} catch {
		visMelding("Nettleseren kan ikke vise 3D-kart (WebGL mangler eller er slått av).");
	}
}

start();
