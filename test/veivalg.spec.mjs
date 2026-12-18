import { describe, expect, it } from "vitest";
import { lagVeivalg } from "../public/veivalg.js";

const KOPERVIK = { lng: 5.307, lat: 59.282 };
const VANN = { id: "s1", navn: "Testvatnet", lng: 5.25, lat: 59.25 };
const VALG = [{ navn: "vest" }, { navn: "nord" }, { navn: "sør" }];

/** Veivalg med falske tjenester; `logg` samler meldinger og hva som ble tegnet eller skjult. */
function lag(over = {}) {
	const logg = { meldinger: [], tegnet: [], skjult: 0, lagret: null, førStart: null };
	const vei = lagVeivalg({
		melding: (t) => logg.meldinger.push(t),
		tegn: () => logg.tegnet.push(vei.rute.navn),
		skjul: () => logg.skjult++,
		førStartvalg: (v) => (logg.førStart = v),
		hent: async () => VALG,
		posisjon: async () => KOPERVIK,
		lesSted: () => KOPERVIK,
		lagreSted: (s) => (logg.lagret = s),
		nett: () => true,
		...over,
	});
	return { vei, logg };
}

describe("veivalg (felles for kartet og 3D)", () => {
	it("henter rutevalgene, viser ønsket nummer og blar med «Annen rute»", async () => {
		const { vei, logg } = lag();
		expect(await vei.vis(KOPERVIK, VANN, 1)).toBe(true);
		expect(vei.rute.navn).toBe("nord");
		expect(vei.fra).toBe(KOPERVIK);
		expect(vei.vann).toBe(VANN);
		vei.annen();
		vei.annen();
		expect(logg.tegnet).toEqual(["nord", "sør", "vest"]);
		expect(logg.meldinger.at(-1)).toBe("");
		// Et nummer som ikke finnes, gir den raskeste
		await vei.vis(KOPERVIK, VANN, 7);
		expect(vei.nr).toBe(0);
	});

	it("sier fra når startstedet er langt unna eller Esri feiler, og skjuler veien", async () => {
		const { vei, logg } = lag({ hent: async () => Promise.reject(new Error("Esri nede")) });
		expect(await vei.vis({ lng: 10.7, lat: 59.9 }, VANN)).toBe(false);
		expect(logg.meldinger.at(-1)).toContain("for langt fra Karmøy");
		expect(await vei.vis(KOPERVIK, VANN)).toBe(false);
		expect(logg.meldinger.at(-1)).toBe("Fant ikke veien: Esri nede");
		expect(vei.rute).toBeNull();
		vei.skjul();
		expect(logg.skjult).toBe(1);
	});

	it("«Velg sted i kartet»: neste trykk er startstedet, og det huskes", async () => {
		const { vei, logg } = lag();
		await vei.fraKilde("kart", VANN);
		expect(logg.førStart).toBe(VANN);
		expect(logg.meldinger.at(-1)).toBe("Trykk i kartet der du starter.");
		expect(vei.trykk({ lng: 5.29, lat: 59.27 })).toBe(true);
		expect(logg.lagret).toEqual({ lng: 5.29, lat: 59.27 });
		// Uten påbegynt startvalg brukes ikke trykket
		expect(vei.trykk({ lng: 5.29, lat: 59.27 })).toBe(false);
	});

	it("«Fra min posisjon» og «Fra sist valgte sted», og melding uten nett", async () => {
		const { vei } = lag();
		await vei.fraKilde("posisjon", VANN);
		expect(vei.rute.navn).toBe("vest");
		await vei.fraKilde("sist", VANN);
		expect(vei.fra).toBe(KOPERVIK);
		const uten = lag({ nett: () => false });
		await uten.vei.fraKilde("posisjon", VANN);
		expect(uten.logg.meldinger.at(-1)).toContain("Prøv igjen når du har dekning");
		expect(uten.vei.rute).toBeNull();
	});
});
