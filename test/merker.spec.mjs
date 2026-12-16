import { describe, expect, it } from "vitest";
import { beregnMerker, lengsteUkerekke, statistikk } from "../public/merker.js";

const vann = new Map([
	["a", { id: "a", sone: "Vest-Karmøy" }],
	["b", { id: "b", sone: "Øst-Karmøy" }],
	["c", { id: "c", sone: "Avaldsnes" }],
	["d", { id: "d", sone: "Fastlandet/Fosen" }],
	["e", { id: "e" }],
]);
const fangst = (dato, vann_id = "a", art = "Ørret", vekt_gram = null) => ({ dato, vann_id, art, vekt_gram });
const erfaring = (dato, vann_id = "a") => ({ dato, vann_id });
const merke = (liste, id) => liste.find((m) => m.id === id);

describe("statistikk", () => {
	it("teller fisketurer som dager med fangst eller erfaring", () => {
		const s = statistikk({
			fangster: [fangst("2026-05-01T08:00"), fangst("2026-05-01T09:00"), fangst("2025-07-02T10:00")],
			erfaringer: [erfaring("2026-06-10"), erfaring("2026-05-01")],
			vann,
			år: 2026,
		});
		expect(s.turer).toBe(3);
		expect(s.turerIÅr).toBe(2);
		expect(s.fiskIÅr).toBe(2);
		expect(s.turerPerMåned[4]).toBe(1);
		expect(s.turerPerMåned[5]).toBe(1);
	});

	it("teller bare vann som finnes i kartet", () => {
		const s = statistikk({ fangster: [fangst("2026-05-01T08:00", "a"), fangst("2026-05-02T08:00", "borte")], erfaringer: [], vann, år: 2026 });
		expect(s.fiskedeVann).toBe(1);
		expect(s.antallVann).toBe(5);
	});

	it("tom logg gir nuller", () => {
		const s = statistikk({ fangster: [], erfaringer: [], vann, år: 2026 });
		expect(s).toMatchObject({ turer: 0, turerIÅr: 0, fiskIÅr: 0, lengsteUkerekke: 0, fiskedeVann: 0 });
	});
});

describe("lengsteUkerekke i statistikk", () => {
	it("teller bare uker i det valgte året", () => {
		const s = statistikk({ fangster: [fangst("2025-12-22T08:00"), fangst("2025-12-30T08:00"), fangst("2026-01-05T08:00")], erfaringer: [], vann, år: 2026 });
		expect(s.lengsteUkerekke).toBe(1);
	});
});

describe("lengsteUkerekke", () => {
	it("finner uker på rad, også over årsskiftet", () => {
		expect(lengsteUkerekke(["2025-12-22", "2025-12-30", "2026-01-05", "2026-01-21"])).toBe(3);
	});
	it("flere turer i samme uke teller som én uke", () => {
		expect(lengsteUkerekke(["2026-05-04", "2026-05-06", "2026-05-10"])).toBe(1);
	});
});

describe("beregnMerker", () => {
	it("gir første fisk med datoen den ble tatt", () => {
		const m = beregnMerker({ fangster: [fangst("2026-05-03T08:00"), fangst("2026-05-01T08:00")], erfaringer: [], vann });
		expect(merke(m, "første-fisk")).toMatchObject({ oppnådd: true, dato: "2026-05-01" });
		expect(merke(m, "ti-fisk")).toMatchObject({ oppnådd: false, verdi: 2, mål: 10, dato: null });
	});

	it("alle soner krever fiske i alle fire sonene", () => {
		const tre = beregnMerker({ fangster: [fangst("2026-05-01T08:00", "a"), fangst("2026-05-02T08:00", "b")], erfaringer: [erfaring("2026-05-03", "c")], vann });
		expect(merke(tre, "alle-soner").oppnådd).toBe(false);
		const fire = beregnMerker({ fangster: [fangst("2026-05-01T08:00", "a"), fangst("2026-05-02T08:00", "b")], erfaringer: [erfaring("2026-05-03", "c"), erfaring("2026-05-09", "d")], vann });
		expect(merke(fire, "alle-soner")).toMatchObject({ oppnådd: true, dato: "2026-05-09" });
	});

	it("kilofisk, morgenfugl og arter", () => {
		const m = beregnMerker({
			fangster: [fangst("2026-05-01T05:30", "a", "Ørret", 1200), fangst("2026-05-02T12:00", "a", "Abbor"), fangst("2026-05-03T12:00", "a", " gjedde ")],
			erfaringer: [],
			vann,
		});
		expect(merke(m, "kilofisk").oppnådd).toBe(true);
		expect(merke(m, "morgenfugl").dato).toBe("2026-05-01");
		expect(merke(m, "nattugle").oppnådd).toBe(false);
		expect(merke(m, "tre-arter")).toMatchObject({ oppnådd: true, dato: "2026-05-03" });
	});
});
