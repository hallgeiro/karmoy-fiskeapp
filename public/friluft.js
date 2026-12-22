// Friluftsområder: de offentlige områdene Friluftsrådet Vest forvalter i kommunen, fra områdesidene
// på frivest.no (scripts/hent-friluft.mjs → /data/<kommune>/friluft.json). Et tillegg i kartet for
// kommunene uten liste over sjøfiskeplasser (eieren 2026-12-22): områdene er steder der alle kan
// komme til sjøen eller vannet, men de er ikke en liste over fiskeplasser, og appen sier det.

import { esc } from "./felles.js";
import { DATA_MAPPE, FRILUFT_SIDE, SJØFISKE } from "./kommune.js";

// ---------- Konstanter ----------

/** Nøkkelen i localStorage for «vis friluftsområder». Områdene vises til valget slås av. */
export const FRILUFT_NØKKEL = "vis-friluft";
export const FRILUFT_KILDE_NAVN = "Friluftsrådet Vest";

// ---------- Data ----------

let lastet = null;

/** Områdene: [{ id, navn, lat, lng, lenke, nevnerFiske? }]. Tom liste uten kilde eller uten nett. */
export function lastFriluft() {
	if (!FRILUFT_SIDE) return Promise.resolve([]);
	lastet ??= fetch(`${DATA_MAPPE}/friluft.json`)
		.then((svar) => (svar.ok ? svar.json() : { områder: [] }))
		.then((d) => d.områder)
		.catch(() => {
			lastet = null;
			return [];
		});
	return lastet;
}

// ---------- Tekst ----------

/** Forklaringen av områdene, til «Regler & kort». */
export const FRILUFT_FORKLARING =
	"Offentlige friluftsområder som Friluftsrådet Vest forvalter. Det er ikke en liste over fiskeplasser" +
	(SJØFISKE ? ": plassene der en kilde sier at det fiskes, står under «Sjøfiske fra land»" : ": appen har ikke funnet noen kilde for sjøfiskeplasser i kommunen") +
	". Merket står der Friluftsrådets veibeskrivelse ender, ofte ved parkeringen. Områder uten veibeskrivelse, mest holmer, vises ikke.";

/** Det lille vinduet i kartet for et område: navnet, hva kilden sier om fiske, og lenka til områdesiden. */
export function friluftHtml(o) {
	const fiske = o.nevnerFiske ? `${FRILUFT_KILDE_NAVN} nevner fiske her.` : "Kilden sier ikke om det er en fiskeplass her.";
	return `<div class="friluft-info"><strong>${esc(o.navn)}</strong>
		<p>Offentlig friluftsområde. ${fiske}</p>
		<p><small>Merket står der veibeskrivelsen til området ender.</small></p>
		<p><a href="${esc(o.lenke)}" target="_blank" rel="noopener">Les om området hos ${FRILUFT_KILDE_NAVN}</a></p></div>`;
}
