// Kommunevalget: knappen i tittelen som viser valgt kommune, dialogen der brukeren bytter eller
// søker etter et vann eller en topp i alle kommunene, og
// tekstene i index.html som følger kommunen (navn, «© Kilder»). Bytter brukeren kommune, lagres
// valget og siden lastes på nytt, så bare den nye kommunens innstillinger og data er lastet
// (public/kommune.js). Loggen er felles og følger med.

import { esc } from "/felles.js";
import { ikon } from "/ikoner.js";
import { DATA_MAPPE, FRILUFT_SIDE, I_KOMMUNEN, KILDE_FISKEKORT, KOMMUNE_ID, KOMMUNE_NAVN, SJØFISKE } from "/kommune.js";
import { forslagstekst, kommuneVed } from "/kommunepunkt.js";
import { KOMMUNER, lagreKommunevalg } from "/kommuner.js";
import { MINSTE_SØK, hentRegistre, søk, treffAdresse } from "/sok.js";

/** Kommunens datafiler utenom vannene (de ligger i SQLite): det service workeren lagrer til bruk uten nett. */
export const DATAFILER = [...(SJØFISKE ? ["sjofiske"] : []), ...(FRILUFT_SIDE ? ["friluft"] : []), "turer", "topper", "turforslag"].map((navn) => `${DATA_MAPPE}/${navn}.json`);

/** Så lenge (ms) venter vi på den nye kommunens vann før vi sier at byttet krever nett. */
const BYTTE_TIDSFRIST_MS = 8000;

// ---------- Tekstene i siden ----------

/**
 * Setter kommunens navn inn i siden og tar bort det som bare gjelder andre kommuner:
 *   [data-kommune-navn]   får kommunens navn («Karmøy»)
 *   [data-i-kommunen]     får navnet med preposisjon («på Karmøy», «i Bokn»)
 *   [data-bare-kommune]   fjernes når verdien ikke er den valgte kommunens id
 *   [data-ikke-kommune]   fjernes når verdien er den valgte kommunens id
 *   [data-bare-friluft]   fjernes når kommunen ikke har friluftsområder i kartet (FRILUFT_SIDE)
 *   [data-bare-sjofiske]  fjernes når kommunen ikke har sjøfiskeplasser i kartet (SJØFISKE)
 *   [data-kilde-fiskekort] får kommunens kilde for fiskekort og forbud
 */
