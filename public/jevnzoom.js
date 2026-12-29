// Jevn zoom i Leaflet-kartet (eieren 2026-12-29: «enda mer smooth opplevelse»). Leaflet zoomer ellers i
// hele nivåer: hjulet og styreflaten hoppet ett nivå om gangen, og når to fingre slapp kartet, kunne det
// gli tilbake mot bevegelsen. Her følger kartet hjulet og fingrene mykt. Kartverkets kart er ferdige
// bilder der skriften bare er skarp på hele nivåer, så der glir kartet videre i samme retning og lander
// på et helt nivå (eieren samme dag: «Kan det med skriften under zoom stop fikses»). Flyfotoet har ikke
// skrift og blir stående der det slippes.
// Knappene + og − og alt appen selv flytter, virker som før (zoomSnap er urørt).
// Bruker Leaflets indre funksjoner (_move, _moveStart, _moveEnd, _stop og feltene i touchZoom) på samme
// måte som Leaflets egen zoom med to fingre; sjekk dette når Leaflet (1.9.4 i vendor/) oppdateres.

/** Så mange piksler på hjulet er ett zoomnivå, om lag ett hakk på et vanlig hjul. */
const PX_PER_NIVÅ = 120;
/** Kniping på en styreflate kommer som hjul med Ctrl og mye mindre tall. */
const KNIP_FAKTOR = 6;
/** Hvor raskt kartet følger hjulet, og hvor rolig det lander (ms; større er roligere). */
const FØLG_MS = 45;
const LAND_MS = 85;
/** Så nær målet (nivåer) og så sakte (nivåer per ms) er zoomen ferdig. */
const NÆR_NOK = 0.002;
const STILLE = 0.0001;
/** Når hjulet ikke er rørt på så lenge, lander kartet. */
const RO_MS = 90;
/** Har kartet gått lenger enn dette fra et helt nivå, lander det på det neste i samme retning. */
const LAND_VIDERE = 0.3;
/** Farten på fingrene regnes over så lang tid før de slipper. */
const FART_MS = 80;
/** Så lenge etter et trykk ventes det før en avbrutt landing fortsetter, så trykket rekker å virke. */
const ETTER_TRYKK_MS = 60;
/** Linjer og sider til piksler, for nettlesere som ikke gir hjulet i piksler. */
const PX_PER_ENHET = { 0: 1, 1: 20, 2: 300 };

// ---------- Ren logikk (testes i test/jevnzoom.spec.mjs) ----------

/** Zoomnivåene en hjulbevegelse tilsvarer (positivt er inn). */
export function hjulNivåer({ deltaY, deltaMode = 0, ctrlKey = false }) {
	return (-deltaY * PX_PER_ENHET[deltaMode] * (ctrlKey ? KNIP_FAKTOR : 1)) / PX_PER_NIVÅ;
}

/**
 * Zoom og fart etter `ms` millisekunder på vei mot `mål`: en fjær med akkurat nok demping til å stoppe
 * uten å svinge. Farten går over i neste bevegelse uten rykk, også når målet flyttes underveis.
 */
export function nesteZoom({ zoom, fart }, mål, ms, treghet) {
	const avstand = zoom - mål;
	const k = fart + avstand / treghet;
	const demp = Math.exp(-ms / treghet);
	const ny = { zoom: mål + (avstand + k * ms) * demp, fart: (fart - (k * ms) / treghet) * demp };
	return Math.abs(ny.zoom - mål) < NÆR_NOK && Math.abs(ny.fart) < STILLE ? { zoom: mål, fart: 0 } : ny;
}

/** Det hele nivået zoomen lander på: videre i `retning` (positivt er inn), men tilbake etter en liten bevegelse. */
export function landing(zoom, retning) {
	return retning >= 0 ? Math.ceil(zoom - LAND_VIDERE) : Math.floor(zoom + LAND_VIDERE);
}

// ---------- Kartet ----------

/**
 * Slår på jevn zoom i `map`. `L` er Leaflet, og `harSkrift()` sier om kartet som vises nå, har skrift og
 * skal lande på hele nivåer. Gir `land()`, som lander et kart som ble sluppet mellom to nivåer (kalles når
 * brukeren bytter fra flyfoto til kart).
 */
