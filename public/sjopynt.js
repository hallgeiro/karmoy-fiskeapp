// Liv ved sjøfiskeplassene: solglitter på sjøen (3D) og måker som av og til seiler over (kartet og
// 3D), eieren 2026-12-18. Felles for app.js (Leaflet) og 3d.js (MapLibre); her ligger utvalget av
// steder og innholdet, mens kartene legger elementene ut og fjerner dem. Sjøen finnes i Kartverkets
// topografiske kart (vannkart.js). Brenning langs stranden ble prøvd og
// tatt bort igjen (eieren: ser ikke bra ut). Utformingen står i style.css under «Liv ved
// sjøfiskeplassene». Ingenting ved redusert bevegelse (ringerAv i ringer.js).

import { erVannVed } from "/vannkart.js";

// ---------- Konstanter ----------
/** Solglitter i 3D: så mange glimt, og bare når sola står over denne høyden (grader). */
export const GLITTER_ANTALL = 7;
export const GLITTER_MIN_SOLHØYDE = 1;
/** Ett glimt: en liten firtakket stjerne som blinker (CSS). */
export const GLITTER_HTML = '<svg viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0 -6 L1 -1 L6 0 L1 1 L0 6 L-1 1 L-6 0 L-1 -1 Z"/></svg>';
/**
 * Steder i sjøen for glitteret, i skjermpiksler: så langt til land minst, avstanden fra plassen (tett
 * rundt den, eieren), og hvor mange tilfeldige punkter som prøves.
 */
const GLITTER_KANT_PX = 8;
const GLITTER_AVSTAND_MIN_PX = 22;
const GLITTER_AVSTAND_MAKS_PX = 75;
const GLITTER_KANDIDATER = 60;
/** Zoom for vannsjekken i Kartverkets kart. */
const GLITTER_SJEKK_ZOOM = 15;
/** Hvor lenge ett glimt varer (s, tilfeldig mellom), og største forsinkelse før første glimt. Rolig (eieren). */
export const GLITTER_TID_MIN = 5;
export const GLITTER_TID_MAKS = 9;
export const GLITTER_VENT_MAKS = 6;

// ---------- Måker ----------
/**
 * Venstre vinge og vingespiss for hver måkesilhuett (sett ovenfra, hodet opp, kroppen midt på x = 28).
 * Høyre vinge er speilbildet. Eieren 2026-12-18: flere ulike silhuetter.
 * - glid: lange, smale vinger svakt bøyd i albuen (glideflukt)
 * - albue: tydelig knekk i albuen og spissene trukket bakover (som når den svinger eller bremser)
 * - seil: brede, nesten rette vinger (seiler på oppvinden)
 * - slag: kortere vinger på vei ned i et vingeslag
 */
const MÅKE_VINGER = {
	glid: ["M27 9 C22 6.2 17 5.4 12 6.4 C8 7.2 4 7.6 0.5 6.6 C4 9.6 9 10.4 14 9.8 C18.5 9.3 23 10.4 26.5 12 Z", "M0.5 6.6 C2.6 7.6 5 7.8 7.4 7.4 L6.6 9.6 C4.2 9.4 2.2 8.4 0.5 6.6 Z"],
	albue: ["M27 9 C23.5 5.5 19 3.6 14.5 4.2 C10.5 4.8 6 8 2 11.6 C6.5 11.4 10.5 9.6 14.5 8.6 C19 7.8 23 10 26.5 12 Z", "M2 11.6 C3.8 10.2 5.8 8.8 7.8 7.8 L8.8 9.8 C6.8 10.6 4.4 11.4 2 11.6 Z"],
	seil: ["M27 8.6 C21 7.4 12 7 0.5 8.6 C2 9.6 3.4 10 5 10.1 C12 10.2 19.5 10.4 26.5 12 Z", "M0.5 8.6 C3 8.1 5.6 7.8 8 7.7 L8 10.1 C6.8 10.1 5.8 10.1 5 10.1 C3.4 10 2 9.6 0.5 8.6 Z"],
	slag: ["M27 9 C23 7.4 19 7 15 7.8 C12 8.4 9 9.6 6.5 11.6 C10 12 13.5 11 16.5 10.6 C20 10.2 23.5 10.8 26.5 12 Z", "M6.5 11.6 C7.8 10.4 9.2 9.4 10.8 8.8 L11.6 10.9 C10 11.4 8.2 11.7 6.5 11.6 Z"],
};
const MÅKE_SLAG = Object.keys(MÅKE_VINGER);

