import { describe, expect, it } from "vitest";
import { værVed } from "../public/varsel.js";

const TIME = 3600000;
const START = Date.UTC(2026, 11, 17, 0);
const varsel = {
	tider: [0, 1, 2, 3].map((i) => START + i * TIME),
	sky: [10, 50, 90, 100],
	nedbør: [0, 0, 1.2, null],
	vind: [3, 4, 6, 8],
	vindretning: [180, 200, 225, 270],
	temp: [5, 6, 7, 8],
};

describe("været ved et klokkeslett", () => {
	it("tar timen nærmest tidspunktet", () => {
		expect(værVed(varsel, START + 2 * TIME + 20 * 60000)).toMatchObject({ tid: START + 2 * TIME, sky: 90, nedbør: 1.2, vind: 6, vindretning: 225, temp: 7 });
		expect(værVed(varsel, START + 2 * TIME + 40 * 60000).sky).toBe(100);
	});

	it("manglende verdier blir null", () => {
		expect(værVed(varsel, START + 3 * TIME).nedbør).toBeNull();
		expect(værVed({ tider: varsel.tider, sky: null }, START).sky).toBeNull();
	});

	it("null uten varsel eller utenfor varselet", () => {
		expect(værVed(null, START)).toBeNull();
		expect(værVed(varsel, START - 2 * TIME)).toBeNull();
		expect(værVed(varsel, START + 5 * TIME)).toBeNull();
	});
});
