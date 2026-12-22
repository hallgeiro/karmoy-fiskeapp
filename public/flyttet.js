// Meldingen på den gamle adressen: «Appen har flyttet til turogfisk.no», med oppskriften for å ta med
// loggen. Loggen ligger i nettleseren per adresse, så den følger ikke med av seg selv (docs/domene.md).
// Vises bare på adressene i GAMLE_ADRESSER, aldri på den nye adressen eller lokalt.

import { APP_ADRESSE, GAMLE_ADRESSER } from "./kommuner.js";

/** Her lagres tidspunktet brukeren skjulte meldingen. */
export const SKJULT_NØKKEL = "flyttet-skjult";
/** Så lenge (ms) er meldingen borte etter «Skjul», før den minner på igjen. */
export const SKJULT_MS = 7 * 24 * 60 * 60 * 1000;

/** Den nye adressen uten https://, slik den skrives i tekst. */
const NY_ADRESSE_KORT = APP_ADRESSE.replace(/^https:\/\//, "");

/**
 * Om meldingen skal vises: appen er åpnet på en gammel adresse, og brukeren har ikke skjult
 * meldingen den siste uka. `skjult` er verdien som er lagret under SKJULT_NØKKEL (eller null).
 */
export function skalViseFlyttemelding(origin, skjult, nå = Date.now()) {
	if (!GAMLE_ADRESSER.includes(origin)) return false;
	const tid = Number(skjult);
	return !(tid > 0 && nå - tid < SKJULT_MS);
}

/** Oppskriften i dialogen. Knappenavnene er de som står i Min logg. */
function oppskriftHtml() {
	return `<div class="skjema flyttet-oppskrift">
		<h2>Appen har flyttet til ${NY_ADRESSE_KORT}</h2>
		<p>Fangstene, erfaringene og bildene dine ligger i nettleseren på <strong>denne</strong> adressen. De følger ikke med av seg selv, så ta dem med slik:</p>
		<ol>
			<li><strong>Her:</strong> åpne Min logg og trykk «Eksporter backup (.zip)». Fila havner i nedlastinger.</li>
			<li>Åpne <a href="${APP_ADRESSE}" target="_blank" rel="noopener">${NY_ADRESSE_KORT}</a>.</li>
			<li><strong>Der:</strong> åpne Min logg, trykk «Gjenopprett fra backup» og velg fila.</li>
			<li>Legg appen til på hjemskjermen fra den nye adressen, og fjern det gamle ikonet.</li>
		</ol>
		<p class="muted">Har du ingen logg, kan du bare bruke den nye adressen. Denne adressen virker fortsatt, og ingenting slettes her.</p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Lukk</button></div>
	</div>`;
}

/** Viser meldingen nederst i appen når den er åpnet på en gammel adresse. */
export function visFlyttemelding() {
	let skjult = null;
	try {
		skjult = localStorage.getItem(SKJULT_NØKKEL);
	} catch {
		// Uten lager (privat modus) vises meldingen hver gang
	}
	if (!skalViseFlyttemelding(location.origin, skjult)) return;
	const boks = document.createElement("aside");
	boks.className = "flyttet";
	boks.setAttribute("aria-label", "Appen har flyttet");
	boks.innerHTML = `<p><strong>Appen har flyttet til ${NY_ADRESSE_KORT}.</strong> Loggen din ligger fortsatt her.</p>
		<div><button type="button" data-flyttet-slik>Slik tar du med loggen</button><button type="button" data-flyttet-skjul class="sekundær">Skjul</button></div>`;
	document.body.append(boks);
	boks.querySelector("[data-flyttet-slik]").addEventListener("click", () => {
		const dialog = document.querySelector("#skjema");
		document.querySelector("#skjema-innhold").innerHTML = oppskriftHtml();
		dialog.showModal();
		dialog.querySelector("[data-avbryt]").addEventListener("click", () => dialog.close());
	});
	boks.querySelector("[data-flyttet-skjul]").addEventListener("click", () => {
		try {
			localStorage.setItem(SKJULT_NØKKEL, String(Date.now()));
		} catch {
			// Kan ikke lagres: meldingen kommer igjen neste gang
		}
		boks.remove();
	});
}