/** SVG for en måke av slaget `slag` (se MÅKE_VINGER). Liten: om lag 28 px bred. */
function måkeSvg(slag) {
	const [vinge, spiss] = MÅKE_VINGER[slag];
	const halv = `<path d="${vinge}"/><path class="maake-spiss" d="${spiss}"/>`;
	return `<svg viewBox="0 0 56 20" aria-hidden="true">
	<g class="maake-vinge maake-venstre">${halv}</g>
	<g class="maake-vinge maake-hoyre"><g transform="matrix(-1 0 0 1 56 0)">${halv}</g></g>
	<path class="maake-kropp" d="M28 5.6 C29.6 5.6 30.4 7.4 30.4 9.4 C30.4 12 29.6 14 28 16.6 C26.4 14 25.6 12 25.6 9.4 C25.6 7.4 26.4 5.6 28 5.6 Z"/>
</svg>`;
}

/** Pause mellom måkene (ms): ujevn, så de bare dukker opp av og til. */
const MÅKE_PAUSE_MIN = 9000;
const MÅKE_PAUSE_MAKS = 26000;
/** Hvor lenge en måke bruker over kartet (ms), satt som --maake-tid i CSS. Saktere enn før (eieren). */
const MÅKE_TID_MIN = 13000;
const MÅKE_TID_MAKS = 18000;
/** Noen måker (andelen MÅKE_SEIN_ANDEL) seiler enda saktere, 20–25 s over skjermen (eieren). */
const MÅKE_SEIN_ANDEL = 0.35;
const MÅKE_SEIN_MIN = 20000;
const MÅKE_SEIN_MAKS = 25000;
/** Størrelse per måke: fra halvparten av full størrelse (28 px) og opp til full, aldri større (eieren). */
const MÅKE_SKALA_MIN = 0.5;
const MÅKE_SKALA_MAKS = 1;
/** Ny retning skal skille seg minst så mye (grader) fra forrige måke. */
const MÅKE_NY_RETNING = 70;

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

/**
 * Opptil GLITTER_ANTALL steder for solglitter på sjøen rundt plassen. `tilLngLat(dx, dy)` gjør om en
 * forskyvning i skjermpiksler fra plassen til [lng, lat]. Stedet og fire punkter rundt det må være
 * vann. Gir [] når kartet ikke kan hentes (uten nett).
 */
export async function finnGlitter(tilLngLat) {
	const kandidater = Array.from({ length: GLITTER_KANDIDATER }, () => {
		const vinkel = Math.random() * 2 * Math.PI;
		const px = GLITTER_AVSTAND_MIN_PX + Math.random() * (GLITTER_AVSTAND_MAKS_PX - GLITTER_AVSTAND_MIN_PX);
		const [dx, dy, k] = [Math.cos(vinkel) * px, Math.sin(vinkel) * px, GLITTER_KANT_PX];
		return [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]].map(([kx, ky]) => tilLngLat(dx + kx, dy + ky));
	});
	const vannVed = (p) => erVannVed(p, GLITTER_SJEKK_ZOOM).catch(() => null);
	const iVann = await Promise.all(kandidater.map(async (punkter) => (await Promise.all(punkter.map(vannVed))).every(Boolean)));
	return kandidater
		.filter((_, i) => iVann[i])
		.map(([sted]) => sted)
		.slice(0, GLITTER_ANTALL);
}

