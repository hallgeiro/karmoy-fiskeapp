import { describe, expect, it } from "vitest";
import { erIVann, erVannFarge, hash01, husICelle, lysAndel } from "../public/nattlys.js";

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

	it("prikkene varierer i størrelse og styrke, med flest små og dempede", () => {
		const hus = [];
		for (let gx = 0; gx < 200; gx++) for (let gy = 0; gy < 200; gy++) {
			const h = husICelle(9000 + gx, 5000 + gy, 0.5);
			if (h) hus.push(h);
		}
		const størrelser = hus.map((h) => h.størrelse).sort((a, b) => a - b);
		const styrker = hus.map((h) => h.styrke).sort((a, b) => a - b);
		const median = (l) => l[Math.floor(l.length / 2)];
		expect(størrelser[0]).toBeGreaterThanOrEqual(0.6);
		expect(størrelser.at(-1)).toBeLessThanOrEqual(2.2);
		expect(størrelser.at(-1) / størrelser[0]).toBeGreaterThan(2.5);
		expect(median(størrelser)).toBeLessThan(1.2);
		expect(styrker[0]).toBeGreaterThanOrEqual(0.35);
		expect(styrker.at(-1)).toBeLessThanOrEqual(1);
		expect(median(styrker)).toBeLessThan(0.8);
	});

	it("sterkt NASA-lys (sentrum) gir i snitt sterkere prikker enn svakt lys", () => {
		const snitt = (intensitet) => {
			let sum = 0;
			let n = 0;
			for (let gx = 0; gx < 150; gx++) for (let gy = 0; gy < 150; gy++) {
				const h = husICelle(12000 + gx, 7000 + gy, intensitet);
				if (h) (sum += h.styrke), n++;
			}
			return sum / n;
		};
		expect(snitt(1)).toBeGreaterThan(snitt(0.2));
	});

	it("kjenner igjen Kartverkets vannfarger og ikke land", () => {
		// Farger hentet fra Kartverkets topografiske kart ved Kopervik og Buadal
		for (const vann of [[166, 229, 255], [184, 237, 255], [209, 245, 255], [230, 255, 255], [224, 254, 254]]) expect(erVannFarge(...vann)).toBe(true);
		for (const land of [[241, 241, 224], [210, 224, 150], [237, 214, 194], [110, 110, 110], [255, 255, 255], [255, 255, 219]]) expect(erVannFarge(...land)).toBe(false);
	});

	it("et punkt er i vann når flertallet av naboene er vannfarget", () => {
		const flis = new Uint8ClampedArray(256 * 256 * 4);
		// Venstre halvdel vann, høyre halvdel land
		for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
			const i = (y * 256 + x) * 4;
			flis.set(x < 128 ? [209, 245, 255, 255] : [241, 241, 224, 255], i);
		}
		expect(erIVann(flis, 40, 100)).toBe(true);
		expect(erIVann(flis, 200, 100)).toBe(false);
		expect(erIVann(flis, 129, 100)).toBe(false); // like ved strandkanten, mest land rundt
	});
});
