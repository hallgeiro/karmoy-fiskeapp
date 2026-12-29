import { describe, expect, it } from "vitest";
import { hjulNivåer, nesteZoom } from "../public/jevnzoom.js";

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
	it("nærmer seg målet uten å gå forbi, og kommer helt fram", () => {
		let zoom = 12;
		for (let i = 0; i < 60; i++) {
			const ny = nesteZoom(zoom, 14, 16);
			expect(ny).toBeGreaterThanOrEqual(zoom);
			expect(ny).toBeLessThanOrEqual(14);
			zoom = ny;
		}
		expect(zoom).toBe(14);
	});
	it("er like langt kommet etter samme tid, uansett hvor mange bilder som ble tegnet", () => {
		const etter = (bilder) => Array.from({ length: bilder }).reduce((z) => nesteZoom(z, 14, 96 / bilder), 12);
		expect(etter(12)).toBeCloseTo(etter(3), 5);
	});
});
