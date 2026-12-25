// Veien til et vann eller en sjøplass: felles flyt for kartet (app.js) og 3D (3d.js).
// Henter rutevalgene (rute.js), holder styr på hvilket som vises, startstedet og «velg sted i
// kartet». Hvordan ruta tegnes og hvordan meldinger vises, gir kartet og 3D selv
// (plans/rydding.md, steg 2; før sto denne flyten to steder).

import { gangveiLangsStier, stistarterTil } from "./gatur.js";
import { ESRI_RUTE_NØKKEL } from "./nokler.js";
import { hentPosisjon, hentRutevalg, innenforOmrådet, lagreStartsted, lesStartsted } from "./rute.js";

/** «Henter veien …» står til svaret kommer (flere rutekall kan ta noen sekunder). */
export const HENTER_VEI_MS = 20000;
/** Hvor lenge feilmeldinger og «trykk i kartet» står. */
const MELDING_MS = 8000;

/** Rutevalgene fra `fra` til `mål` ({ lng, lat, sjø? }): bilvei fra Esri, så stier fram til målet. */
export const hentVeier = (fra, mål) => hentRutevalg(fra, mål, ESRI_RUTE_NØKKEL, { sjø: mål.sjø, gangvei: gangveiLangsStier, stistarter: stistarterTil });

/**
 * Lager vei-tilstanden for én visning.
 * - `melding(tekst, ms)`: vis en melding; tom tekst skjuler den.
 * - `tegn()`: tegn valget som nå gjelder (`vei.rute`), og vis teksten til det.
 * - `skjul()`: fjern det som er tegnet (kalles fra `vei.skjul()`).
 * - `førStartvalg(vann)`: valgfri, kalles før «trykk i kartet der du starter» (kartet lukker infoboksen).
 * Resten (`hent`, `posisjon`, `lesSted`, `lagreSted`, `nett`) kan byttes ut i testene.
 */
export function lagVeivalg({
	melding,
	tegn,
	skjul,
	førStartvalg = () => {},
	hent = hentVeier,
	posisjon = hentPosisjon,
	lesSted = lesStartsted,
	lagreSted = lagreStartsted,
	nett = () => navigator.onLine,
}) {
	const vei = {
		/** Rutevalgene til ulike sider (raskeste først), nummeret som vises, startstedet og målet. */
		valg: [],
		nr: 0,
		fra: null,
		vann: null,
		/** Vannet du velger startsted for (etter «Velg sted i kartet»), ellers null. */
		venterPåStart: null,

		/** Valget som vises nå, eller null. */
		get rute() {
			return vei.valg[vei.nr] ?? null;
		},

		/**
		 * Henter rutevalgene fra `fra` ({ lng, lat }) til `vann` og viser nr. `nr` (0 er raskeste; finnes
		 * det ikke, vises det raskeste). Gir true når en rute vises.
		 */
		async vis(fra, vann, nr = 0) {
			if (!innenforOmrådet(fra)) {
				melding("Startstedet er utenfor Haugalandet. Velg et sted i kartet.", MELDING_MS);
				return false;
			}
			melding("Henter veien …", HENTER_VEI_MS);
			let valg;
			try {
				valg = await hent(fra, vann);
			} catch (e) {
				melding(`Fant ikke veien: ${e.message}`, MELDING_MS);
				return false;
			}
			melding("");
			vei.skjul();
			Object.assign(vei, { valg, nr: nr < valg.length ? nr : 0, fra, vann });
			tegn();
			return true;
		},

		/** «Vis veien hit» fra `kilde`: "posisjon", "sist" (sist valgte sted) eller "kart" (trykk i kartet). */
		async fraKilde(kilde, vann) {
			if (!nett()) return melding("Veien hentes fra nettet. Prøv igjen når du har dekning.", MELDING_MS);
			if (kilde === "sist") return vei.vis(lesSted(), vann);
			if (kilde === "kart") {
				vei.venterPåStart = vann;
				førStartvalg(vann);
				return melding("Trykk i kartet der du starter.", MELDING_MS);
			}
			melding("Finner posisjonen din …", HENTER_VEI_MS);
			try {
				await vei.vis(await posisjon(), vann);
			} catch (e) {
				melding(e.message, MELDING_MS);
			}
		},

		/** Et trykk i kartet: startstedet når du velger det. Gir true når trykket ble brukt. */
		trykk({ lng, lat }) {
			const vann = vei.venterPåStart;
			if (!vann) return false;
			vei.venterPåStart = null;
			const sted = { lng, lat };
			lagreSted(sted);
			vei.vis(sted, vann);
			return true;
		},

		/** «Annen rute»: neste valg, rundt til det første. */
		annen() {
			if (vei.valg.length < 2) return;
			vei.nr = (vei.nr + 1) % vei.valg.length;
			tegn();
		},

		/** Fjerner veien (og et påbegynt startvalg). */
		skjul() {
			Object.assign(vei, { valg: [], nr: 0, fra: null, vann: null, venterPåStart: null });
			skjul();
		},
	};
	return vei;
}
