// Felles for appen og 3D-siden: det som ellers ville stått flere steder og kunnet bli ulikt.

/** Gjør tekst trygg før den settes inn i HTML (all tekst fra brukeren eller fra data). */
export const esc = (s) =>
	String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Området appen dekker, [[vest, sør], [øst, nord]] (lengde, bredde): kartets grenser i det vanlige
 * kartet og i 3D, og hvor langt unna et startsted for veien kan ligge.
 */
export const KARMØY_OMRÅDE = [[4.8, 58.9], [5.9, 59.7]];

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
};
for (const s of Object.values(STATUS)) s.farge = `var(${s.cssVar})`;
