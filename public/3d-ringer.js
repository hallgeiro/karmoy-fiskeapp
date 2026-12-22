// Ringer, fiskevak, solglitter og måker i 3D (se ringer.js og sjopynt.js). Delt ut av 3d.js
// (gjennomgangen 2026-12-21).
import { tilstand } from "/3d-felles.js";
import { kameraGår } from "/3d-fly.js";
import { finnRingSteder, RINGER_HTML, RINGER_VENT, ringerAv, VAK_VALG, vakPause } from "/ringer.js";
import { finnGlitter, GLITTER_HTML, GLITTER_TID_MAKS, GLITTER_TID_MIN, GLITTER_VENT_MAKS, måkePause, slippMåke } from "/sjopynt.js";
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";

// Når kameraet har kommet fram til vannet, brer ringer seg ut ved vannet og et par steder til. I 3D
// ligger ringene flatt på vannflaten (pitchAlignment «map»), så de følger perspektivet.
/**
 * I 3D er ringene mindre og saktere (3d.css), og stedene må ha vann helt ut til kanten av ringene.
 * Strengere sjekk, så flere punkter prøves.
 */
const RINGER_3D_VALG = { kant: 24, minPx: 30, maksPx: 90, antall: 60 };
/** Hvor lenge ringene på ett sted står i 3D (må være minst like lang som den lengste ringen i 3d.css). */
const RINGER_3D_TID = 4000;
let ringer3d = [];
export let ringerFor3d = null;

/**
 * Legg ringer (eller glitter, med `slag`) på ett sted, med forsinkelse `vent` sekunder. Uten
 * `slag.tid` blir markøren stående til et annet vann velges. Glitteret står rett mot kameraet.
 */
function ringerVed3d([lng, lat], vent = 0, slag = { klasse: "vann-ringer", html: RINGER_HTML, tid: RINGER_3D_TID, flat: true }) {
	const el = document.createElement("div");
	el.className = slag.klasse;
	el.innerHTML = slag.html;
	el.style.setProperty("--sted-vent", `${vent}s`);
	const m = new maplibregl.Marker({ element: el, ...(slag.flat ? { pitchAlignment: "map", rotationAlignment: "map" } : {}) }).setLngLat([lng, lat]).addTo(tilstand.kart);
	ringer3d.push(m);
	if (!slag.tid) return el;
	setTimeout(() => {
		m.remove();
		ringer3d = ringer3d.filter((r) => r !== m);
	}, slag.tid + vent * 1000);
	return el;
}

/**
 * Gjør om en forskyvning (dx, dy) i skjermpiksler til et punkt på bakken rundt `senter`, som om
 * kameraet så rett ned: piksler blir meter etter målestokken midt i bildet, dreid etter kompasset.
 * Uten dette strekker perspektivet avstandene oppover i bildet, og stedene havnet langt unna.
 */
/** Meter per skjermpiksel på tvers midt i bildet ved [lng, lat]. */
function meterPerPx3d([lng, lat]) {
	const midt = tilstand.kart.project([lng, lat]);
	return tilstand.kart.unproject([midt.x + 50, midt.y]).distanceTo(tilstand.kart.unproject([midt.x - 50, midt.y])) / 100;
}

function bakkePunkt([lng, lat]) {
	const meterPerPx = meterPerPx3d([lng, lat]);
	const b = (tilstand.kart.getBearing() * Math.PI) / 180;
	const meterPerGrad = 111_320;
	return (dx, dy) => {
		const øst = (dx * Math.cos(b) - dy * Math.sin(b)) * meterPerPx;
		const nord = (-dx * Math.sin(b) - dy * Math.cos(b)) * meterPerPx;
		return [lng + øst / (meterPerGrad * Math.cos((lat * Math.PI) / 180)), lat + nord / meterPerGrad];
	};
}

let vakTidtaker3d = null;
let måkeTidtaker3d = null;
/** Første måke kommer litt etter at kameraet har landet (om lag 1–4 s). */
const FØRSTE_MÅKE_MS = 2500;

