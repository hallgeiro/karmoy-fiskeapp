import { describe, expect, it } from "vitest";
import { avstandTilLand, meterPerPiksel, nærmesteVann, RADIUS_MINSTE_PX, velgVaksted } from "../public/vaksted.js";

const BREDDE = 201;
/** Et kvadratisk bilde der `erVann(x, y)` avgjør hva som er vann. */
const lagVann = (erVann) => Uint8Array.from({ length: BREDDE * BREDDE }, (_, p) => (erVann(p % BREDDE, Math.floor(p / BREDDE)) ? 1 : 0));
const MIDT = 100;
const flate = (vann) => ({ avstand: avstandTilLand(vann, BREDDE, nærmesteVann(vann, BREDDE, 20)), bredde: BREDDE });
const iSirkel = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r;

/** Om hele vaket ligger i vann, piksel for piksel. */
function heltIVann(vann, { x, y, radius }) {
	for (let p = 0; p < vann.length; p++) {
		if (!vann[p] && Math.hypot((p % BREDDE) - x, Math.floor(p / BREDDE) - y) <= radius) return false;
	}
	return true;
}

describe("steder for vak", () => {
	it("avstanden til land er aldri lengre enn den ekte, og 0 i et nabovann", () => {
		const vann = lagVann((x, y) => iSirkel(MIDT, MIDT, 50)(x, y) || iSirkel(180, 20, 12)(x, y));
		const avstand = avstandTilLand(vann, BREDDE, MIDT * BREDDE + MIDT);
		expect(avstand[MIDT * BREDDE + MIDT]).toBeGreaterThan(42);
		expect(avstand[20 * BREDDE + 180]).toBe(0);
		for (const x of [60, 100, 130]) expect(avstand[MIDT * BREDDE + x]).toBeLessThanOrEqual(51 - Math.abs(x - MIDT) + 0.01);
	});

	it("vakene holder seg i vannet, også i et smalt vann og rundt en holme", () => {
		const smalt = lagVann((x, y) => Math.abs(y - MIDT - 0.3 * (x - MIDT)) < 14);
		const holme = lagVann((x, y) => iSirkel(MIDT, MIDT, 60)(x, y) && !iSirkel(120, 90, 8)(x, y));
		for (const vann of [smalt, holme]) {
			for (let i = 0; i < 60; i++) {
				const sted = velgVaksted(flate(vann), 1);
				expect(sted.radius).toBeGreaterThanOrEqual(RADIUS_MINSTE_PX);
				expect(heltIVann(vann, sted)).toBe(true);
			}
		}
	});

	it("det kommer ikke noe vak der det ikke er plass eller ikke er vann", () => {
		expect(velgVaksted(flate(lagVann(iSirkel(MIDT, MIDT, 4))), 1)).toBeNull();
		const land = lagVann(() => false);
		expect(nærmesteVann(land, BREDDE, 20)).toBe(-1);
	});

	it("bruker nærmeste vann når markøren står like ved på land", () => {
		const vann = lagVann(iSirkel(MIDT + 40, MIDT, 30));
		expect(nærmesteVann(vann, BREDDE, 20)).toBe(MIDT * BREDDE + 110);
		expect(nærmesteVann(vann, BREDDE, 5)).toBe(-1);
	});

	it("legges ikke oppå et annet vak, og kommer nær det forrige når fisken svømmer videre", () => {
		const f = flate(lagVann(iSirkel(MIDT, MIDT, 90)));
		const første = { x: 100, y: 60, radius: 20 };
		for (let i = 0; i < 40; i++) {
			const nytt = velgVaksted(f, 1, { unngå: [første] });
			expect(Math.hypot(nytt.x - første.x, nytt.y - første.y)).toBeGreaterThanOrEqual(første.radius + nytt.radius - 0.01);
			const videre = velgVaksted(f, 1, { nær: første });
			expect(Math.hypot(videre.x - første.x, videre.y - første.y)).toBeLessThanOrEqual(60);
		}
	});

	it("målestokken i kartet stemmer på Karmøy", () => {
		expect(meterPerPiksel(14, 59.3)).toBeCloseTo(4.88, 1);
	});
});
