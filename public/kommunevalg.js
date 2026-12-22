// Kommunevalget: knappen i tittelen som viser valgt kommune, dialogen der brukeren bytter, og
// tekstene i index.html som følger kommunen (navn, «© Kilder»). Bytter brukeren kommune, lagres
// valget og siden lastes på nytt, så bare den nye kommunens innstillinger og data er lastet
// (public/kommune.js). Loggen er felles og følger med.

import { esc } from "/felles.js";
import { DATA_MAPPE, I_KOMMUNEN, KILDE_FISKEKORT, KOMMUNE_ID, KOMMUNE_NAVN, SJØFISKE } from "/kommune.js";
import { forslagstekst, kommuneVed } from "/kommunepunkt.js";
import { KOMMUNER, lagreKommunevalg } from "/kommuner.js";

/** Kommunens datafiler utenom vannene (de ligger i SQLite): det service workeren lagrer til bruk uten nett. */
export const DATAFILER = [...(SJØFISKE ? ["sjofiske"] : []), "turer", "topper", "turforslag"].map((navn) => `${DATA_MAPPE}/${navn}.json`);

/** Så lenge (ms) venter vi på den nye kommunens vann før vi sier at byttet krever nett. */
const BYTTE_TIDSFRIST_MS = 8000;

// ---------- Tekstene i siden ----------

/**
 * Setter kommunens navn inn i siden og tar bort det som bare gjelder andre kommuner:
 *   [data-kommune-navn]   får kommunens navn («Karmøy»)
 *   [data-i-kommunen]     får navnet med preposisjon («på Karmøy», «i Bokn»)
 *   [data-bare-kommune]   fjernes når verdien ikke er den valgte kommunens id
 *   [data-kilde-fiskekort] får kommunens kilde for fiskekort og forbud
 */
export function settKommunetekster(rot = document) {
	for (const el of rot.querySelectorAll("[data-kommune-navn]")) el.textContent = KOMMUNE_NAVN;
	for (const el of rot.querySelectorAll("[data-i-kommunen]")) el.textContent = I_KOMMUNEN;
	for (const el of rot.querySelectorAll("[data-bare-kommune]")) if (el.dataset.bareKommune !== KOMMUNE_ID) el.remove();
	for (const el of rot.querySelectorAll("[data-kilde-fiskekort]")) el.innerHTML = kildeFiskekortHtml();
	rot.querySelector("#map")?.setAttribute("aria-label", `Kart over ferskvann ${I_KOMMUNEN}`);
}

/** Raden «Fiskekort, soner og forbud» i «© Kilder»: kommunens tekst og lenker. */
function kildeFiskekortHtml() {
	const lenker = KILDE_FISKEKORT.lenker.map((l) => `<a href="${esc(l.lenke)}" target="_blank" rel="noopener">${esc(l.navn)}</a>`);
	return `${esc(KILDE_FISKEKORT.tekst)} ${lenker.length > 1 ? `${lenker.slice(0, -1).join(", ")} og ${lenker.at(-1)}` : lenker.join("")}.`;
}

// ---------- Velgeren ----------

/** Lista i dialogen: kommunene som kan velges, og de som kommer (kan ikke trykkes). */
export function kommunelisteHtml(valgt = KOMMUNE_ID) {
	return KOMMUNER.map((k) =>
		k.klar
			? `<li><button type="button" data-velg-kommune="${esc(k.id)}" aria-pressed="${k.id === valgt}"><strong>${esc(k.navn)}</strong>${k.id === valgt ? "<small>Valgt nå</small>" : ""}</button></li>`
			: `<li><button type="button" disabled><strong>${esc(k.navn)}</strong><small>Kommer</small></button></li>`,
	).join("");
}

/** Så lenge (ms) venter vi på telefonens posisjon. */
const POSISJON_TIDSFRIST_MS = 10000;

/** Telefonens posisjon som { lat, lng }, eller en feil med `code` som i GeolocationPositionError. */
function minPosisjon() {
	return new Promise((løs, avvis) => {
		if (!("geolocation" in navigator)) return avvis(new Error("Nettleseren støtter ikke posisjon."));
		navigator.geolocation.getCurrentPosition((pos) => løs({ lat: pos.coords.latitude, lng: pos.coords.longitude }), avvis, { timeout: POSISJON_TIDSFRIST_MS });
	});
}

