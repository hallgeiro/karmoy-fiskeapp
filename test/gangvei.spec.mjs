import { describe, expect, it } from "vitest";
import { erStiPiksel, erVeiPiksel, finnGangvei, finnStistarter, forenkle, kjørevei, lagKostkart, stiAndel } from "../public/gangvei.js";

// Farger som i Kartverkets topografiske kart
const LAND = [241, 241, 224];
const VANN = [224, 254, 254];
const STI = [200, 40, 40];
const LEDNING = [110, 110, 110];

/** Kartbilde `b` × `h` der `farge(x, y)` gir RGB for hver piksel. */
function kartbilde(b, h, farge) {
	const rgba = new Uint8ClampedArray(b * h * 4);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < b; x++) {
			rgba.set([...farge(x, y), 255], (y * b + x) * 4);
		}
	}
	return rgba;
}

/**
 * Som ved Tistreivatnet: målvannet nederst (y ≥ 50), et annet vann i midten (x 20–60, y 20–40) med
 * landstripe til venstre og høyre. Start øverst midt over det andre vannet.
 */
const B = 80;
const H = 60;
const annetVann = (x, y) => x >= 20 && x <= 60 && y >= 20 && y <= 40;
const målVann = (x, y) => y >= 50;

describe("gangvei utenom vann", () => {
	it("kjenner igjen stier og veier i kartet", () => {
		expect(erStiPiksel(...STI)).toBe(true);
		expect(erStiPiksel(...LAND)).toBe(false);
		expect(erVeiPiksel(110, 110, 110)).toBe(true);
		expect(erVeiPiksel(...LAND)).toBe(false);
	});

	it("går rundt et annet vann i stedet for over det", () => {
		const rgba = kartbilde(B, H, (x, y) => (annetVann(x, y) || målVann(x, y) ? VANN : LAND));
		const vei = finnGangvei(rgba, B, H, { x: 40, y: 10 }, { x: 40, y: 55 });
		expect(vei).not.toBeNull();
		expect(vei.some((p) => annetVann(p.x, p.y))).toBe(false);
		// Ender på land ved målvannet
		const slutt = vei[vei.length - 1];
		expect(slutt.y).toBe(49);
		// Rundt vannet: lenger enn rett linje (45 px)
		expect(vei.length).toBeGreaterThan(45);
	});

	it("går ikke over vannet langs en kraftledning", () => {
		// Grå ledning tvers over det andre vannet (én piksel bred)
		const rgba = kartbilde(B, H, (x, y) => (x === 40 && y >= 20 && y <= 40 ? LEDNING : annetVann(x, y) || målVann(x, y) ? VANN : LAND));
		const { hindring } = lagKostkart(rgba, B, H);
		expect(hindring[30 * B + 40]).toBe(1);
		const vei = finnGangvei(rgba, B, H, { x: 40, y: 10 }, { x: 40, y: 55 });
		expect(vei.some((p) => p.x === 40 && p.y >= 20 && p.y <= 40)).toBe(false);
	});

	it("følger en sti når den ikke er altfor lang omvei", () => {
		// Åpent land; en sti går en bue mot høyre. Uten sti ville veien gått rett ned (x = 10).
		const påSti = (x, y) => (x === 10 && y <= 10) || (y === 10 && x >= 10 && x <= 16) || (x === 16 && y >= 10 && y <= 45) || (y === 45 && x >= 10 && x <= 16);
		const rgba = kartbilde(40, 60, (x, y) => (målVann(x, y) ? VANN : påSti(x, y) ? STI : LAND));
		const vei = finnGangvei(rgba, 40, 60, { x: 10, y: 0 }, { x: 10, y: 55 });
		const påStien = vei.filter((p) => Math.abs(p.x - 16) <= 1 && p.y > 12 && p.y < 44).length;
		expect(påStien).toBeGreaterThan(25);
	});

	it("starter på nærmeste land når veien slutter i vann, og gir null uten vei fram", () => {
		const rgba = kartbilde(B, H, (x, y) => (annetVann(x, y) || målVann(x, y) ? VANN : LAND));
		expect(finnGangvei(rgba, B, H, { x: 40, y: 21 }, { x: 40, y: 55 })).not.toBeNull();
		// Målvannet (en dam i landet nederst) ligger bak et annet vann tvers over: ingen vei fram
		const dam = (x, y) => x >= 35 && x <= 45 && y >= 50 && y <= 55;
		const stengt = kartbilde(B, H, (x, y) => ((y >= 15 && y <= 45) || dam(x, y) ? VANN : LAND));
		expect(finnGangvei(stengt, B, H, { x: 40, y: 5 }, { x: 40, y: 52 })).toBeNull();
	});

	it("går til et punkt på land rundt en vik (sjøfiskeplass)", () => {
		// Sjø til høyre (x ≥ 60) med en vik inn til x 30 for y 25–35; plassen ligger på land ved sjøen
		// nedenfor viken, starten ovenfor. Rett linje går over viken.
		const sjø = (x, y) => x >= 60 || (x >= 30 && y >= 25 && y <= 35);
		const rgba = kartbilde(B, H, (x, y) => (sjø(x, y) ? VANN : LAND));
		const vei = finnGangvei(rgba, B, H, { x: 50, y: 10 }, { x: 58, y: 50 }, { tilPunkt: true });
		expect(vei).not.toBeNull();
		expect(vei.some((p) => sjø(p.x, p.y))).toBe(false);
		expect(vei[vei.length - 1]).toEqual({ x: 58, y: 50 });
		expect(Math.min(...vei.map((p) => p.x))).toBeLessThan(30);
	});

	it("forenkler en rett linje til to punkter", () => {
		const linje = Array.from({ length: 20 }, (_, i) => ({ x: i, y: i * 2 }));
		expect(forenkle(linje)).toEqual([linje[0], linje[19]]);
		const knekk = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
		expect(forenkle(knekk)).toHaveLength(3);
	});

	it("regner ut hvor stor del av gangveien som går på sti", () => {
		// Sti øverst (y < 30, stiplet), åpent land nederst
		const rgba = kartbilde(40, 60, (x, y) => (målVann(x, y) ? VANN : x === 20 && y < 25 && y % 4 < 2 ? STI : LAND));
		const vei = finnGangvei(rgba, 40, 60, { x: 20, y: 0 }, { x: 20, y: 55 });
		const andel = stiAndel(vei, lagKostkart(rgba, 40, 60), 40, 60);
		expect(andel).toBeGreaterThan(0.45);
		expect(andel).toBeLessThan(0.65);
	});

	describe("stistarter: der stiene fra vannet møter kjørbar vei", () => {
		// Vann til høyre (x ≥ 100). To stier går vestover (y 20 og y 100) til hver sin vei ved x 40;
		// en traktorvei (stiplet grå) ved x 70 og en kraftledning (mørk) ved x 80 krysser stiene.
		const VEI = [110, 110, 110];
		const b = 120;
		const h = 130;
		const farge = (x, y) => {
			if (x >= 100) return VANN;
			if (x === 40 && (y <= 50 || y >= 70)) return VEI;
			if (x === 80) return y % 3 === 0 ? [110, 110, 110] : [60, 60, 60];
			if (x === 70 && y % 12 < 8) return VEI;
			if ((y === 20 || y === 100) && x > 40 && x % 4 < 2) return STI;
			return LAND;
		};
		const rgba = kartbilde(b, h, farge);

		it("regner sammenhengende grå streker som kjørevei, ikke traktorvei og kraftledning", () => {
			const vei = kjørevei(rgba, b, h);
			expect(vei[20 * b + 40]).toBe(1);
			expect(vei[2 * b + 70]).toBe(0);
			expect(vei[30 * b + 80]).toBe(0);
		});

		it("finner begge stiene, og ikke steder uten sti", () => {
			const starter = finnStistarter(rgba, b, h, { x: 110, y: 60 }, { avstandPx: 60, maks: 8 });
			expect(starter).toHaveLength(2);
			for (const y of [20, 100]) expect(starter.some((s) => Math.abs(s.x - 40) <= 1 && Math.abs(s.y - y) <= 2)).toBe(true);
			expect(finnStistarter(rgba, b, h, { x: 110, y: 60 }, { avstandPx: 60, maks: 1 })).toHaveLength(1);
		});
	});
});
