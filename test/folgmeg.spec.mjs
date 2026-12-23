import { describe, expect, it } from "vitest";
import { BORTE_MS, lagTurvakt } from "../public/folgmeg.js";
import { nærmestPåTur, visAvstand } from "../public/naermeg.js";
import { nødmelding, posisjonHtml, posisjonTall } from "../public/nodhjelp.js";

/** Rett østover ved 59,3° nord, og en egen bit lenger nord. */
const LINJER = [[[5.3, 59.3], [5.32, 59.3]], [[5.3, 59.31], [5.32, 59.31]]];

describe("nærmestPåTur", () => {
	it("finner punktet midt på et stykke, ikke bare hjørnene", () => {
		const n = nærmestPåTur(LINJER, { lng: 5.31, lat: 59.301 });
		expect(n.lng).toBeCloseTo(5.31, 6);
		expect(n.lat).toBeCloseTo(59.3, 6);
		expect(n.meter).toBeGreaterThan(105);
		expect(n.meter).toBeLessThan(117);
	});
	it("velger den nærmeste biten, og enden når du er forbi den", () => {
		expect(nærmestPåTur(LINJER, { lng: 5.31, lat: 59.3095 }).lat).toBeCloseTo(59.31, 6);
		expect(nærmestPåTur(LINJER, { lng: 5.33, lat: 59.3 }).lng).toBeCloseTo(5.32, 6);
	});
	it("gir null uten linjer", () => expect(nærmestPåTur([], { lng: 5, lat: 59 })).toBeNull());
});

describe("lagTurvakt", () => {
	const mål = (vakt, meter, sek, nøyaktighet = 10) => vakt.mål({ meter, nøyaktighet, tid: sek * 1000 });
	const borteSek = BORTE_MS / 1000;
	it("varsler én gang når du har vært på turen og er borte en stund", () => {
		const v = lagTurvakt();
		expect(mål(v, 10, 0)).toEqual({ tilstand: "på", varsle: false });
		expect(mål(v, 200, 1).varsle).toBe(false);
		expect(mål(v, 200, 2).varsle).toBe(false);
		expect(mål(v, 200, 1 + borteSek)).toEqual({ tilstand: "borte", varsle: true });
		expect(mål(v, 200, 60).varsle).toBe(false);
	});
	it("varsler på nytt etter at du har vært tilbake", () => {
		const v = lagTurvakt();
		for (const start of [0, 100]) {
			mål(v, 10, start);
			mål(v, 200, start + 1);
			mål(v, 200, start + 2);
			expect(mål(v, 200, start + 1 + borteSek).varsle).toBe(true);
		}
	});
	it("varsler ikke på vei til starten, eller for ett hopp i posisjonen", () => {
		const v = lagTurvakt();
		for (const s of [0, 10, 20, 30]) expect(mål(v, 900, s)).toEqual({ tilstand: "borte", varsle: false });
		mål(v, 10, 40);
		mål(v, 200, 41);
		expect(mål(v, 10, 80).tilstand).toBe("på");
	});
	it("tar hensyn til usikkerheten i posisjonen", () => {
		const v = lagTurvakt();
		expect(mål(v, 100, 0, 80).tilstand).toBe("på");
		expect(mål(v, 10, 1, 400).tilstand).toBe("usikker");
	});
});

describe("tekstene", () => {
	it("avstand i meter og kilometer", () => {
		expect(visAvstand(83)).toBe("80 m");
		expect(visAvstand(1234)).toBe("1,2 km");
	});
	const p = { lat: 59.282, lng: 5.307, nøyaktighet: 12.4, tid: Date.UTC(2026, 11, 23, 12) };
	it("posisjonen har komma når den vises og punktum når den sendes", () => {
		expect(posisjonTall(p)).toEqual({ nord: "59,28200", øst: "5,30700" });
		expect(nødmelding(p)).toContain("59.28200, 5.30700 (± 12 m");
		expect(nødmelding(p)).toContain("?q=59.28200,5.30700");
	});
	it("uten posisjon står grunnen, og ingen knapp for å sende", () => {
		expect(posisjonHtml(null)).toContain("Leter etter");
		expect(posisjonHtml(null, "Ikke tilgang")).not.toContain("data-nod-send");
	});
});
