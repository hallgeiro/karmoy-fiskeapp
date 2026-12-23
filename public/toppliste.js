// Topplista: de navngitte toppene i den valgte kommunen som liste (eieren 2026-12-22: «En liste over
// topper i hver kommune»). Åpnes fra turlista. Nedtrekk som i vannlista: øverst toppene appen har en
// tur til, så kommunens landsdeler der den har det (LANDSDELER: Karmøy), ellers høyden. app.js åpner
// toppen som velges; søket og de åpne gruppene er felles med vannlista (vannliste.js).

import { esc } from "./felles.js";
import { LANDSDELER } from "./kommune.js";
import { nærmesteFørst } from "./naermeg.js";
import { avstandM } from "./rute.js";
import { forenkle } from "./sok.js";

// ---------- Turer til toppene ----------

/** Et stoppested i et turforslag regnes som toppen når det ligger nærmere enn dette. */
const FORSLAG_NÆR_M = 150;
/**
 * En av kommunens turer regnes som en tur til toppen når målet har samme navn og traseen kommer
 * nærmere enn dette. Traseen er lest ut av kommunens turkart og navnet kan stå litt ved siden av
 * toppen, så grensa er romslig; uten samme navn teller ikke en sti som bare går forbi.
 */
const KOMMUNETUR_NÆR_M = 350;

/**
 * Turene appen har til hver topp: Map fra topp-id til [{ id, navn }], der `id` åpnes som et turforslag
 * (`data-forslag`). `forslag` er turforslag.json (et stoppested ved toppen) og `kommuneturer`
 * kommuneturer.json (målet heter det samme som toppen, og traseen går dit); begge kan være null.
 * Merkede ruter fra Kartverket er ikke med: de har ikke noe mål å sammenligne med.
 */
export function turerTilTopper(topper, forslag, kommuneturer) {
	const turer = new Map();
	const leggTil = (topp, t) => {
		const før = turer.get(topp.id) ?? [];
		// Kommunen fører samme tur under to bygder når den kan gås fra begge (Steinslandsnuten); én knapp er nok
		if (!før.some((x) => x.navn === t.navn)) turer.set(topp.id, [...før, { id: t.id, navn: t.navn }]);
	};
	for (const t of forslag?.turer ?? []) {
		for (const topp of topper) if (t.punkter.some((p) => avstandM(p, topp) <= FORSLAG_NÆR_M)) leggTil(topp, t);
	}
	for (const t of kommuneturer?.turer ?? []) {
		for (const topp of topper) {
			if (topp.navn !== t.mål) continue;
			if (t.linje.some(([lng, lat]) => avstandM({ lng, lat }, topp) <= KOMMUNETUR_NÆR_M)) leggTil(topp, t);
		}
	}
	return turer;
}

// ---------- Lista ----------

/** Nedre grense for hver høydegruppe (moh.), høyeste først. Den siste gruppa er alt under den laveste grensa. */
const HØYDEGRENSER = [600, 400, 200, 100];

/** Høydegruppene: { id, navn, har(topp) }, høyeste først, og «Høyde ikke kjent» til slutt. */
function høydegrupper() {
	const grupper = HØYDEGRENSER.map((fra, i) => {
		const til = HØYDEGRENSER[i - 1];
		return { id: `moh-${fra}`, navn: til ? `${fra}–${til} moh.` : `Over ${fra} moh.`, har: (t) => t.moh != null && t.moh >= fra && (!til || t.moh < til) };
	});
	const lavest = HØYDEGRENSER.at(-1);
	grupper.push({ id: "moh-0", navn: `Under ${lavest} moh.`, har: (t) => t.moh != null && t.moh < lavest });
	grupper.push({ id: "moh-ukjent", navn: "Høyde ikke kjent", har: (t) => t.moh == null });
	return grupper;
}

/** Høyeste først; topper uten kjent høyde sist, og like høye etter navn. */
const høyestFørst = (a, b) => (b.moh ?? -1) - (a.moh ?? -1) || a.navn.localeCompare(b.navn, "nb");

/** «3 topper» / «1 topp». */
const antallTekst = (n) => `<span data-antall-vist>${n}</span> ${n === 1 ? "topp" : "topper"}`;

/**
 * Topplista som nedtrekk. `turer` er Map fra topp-id til turene dit (turerTilTopper) og `besøkte`
 * id-ene til toppene du har vært på. Knappene har `data-topp-id` og `data-søk` (navnet, forenklet).
 * `åpne` er id-ene til gruppene som skal stå åpne; `landsdeler` er kommunens LANDSDELER (byttes ut i
 * testene). Toppene med tur står både i den første gruppa og der de hører hjemme.
 * Med `nær` (posisjonen din) er det én gruppe med alle toppene, de nærmeste først.
 */
export function topplisteHtml(topper, { turer = new Map(), besøkte = new Set(), åpne = new Set(), landsdeler = LANDSDELER, nær = null } = {}) {
	if (!topper.length) return `<p class="muted">Toppene hentes fra nettet. Prøv igjen når du har dekning.</p>`;
	const inndeling = landsdeler ? landsdeler.navn.map((navn, nr) => ({ id: `del-${nr}`, navn, har: (t) => landsdeler.finn(t.lat, t.lng) === navn })) : høydegrupper();
	const grupper = nær ? [{ id: "naer", navn: "Nærmest deg", info: "avstand i luftlinje", topper: nærmesteFørst(topper, nær) }] : [{ id: "tur", navn: "Topper med tur", info: "appen har en tur dit", har: (t) => turer.has(t.id) }, ...inndeling]
		.map((g) => ({ ...g, topper: topper.filter(g.har).sort(høyestFørst) }))
		.filter((g) => g.topper.length);
	const rad = (t) => {
		const deler = [...(t.avstand ? [t.avstand] : []), t.moh == null ? "høyde ikke kjent" : `ca. ${t.moh} moh.`, esc(t.type)];
		for (const tur of turer.get(t.id) ?? []) deler.push(`tur: ${esc(tur.navn)}`);
		if (besøkte.has(t.id)) deler.push("du har vært her");
		return `<li><button type="button" data-topp-id="${esc(t.id)}" data-søk="${esc(forenkle(t.navn))}">
			<span class="prikk-topp${besøkte.has(t.id) ? " besokt" : ""}" aria-hidden="true"></span><span><strong>${esc(t.navn)}</strong><small>${deler.join(" · ")}</small></span></button></li>`;
	};
	const html = grupper
		.map((g) => {
			// Bare én gruppe: ingenting å velge mellom, så vis toppene med en gang
			const åpen = åpne.has(g.id) || grupper.length === 1;
			return `<details class="vannliste-gruppe" data-gruppe="${g.id}"${åpen ? " open" : ""}>
			<summary><span>${g.navn}<small>${antallTekst(g.topper.length)}${g.info ? `<span data-skjul-ved-søk>, ${g.info}</span>` : `<span data-skjul-ved-søk>, høyeste først</span>`}</small></span></summary>
			<ul class="turliste">${g.topper.map(rad).join("")}</ul>
		</details>`;
		})
		.join("");
	return `${html}<p class="muted vannliste-tom" hidden>Ingen topper passer til søket.</p>`;
}
