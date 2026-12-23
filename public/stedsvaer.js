// Været de neste timene på en tur eller en sjøfiskeplass, i infoboksen (eieren 2026-12-23).
// Varselet er for selve stedet (avrundet til om lag 1 km), via appens egen server med Open-Meteo som
// kilde. Farevarslene er fra Meteorologisk institutt og står øverst i infoboksen når det er noen. Uten nett vises siste lagrede varsel for kommunen, og teksten sier at det er det.

import { STED, hentFarevarsler, hentStedsvarsel, lagretVarsel } from "./varsel.js";
import { TIDSSONE } from "./kommune.js";
import { esc } from "./felles.js";

const TIME_MS = 3600000;
/** Hver kolonne dekker tre timer, og fire kolonner gir de neste tolv timene. */
const TIMER_PER_BOLK = 3;
const ANTALL_BOLKER = 4;
/** Vindkast fra denne styrken utheves (stiv kuling, 14 m/s). */
const STERK_VIND = 14;
/** Mindre nedbør enn dette på tre timer vises som opphold. */
const OPPHOLD_MM = 0.1;

/** Plassen i infoboksen som `visStedsvær` fyller. */
export const STEDSVÆR_FELT = `<section class="stedsvaer" aria-label="Været de neste timene" data-stedsvaer><h3>Været de neste 12 timene</h3><div data-stedsvaer-innhold><p class="muted">Henter været …</p></div></section>`;

// ---------- Ren logikk (testes i test/stedsvaer.spec.mjs) ----------

/**
 * De neste timene i bolker på tre timer fra timen vi er i: temperatur ved starten, samlet nedbør, og
 * sterkeste vind og vindkast i bolken. Tall som mangler i varselet, blir null. Bolker uten data tas ikke med.
 */
export function værBolker(varsel, nå = Date.now()) {
	const første = varsel.tider.findIndex((t) => t + TIME_MS > nå);
	if (første < 0) return [];
	const bolker = [];
	for (let b = 0; b < ANTALL_BOLKER; b++) {
		const fra = første + b * TIMER_PER_BOLK;
		if (fra + TIMER_PER_BOLK > varsel.tider.length) break;
		const tall = (liste) => (liste ?? []).slice(fra, fra + TIMER_PER_BOLK).filter(Number.isFinite);
		const største = (liste) => (tall(liste).length ? Math.max(...tall(liste)) : null);
		const nedbør = nedbørstimer(varsel.nedbør, fra);
		bolker.push({
			fra: varsel.tider[fra],
			temp: Number.isFinite(varsel.temp?.[fra]) ? varsel.temp[fra] : null,
			nedbør: nedbør.length === TIMER_PER_BOLK ? nedbør.reduce((sum, mm) => sum + mm, 0) : null,
			vind: største(varsel.vind),
			kast: største(varsel.kast),
		});
	}
	return bolker;
}

/** Open-Meteo oppgir nedbøren for timen før klokkeslettet, så bolken fra 12 til 15 er verdiene kl. 13, 14 og 15. */
const nedbørstimer = (liste, fra) => (liste ?? []).slice(fra + 1, fra + 1 + TIMER_PER_BOLK).filter(Number.isFinite);

const klokke = (ms) => new Date(ms).toLocaleTimeString("nb", { hour: "2-digit", minute: "2-digit", timeZone: TIDSSONE });
const tallTekst = (n, desimaler = 0) => n.toLocaleString("nb", { maximumFractionDigits: desimaler }).replace("-0", "0");

function bolkHtml(b) {
	const regn = b.nedbør === null ? "–" : b.nedbør < OPPHOLD_MM ? "Opphold" : `${tallTekst(b.nedbør, 1)} mm`;
	const vind = b.vind === null ? "–" : `${tallTekst(b.vind)} m/s`;
	const kast = b.kast === null ? "" : `<small${b.kast >= STERK_VIND ? ' class="sterk"' : ""}>kast ${tallTekst(b.kast)}</small>`;
	return `<li><b>${klokke(b.fra)}</b><span class="stedsvaer-temp">${b.temp === null ? "–" : `${tallTekst(b.temp)}°`}</span><span>${regn}</span><span>${vind}${kast}</span></li>`;
}

/** Varselet som en rad med fire kolonner og en linje om kilden. */
export function stedsværHtml(varsel, { nå = Date.now(), hvor = "stedet" } = {}) {
	const bolker = varsel ? værBolker(varsel, nå) : [];
	if (!bolker.length) return `<p class="muted">Fikk ikke hentet været. Prøv igjen når du har nett.</p>`;
	const kilde = `<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>`;
	const om = varsel.fraCache
		? `Uten nett: siste lagrede varsel for hele ${esc(STED.navn)}, hentet ${new Date(varsel.hentet).toLocaleDateString("nb", { weekday: "long" })} kl. ${klokke(varsel.hentet)}.`
		: `Varsel for ${esc(hvor)} fra ${kilde}. Hver kolonne er tre timer, med nedbøren samlet og den sterkeste vinden.`;
	return `<ul class="stedsvaer-timer">${bolker.map(bolkHtml).join("")}</ul><p class="muted">${om}</p>`;
}

