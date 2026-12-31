import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { antallForslag, artRegelKort, artReglerHtml, arterVedPlassen, minstemålHtml, sjøArterHtml, sjøInfoHtml, sjøMerkeHtml, underMinstemål } from "../public/sjofiske.js";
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
		expect(underMinstemål("Hvitting", 31)).toContain("(32 cm)");
		// Ikke minstemål for sei og makrell til eget bruk
		expect(underMinstemål("Sei", 10)).toBe("");
		expect(underMinstemål("Makrell", 10)).toBe("");
	});

	it("bruker minstemålet for lyr bare på fangster fra og med 1. januar 2027", () => {
		expect(underMinstemål("Lyr", 44, "2026-12-31T23:59")).toBe("");
		expect(underMinstemål("Lyr", 44, "2027-01-01T00:00")).toContain("Under minstemålet for lyr (45 cm)");
		expect(underMinstemål("Lyr", 45, "2027-01-01T00:00")).toBe("");
		const før = minstemålHtml(new Date(2026, 11, 31, 12));
		expect(før).toContain("Nytt fra");
		expect(før).toContain("Lyr 45 cm");
		expect(før).toContain("makrell, sei og lyr til eget bruk i dag");
		const etter = minstemålHtml(new Date(2027, 0, 1, 0, 5));
		expect(etter).not.toContain("Nytt fra");
		expect(etter).toContain("Torsk 40 cm, Lyr 45 cm");
		expect(etter).toContain("makrell og sei til eget bruk.");
	});

	it("sier at kveite er fredet, uansett lengde, og viser krabbemålet for Rogaland på Karmøy", () => {
		expect(underMinstemål("Kveite", 120)).toContain("fredet hele året");
		expect(underMinstemål("kveite", 0)).toContain("fredet");
		expect(minstemålHtml()).toContain("Krabbe 11 cm");
		expect(minstemålHtml()).not.toContain("Kveite 84");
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

describe("fangstregler ved artene på plassen", () => {
	const FØR = new Date(2026, 11, 31, 12);
	const ETTER = new Date(2027, 0, 1, 0, 5);
	const vis = (annet, egne = [], nå = ETTER) => sjøArterHtml({ id: "sjo-99", annet, adkomst: "" }, egne, [], nå);

	it("viser minstemålet for lyr, med dato fram til det gjelder", () => {
		expect(artRegelKort("Lyr", FØR)).toBe("Minst 45 cm fra 1. jan. 2027");
		expect(artRegelKort("Lyr", ETTER)).toBe("Minst 45 cm");
		expect(vis("Bra for lyr.", [], FØR)).toContain("nytt minstemål på 45 cm fra 1. jan. 2027.");
		expect(vis("Bra for lyr.")).toContain("<strong>Lyr:</strong> minst 45 cm.");
	});
	it("viser regelen for hver art, også dem du selv har fått", () => {
		const html = vis("Sei og torsk.", ["Sjøørret"]);
		expect(html).toContain("Minst 40 cm");
		expect(html).toContain("<strong>Sjøørret:</strong> minst 35 cm");
		expect(html).not.toContain("<strong>Lyr:");
	});
	it("sier at kveite er fredet når teksten nevner den, men ikke for stedsnavnet Kveitevik", () => {
		expect(vis("Her finnes både kveite og steinbit.")).toContain("<strong>Kveite er fredet</strong> hele året");
		expect(vis("Steinbit ved Kveitevik.")).not.toContain("fredet");
	});
	it("viser målene for flyndrene, og finner ikke på mål for arter uten kjent regel", () => {
		expect(artReglerHtml(["Flyndre"])).toContain("rødspette minst 29 cm, lomre minst 25 cm, sandflyndre minst 23 cm, skrubbe minst 20 cm");
		expect(artRegelKort("Ulke")).toBe("");
		expect(underMinstemål("Laks", 34)).toContain("(35 cm)");
	});
	it("viser ingenting ved arter uten minstemål", () => {
		expect(SJØ_ARTER.filter((art) => !artRegelKort(art))).toEqual(["Sei", "Makrell", "Steinbit", "Horngjel"]);
		expect(vis("Sei og makrell.")).not.toMatch(/art-regel/);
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
		expect(sjøMerkeHtml(p)).toContain("≈ Sjøfiskeplass · Vindafjord kommune: Fiske i sjø");
		expect(sjøMerkeHtml(p) + html).not.toContain("nr.");
		expect(html).toContain('class="sjo-sone"');
		expect(html).toContain("https://example.no/&lt;x&gt;");
		expect(html).toContain("Fra det kilden sier om plassen.");
		expect(arterVedPlassen(p)).toEqual(["Sjøørret"]);
		// Karmøys plasser er som før
		expect(sjøMerkeHtml({ id: "sjo-1", nr: 1, navn: "A", annet: "", adkomst: "" })).toContain("Sjøfiskeplass nr. 1 i kommunens tur- og fiskekart");
	});

	it("har fiskene først i Info-fanen, og sier fra når teksten ikke nevner noen art", () => {
		const p = { id: "sjo-1", nr: 1, navn: "A", annet: "Her er det lyr.", adkomst: "" };
		const html = sjøInfoHtml(p, { etterArter: "<p>TIDER</p>" });
		expect(html.trim().startsWith("<div data-sjo-arter>")).toBe(true);
		expect(html.indexOf("Lyr")).toBeLessThan(html.indexOf("TIDER"));
		expect(html).not.toContain("Arter ikke kjent");
		expect(sjøInfoHtml({ ...p, annet: "" })).toContain("Arter ikke kjent");
	});

	it("merker forslag uten kilde for fiske tydelig, og nevner ingen arter ved dem", () => {
		const forslag = filer.flatMap(([, plasser]) => plasser).filter((p) => p.forslag);
		expect(forslag.length).toBeGreaterThan(0);
		expect(filer.find(([kommune]) => kommune === "karmoy")[1].some((p) => p.forslag)).toBe(false);
		for (const p of forslag) {
			// Ingen kilde sier at det fiskes der, så teksten skal ikke gi inntrykk av kjente arter eller fredning
			expect(arterVedPlassen(p), p.navn).toEqual([]);
			const html = sjøInfoHtml(p);
			expect(sjøMerkeHtml(p), p.navn).toContain("Forslag · ingen kilde for fiske");
			expect(html, p.navn).toContain("Ikke en bekreftet fiskeplass");
			expect(html, p.navn).toContain("som ikke sier noe om fiske");
			expect(sjøMerkeHtml(p) + html, p.navn).not.toContain("≈ Sjøfiskeplass");
		}
		expect(antallForslag([{ forslag: true }, {}, { forslag: false }])).toBe(1);
	});
});
