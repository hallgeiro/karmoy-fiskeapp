import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { MINSTEMÅL_CM, antallForslag, arterVedPlassen, sjøArterHtml, sjøInfoHtml, underMinstemål } from "../public/sjofiske.js";
import { KOMMUNER } from "../public/kommuner.js";
import { SJØ_ARTER } from "../public/lister.js";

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

describe("sjøfiskeplassene i kommunene", () => {
	/** Samme mønster som Workeren godtar for en sjøplass (STED_ID i worker/index.js). */
	const SJØ_ID = /^sjo-\d{1,3}$/;
	const filer = KOMMUNER.filter((k) => k.klar).flatMap((k) => {
		try {
			return [[k.id, JSON.parse(readFileSync(new URL(`../public/data/${k.id}/sjofiske.json`, import.meta.url), "utf8")).plasser]];
		} catch {
			return [];
		}
	});

	it("har en id som ikke brukes i en annen kommune, siden delte arter og rettinger lagres per id", () => {
		const alle = filer.flatMap(([, plasser]) => plasser.map((p) => p.id));
		expect(alle.length).toBeGreaterThan(96);
		expect(new Set(alle).size).toBe(alle.length);
		for (const id of alle) expect(id).toMatch(SJØ_ID);
	});

	it("har kilde med lenke for hver plass utenfor Karmøy, og en posisjon på Haugalandet", () => {
		for (const [kommune, plasser] of filer) {
			for (const p of plasser) {
				expect(p.lat, p.navn).toBeGreaterThan(58.9);
				expect(p.lat, p.navn).toBeLessThan(60.2);
				expect(p.lng, p.navn).toBeGreaterThan(4.5);
				expect(p.lng, p.navn).toBeLessThan(6.8);
				if (kommune === "karmoy") continue;
				expect(p.kilde, p.navn).toBeTruthy();
				expect(p.lenke, p.navn).toMatch(/^https:\/\//);
				expect(p.annet, p.navn).toBeTruthy();
			}
		}
	});

	it("viser kilden i stedet for nummeret i fiskekartet, og fredningen når plassen har en", () => {
		const p = { id: "sjo-401", navn: "Otertong", annet: "Sjøørret i vikene.", adkomst: "", kilde: "Vindafjord kommune: Fiske i sjø", lenke: "https://example.no/<x>", regel: "Fredningssone 15. april–15. oktober." };
		const html = sjøInfoHtml(p);
		expect(html).toContain("≈ Sjøfiskeplass · Vindafjord kommune: Fiske i sjø");
		expect(html).not.toContain("nr.");
		expect(html).toContain('class="sjo-sone"');
		expect(html).toContain("https://example.no/&lt;x&gt;");
		expect(html).toContain("Fra det kilden sier om plassen.");
		expect(arterVedPlassen(p)).toEqual(["Sjøørret"]);
		// Karmøys plasser er som før
		expect(sjøInfoHtml({ id: "sjo-1", nr: 1, navn: "A", annet: "", adkomst: "" })).toContain("Sjøfiskeplass nr. 1 i kommunens tur- og fiskekart");
	});

	it("merker forslag uten kilde for fiske tydelig, og nevner ingen arter ved dem", () => {
		const forslag = filer.flatMap(([, plasser]) => plasser).filter((p) => p.forslag);
		expect(forslag.length).toBeGreaterThan(0);
		expect(filer.find(([kommune]) => kommune === "karmoy")[1].some((p) => p.forslag)).toBe(false);
		for (const p of forslag) {
			// Ingen kilde sier at det fiskes der, så teksten skal ikke gi inntrykk av kjente arter eller fredning
			expect(arterVedPlassen(p), p.navn).toEqual([]);
			const html = sjøInfoHtml(p);
			expect(html, p.navn).toContain("Forslag · ingen kilde for fiske");
			expect(html, p.navn).toContain("Ikke en bekreftet fiskeplass");
			expect(html, p.navn).toContain("som ikke sier noe om fiske");
			expect(html, p.navn).not.toContain("≈ Sjøfiskeplass");
		}
		expect(antallForslag([{ forslag: true }, {}, { forslag: false }])).toBe(1);
	});
});
