// Listene i public/lister.js skal stå bare der. Testen feiler når noen av dem skrives inn en gang
// til i appen, på godkjenningssiden eller i serveren (gjennomgangen 2026-12-21, punkt B7).
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { FERSKVANNSARTER, LOVLIGE_ARTER, RETTINGSFELT, SJØ_ARTER, VARSELTYPER } from "../public/lister.js";
import { silhuettNøkkel } from "../public/arter.js";

const mappe = (sti) => new URL(sti, import.meta.url);
/** Alle egne .js-filer i appen og serveren, uten lister.js selv. */
const KODEFILER = [
	...readdirSync(mappe("../public/")).filter((f) => f.endsWith(".js") && f !== "lister.js").map((f) => `../public/${f}`),
	...readdirSync(mappe("../worker/")).filter((f) => f.endsWith(".js")).map((f) => `../worker/${f}`),
];
/** Navnene som bare skal defineres i lister.js. */
const LISTENAVN = ["FERSKVANNSARTER", "SJØ_ARTER", "LOVLIGE_ARTER", "VARSELTYPER", "RETTINGSFELT"];

describe("felles lister (public/lister.js)", () => {
	it("ingen annen fil definerer listene på nytt", () => {
		const funnet = [];
		for (const fil of KODEFILER) {
			const kode = readFileSync(mappe(fil), "utf8");
			for (const navn of LISTENAVN) if (new RegExp(`(const|let|var)\\s+${navn}\\s*=`).test(kode)) funnet.push(`${fil}: ${navn}`);
		}
		expect(funnet).toEqual([]);
	});
	it("tekstene til varsler og rettingsfelt står bare i lister.js", () => {
		const tekster = [...Object.values(VARSELTYPER).map((v) => v.navn), RETTINGSFELT.adkomst, RETTINGSFELT.sone];
		const funnet = [];
		for (const fil of KODEFILER) {
			const kode = readFileSync(mappe(fil), "utf8");
			for (const t of tekster) if (kode.includes(`"${t}"`)) funnet.push(`${fil}: ${t}`);
		}
		expect(funnet).toEqual([]);
	});
	it("artene som kan deles, er artene loggskjemaet foreslår, hver én gang", () => {
		expect([...LOVLIGE_ARTER].sort()).toEqual([...new Set([...FERSKVANNSARTER, ...SJØ_ARTER])].sort());
		expect(new Set(LOVLIGE_ARTER).size).toBe(LOVLIGE_ARTER.length);
	});
	it("hver art har sin egen tegning", () => {
		expect(LOVLIGE_ARTER.filter((a) => silhuettNøkkel(a) === "fisk")).toEqual([]);
	});
	it("hvert varsel har navn, ikon og varighet", () => {
		for (const v of Object.values(VARSELTYPER)) {
			expect(v.navn).toBeTruthy();
			expect(v.ikon).toBeTruthy();
			expect(v.dager).toBeGreaterThan(0);
		}
	});
});
