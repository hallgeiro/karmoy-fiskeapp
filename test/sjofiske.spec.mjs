import { describe, expect, it } from "vitest";
import { MINSTEMÅL_CM, SJØ_ARTER, underMinstemål } from "../public/sjofiske.js";

describe("sjøfiske", () => {
	it("foreslår de 10 vanligste sjøartene", () => {
		expect(SJØ_ARTER).toHaveLength(10);
		expect(SJØ_ARTER[0]).toBe("Lyr");
		expect(SJØ_ARTER).toContain("Torsk");
		expect(SJØ_ARTER).not.toContain("Kveite");
	});

	it("varsler når fisken er under minstemålet", () => {
		expect(underMinstemål("Torsk", 35)).toContain("Under minstemålet for torsk (40 cm)");
		expect(underMinstemål(" Sjøørret ", 30)).toContain("(35 cm)");
		expect(underMinstemål("Torsk", 40)).toBe("");
		expect(underMinstemål("Torsk", 0)).toBe("");
		// Ingen minstemål for lyr, sei og makrell
		expect(underMinstemål("Lyr", 10)).toBe("");
		expect(MINSTEMÅL_CM.Lyr).toBeUndefined();
	});
});