/**
 * «Finn kommunen der jeg er»: spør telefonen om posisjonen, slår den opp hos Kartverket og merker
 * kommunen i lista. Bytter ikke selv; brukeren trykker på kommunen.
 */
async function foreslåKommune(dialog) {
	const knapp = dialog.querySelector("[data-finn-kommune]");
	const svar = dialog.querySelector(".kommuneforslag");
	knapp.disabled = true;
	svar.hidden = false;
	svar.textContent = "Finner posisjonen din …";
	try {
		const funn = await kommuneVed(await minPosisjon());
		svar.textContent = forslagstekst(funn, KOMMUNE_ID);
		for (const el of dialog.querySelectorAll(".kommuneliste .her")) el.classList.remove("her");
		if (funn?.kommune?.klar) dialog.querySelector(`[data-velg-kommune="${funn.kommune.id}"]`)?.classList.add("her");
	} catch (err) {
		svar.textContent = err.code === 1 ? "Du har ikke gitt tilgang til posisjon. Velg i lista." : "Fant ikke posisjonen din. Velg i lista.";
	}
	knapp.disabled = false;
}

/** Om den nye kommunens vann kan hentes nå. Uten dem ville kartet blitt tomt etter byttet. */
async function kanHentes(id) {
	try {
		const svar = await fetch(`/data/${id}/seed.sql`, { cache: "no-cache", signal: AbortSignal.timeout(BYTTE_TIDSFRIST_MS) });
		return svar.ok;
	} catch {
		return false;
	}
}

/**
 * Kobler knappen `#kommune-knapp` til dialogen `#skjema`. `toast` viser meldinger.
 * @param {{ toast: (tekst: string, ms?: number) => void }} valg
 */
export function kobleKommunevalg({ toast }) {
	const knapp = document.querySelector("#kommune-knapp");
	if (!knapp) return;
	knapp.querySelector("[data-kommune-navn]").textContent = KOMMUNE_NAVN;
	knapp.setAttribute("aria-label", `Valgt kommune: ${KOMMUNE_NAVN}. Bytt kommune`);
	knapp.addEventListener("click", () => {
		const dialog = document.querySelector("#skjema");
		document.querySelector("#skjema-innhold").innerHTML = `<div class="skjema kommunevalg">
			<h2>Velg kommune</h2>
			<p class="muted">Kartet, vannene, turene og reglene følger kommunen du velger. Loggen din er felles og blir med.</p>
			<button type="button" data-finn-kommune class="finn-kommune">📍 Finn kommunen der jeg er</button>
			<p class="kommuneforslag muted" role="status" hidden></p>
			<ul class="kommuneliste">${kommunelisteHtml()}</ul>
			<p class="skjema-feil" role="alert" hidden></p>
			<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Lukk</button></div>
		</div>`;
		dialog.showModal();
		dialog.querySelector("[data-avbryt]").addEventListener("click", () => dialog.close());
		dialog.querySelector("[data-finn-kommune]").addEventListener("click", () => foreslåKommune(dialog));
		dialog.querySelector(".kommuneliste").addEventListener("click", async (e) => {
			const valg = e.target.closest("[data-velg-kommune]");
			if (!valg) return;
			const id = valg.dataset.velgKommune;
			if (id === KOMMUNE_ID) return dialog.close();
			valg.disabled = true;
			const feil = dialog.querySelector(".skjema-feil");
			if (!(await kanHentes(id))) {
				feil.textContent = "Du må ha nett for å bytte kommune. Prøv igjen når du har dekning.";
				feil.hidden = false;
				valg.disabled = false;
				return;
			}
			if (!lagreKommunevalg(id)) {
				feil.textContent = "Valget kunne ikke lagres i denne nettleseren (privat modus?).";
				feil.hidden = false;
				valg.disabled = false;
				return;
			}
			toast(`Bytter til ${valg.querySelector("strong").textContent} …`);
			// Uten #vann-… i adressen, så appen ikke leter etter et vann fra forrige kommune
			location.replace(location.pathname);
		});
	});
}
