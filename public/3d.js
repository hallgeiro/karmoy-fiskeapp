// «Se i 3D» – prototype. Ett vann i 3D med terreng, flyfoto og sol for et valgt klokkeslett i dag.
// Egen side (/3d.html?vann=<id>) som ikke påvirker appen. Krever nett: flisene fra Esri og AWS
// lagres ikke for bruk uten nett (Esris vilkår), og service workeren rører dem ikke.
// Plan og valg: plans/3d-visning.md.
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";
import { SOL_HORISONT, lokalDagStart, lokalDato, solHendelser, solPosisjon } from "/astro.js";
import { ESRI_FLYFOTO_URL } from "/nokler.js";

const $ = (sel) => document.querySelector(sel);
const esc = (s) =>
	String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------- Konstanter ----------
const TIDSSONE = "Europe/Oslo";
const MIN_MS = 60000;
const MINUTTER_PER_DØGN = 1440;
const TERRENG_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const TERRENG_MAKS_ZOOM = 15;
/** Karmøy er flatt; høydene forsterkes så terrenget synes. */
const TERRENG_FORSTERKNING = 2;
// Nattlys fra NASA GIBS: VIIRS Night Lights 2016 (hvite lys med gjennomsiktighet, maks zoom 8, ca. 600 m).
// Svarer med Access-Control-Allow-Origin: *, så det virker med COEP require-corp.
const NATTLYS_URL = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Night_Lights/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png";
const NATTLYS_PROTOKOLL = "nattlys";
const NATTLYS_MAKS_ZOOM = 8;
/** Lysene får en varm gatelysfarge; styrken (gjennomsiktigheten) beholdes fra NASA-bildet. */
const NATTLYS_FARGE = "#ffc46b";
/** Nattlyset tones inn fra solnedgang (0°) til det er mørkt (−8°). */
const NATTLYS_START = 0;
const NATTLYS_FULL = -8;
const NATTLYS_MAKS = 0.9;
const KARMØY_SENTRUM = [5.25, 59.28];
const KARMØY_GRENSER = [[4.8, 58.9], [5.9, 59.7]];
const OVERSIKT = { zoom: 10.4, pitch: 45, bearing: 0 };
const NÆRBILDE = { zoom: 14.6, pitch: 72, bearing: 20 };
const FLY_TIL_MS = 2500;
/**
 * Fart for «Fly rundt» (sekunder per runde) og «Spill av dagen» (sekunder per døgn). Valget huskes.
 * Sakte er standard: da rekker kartbildene å laste, og telefonen hakker mindre.
 */
const FART = {
	sakte: { rundeSek: 180, døgnSek: 90 },
	normal: { rundeSek: 90, døgnSek: 40 },
	rask: { rundeSek: 45, døgnSek: 20 },
};
const FART_STANDARD = "sakte";
const FART_NØKKEL = "3d-fart";
/**
 * Hver lysendring tegner hele terrenget på nytt. Når dagen spilles av, oppdateres lyset derfor
 * høyst så ofte; teksten og glidebryteren følger med i hvert bilde.
 */
const LYS_MIN_INTERVALL_MS = 250;
// Skyggelegging (hillshade) etter solhøyde i grader, se skyggeStyrke(). Metoden «standard» lar flatt
// terreng stå urørt og gjør bare skråninger lysere eller mørkere: mer kontrast uten at mellomtonene
// blir mørkere (eieren 2026-12-16: «litt mer kontrast»).
const SKYGGE_AV_UNDER = -3;
const SKYGGE_FULL_VED = 6;
const SKYGGE_MAKS = 0.7;
const SKYGGE_DAG = 0.45;
/**
 * Lengste tidssteg (ms) en animasjon tar i ett bilde. Når et bilde tar lang tid (nye kartbilder
 * lastes), går bevegelsen heller litt saktere enn å hoppe fram (eieren 2026-12-16: «hopp i bevegelse»).
 */
const MAKS_STEG_MS = 40;
/** Høyere oppløsning enn 2 gir lite synlig forskjell, men tapper batteriet på telefonen. */
const MAKS_PIKSELTETTHET = 2;

