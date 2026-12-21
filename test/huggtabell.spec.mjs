import { describe, expect, it } from "vitest";
import { besteNå, besteVinduer, byggDag, byggUke, godeTider, KALDT_BÅND_MIN, retningNavn, trykkForDag, trykkPerioder, vindPerioder, værSnitt } from "../public/huggtabell.js";

const TIME = 3600000;
const MIN = 60000;
const OSLO = { tidssone: "Europe/Oslo", breddegrad: 59.27, lengdegrad: 5.28 };
const MIDNATT = Date.UTC(2026, 10, 23, 23); // 24.11.2026 00:00 lokal tid
const timer = (fraTime, tilTime) => Array.from({ length: tilTime - fraTime }, (_, i) => MIDNATT + (fraTime + i) * TIME);
const klokke = (ms) => new Date(ms + TIME).toISOString().slice(11, 16); // lokal tid (UTC+1)

/** Trykkserie som er stabil, faller 7 hPa kl. 11–22 og er stabil igjen. */
const serie = (tider, f) => tider.map((t) => f((t - MIDNATT) / TIME));

describe("trykkPerioder", () => {
	const tider = timer(-24, 168);
	const faller = serie(tider, (h) => (h < 11 ? 1010 : h <= 22 ? 1010 - (7 * (h - 11)) / 11 : 1003));

	it("finner fallet og gir start, slutt og total endring", () => {
		const [p, ...rest] = trykkPerioder(tider, faller);
		expect(rest).toHaveLength(0);
		expect(p.retning).toBe("faller");
		expect(klokke(p.fra)).toBe("11:00");
		expect(klokke(p.til)).toBe("22:00");
		expect(p.endring).toBeCloseTo(-7, 5);
	});

	it("stabilt trykk gir ingen perioder", () => {
		expect(trykkPerioder(tider, tider.map(() => 1012))).toEqual([]);
	});

	it("grensen er 1 hPa på 3 timer", () => {
		const sakte = (perTime) => tider.map((_, i) => 1010 - perTime * i);
		expect(trykkPerioder(tider, sakte(0.3))).toEqual([]); // 0,9 hPa på 3 t
		expect(trykkPerioder(tider, sakte(1 / 3 + 0.001))).toHaveLength(1);
	});

	it("skiller fall og stigning, og tåler manglende verdier", () => {
		const v = serie(tider, (h) => (h < 0 ? 1000 : h < 10 ? 1000 + h : 1010 - (h - 10) * 1.5 > 1000 ? 1010 - (h - 10) * 1.5 : 1000));
		const ps = trykkPerioder(tider, v);
		expect(ps.map((p) => p.retning)).toEqual(["stiger", "faller"]);
		const hull = faller.map((x, i) => (i % 17 === 0 ? null : x));
		expect(() => trykkPerioder(tider, hull)).not.toThrow();
	});

	it("klipper en periode over midnatt til døgnet", () => {
		// Faller 20:00 → 06:00 neste døgn (−6 hPa), 0,6 hPa/t
		const v = serie(tider, (h) => (h < 20 ? 1010 : h <= 30 ? 1010 - 0.6 * (h - 20) : 1004));
		const alle = trykkPerioder(tider, v);
		const dag1 = trykkForDag(alle, tider, v, MIDNATT, MIDNATT + 24 * TIME);
		const dag2 = trykkForDag(alle, tider, v, MIDNATT + 24 * TIME, MIDNATT + 48 * TIME);
		expect(klokke(dag1[0].fra)).toBe("20:00");
		expect(klokke(dag1[0].til)).toBe("00:00");
		expect(dag1[0].endring).toBeCloseTo(-2.4, 1);
		expect(klokke(dag2[0].fra)).toBe("00:00");
		expect(klokke(dag2[0].til)).toBe("06:00");
		expect(dag2[0].endring).toBeCloseTo(-3.6, 1);
	});
});

