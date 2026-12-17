import { describe, expect, it } from "vitest";
import { SESONGARTER, gytingFor, sesongFor } from "../public/sesong.js";

describe("årstiden for fisket", () => {
	it("hver art og måned har høyst én tekst, og alle har kilde", () => {
		for (const art of SESONGARTER)
			for (let m = 1; m <= 12; m++) {
				const s = sesongFor(art, m);
				if (s) expect(s.kilde.url).toMatch(/^https:\/\/(snl\.no|www\.njff\.no|lovdata\.no)\//);
			}
	});

	it("ørret: gytetid i september–oktober, dypere om sommeren", () => {
		expect(sesongFor("ørret", 10).tekst).toMatch(/Gytetid/);
		expect(sesongFor("Ørret", 7).tekst).toMatch(/dypere/);
		expect(sesongFor("ørret", 12).tekst).toMatch(/det meste av året/);
		expect(gytingFor("ørret").tekst).toMatch(/september–oktober/);
	});

	it("gjedde: grunnere om våren, høst og vinter best for meite", () => {
		expect(sesongFor("gjedde", 4).tekst).toMatch(/grunnere/);
		expect(sesongFor("gjedde", 1).tekst).toMatch(/meitefiske/);
	});

	it("ål er fredet hele året", () => {
		for (const m of [1, 6, 11]) expect(sesongFor("ål", m).forbud).toBe(true);
	});

	it("ingen tekst for arter eller måneder kildene ikke dekker", () => {
		expect(sesongFor("trepigget stingsild", 5)).toBeNull();
		expect(sesongFor("karpe", 7)).toBeNull();
		expect(sesongFor(undefined, 7)).toBeNull();
	});
});
