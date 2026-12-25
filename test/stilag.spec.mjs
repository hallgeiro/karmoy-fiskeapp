import { describe, expect, it } from "vitest";
import { finnStier, nærmesteSti, stiDekning, stilagPiksler, traktorveiDekning } from "../public/stilag.js";

const S = 256;
const LAND = [241, 239, 226];
const SJØ = [200, 240, 255];
const RØD = [195, 30, 40];
const GRÅ = [122, 122, 122];

/** Kartrute med én bakgrunn; `tegn(x, y, farge)` setter en piksel. */
function rute(bakgrunn = LAND) {
	const data = new Uint8ClampedArray(S * S * 4);
	for (let p = 0; p < S * S; p++) data.set([...bakgrunn, 255], p * 4);
	return { data, tegn: (x, y, farge) => data.set(farge, (y * S + x) * 4) };
}

/** Vannrett stiplet linje: streker på 5 piksler med 3 i mellom. */
function stiplet(r, y, farge, fra = 20, til = 120) {
	for (let x = fra; x < til; x++) if ((x - fra) % 8 < 5) r.tegn(x, y, farge);
}

const antall = (dekning) => dekning.reduce((n, d) => n + (d > 0.4 ? 1 : 0), 0);

describe("stiene i kartbildet", () => {
	it("kjenner sti og traktorvei på fargen, og ikke høydekurver, bakke og hus", () => {
		expect(stiDekning(...RØD)).toBe(1);
		expect(traktorveiDekning(...GRÅ)).toBe(1);
		for (const farge of [LAND, SJØ, [210, 160, 120], [150, 90, 30], [200, 220, 150]]) {
			expect(stiDekning(...farge)).toBe(0);
			expect(traktorveiDekning(...farge)).toBe(0);
		}
	});

	it("finner stiplede stier og traktorveier", () => {
		const r = rute();
		stiplet(r, 40, RØD);
		stiplet(r, 80, GRÅ);
		const dekning = finnStier(r.data);
		expect(dekning[40 * S + 20]).toBe(1);
		expect(dekning[80 * S + 20]).toBe(1);
		expect(dekning[60 * S + 20]).toBe(0);
	});

	it("tar ikke med heltrukne veier, symboler, løse grå biter og svart strek", () => {
		const r = rute();
		for (let x = 10; x < 200; x++) for (let b = 0; b < 3; b++) r.tegn(x, 30 + b, RØD); // riksvei
		for (let x = 10; x < 200; x++) r.tegn(x, 60, GRÅ); // vei
		for (let i = 0; i < 8; i++) for (const [x, y] of [[i, 0], [i, 7], [0, i], [7, i], [i, 3], [i, 4]]) r.tegn(100 + x, 90 + y, RØD); // symbol
		for (let x = 20; x < 25; x++) r.tegn(x, 120, GRÅ); // én løs bit
		stiplet(r, 150, [20, 20, 20]);
		expect(antall(finnStier(r.data))).toBe(0);
	});

	it("tar ikke med ferjeruter (stiplet rødt over sjøen)", () => {
		const r = rute(SJØ);
		stiplet(r, 40, RØD);
		expect(antall(finnStier(r.data))).toBe(0);
	});

	it("tegner lys strek med mørk kant, og ingenting når ruta er uten stier", () => {
		expect(stilagPiksler(finnStier(rute().data))).toBeNull();
		const r = rute();
		stiplet(r, 40, RØD);
		const bilde = stilagPiksler(finnStier(r.data));
		const piksel = (x, y) => [...bilde.slice((y * S + x) * 4, (y * S + x) * 4 + 4)];
		expect(piksel(22, 40)).toEqual([255, 236, 130, 255]);
		expect(piksel(22, 42)[0]).toBeLessThan(80);
		expect(piksel(22, 42)[3]).toBeGreaterThan(60);
		expect(piksel(22, 60)).toEqual([0, 0, 0, 0]);
	});
});

describe("nærmeste sti", () => {
	const erSti = (x, y) => y === 10 || (x === 3 && y === 0);
	it("gir den nærmeste pikselen, og null når ingen er nær nok", () => {
		expect(nærmesteSti(erSti, 0, 0, 20)).toEqual({ x: 3, y: 0 });
		expect(nærmesteSti(erSti, 50, 6, 20)).toEqual({ x: 50, y: 10 });
		expect(nærmesteSti(erSti, 50, 6, 3)).toBeNull();
	});
});
