import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { TUR_FARGE, TUR_UTEN_NAVN_FARGE, forslagFakta, navngitteRuter, ruteDeler, ruteFakta, ruteLinje, ruteNr, turFarge, turlisteHtml, turNavn } from "../public/turer.js";

/** Tre biter av en rundtur, lagret i tilfeldig rekkefølge og retning, og én bit uten navn. */
const DATA = {
	deler: [
		{ linje: [[2, 0], [2, 2]] }, // B: høyre side, oppover
		{ linje: [[0, 0], [2, 0]] }, // A: bunnen, mot høyre
		{ linje: [[0, 2], [2, 2]] }, // C: toppen, men lagret fra venstre mot høyre
		{ linje: [[5, 5], [6, 6]] },
	],
	ruter: [
		{ navn: "Testrunden", deler: [0, 1, 2], km: 6 },
		{ navn: null, deler: [3], km: 1 },
	],
};

describe("turstier: farger og linja å fly langs", () => {
	it("gir navngitte ruter én farge og stier uten navn en dempet farge", () => {
		expect(turFarge(DATA, 1)).toBe(TUR_FARGE);
		expect(turFarge(DATA, 3)).toBe(TUR_UTEN_NAVN_FARGE);
	});

	it("setter sammen bitene i rekkefølge fra en ende, og snur dem som peker feil vei", () => {
		const linje = ruteLinje(DATA, 0);
		// Fra en ende (0,0 eller 0,2) rundt til den andre, uten hopp og uten doble punkter
		const start = JSON.stringify(linje[0]);
		expect(["[0,0]", "[0,2]"]).toContain(start);
		expect(linje).toHaveLength(4);
		for (let i = 1; i < linje.length; i++) expect(Math.abs(linje[i][0] - linje[i - 1][0]) + Math.abs(linje[i][1] - linje[i - 1][1])).toBe(2);
		expect(ruteLinje(DATA, 3)).toEqual([[5, 5], [6, 6]]);
	});
});

/** To ruter som deler en stibit (nr. 1), og en rute uten navn. */
const DELT = {
	deler: [{ linje: [[0, 0], [1, 0]] }, { linje: [[1, 0], [2, 0]] }, { linje: [[2, 0], [3, 0]] }, { linje: [[9, 9], [9, 8]] }],
	ruter: [
		{ navn: "Store runden", deler: [0, 1, 2], km: 3, gradering: "G", type: "NT", vedlikehold: "Turlaget" },
		{ navn: "Lille runden", deler: [1], km: 1, gradering: null, type: null, vedlikehold: null },
		{ navn: null, deler: [3], km: 0.5 },
	],
};

describe("turlista og valgt rute", () => {
	it("velger ruta fra lista også når stibiten hører til flere ruter", () => {
		expect(ruteNr(DELT, 1)).toBe(0);
		expect(ruteNr(DELT, 1, 1)).toBe(1);
		expect(ruteDeler(DELT, 1, 1)).toEqual([1]);
		expect(turNavn(DELT, 1)).toBe("Store runden / Lille runden");
		expect(turNavn(DELT, 1, 1)).toBe("Lille runden");
		// En rute biten ikke hører til, gir standardruta
		expect(ruteNr(DELT, 3, 0)).toBe(-1);
		expect(ruteDeler(DELT, 3)).toEqual([3]);
	});

	it("lister bare navngitte ruter, sortert på navn, med fakta", () => {
		expect(navngitteRuter(DELT).map((r) => [r.navn, r.nr])).toEqual([
			["Lille runden", 1],
			["Store runden", 0],
		]);
		expect(ruteFakta(DELT.ruter[0])).toBe("3 km · Grønn – enkel · Natursti");
		expect(ruteFakta(DELT.ruter[1])).toBe("1 km · Gradering ikke oppgitt");
	});

	it("viser egne turer først og escaper navnet", () => {
		const html = turlisteHtml(DELT, [{ id: 7, navn: "<b>Min</b>", km: 2.5 }]);
		expect(html.indexOf("Mine turer")).toBeLessThan(html.indexOf("Merkede turer"));
		expect(html).toContain('data-egen-tur="7"');
		expect(html).toContain("&lt;b&gt;Min&lt;/b&gt;");
		expect(html).toContain('data-tur-rute="1"');
		expect(turlisteHtml(null, [])).toContain("Ingen ennå");
	});
});

describe("turforslag", () => {
	const punkt = (navn) => ({ navn, lng: 5, lat: 59 });
	it("sier om turen er én vei eller rundtur, og hva kilden oppgir", () => {
		expect(forslagFakta({ km: 6, oppgitt: { km: 6.1, tur_retur: false }, punkter: [punkt("Vea"), punkt("Martasetrå")] })).toBe("Ca. 6 km én vei · oppgitt 6,1 km");
		expect(forslagFakta({ km: 2.5, oppgitt: { km: 6.3, tur_retur: true }, punkter: [punkt("A"), punkt("B")] })).toBe("Ca. 2,5 km én vei · oppgitt 6,3 km tur/retur");
		expect(forslagFakta({ km: 3, oppgitt: null, punkter: [punkt("A"), punkt("B"), punkt("A")] })).toBe("Ca. 3 km rundtur");
	});

	it("står mellom dine turer og Kartverkets i lista", () => {
		const html = turlisteHtml(DELT, [], { turer: [{ id: "x-y", navn: "Til Y", km: 1, oppgitt: null, punkter: [punkt("X"), punkt("Y")] }] });
		expect(html.indexOf("Mine turer")).toBeLessThan(html.indexOf("Turforslag"));
		expect(html.indexOf("Turforslag")).toBeLessThan(html.indexOf("Merkede turer"));
		expect(html).toContain('data-forslag="x-y"');
		expect(turlisteHtml(DELT, [], null)).not.toContain("Turforslag");
	});
});

describe("turforslag.json for hver kommune", () => {
	for (const k of KOMMUNER.filter((k) => k.klar)) {
		it(`${k.id}: hver tur har navn, kilde, punkter og en trase`, () => {
			const { turer } = JSON.parse(readFileSync(`public/data/${k.id}/turforslag.json`, "utf8"));
			expect(new Set(turer.map((t) => t.id)).size).toBe(turer.length);
			for (const t of turer) {
				expect(t.id, t.navn).toMatch(/^[a-z0-9-]+$/);
				expect(t.kilde?.navn, t.navn).toBeTruthy();
				expect(t.km, t.navn).toBeGreaterThan(0);
				expect(t.punkter.length, t.navn).toBeGreaterThanOrEqual(2);
				expect(t.linje.length, t.navn).toBeGreaterThanOrEqual(2);
			}
		});
	}
});