// ---------- Farevarsler ----------
const NIVÅER = { Yellow: { klasse: "gult", navn: "gult nivå" }, Orange: { klasse: "oransje", navn: "oransje nivå" }, Red: { klasse: "roedt", navn: "rødt nivå" } };
/** De alvorligste varslene først. */
const REKKEFØLGE = ["Red", "Orange", "Yellow"];
const MET_LENKE = "https://www.met.no/vaer-og-klima/ekstremvaervarsler-og-andre-farevarsler";

/** Varslene som fortsatt gjelder eller kommer, fra GeoJSON-en hos Meteorologisk institutt, alvorligste først. */
export function gyldigeFarevarsler(features, nå = Date.now()) {
	return features
		.map((f) => ({ ...f.properties, fra: Date.parse(f.when?.interval?.[0]), til: Date.parse(f.when?.interval?.[1] ?? f.properties?.eventEndingTime) }))
		.filter((v) => v.status === "Actual" && v.type !== "Cancel" && NIVÅER[v.riskMatrixColor] && !(v.til <= nå))
		.sort((a, b) => REKKEFØLGE.indexOf(a.riskMatrixColor) - REKKEFØLGE.indexOf(b.riskMatrixColor) || a.fra - b.fra);
}

const dagOgTid = (ms) => `${new Date(ms).toLocaleDateString("nb", { weekday: "long", timeZone: TIDSSONE })} kl. ${klokke(ms)}`;

/** Farevarslene som bokser øverst i infoboksen. Teksten er den Meteorologisk institutt skriver. */
export function farevarselHtml(varsler) {
	const boks = (v) => {
		const nivå = NIVÅER[v.riskMatrixColor];
		const tid = [Number.isFinite(v.fra) ? `Fra ${dagOgTid(v.fra)}` : "", Number.isFinite(v.til) ? `til ${dagOgTid(v.til)}` : ""].filter(Boolean).join(" ");
		const lenke = /^https:\/\/(www\.)?(met|yr)\.no\//.test(v.web ?? "") ? v.web : MET_LENKE;
		return `<details class="farevarsel farevarsel-${nivå.klasse}"><summary><b>${esc(v.eventAwarenessName ?? "Farevarsel")}, ${nivå.navn}</b><small>${tid}</small></summary>
			<p>${esc(v.description ?? "")}</p>${v.instruction ? `<p>${esc(v.instruction)}</p>` : ""}
			<p class="muted">Gjelder ${esc(v.area ?? "området")}. Fra <a href="${esc(lenke)}" target="_blank" rel="noopener">Meteorologisk institutt</a>.</p></details>`;
	};
	return varsler.map(boks).join("");
}

// ---------- Nettleser ----------

/**
 * Fyller været i infoboksen `ark` for `punkt`, og setter farevarslene under tittelen. `hvor` er hva
 * varselet gjelder («stedet», «midten av turen»). Er en annen infoboks åpnet i mellomtiden, røres den ikke.
 */
export async function visStedsvær(ark, punkt, hvor = "stedet") {
	const felt = ark.querySelector("[data-stedsvaer-innhold]");
	if (!felt) return;
	const [varsel, farevarsler] = await Promise.all([hentStedsvarsel(punkt).catch(() => lagretVarsel()), hentFarevarsler(punkt).then((f) => gyldigeFarevarsler(f), () => null)]);
	if (!felt.isConnected) return;
	felt.innerHTML = stedsværHtml(varsel, { hvor }) + farevarselLinje(farevarsler);
	if (farevarsler?.length) ark.querySelector(".ark-tittel, h2").insertAdjacentHTML("afterend", farevarselHtml(farevarsler));
}

/** Linja under været: om det er farevarsler, eller at de ikke kunne hentes. */
export function farevarselLinje(varsler) {
	const kilde = `<a href="${MET_LENKE}" target="_blank" rel="noopener">Meteorologisk institutt</a>`;
	if (!varsler) return `<p class="muted">Fikk ikke sjekket farevarslene. Se ${kilde}.</p>`;
	if (!varsler.length) return `<p class="muted">Ingen farevarsler her nå, ifølge ${kilde}.</p>`;
	return `<p class="muted">${varsler.length === 1 ? "Ett farevarsel" : `${varsler.length} farevarsler`} gjelder her. Se øverst.</p>`;
}
