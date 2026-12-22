import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANDSDELER } from "../public/kommuner/karmoy.js";
import { statusRader } from "../public/tegnforklaring.js";
import { vannlisteHtml } from "../public/vannliste.js";

const kategori = (v) => v.kat;
const VANN = [
	{ id: "s2", navn: "Østervatnet", kat: "fiskekort", sone: "Øst-Karmøy", lat: 59.2, lng: 5.3, arter: ["ørret", "røye"] },
	{ id: "s1", navn: "Aksnesvatnet", kat: "fiskekort", sone: "Fastlandet/Fosen", lat: 59.38, lng: 5.35, arter: ["ørret"] },
	{ id: "s3", navn: "Tjørn <b>", kat: "ukjent", sone: null, lat: 59.2, lng: 5.31, arter: [] },
	{ id: "s4", navn: "Stemmen", kat: "forbud", sone: null, lat: 59.2, lng: 5.29, arter: [] },
];
/** Gruppene i HTML-en som [id, åpen]. */
const grupper = (html) => [...html.matchAll(/data-gruppe="([\w-]+)"( open)?/g)].map((m) => [m[1], Boolean(m[2])]);

describe("vannlista etter fiskerett (kommuner uten landsdeler)", () => {
	const valg = { rader: statusRader(false), kategori, landsdeler: null };

	it("grupperer vannene etter fiskerett, forbud sist, sortert på navn, i lukkede nedtrekk", () => {
		const html = vannlisteHtml(VANN, valg);
		expect(grupper(html)).toEqual([["fiskekort", false], ["ukjent", false], ["forbud", false]]);
		expect(html.indexOf("Aksnesvatnet")).toBeLessThan(html.indexOf("Østervatnet"));
		expect(html).toContain("Godkjent fiskevann (<span data-antall-vist>2</span>)");
		expect(html).toContain("Øst-Karmøy · ørret, røye");
		expect(html).toContain('data-søk="østervatnet ørret røye"');
	});

	it("sier fra når artene ikke er kjent, og setter navn inn uten HTML", () => {
		const html = vannlisteHtml(VANN, valg);
		expect(html).toContain("Tjørn &lt;b&gt;");
		expect(html).toContain("<small>arter ikke kjent</small>");
	});

	it("viser brukerens egen merking og vann det er fisket i, og holder valgte grupper åpne", () => {
		const vann = [{ id: "s9", navn: "Mitt vann", kat: "egen", sone: null, arter: [] }, VANN[0]];
		const html = vannlisteHtml(vann, { ...valg, rader: statusRader(true), egenSone: (v) => (v.id === "s9" ? { sone: "Avaldsnes" } : undefined), fisket: new Set(["s9"]), åpne: new Set(["egen"]) });
		expect(html).toContain("Avaldsnes (din merking) · arter ikke kjent · du har fisket her");
		expect(grupper(html)).toEqual([["fiskekort", false], ["egen", true]]);
	});

	it("åpner gruppa når kommunen bare har én, og sier fra når vannene mangler", () => {
		expect(grupper(vannlisteHtml([VANN[2]], valg))).toEqual([["ukjent", true]]);
		expect(vannlisteHtml([], valg)).toContain("ikke hentet ennå");
	});
});

describe("vannlista etter landsdel (Karmøy)", () => {
	const valg = { rader: statusRader(false), kategori, landsdeler: LANDSDELER };

	it("har ett nedtrekk per landsdel med vann, og sier ikke «sone»", () => {
		const html = vannlisteHtml(VANN, valg);
		expect(grupper(html)).toEqual([["del-1", false], ["del-3", false]]);
		expect(html).toContain("<span>Øst<small><span data-antall-vist>3</span> vann<span data-skjul-ved-søk>, 1 med fiskekort</span></small></span>");
		expect(html).toContain("<span>Fastlandet<small><span data-antall-vist>1</span> vann<span data-skjul-ved-søk>, 1 med fiskekort</span></small></span>");
		expect(html).not.toMatch(/sone/i);
	});

	it("viser fiskeretten for hvert vann: fiskekort først og forbud sist", () => {
		const html = vannlisteHtml(VANN, valg);
		expect(html).toContain("<small>Fiskekort · ørret, røye</small>");
		expect(html).toContain("<small>Ukjent fiskerett · arter ikke kjent</small>");
		expect(html.indexOf("Østervatnet")).toBeLessThan(html.indexOf("Tjørn"));
		expect(html.indexOf("Tjørn")).toBeLessThan(html.indexOf("Stemmen"));
	});

	it("legger hvert godkjent fiskevann i landsdelen som svarer til sonen i fiskekartet", () => {
		const DEL_FOR_SONE = { "Vest-Karmøy": "Vest", "Øst-Karmøy": "Øst", Avaldsnes: "Nord", "Fastlandet/Fosen": "Fastlandet" };
		const seed = readFileSync(new URL("../public/data/karmoy/seed.sql", import.meta.url), "utf8");
		const medSone = [...seed.matchAll(/VALUES \('[^']*', '((?:[^']|'')*)', 'fiskekort', '([^']*)', ([\d.]+), ([\d.]+)/g)];
		expect(medSone.length).toBeGreaterThan(40);
		for (const [, navn, sone, lat, lng] of medSone) expect(LANDSDELER.finn(Number(lat), Number(lng)), navn).toBe(DEL_FOR_SONE[sone]);
	});

	it("legger vannene nord på øya i «Nord» og Kopervik-siden i «Øst»", () => {
		// Gunnarshaugvatnet og Bøvatn (Torvastad) og Liartjødn (ved Kopervik), posisjoner fra seed.sql
		expect(LANDSDELER.finn(59.38201, 5.27128)).toBe("Nord");
		expect(LANDSDELER.finn(59.37151, 5.28478)).toBe("Nord");
		expect(LANDSDELER.finn(59.27481, 5.29805)).toBe("Øst");
	});
});
