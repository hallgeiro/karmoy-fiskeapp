// Navnelapper i 3D: navnene på vann, sjøplasser og topper i nærheten av det som vises (et vann, en
// topp eller en tur), og langs veien mens kameraet flyr den (eieren 2026-12-23: «turer og topper bør
// også vise navn slik som når vann er valgt … når ruter flys bør navn på ting vises langs flyturen»).
// Hver lapp flyttes av kartet i hvert bilde, så det vises bare noen få om gangen.
import { NABO_MAKS, NABO_RADIUS_M, fargeFor, kantFor, prikkStil, tilstand } from "/3d-felles.js";
import { vannSomGeojson } from "/3d-vann.js";
import { esc } from "/felles.js";
import { RUTE_FARGE_3D } from "/3d-fly.js";
import { avstandM, stederNær } from "/rute.js";
import { lastSjøplasser } from "/sjofiske.js";
import { besøkteTopper, lastTopper, TOPP_BESØKT_FARGE, TOPP_FARGE, topperSomGeojson, toppTekst } from "/topper.js";
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";

// ---------- Konstanter ----------

/** Rundt en tur vises navnene på det som ligger så nær turen. */
const TUR_NAVN_RADIUS_M = 800;
/**
 * Mens kameraet flyr veien: navnene på det som ligger så nær stedet kameraet ser på, når det flyr
 * høyt (halvparten når det flyr nært), og høyst så mange. Færre enn ellers, fordi bildet er i bevegelse.
 */
const FLY_NAVN_RADIUS_M = 1200;
const FLY_NAVN_MAKS = 6;
/**
 * Et sted så nær et av turens egne punkter får ikke en lapp til (punktet er ofte selve vannet), og en
 * topp så nær toppen som vises, regnes som samme sted (Kartverket har noen topper med to navn).
 */
export const SAMME_STED_M = 60;

// ---------- Tilstand ----------

/** Lappene som vises nå: nøkkel («vann:s123», «topp:t5», «punkt:0») → MapLibre-markør. */
const lapper = new Map();
/** Toppene i kommunen og de du har vært på; tomme til lastNavnTopper() er ferdig. */
let topper = [];
let besøkte = new Set();
let topperLaster = null;
/** Sann når alle toppene tegnes (tillegget er på, eller 3D er åpnet for en topp); ellers bare de med lapp. */
let alleTopperVises = false;
/** Det som sist ble vist med visNavnRundt (ikke under flyging), så det kan vises igjen etter en flytur. */
let hvile = null;
/** Øker hver gang noe nytt skal vises, så et sent svar fra topplasten ikke tegner over det. */
let runde = 0;
let velgVann = () => {};
let velgTopp = () => {};

/** 3d.js gir funksjonene som velger et vann og en topp (et trykk på en lapp går dit). */
export function kobleNavn(valg) {
	velgVann = valg.velgVann;
	velgTopp = valg.velgTopp;
}

// ---------- Topper ----------

/** Toppene du har vært på (tabellen toppbesok), eller ingen når databasen ikke kan åpnes. */
export async function mineTopper() {
	try {
		const { query } = await import("/db.js");
		return await besøkteTopper(query);
	} catch {
		return new Set();
	}
}

/** Laster toppene til navnelappene (én gang). Uten nett og uten lagret kopi blir det ingen topplapper. */
function lastNavnTopper() {
	topperLaster ??= Promise.all([lastTopper(), mineTopper()]).then(([data, mine]) => {
		topper = (data?.topper ?? []).map((t) => ({ ...t, topp: true }));
		besøkte = mine;
	});
	return topperLaster;
}

/**
 * Laster sjøfiskeplassene til navnelappene (lastSjøplasser husker dem etter første gang). Før ble de bare
 * lastet når 3D ble åpnet for en sjøplass, så langs en tur ved sjøen manglet de (eieren 2026-12-24).
 */
async function lastNavnSjøplasser() {
	const plasser = await lastSjøplasser();
	if (plasser.length) tilstand.sjøPlasser = plasser;
}

/** Sier fra at alle toppene tegnes i kartet, så navnelappene ikke bytter dem ut med bare sine egne. */
export function alleTopperTegnes() {
	alleTopperVises = true;
}

// ---------- Lappene ----------

const nøkkelFor = (s) => `${s.punkt ? "punkt" : s.topp ? "topp" : "vann"}:${s.id}`;

