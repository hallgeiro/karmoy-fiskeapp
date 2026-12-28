// Turer og topper i 3D: gåturen fra kartet, turforslag, merkede turer fra turlista og toppene.
// Delt ut av 3d.js (gjennomgangen 2026-12-21).
import { $, FLY_TIL_MS, HELE_RUTA_MAKS_ZOOM, MELDING_MS, NÆRBILDE, settTilbake, tilstand, valgtSted, visMelding } from "/3d-felles.js";
import { FLY_PITCH, RUTE_FARGE_3D, startFly, startVeiFly, vei, visVeiValg } from "/3d-fly.js";
import { alleTopperTegnes, mineTopper, SAMME_STED_M, visNavnLangsTur, visNavnRundt } from "/3d-navn.js";
import { esc } from "/felles.js";
import { gåturTekst, lagGåtur } from "/gatur.js";
import { APP_NAVN } from "/kommune.js";
import { avstandM, jevnePunkter, kameraForTur, ruteSomGeojson } from "/rute.js";
import { erNummerNavn, punktnavn, stederITuren } from "/stedsnavn.js";
import { lastTopper, TOPP_BESØKT_FARGE, TOPP_FARGE, topperSomGeojson, toppTekst, visTopperValgt } from "/topper.js";
import { forslagFakta, kommuneturLengde, lastKommuneturer, lastTurer, lastTurforslag, punkterFor, ruteLinje, ruteNr, TUR_FARGE, turNavn, turSomGeojson } from "/turer.js";
import * as maplibregl from "/vendor/maplibre/maplibre-gl.mjs";

/** Turens navn står midt på turen, regnet i steg på så mange meter langs den. */
const TUR_MIDT_STEG_M = 50;

/** Fra en tur går tilbakeknappen til lista over alle turene, ikke til kartet (eieren 2026-12-28). */
const tilbakeTilTurene = () => settTilbake("/#turer", "Tilbake til alle turene");

// ---------- Gåtur fra kartet (gatur.js) ----------

/**
 * Regner gangveien mellom punktene på nytt (som i kartet), tegner den og flytter kameraet så hele
 * turen synes. Med `fly` starter «Fly veien» med en gang.
 */
export async function visGåtur3d(punkter, fly, navn = "Gåtur") {
	tilstand.tur3d = null;
	vei.skjul();
	tilbakeTilTurene();
	visMelding("Regner ut gåturen …");
	const tur = lagGåtur({ tegn: () => {}, stier: async () => (await lastTurer())?.deler.map((d) => d.linje) ?? null });
	tur.start();
	for (const p of punkter) await tur.leggTil(p);
	tur.ferdig();
	if (!tur.etapper.some(Boolean)) return visMelding("Fant ingen gangvei for turen. Sjekk nettet og prøv igjen.", MELDING_MS);
	visMelding("");
	// Punkter uten eget navn får nærmeste stedsnavn (eieren 2026-12-21)
	const navnene = await punktnavn(punkter, async () => [...tilstand.alleVann, ...((await lastTopper())?.topper ?? [])]);
	visGåturLinje({ linje: tur.linje, tekst: gåturTekst(tur), navn, status: stederITuren(navnene) || gåturTekst(tur), punkter: punkter.map((p, i) => ({ navn: erNummerNavn(navnene[i]) ? "" : navnene[i], lng: p.lng, lat: p.lat })) }, fly);
}

/**
 * Viser et turforslag eller en av kommunens turer fra turlista (?forslag=<id>) med traseen som står i
 * turforslag.json eller kommuneturer.json. Den
 * regnes ikke på nytt fra start og mål: forslaget kan gå via punkter eieren har vist, og da ville
 * 3D ellers vist en annen vei enn kartet (eieren 2026-12-21).
 */