/** Retningen til forrige måke, så neste kommer fra en annen kant (null = første ved denne plassen). */
let måkeRetning3d = null;

/** Måker over sjøfiskeplassen `v` med ujevne mellomrom, så lenge den er valgt. */
function planleggMåke3d(v, første = true) {
	if (første) måkeRetning3d = null;
	clearTimeout(måkeTidtaker3d);
	måkeTidtaker3d = setTimeout(
		() => {
			if (ringerFor3d !== v.id || ringerAv()) return;
			// Også under «Fly veien» og «Fly rundt» (eieren): måken flyr over skjermen mens kameraet beveger seg
			måkeRetning3d = slippMåke(tilstand.kart.getContainer(), tilstand.kart.project([v.lng, v.lat]), måkeRetning3d);
			planleggMåke3d(v, false);
		},
		første ? FØRSTE_MÅKE_MS * (0.5 + Math.random()) : måkePause(),
	);
}

/**
 * Fiskevak i 3D: så lenge vannet `v` er valgt, kommer et enkelt ringsett et tilfeldig sted i vannet
 * med ujevne mellomrom. Hopper over mens kameraet beveger seg («Fly rundt», «Fly veien»), og stopper
 * når et annet vann velges.
 */
function planleggVak3d(v) {
	clearTimeout(vakTidtaker3d);
	vakTidtaker3d = setTimeout(async () => {
		if (ringerFor3d !== v.id || ringerAv()) return;
		if (!kameraGår()) {
			const [sted] = await finnRingSteder([v.lng, v.lat], bakkePunkt([v.lng, v.lat]), { ...RINGER_3D_VALG, ...VAK_VALG, maksPx: RINGER_3D_VALG.maksPx * 1.4 });
			if (ringerFor3d !== v.id) return;
			if (sted && !kameraGår()) ringerVed3d(sted);
		}
		planleggVak3d(v);
	}, vakPause());
}

/** Ringer ved vannet `v` når kameraet står stille (etter flyturen dit). */
export function visRinger3d(v) {
	if (!v || ringerAv()) return;
	ringerFor3d = v.id;
	const vis = async () => {
		if (ringerFor3d !== v.id) return; // et annet vann er valgt i mellomtiden
		for (const r of ringer3d) r.remove();
		ringer3d = [];
		for (const m of tilstand.kart.getContainer().querySelectorAll(".maake")) m.remove();
		// Sjøfiskeplassene ligger på land: solglitter på sjøen og måker, ingen ringer eller fiskevak
		if (v.sjø) {
			planleggMåke3d(v);
			const steder = await finnGlitter([v.lng, v.lat], bakkePunkt([v.lng, v.lat]));
			if (ringerFor3d !== v.id) return;
			for (const p of steder) {
				const el = ringerVed3d(p, 0, { klasse: "sjo-glitter", html: GLITTER_HTML, tid: 0 });
				el.style.setProperty("--glitter-vent", `${(Math.random() * GLITTER_VENT_MAKS).toFixed(2)}s`);
				el.style.setProperty("--glitter-tid", `${(GLITTER_TID_MIN + Math.random() * (GLITTER_TID_MAKS - GLITTER_TID_MIN)).toFixed(2)}s`);
			}
			return;
		}
		ringerVed3d([v.lng, v.lat]);
		const steder = await finnRingSteder([v.lng, v.lat], bakkePunkt([v.lng, v.lat]), RINGER_3D_VALG);
		if (ringerFor3d !== v.id) return;
		steder.forEach((p, i) => ringerVed3d(p, RINGER_VENT[i]));
		planleggVak3d(v);
	};
	if (tilstand.kart.isMoving()) tilstand.kart.once("moveend", vis);
	else vis();
}


/** Sier hvilket vann ringene skal komme ved; settes før kameraet flyr dit (velgVann i 3d.js). */
export function ringerFor(id) {
	ringerFor3d = id;
}
