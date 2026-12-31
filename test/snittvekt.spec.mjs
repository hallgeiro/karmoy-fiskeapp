// Snittvekten i infoboksen (public/snittvekt.js) og vekten kildene oppgir (SNITTVEKT i kommunefilene).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { snittPerArt, snittvektHtml } from "../public/snittvekt.js";

const f = (art, vekt_gram) => ({ art, vekt_gram });

describe("snittPerArt", () => {
	it("regner snittet per art av fangstene som er veid, flest først", () => {
		expect(snittPerArt([f("Gjedde", 2000), f("Ørret", 300), f("Ørret", 401), f("Ørret", null)])).toEqual([
			{ art: "Ørret", snitt: 351, antall: 2 },
			{ art: "Gjedde", snitt: 2000, antall: 1 },
		]);
	});

	it("regner samme art skrevet på to måter sammen", () => {
		expect(snittPerArt([f("Ørret", 200), f("ørret ", 400)])).toEqual([{ art: "Ørret", snitt: 300, antall: 2 }]);
	});

	it("gir ingen arter når ingenting er veid", () => expect(snittPerArt([f("Ørret", null)])).toEqual([]));
});

describe("snittvektHtml", () => {
	const kilder = {
		a: [{ art: "ørret", snitt: 198, antall: 94, år: 1990, kilde: "Rapport", lenke: "https://x.no/" }],
		b: [{ art: "ørret", fra: 200, til: 400, kilde: "Mittfiske", lenke: "https://x.no/" }],
	};

	it("er tom uten veide fangster og uten kilde", () => expect(snittvektHtml("c", [f("Ørret", null)], kilder)).toBe(""));

	it("viser prøvefiske med år, antall og kilde, etter dine egne fangster", () => {
		const html = snittvektHtml("a", [f("Ørret", 1200)], kilder);
		expect(html).toContain("1,2 kg");
		expect(html).toContain("1 fisk veid");
		expect(html).toContain("Prøvefiske med garn i 1990: snitt av 94 fisk");
		expect(html.indexOf("Dine fangster")).toBeLessThan(html.indexOf("Prøvefiske"));
	});

	it("sier at en oppgitt størrelse ikke er et målt snitt", () => {
		expect(snittvektHtml("b", [], kilder)).toMatch(/200–400 g.*ikke et målt snitt/);
	});

	it("setter artsnavn fra loggen inn uten HTML", () => expect(snittvektHtml("c", [f("<b>x", 100)], kilder)).not.toContain("<b>x"));
});

describe("SNITTVEKT i kommunefilene", () => {
	it("peker på vann som finnes, med art, vekt og kilde", async () => {
		for (const { id } of KOMMUNER) {
			const { SNITTVEKT } = await import(`../public/kommuner/${id}.js`);
			const seed = readFileSync(new URL(`../public/data/${id}/seed.sql`, import.meta.url), "utf8");
			for (const [vann, rader] of Object.entries(SNITTVEKT)) {
				expect(seed, `${id}: ${vann}`).toContain(`VALUES ('${vann}', `);
				for (const r of rader) {
					expect(r.lenke, vann).toMatch(/^https:\/\//);
					expect(r.kilde && r.art, vann).toBeTruthy();
					if (r.snitt) expect(r.antall > 0 && r.år > 1900, vann).toBe(true);
					else expect(r.fra < r.til, vann).toBe(true);
				}
			}
		}
	});
});
