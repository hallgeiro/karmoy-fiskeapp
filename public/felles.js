// Felles for appen og 3D-siden: det som ellers ville stått flere steder og kunnet bli ulikt.

import { KART_OMRÅDE } from "./kommune.js";

/** Gjør tekst trygg før den settes inn i HTML (all tekst fra brukeren eller fra data). */
export const esc = (s) =>
	String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Området appen dekker, [[vest, sør], [øst, nord]] (lengde, bredde): kartets grenser i det vanlige
 * kartet og i 3D, og hvor langt unna et startsted for veien kan ligge. Verdien er den valgte
 * kommunens (kommune.js); navnet er fra da appen bare dekket Karmøy.
 */
export const KARMØY_OMRÅDE = KART_OMRÅDE;

/**
 * Status for vannene. `cssVar` er fargen i style.css (lys og mørk modus); `farge` er den samme som
 * CSS-verdi. Rød (--danger) er reservert for forbud.
 */
export const STATUS = {
	fiskekort: { navn: "Fiskekort", cssVar: "--status-fiskekort", forklaring: "Godkjent fiskevann – kjøp fiskekort" },
	forbud_vasspest: { navn: "Fiskeforbud", cssVar: "--danger", forklaring: "Fiskeforbud (vasspest)", forbud: true },
	forbud_drikkevann: { navn: "Fiskeforbud", cssVar: "--danger", forklaring: "Fiskeforbud (drikkevann)", forbud: true },
	forbud_annet: { navn: "Fiskeforbud", cssVar: "--danger", forklaring: "Fiske ikke tillatt", forbud: true },
	ukjent_grunneier: { navn: "Ukjent", cssVar: "--status-ukjent", forklaring: "Ikke i fiskekartet – kontakt grunneier" },
	/** Bare der kommunen sier at fisket er fritt: alle vann uten fiskekort og forbud (STANDARD_STATUS), eller enkeltvann (FRITT_VANN i importen). */
	fritt: { navn: "Fritt fiske", cssVar: "--status-fritt", forklaring: "Fritt fiske ifølge kommunen" },
	/** Vann der kildene er uklare eller uenige (eieren 2026-12-22): oransje, med kildens ord i `advarsel`. Ikke et forbud. */
	usikkert: { navn: "Usikkert", cssVar: "--status-usikkert", forklaring: "Usikkert – sjekk før du fisker" },
};
for (const s of Object.values(STATUS)) s.farge = `var(${s.cssVar})`;

// ---------- Fangster ----------

/** Dato fra fangstloggen ('YYYY-MM-DD' eller 'YYYY-MM-DDTHH:MM') som «12. juni 2026, 18:30». */
export function visDato(s) {
	if (!s) return "";
	const d = new Date(s.length === 10 ? `${s}T12:00` : s);
	return s.length === 10
		? d.toLocaleDateString("nb", { day: "numeric", month: "short", year: "numeric" })
		: d.toLocaleString("nb", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Vekt i gram som «450 g» eller «1,2 kg». */
export const vekt = (g) => (g >= 1000 ? `${(g / 1000).toLocaleString("nb", { maximumFractionDigits: 2 })} kg` : `${g} g`);

/** Vekt og lengde for en fangst, f.eks. «450 g · 32 cm»; tom hvis ingen er ført. */
export const målAv = (f) => [f.vekt_gram ? vekt(f.vekt_gram) : "", f.lengde_cm ? `${f.lengde_cm.toLocaleString("nb")} cm` : ""].filter(Boolean).join(" · ");