/** Utenfor kanten av kartet (piksler) der måken starter og slutter. */
const MÅKE_UTENFOR_PX = 40;
/** Hvor langt fra plassen (piksler) banen kan gå forbi. */
const MÅKE_FORBI_PX = 70;

/**
 * Send en måke over kartet i `beholder` (kartets element), forbi `plass` (skjermpiksler).
 * Første måke kommer fra siden; senere kommer hver måke fra en ny, tilfeldig retning (minst
 * MÅKE_NY_RETNING grader fra `forrigeRetning`), med en tilfeldig silhuett og fart. Måken vender
 * hodet i flyretningen og fjernes når den er over. Gir retningen (grader), til neste gang.
 */
export function slippMåke(beholder, plass, forrigeRetning = null) {
	const { clientWidth: bredde, clientHeight: høyde } = beholder;
	// Er plassen utenfor bildet (f.eks. under «Fly veien»), flyr måken over midten av skjermen
	const synlig = plass.x >= 0 && plass.y >= 0 && plass.x <= bredde && plass.y <= høyde;
	const punkt = synlig ? plass : { x: bredde / 2, y: høyde / 2 };
	let retning;
	if (forrigeRetning == null) retning = Math.random() < 0.5 ? 0 : 180;
	else retning = (forrigeRetning + MÅKE_NY_RETNING + Math.random() * (360 - 2 * MÅKE_NY_RETNING)) % 360;
	const r = (retning * Math.PI) / 180;
	const [ux, uy] = [Math.cos(r), Math.sin(r)];
	// Forbi plassen litt til siden, og langt nok ut til at start og slutt er utenfor kartet
	const side = (Math.random() - 0.5) * 2 * MÅKE_FORBI_PX;
	const midt = { x: punkt.x - uy * side, y: punkt.y + ux * side };
	const lengde = Math.hypot(bredde, høyde) / 2 + MÅKE_UTENFOR_PX + Math.hypot(midt.x - bredde / 2, midt.y - høyde / 2);
	const fra = { x: midt.x - ux * lengde, y: midt.y - uy * lengde };
	const til = { x: midt.x + ux * lengde, y: midt.y + uy * lengde };
	// Flyturen er én lineær flytting på grafikkbrikken (translate3d), så en sein måke hakker ikke mer enn en rask
	const sein = Math.random() < MÅKE_SEIN_ANDEL;
	const tid = sein ? MÅKE_SEIN_MIN + Math.random() * (MÅKE_SEIN_MAKS - MÅKE_SEIN_MIN) : MÅKE_TID_MIN + Math.random() * (MÅKE_TID_MAKS - MÅKE_TID_MIN);
	const el = document.createElement("div");
	el.className = "maake";
	el.setAttribute("aria-hidden", "true");
	el.innerHTML = måkeSvg(MÅKE_SLAG[Math.floor(Math.random() * MÅKE_SLAG.length)]);
	el.style.setProperty("--fra-x", `${fra.x}px`);
	el.style.setProperty("--fra-y", `${fra.y}px`);
	el.style.setProperty("--til-x", `${til.x}px`);
	el.style.setProperty("--til-y", `${til.y}px`);
	el.style.setProperty("--maake-tid", `${Math.round(tid)}ms`);
	el.style.setProperty("--maake-skala", (MÅKE_SKALA_MIN + Math.random() * (MÅKE_SKALA_MAKS - MÅKE_SKALA_MIN)).toFixed(2));
	// Tegningen har hodet opp; drei den så hodet peker i flyretningen
	el.style.setProperty("--maake-vinkel", `${retning + 90}deg`);
	el.style.setProperty("--slag-vent", `${(-Math.random() * 2).toFixed(2)}s`);
	beholder.append(el);
	setTimeout(() => el.remove(), tid);
	return retning;
}
