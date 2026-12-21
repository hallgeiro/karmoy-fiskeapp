import { describe, expect, it } from "vitest";
import { artSammendrag, artTelling, filterStatusHtml, statusRader, tegnforklaringHtml } from "../public/tegnforklaring.js";

describe("tegnforklaringen", () => {
	it("teller arter, flest vann først, og lager teksten på artsmenyen", () => {
		const vann = [{ arter: ["ørret", "abbor"] }, { arter: ["ørret"] }, { arter: [] }];
		expect(artTelling(vann)).toEqual([["ørret", 2], ["abbor", 1]]);
		expect(artSammendrag(new Set())).toBe("Alle");
		expect(artSammendrag(new Set(["ørret", "abbor"]))).toBe("ørret, abbor");
		expect(artSammendrag(new Set(["ørret", "abbor", "gjedde"]))).toBe("3 valgt");
	});

	it("viser «Din egen merking» bare når brukeren har merket et vann, og tilleggene som av/på", () => {
		expect(statusRader(false).map((r) => r.id)).toEqual(["fiskekort", "forbud", "ukjent"]);
		const html = tegnforklaringHtml({ rader: statusRader(true), antall: { fiskekort: 43 }, skjulte: new Set(["forbud"]), visSjø: true, antallSjø: 96 });
		expect(html).toContain('data-filter="egen"');
		expect(html).toContain('data-filter="forbud" aria-pressed="false"');
		expect(html).toContain("Godkjent fiskevann (43)");
		expect(html).toContain('data-sjo aria-pressed="true"');
		expect(html).toContain("sjøfiskeplasser (96)");
		// Turer er ikke et lag i kartet, bare en knapp til turlista
		expect(html).toContain("data-vis-turliste");
		expect(html).not.toContain("data-tur ");
		expect(filterStatusHtml(10, 135, true)).toContain("Viser 10 av 135 vann (vann uten kjente arter skjules)");
	});
});
