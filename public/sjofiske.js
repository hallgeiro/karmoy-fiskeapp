// Sjøfiske fra land: de 96 sjøfiskeplassene i kommunens «Tur- og fiskekart for Karmøy kommune».
// Et tilleggsvalg i Tegnforklaringen; ferskvann er hovedvisningen (eieren 2026-12-18: «Det er
// ferskvann som er hovedfokus, men sjøfiske kan være et tilleggsvalg»). Plassene lages av
// scripts/hent-sjofiske.py (public/data/sjofiske.json); teksten er kommunens, posisjonen er lest
// av kartet og rettet mot Kartverkets kystlinje.

import { esc } from "./felles.js";

// ---------- Kilder ----------
export const SJØ_KILDER = {
	fiskekart: "https://www.karmoy.kommune.no/_f/p1/i62e78360-4026-41be-8709-f2ca6d82222c/tur-og-fiskekart-for-karmoy-kommune.pdf",
	kommunen: "https://www.karmoy.kommune.no/innbygger/kultur-og-fritid/tur-og-friluftsliv/jeg-vil-ut-pa-tur/fritidsfiske/",
	minstemål: "https://www.fiskeridir.no/fritidsfiske/minstemaal",
	fritidsfiske: "https://www.fiskeridir.no/fritidsfiske",
};
const DATA_URL = "/data/sjofiske.json";

/**
 * Minstemål for vanlige arter langs Karmøy (sør for 62° N, til og med Rogaland), fra
 * Fiskeridirektoratet, lest 2026-12-18. Ingen minstemål på makrell, sei og lyr for fritidsfiskere.
 */
const MINSTEMÅL = [
	["Torsk", "40 cm"],
	["Hyse", "32 cm"],
	["Sjøørret", "35 cm"],
	["Rødspette", "29 cm"],
	["Kveite", "84 cm"],
	["Krabbe", "11 cm"],
];
/** Minstemål i cm for fisk du kan logge (krabbe måles på skallet og er ikke med). */
export const MINSTEMÅL_CM = { Torsk: 40, Hyse: 32, Sjøørret: 35, Rødspette: 29, Kveite: 84 };

/**
 * Forslag til art når du logger fangst på en sjøplass: de 10 vanligste, etter hvor ofte kommunens
 * tekst om plassene nevner dem (telt 2026-12-18: lyr 34, sei 18, leppefisk 18, flyndre 14, sjøørret
 * 11, torsk 4, makrell 4, laks 2, steinbit 2, horngjel 1). Eieren: «begrense det til de 10
 * vanligste» og «Kveite er ikke vanlig på Karmøy» (nevnt 3 ganger, men tatt ut). Feltet tar
 * fortsatt fritekst.
 */
export const SJØ_ARTER = ["Lyr", "Sei", "Leppefisk", "Flyndre", "Sjøørret", "Torsk", "Makrell", "Laks", "Steinbit", "Horngjel"];

/** Tekst når en fisk fra sjøen er under minstemålet, ellers tom. */
export function underMinstemål(art, lengdeCm) {
	const mål = MINSTEMÅL_CM[art?.trim()];
	if (!mål || !(lengdeCm > 0) || lengdeCm >= mål) return "";
	return `Under minstemålet for ${art.trim().toLowerCase()} (${mål} cm) – fisken skal settes ut igjen.`;
}

// ---------- Data ----------
let lastet = null;

/** Sjøfiskeplassene: [{ id, nr, navn, adkomst, annet, lat, lng, sjø: true }]. Tom liste uten nett. */
export function lastSjøplasser() {
	lastet ??= fetch(DATA_URL)
		.then((svar) => (svar.ok ? svar.json() : { plasser: [] }))
		.then((d) => d.plasser.map((p) => ({ ...p, sjø: true })))
		.catch(() => {
			lastet = null;
			return [];
		});
	return lastet;
}

// ---------- Tekst ----------
/** Reglene for fiske i sjøen fra land, til infoboksen og «Regler & kort». */
export function sjøReglerHtml() {
	return `<p><strong>Gratis fra land og båt</strong> med stang eller håndsnøre i sjøen. Ikke fiskekort.</p>
		<p><strong>Laks, sjøørret og sjørøye:</strong> fisk minst 100 m fra grensa mellom elv og sjø, og fra båt
		bare med stang eller håndsnøre. <a href="${SJØ_KILDER.kommunen}" target="_blank" rel="noopener">Kilde: Karmøy kommune</a></p>
		<p><strong>Minstemål</strong> (Fiskeridirektoratet, sør for 62° N): ${MINSTEMÅL.map(([art, mål]) => `${art} ${mål}`).join(", ")}.
		Ikke minstemål på makrell, sei og lyr.
		<a href="${SJØ_KILDER.minstemål}" target="_blank" rel="noopener">Alle minstemål</a> ·
		<a href="${SJØ_KILDER.fritidsfiske}" target="_blank" rel="noopener">Regler for fritidsfiske</a></p>`;
}

/** Infoteksten for en sjøfiskeplass (uten veivalg og knapper, som legges til i app.js). */
export function sjøInfoHtml(p) {
	return `<div class="badge badge-sjo">≈ Sjøfiskeplass nr. ${esc(p.nr)} i kommunens tur- og fiskekart</div>
		${p.annet ? `<p class="sjo-annet">${esc(p.annet)}</p>` : ""}
		<dl>
			${p.adkomst ? `<dt>Parkering og adkomst</dt><dd>${esc(p.adkomst)}</dd>` : ""}
		</dl>
		<p class="muted">Tekst fra kommunens kart – kan være utdatert. Plassen er lest av kommunens kart og rettet mot Kartverkets kystlinje; den kan ligge noen titalls meter feil.</p>
		<section class="sjo-regler" aria-label="Regler for fiske i sjøen"><h3>Fiske i sjøen</h3>${sjøReglerHtml()}</section>`;
}
