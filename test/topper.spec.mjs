import { describe, expect, it } from "vitest";
import { besøkteTopper, toppInfoHtml, toppTekst, toppTelling, topperSomGeojson } from "../public/topper.js";

const topper = [
	{ id: "t1", navn: "Dyrafjellet", type: "Fjell", lng: 5.2, lat: 59.3, moh: 171 },
	{ id: "t2", navn: "Storhaug", type: "Haug", lng: 5.25, lat: 59.2, moh: null },
	{ id: "t3", navn: "Spannavarden", type: "Varde", lng: 5.3, lat: 59.35, moh: 145 },
];

describe("topptelling", () => {
	it("teller ulike topper, siste dato først, og antall ganger", () => {
		const t = toppTelling(topper, [
			{ topp_id: "t1", dato: "2026-05-01" },
			{ topp_id: "t1", dato: "2026-08-10" },
			{ topp_id: "t3", dato: "2026-06-02" },
		]);
		expect(t).toMatchObject({ besøkt: 2, totalt: 3 });
		expect(t.liste.map((x) => [x.id, x.sist, x.ganger])).toEqual([
			["t1", "2026-08-10", 2],
			["t3", "2026-06-02", 1],
		]);
	});

	it("teller ikke topper som ikke lenger finnes, men viser dem med navnet de hadde", () => {
		const t = toppTelling(topper, [{ topp_id: "t99", topp_navn: "Gammelnavn", dato: "2026-01-01" }]);
		expect(t.besøkt).toBe(0);
		expect(t.liste[0]).toMatchObject({ topp: null, navn: "Gammelnavn" });
	});
});

describe("tekst og 3D", () => {
	it("viser høyden som omtrentlig og sier fra når den ikke er kjent", () => {
		expect(toppTekst(topper[0])).toBe("Dyrafjellet, ca. 171 moh.");
		expect(toppTekst(topper[1])).toBe("Storhaug");
		expect(toppInfoHtml(topper[1], [])).toContain("Høyden er ikke kjent");
		expect(toppInfoHtml(topper[1], [])).toContain("gravhauger");
		expect(toppInfoHtml(topper[0], [])).not.toContain("gravhauger");
		expect(toppInfoHtml(topper[0], [{ id: 4, dato: "2026-05-01", notat: "<b>fint</b>" }])).toContain("&lt;b&gt;fint&lt;/b&gt;");
	});

	it("lager GeoJSON med besøkt-merke", () => {
		const g = topperSomGeojson(topper, new Set(["t3"]));
		expect(g.features).toHaveLength(3);
		expect(g.features[2].properties).toMatchObject({ id: "t3", besøkt: true });
		expect(g.features[0].geometry.coordinates).toEqual([5.2, 59.3]);
	});
});

describe("besøkte topper", () => {
	it("gir id-ene som et Set fra spørringen den får inn", async () => {
		const spurt = [];
		const spør = async (sql) => (spurt.push(sql), [{ topp_id: "a" }, { topp_id: "b" }]);
		expect([...(await besøkteTopper(spør))]).toEqual(["a", "b"]);
		expect(spurt).toEqual(["SELECT DISTINCT topp_id FROM toppbesok"]);
	});

	it("kaster videre når databasen ikke kan leses, så den som spør kan velge hva som skjer", async () => {
		await expect(besøkteTopper(() => Promise.reject(new Error("låst")))).rejects.toThrow("låst");
	});
});