describe("byggDag", () => {
	const tider = timer(-24, 168);
	const varsel = (temp) => ({ tider, trykk: serie(tider, (h) => (h < 11 ? 1010 : h <= 22 ? 1010 - (7 * (h - 11)) / 11 : 1003)), temp: tider.map(() => temp) });

	it("grålysning og skumring følger reglene rundt sol opp og ned", () => {
		const d = byggDag({ ...OSLO, dato: "2026-11-24", varsel: null });
		expect(d.gråLys.fra).toBe(d.sol.opp - 45 * MIN);
		expect(d.gråLys.til).toBe(d.sol.opp + 65 * MIN);
		expect(d.skumring.fra).toBe(d.sol.ned - 65 * MIN);
		expect(d.skumring.til).toBe(d.sol.ned + 45 * MIN);
		expect(klokke(d.sol.opp)).toBe("08:52");
	});

	it("månens hovedperioder er to timer og biperiodene en time", () => {
		const d = byggDag({ ...OSLO, dato: "2026-11-24", varsel: null });
		expect(d.måne.hoved.length + d.måne.bi.length).toBeGreaterThan(0);
		for (const p of d.måne.hoved) expect(p.til - p.fra).toBe(120 * MIN);
		for (const p of d.måne.bi) expect(p.til - p.fra).toBe(60 * MIN);
		expect(d.måne.lyst).toBeGreaterThan(0.99);
	});

	it("uten vær: ingen trykk og ingen kaldt-råd", () => {
		const d = byggDag({ ...OSLO, dato: "2026-11-24", varsel: null });
		expect(d.trykk).toBeNull();
		expect(d.kaldt).toBe(false);
	});

	it("døgn utenfor varselets tidsrom får ingen trykkopplysninger (ikke «stabilt»)", () => {
		const d = byggDag({ ...OSLO, dato: "2026-12-30", varsel: varsel(3) });
		expect(d.trykk).toBeNull();
		expect(d.temp).toBeNull();
	});

	it("kaldt vær gir midt-på-dagen-bånd, mildt vær gjør ikke", () => {
		const kald = byggDag({ ...OSLO, dato: "2026-11-24", varsel: varsel(3) });
		expect(kald.kaldt).toBe(true);
		expect(kald.kaldtBånd.fra - kald.start).toBe(KALDT_BÅND_MIN.fra * MIN);
		expect(kald.kaldtBånd.til - kald.start).toBe(KALDT_BÅND_MIN.til * MIN);
		expect(byggDag({ ...OSLO, dato: "2026-11-24", varsel: varsel(9) }).kaldt).toBe(false);
	});

	it("trykkfall kommer med i dagen", () => {
		const d = byggDag({ ...OSLO, dato: "2026-11-24", varsel: varsel(3) });
		expect(d.trykk).toHaveLength(1);
		expect(d.trykk[0].retning).toBe("faller");
		expect(d.trykk[0].endring).toBeCloseTo(-7, 5);
	});

	it("midnattssol og mørketid gir ingen grålysning eller skumring", () => {
		const sommer = byggDag({ tidssone: "Europe/Oslo", breddegrad: 69.65, lengdegrad: 18.96, dato: "2026-06-21", varsel: null });
		expect(sommer.tilstand).toBe("midnattssol");
		expect(sommer.gråLys).toBeNull();
		expect(sommer.skumring).toBeNull();
		const vinter = byggDag({ tidssone: "Europe/Oslo", breddegrad: 69.65, lengdegrad: 18.96, dato: "2026-12-21", varsel: null });
		expect(vinter.tilstand).toBe("mørketid");
	});

	it("byggUke gir det antallet sammenhengende døgn man ber om", () => {
		const uke = byggUke({ ...OSLO, varsel: null }, "2026-11-24", 3);
		expect(uke.map((d) => d.dato)).toEqual(["2026-11-24", "2026-11-25", "2026-11-26"]);
		for (let i = 1; i < 3; i++) expect(uke[i].start).toBe(uke[i - 1].slutt);
	});
});

