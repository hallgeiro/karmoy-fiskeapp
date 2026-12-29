// Jevn zoom i Leaflet-kartet (eieren 2026-12-29: «enda mer smooth opplevelse»). Leaflet zoomer ellers i
// hele nivåer: hjulet og styreflaten hoppet ett nivå om gangen, og når to fingre slapp kartet, gled det
// videre til nærmeste hele nivå. Her følger kartet hjulet mykt og blir stående der fingrene slipper.
// Knappene + og − og alt appen selv flytter, går fortsatt til hele nivåer (zoomSnap er urørt).
// Bruker Leaflets indre funksjoner (_move, _moveStart, _moveEnd, _stop) på samme måte som Leaflets egen
// zoom med to fingre; sjekk dette på nytt når Leaflet (1.9.4 i vendor/) oppdateres.

/** Så mange piksler på hjulet er ett zoomnivå, om lag ett hakk på et vanlig hjul. */
const PX_PER_NIVÅ = 120;
/** Kniping på en styreflate kommer som hjul med Ctrl og mye mindre tall. */
const KNIP_FAKTOR = 6;
/** Tiden (ms) det tar å komme om lag to tredjedeler av veien mot målet. */
const MYK_MS = 70;
/** Så nær målet er zoomen ferdig. */
const NÆR_NOK = 0.002;
/** Kartet regnes som i ro når hjulet ikke er rørt på så lenge; da lastes kartbildene ferdig. */
const RO_MS = 120;
/** Linjer og sider til piksler, for nettlesere som ikke gir hjulet i piksler. */
const PX_PER_ENHET = { 0: 1, 1: 20, 2: 300 };

/** Zoomnivåene en hjulbevegelse tilsvarer (positivt er inn). */
export function hjulNivåer({ deltaY, deltaMode = 0, ctrlKey = false }) {
	return (-deltaY * PX_PER_ENHET[deltaMode] * (ctrlKey ? KNIP_FAKTOR : 1)) / PX_PER_NIVÅ;
}

/** Neste zoom på vei mot `mål` etter `ms` millisekunder; like myk uansett hvor ofte skjermen tegnes. */
export function nesteZoom(zoom, mål, ms) {
	const ny = zoom + (mål - zoom) * (1 - Math.exp(-ms / MYK_MS));
	return Math.abs(mål - ny) < NÆR_NOK ? mål : ny;
}

/** Slår på jevn zoom i `map`. `L` er Leaflet. */
export function lagJevnZoom(L, map) {
	jevntHjul(L, map);
	slippDerFingreneEr(map);
}

function jevntHjul(L, map) {
	map.scrollWheelZoom.disable();
	let mål = null;
	let pekerPx = null;
	let pekerSted = null;
	let raf = null;
	let forrige = 0;
	let sistHjul = 0;

	const klem = (zoom) => Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), zoom));

	function stopp() {
		if (raf === null) return;
		cancelAnimationFrame(raf);
		raf = null;
		mål = null;
		map._moveEnd(true);
	}

	function bilde(nå) {
		const zoom = nesteZoom(map.getZoom(), mål, nå - forrige);
		forrige = nå;
		if (zoom !== map.getZoom()) {
			// Stedet under pekeren blir liggende under pekeren
			const midt = map.project(pekerSted, zoom).subtract(pekerPx.subtract(map.getSize().divideBy(2)));
			map._move(map.unproject(midt, zoom), zoom, { pinch: true, round: false });
		}
		if (zoom === mål && nå - sistHjul > RO_MS) return stopp();
		raf = requestAnimationFrame(bilde);
	}

	map.getContainer().addEventListener(
		"wheel",
		(e) => {
			if (e.target.closest(".leaflet-control")) return;
			e.preventDefault();
			// Et kart midt i Leaflets egen zoom (knappene) flyttes først når den er ferdig
			if (map._animatingZoom) return;
			if (raf === null) {
				map._stop();
				map._moveStart(true, false);
				forrige = performance.now();
				mål = map.getZoom();
				raf = requestAnimationFrame(bilde);
			}
			mål = klem(mål + hjulNivåer(e));
			sistHjul = performance.now();
			pekerPx = map.mouseEventToContainerPoint(e);
			pekerSted = map.containerPointToLatLng(pekerPx);
		},
		{ passive: false },
	);
	// Drar noen i kartet eller flytter appen det mens zoomen glir, slipper zoomen taket
	map.getContainer().addEventListener("pointerdown", stopp, { capture: true });
	const leafletStopp = map._stop;
	map._stop = function () {
		stopp();
		return leafletStopp.call(this);
	};
}

function slippDerFingreneEr(map) {
	const knip = map.touchZoom;
	if (!knip) return;
	const slipp = knip._onTouchEnd;
	knip._onTouchEnd = function (e) {
		const steg = map.options.zoomSnap;
		map.options.zoomSnap = 0;
		try {
			slipp.call(this, e);
		} finally {
			map.options.zoomSnap = steg;
		}
	};
}
