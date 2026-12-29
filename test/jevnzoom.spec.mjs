import { describe, expect, it } from "vitest";
import { hjulNivåer, landing, nesteZoom } from "../public/jevnzoom.js";

describe("hjulNivåer", () => {
	it("gir ett nivå for et hakk på et vanlig hjul, inn når hjulet går opp", () => {
		expect(hjulNivåer({ deltaY: -120 })).toBeCloseTo(1);
		expect(hjulNivåer({ deltaY: 120 })).toBeCloseTo(-1);
	});
	it("regner linjer om til piksler, og forsterker kniping på styreflaten", () => {
		expect(hjulNivåer({ deltaY: -3, deltaMode: 1 })).toBeCloseTo(0.5);
		expect(hjulNivåer({ deltaY: -10, ctrlKey: true })).toBeCloseTo(0.5);
	});
});

describe("nesteZoom", () => {
	const kjør = (fra, mål, ms, bilder) => Array.from({ length: bilder }).reduce((s) => nesteZoom(s, mål, ms / bilder, 85), fra);

	it("nærmer seg målet uten å gå forbi, og kommer helt fram", () => {
		let s = { zoom: 12.4, fart: 0 };
		for (let i = 0; i < 90; i++) {
			const ny = nesteZoom(s, 13, 16, 85);
			expect(ny.zoom).toBeGreaterThanOrEqual(s.zoom);
			expect(ny.zoom).toBeLessThanOrEqual(13);
			s = ny;
		}
		expect(s).toEqual({ zoom: 13, fart: 0 });
	});
	it("er like langt kommet etter samme tid, uansett hvor mange bilder som ble tegnet", () => {
		const fra = { zoom: 12, fart: 0.003 };
		expect(kjør(fra, 14, 96, 12).zoom).toBeCloseTo(kjør(fra, 14, 96, 3).zoom, 5);
	});
	it("tar med seg farten fingrene hadde", () => {
		expect(kjør({ zoom: 12.4, fart: 0.003 }, 13, 32, 2).zoom).toBeGreaterThan(kjør({ zoom: 12.4, fart: 0 }, 13, 32, 2).zoom);
	});
});

describe("landing", () => {
	it("går videre til neste hele nivå i samme retning", () => {
		expect(landing(12.4, 1)).toBe(13);
		expect(landing(12.6, -1)).toBe(12);
	});
	it("går tilbake etter en liten bevegelse, og blir stående på et helt nivå", () => {
		expect(landing(12.2, 1)).toBe(12);
		expect(landing(12.8, -1)).toBe(13);
		expect(landing(12, 1)).toBe(12);
		expect(landing(12, -1)).toBe(12);
	});
});