export function lagJevnZoom(L, map, harSkrift) {
	map.scrollWheelZoom.disable();
	/** Bevegelsen som pågår: { zoom, fart, mål, px, sted, retning, lander, sistHjul }, eller null. */
	let glid = null;
	let raf = null;
	let forrige = 0;
	/** Retningen til en landing brukeren avbrøt ved å ta i kartet, eller null. */
	let avbrutt = null;
	/** Sann mens Leaflet eller appen flytter kartet (fra _stop til moveend). */
	let flyttes = false;
	/** Zoomen kartet fikk da brukeren slapp det; appens egne utsnitt (en hel tur) skal ikke lande. */
	let sluppetVed = null;

	const klem = (zoom) => Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), zoom));

	function start(nytt) {
		glid = nytt;
		avbrutt = null;
		forrige = performance.now();
		raf = requestAnimationFrame(bilde);
	}

	function stopp() {
		if (!glid) return;
		cancelAnimationFrame(raf);
		glid = null;
		sluppetVed = map.getZoom();
		map._moveEnd(true);
	}

	function bilde(nå) {
		const ms = Math.max(0, nå - forrige);
		forrige = nå;
		if (!glid.lander && nå - glid.sistHjul > RO_MS) {
			glid.lander = true;
			if (harSkrift()) glid.mål = klem(landing(glid.mål, glid.retning));
		}
		const ny = nesteZoom(glid, glid.mål, ms, glid.lander ? LAND_MS : FØLG_MS);
		// Kartet går ikke utenfor grensene når det lander med fart
		Object.assign(glid, ny, { zoom: glid.lander ? ny.zoom : klem(ny.zoom) });
		if (glid.zoom !== map.getZoom()) {
			// Stedet under pekeren eller fingrene blir liggende
			const midt = map.project(glid.sted, glid.zoom).subtract(glid.px.subtract(map.getSize().divideBy(2)));
			map._move(map.unproject(midt, glid.zoom), glid.zoom, { pinch: true, round: false });
		}
		if (glid.lander && glid.zoom === glid.mål) return stopp();
		raf = requestAnimationFrame(bilde);
	}

	/** Lander kartet rundt midten når det står mellom to nivåer etter at brukeren zoomet. */
	function land(retning = 0) {
		const zoom = map.getZoom();
		if (glid || !harSkrift() || Number.isInteger(zoom)) return;
		map._stop();
		map._moveStart(true, false);
		start({ zoom, fart: 0, mål: klem(retning ? landing(zoom, retning) : Math.round(zoom)), px: map.getSize().divideBy(2), sted: map.getCenter(), retning, lander: true });
	}

	/** Fortsetter en landing brukeren avbrøt, når kartet er i ro igjen. */
	function fortsettLanding() {
		if (avbrutt === null || flyttes || glid || map.dragging.moving() || map.touchZoom?._zooming) return;
		const retning = avbrutt;
		avbrutt = null;
		land(retning);
	}

	map.getContainer().addEventListener(
		"wheel",
		(e) => {
			if (e.target.closest(".leaflet-control")) return;
			e.preventDefault();
			// Et kart midt i Leaflets egen zoom (knappene) flyttes først når den er ferdig
			if (map._animatingZoom) return;
			const nivåer = hjulNivåer(e);
			if (!nivåer) return;
			if (!glid) {
				map._stop();
				map._moveStart(true, false);
				start({ zoom: map.getZoom(), fart: 0, mål: map.getZoom() });
			}
			// Et nytt tak i hjulet mens kartet lander: videre derfra kartet er
			if (glid.lander) glid.mål = glid.zoom;
			const px = map.mouseEventToContainerPoint(e);
			Object.assign(glid, { mål: klem(glid.mål + nivåer), retning: nivåer, lander: false, sistHjul: performance.now(), px, sted: map.containerPointToLatLng(px) });
		},
		{ passive: false },
	);

	// Tar noen i kartet mens zoomen glir, stopper den, og lander når de slipper
	map.getContainer().addEventListener(
		"pointerdown",
		() => {
			const retning = glid?.retning;
			stopp();
			if (retning !== undefined) avbrutt = retning;
		},
		{ capture: true },
	);
	for (const slipp of ["pointerup", "pointercancel"]) addEventListener(slipp, () => avbrutt !== null && setTimeout(fortsettLanding, ETTER_TRYKK_MS));

	// Flytter appen eller Leaflet kartet mens zoomen glir, slipper zoomen taket
	const leafletStopp = map._stop;
	map._stop = function () {
		stopp();
		flyttes = true;
		return leafletStopp.call(this);
	};
	map.on("moveend", () => {
		flyttes = false;
		if (avbrutt !== null) setTimeout(fortsettLanding);
	});

	if (map.touchZoom) landEtterToFingre(L, map, { klem, harSkrift, start, sluppet: (zoom) => (sluppetVed = zoom) });

	return { land: () => map.getZoom() === sluppetVed && land() };
}

/** Når to fingre slipper kartet, glir det rolig til ro med farten det hadde, i stedet for Leaflets eget hopp. */
function landEtterToFingre(L, map, { klem, harSkrift, start, sluppet }) {
	const knip = map.touchZoom;
	const leafletSlipp = knip._onTouchEnd;
	/** Zoomen de siste FART_MS millisekundene: { tid, zoom }. */
	let spor = [];
	let fraZoom = 0;
	map.on("zoomstart", () => {
		spor = [];
		fraZoom = map.getZoom();
	});
	map.on("zoom", () => {
		if (!knip._zooming) return;
		const tid = performance.now();
		spor = [...spor.filter((s) => tid - s.tid < FART_MS), { tid, zoom: map.getZoom() }];
	});

	knip._onTouchEnd = function (e) {
		if (!this._moved || !this._zooming) return leafletSlipp.call(this, e);
		this._zooming = false;
		L.Util.cancelAnimFrame(this._animRequest);
		L.DomEvent.off(document, "touchmove", this._onTouchMove, this);
		L.DomEvent.off(document, "touchend touchcancel", this._onTouchEnd, this);
		const zoom = map.getZoom();
		const ferske = spor.filter((s) => performance.now() - s.tid < FART_MS);
		const fart = ferske.length > 1 ? (ferske.at(-1).zoom - ferske[0].zoom) / Math.max(1, ferske.at(-1).tid - ferske[0].tid) : 0;
		const retning = fart || zoom - fraZoom;
		const mål = klem(harSkrift() ? landing(zoom, retning) : zoom);
		if (mål === zoom) {
			sluppet(zoom);
			return map._moveEnd(true);
		}
		// Bare farten mot målet er med, så kartet ikke går forbi og tilbake
		start({ zoom, fart: fart * (mål - zoom) > 0 ? fart : 0, mål, px: map.latLngToContainerPoint(this._pinchStartLatLng), sted: this._pinchStartLatLng, retning, lander: true });
	};
}
