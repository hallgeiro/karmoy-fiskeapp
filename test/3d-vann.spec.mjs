// 3D leser vannene fra databasen på enheten og viser egne soner (gjennomgangen 2026-12-21, punkt F4).
import { describe, expect, it } from "vitest";
import { lastVann, medEgneSoner, statusTekst, vannSomGeojson } from "../public/3d-vann.js";

const KORT = { id: "s1", navn: "Aksnesvatnet", status: "fiskekort", lat: 59.38, lng: 5.35 };
const UKJENT = { id: "s2", navn: "Lilletjørn", status: "ukjent_grunneier", lat: 59.3, lng: 5.3 };
const FORBUD = { id: "s3", navn: "Drikkevatnet", status: "forbud_drikkevann", lat: 59.2, lng: 5.2 };

describe("vannene i 3D", () => {
	it("legger egen sone på vann uten status fra kommunen", () => {
		const vann = medEgneSoner([KORT, UKJENT], [{ vann_id: "s2", sone: "Avaldsnes", kilde: "Skilt ved vannet" }]);
		expect(vann[0]).toEqual(KORT);
		expect(vann[1].egen).toEqual({ sone: "Avaldsnes", kilde: "Skilt ved vannet" });
	});

	it("lar aldri en egen merking overstyre kommunens status", () => {
		const vann = medEgneSoner([KORT, FORBUD], [{ vann_id: "s1", sone: "Avaldsnes" }, { vann_id: "s3", sone: "Avaldsnes" }]);
		expect(vann.some((v) => v.egen)).toBe(false);
	});

	it("henter vann og egne soner fra databasen", async () => {
		const spurt = [];
		const query = async (sql) => {
			spurt.push(sql);
			return sql.includes("egne_soner") ? [{ vann_id: "s2", sone: "Øst-Karmøy", kilde: null }] : [KORT, UKJENT];
		};
		const vann = await lastVann(query);
		expect(vann.map((v) => v.id)).toEqual(["s1", "s2"]);
		expect(vann[1].egen.sone).toBe("Øst-Karmøy");
		expect(spurt.some((s) => s.includes("FROM ferskvann"))).toBe(true);
	});

	it("viser vannene selv om egne soner ikke kan leses", async () => {
		const query = async (sql) => (sql.includes("egne_soner") ? Promise.reject(new Error("ingen tabell")) : [KORT, UKJENT]);
		expect(await lastVann(query)).toEqual([KORT, UKJENT]);
	});

	it("feiler når vannene ikke kan leses, så 3D kan si fra", async () => {
		await expect(lastVann(async () => Promise.reject(new Error("ingen database")))).rejects.toThrow("ingen database");
	});

	it("sier tydelig at en egen merking ikke er kommunens", () => {
		const [egen] = medEgneSoner([UKJENT], [{ vann_id: "s2", sone: "Avaldsnes" }]);
		expect(statusTekst(egen)).toBe("Din egen merking: Avaldsnes – ikke bekreftet av kommunen");
		expect(statusTekst(UKJENT)).toContain("kontakt grunneier");
		expect(statusTekst(KORT)).toContain("fiskekort");
		expect(statusTekst({ sjø: true, nr: 12 })).toBe("Sjøfiskeplass nr. 12 – gratis fra land");
	});

	it("sier at et forslag og et tips ikke er en bekreftet sjøfiskeplass", () => {
		expect(statusTekst({ sjø: true, forslag: true })).toBe("Forslag – ingen kilde sier at det fiskes her");
		expect(statusTekst({ sjø: true, tips: true })).toBe("Tips fra en bruker – ikke bekreftet av en kilde");
	});

	it("gir hver prikk fyll og kant", () => {
		const geo = vannSomGeojson([KORT], () => "#111111", () => "#ffffff");
		expect(geo.features[0]).toEqual({ type: "Feature", geometry: { type: "Point", coordinates: [5.35, 59.38] }, properties: { id: "s1", navn: "Aksnesvatnet", farge: "#111111", kant: "#ffffff" } });
	});
});
