import { describe, expect, it } from "vitest";
import { MINSTEMÅL_CM, SJØ_ARTER, sjøArterHtml, underMinstemål } from "../public/sjofiske.js";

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

describe("sjøArterHtml med arter fra brukerne", () => {
	const plass = { id: "sjo-99", annet: "Her er det lyr.", adkomst: "" };
	it("viser godkjente arter med eget merke, etter kommunens og før dine egne", () => {
		const html = sjøArterHtml(plass, ["Torsk", "Sei"], [{ art: "Sei", antall: 2, sist: "2026-12-20" }]);
		expect(html.indexOf("Lyr")).toBeLessThan(html.indexOf("Sei"));
		expect(html.indexOf("Sei")).toBeLessThan(html.indexOf("Torsk"));
		expect(html).toContain("Meldt av brukere (2)");
		// Seien er alt meldt av brukere, så den står ikke også som «Din fangst»
		expect(html.match(/class="art-egen"/g)).toHaveLength(1);
	});
	it("tar ikke med en meldt art som kommunen alt nevner", () => {
		expect(sjøArterHtml(plass, [], [{ art: "Lyr", antall: 1, sist: "2026-12-20" }])).not.toContain("Meldt av brukere");
	});
});

describe("artene som kan deles", () => {
	it("serveren godtar de samme artene som loggskjemaet tilbyr", async () => {
		const { readFileSync } = await import("node:fs");
		const { LOVLIGE_ARTER } = await import("../worker/index.js");
		const logg = readFileSync(new URL("../public/logg.js", import.meta.url), "utf8");
		const ferskvann = JSON.parse(logg.match(/const ARTER = (\[[^\]]*\]);/)[1]);
		expect([...new Set([...ferskvann, ...SJØ_ARTER])].sort()).toEqual([...LOVLIGE_ARTER].sort());
	});
});