export async function visForslag3d(id, fly) {
	tilstand.tur3d = null;
	vei.skjul();
	tilbakeTilTurene();
	const t = (await lastTurforslag())?.turer.find((x) => x.id === id);
	// Kommunens turer (kommuneturer.json) åpnes på samme måte og har traseen fra kommunens turkart
	const fraKommunen = t ? null : (await lastKommuneturer())?.turer.find((x) => x.id === id);
	if (!t && !fraKommunen) return visMelding("Fant ikke turen. Sjekk nettet og prøv igjen.", MELDING_MS);
	if (fraKommunen) return visGåturLinje({ linje: fraKommunen.linje, tekst: kommuneturLengde(fraKommunen), navn: fraKommunen.navn, status: fraKommunen.rundtur ? `Rundtur om ${fraKommunen.mål}` : `Til ${fraKommunen.mål}` }, fly);
	visGåturLinje({ linje: t.linje, tekst: forslagFakta(t), navn: t.navn, status: t.punkter.map((p) => p.navn).join(" → "), punkter: t.punkter }, fly);
}

/**
 * Merket med turens navn midt på turen, som navnet over et vann (eieren 2026-12-23), og navnene på
 * det som ligger langs den. `punkter` er turens egne navngitte punkter ({ navn, lng, lat }).
 */
function visTurNavn(navn, linje, farge, punkter = []) {
	const jevn = jevnePunkter(linje, TUR_MIDT_STEG_M);
	const el = document.createElement("div");
	el.className = "markør3d turmerke3d";
	el.innerHTML = `<span class="navn">${esc(navn)}</span><span class="stang"></span><span class="fot" style="background:${farge}"></span>`;
	tilstand.markør?.remove();
	tilstand.markør = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat(jevn[Math.floor(jevn.length / 2)]).addTo(tilstand.kart);
	visNavnLangsTur(linje, punkter);
}

/** Flytter kameraet så hele turen ([lng, lat]) fyller plassen mellom navnet øverst og panelet nederst. */
function visHeleTuren3d(punkter) {
	const { clientWidth: bredde, clientHeight: høyde } = tilstand.kart.getContainer();
	const luft = { top: 110, bottom: $(".panel3d").offsetHeight + 30, left: 40, right: 70 };
	const kamera = kameraForTur(punkter, { bredde, høyde, luft, pitch: FLY_PITCH, maksZoom: HELE_RUTA_MAKS_ZOOM });
	if (!kamera) return;
	tilstand.kart.flyTo({ ...kamera, pitch: FLY_PITCH, bearing: 0, duration: FLY_TIL_MS });
}

/** Tegner en ferdig gåtur ({ linje, tekst, navn, status, punkter }) og flytter kameraet så hele turen synes. */
function visGåturLinje({ linje, tekst, navn, status, punkter = [] }, fly) {
	tilstand.tur3d = tilstand.gåturRute = { vei: linje, første: null, siste: null, tekst, iRuteLag: true };
	$("#vann-navn").textContent = navn;
	$("#vann-status").innerHTML = `<span class="status-prikk" style="background:${RUTE_FARGE_3D}"></span><span class="tur-steder">${esc(status)}</span>`;
	document.title = `${navn} i 3D – ${APP_NAVN}`;
	tilstand.kart.getSource("rute").setData(ruteSomGeojson(tilstand.gåturRute));
	visTurNavn(navn, linje, RUTE_FARGE_3D, punkter);
	visVeiValg();
	visHeleTuren3d(linje);
	if (fly) startVeiFly();
}

// ---------- Turer (turlista i kartet, se turer.js) ----------

/**
 * Tegner turen når 3D er åpnet for en tur fra turlista; andre turer vises ikke (eieren 2026-12-21).
 * Navnet står øverst, og kameraet viser hele ruta.
 */
export async function visTurer3d() {
	if (tilstand.startTur === null) return;
	if (!tilstand.valgt) tilbakeTilTurene();
	const data = await lastTurer();
	if (!data) return visMelding("Fant ikke turen. Sjekk nettet og prøv igjen.", MELDING_MS);
	if (!data.deler[tilstand.startTur] || tilstand.valgt) return;
	const nr = ruteNr(data, tilstand.startTur, tilstand.startTurRute);
	tilstand.kart.getSource("turer").setData(turSomGeojson(data, tilstand.startTur, nr));
	const navn = turNavn(data, tilstand.startTur, nr);
	$("#vann-navn").textContent = navn;
	$("#vann-status").innerHTML = `<span class="status-prikk" style="background:${TUR_FARGE}"></span>Merket tur · Kartverket`;
	document.title = `${navn} i 3D – ${APP_NAVN}`;
	// «Fly veien» flyr langs turen, satt sammen til én linje
	tilstand.tur3d = tilstand.gåturRute = { vei: ruteLinje(data, tilstand.startTur, nr), første: null, siste: null, tekst: navn, iRuteLag: false };
	visTurNavn(navn, tilstand.tur3d.vei, TUR_FARGE);
	visVeiValg();
	visHeleTuren3d(punkterFor(data, tilstand.startTur, nr));
	if (tilstand.startTurFly) tilstand.kart.once("moveend", () => startVeiFly());
}

