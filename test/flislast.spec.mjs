import { describe, expect, it } from "vitest";
import { fartFor, fliserLangs, flisFor, lagFlisKø, lagFlisminne, sonerFor, sonerNær } from "../public/flislast.js";

const nøkler = (fliser) => fliser.map((f) => `${f.z}/${f.x}/${f.y}`);

describe("flisFor", () => {
	it("gir flisa som inneholder punktet", () => {
		// Kalstø (sjøfiskeplass nr. 52) på nivå 17, regnet ut for hånd fra XYZ-formelen
		expect(flisFor(5.188204, 59.337247, 17)).toEqual({ x: 67424, y: 38541 });
		expect(flisFor(0, 0, 1)).toEqual({ x: 1, y: 1 });
	});

	it("holder seg innenfor kartet ved polene og datolinja", () => {
		expect(flisFor(180, 89.9, 2)).toEqual({ x: 3, y: 0 });
		expect(flisFor(-180, -89.9, 2)).toEqual({ x: 0, y: 3 });
	});
});

describe("sonerNær", () => {
	const soner = [
		{ z: 15, fra: -200, til: 1700, side0: 270, sideBred: 950 },
		{ z: 17, fra: -1000, til: -300, side0: 120, sideBred: 270 },
	];
	it("gir de samme sonene uendret når kameraet ikke er nærmere", () => {
		expect(sonerNær(soner, 0, 18)).toEqual(soner);
	});
	it("ett nivå nærmere: ett flisnivå finere og halve avstander, men aldri finere enn kilden har", () => {
		expect(sonerNær(soner, 1, 18)).toEqual([
			{ z: 16, fra: -100, til: 850, side0: 135, sideBred: 475 },
			{ z: 18, fra: -500, til: -150, side0: 60, sideBred: 135 },
		]);
		expect(sonerNær(soner, 1, 15).map((s) => s.z)).toEqual([15, 15]);
	});
});

describe("sonerFor", () => {
	it("gjør sonene bredere på bred skjerm", () => {
		const soner = [{ z: 16, fra: -100, til: 200, side0: 100, sideBred: 500 }];
		expect(sonerFor(soner, 0.5)).toEqual([{ z: 16, fra: -100, til: 200, side: 350 }]);
		expect(sonerFor(soner, 1.6)[0].side).toBe(900);
	});
});

describe("fliserLangs", () => {
	const SONER = [
		{ z: 14, fra: 1000, til: 3000, side: 1300 },
		{ z: 16, fra: -500, til: 500, side: 400 },
	];
	// Rett nordover fra Kopervik, 150 m mellom punktene
	const punkter = Array.from({ length: 20 }, (_, i) => [5.3, 59.28 + i * 0.00135]);
	const kurs = punkter.map(() => 0);

	it("tar med flisa under punktet og flisene foran, hver flis én gang", () => {
		const fliser = fliserLangs(punkter, kurs, SONER);
		const alle = nøkler(fliser);
		expect(new Set(alle).size).toBe(alle.length);
		const { x, y } = flisFor(5.3, 59.28, 16);
		expect(alle).toContain(`16/${x}/${y}`);
		// 2 km foran første punkt på det grove nivået
		const fjern = flisFor(5.3, 59.298, 14);
		expect(fliser.find((f) => f.z === 14 && f.x === fjern.x && f.y === fjern.y).steg).toBe(0);
	});

	it("merker hver flis med det første steget som trenger den, i stigende rekkefølge", () => {
		const fliser = fliserLangs(punkter, kurs, SONER);
		const steg = fliser.map((f) => f.steg);
		expect(steg).toEqual([...steg].sort((a, b) => a - b));
		// Flisa under siste punkt trengs ikke ved starten (2,5 km unna, fint nivå)
		const sist = flisFor(...punkter.at(-1), 16);
		expect(fliser.find((f) => f.z === 16 && f.x === sist.x && f.y === sist.y).steg).toBeGreaterThan(10);
	});

	it("tar bare med veien fra og med steget kameraet begynner på («Fortsett»)", () => {
		const hele = fliserLangs(punkter, kurs, SONER);
		const resten = fliserLangs(punkter, kurs, SONER, 12);
		expect(resten.length).toBeLessThan(hele.length);
		expect(Math.min(...resten.map((f) => f.steg))).toBe(12);
		// Flisa under første punkt ligger 1,8 km bak kameraet og hentes ikke
		const første = flisFor(...punkter[0], 16);
		expect(nøkler(resten)).not.toContain(`16/${første.x}/${første.y}`);
		// Flisa under punktet kameraet står ved, er med, selv om et tidligere steg trengte den først
		const her = flisFor(...punkter[12], 16);
		expect(resten.find((f) => f.z === 16 && f.x === her.x && f.y === her.y).steg).toBe(12);
	});

	it("følger kameraets retning: mot øst ligger flisene foran i øst", () => {
		const østover = fliserLangs([[5.3, 59.28]], [90], [{ z: 16, fra: 0, til: 900, side: 50 }]);
		const start = flisFor(5.3, 59.28, 16);
		expect(Math.max(...østover.map((f) => f.x))).toBeGreaterThan(start.x + 1);
		expect(østover.every((f) => Math.abs(f.y - start.y) <= 1)).toBe(true);
	});
});

