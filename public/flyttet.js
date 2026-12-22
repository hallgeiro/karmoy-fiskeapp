// Den gamle adressen sender rett videre til den nye (eieren 2026-12-22: ingen har logg der som må
// tas med). Skjer i nettleseren, så det også virker for dem som har appen lagret fra før: de får denne
// fila neste gang appen er på nett. Stien, #-delen (et bestemt vann, en tur) og den valgte kommunen
// følger med; kommunen som `?kommune=<id>`, som db-start.js tar imot på den nye adressen.
// Lastes som eget skript først i index.html og 3d.html.

import { APP_ADRESSE, GAMLE_ADRESSER, KOMMUNE_NØKKEL, KOMMUNE_PARAMETER } from "./kommuner.js";

/**
 * Adressen det skal sendes videre til, eller null når siden ikke er åpnet på en gammel adresse.
 * `sted` er `location` (origin, pathname, search, hash), `kommune` id-en som er lagret der (eller null).
 */
export function nyAdresse(sted, kommune) {
	if (!GAMLE_ADRESSER.includes(sted.origin)) return null;
	const søk = new URLSearchParams(sted.search);
	if (kommune) søk.set(KOMMUNE_PARAMETER, kommune);
	const spørring = søk.toString();
	return `${APP_ADRESSE}${sted.pathname}${spørring ? `?${spørring}` : ""}${sted.hash}`;
}

/** Sender videre når siden er åpnet på en gammel adresse. Gjør ingenting ellers (heller ikke i Node). */
function sendVidere() {
	if (typeof location === "undefined") return;
	// Uten nett virker den lagrede appen på den gamle adressen, mens den nye ikke kan hentes
	if (navigator.onLine === false) return;
	let kommune = null;
	try {
		kommune = localStorage.getItem(KOMMUNE_NØKKEL);
	} catch {
		// Uten lager (privat modus) følger ikke kommunevalget med
	}
	const mål = nyAdresse(location, kommune);
	if (mål) location.replace(mål);
}

sendVidere();
