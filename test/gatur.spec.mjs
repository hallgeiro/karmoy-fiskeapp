import { describe, expect, it } from "vitest";
import { KOST_GÅTUR } from "../public/gangvei.js";
import { gåturFraAdresse, gåturTekst, gåturTilAdresse, kuttAvstikker, lagGåtur } from "../public/gatur.js";

const A = { lng: 5.27, lat: 59.22, navn: "Punkt 1" };
const VANN = { lng: 5.25, lat: 59.2, navn: "Mjåvatnet", id: "s62084", vann: true };
const C = { lng: 5.23, lat: 59.19, navn: "Punkt 3" };

/** Falsk gangvei: rett linje med 2 km per etappe; den siste koordinaten er «vannkanten» for vann. */
function lag(over = {}) {
	const kall = [];
	const tur = lagGåtur({
		tegn: () => {},
		beregn: async (fra, til, valg) => {
			kall.push({ fra, til, valg });
			const slutt = valg.tilVann ? [til[0] + 0.001, til[1] + 0.001] : til;
			return { linje: [fra, slutt], km: 2 };
		},
		...over,
	});
	return { tur, kall };
}

describe("gåtur fra A til B", () => {
	it("regner en etappe per punkt, til vannkanten for vann og videre derfra", async () => {
		const { tur, kall } = lag();
		expect(await tur.leggTil(A)).toBe(false); // ikke startet
		tur.start();
		await tur.leggTil(A);
		await tur.leggTil(VANN);
		await tur.leggTil(C);
		expect(kall).toHaveLength(2);
		expect(kall[0].valg.tilVann).toBe(true);
		expect(KOST_GÅTUR.sti).toBeLessThan(KOST_GÅTUR.terreng);
		// Neste etappe starter ved vannkanten der forrige sluttet, ikke midt i vannet
		expect(kall[1].fra).toEqual([5.251, 59.201]);
		expect(tur.km).toBe(4);
		expect(gåturTekst(tur)).toBe("Ca. 4 km, ca. 1 t 10 min å gå");
		expect(tur.linje).toHaveLength(5);
	});

	it("flytter punktene inn på stien før gangveien regnes, og lar dem stå når ingen sti er nær", async () => {
		const { tur, kall } = lag();
		tur.start();
		await tur.leggTil({ ...A }, new Promise((klar) => setTimeout(() => klar({ lng: 5.2701, lat: 59.2201 }), 5)));
		await tur.leggTil({ ...C }, Promise.resolve(null));
		await tur.leggTil({ ...A, navn: "Punkt 3" }, Promise.reject(new Error("uten nett")));
		expect(tur.punkter[0]).toEqual({ ...A, lng: 5.2701, lat: 59.2201 });
		expect(kall[0].fra).toEqual([5.2701, 59.2201]);
		expect(kall[0].til).toEqual([C.lng, C.lat]);
		expect(kall[1].til).toEqual([A.lng, A.lat]);
	});

	it("angrer siste punkt og tåler at gangveien ikke finnes", async () => {
		const { tur } = lag({ beregn: async () => null });
		tur.start();
		await tur.leggTil(A);
		expect(gåturTekst(tur)).toBeNull();
		await tur.leggTil(C);
		expect(tur.etapper).toEqual([null]);
		expect(tur.linje).toEqual([[A.lng, A.lat], [C.lng, C.lat]]);
		tur.angre();
		expect(tur.punkter).toEqual([A]);
		expect(tur.etapper).toEqual([]);
	});

	it("lagrer punktene i adressen til 3D og leser dem tilbake", () => {
		const tekst = gåturTilAdresse([A, VANN, { ...C, id: "sjo-27" }]);
		expect(tekst).toBe("5.27000,59.22000~s62084~sjo-27");
		const finn = (id) => ({ s62084: { id, navn: "Mjåvatnet", lng: 5.24, lat: 59.19 }, "sjo-27": { id, navn: "Hemnesmoloen", lng: 5.1, lat: 59.3, sjø: true } })[id];
		const p = gåturFraAdresse(tekst + "~ukjent", finn);
		expect(p.map((x) => x.navn)).toEqual(["Punkt", "Mjåvatnet", "Hemnesmoloen"]);
		expect(p[1].vann).toBe(true);
		expect(p[2].vann).toBe(false);
	});
});

describe("avstikker ved et punkt underveis", () => {
	// 0,001° nord er ca. 111 m. Stien går rett nordover; punktet P ligger ca. 57 m øst for stien.
	const sti = (lat) => [5.2, lat];
	const P = [5.201, 59.202];
	const inn = { linje: [sti(59.2), sti(59.202), P], km: 0.28 };
	const ut = { linje: [P, sti(59.202), sti(59.204)], km: 0.28 };

	it("kutter stykket inn til punktet og ut igjen", () => {
		const [a, b] = kuttAvstikker(inn, ut);
		expect(a.linje.at(-1)).toEqual(b.linje[0]);
		// Møtepunktet ligger på stien, ikke ute ved punktet
		expect(Math.abs(a.linje.at(-1)[0] - 5.2)).toBeLessThan(0.0001);
		expect(a.km + b.km).toBeCloseTo(0.56 - 0.11, 1);
	});

	it("lar et vanlig hjørne og en tur som går videre være", () => {
		const videre = { linje: [P, [5.203, 59.202]], km: 0.11 };
		expect(kuttAvstikker(inn, videre)).toEqual([inn, videre]);
	});

	it("gåturen bruker kuttet for punkter underveis, men ikke for vann, og angre gir etappen tilbake", async () => {
		const tur = lagGåtur({
			tegn: () => {},
			beregn: async (fra, til) => (til[0] === P[0] ? { ...inn, linje: [fra, sti(59.202), P] } : { ...ut, linje: [fra, sti(59.202), til] }),
		});
		tur.start();
		await tur.leggTil({ lng: 5.2, lat: 59.2, navn: "Punkt 1" });
		await tur.leggTil({ lng: P[0], lat: P[1], navn: "Punkt 2" });
		expect(tur.km).toBeCloseTo(0.28, 2);
		await tur.leggTil({ lng: 5.2, lat: 59.204, navn: "Punkt 3" });
		expect(tur.km).toBeLessThan(0.5);
		tur.angre();
		expect(tur.km).toBeCloseTo(0.28, 2);
		expect(tur.linje.at(-1)).toEqual(P);
	});
});
