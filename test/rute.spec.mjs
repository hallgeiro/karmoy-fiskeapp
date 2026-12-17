import { describe, expect, it } from "vitest";
import { avstandM, finnStrandkant, gangMinutter, heleLinja, innenforOmrådet, jevnePunkter, lesEsriRute, retning, ruteSomGeojson, ruteTekst } from "../public/rute.js";

// Forenklet Esri-svar (samme form som Route_World/solve med f=json og outSR=4326)
const SVAR = {
	routes: {
		features: [
			{
				attributes: { Total_Kilometers: 4.6433, Total_TravelTime: 7.3869 },
				geometry: { paths: [[[5.307, 59.282], [5.29, 59.275]], [[5.29, 59.275], [5.262194, 59.268249]]] },
			},
		],
	},
};
const BUADAL = { lng: 5.26718, lat: 59.24171 };
const KOPERVIK = { lng: 5.307, lat: 59.282 };

describe("rute", () => {
	it("avstand mellom to punkter er omtrent riktig", () => {
		// 0,01° nord på Karmøy er ca. 1,1 km
		expect(avstandM({ lng: 5.27, lat: 59.24 }, { lng: 5.27, lat: 59.25 })).toBeCloseTo(1113, -1);
	});

	it("kjenner igjen punkter innenfor og utenfor området", () => {
		expect(innenforOmrådet(BUADAL)).toBe(true);
		expect(innenforOmrådet({ lng: 10.75, lat: 59.91 })).toBe(false); // Oslo
	});

	it("leser veien og legger til det siste stykket i terrenget", () => {
		const r = lesEsriRute(SVAR, KOPERVIK, BUADAL);
		expect(r.første).toBeNull();
		expect(r.vei).toHaveLength(4);
		expect(r.km).toBeCloseTo(4.64, 2);
		expect(r.siste.til).toEqual([BUADAL.lng, BUADAL.lat]);
		expect(r.siste.km).toBeGreaterThan(2.9);
		expect(r.siste.km).toBeLessThan(3.1);
		expect(ruteTekst(r)).toMatch(/^Kjøring ca\. 7 min \(4,6 km\), så ca\. 3,0 km i terrenget til vannkanten \(rett linje, ikke sti\), ca\. 55 min å gå\.$/);
		const g = ruteSomGeojson(r);
		expect(g.features.map((f) => f.properties.type)).toEqual(["vei", "terreng"]);
		expect(heleLinja(r).at(-1)).toEqual([BUADAL.lng, BUADAL.lat]);
	});

	it("uten siste stykke når veien når fram til vannet", () => {
		const r = lesEsriRute(SVAR, KOPERVIK, { lng: 5.26222, lat: 59.26826 });
		expect(r.siste).toBeNull();
		expect(ruteTekst(r)).toBe("Kjøring ca. 7 min (4,6 km).");
		expect(ruteSomGeojson(r).features).toHaveLength(1);
	});

	it("gir feil med Esri sin melding", () => {
		expect(() => lesEsriRute({ error: { code: 498, message: "Invalid token." } }, KOPERVIK, BUADAL)).toThrow("Invalid token.");
		expect(() => lesEsriRute({ routes: { features: [] } }, KOPERVIK, BUADAL)).toThrow("Esri fant ingen rute");
	});

	it("tom rute fra Esri (start nærmere vannet enn noen vei) blir ett stykke i terrenget", () => {
		const fra = { lng: 5.26138, lat: 59.24841 };
		const r = lesEsriRute({ routes: { features: [{ attributes: { Total_Kilometers: 0, Total_TravelTime: 0 }, geometry: { paths: [] } }] } }, fra, BUADAL);
		expect(r.vei).toEqual([]);
		expect(r.siste.km).toBeGreaterThan(0.7);
		expect(r.siste.km).toBeLessThan(0.9);
		expect(ruteTekst(r)).toMatch(/^Ingen vei å kjøre herfra: ca\. 0,8 km i terrenget til vannkanten .*, ca\. 15 min å gå\.$/);
		expect(ruteSomGeojson(r).features.map((f) => f.properties.type)).toEqual(["terreng"]);
		expect(heleLinja(r)).toEqual([[fra.lng, fra.lat], [BUADAL.lng, BUADAL.lat]]);
	});

	it("startsted et stykke fra veien gir et første stykke i terrenget", () => {
		const fra = { lng: 5.31, lat: 59.29 }; // ca. 0,9 km nord for veiens start
		const r = lesEsriRute(SVAR, fra, BUADAL);
		expect(r.første.km).toBeGreaterThan(0.8);
		expect(ruteTekst(r)).toMatch(/^Ca\. 0,9 km til veien \(ca\. 20 min å gå\), kjøring ca\. 7 min/);
		expect(heleLinja(r)[0]).toEqual([fra.lng, fra.lat]);
	});

	it("gangtid etter DNTs 3,5 km/t, rundet opp til 5 min", () => {
		expect(gangMinutter(0.1)).toBe(5);
		expect(gangMinutter(1)).toBe(20); // 17,1 min
		expect(gangMinutter(2.8)).toBe(50); // 48 min
		expect(gangMinutter(3.5)).toBe(60);
		expect(gangMinutter(5)).toBe(90); // 85,7 min
	});

	it("retning gir kompassgrader", () => {
		expect(retning([5.27, 59.24], [5.27, 59.25])).toBeCloseTo(0, 5); // nord
		expect(retning([5.27, 59.24], [5.28, 59.24])).toBeCloseTo(90, 5); // øst
		expect(retning([5.27, 59.24], [5.27, 59.23])).toBeCloseTo(180, 5); // sør
	});

	it("jevne punkter har lik avstand og tar med endene", () => {
		const linje = [[5.27, 59.24], [5.27, 59.25], [5.29, 59.25]]; // ca. 1,1 km nord, så ca. 1,1 km øst
		const p = jevnePunkter(linje, 100);
		expect(p[0]).toEqual(linje[0]);
		expect(p.at(-1)).toEqual(linje.at(-1));
		for (let i = 1; i < p.length - 1; i++) {
			const d = avstandM({ lng: p[i - 1][0], lat: p[i - 1][1] }, { lng: p[i][0], lat: p[i][1] });
			// Rett linje gir 100 m; i hjørnet blir luftlinjen litt kortere
			expect(d).toBeLessThanOrEqual(100.5);
			expect(d).toBeGreaterThan(60);
		}
		expect(p.length).toBeGreaterThan(20);
		expect(p.length).toBeLessThan(26);
	});

	it("strandkanten finnes baklengs fra vannets punkt, forbi et annet vann på veien", async () => {
		// Langs en nord–sør-linje: vann sør for 59.240 (målvannet) og et annet vann ved 59.247–59.248
		const erVann = async ([, lat]) => lat < 59.24 || (lat > 59.247 && lat < 59.248);
		const kant = await finnStrandkant([5.27, 59.25], [5.27, 59.235], erVann, 10);
		expect(kant[1]).toBeGreaterThanOrEqual(59.24);
		expect(kant[1]).toBeLessThan(59.2402);
	});

	it("uten vann ved punktet eller uten kart blir målet stående", async () => {
		const mål = [5.27, 59.235];
		expect(await finnStrandkant([5.27, 59.25], mål, async () => false)).toEqual(mål);
		expect(await finnStrandkant([5.27, 59.25], mål, async () => null)).toEqual(mål);
	});
});