describe("lagFlisminne", () => {
	it("henter hver flis bare én gang", async () => {
		let kall = 0;
		const minne = lagFlisminne(async (z, x, y) => `${z}/${x}/${y}:${++kall}`, 10);
		expect(await minne.hent(1, 2, 3)).toBe("1/2/3:1");
		expect(await minne.hent(1, 2, 3)).toBe("1/2/3:1");
		expect(kall).toBe(1);
	});

	it("glemmer den som er lengst siden brukt når det blir for mange", async () => {
		let kall = 0;
		const minne = lagFlisminne(async () => ++kall, 2);
		await minne.hent(1, 0, 0);
		await minne.hent(1, 0, 1);
		await minne.hent(1, 0, 0); // brukt sist
		await minne.hent(1, 1, 1); // 1/0/1 glemmes
		expect(await minne.hent(1, 0, 0)).toBe(1);
		expect(await minne.hent(1, 0, 1)).toBe(4);
	});

	it("prøver på nytt etter en feil", async () => {
		let kall = 0;
		const minne = lagFlisminne(async () => {
			if (++kall === 1) throw new Error("nett");
			return "ok";
		}, 10);
		await expect(minne.hent(1, 0, 0)).rejects.toThrow("nett");
		expect(await minne.hent(1, 0, 0)).toBe("ok");
	});
});

describe("lagFlisKø", () => {
	const fliser = [0, 0, 1, 2, 2, 5].map((steg, i) => ({ z: 16, x: i, y: 0, steg }));
	const vent = () => new Promise((ferdig) => setTimeout(ferdig, 0));

	it("henter ikke lenger fram enn grensen, og sier hvor langt alt er klart", async () => {
		const hentet = [];
		const kø = lagFlisKø(fliser, async (f) => hentet.push(f.x), 2);
		expect(kø.klarTil()).toBe(-1);
		kø.fram(1);
		await vent();
		await vent();
		expect(hentet).toEqual([0, 1, 2]);
		expect(kø.klarTil()).toBe(1);
		kø.fram(9);
		await vent();
		await vent();
		expect(hentet).toHaveLength(6);
		expect(kø.klarTil()).toBe(Infinity);
	});

	it("regner ikke et steg som klart mens en flis for det hentes", async () => {
		const løs = [];
		const kø = lagFlisKø(fliser, () => new Promise((ferdig) => løs.push(ferdig)), 3);
		kø.fram(9);
		await vent();
		expect(løs).toHaveLength(3);
		expect(kø.klarTil()).toBe(-1);
		løs[0]();
		løs[1]();
		await vent();
		expect(kø.klarTil()).toBe(0); // flisa for steg 1 hentes ennå
	});

	it("henter høyst så mange fliser foran kameraet som minnet rekker å holde på", async () => {
		const hentet = [];
		const kø = lagFlisKø(fliser, async (f) => hentet.push(f.x), 4, 3);
		kø.fram(9, -1);
		await vent();
		await vent();
		expect(hentet).toEqual([0, 1, 2]);
		// Kameraet er kommet til steg 1: de tre første flisene er brukt, og tre nye kan hentes
		kø.fram(9, 1);
		await vent();
		await vent();
		expect(hentet).toEqual([0, 1, 2, 3, 4, 5]);
	});

	it("går videre etter en feil og stopper når den blir bedt om det", async () => {
		const hentet = [];
		const kø = lagFlisKø(fliser, async (f) => {
			if (f.x === 0) throw new Error("nett");
			hentet.push(f.x);
		}, 1);
		kø.fram(0);
		await vent();
		await vent();
		expect(hentet).toEqual([1]);
		kø.stopp();
		kø.fram(9);
		await vent();
		expect(hentet).toEqual([1]);
	});
});

describe("fartFor", () => {
	it("gir full fart med nok kartbilder foran, og sakker ellers ned til minstefarten", () => {
		expect(fartFor(10, 4, 0.1)).toBe(1);
		expect(fartFor(Infinity, 4, 0.1)).toBe(1);
		expect(fartFor(2, 4, 0.1)).toBe(0.5);
		expect(fartFor(0, 4, 0.1)).toBe(0.1);
		expect(fartFor(-3, 4, 0.1)).toBe(0.1);
	});
});
