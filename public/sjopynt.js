// Liv ved sjøfiskeplassene: solglitter på sjøen (3D) og måker som av og til seiler over (kartet og
// 3D), eieren 2026-12-18. Felles for app.js (Leaflet) og 3d.js (MapLibre); her ligger utvalget av
// steder og innholdet, mens kartene legger elementene ut og fjerner dem. Sjøen finnes i Kartverkets
// topografiske kart (vannkart.js), som for ringene i vannet. Brenning langs stranden ble prøvd og
// tatt bort igjen (eieren: ser ikke bra ut). Utformingen står i style.css under «Liv ved
// sjøfiskeplassene». Ingenting ved redusert bevegelse (ringerAv i ringer.js).

import { finnRingSteder } from "/ringer.js";

// ---------- Konstanter ----------
/** Solglitter i 3D: så mange glimt, og bare når sola står over denne høyden (grader). */
export const GLITTER_ANTALL = 9;
export const GLITTER_MIN_SOLHØYDE = 1;
/** Ett glimt: en liten firtakket stjerne som blinker (CSS). */
export const GLITTER_HTML = '<svg viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0 -6 L1 -1 L6 0 L1 1 L0 6 L-1 1 L-6 0 L-1 -1 Z"/></svg>';
/** Valg for å finne steder i sjøen for glitteret (finnRingSteder): ikke inntil land. */
export const GLITTER_VALG = { kant: 8, minPx: 30, maksPx: 170, antall: 50, medMidt: false, steder: GLITTER_ANTALL };

/**
 * Måke sett nedenfra: lange, smale vinger som er svakt bøyd i albuen, mørke vingespisser og en kort
 * kropp med hale. Vingene slår sakte (CSS). Liten: om lag 28 px bred.
 */
export const MÅKE_HTML = `<svg viewBox="0 0 56 20" aria-hidden="true">
	<g class="maake-vinge maake-venstre"><path d="M27 9 C22 6.2 17 5.4 12 6.4 C8 7.2 4 7.6 0.5 6.6 C4 9.6 9 10.4 14 9.8 C18.5 9.3 23 10.4 26.5 12 Z"/><path class="maake-spiss" d="M0.5 6.6 C2.6 7.6 5 7.8 7.4 7.4 L6.6 9.6 C4.2 9.4 2.2 8.4 0.5 6.6 Z"/></g>
	<g class="maake-vinge maake-hoyre"><path d="M29 9 C34 6.2 39 5.4 44 6.4 C48 7.2 52 7.6 55.5 6.6 C52 9.6 47 10.4 42 9.8 C37.5 9.3 33 10.4 29.5 12 Z"/><path class="maake-spiss" d="M55.5 6.6 C53.4 7.6 51 7.8 48.6 7.4 L49.4 9.6 C51.8 9.4 53.8 8.4 55.5 6.6 Z"/></g>
	<path class="maake-kropp" d="M28 5.6 C29.6 5.6 30.4 7.4 30.4 9.4 C30.4 12 29.6 14 28 16.6 C26.4 14 25.6 12 25.6 9.4 C25.6 7.4 26.4 5.6 28 5.6 Z"/>
</svg>`;
/** Pause mellom måkene (ms): ujevn, så de bare dukker opp av og til. */
const MÅKE_PAUSE_MIN = 9000;
const MÅKE_PAUSE_MAKS = 26000;
/** Hvor lenge en måke bruker over kartet (ms); må være lik animasjonen i CSS. */
export const MÅKE_TID = 9000;

// ---------- Hjelpere ----------
/** Tilfeldig pause før neste måke. */
export const måkePause = () => MÅKE_PAUSE_MIN + Math.random() * (MÅKE_PAUSE_MAKS - MÅKE_PAUSE_MIN);


/** Glitteret er i full størrelse fra denne zoomen og innover, og krymper utover til GLITTER_MIN_SKALA. */
const GLITTER_FULL_ZOOM = 15.5;
const GLITTER_MIN_ZOOM = 12;
const GLITTER_MIN_SKALA = 0.35;

/** Størrelse (1 = full) for solglitteret på zoom `z`: mindre langt unna, som nå når man zoomer inn. */
export function glitterSkala(z) {
	const t = (z - GLITTER_MIN_ZOOM) / (GLITTER_FULL_ZOOM - GLITTER_MIN_ZOOM);
	return GLITTER_MIN_SKALA + (1 - GLITTER_MIN_SKALA) * Math.max(0, Math.min(1, t));
}

/** Steder for solglitter på sjøen rundt `senter`, se finnRingSteder (tilLngLat som der). */
export const finnGlitter = (senter, tilLngLat) => finnRingSteder(senter, tilLngLat, GLITTER_VALG);

/** Utenfor kanten av kartet (piksler) der måken starter og slutter. */
const MÅKE_UTENFOR_PX = 40;

/**
 * Send en måke over kartet i `beholder` (kartets element), forbi `punkt` (skjermpiksler, plassen),
 * fra en tilfeldig side og litt på skrå. Måken vender hodet i flyretningen og fjernes når den er over.
 */
export function slippMåke(beholder, punkt) {
	const { clientWidth: bredde, clientHeight: høyde } = beholder;
	const motVenstre = Math.random() < 0.5;
	const y = Math.max(MÅKE_UTENFOR_PX, Math.min(høyde - MÅKE_UTENFOR_PX, punkt.y - 30 - Math.random() * 70));
	const skrå = (Math.random() - 0.5) * 90;
	const fra = { x: motVenstre ? bredde + MÅKE_UTENFOR_PX : -MÅKE_UTENFOR_PX, y: y - skrå / 2 };
	const til = { x: motVenstre ? -MÅKE_UTENFOR_PX : bredde + MÅKE_UTENFOR_PX, y: y + skrå / 2 };
	const el = document.createElement("div");
	el.className = "maake";
	el.setAttribute("aria-hidden", "true");
	el.innerHTML = MÅKE_HTML;
	el.style.setProperty("--fra-x", `${fra.x}px`);
	el.style.setProperty("--fra-y", `${fra.y}px`);
	el.style.setProperty("--til-x", `${til.x}px`);
	el.style.setProperty("--til-y", `${til.y}px`);
	// Tegningen har hodet opp; drei den så hodet peker i flyretningen
	el.style.setProperty("--maake-vinkel", `${(Math.atan2(til.y - fra.y, til.x - fra.x) * 180) / Math.PI + 90}deg`);
	el.style.setProperty("--slag-vent", `${(-Math.random() * 2).toFixed(2)}s`);
	beholder.append(el);
	setTimeout(() => el.remove(), MÅKE_TID);
	return el;
}
