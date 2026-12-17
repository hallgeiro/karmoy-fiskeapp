import { describe, expect, it } from "vitest";
import { lesTerrarium, rettHull, skrivTerrarium } from "../public/terreng.js";

/** Flis med bredde·bredde punkter der hvert punkt får høyden f(x, y). */
function lagHøyder(bredde, f) {
	const h = new Float32Array(bredde * bredde);
	for (let y = 0; y < bredde; y++) for (let x = 0; x < bredde; x++) h[y * bredde + x] = f(x, y);
	return h;
}

describe("høydefliser (Terrarium)", () => {
	it("skriver og leser høyder uten å miste noe", () => {
		const høyder = Float32Array.from([0, -1.98046875, 24.5, 289.2734375, -7519]);
		const lest = lesTerrarium(skrivTerrarium(høyder, new Uint8ClampedArray(høyder.length * 4)));
		expect(Array.from(lest)).toEqual(Array.from(høyder));
	});

	it("leser havnivå (128, 0, 0) som 0 m", () => {
		expect(lesTerrarium(Uint8ClampedArray.from([128, 0, 0, 255]))[0]).toBe(0);
	});

	it("retter en skrå linje med feilpunkter i sjøen, som sør for Kopervik", () => {
		const bredde = 16;
		const feil = (x, y) => x === y || x === y + 1;
		const høyder = lagHøyder(bredde, (x, y) => (feil(x, y) ? -15000 : 0));
		expect(rettHull(høyder, bredde)).toBeGreaterThan(0);
		expect(Math.min(...høyder)).toBe(0);
	});

	it("lar ekte terreng og flate fliser være", () => {
		const bredde = 16;
		const bakke = lagHøyder(bredde, (x, y) => 20 + 3 * x - 2 * y);
		const før = Float32Array.from(bakke);
		expect(rettHull(bakke, bredde)).toBe(0);
		expect(bakke).toEqual(før);
		// Jevnt dypt (fjord i grovere fliser): ingen sprang mot naboene, så ingenting rettes
		const dypt = lagHøyder(bredde, () => -300);
		expect(rettHull(dypt, bredde)).toBe(0);
	});
});
