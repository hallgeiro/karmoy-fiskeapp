// Søket på tvers av kommunene: registrene (sok.json) stemmer med dataene, og søket finner og
// sorterer treffene.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { MAKS_TREFF, forenkle, hentRegistre, søk, treffAdresse } from "../public/sok.js";
import { søkeregister, søkeregisterTekst } from "../scripts/lag-sok.mjs";

const KLARE = KOMMUNER.filter((k) => k.klar);
const bokn = { id: "bokn", navn: "Bokn" };
const karmoy = { id: "karmoy", navn: "Karmøy" };
const REGISTRE = [
	{ kommune: karmoy, vann: [["s1", "Stemmen"], ["s2", "Aksnesvatnet"]], topper: [["t1", "Vatnafjellet"]] },
	{ kommune: bokn, vann: [["s3", "Vatnalandsvatnet"], ["s4", "Stemmen"]], topper: [["t2", "Boknafjellet"]] },
];

describe("søkeregisteret (sok.json)", () => {
	it.each(KLARE.map((k) => [k.navn, k.id]))("%s: sok.json er laget av dataene som ligger i mappa (kjør npm run sok:lag)", (_navn, id) => {
		const fil = new URL(`../public/data/${id}/sok.json`, import.meta.url);
		expect(existsSync(fil), "sok.json mangler").toBe(true);
		expect(readFileSync(fil, "utf8")).toBe(søkeregisterTekst(id));
	});

	it("leser id og navn fra seed.sql, også navn med apostrof, og sorterer på navn", () => {
		const seed = "INSERT INTO ferskvann (id, navn) VALUES ('s2', 'Ole''s tjørn', 'fritt');\nINSERT INTO ferskvann (id, navn) VALUES ('s1', 'Arsvatnet', 'fritt');\n";
		expect(søkeregister(seed, [{ id: "t9", navn: "Åsen" }])).toEqual({ vann: [["s1", "Arsvatnet"], ["s2", "Ole's tjørn"]], topper: [["t9", "Åsen"]] });
	});
});

describe("søk", () => {
	it("finner i alle kommunene, uavhengig av store og små bokstaver", () => {
		expect(søk("STEM", REGISTRE).map((t) => `${t.navn} ${t.kommune.navn}`)).toEqual(["Stemmen Bokn", "Stemmen Karmøy"]);
	});

	it("setter treff som begynner med søket først, og vann før topper", () => {
		expect(søk("vatn", REGISTRE).map((t) => t.navn)).toEqual(["Vatnalandsvatnet", "Vatnafjellet", "Aksnesvatnet"]);
	});

	it("gir ingenting for ett tegn, og høyst MAKS_TREFF", () => {
		expect(søk("v", REGISTRE)).toEqual([]);
		const mange = [{ kommune: bokn, vann: Array.from({ length: 40 }, (_, i) => [`s${i}`, `Tjørn ${i}`]), topper: [] }];
		expect(søk("tjørn", mange)).toHaveLength(MAKS_TREFF);
	});

	it("skiller ø fra o, men ser bort fra aksenter", () => {
		expect(forenkle("Tjørn")).toBe("tjørn");
		expect(forenkle("Åsen")).toBe("åsen");
		expect(forenkle("Café")).toBe("cafe");
	});

	it("lager adressen appen åpner", () => {
		expect(treffAdresse({ type: "vann", id: "s3" })).toBe("#vann-s3");
		expect(treffAdresse({ type: "topp", id: "t2" })).toBe("#topp-t2");
	});
});

describe("hentRegistre", () => {
	it("henter ett register per klar kommune og sier hvilke som mangler", async () => {
		const spurt = [];
		const hent = async (url) => {
			spurt.push(url);
			return url.includes("/bokn/") ? new Response("", { status: 503 }) : new Response(JSON.stringify({ vann: [["s1", "Stemmen"]], topper: [] }));
		};
		const { registre, mangler } = await hentRegistre(hent);
		expect(spurt.sort()).toEqual(KLARE.map((k) => `/data/${k.id}/sok.json`).sort());
		expect(mangler).toEqual(["Bokn"]);
		expect(registre.map((r) => r.kommune.id)).not.toContain("bokn");
	});
});