const STATUS = {
	fiskekort: { navn: "Fiskekort", farge: "--status-fiskekort" },
	forbud_vasspest: { navn: "Fiskeforbud (vasspest)", farge: "--danger" },
	forbud_drikkevann: { navn: "Fiskeforbud (drikkevann)", farge: "--danger" },
	forbud_annet: { navn: "Fiske ikke tillatt", farge: "--danger" },
	ukjent_grunneier: { navn: "Ukjent – kontakt grunneier", farge: "--status-ukjent" },
};
const cssFarge = (navn) => getComputedStyle(document.documentElement).getPropertyValue(navn).trim();
const statusFarge = (status) => cssFarge((STATUS[status] ?? STATUS.ukjent_grunneier).farge);

const KILDE_FLYFOTO = 'Flyfoto: <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Vantor, Earthstar Geographics, GIS User Community';
const KILDE_NATTLYS =
	'Nattlys: <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api" target="_blank" rel="noopener">NASA GIBS</a>, VIIRS Night Lights 2016 (Suomi NPP)';
const KILDE_TERRENG =
	'Høyde: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a> (AWS, ' +
	'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen m.fl.</a>), ' +
	'her <a href="https://www.kartverket.no/" target="_blank" rel="noopener">© Kartverket</a> 10 m terrengmodell (CC BY 4.0)';

