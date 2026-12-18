// Ringer i vannet: felles for kartet (app.js, Leaflet) og 3D (3d.js, MapLibre).
// Når et vann åpnes, brer ujevne ringer seg ut fra markøren og fra et par andre steder i vannet,
// som når sluk og fisk treffer vannflaten (eieren 2026-12-18). Vannene har ingen flate i dataene,
// bare et midtpunkt, så de andre stedene velges blant tilfeldige punkter rundt midtpunktet der både
// punktet og veien dit er vann i Kartverkets kart (erVannVed, samme sjekk som «Vis veien»). Uten
// nett blir det bare ringer ved markøren. Utformingen står i style.css under «Ringer i vannet».

import { erVannVed } from "/vannkart.js";

// ---------- Konstanter ----------
/** Innholdet i ett sted med ringer (tre ringer med ulik størrelse, fart og forsinkelse i CSS). */
export const RINGER_HTML = "<span></span><span></span><span></span>";
/** Hvor lenge ringene på ett sted står (må være minst like lang som CSS-animasjonen). */
export const RINGER_TID = 2600;
/** Forsinkelse (s) for de ekstra stedene etter ringene ved markøren. */
export const RINGER_VENT = [0.55, 1.15];
/** Så mange tilfeldige punkter som prøves. */
const RINGER_KANDIDATER = 30;
/** Avstand fra markøren i skjermpiksler, så stedene ikke dekker hverandre uansett zoom. */
const RINGER_AVSTAND_MIN_PX = 22;
const RINGER_AVSTAND_MAKS_PX = 70;
/** Zoom for vannsjekken i Kartverkets kart. */
const RINGER_SJEKK_ZOOM = 15;

// ---------- Hjelpere ----------
/** Ringene er av for dem som har slått av bevegelse. */
export const ringerAv = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Finn opptil RINGER_VENT.length steder i samme vann som `senter` ([lng, lat]) for flere ringer.
 * `tilLngLat(dx, dy)` gjør om en forskyvning i skjermpiksler fra senteret til [lng, lat] i kartet
 * slik det står (eller skal stå) når ringene vises. Både stedet og punktet midt mellom det og
 * senteret må være vann, så ringene ikke havner i sjøen eller i et nabovann like ved. Gir [] når
 * kartet ikke kan hentes (uten nett).
 */
export async function finnRingSteder(senter, tilLngLat) {
	const kandidater = Array.from({ length: RINGER_KANDIDATER }, () => {
		const vinkel = Math.random() * 2 * Math.PI;
		const px = RINGER_AVSTAND_MIN_PX + Math.random() * (RINGER_AVSTAND_MAKS_PX - RINGER_AVSTAND_MIN_PX);
		return tilLngLat(Math.cos(vinkel) * px, Math.sin(vinkel) * px);
	});
	const vannVed = (p) => erVannVed(p, RINGER_SJEKK_ZOOM).catch(() => null);
	const erVann = await Promise.all(
		kandidater.map(async ([lng, lat]) => (await vannVed([lng, lat])) && (await vannVed([(lng + senter[0]) / 2, (lat + senter[1]) / 2]))),
	);
	return kandidater.filter((_, i) => erVann[i]).slice(0, RINGER_VENT.length);
}