describe("vind og skydekke", () => {
	const tider = timer(0, 24);
	// Stille til kl. 8, lett vind (5 m/s) 8–14, kraftig vind (12 m/s) 14–17, 9 m/s resten
	const vind = serie(tider, (h) => (h < 8 ? 1 : h < 14 ? 5 : h < 17 ? 12 : 9));

	it("retningNavn gir kompassretning for grader", () => {
		expect(retningNavn(0)).toBe("N");
		expect(retningNavn(225)).toBe("SV");
		expect(retningNavn(359)).toBe("N");
		expect(retningNavn(-90)).toBe("V");
	});

	it("vindPerioder skiller gunstig og kraftig vind og lar mellomområdet stå tomt", () => {
		const { gunstige, kraftige } = vindPerioder(tider, vind, tider[0], tider[23] + TIME);
		expect(gunstige.map((p) => [klokke(p.fra), klokke(p.til)])).toEqual([["08:00", "14:00"]]);
		expect(kraftige.map((p) => [klokke(p.fra), klokke(p.til)])).toEqual([["14:00", "17:00"]]);
	});

	it("værSnitt veier vindretning med styrke og gir null uten data", () => {
		const retning = serie(tider, (h) => (h < 12 ? 225 : 45));
		const sterkSV = serie(tider, (h) => (h < 12 ? 8 : 2));
		expect(værSnitt(tider, sterkSV, retning, null, tider[0], tider[23] + TIME).vind.navn).toBe("SV");
		expect(værSnitt(tider, [], null, null, tider[0] - 10 * TIME, tider[0] - TIME)).toBeNull();
		const sky = serie(tider, () => 80);
		expect(værSnitt(tider, vind, null, sky, tider[0], tider[23] + TIME).sky.snitt).toBe(80);
	});

	it("byggDag tar med vind og skydekke bare når varselet har dem", () => {
		const alle = timer(-24, 168);
		const med = byggDag({ ...OSLO, dato: "2026-11-24", varsel: { tider: alle, trykk: alle.map(() => 1010), temp: alle.map(() => 8), vind: serie(alle, () => 5), vindretning: serie(alle, () => 180), sky: serie(alle, () => 90) } });
		expect(med.vind.navn).toBe("S");
		expect(med.vind.gunstige.length).toBeGreaterThan(0);
		expect(med.sky.snitt).toBe(90);
		expect(med.skyTimer).toHaveLength(24);
		const uten = byggDag({ ...OSLO, dato: "2026-11-24", varsel: { tider: alle, trykk: alle.map(() => 1010), temp: alle.map(() => 8) } });
		expect(uten.vind).toBeNull();
		expect(uten.sky).toBeNull();
	});
});

describe("godeTider (infoboksen)", () => {
	const T = 3600000;
	const dag = (o) => ({ gråLys: null, skumring: null, måne: { hoved: [] }, kaldtBånd: null, ...o });

	it("slår sammen overlappende tider med alle grunnene og sorterer", () => {
		const d = dag({
			gråLys: { fra: 8 * T, til: 10 * T },
			skumring: { fra: 15 * T, til: 17 * T },
			måne: { hoved: [{ type: "øvre", fra: 16 * T, til: 18 * T }, { type: "nedre", fra: 3 * T, til: 5 * T }] },
		});
		const t = godeTider(d, 0);
		expect(t.map((x) => [x.fra / T, x.til / T])).toEqual([[3, 5], [8, 10], [15, 18]]);
		expect(t[2].grunner).toEqual(["skumring", "månen høyest"]);
		expect(t[0].grunner).toEqual(["månen lavest"]);
	});

	it("tar bare med tider som ikke er over", () => {
		const d = dag({ gråLys: { fra: 8 * T, til: 10 * T }, skumring: { fra: 15 * T, til: 17 * T } });
		expect(godeTider(d, 9 * T).map((x) => x.grunner[0])).toEqual(["grålysning", "skumring"]);
		expect(godeTider(d, 11 * T).map((x) => x.grunner[0])).toEqual(["skumring"]);
		expect(godeTider(d, 18 * T)).toEqual([]);
	});

	it("i kaldt vær er midt på dagen med", () => {
		const d = dag({ kaldtBånd: { fra: 11 * T, til: 14.5 * T } });
		expect(godeTider(d, 0)[0].grunner).toEqual(["varmest på dagen"]);
	});

	it("virker på et ekte døgn fra byggDag (Nedre Buadalsvatnet, 17. desember)", () => {
		const d = byggDag({ dato: "2026-12-17", tidssone: "Europe/Oslo", breddegrad: 59.2417, lengdegrad: 5.2672, varsel: null });
		const t = godeTider(d, d.start);
		expect(t.length).toBeGreaterThanOrEqual(2);
		expect(t.some((x) => x.grunner.includes("skumring"))).toBe(true);
		for (let i = 1; i < t.length; i++) expect(t[i].fra).toBeGreaterThan(t[i - 1].til);
	});
});