// ---------- Vann fra seed.sql ----------
// Bare de første kolonnene trengs: id, navn, status, sone, lat, lng. seed.sql lages av
// scripts/hent-vann.mjs med én INSERT per linje i fast kolonnerekkefølge.
const INSERT_MØNSTER = /VALUES \('([^']+)', '((?:[^']|'')*)', '([a-z_]+)', (?:NULL|'(?:[^']|'')*'), (-?[\d.]+), (-?[\d.]+),/;

/** Leser id, navn, status og punkt for alle vann fra INSERT-linjene i seed.sql. */
function lesVann(sql) {
	const vann = [];
	for (const linje of sql.split("\n")) {
		const m = INSERT_MØNSTER.exec(linje);
		if (!m) continue;
		vann.push({ id: m[1], navn: m[2].replaceAll("''", "'"), status: m[3], lat: Number(m[4]), lng: Number(m[5]) });
	}
	return vann;
}

const vannSomGeojson = (vann) => ({
	type: "FeatureCollection",
	features: vann.map((v) => ({
		type: "Feature",
		geometry: { type: "Point", coordinates: [v.lng, v.lat] },
		properties: { id: v.id, navn: v.navn, farge: statusFarge(v.status) },
	})),
});

// ---------- Lys etter solens høyde ----------
// Stoppunkter fra natt til full dag. Mellom to punkter blandes verdiene lineært.
// tone/toneStyrke legger et svakt fargefilter over bakken (gyllent ved solnedgang, blått om natta).
const LYS = [
	{ h: -12, himmel: "#060c1c", horisont: "#142342", tone: "#0a1838", toneStyrke: 0.4, lysstyrke: 0.6 },
	{ h: -4, himmel: "#1d3160", horisont: "#c9746c", tone: "#2a2d60", toneStyrke: 0.28, lysstyrke: 0.75 },
	{ h: 2, himmel: "#4f6fa8", horisont: "#ffb36b", tone: "#ff8a3d", toneStyrke: 0.22, lysstyrke: 0.9 },
	{ h: 8, himmel: "#6d9fd6", horisont: "#ffd9a0", tone: "#ffb060", toneStyrke: 0.1, lysstyrke: 1 },
	{ h: 20, himmel: "#5d9be0", horisont: "#d6e8f7", tone: "#ffffff", toneStyrke: 0, lysstyrke: 1 },
];

const tilRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const tilHex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const bland = (a, b, t) => a + (b - a) * t;
const blandFarge = (a, b, t) => tilHex(tilRgb(a).map((c, i) => bland(c, tilRgb(b)[i], t)));

/** Lysverdier for en solhøyde (grader), blandet mellom nærmeste stoppunkter i LYS. */
function lysFor(høyde) {
	if (høyde <= LYS[0].h) return LYS[0];
	const siste = LYS[LYS.length - 1];
	if (høyde >= siste.h) return siste;
	const i = LYS.findIndex((p) => p.h > høyde);
	const [a, b] = [LYS[i - 1], LYS[i]];
	const t = (høyde - a.h) / (b.h - a.h);
	return {
		himmel: blandFarge(a.himmel, b.himmel, t),
		horisont: blandFarge(a.horisont, b.horisont, t),
		tone: blandFarge(a.tone, b.tone, t),
		toneStyrke: bland(a.toneStyrke, b.toneStyrke, t),
		lysstyrke: bland(a.lysstyrke, b.lysstyrke, t),
	};
}

const RETNINGER = ["nord", "nordøst", "øst", "sørøst", "sør", "sørvest", "vest", "nordvest"];
const kompass = (grader) => RETNINGER[Math.round(grader / 45) % RETNINGER.length];
const klokkeFormat = new Intl.DateTimeFormat("nb-NO", { timeZone: TIDSSONE, hour: "2-digit", minute: "2-digit" });
const klokke = (dato) => klokkeFormat.format(dato);

// ---------- Tilstand ----------
let kart;
let alleVann = [];
let valgt = null;
let markør = null;
let dagStart; // Date: midnatt i dag, lokal tid
let fart = FART_STANDARD;
/** Satt når stilen er lastet. isStyleLoaded() kan ikke brukes: den er false så lenge fliser lastes. */
let stilKlar = false;
const lysPunkt = () => (valgt ? [valgt.lat, valgt.lng] : [KARMØY_SENTRUM[1], KARMØY_SENTRUM[0]]);

function visMelding(tekst) {
	const el = $("#melding3d");
	el.textContent = tekst;
	el.hidden = !tekst;
}

// ---------- Sol, himmel og skygger ----------
const tidFraGlider = () => new Date(dagStart.getTime() + Number($("#klokke").value) * MIN_MS);

/** Oppdaterer teksten om sola og, med `medLys`, himmel, lys og skygger i kartet. */
function oppdaterSol({ medLys = true } = {}) {
	const tid = tidFraGlider();
	const [lat, lng] = lysPunkt();
	const sol = solPosisjon(tid, lat, lng);
	const lys = lysFor(sol.høyde);
	$("#klokke-tekst").textContent = klokke(tid);

	const dag = solHendelser(dagStart, new Date(dagStart.getTime() + MINUTTER_PER_DØGN * MIN_MS), lat, lng);
	const oppNed = dag.opp && dag.ned ? ` Opp ${klokke(dag.opp)}, ned ${klokke(dag.ned)}.` : "";
	$("#sol-tekst").textContent = solTekst(sol.høyde, sol.azimut) + oppNed;

	if (!stilKlar || !medLys) return;
	kart.setSky({
		"sky-color": lys.himmel,
		"horizon-color": lys.horisont,
		"fog-color": lys.horisont,
		"sky-horizon-blend": 0.6,
		"horizon-fog-blend": 0.7,
		"fog-ground-blend": 0.85,
	});
	kart.setPaintProperty("flyfoto", "raster-brightness-max", lys.lysstyrke);
	kart.setPaintProperty("tone", "fill-color", lys.tone);
	kart.setPaintProperty("tone", "fill-opacity", lys.toneStyrke);
	kart.setPaintProperty("nattlys", "raster-opacity", nattlysStyrke(sol.høyde));
	// Skyggene følger sola: lav sol gir tydeligere skygger, og de forsvinner i skumringen.
	kart.setPaintProperty("skygge", "hillshade-illumination-direction", sol.azimut);
	kart.setPaintProperty("skygge", "hillshade-exaggeration", skyggeStyrke(sol.høyde));
}

/**
 * Hvor sterkt skyggeleggingen tegnes (0–1) for en solhøyde i grader: av når sola er godt under
 * horisonten, sterkest like etter soloppgang og litt svakere midt på dagen (flyfotoet har egne skygger).
 */
function skyggeStyrke(høyde) {
	if (høyde <= SKYGGE_AV_UNDER) return 0;
	if (høyde <= SKYGGE_FULL_VED) return SKYGGE_MAKS * ((høyde - SKYGGE_AV_UNDER) / (SKYGGE_FULL_VED - SKYGGE_AV_UNDER));
	return SKYGGE_MAKS - (SKYGGE_MAKS - SKYGGE_DAG) * Math.min(1, (høyde - SKYGGE_FULL_VED) / 40);
}

/** Hvor sterkt nattlyset vises (0–1) for en solhøyde i grader: av om dagen, fullt når det er mørkt. */
function nattlysStyrke(høyde) {
	if (høyde >= NATTLYS_START) return 0;
	return NATTLYS_MAKS * Math.min(1, (NATTLYS_START - høyde) / (NATTLYS_START - NATTLYS_FULL));
}

/**
 * Henter en nattlys-flis og farger lysene varme. NASA-bildet er hvitt med gjennomsiktighet som
 * styrke; «source-in» beholder gjennomsiktigheten og bytter fargen.
 */
async function hentNattlys(params, avbryt) {
	const url = params.url.replace(`${NATTLYS_PROTOKOLL}://`, "https://");
	const svar = await fetch(url, { signal: avbryt.signal });
	if (!svar.ok) throw new Error(`Nattlys: HTTP ${svar.status}`);
	const bilde = await createImageBitmap(await svar.blob());
	const lerret = new OffscreenCanvas(bilde.width, bilde.height);
	const ctx = lerret.getContext("2d");
	ctx.drawImage(bilde, 0, 0);
	ctx.globalCompositeOperation = "source-in";
	ctx.fillStyle = NATTLYS_FARGE;
	ctx.fillRect(0, 0, lerret.width, lerret.height);
	const ut = await lerret.convertToBlob({ type: "image/png" });
	return { data: await ut.arrayBuffer() };
}

/** Lesbar tekst om sola for en høyde og kompassretning i grader. */
function solTekst(høyde, azimut) {
	if (høyde >= 1) return `Sola står ${Math.round(høyde)}° over horisonten i ${kompass(azimut)}.`;
	if (høyde > SOL_HORISONT) return `Sola er ved horisonten i ${kompass(azimut)}.`;
	return `Sola er under horisonten (${Math.round(høyde)}°).`;
}

function settNå() {
	dagStart = lokalDagStart(TIDSSONE, lokalDato(TIDSSONE, Date.now()));
	$("#klokke").value = String(Math.min(MINUTTER_PER_DØGN - 1, Math.floor((Date.now() - dagStart.getTime()) / MIN_MS)));
	oppdaterSol();
}

// ---------- Valgt vann ----------
function lagMarkørElement(v) {
	const el = document.createElement("div");
	el.className = "markør3d";
	el.innerHTML = `<span class="navn">${esc(v.navn)}</span><span class="stang"></span><span class="fot" style="background:${esc(statusFarge(v.status))}"></span>`;
	return el;
}

function visValgt(v) {
	valgt = v;
	$("#vann-navn").textContent = v ? v.navn : "Se i 3D";
	$("#vann-status").innerHTML = v
		? `<span class="status-prikk" style="background:${esc(statusFarge(v.status))}"></span>${esc((STATUS[v.status] ?? STATUS.ukjent_grunneier).navn)}`
		: "Trykk på et vann";
	document.title = v ? `${v.navn} i 3D – Karmøy Fiskevann` : "Se i 3D – Karmøy Fiskevann";
	// Tilbake til kartet med samme vann åpent (app.js åpner #vann-<id>)
	$("#tilbake").href = v ? `/#vann-${encodeURIComponent(v.id)}` : "/";
	markør?.remove();
	markør = null;
	if (kart.getLayer("vann-ring")) kart.setFilter("vann-ring", ["!=", ["get", "id"], v?.id ?? ""]);
	if (!v) return;
	markør = new maplibregl.Marker({ element: lagMarkørElement(v), anchor: "bottom" }).setLngLat([v.lng, v.lat]).addTo(kart);
}

function velgVann(id) {
	const v = alleVann.find((x) => x.id === id);
	if (!v) return;
	stoppFly();
	history.replaceState(null, "", `?vann=${encodeURIComponent(id)}`);
	visValgt(v);
	visMelding("");
	kart.flyTo({ center: [v.lng, v.lat], ...NÆRBILDE, duration: FLY_TIL_MS });
	oppdaterSol();
}

// ---------- Fly rundt og spill av dagen ----------
let flyRaf = null;
let tidRaf = null;

function startFly() {
	const knapp = $("#fly-rundt");
	knapp.setAttribute("aria-pressed", "true");
	const roter = () => {
		let forrige = performance.now();
		const steg = (nå) => {
			const graderPerMs = 360 / (FART[fart].rundeSek * 1000);
			kart.setBearing((kart.getBearing() + Math.min(nå - forrige, MAKS_STEG_MS) * graderPerMs) % 360);
			forrige = nå;
			flyRaf = requestAnimationFrame(steg);
		};
		flyRaf = requestAnimationFrame(steg);
	};
	if (!valgt) return roter();
	// Midtstill vannet først, så kameraet går i ring rundt det
	kart.easeTo({ center: [valgt.lng, valgt.lat], pitch: Math.max(kart.getPitch(), 55), duration: 800 });
	kart.once("moveend", () => {
		if (knapp.getAttribute("aria-pressed") === "true") roter();
	});
}

function stoppFly() {
	$("#fly-rundt").setAttribute("aria-pressed", "false");
	if (flyRaf) cancelAnimationFrame(flyRaf);
	flyRaf = null;
}

function visTidKnapp(spiller) {
	const knapp = $("#spill-tid");
	knapp.setAttribute("aria-pressed", String(spiller));
	knapp.setAttribute("aria-label", spiller ? "Stopp" : "Spill av dagen");
	knapp.title = spiller ? "Stopp" : "Spill av dagen";
	knapp.querySelector(".ikon-spill").toggleAttribute("hidden", spiller);
	knapp.querySelector(".ikon-pause").toggleAttribute("hidden", !spiller);
}

function startTid() {
	visTidKnapp(true);
	const glider = $("#klokke");
	let minutter = Number(glider.value);
	let forrige = performance.now();
	let sisteLys = 0;
	const steg = (nå) => {
		const minutterPerMs = MINUTTER_PER_DØGN / (FART[fart].døgnSek * 1000);
		minutter = (minutter + Math.min(nå - forrige, MAKS_STEG_MS) * minutterPerMs) % MINUTTER_PER_DØGN;
		forrige = nå;
		glider.value = String(Math.floor(minutter));
		const medLys = nå - sisteLys >= LYS_MIN_INTERVALL_MS;
		if (medLys) sisteLys = nå;
		oppdaterSol({ medLys });
		tidRaf = requestAnimationFrame(steg);
	};
	tidRaf = requestAnimationFrame(steg);
}

function stoppTid() {
	visTidKnapp(false);
	if (tidRaf) cancelAnimationFrame(tidRaf);
	tidRaf = null;
	oppdaterSol(); // siste lys stemmer med klokkeslettet der avspillingen stoppet
}

function lesFart() {
	try {
		const lagret = localStorage.getItem(FART_NØKKEL);
		if (lagret in FART) return lagret;
	} catch {
		/* privat modus */
	}
	return FART_STANDARD;
}

function velgFart(ny) {
	fart = ny;
	for (const b of document.querySelectorAll("[data-fart]")) b.setAttribute("aria-pressed", String(b.dataset.fart === ny));
	try {
		localStorage.setItem(FART_NØKKEL, ny);
	} catch {
		/* privat modus */
	}
}

// ---------- Kart ----------
/** Lukket ring [lng, lat] for et rektangel gitt som [[vest, sør], [øst, nord]]. */
const rektangel = ([[v, s], [ø, n]]) => [[v, s], [ø, s], [ø, n], [v, n], [v, s]];

function lagStil(vann) {
	return {
		version: 8,
		// Uten overganger: terrenget mellomlagrer bakken som bilde ved første bilde av en overgang,
		// så med overgang ble lysendringene tegnet ett steg for sent.
		transition: { duration: 0, delay: 0 },
		sources: {
			flyfoto: { type: "raster", tiles: [ESRI_FLYFOTO_URL], tileSize: 256, maxzoom: 19, attribution: KILDE_FLYFOTO },
			terreng: { type: "raster-dem", tiles: [TERRENG_URL], encoding: "terrarium", tileSize: 256, maxzoom: TERRENG_MAKS_ZOOM, attribution: KILDE_TERRENG },
			// MapLibre anbefaler egen kilde for skyggelegging, med de samme flisene
			skygge: { type: "raster-dem", tiles: [TERRENG_URL], encoding: "terrarium", tileSize: 256, maxzoom: TERRENG_MAKS_ZOOM },
			nattlys: {
				type: "raster",
				tiles: [NATTLYS_URL.replace("https://", `${NATTLYS_PROTOKOLL}://`)],
				tileSize: 256,
				maxzoom: NATTLYS_MAKS_ZOOM,
				attribution: KILDE_NATTLYS,
			},
			vann: { type: "geojson", data: vannSomGeojson(vann) },
			// Et bakgrunnslag tegnes ikke på terrenget i 3D, så fargefilteret er en flate over hele området
			tonefelt: { type: "geojson", data: { type: "Feature", geometry: { type: "Polygon", coordinates: [rektangel(KARMØY_GRENSER)] } } },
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
			{ id: "tone", type: "fill", source: "tonefelt", paint: { "fill-color": "#000000", "fill-opacity": 0, "fill-antialias": false } },
			// Over fargefilteret, så lysene ikke blir mørkere om natta
			{ id: "nattlys", type: "raster", source: "nattlys", paint: { "raster-opacity": 0, "raster-fade-duration": 0 } },
			{
				id: "vann-ring",
				type: "circle",
				source: "vann",
				paint: {
					"circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 4, 15, 9],
					"circle-color": ["get", "farge"],
					"circle-stroke-color": "#ffffff",
					"circle-stroke-width": 2,
					"circle-pitch-alignment": "map",
				},
			},
		],
		terrain: { source: "terreng", exaggeration: TERRENG_FORSTERKNING },
	};
}

function lagKart(vann, start) {
	maplibregl.addProtocol(NATTLYS_PROTOKOLL, hentNattlys);
	kart = new maplibregl.Map({
		container: "kart3d",
		style: lagStil(vann),
		center: start ? [start.lng, start.lat] : KARMØY_SENTRUM,
		...(start ? NÆRBILDE : OVERSIKT),
		maxPitch: 85,
		maxBounds: KARMØY_GRENSER,
		pixelRatio: Math.min(window.devicePixelRatio || 1, MAKS_PIKSELTETTHET),
		attributionControl: { compact: true },
	});
	kart.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

	let flyfotoFeil = false;
	kart.on("error", (e) => {
		// Uten listener skriver MapLibre feilen til konsollen; her vises en melding i stedet
		if (flyfotoFeil || !navigator.onLine) return;
		if (e.sourceId === "flyfoto" || e.sourceId === "terreng" || e.sourceId === "skygge") {
			flyfotoFeil = true;
			visMelding("Noen kartbilder lastes ikke. Sjekk nettet og prøv igjen.");
		}
	});
	kart.once("load", () => {
		stilKlar = true;
		// Kildeteksten starter åpen i MapLibre; lukk den så den ikke dekker kartet (ⓘ åpner den)
		kart.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
		visValgt(start);
		oppdaterSol();
	});
	kart.once("idle", () => performance.mark("3d-klar"));

	kart.on("click", "vann-ring", (e) => velgVann(e.features[0].properties.id));
	kart.on("mouseenter", "vann-ring", () => (kart.getCanvas().style.cursor = "pointer"));
	kart.on("mouseleave", "vann-ring", () => (kart.getCanvas().style.cursor = ""));
	// Stopp «Fly rundt» når brukeren tar på kartet selv (setBearing i animasjonen har ingen originalEvent)
	for (const hendelse of ["dragstart", "zoomstart", "rotatestart", "pitchstart"]) {
		kart.on(hendelse, (e) => {
			if (e.originalEvent) stoppFly();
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
	velgFart(lesFart());
	for (const b of document.querySelectorAll("[data-fart]")) b.addEventListener("click", () => velgFart(b.dataset.fart));
	// Kildeteksten nederst i kartet skal stå over panelet, uansett hvor høyt panelet er
	new ResizeObserver(([e]) => document.documentElement.style.setProperty("--panel-h", `${Math.ceil(e.target.offsetHeight)}px`)).observe($(".panel3d"));
	$("#fly-rundt").addEventListener("click", () => (flyRaf ? stoppFly() : startFly()));
	// Ikke bruk batteri på animasjoner når siden ikke vises
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) return;
		stoppFly();
		stoppTid();
	});
	// Statusfargene er ulike i lys og mørk modus
	matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
		if (!stilKlar) return;
		kart.getSource("vann").setData(vannSomGeojson(alleVann));
		visValgt(valgt);
	});
}

async function start() {
	koble();
	settNå();
	if (!navigator.onLine) visMelding("3D-visningen krever nett. Det vanlige kartet virker uten nett.");
	try {
		const svar = await fetch("/data/seed.sql");
		if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
		alleVann = lesVann(await svar.text());
	} catch {
		visMelding("Fant ikke listen over vann. Sjekk nettet og prøv igjen.");
	}
	const id = new URLSearchParams(location.search).get("vann");
	const startVann = alleVann.find((v) => v.id === id) ?? null;
	if (id && !startVann && alleVann.length) visMelding("Fant ikke vannet. Trykk på et vann i kartet.");
	if (!id && alleVann.length) visMelding("Trykk på et vann for å se det nærmere.");
	valgt = startVann;
	try {
		lagKart(alleVann, startVann);
	} catch {
		visMelding("Nettleseren kan ikke vise 3D-kart (WebGL mangler eller er slått av).");
	}
}

start();
