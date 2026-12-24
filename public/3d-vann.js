// Vannene i 3D leses fra databasen på enheten (SQLite, som det vanlige kartet), ikke fra seed.sql.
// Da kommer vannene samme vei i begge kartene, og 3D ser også brukerens egne sonemerkinger.
// Rene funksjoner uten nettleser, så de kan testes (test/3d-vann.spec.mjs).
import { STATUS } from "./felles.js";

const VANN_SPØRRING = "SELECT id, navn, status, lat, lng FROM ferskvann";
const EGNE_SONER_SPØRRING = "SELECT vann_id, sone, kilde FROM egne_soner";

/**
 * Legger brukerens egen sone på vannene den gjelder. Som i kartet (app.js) gjelder en egen merking
 * bare vann uten status fra kommunen (ukjent_grunneier); kommunens status skal aldri overstyres.
 * @param {{ id: string, status: string }[]} vann
 * @param {{ vann_id: string, sone: string, kilde?: string }[]} egneSoner
 */
export function medEgneSoner(vann, egneSoner) {
	const egne = new Map(egneSoner.map((r) => [r.vann_id, r]));
	return vann.map((v) => {
		const egen = v.status === "ukjent_grunneier" ? egne.get(v.id) : undefined;
		return egen ? { ...v, egen: { sone: egen.sone, kilde: egen.kilde ?? null } } : v;
	});
}

/**
 * Henter vannene og de egne sonene fra databasen. Tabellen med egne soner kan mangle eller feile
 * uten at vannene skal bli borte, derfor egen feilhåndtering for den.
 * @param {(sql: string) => Promise<object[]>} query spørring mot databasen (db.js)
 */
export async function lastVann(query) {
	const [vann, egne] = await Promise.all([query(VANN_SPØRRING), query(EGNE_SONER_SPØRRING).catch(() => [])]);
	return medEgneSoner(vann, egne);
}

/** Linja under navnet på et valgt vann eller en sjøplass. Egen merking skal ikke se ut som kommunens. */
export function statusTekst(v) {
	if (v.forslag) return "Forslag – ingen kilde sier at det fiskes her";
	if (v.tips) return "Tips fra en bruker – ikke bekreftet av en kilde";
	if (v.sjø) return v.nr ? `Sjøfiskeplass nr. ${v.nr} – gratis fra land` : "Sjøfiskeplass – gratis fra land";
	if (v.egen) return `Din egen merking: ${v.egen.sone} – ikke bekreftet av kommunen`;
	return (STATUS[v.status] ?? STATUS.ukjent_grunneier).forklaring;
}

/**
 * Vannene som GeoJSON-punkter for MapLibre. `fargeFor` og `kantFor` gir fyll og kant for prikken
 * (3d-felles.js); de leser fargene fra CSS og er derfor ikke med her.
 */
export const vannSomGeojson = (vann, fargeFor, kantFor) => ({
	type: "FeatureCollection",
	features: vann.map((v) => ({
		type: "Feature",
		geometry: { type: "Point", coordinates: [v.lng, v.lat] },
		properties: { id: v.id, navn: v.navn, farge: fargeFor(v), kant: kantFor(v) },
	})),
});
