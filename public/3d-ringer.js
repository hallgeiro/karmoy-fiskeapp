// Ringer, fiskevak, solglitter og måker i 3D (se ringer.js og sjopynt.js). Delt ut av 3d.js
// (gjennomgangen 2026-12-21).
import { tilstand } from "/3d-felles.js";
import { kameraGår } from "/3d-fly.js";
import { lagVak, nesteVak, ringerAv, ÅPNE_VENT } from "/ringer.js";
import { finnGlitter, GLITTER_HTML, GLITTER_TID_MAKS, GLITTER_TID_MIN, GLITTER_VENT_MAKS, måkePause, slippMåke } from "/sjopynt.js";
import { finnVaksted, finnVaksteder, RADIUS_SKALA_3D } from "/vaksted.js";
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";

// Når kameraet har kommet fram til vannet, vaker det noen steder i vannet. I 3D ligger ringene flatt
// på vannflaten (pitchAlignment «map»), så de følger perspektivet.
/** Punktene som måler skjermens målestokk ved et vak, ligger så mange meter til hver side. */
const MÅL_M = 20;
let ringer3d = [];
export let ringerFor3d = null;

/** Legg et vak på `sted` ({ lng, lat, radiusM } fra finnVaksted), med forsinkelse `vent` sekunder. */
function visVak3d({ lng, lat, radiusM }, vent = 0) {
	const { el, start } = lagVak(vent);
	const sted = document.createElement("div");
	sted.className = "vak-sted";
	sted.append(el);
	const m = new maplibregl.Marker({ element: sted, pitchAlignment: "map", rotationAlignment: "map" }).setLngLat([lng, lat]).addTo(tilstand.kart);
	ringer3d.push(m);
	start(
		() => radiusM / meterPerPxVed([lng, lat]),
		() => {
			m.remove();
			ringer3d = ringer3d.filter((r) => r !== m);
		},
	);
}

/** Legg et solglimt på [lng, lat]. Det står rett mot kameraet, til et annet sted velges. */
function visGlitter3d(lngLat) {
	const el = document.createElement("div");
	el.className = "sjo-glitter";
	el.innerHTML = GLITTER_HTML;
	el.style.setProperty("--glitter-vent", `${(Math.random() * GLITTER_VENT_MAKS).toFixed(2)}s`);
	el.style.setProperty("--glitter-tid", `${(GLITTER_TID_MIN + Math.random() * (GLITTER_TID_MAKS - GLITTER_TID_MIN)).toFixed(2)}s`);
	ringer3d.push(new maplibregl.Marker({ element: el }).setLngLat(lngLat).addTo(tilstand.kart));
}

const METER_PER_GRAD = 111_320;

/** Punktet `øst` og `nord` meter fra [lng, lat]. */
const flyttMeter = ([lng, lat], øst, nord) => [lng + øst / (METER_PER_GRAD * Math.cos((lat * Math.PI) / 180)), lat + nord / METER_PER_GRAD];

/**
 * Meter per skjermpiksel på tvers ved [lng, lat], målt mellom to punkter på vannet til venstre og
 * høyre for stedet sett fra kameraet. Lenger unna er det flere meter per piksel, så et vak langt
 * borte blir mindre.
 */
function meterPerPxVed(sted) {
	const b = (tilstand.kart.getBearing() * Math.PI) / 180;
	const [øst, nord] = [Math.cos(b) * MÅL_M, -Math.sin(b) * MÅL_M];
	const [v, h] = [tilstand.kart.project(flyttMeter(sted, -øst, -nord)), tilstand.kart.project(flyttMeter(sted, øst, nord))];
	return (2 * MÅL_M) / Math.max(1, Math.abs(h.x - v.x));
}

/** Meter per skjermpiksel på tvers midt i bildet ved [lng, lat]. */
function meterPerPx3d([lng, lat]) {
	const midt = tilstand.kart.project([lng, lat]);
	return tilstand.kart.unproject([midt.x + 50, midt.y]).distanceTo(tilstand.kart.unproject([midt.x - 50, midt.y])) / 100;
}

/**
 * Gjør om en forskyvning (dx, dy) i skjermpiksler til et punkt på bakken rundt `senter`, som om
 * kameraet så rett ned: piksler blir meter etter målestokken midt i bildet, dreid etter kompasset.
 * Uten dette strekker perspektivet avstandene oppover i bildet, og stedene havnet langt unna.
 */
function bakkePunkt(senter) {
	const meterPerPx = meterPerPx3d(senter);
	const b = (tilstand.kart.getBearing() * Math.PI) / 180;
	return (dx, dy) => flyttMeter(senter, (dx * Math.cos(b) - dy * Math.sin(b)) * meterPerPx, (-dx * Math.sin(b) - dy * Math.cos(b)) * meterPerPx);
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
 * Fiskevak i 3D: så lenge vannet `v` er valgt, kommer et vak et tilfeldig sted i vannet med ujevne
 * mellomrom, av og til like ved det forrige (`forrige`). Hopper over mens kameraet beveger seg («Fly
 * rundt», «Fly veien»), og stopper når et annet vann velges.
 */
function planleggVak3d(v, forrige = null) {
	clearTimeout(vakTidtaker3d);
	const { igjen, pause } = nesteVak();
	vakTidtaker3d = setTimeout(async () => {
		if (ringerFor3d !== v.id || ringerAv()) return;
		const sted = kameraGår() ? null : await finnVaksted([v.lng, v.lat], meterPerPxVed([v.lng, v.lat]), { nær: igjen ? forrige : null, skala: RADIUS_SKALA_3D });
		if (ringerFor3d !== v.id) return;
		if (sted && !kameraGår()) visVak3d(sted);
		planleggVak3d(v, sted);
	}, pause);
}

/** Vak i vannet `v` når kameraet står stille (etter flyturen dit). */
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
			const steder = await finnGlitter(bakkePunkt([v.lng, v.lat]));
			if (ringerFor3d !== v.id) return;
			for (const p of steder) visGlitter3d(p);
			return;
		}
		const steder = await finnVaksteder([v.lng, v.lat], meterPerPxVed([v.lng, v.lat]), ÅPNE_VENT.length, { skala: RADIUS_SKALA_3D });
		if (ringerFor3d !== v.id) return;
		steder.forEach((sted, i) => visVak3d(sted, ÅPNE_VENT[i]));
		planleggVak3d(v);
	};
	if (tilstand.kart.isMoving()) tilstand.kart.once("moveend", vis);
	else vis();
}


/** Sier hvilket vann ringene skal komme ved; settes før kameraet flyr dit (velgVann i 3d.js). */
export function ringerFor(id) {
	ringerFor3d = id;
}
