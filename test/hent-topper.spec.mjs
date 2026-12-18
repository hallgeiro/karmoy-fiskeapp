import { describe, expect, it } from "vitest";
import { begrensHauger, høyeste, rutenett, velgTopper } from "../scripts/hent-topper.mjs";

const ssr = (nr, navn, type, kommune = "1149", status = "hovednavn") => ({
	stedsnummer: nr,
	skrivemåte: navn,
	navneobjekttype: type,
	navnestatus: status,
	kommuner: [{ kommunenummer: kommune }],
	representasjonspunkt: { øst: 5.2, nord: 59.2 },
});

describe("topper fra Kartverkets stedsnavn og terrengmodell", () => {
	it("velger bare topptyper, hovednavn i Karmøy, én per stedsnummer", () => {
		const t = velgTopper([ssr(1, "Spannavarden", "Fjell"), ssr(1, "Spannavarden", "Fjell"), ssr(2, "Åkrehamn", "Tettsted"), ssr(3, "Storhaug", "Haug", "1106"), ssr(4, "Gamlenavn", "Ås", "1149", "sidenavn"), ssr(5, "Bråheia", "Hei")]);
		expect(t.map((x) => x.navn)).toEqual(["Bråheia", "Spannavarden"]);
		expect(t[1]).toMatchObject({ id: "t1", type: "Fjell", lng: 5.2, lat: 59.2 });
	});

	it("legger et rutenett rundt navnet og finner det høyeste punktet", () => {
		const nett = rutenett([5.2, 59.2], 40, 20);
		expect(nett).toHaveLength(25);
		expect(høyeste([{ x: 1, y: 1, z: 10 }, { x: 2, y: 2, z: null }, { x: 3, y: 3, z: 42.5 }])).toEqual({ x: 3, y: 3, z: 42.5 });
		expect(høyeste([{ z: null }])).toBeNull();
	});

	it("tar bare med de høyeste haugene, alle andre typer beholdes", () => {
		const t = [
			{ id: "a", type: "Haug", moh: 20 },
			{ id: "b", type: "Ås", moh: 10 },
			{ id: "c", type: "Haug", moh: 60 },
			{ id: "d", type: "Haug", moh: null },
			{ id: "e", type: "Haug", moh: 40 },
		];
		expect(begrensHauger(t, 2).map((x) => x.id)).toEqual(["b", "c", "e"]);
	});
});
