// Lakseelvene i kommunen: når de er åpne, kvoter og hvor man får fiskekort (eieren 2026-12-23).
// Elvene står i LAKSEELVER i kommunens fil. Fisketidene er fra den landsdekkende forskriften, som endres
// nesten hvert år før sesongen, så appen sier bare «åpen nå» i året datoene er lest for. Senere år ber
// den deg sjekke forskriften selv. Oppdatering: docs/ny-kommune.md, avsnitt 6 (LAKSEELVER).

import { esc } from "./felles.js";

/** Forskriften fisketidene er fra, og året de gjelder for i appen. Rett `år` og `lest` når elvene er sjekket på nytt. */
export const LAKSEFORSKRIFT = {
	navn: "Forskrift om fiske etter anadrome laksefisk i vassdrag",
	lenke: "https://lovdata.no/dokument/SF/forskrift/2021-03-15-798",
	år: 2026,
	lest: "23.12.2026",
	sistEndret: "13.04.2026",
};
const FISKEAVGIFT = "https://fiskeravgift.miljodirektoratet.no/";
const UKEDAGER = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const ART_NAVN = { laks: "Laks", sjøørret: "Sjøørret" };

/** «1. juli–15. august» av ["07-01", "08-15"]. */
const periode = ([fra, til]) => [fra, til].map((d) => new Date(`2026-${d}T12:00`).toLocaleDateString("nb", { day: "numeric", month: "long" })).join("–");

/**
 * Om elva er åpen for minst én art datoen `nå`: «åpen», «stengt», «ikke åpnet» eller «ukjent» (et annet år
 * enn forskriften er lest for, eller en dag der forskriften og elveeierlaget (`egenTid`) sier ulikt).
 */
export function elvStatus(elv, nå = new Date()) {
	if (!elv.åpen) return "ikke åpnet";
	if (nå.getFullYear() !== LAKSEFORSKRIFT.år) return "ukjent";
	const dag = `${String(nå.getMonth() + 1).padStart(2, "0")}-${String(nå.getDate()).padStart(2, "0")}`;
	const innenfor = ([fra, til]) => dag >= fra && dag <= til;
	const iTiden = Object.values(elv.åpen).some(innenfor);
	if (elv.egenTid && innenfor(elv.egenTid) !== iTiden) return "ukjent";
	return iTiden && !(elv.stengteDager ?? []).includes(UKEDAGER[nå.getDay()]) ? "åpen" : "stengt";
}

const STATUS_TEKST = { "åpen": "I fisketiden i dag", stengt: "Stengt i dag", "ikke åpnet": "Ikke åpnet for fiske etter laks og sjøørret" };

function elvHtml(elv, nå) {
	const status = elvStatus(elv, nå);
	const tekst = STATUS_TEKST[status] ?? (elv.egenTid && nå.getFullYear() === LAKSEFORSKRIFT.år ? "Kildene er uenige om i dag" : `Sjekk fisketiden for ${nå.getFullYear()}`);
	const arter = Object.entries(elv.åpen ?? {}).map(([art, tid]) => `<li><b>${ART_NAVN[art]}:</b> ${periode(tid)}</li>`);
	const lukket = Object.keys(ART_NAVN).filter((a) => elv.åpen && !elv.åpen[a]);
	return `<details class="vannliste-gruppe lakseelv"><summary><span>${esc(elv.navn)}<small>${tekst}</small></span></summary>
		${elv.åpen ? `<ul class="elv-tider">${arter.join("")}${lukket.map((a) => `<li><b>${ART_NAVN[a]}:</b> ikke åpnet – skal settes ut igjen</li>`).join("")}
			${elv.stengteDager ? `<li><b>Stengt hver uke:</b> ${esc(new Intl.ListFormat("nb").format(elv.stengteDager))}</li>` : ""}
			${elv.kvote ? `<li><b>Kvote:</b> ${esc(elv.kvote)}</li>` : ""}</ul>
		${elv.egenTid ? `<p>Elveeierlaget oppgir en annen fisketid, ${periode(elv.egenTid)}. Spør dem før du fisker på en dag der de to ikke er enige.</p>` : ""}
		${elv.midtsesong ? "<p>Fisket vurderes midt i sesongen og kan bli begrenset eller stoppet på kort varsel.</p>" : ""}
		<p>${elv.kort ? `Fiskekort og lokale regler: <a href="${esc(elv.kort.lenke)}" target="_blank" rel="noopener">${esc(elv.kort.navn)}</a>.` : "Appen har ikke funnet hvem som selger fiskekort her. Spør grunneier."}</p>` : ""}
		<div class="actions"><button type="button" class="secondary" data-elv="${esc(elv.navn)}">Vis i kartet</button></div>
	</details>`;
}

/** Avsnittet om laks og sjøørret i «Regler & kort», med elvene i kommunen når den har noen. */
export function lakseelverHtml(elver, { iKommunen, nå = new Date() }) {
	const f = LAKSEFORSKRIFT;
	const forskrift = `<a href="${f.lenke}" target="_blank" rel="noopener">forskriften på Lovdata</a>`;
	return `<p>For å fiske laks og sjøørret i elver må du ha fiskekort for elva og betale <a href="${FISKEAVGIFT}" target="_blank" rel="noopener">fiskeravgift til staten</a> (ikke de under 18 år).</p>
		<p>Bare elver som står som åpne i ${forskrift}, kan fiskes. ${elver.some((e) => e.åpen) ? "" : `Ingen elver ${esc(iKommunen)} er åpne.`}</p>
		${elver.map((e) => elvHtml(e, nå)).join("")}
		${elver.length ? `<p class="muted">Fisketidene og kvotene er fra ${forskrift} for ${f.år} (lest ${f.lest}, sist endret ${f.sistEndret}). De endres ofte før sesongen, og elva kan ha kortere sesong og strengere regler. Sjekk alltid hos den som selger kortet før du fisker.</p>` : ""}`;
}
