import { describe, expect, it } from "vitest";
import { TUR_FARGER, TUR_UTEN_NAVN_FARGE, ruteLinje, turFarge } from "../public/turer.js";

/** Tre biter av en rundtur, lagret i tilfeldig rekkefølge og retning, og én bit uten navn. */
const DATA = {
	deler: [
		{ linje: [[2, 0], [2, 2]] }, // B: høyre side, oppover
		{ linje: [[0, 0], [2, 0]] }, // A: bunnen, mot høyre
		{ linje: [[0, 2], [2, 2]] }, // C: toppen, men lagret fra venstre mot høyre
		{ linje: [[5, 5], [6, 6]] },
	],
	ruter: [
		{ navn: "Testrunden", deler: [0, 1, 2], km: 6 },
		{ navn: null, deler: [3], km: 1 },
	],
};

describe("turstier: farger og linja å fly langs", () => {
	it("gir navngitte ruter hver sin farge og stier uten navn en dempet farge", () => {
		expect(turFarge(DATA, 1)).toBe(TUR_FARGER[0]);
		expect(turFarge(DATA, 3)).toBe(TUR_UTEN_NAVN_FARGE);
	});

	it("setter sammen bitene i rekkefølge fra en ende, og snur dem som peker feil vei", () => {
		const linje = ruteLinje(DATA, 0);
		// Fra en ende (0,0 eller 0,2) rundt til den andre, uten hopp og uten doble punkter
		const start = JSON.stringify(linje[0]);
		expect(["[0,0]", "[0,2]"]).toContain(start);
		expect(linje).toHaveLength(4);
		for (let i = 1; i < linje.length; i++) expect(Math.abs(linje[i][0] - linje[i - 1][0]) + Math.abs(linje[i][1] - linje[i - 1][1])).toBe(2);
		expect(ruteLinje(DATA, 3)).toEqual([[5, 5], [6, 6]]);
	});
});