export function settKommunetekster(rot = document) {
	for (const el of rot.querySelectorAll("[data-kommune-navn]")) el.textContent = KOMMUNE_NAVN;
	for (const el of rot.querySelectorAll("[data-i-kommunen]")) el.textContent = I_KOMMUNEN;
	for (const el of rot.querySelectorAll("[data-bare-kommune]")) if (el.dataset.bareKommune !== KOMMUNE_ID) el.remove();
	for (const el of rot.querySelectorAll("[data-ikke-kommune]")) if (el.dataset.ikkeKommune === KOMMUNE_ID) el.remove();
	if (!SJØFISKE) for (const el of rot.querySelectorAll("[data-bare-sjofiske]")) el.remove();
	if (!FRILUFT_SIDE) for (const el of rot.querySelectorAll("[data-bare-friluft]")) el.remove();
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
 * Bytter til kommunen `id` (når den ikke alt er valgt) og laster appen på nytt, med `adresse`
 * (f.eks. «#vann-s123») når et søketreff skal åpnes. Sier fra i dialogen når byttet ikke går.
 */
async function gåTil({ dialog, knapp, id, adresse = "", toast }) {
	const feil = dialog.querySelector(".skjema-feil");
	const avbryt = (tekst) => {
		feil.textContent = tekst;
		feil.hidden = false;
		knapp.disabled = false;
	};
	knapp.disabled = true;
	if (id !== KOMMUNE_ID) {
		if (!(await kanHentes(id))) return avbryt("Du må ha nett for å bytte kommune. Prøv igjen når du har dekning.");
		if (!lagreKommunevalg(id)) return avbryt("Valget kunne ikke lagres i denne nettleseren (privat modus?).");
		toast(`Bytter til ${KOMMUNER.find((k) => k.id === id).navn} …`);
	}
	// Uten #vann-… fra forrige kommune i adressen; appen åpner `adresse` når den starter
	// (en adresse der bare #-delen er ny, laster ikke siden selv; derfor replaceState og reload)
	history.replaceState(null, "", `${location.pathname}${adresse}`);
	location.reload();
}

// ---------- Søk i alle kommunene ----------

/** Så lenge (ms) venter vi etter siste tastetrykk før vi søker. */
const SØK_PAUSE_MS = 150;

/** Treffene som knapper: navnet, og hva og hvor («Vann · Bokn»). */
function treffHtml(treff) {
	return treff
		.map((t) => `<li><button type="button" data-treff="${esc(treffAdresse(t))}" data-treff-kommune="${esc(t.kommune.id)}"><strong>${esc(t.navn)}</strong><small>${t.type === "vann" ? "Vann" : "Topp"} · ${esc(t.kommuner.map((k) => k.navn).join(" og "))}</small></button></li>`)
		.join("");
}

/** Søkefeltet i dialogen: henter registrene ved første søk, viser treff og åpner det brukeren trykker på. */
function kobleSøk({ dialog, toast }) {
	const felt = dialog.querySelector("#kommunesøk");
	const liste = dialog.querySelector(".søketreff");
	const status = dialog.querySelector(".søkestatus");
	let ventende;
	const vis = async () => {
		const tekst = felt.value;
		if (tekst.trim().length < MINSTE_SØK) {
			liste.innerHTML = "";
			status.hidden = true;
			return;
		}
		const { registre, mangler } = await hentRegistre();
		// Brukeren kan ha skrevet videre mens registrene ble hentet
		if (felt.value !== tekst) return;
		const treff = søk(tekst, registre, KOMMUNE_ID);
		liste.innerHTML = treffHtml(treff);
		const deler = [];
		if (!treff.length) deler.push("Ingen vann eller topper med det navnet.");
		if (mangler.length) deler.push(`Fikk ikke søkt i ${mangler.join(" og ")} (uten nett).`);
		status.textContent = deler.join(" ");
		status.hidden = !deler.length;
	};
	felt.addEventListener("input", () => {
		clearTimeout(ventende);
		ventende = setTimeout(vis, SØK_PAUSE_MS);
	});
	liste.addEventListener("click", (e) => {
		const knapp = e.target.closest("[data-treff]");
		if (knapp) gåTil({ dialog, knapp, id: knapp.dataset.treffKommune, adresse: knapp.dataset.treff, toast });
	});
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
			<label class="kommunesøk"><span>Søk etter et vann eller en topp i alle kommunene</span>
				<input type="search" id="kommunesøk" autocomplete="off" enterkeyhint="search" placeholder="F.eks. Vatnalandsvatnet"></label>
			<ul class="kommuneliste søketreff"></ul>
			<p class="søkestatus muted" role="status" hidden></p>
			<button type="button" data-finn-kommune class="finn-kommune">${ikon("sted")} Finn kommunen der jeg er</button>
			<p class="kommuneforslag muted" role="status" hidden></p>
			<ul class="kommuneliste">${kommunelisteHtml()}</ul>
			<p class="skjema-feil" role="alert" hidden></p>
			<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Lukk</button></div>
		</div>`;
		dialog.showModal();
		dialog.querySelector("[data-avbryt]").addEventListener("click", () => dialog.close());
		dialog.querySelector("[data-finn-kommune]").addEventListener("click", () => foreslåKommune(dialog));
		dialog.querySelector(".kommuneliste:not(.søketreff)").addEventListener("click", async (e) => {
			const valg = e.target.closest("[data-velg-kommune]");
			if (!valg) return;
			if (valg.dataset.velgKommune === KOMMUNE_ID) return dialog.close();
			await gåTil({ dialog, knapp: valg, id: valg.dataset.velgKommune, toast });
		});
		kobleSøk({ dialog, toast });
	});
}
