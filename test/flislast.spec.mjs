import { describe, expect, it } from "vitest";
import { flisFor, fliserLangs, lagFlisKø } from "../public/flislast.js";

describe("flisFor", () => {
	it("finner flisa for Kalstø", () => {
		expect(flisFor(5.188204, 59.337247, 15)).toEqual({ x: 16856, y: 9635 });
		expect(flisFor(0, 0, 1)).toEqual({ x: 1, y: 1 });
	});
});

describe("fliserLangs", () => {
	// 1,5 km rett nordover fra Kalstø, ett punkt per 150 m
	const punkter = Array.from({ length: 11 }, (_, i) => [5.19, 59.33 + i * 0.00135]);
	const kurs = punkter.map(() => 0);
	const soner = [{ z: 15, bak: 0, fram: 1000, side: 300 }, { z: 13, bak: 0, fram: 3000, side: 1000 }];

	it("gir hver flis én gang, i rekkefølgen kameraet kommer til dem", () => {
		const fliser = fliserLangs(punkter, kurs, soner);
		const nøkler = fliser.map((f) => `${f.z}/${f.x}/${f.y}`);
		expect(new Set(nøkler).size).toBe(nøkler.length);
		for (let i = 1; i < fliser.length; i++) expect(fliser[i].steg).toBeGreaterThanOrEqual(fliser[i - 1].steg);
		// Flisa under første punkt og flisa 1 km foran er med fra første steg
		const første = fliser.filter((f) => f.steg === 0 && f.z === 15);
		expect(første).toContainEqual({ z: 15, ...flisFor(5.19, 59.33, 15), steg: 0 });
		expect(første).toContainEqual({ z: 15, ...flisFor(5.19, 59.33 + 1000 / 111320, 15), steg: 0 });
	});

	it("ser i kameraets retning og ikke bakover", () => {
		const fliser = fliserLangs([punkter[0]], [90], [{ z: 16, bak: 0, fram: 2000, side: 100 }]);
		const start = flisFor(5.19, 59.33, 16);
		expect(Math.max(...fliser.map((f) => f.x))).toBeGreaterThan(start.x + 3);
		expect(Math.min(...fliser.map((f) => f.x))).toBe(start.x);
	});
});

describe("lagFlisKø", () => {
	it("henter i rekkefølge, aldri lenger fram enn tillatt og ikke etter stopp", async () => {
		const fliser = [0, 0, 1, 2, 5].map((steg, nr) => ({ nr, steg }));
		const hentet = [];
		const kø = lagFlisKø(fliser, async (f) => hentet.push(f.nr), 2);
		kø.fram(1);
		await new Promise((r) => setTimeout(r, 10));
		expect(hentet).toEqual([0, 1, 2]);
		kø.fram(2);
		await new Promise((r) => setTimeout(r, 10));
		expect(hentet).toEqual([0, 1, 2, 3]);
		kø.stopp();
		kø.fram(9);
		await new Promise((r) => setTimeout(r, 10));
		expect(hentet).toEqual([0, 1, 2, 3]);
	});

	it("fortsetter etter en flis som feiler", async () => {
		const hentet = [];
		const kø = lagFlisKø([{ steg: 0, nr: 0 }, { steg: 0, nr: 1 }], async (f) => {
			if (f.nr === 0) throw new Error("nett");
			hentet.push(f.nr);
		}, 1);
		kø.fram(0);
		await new Promise((r) => setTimeout(r, 10));
		expect(hentet).toEqual([1]);
	});
});
