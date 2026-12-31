// Snittvekten i infoboksen (public/snittvekt.js) og vekten kildene oppgir (SNITTVEKT i kommunefilene).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { snittPerArt, snittvektHtml } from "../public/snittvekt.js";

const f = (art, vekt_gram) => ({ art, vekt_gram });

describe("snittPerArt", () => {
	it("regner snittet per art av fangstene som er veid, flest først", () => {
		expect(snittPerArt([f("Gjedde", 2000), f("Ørret", 300), f("Ørret", 401), f("Ørret", null)])).toEqual([
			{ art: "Ørret", snitt: 351, antall: 2, egne: 2, andre: 0 },
			{ art: "Gjedde", snitt: 2000, antall: 1, egne: 1, andre: 0 },
		]);
	});

	it("regner samme art skrevet på to måter sammen", () => {
		expect(snittPerArt([f("Ørret", 200), f("ørret ", 400)])).toMatchObject([{ art: "Ørret", snitt: 300, antall: 2 }]);
	});

	it("gir ingen arter når ingenting er veid", () => expect(snittPerArt([f("Ørret", null)])).toEqual([]));

	it("regner dine og andres fangster i ett snitt, og en fangst du har delt bare én gang", () => {
		const egne = [f("Ørret", 300), { ...f("Ørret", 500), delt_vekt_gram: 500 }];
		const server = [{ art: "Ørret", sum: 1400, antall: 3 }]; // din på 500 g og to andre på til sammen 900 g
		expect(snittPerArt(egne, { server, kø: [] })).toEqual([{ art: "Ørret", snitt: 425, antall: 4, egne: 2, andre: 2 }]);
		expect(snittPerArt([], { server, kø: [] })).toMatchObject([{ snitt: 467, antall: 3, egne: 0, andre: 3 }]);
	});

	it("tar med en delt fangst som venter på nett", () => {
		const egne = [{ ...f("Ørret", 500), delt_vekt_gram: 500 }];
		expect(snittPerArt(egne, { server: [{ art: "Ørret", sum: 300, antall: 1 }], kø: [{ art: "Ørret", vekt_gram: 500 }] })).toEqual([{ art: "Ørret", snitt: 400, antall: 2, egne: 1, andre: 1 }]);
	});

	it("bruker din egen logg når serveren har færre enn du har delt", () => {
		const egne = [500, 700].map((g) => ({ ...f("Ørret", g), delt_vekt_gram: g }));
		expect(snittPerArt(egne, { server: [{ art: "Ørret", sum: 500, antall: 1 }], kø: [] })).toEqual([{ art: "Ørret", snitt: 600, antall: 2, egne: 2, andre: 0 }]);
	});
});

describe("snittvektHtml", () => {
	const kilder = {
		a: [{ art: "ørret", snitt: 198, antall: 94, år: 1990, kilde: "Rapport", lenke: "https://x.no/" }],
		b: [{ art: "ørret", fra: 200, til: 400, kilde: "Mittfiske", lenke: "https://x.no/" }],
	};

	it("er tom uten veide fangster og uten kilde", () => expect(snittvektHtml("c", [f("Ørret", null)], { kilder })).toBe(""));

	it("viser prøvefiske med år, antall og kilde, etter dine egne fangster", () => {
		const html = snittvektHtml("a", [f("Ørret", 1200)], { kilder });
		expect(html).toContain("1,2 kg");
		expect(html).toContain("1 fisk veid");
		expect(html).toContain("Prøvefiske med garn i 1990: snitt av 94 fisk");
		expect(html.indexOf("Dine fangster")).toBeLessThan(html.indexOf("Prøvefiske"));
	});

	it("sier hvor mange av alle fangstene som er dine", () => {
		const delte = { server: [{ art: "Ørret", sum: 900, antall: 2 }], kø: [] };
		expect(snittvektHtml("c", [f("Ørret", 300)], { delte, kilder })).toContain("Alle fangster: snitt av 3 veide fisk, 1 av dem din. Meldt av brukere.");
		expect(snittvektHtml("c", [], { delte, kilder })).toContain("Alle fangster: snitt av 2 veide fisk. Meldt av brukere.");
	});

	it("sier at en oppgitt størrelse ikke er et målt snitt", () => {
		expect(snittvektHtml("b", [], { kilder })).toMatch(/200–400 g.*ikke et målt snitt/);
	});

	it("setter artsnavn fra loggen inn uten HTML", () => expect(snittvektHtml("c", [f("<b>x", 100)], { kilder })).not.toContain("<b>x"));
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
