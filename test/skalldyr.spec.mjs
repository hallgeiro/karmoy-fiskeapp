// Krabbe og hummer: forenklingen og artslesingen i hent-skalldyr.mjs, tekstene i kartet, og at datafila har
// fredningsområdene og sier fra når et felt overlapper et av dem.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { arterIFelt, forenkle, iRing, overlapper, tilRinger } from "../scripts/hent-skalldyr.mjs";

const { KARMSUNDET_GRENSER, artTekst, feltHtml, feltIKommunen, fredetHtml, krabbeMinstemål, sesongTekst, skalldyrReglerHtml } = await import("../public/skalldyr.js");
const data = JSON.parse(readFileSync(new URL("../public/data/skalldyr.json", import.meta.url), "utf8"));

describe("hent-skalldyr", () => {
	it("forenkler en linje uten å flytte hjørner, og beholder en lukket ring", () => {
		const ring = [[5, 59], [5.01, 59.00001], [5.02, 59], [5.02, 59.01], [5, 59]];
		expect(forenkle(ring, 5)).toEqual([[5, 59], [5.02, 59], [5.02, 59.01], [5, 59]]);
		expect(tilRinger({ type: "Polygon", coordinates: [ring] }, 5)[0][0][1]).toEqual([59, 5.02]);
	});
	it("tar med krabbe og hummer, ikke de andre artene", () => {
		expect(arterIFelt({ fiskeart_1: "1032 SEI", fiskeart_2: "2542 HUMMER", fra_2: "OKT", til_2: "NOV", fiskeart_3: "2532 KRABBE TASKE", fra_3: " " })).toEqual([
			{ art: "Hummer", fra: "OKT", til: "NOV" },
			{ art: "Krabbe", fra: null, til: null },
		]);
	});
	it("finner overlapp mellom to områder", () => {
		const boks = (lat, lng) => [[[[lat, lng], [lat + 1, lng], [lat + 1, lng + 1], [lat, lng + 1], [lat, lng]]]];
		expect(iRing([0.5, 0.5], boks(0, 0)[0][0])).toBe(true);
		expect(overlapper(boks(0, 0), boks(0.5, 0.5))).toBe(true);
		expect(overlapper(boks(0, 0), boks(3, 3))).toBe(false);
	});
});

describe("tekstene", () => {
	const felt = { navn: "<Test>", arter: [{ art: "Hummer", fra: "OKT", til: "NOV" }, { art: "Krabbe", fra: "JAN", til: "DES" }], kommuner: ["1151"], registrert: "2009-02-20", oppdatert: null, fredet: ["Helganes"], opphav: "Utsira fiskarlag" };
	it("viser arter, minstemål for fylket, året og fredningen", () => {
		const html = feltHtml(felt);
		expect(artTekst(felt)).toBe("Krabbe og hummer");
		expect(html).toContain("&lt;Test&gt;");
		expect(html).toContain("fiskerne oppgir hele året");
		expect(html).toContain("Minstemål 11 cm");
		expect(html).toContain("Utsira fiskarlag, 2009");
		expect(html).toContain("fredet for hummer</strong> (Helganes)");
	});
	it("har begge minstemålene når feltet går over fylkesgrensa", () => {
		expect(krabbeMinstemål(["4612"])).toBe("13 cm");
		expect(krabbeMinstemål(["1160", "4612"])).toBe("11 cm i Rogaland og 13 cm i Vestland");
	});
	it("gjetter ikke på sesongen", () => {
		expect(sesongTekst({ fra: null, til: null })).toBe("");
		expect(sesongTekst({ fra: "JUL", til: "DES" })).toBe("juli–desember");
	});
	it("sier at teiner er forbudt i fredningsområdene, og advarer mot krabbe fra Karmsundet", () => {
		expect(fredetHtml(data.fredet[0])).toContain("Ikke sett teiner, ruser eller garn her");
		expect(skalldyrReglerHtml()).toContain("Ikke spis krabbe eller skjell fra Karmsundet");
	});
});

describe("skalldyr.json", async () => {
	const våre = await Promise.all(KOMMUNER.filter((k) => k.klar).map(async ({ id }) => (await import(`../public/kommuner/${id}.js`)).KOMMUNENR));
	it("har bare felt i kommunene i appen, og hvert felt har krabbe eller hummer", () => {
		expect(data.felt.length).toBeGreaterThan(0);
		for (const f of data.felt) {
			expect(f.kommuner.some((k) => våre.includes(k)), f.navn).toBe(true);
			expect(f.arter.length, f.navn).toBeGreaterThan(0);
			expect(krabbeMinstemål(f.kommuner), f.navn).toBeTruthy();
		}
		expect(feltIKommunen(data, "1151")).toBe(1);
	});
	it("holder lokale tips sør for Mattilsynets grense i Karmsundet, unna hummerfredningen, og merker dem", () => {
		const lokale = data.felt.filter((f) => f.lokalt);
		const [[latV, lngV], [latØ, lngØ]] = KARMSUNDET_GRENSER[1].linje;
		expect(lokale.map((f) => f.id)).toEqual(["tips-karmsundet-sor"]);
		for (const [lat, lng] of lokale[0].områder[0][0]) expect(lat).toBeLessThan(latV + ((lng - lngV) / (lngØ - lngV)) * (latØ - latV));
		expect(lokale[0].fredet).toBeUndefined();
		expect(feltHtml(lokale[0])).toContain("Lokalt tips");
		expect(feltHtml(lokale[0])).toContain("Ikke spis krabbe eller skjell fra Karmsundet");
		expect(feltIKommunen(data, "1149")).toBe(0);
	});
	it("har fredningsområdene i kommunene, og hvert felt som overlapper et av dem, sier det", () => {
		const navn = data.fredet.map((o) => o.navn);
		for (const n of ["Jarsteinen", "Ferkingstadøyane", "Nordre Karmsundet", "Helganes", "Lausingen", "Bermesholmen til Skarvaneset"]) expect(navn).toContain(n);
		for (const o of data.fredet) {
			expect(o.regel, o.navn).toContain("forbudt å fiske med andre redskaper enn håndsnøre, fiskestang, juksa, dorg eller snurpenot");
			expect(o.forskrift, o.navn).toMatch(/^https:\/\/www\.fiskeridir\.no\//);
		}
		for (const f of data.felt) expect(f.fredet ?? [], f.navn).toEqual(data.fredet.filter((o) => overlapper(f.områder, o.områder)).map((o) => o.navn).sort((a, b) => a.localeCompare(b, "nb")));
	});
});