describe("besteVinduer (Fisketider)", () => {
	const TIME = 3600000;
	const dag = {
		gråLys: { fra: 8 * TIME, til: 10 * TIME },
		skumring: { fra: 14 * TIME, til: 16 * TIME },
		måne: { hoved: [] },
		kaldtBånd: null,
		trykk: [{ retning: "faller", fra: 0, til: 9 * TIME, endring: -6 }],
		vind: { gunstige: [], kraftige: [{ fra: 15 * TIME, til: 17 * TIME }] },
	};

	it("fallende trykk gjør grålysningen ekstra god, kraftig vind trekker ned skumringen", () => {
		const [morgen, kveld] = besteVinduer(dag);
		expect(morgen).toMatchObject({ grunner: ["grålysning"], pluss: ["trykket faller"], ekstra: true });
		expect(kveld).toMatchObject({ grunner: ["skumring"], minus: ["kraftig vind"], ekstra: false });
	});

	it("like gode vinduer gir ingen stjerne; lys teller mer enn månen", () => {
		const uten = besteVinduer({ ...dag, trykk: null, vind: null });
		expect(uten).toHaveLength(2);
		expect(uten.some((v) => v.ekstra)).toBe(false);
		const medMåne = besteVinduer({ ...dag, trykk: null, vind: null, måne: { hoved: [{ type: "øvre", fra: 20 * TIME, til: 22 * TIME }] } });
		expect(medMåne.map((v) => v.ekstra)).toEqual([true, true, false]);
	});
});

describe("besteNå (svaret øverst i Fisketider)", () => {
	const TIME = 3600000;
	const DØGN = 24 * TIME;
	/** En dag med grålysning 8–10 (fallende trykk, altså best) og skumring 14–16. */
	const dag = (nr, ekstra = {}) => ({
		tilstand: "normal",
		gråLys: { fra: nr * DØGN + 8 * TIME, til: nr * DØGN + 10 * TIME },
		skumring: { fra: nr * DØGN + 14 * TIME, til: nr * DØGN + 16 * TIME },
		måne: { hoved: [] },
		kaldtBånd: null,
		trykk: [{ retning: "faller", fra: nr * DØGN, til: nr * DØGN + 9 * TIME, endring: -6 }],
		vind: null,
		...ekstra,
	});
	const dager = [dag(0), dag(1)];

	it("før grålysningen: dagens beste, med skumringen som «også i dag»", () => {
		const svar = besteNå(dager, 7 * TIME);
		expect(svar.dag).toBe(dager[0]);
		expect(svar.vindu.grunner).toEqual(["grålysning"]);
		expect(svar.andre.map((v) => v.grunner[0])).toEqual(["skumring"]);
		expect(svar.passert).toBeNull();
	});

	it("et vindu som pågår, er ikke over", () => {
		expect(besteNå(dager, 9.5 * TIME).vindu.grunner).toEqual(["grålysning"]);
	});

	it("etter grålysningen: skumringen, og dagens beste følger med som passert", () => {
		const svar = besteNå(dager, 12 * TIME);
		expect(svar.vindu.grunner).toEqual(["skumring"]);
		expect(svar.passert.grunner).toEqual(["grålysning"]);
		expect(svar.andre).toEqual([]);
	});

	it("er det som står igjen like godt som det som er over, er ingenting passert", () => {
		const like = [dag(0, { trykk: null })];
		expect(besteNå(like, 12 * TIME).passert).toBeNull();
	});

	it("når alt er over i dag, gjelder svaret i morgen", () => {
		const svar = besteNå(dager, 20 * TIME);
		expect(svar.dag).toBe(dager[1]);
		expect(svar.vindu.grunner).toEqual(["grålysning"]);
		expect(svar.passert).toBeNull();
	});

	it("midnattssol og mørketid hoppes over, og uten vinduer er svaret null", () => {
		expect(besteNå([dag(0, { tilstand: "midnattssol" }), dag(1)], 0).dag.gråLys.fra).toBe(DØGN + 8 * TIME);
		expect(besteNå([dag(0, { tilstand: "mørketid" })], 0)).toBeNull();
		expect(besteNå(dager, 3 * DØGN)).toBeNull();
	});
});
