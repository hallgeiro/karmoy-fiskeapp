import { describe, expect, it } from "vitest";
import { venterTekst } from "../public/deling.js";

describe("teksten på eierens knapp", () => {
	it("viser ikke noe tall når ingenting venter", () => {
		expect(venterTekst({ antall: 0, maks: 300 })).toEqual({ tall: "", tekst: "Godkjenning: ingenting venter" });
	});

	it("viser tallet når noe venter", () => {
		expect(venterTekst({ antall: 3, maks: 300 })).toEqual({ tall: "3", tekst: "Godkjenning: 3 venter" });
	});

	it("sier fra når køen er full og nye innmeldinger avvises", () => {
		const { tall, tekst } = venterTekst({ antall: 300, maks: 300 });
		expect(tall).toBe("300");
		expect(tekst).toContain("Køen er full");
	});
});
