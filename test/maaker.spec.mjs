// Måkene ved sjøfiskeplassene (public/sjopynt.js): banen og vingeslagene som regnes ut for hver flytur.
import { describe, expect, it } from "vitest";
import { måkeBane, MÅKER, måkeVinger } from "../public/sjopynt.js";

describe("måkeBane", () => {
	it("har hodet i flyretningen hele veien", () => {
		const bane = måkeBane({ x: 0, y: 0 }, { x: 600, y: 800 }, 50, 1.2, 0.7);
		for (let i = 1; i < bane.length - 1; i++) {
			const [a, b] = [bane[i - 1], bane[i + 1]];
			// Tegningen har hodet opp (y mindre), så vinkel 0 er rett opp
			const v = (bane[i].vinkel * Math.PI) / 180;
			const lengde = Math.hypot(b.x - a.x, b.y - a.y);
			expect((Math.sin(v) * (b.x - a.x) - Math.cos(v) * (b.y - a.y)) / lengde).toBeGreaterThan(0.999);
		}
	});

	it("holder seg innenfor buen rundt den rette linja", () => {
		const bane = måkeBane({ x: 0, y: 100 }, { x: 1000, y: 100 }, 40, 1, 0);
		expect(Math.max(...bane.map((p) => Math.abs(p.y - 100)))).toBeLessThanOrEqual(40);
		expect([bane[0].t, bane.at(-1).t]).toEqual([0, 1]);
	});
});

describe("måkeVinger", () => {
	it("gir nøkkelbilder i stigende rekkefølge fra start til slutt, som animate() krever", () => {
		for (let i = 0; i < 50; i++) {
			for (const bilder of Object.values(måkeVinger(13000 + i * 240, 8, i % 2 === 0))) {
				const tider = bilder.map((b) => b.offset);
				expect(tider[0]).toBe(0);
				expect(tider.at(-1)).toBe(1);
				expect(tider).toEqual([...tider].sort((a, b) => a - b));
			}
		}
	});
});

describe("MÅKER", () => {
	it("er aldri under halv eller over full størrelse, og andelene er til sammen 1", () => {
		for (const m of MÅKER) expect(m.skala[0] >= 0.5 && m.skala[1] <= 1, m.navn).toBe(true);
		expect(MÅKER.reduce((sum, m) => sum + m.andel, 0)).toBeCloseTo(1);
	});
});
