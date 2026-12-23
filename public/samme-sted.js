// Steder som står to ganger hos Kartverket (stedsnavnregisteret, SSR): samme vann eller samme topp med
// hvert sitt stedsnummer, ofte med litt ulik skrivemåte. Bare den ene oppføringen er med i appen
// (eieren 2026-12-23: «det er noen doble oppføringer»).
//
// Hvert par er sett på i Kartverkets kart før det ble ført opp. Lik avstand eller likt navn er ikke nok:
// de to Krokavatnet (340 m) og de to Kvernavatnet (680 m) i Sveio er for eksempel ulike vann.
//
// Brukes av hent-vann.mjs og hent-topper.mjs (tar ut den doble), backup.js (eldre backup) og app.js
// (gamle lenker). Nytt par: legg det inn her, kjør importen, og lag en ny endring i skjema.js som
// flytter det brukeren har lagret, til oppføringen som blir igjen.

/** Id-en som er tatt ut → id-en som er beholdt. */
export const SAMME_STED = {
	// ---------- Vann ----------
	s909318: "s791983", // Grasvatnet, Karmøy
	s549218: "s125084", // Moldbrekkvatnet, Sveio: nord- og sørenden av samme vann
	s792328: "s707148", // Mørkadalsvatnet = Ytre Mørkadalsvatnet, Vindafjord
	s731276: "s100141", // Skinåstjørna = Øvre Skjenåstjørn, Vindafjord
	// ---------- Topper ----------
	t366876: "t60534", // Storesåt, Karmøy
	t302170: "t609970", // Kjerringtua = Kjerringtuva, Karmøy
	t912937: "t363962", // Arafjellet = Arefjellet, Karmøy
	t936898: "t913663", // Eikåsane = Eikåsen, Sveio
	t428284: "t147809", // Tveitefjellet, Sveio
	t269939: "t278058", // Litla Flogjet = Litla Floget, Tysvær
	t725414: "t56286", // Lyåsen, Vindafjord
	t482770: "t792333", // Steinslandsnuten, Vindafjord
	t523657: "t280461", // Kjølbergsåsen, Etne
};

/** Id-en stedet har i appen: oppføringen som er beholdt, ellers id-en selv. */
export const riktigId = (id) => (Object.hasOwn(SAMME_STED, id) ? SAMME_STED[id] : id);

/** Lista uten de doble oppføringene. Den doble står når oppføringen som skulle vært beholdt, mangler. */
export function utenDoble(steder) {
	const finnes = new Set(steder.map((s) => s.id));
	return steder.filter((s) => riktigId(s.id) === s.id || !finnes.has(riktigId(s.id)));
}

/**
 * Egne sonemerkinger fra en backup med id-en vannet har nå. Et vann kan bare ha én merking: står begge
 * oppføringene i backupen, gjelder den som alt var på vannet som er beholdt.
 */
export function utenDobleSoner(soner) {
	return utenDoble(soner.map((s) => ({ ...s, id: s.vann_id }))).map(({ id, ...s }) => ({ ...s, vann_id: riktigId(id) }));
}
