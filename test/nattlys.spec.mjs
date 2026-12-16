import { describe, expect, it } from "vitest";
import { hash01, husICelle, lysAndel } from "../public/nattlys.js";

describe("simulerte nattlys", () => {
	it("hash01 er deterministisk og ligger i [0, 1)", () => {
		for (let i = 0; i < 1000; i++) {
			const v = hash01(i * 7919, -i * 104729, i % 4);
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThan(1);
			expect(hash01(i * 7919, -i * 104729, i % 4)).toBe(v);
		}
	});

	it("ingen hus uten lys, og tettheten øker med lysstyrken", () => {
		expect(lysAndel(0)).toBe(0);
		expect(lysAndel(0.05)).toBe(0);
		expect(lysAndel(0.3)).toBeGreaterThan(0);
		expect(lysAndel(0.6)).toBeGreaterThan(lysAndel(0.3));
		expect(lysAndel(1)).toBeCloseTo(0.55, 5);
	});

	it("andelen opplyste celler stemmer med lysAndel", () => {
		const telle = (intensitet) => {
			let n = 0;
			for (let gx = 0; gx < 100; gx++) for (let gy = 0; gy < 100; gy++) if (husICelle(8000 + gx, 4000 + gy, intensitet)) n++;
			return n / 10000;
		};
		expect(telle(0)).toBe(0);
		expect(Math.abs(telle(1) - lysAndel(1))).toBeLessThan(0.02);
		expect(Math.abs(telle(0.4) - lysAndel(0.4))).toBeLessThan(0.02);
	});

	it("et hus ligger inne i cellen og står på samme sted hver gang", () => {
		const hus = husICelle(8435, 4825, 1) ?? husICelle(8436, 4825, 1) ?? husICelle(8437, 4825, 1);
		expect(hus).not.toBeNull();
		expect(hus.dx).toBeGreaterThanOrEqual(0);
		expect(hus.dx).toBeLessThan(1);
		expect(hus.farge).toMatch(/^#[0-9a-f]{6}$/);
	});
});