function lagLapp(s) {
	// Et punkt på turen er ikke noe å trykke på; vann og topper er det
	const el = document.createElement(s.punkt ? "div" : "button");
	el.className = `nabo3d${s.punkt ? " turpunkt3d" : ""}`;
	if (s.punkt) {
		el.innerHTML = `<span class="status-prikk" style="background:${RUTE_FARGE_3D}"></span>${esc(s.navn)}`;
		return el;
	}
	el.type = "button";
	if (s.topp) {
		el.setAttribute("aria-label", `Gå til toppen ${toppTekst(s)}`);
		el.innerHTML = `<span class="status-prikk" style="background:${besøkte.has(s.id) ? TOPP_BESØKT_FARGE : TOPP_FARGE}"></span>${esc(s.navn)}`;
		el.addEventListener("click", (e) => {
			e.stopPropagation();
			velgTopp(s.id);
		});
		return el;
	}
	el.setAttribute("aria-label", `Gå til ${s.navn}`);
	el.innerHTML = `<span class="status-prikk${s.egen ? " egen" : ""}" style="${esc(prikkStil(s))}"></span>${esc(s.navn)}`;
	el.addEventListener("click", (e) => {
		e.stopPropagation();
		velgVann(s.id);
	});
	return el;
}

/**
 * Viser lapper for akkurat disse stedene. Lapper som allerede står, blir stående urørt, så de ikke
 * blinker når lista regnes ut på nytt underveis i en flytur.
 */
function visLapper(steder) {
	const nye = new Map(steder.map((s) => [nøkkelFor(s), s]));
	for (const [nøkkel, markør] of lapper) {
		if (nye.has(nøkkel)) continue;
		markør.remove();
		lapper.delete(nøkkel);
	}
	for (const [nøkkel, s] of nye) {
		if (lapper.has(nøkkel)) continue;
		lapper.set(nøkkel, new maplibregl.Marker({ element: lagLapp(s), anchor: "bottom", offset: [0, -8] }).setLngLat([s.lng, s.lat]).addTo(tilstand.kart));
	}
	if (!tilstand.stilKlar) return;
	// Sjøplassene med lapp får en prikk der de ligger; vannene har sin fra før
	tilstand.kart.getSource("sjo").setData(vannSomGeojson(steder.filter((s) => s.sjø), fargeFor, kantFor));
	// Toppene med lapp får prikken sin i kartet også når tillegget «topper» er av
	if (!alleTopperVises) tilstand.kart.getSource("topper").setData(topperSomGeojson(steder.filter((s) => s.topp), besøkte));
}

/** Stedene det kan stå navn på: bare sjøplassene eller bare vannene, eller alt (med toppene). */
function kandidater(slag) {
	if (slag === "sjø") return tilstand.sjøPlasser;
	if (slag === "vann") return tilstand.alleVann;
	return [...tilstand.alleVann, ...tilstand.sjøPlasser, ...topper];
}

function tegn({ punkter, slag = "alt", uten = [], radiusM = NABO_RADIUS_M, maks = NABO_MAKS, faste = [] }) {
	const ledige = kandidater(slag).filter((s) => !uten.includes(s.id) && !faste.some((f) => avstandM(f, s) <= SAMME_STED_M));
	visLapper([...faste.map((f, id) => ({ ...f, id, punkt: true })), ...stederNær(ledige, punkter, { radiusM, maks })]);
}

/**
 * Viser navnene på det som ligger nærmest `punkter` ([lng, lat], ett punkt eller en hel tur).
 * `slag` er «vann», «sjø» eller «alt» (vann, sjøplasser og topper), `uten` er id-ene til det som
 * allerede har merket sitt i kartet, og `faste` er turens egne punkter ({ navn, lng, lat }), som
 * alltid vises. Toppene og sjøplassene lastes ved første bruk og kommer da litt etter, hver for seg.
 */
export function visNavnRundt(valg) {
	hvile = valg;
	const denne = ++runde;
	tegn(valg);
	if (valg.slag && valg.slag !== "alt") return;
	for (const last of [lastNavnTopper, lastNavnSjøplasser]) last().then(() => denne === runde && tegn(valg));
}

/** Tar bort alle navnelappene (ingenting er valgt). */
export function skjulNavn() {
	hvile = null;
	runde++;
	visLapper([]);
}

/** Navnene rundt en tur: det som ligger langs `linje`, og turens egne `punkter` når den har det. */
export function visNavnLangsTur(linje, punkter = []) {
	visNavnRundt({ punkter: linje, radiusM: TUR_NAVN_RADIUS_M, faste: punkter.filter((p) => p.navn) });
}

/**
 * Mens kameraet flyr veien: navnene på det som ligger nær `punkt` ([lng, lat], stedet kameraet ser
 * på). `nivåer` er hvor mange zoomnivåer nærmere enn vanlig kameraet flyr (AVSTAND i 3d-felles.js).
 */
export function visNavnVedKamera(punkt, nivåer = 0) {
	runde++;
	lastNavnTopper();
	lastNavnSjøplasser();
	tegn({ punkter: [punkt], uten: hvile?.uten ?? [], radiusM: FLY_NAVN_RADIUS_M / 2 ** nivåer, maks: FLY_NAVN_MAKS, faste: hvile?.faste ?? [] });
}

/** Etter en flytur: navnene som sto før den begynte (rundt vannet eller langs turen). */
export function visNavnIgjen() {
	if (hvile) visNavnRundt(hvile);
}
