import { describe, expect, it } from "vitest";
import { iOmrådet, lagTurdata, lengdeKm, lesFotruter } from "../scripts/hent-turer.mjs";

/** Én Fotrute på Turrutebasens form (GML 3.2, bredde før lengde), med én eller flere ruter. */
function fotrute(posList, ruter, følger = "ST") {
	const info = ruter
		.map(
			([navn, nr, vedlikehold = "", gradering = ""]) => `<app:FotruteInfo>
				<app:rutenavn>${navn}</app:rutenavn><app:rutenummer>${nr}</app:rutenummer>
				<app:vedlikeholdsansvarlig>${vedlikehold}</app:vedlikeholdsansvarlig>
				<app:spesialFotrutetype></app:spesialFotrutetype><app:gradering>${gradering}</app:gradering>
			</app:FotruteInfo>`,
		)
		.join("");
	return `<wfs:member><app:Fotrute gml:id="x"><app:senterlinje><gml:LineString srsName="urn:ogc:def:crs:EPSG::4258">
		<gml:posList>${posList}</gml:posList></gml:LineString></app:senterlinje><app:merking>JA</app:merking>
		<app:ruteFølger>${følger}</app:ruteFølger><app:fotruteInfo>${info}</app:fotruteInfo></app:Fotrute></wfs:member>`;
}

/** Firkant rundt (5.2–5.3, 59.2–59.3) som kommunegrense. */
const GRENSE = { type: "MultiPolygon", coordinates: [[[[5.2, 59.2], [5.3, 59.2], [5.3, 59.3], [5.2, 59.3], [5.2, 59.2]]]] };

describe("turstier fra Kartverkets Turrutebasen", () => {
	it("leser linja som [lng, lat] og rutene på hver bit, og gjør «Ukjent» om til null", () => {
		const gml = fotrute("59.25 5.25 59.26 5.26", [["Rossavatnet", "F_1", "Karmsund Lions", "I"], ["Kjerringtuva", "F_2"]], "TR") + fotrute("59.27 5.27 59.28 5.28", [["Ukjent", "F_9"]]);
		const [a, b] = lesFotruter(gml);
		expect(a.linje).toEqual([[5.25, 59.25], [5.26, 59.26]]);
		expect(a.følger).toBe("TR");
		expect(a.ruter.map((r) => r.navn)).toEqual(["Rossavatnet", "Kjerringtuva"]);
		expect(a.ruter[0]).toMatchObject({ nr: "F_1", vedlikehold: "Karmsund Lions", gradering: "I" });
		expect(a.ruter[1].vedlikehold).toBeNull();
		expect(b.ruter[0].navn).toBeNull();
	});

	it("tar bare med biter i kommunen og slår sammen ruter med samme navn", () => {
		const gml =
			fotrute("59.25 5.25 59.26 5.25", [["Gamle kjerkeveg", "F_1"]]) +
			fotrute("59.26 5.25 59.27 5.25", [["Gamle kjerkeveg", "F_2"]]) +
			fotrute("59.27 5.25 59.28 5.25", [["Ukjent", "F_9"]]) +
			fotrute("59.40 5.25 59.41 5.25", [["Brakahaug", "F_5"]]); // utenfor (Haugesund)
		const data = lagTurdata(lesFotruter(gml), GRENSE, { hentet: "2026-12-18", kilde: "test" });
		expect(data.deler).toHaveLength(3);
		expect(data.ruter.map((r) => r.navn)).toEqual(["Gamle kjerkeveg", null]);
		const gamle = data.ruter[0];
		expect(gamle.deler).toEqual([0, 1]);
		// To biter à 0,01 grad bredde ≈ 1,1 km hver
		expect(gamle.km).toBeCloseTo(2.2, 1);
	});

	it("måler lengde og sjekker punkt i området", () => {
		expect(lengdeKm([[5.25, 59.25], [5.25, 59.26]])).toBeCloseTo(1.113, 2);
		expect(iOmrådet([5.25, 59.25], GRENSE)).toBe(true);
		expect(iOmrådet([5.35, 59.25], GRENSE)).toBe(false);
	});
});