// ---------- Topper (tillegg, se topper.js) ----------

/**
 * Tegner toppene når tillegget er slått på i kartet (valget deles via localStorage), eller når 3D er
 * åpnet for en topp, som da vises med visTopp3d.
 */
export async function visTopper3d() {
	if (!visTopperValgt() && tilstand.startTopp === null) return;
	const data = await lastTopper();
	if (!data) return visMelding("Fant ikke toppene. Sjekk nettet og prøv igjen.", MELDING_MS);
	const t = data.topper.find((x) => x.id === tilstand.startTopp);
	// Noe annet kan være valgt mens toppene lastet
	if (t && !valgtSted()) return visTopp3d(t, { fly: tilstand.startToppFly });
	tegnTopper(data.topper, await mineTopper());
}

function tegnTopper(topper, besøkte) {
	alleTopperTegnes();
	tilstand.kart.getSource("topper").setData(topperSomGeojson(topper, besøkte));
}

/**
 * Viser toppen `t` (fra topper.json): navn og høyde øverst, merket i kartet og navnene rundt, og
 * kameraet flyr dit. Med `fly` begynner «Fly rundt» når kameraet er framme. Alle toppene tegnes, så
 * det går an å hoppe videre. Det som var valgt før, må være ryddet bort (velgTopp i 3d.js).
 */
export async function visTopp3d(t, { fly = false } = {}) {
	tilstand.topp = t;
	const [{ topper }, besøkte] = await Promise.all([lastTopper(), mineTopper()]);
	if (tilstand.topp !== t) return; // noe annet er valgt i mellomtiden
	tegnTopper(topper, besøkte);
	$("#vann-navn").textContent = t.navn;
	$("#vann-status").innerHTML = `<span class="status-prikk" style="background:${besøkte.has(t.id) ? TOPP_BESØKT_FARGE : TOPP_FARGE}"></span>${esc(t.type)}${t.moh == null ? "" : ` · ca. ${t.moh} moh.`}${besøkte.has(t.id) ? " · du har vært her" : ""}`;
	settTilbake(`/#topp-${encodeURIComponent(t.id)}`);
	document.title = `${t.navn} i 3D – ${APP_NAVN}`;
	const el = document.createElement("div");
	el.className = "markør3d toppmerke3d";
	el.innerHTML = `<span class="navn">▲ ${esc(toppTekst(t))}</span><span class="stang"></span><span class="fot" style="background:${besøkte.has(t.id) ? TOPP_BESØKT_FARGE : TOPP_FARGE}"></span>`;
	tilstand.markør?.remove();
	tilstand.markør = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([t.lng, t.lat]).addTo(tilstand.kart);
	// Merket er nok: uten filteret sto prikken til toppen (og til en topp med to navn) rett under det,
	// så toppen så ut til å ha to markører (eieren 2026-12-23)
	const sammeSted = topper.filter((x) => avstandM(x, t) <= SAMME_STED_M).map((x) => x.id);
	tilstand.kart.setFilter("topp", ["!", ["in", ["get", "id"], ["literal", sammeSted]]]);
	// De nærmeste vannene og toppene får navnet sitt, som rundt et vann (eieren 2026-12-23)
	visNavnRundt({ punkter: [[t.lng, t.lat]], uten: sammeSted });
	tilstand.kart.flyTo({ center: [t.lng, t.lat], ...NÆRBILDE, duration: FLY_TIL_MS });
	if (fly) tilstand.kart.once("moveend", () => tilstand.topp === t && startFly());
}
