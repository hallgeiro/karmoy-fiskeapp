// Ringer i vannet: felles for kartet (app.js, Leaflet) og 3D (3d.js, MapLibre).
// Når et vann åpnes, brer ujevne ringer seg ut fra markøren og fra et par andre steder i vannet,
// som når sluk og fisk treffer vannflaten (eieren 2026-12-18). Vannene har ingen flate i dataene,
// bare et midtpunkt, så de andre stedene velges blant tilfeldige punkter rundt midtpunktet der både
// punktet og veien dit er vann i Kartverkets kart (erVannVed, samme sjekk som «Vis veien»). Uten
// nett blir det bare ringer ved markøren. Utformingen står i style.css under «Ringer i vannet».
// Ved sjøfiskeplassene er det skumkant, solglitter og måker i stedet (sjopynt.js).

import { erVannVed } from "./vannkart.js";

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

/**
 * Fiskevak: så lenge et vann står åpent, dukker et enkelt ringsett opp et tilfeldig sted i vannet med
 * ujevne mellomrom (eieren 2026-12-18). Pause i millisekunder mellom vakene.
 */
const VAK_PAUSE_MIN = 3500;
const VAK_PAUSE_MAKS = 11000;
/** Valg for å finne ett sted for et fiskevak (mer spredt enn ringene når vannet åpnes). */
export const VAK_VALG = { minPx: 18, maksPx: 110, antall: 16, steder: 1 };

// ---------- Hjelpere ----------
/** Tilfeldig pause før neste fiskevak. */
export const vakPause = () => VAK_PAUSE_MIN + Math.random() * (VAK_PAUSE_MAKS - VAK_PAUSE_MIN);

/** Ringene er av for dem som har slått av bevegelse. */
export const ringerAv = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Finn opptil RINGER_VENT.length steder i samme vann som `senter` ([lng, lat]) for flere ringer.
 * `tilLngLat(dx, dy)` gjør om en forskyvning i skjermpiksler fra senteret til [lng, lat] i kartet
 * slik det står (eller skal stå) når ringene vises. Både stedet og punktet midt mellom det og
 * senteret må være vann, så ringene ikke havner i sjøen eller i et nabovann like ved. Med `kant`
 * (piksler) må også fire punkter så langt ut fra stedet være vann, så ringene ikke brer seg inn på
 * land (brukes i 3D). Uten `medMidt` sjekkes ikke punktet mot senteret (sjøplassene ligger på land).
 * `steder` er hvor mange steder som trengs. Gir [] når kartet ikke kan hentes (uten nett).
 */
export async function finnRingSteder(
	senter,
	tilLngLat,
	{ kant = 0, minPx = RINGER_AVSTAND_MIN_PX, maksPx = RINGER_AVSTAND_MAKS_PX, antall = RINGER_KANDIDATER, medMidt = true, steder = RINGER_VENT.length } = {},
) {
	const kandidater = Array.from({ length: antall }, () => {
		const vinkel = Math.random() * 2 * Math.PI;
		const px = minPx + Math.random() * (maksPx - minPx);
		const dx = Math.cos(vinkel) * px;
		const dy = Math.sin(vinkel) * px;
		const kanter = kant ? [[kant, 0], [-kant, 0], [0, kant], [0, -kant]].map(([kx, ky]) => tilLngLat(dx + kx, dy + ky)) : [];
		return { sted: tilLngLat(dx, dy), kanter };
	});
	const vannVed = (p) => erVannVed(p, RINGER_SJEKK_ZOOM).catch(() => null);
	const alleVann = async (punkter) => (await Promise.all(punkter.map(vannVed))).every(Boolean);
	const erVann = await Promise.all(
		kandidater.map(({ sted: [lng, lat], kanter }) => alleVann([[lng, lat], ...(medMidt ? [[(lng + senter[0]) / 2, (lat + senter[1]) / 2]] : []), ...kanter])),
	);
	return kandidater
		.filter((_, i) => erVann[i])
		.map((k) => k.sted)
		.slice(0, steder);
}
