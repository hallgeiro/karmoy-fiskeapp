import { describe, expect, it } from "vitest";
import { antallRinger, bølgeProfil, tegnBølge, VAK_TID, vakForm } from "../public/ringer.js";

const SIDE = 64;
/** Vaket som RGBA ved tid t. */
function tegn(t, ringer = 4) {
	const ut = new Uint8ClampedArray(SIDE * SIDE * 4);
	tegnBølge(ut, vakForm(SIDE), bølgeProfil(t, ringer));
	return ut;
}
/** Største avstand fra midten (0–1) med noe synlig. */
function ytterst(piksler) {
	let maks = 0;
	for (let p = 0; p < SIDE * SIDE; p++) {
		if (piksler[p * 4 + 3] > 8) maks = Math.max(maks, Math.hypot((p % SIDE) + 0.5 - SIDE / 2, Math.floor(p / SIDE) + 0.5 - SIDE / 2) / (SIDE / 2));
	}
	return maks;
}

describe("ringene i et vak", () => {
	it("brer seg utover, men aldri utenfor radien", () => {
		const [tidlig, midt, sent] = [0.4, 1.6, 3].map((t) => ytterst(tegn(t)));
		expect(tidlig).toBeGreaterThan(0);
		expect(midt).toBeGreaterThan(tidlig);
		expect(sent).toBeGreaterThan(midt);
		for (let t = 0; t < VAK_TID; t += 0.1) expect(ytterst(tegn(t))).toBeLessThanOrEqual(1);
	});

	it("starter og slutter med stille vann", () => {
		for (const t of [0, VAK_TID]) expect(ytterst(tegn(t))).toBe(0);
	});

	it("har både lyse og mørke sider", () => {
		const piksler = tegn(1.5);
		const synlige = Array.from({ length: SIDE * SIDE }, (_, p) => p * 4).filter((i) => piksler[i + 3] > 40);
		expect(synlige.some((i) => piksler[i] > 200)).toBe(true);
		expect(synlige.some((i) => piksler[i] < 50)).toBe(true);
	});

	it("et lite vak har færre ringer enn et stort", () => {
		expect(antallRinger(5)).toBe(3);
		expect(antallRinger(27)).toBe(5);
	});
});
