import { describe, expect, it } from "vitest";
import { LANDSDELER } from "../public/kommuner/karmoy.js";
import { topplisteHtml, turerTilTopper } from "../public/toppliste.js";

const TOPPER = [
	{ id: "t1", navn: "Storefjell", type: "Fjell", lng: 5.8, lat: 59.6, moh: 810 },
	{ id: "t2", navn: "Litlehaug <i>", type: "Haug", lng: 5.3, lat: 59.2, moh: 45 },
	{ id: "t3", navn: "Midtåsen", type: "Ås", lng: 5.25, lat: 59.2, moh: 250 },
	{ id: "t4", navn: "Ukjentnuten", type: "Fjell", lng: 5.35, lat: 59.3, moh: null },
];
const grupper = (html) => [...html.matchAll(/data-gruppe="([\w-]+)"( open)?/g)].map((m) => [m[1], Boolean(m[2])]);

describe("turene til toppene", () => {
	it("finner turforslag med et stoppested ved toppen", () => {
		const forslag = { turer: [{ id: "f1", navn: "Tur til haugen", punkter: [{ navn: "Start", lng: 5.31, lat: 59.21 }, { navn: "Litlehaug", lng: 5.3005, lat: 59.2002 }] }] };
		const turer = turerTilTopper(TOPPER, forslag, null);
		expect([...turer.keys()]).toEqual(["t2"]);
		expect(turer.get("t2")).toEqual([{ id: "f1", navn: "Tur til haugen" }]);
	});

	it("tar med kommunens tur bare når målet heter det samme og traseen går dit", () => {
		const tur = (id, mål, slutt) => ({ id, navn: `Tur ${id}`, mål, linje: [[5.75, 59.58], slutt] });
		const kommuneturer = { turer: [tur("k1", "Storefjell", [5.8002, 59.6001]), tur("k2", "Storefjell", [5.9, 59.7]), tur("k3", "Et annet fjell", [5.8, 59.6])] };
		const turer = turerTilTopper(TOPPER, null, kommuneturer);
		expect(turer.get("t1")).toEqual([{ id: "k1", navn: "Tur k1" }]);
		expect(turer.size).toBe(1);
	});
});

describe("topplista", () => {
	it("har toppene med tur øverst og resten etter høyde, i lukkede nedtrekk", () => {
		const html = topplisteHtml(TOPPER, { turer: new Map([["t1", [{ id: "k1", navn: "Rundtur" }]]]), landsdeler: null });
		expect(grupper(html)).toEqual([["tur", false], ["moh-600", false], ["moh-200", false], ["moh-0", false], ["moh-ukjent", false]]);
		expect(html).toContain("Over 600 moh.");
		expect(html).toContain("200–400 moh.");
		expect(html).toContain("Under 100 moh.");
		expect(html).toContain("ca. 810 moh. · Fjell · tur: Rundtur");
		expect(html).toContain("<small>høyde ikke kjent · Fjell</small>");
		expect(html).toContain("Litlehaug &lt;i&gt;");
	});

	it("deler Karmøy i landsdeler, høyeste først, og viser toppene du har vært på", () => {
		const html = topplisteHtml(TOPPER.slice(1), { besøkte: new Set(["t3"]), åpne: new Set(["del-0"]), landsdeler: LANDSDELER });
		expect(grupper(html)).toEqual([["del-0", true], ["del-1", false], ["del-3", false]]);
		expect(html).toContain("<span>Vest<small><span data-antall-vist>1</span> topp<span data-skjul-ved-søk>, høyeste først</span></small></span>");
		expect(html).toContain("ca. 250 moh. · Ås · du har vært her");
		expect(html).toContain('class="prikk-topp besokt"');
	});

	it("åpner gruppa når det bare er én, og sier fra når toppene mangler", () => {
		expect(grupper(topplisteHtml([TOPPER[1]], { landsdeler: null }))).toEqual([["moh-0", true]]);
		expect(topplisteHtml([], { landsdeler: null })).toContain("hentes fra nettet");
	});
});
