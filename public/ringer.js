// Ringer i vannet: felles for kartet (app.js, Leaflet) og 3D (3d.js, MapLibre).
// Når et vann åpnes, brer ujevne ringer seg ut fra markøren og fra et par andre steder i vannet,
// som når sluk og fisk treffer vannflaten (eieren 2026-12-18). Vannene har ingen flate i dataene,
// bare et midtpunkt, så de andre stedene velges blant tilfeldige punkter rundt midtpunktet der både
// punktet og veien dit er vann i Kartverkets kart (erVannVed, samme sjekk som «Vis veien»). Uten
// nett blir det bare ringer ved markøren. Utformingen står i style.css under «Ringer i vannet».
// Ved sjøfiskeplassene er det bølger i sjøen utenfor plassen i stedet (eieren 2026-12-18); plassene
// ligger på land, så der finnes bare steder i sjøen rundt, uten ringer ved markøren.

import { erVannVed } from "/vannkart.js";

// ---------- Konstanter ----------
/** Innholdet i ett sted med ringer (tre ringer med ulik størrelse, fart og forsinkelse i CSS). */
export const RINGER_HTML = "<span></span><span></span><span></span>";
/** Hvor lenge ringene på ett sted står (må være minst like lang som CSS-animasjonen). */
export const RINGER_TID = 2600;
/** Forsinkelse (s) for de ekstra stedene etter ringene ved markøren. */
export const RINGER_VENT = [0.55, 1.15];
/**
 * Bølger ved sjøfiskeplassene: tre bølgekammer med lys skumkant som ruller inn mot land og brytes
 * der stranden er (style.css, «Bølger»). Retningen og lengden settes per sted (--retning, --lengde).
 */
export const BØLGER_HTML = '<div class="bolge-vei"><span></span><span></span><span></span></div>';
/** Hvor lenge bølgene på ett sted står (minst like lenge som CSS-animasjonen). */
export const BØLGER_TID = 5000;
/** Så mange punkter langs veien mot land som sjekkes for å finne stranden. */
const STRAND_PRØVER = 10;
/** Korteste og lengste vei en bølge ruller (piksler). */
const BØLGE_MIN_PX = 14;
const BØLGE_MAKS_PX = 70;
const METER_PER_BREDDEGRAD = 111_320;
/** Forsinkelse (s) for hvert sted med bølger. */
export const BØLGER_VENT = [0, 0.7, 1.4];
/** Så mange tilfeldige punkter som prøves. */
const RINGER_KANDIDATER = 30;
/** Avstand fra markøren i skjermpiksler, så stedene ikke dekker hverandre uansett zoom. */
const RINGER_AVSTAND_MIN_PX = 22;
const RINGER_AVSTAND_MAKS_PX = 70;
/** Zoom for vannsjekken i Kartverkets kart. */
const RINGER_SJEKK_ZOOM = 15;

/** Valg for å finne steder i sjøen utenfor en sjøfiskeplass (sjøen må nå ut til bølgenes kant). */
export const BØLGER_VALG = { kant: 16, minPx: 24, maksPx: 80, antall: 40, medMidt: false, steder: BØLGER_VENT.length };

/**
 * Fiskevak: så lenge et vann står åpent, dukker et enkelt ringsett opp et tilfeldig sted i vannet med
 * ujevne mellomrom (eieren 2026-12-18). Pause i millisekunder mellom vakene.
 */
const VAK_PAUSE_MIN = 3500;
const VAK_PAUSE_MAKS = 11000;
/** Valg for å finne ett sted for et fiskevak (mer spredt enn ringene når vannet åpnes). */
export const VAK_VALG = { minPx: 18, maksPx: 110, antall: 16, steder: 1 };

// ---------- Hjelpere ----------
/**
 * Retning (grader, som CSS rotate med nord opp) og lengde (piksler) for bølger som ruller fra `fra`
 * mot sjøfiskeplassen `mot` (på land) og brytes der stranden er: første punkt langs veien som ikke er
 * vann i Kartverkets kart. `meterPerPx` er målestokken i kartet.
 */
export async function bølgeVei(fra, mot, meterPerPx) {
	const øst = (mot[0] - fra[0]) * METER_PER_BREDDEGRAD * Math.cos((fra[1] * Math.PI) / 180);
	const nord = (mot[1] - fra[1]) * METER_PER_BREDDEGRAD;
	const prøver = await Promise.all(
		Array.from({ length: STRAND_PRØVER }, (_, i) => {
			const t = (i + 1) / STRAND_PRØVER;
			return erVannVed([fra[0] + (mot[0] - fra[0]) * t, fra[1] + (mot[1] - fra[1]) * t], RINGER_SJEKK_ZOOM).catch(() => null);
		}),
	);
	const land = prøver.findIndex((v) => !v);
	const andel = (land < 0 ? STRAND_PRØVER : land + 0.5) / STRAND_PRØVER;
	const lengde = (Math.hypot(øst, nord) * andel) / meterPerPx;
	return { vinkel: (Math.atan2(-nord, øst) * 180) / Math.PI, lengde: Math.max(BØLGE_MIN_PX, Math.min(BØLGE_MAKS_PX, lengde)) };
}

/** Meter per piksel i et vanlig webkart (Web Mercator) på zoom `z` ved breddegrad `lat`. */
export const meterPerPiksel = (z, lat) => (156_543.034 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;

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
