// Meldingen «Appen har flyttet»: bare på den gamle adressen, og borte en uke etter «Skjul».
import { describe, expect, it } from "vitest";
import { SKJULT_MS, skalViseFlyttemelding } from "../public/flyttet.js";
import { APP_ADRESSE, GAMLE_ADRESSER } from "../public/kommuner.js";

const GAMMEL = GAMLE_ADRESSER[0];
const NÅ = Date.UTC(2026, 11, 22);

describe("skalViseFlyttemelding", () => {
	it("vises på den gamle adressen", () => {
		expect(skalViseFlyttemelding(GAMMEL, null, NÅ)).toBe(true);
	});

	it("vises ikke på den nye adressen eller lokalt", () => {
		expect(GAMLE_ADRESSER).not.toContain(APP_ADRESSE);
		expect(skalViseFlyttemelding(APP_ADRESSE, null, NÅ)).toBe(false);
		expect(skalViseFlyttemelding("http://localhost:8787", null, NÅ)).toBe(false);
	});

	it("er borte i en uke etter «Skjul», og kommer så igjen", () => {
		expect(skalViseFlyttemelding(GAMMEL, String(NÅ - 1000), NÅ)).toBe(false);
		expect(skalViseFlyttemelding(GAMMEL, String(NÅ - SKJULT_MS - 1), NÅ)).toBe(true);
		expect(skalViseFlyttemelding(GAMMEL, "tull", NÅ)).toBe(true);
	});
});
