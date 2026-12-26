import { describe, expect, it } from "vitest";
import { avstandM, finnStrandkant, gangMinutter, heleLinja, hentRutevalg, innenforOmrådet, jevnePunkter, lesEsriRute, lesEsriRuter, områdeMedRute, retning, ruteOverskrift, rutemål, ruteSomGeojson, ruteTekst, samletMinutter, sideFor, velgRutevalg, kuttTilbakeLangsVeien, hovedKurs, mykKurs, banePunkt, kursVed, friVinkel, stederNær, kameraForTur } from "../public/rute.js";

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

	it("godtar startsted i en annen kommune enn den valgte (eieren 2026-12-23)", () => {
		expect(innenforOmrådet({ lng: 5.934, lat: 59.664 })).toBe(true); // Etne
		expect(innenforOmrådet({ lng: 6.5, lat: 59.85 })).toBe(true); // Åkrafjorden
		expect(innenforOmrådet({ lng: 4.89, lat: 59.31 })).toBe(true); // Utsira
	});

	it("utvider kartets yttergrense så hele veien får plass", () => {
		const område = [[4.8, 58.9], [5.9, 59.7]];
		expect(områdeMedRute(område, [])).toEqual(område);
		expect(områdeMedRute(område, [[5.35, 59.3]])).toEqual(område);
		const [[v, s], [ø, n]] = områdeMedRute(område, [[5.35, 59.3], [6.5, 59.85]]);
		expect([v, s]).toEqual(område[0]);
		expect(ø).toBeGreaterThan(6.5);
		expect(n).toBeGreaterThan(59.85);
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

	describe("rutevalg til ulike sider av vannet", () => {
		// Et rundt vann med radius 300 m rundt BUADAL
		const rundtVann = async ([lng, lat]) => avstandM({ lng, lat }, BUADAL) < 300;
		/** Rute med vei som slutter i `slutt` ([lng, lat]), `min` minutter kjøring og `gangKm` til vannet. */
		const rute = (slutt, min, gangKm, side) => ({ vei: [[5.3, 59.28], slutt], km: 5, minutter: min, første: null, siste: { fra: slutt, til: slutt, km: gangKm }, side });
		/** Esri-rute (f=json) som ender i `slutt`. */
		const esriRute = (slutt, min) => ({ attributes: { Total_Kilometers: 5, Total_TravelTime: min }, geometry: { paths: [[[KOPERVIK.lng, KOPERVIK.lat], slutt]] } });

		/** Som når kartet mangler: rett linje. */
		const ingenVei = async () => null;

		it("sender midten og punkter i åtte retninger, 600 m og 1,5 km ut", () => {
			const mål = rutemål(BUADAL);
			expect(mål).toHaveLength(17);
			expect(mål[0]).toEqual([BUADAL.lng, BUADAL.lat]);
			const avstander = mål.slice(1).map(([lng, lat]) => Math.round(avstandM({ lng, lat }, BUADAL)));
			expect(new Set(avstander)).toEqual(new Set([600, 1500]));
			// Vest (retning 270°) kommer som nr. 13 og 14 (nord, nordøst, … vest)
			expect(mål[14][0]).toBeLessThan(BUADAL.lng);
		});

		it("gir sider etter kompassretning", () => {
			expect(sideFor(0)).toBe("nord");
			expect(sideFor(359)).toBe("nord");
			expect(sideFor(91)).toBe("øst");
			expect(sideFor(265)).toBe("vest");
			expect(sideFor(-45)).toBe("nordvest");
		});

		it("leser alle rutene i et svar med flere ruter", () => {
			const svar = { routes: { features: [esriRute([5.26, 59.26], 7), esriRute([5.23, 59.24], 19)] } };
			const ruter = lesEsriRuter(svar, KOPERVIK, BUADAL);
			expect(ruter).toHaveLength(2);
			expect(ruter[1].siste.fra).toEqual([5.23, 59.24]);
			expect(ruter[1].siste.til).toEqual([BUADAL.lng, BUADAL.lat]);
			expect(() => lesEsriRuter({ error: { code: 498, message: "Invalid token" } })).toThrow("Invalid token");
		});

		it("sorterer etter kjøring pluss gange og slår sammen ruter som ender samme sted", () => {
			const a = rute([5.26, 59.24], 10, 1.75, "øst"); // 10 + 30 = 40 min
			const b = rute([5.2601, 59.2401], 12, 0.35, "nordøst"); // samme veislutt som a, 12 + 6 = 18 min
			const c = rute([5.25, 59.24], 8, 0.7, "vest"); // 8 + 12 = 20 min
			const d = rute([5.28, 59.25], 5, 3.5, "sør"); // 5 + 60 = 65 min
			expect(samletMinutter(c)).toBeCloseTo(20, 5);
			expect(velgRutevalg([a, b, c, d]).map((r) => r.side)).toEqual(["nordøst", "vest", "sør"]);
			expect(velgRutevalg([a, b, c, d], 2)).toHaveLength(2);
		});

		it("viser bare én rute per side av vannet", () => {
			const n1 = rute([5.26, 59.26], 7, 2.5, "nordøst");
			const n2 = rute([5.29, 59.25], 7, 2.5, "nordøst"); // annen vei, samme side
			const v = rute([5.23, 59.24], 19, 1.8, "vest");
			expect(velgRutevalg([n1, n2, v]).map((r) => r.side)).toEqual(["nordøst", "vest"]);
		});

		it("henter alle målene i ett kall og viser den raskeste først, med side", async () => {
			const kall = [];
			// Nord: kort kjøring, lang gange. Vest: lengre kjøring, kort gange (som Nedre Buadalsvatnet)
			const hent = async (stopp) => {
				kall.push(JSON.parse(stopp));
				return { routes: { features: [esriRute([5.2622, 59.2682], 7.4), esriRute([5.2622, 59.2682], 7.4), esriRute([5.2337, 59.2423], 19)] } };
			};
			const valg = await hentRutevalg(KOPERVIK, BUADAL, "nøkkel", { hent, erVann: rundtVann, gangvei: ingenVei });
			expect(kall).toHaveLength(1);
			expect(kall[0].features).toHaveLength(34);
			expect(new Set(kall[0].features.map((f) => f.attributes.RouteName)).size).toBe(17);
			expect(valg.map((r) => r.side)).toEqual(["vest", "nord"]);
			// Gåstykket slutter ved vannkanten (300 m fra midten), ikke midt i vannet
			const kant = valg[0].siste.til;
			expect(avstandM({ lng: kant[0], lat: kant[1] }, BUADAL)).toBeGreaterThan(290);
		});

		it("følger gangveien langs stiene, også uten vann i veien, og sier fra når den ikke finnes", async () => {
			// Et annet vann som et belte 500–700 m nord for BUADAL; målvannet har radius 300 m
			const beltet = ([lng, lat]) => {
				const nord = avstandM({ lng: BUADAL.lng, lat }, BUADAL) * Math.sign(lat - BUADAL.lat);
				return nord > 500 && nord < 700;
			};
			const erVann = async (p) => (await rundtVann(p)) || beltet(p);
			const hent = async () => ({ routes: { features: [esriRute([BUADAL.lng, 59.2512], 7)] } }); // ca. 1 km nord
			const rundt = { linje: [[BUADAL.lng, 59.2512], [BUADAL.lng + 0.01, 59.247], [BUADAL.lng, 59.2444]], km: 1.4, stiAndel: 1 };
			const [medVei] = await hentRutevalg(KOPERVIK, BUADAL, "n", { hent, erVann, gangvei: async () => rundt });
			expect(medVei.siste.linje).toEqual(rundt.linje);
			expect(medVei.siste.km).toBe(1.4);
			expect(ruteTekst(medVei)).toContain("til fots til vannkanten (langs stier i kartet)");
			expect(heleLinja(medVei).slice(-3)).toEqual(rundt.linje);
			const [utenVei] = await hentRutevalg(KOPERVIK, BUADAL, "n", { hent, erVann, gangvei: async () => null });
			expect(utenVei.siste.overVann).toBe(true);
			expect(ruteTekst(utenVei)).toContain("over vann – gå rundt");
			// Uten annet vann i veien følger den også stien (eieren 2026-12-25, Vaulen fra Åkrehamn)
			const [sti] = await hentRutevalg(KOPERVIK, BUADAL, "n", { hent, erVann: rundtVann, gangvei: async () => rundt });
			expect(sti.siste.linje).toEqual(rundt.linje);
			const [rett] = await hentRutevalg(KOPERVIK, BUADAL, "n", { hent, erVann: rundtVann, gangvei: ingenVei });
			expect(ruteTekst(rett)).toContain("rett linje, ikke sti");
			// Teksten er ærlig om hvor mye som er sti
			const medAndel = (stiAndel) => ruteTekst({ ...sti, siste: { ...sti.siste, km: 2, stiAndel } });
			expect(medAndel(0.75)).toContain("(langs stier i kartet, men ca. 0,5 km uten sti)");
			expect(medAndel(0)).toContain("(ingen sti i kartet, utenom vann)");
		});

		it("viser to stier fra samme side når de når vannet hvert sitt sted, og sender stistartene til Esri", async () => {
			const nord = [5.24, 59.242];
			const sør = [5.24, 59.2395];
			const kall = [];
			const hent = async (stopp) => (kall.push(JSON.parse(stopp)), { routes: { features: [esriRute(nord, 8), esriRute(sør, 9)] } });
			const tilVannet = (sørligst) => async (fra) => ({ linje: [fra, [5.262, fra === nord || !sørligst ? 59.243 : 59.2395]], km: 1.3, stiAndel: 1 });
			const valg = (gangvei) => hentRutevalg(KOPERVIK, BUADAL, "n", { hent, erVann: rundtVann, gangvei, stistarter: async () => [sør] });
			const to = await valg(async (fra) => tilVannet(true)(fra[1] === nord[1] ? nord : fra));
			expect(to.map((r) => r.side)).toEqual(["vest", "vest"]);
			expect(kall[0].features).toHaveLength(36);
			expect(kall[0].features.at(-1).geometry).toEqual({ x: sør[0], y: sør[1] });
			// Når de vannet samme sted, er de samme valg
			expect(await valg(tilVannet(false))).toHaveLength(1);
		});

		it("slutter å kjøre der stien tar av fra veien i stedet for å gå tilbake", () => {
			// Veien går 1 km rett øst; stien tar av nordover 400 m før veien slutter
			const lng = (m) => 5.25 + m / (111320 * Math.cos((59.25 * Math.PI) / 180));
			const lat = (m) => 59.25 + m / 111320;
			const r = { vei: [[lng(0), lat(0)], [lng(1000), lat(0)]], km: 1, minutter: 2, første: null, siste: { fra: [lng(1000), lat(0)], til: [lng(600), lat(500)], km: 0.9, linje: [[lng(1000), lat(0)], [lng(600), lat(0)], [lng(600), lat(500)]], stiAndel: 1 } };
			const kuttet = kuttTilbakeLangsVeien(r);
			expect(kuttet.km).toBeCloseTo(0.6, 1);
			expect(kuttet.minutter).toBeCloseTo(1.2, 1);
			expect(kuttet.siste.km).toBeCloseTo(0.5, 1);
			expect(kuttet.siste.fra).toEqual(kuttet.vei.at(-1));
			// Tar stien av ved veiens ende, er ruta uendret
			const rett = { ...r, siste: { ...r.siste, linje: [[lng(1000), lat(0)], [lng(1000), lat(500)]], km: 0.5 } };
			expect(kuttTilbakeLangsVeien(rett)).toBe(rett);
		});

		it("går til selve sjøfiskeplassen med ett mål, og rundt viker som ligger mellom", async () => {
			const kall = [];
			const hent = async (stopp) => {
				kall.push(JSON.parse(stopp));
				return { routes: { features: [esriRute([5.17, 59.21], 12)] } };
			};
			const plass = { lng: 5.1655, lat: 59.2091 };
			// Ikke vann mellom veien og plassen: finnes ingen gangvei, blir det rett linje
			let gangvei = null;
			const [r] = await hentRutevalg(KOPERVIK, plass, "n", { hent, erVann: async () => false, gangvei: async (...a) => ((gangvei = a), null), sjø: true });
			expect(kall[0].features).toHaveLength(2);
			expect(r.siste.til).toEqual([plass.lng, plass.lat]);
			expect(r.side).toBeUndefined();
			expect(ruteTekst(r)).toContain("til fiskeplassen (rett linje");
			// En vik i veien (eieren 2026-12-18, Stoknes): gangvei til selve plassen
			const rundt = { linje: [[5.17, 59.21], [5.1675, 59.2085], [plass.lng, plass.lat]], km: 0.6 };
			const [vik] = await hentRutevalg(KOPERVIK, plass, "n", { hent, erVann: async () => true, gangvei: async (...a) => ((gangvei = a), rundt), sjø: true });
			expect(gangvei[1]).toEqual([plass.lng, plass.lat]);
			expect(gangvei[2]).toEqual({ tilPunkt: true });
			expect(vik.siste.linje).toEqual(rundt.linje);
			expect(ruteTekst(vik)).toContain("til fots til fiskeplassen (ingen sti i kartet, utenom vann)");
		});

		it("melder fra når Esri ikke finner noen rute", async () => {
			await expect(hentRutevalg(KOPERVIK, BUADAL, "nøkkel", { hent: async () => ({ routes: { features: [] } }), erVann: rundtVann, gangvei: ingenVei })).rejects.toThrow("fant ingen rute");
		});

		it("overskriften sier hvilken side og samlet tid", () => {
			expect(ruteOverskrift(rute([5.25, 59.24], 8, 0.7, "vest"))).toBe("Fra vest: ca. 20 min i alt");
			expect(ruteOverskrift(rute([5.25, 59.24], 50, 1.75))).toBe("Ca. 1 t 20 min i alt");
		});
	});

	it("«Fly veien» følger hovedretningen og snur ikke ved små svinger", () => {
		// Nordover med små sikksakk (±10°), så en skarp sving østover
		const p = [];
		for (let i = 0; i < 10; i++) p.push([5.3 + (i % 2) * 0.0003, 59.2 + i * 0.0014]);
		for (let i = 1; i <= 6; i++) p.push([5.3 + i * 0.0026, 59.2 + 9 * 0.0014]);
		const kurs = hovedKurs(p, 2, 30);
		expect(new Set(kurs.slice(0, 6)).size).toBe(1);
		expect(kurs[0]).toBeLessThan(20);
		expect(kurs.at(-2)).toBeGreaterThan(70);
		expect(kurs.at(-1)).toBe(kurs.at(-2));
	});
});

describe("mykKurs", () => {
	it("fordeler en brå sving over flere steg", () => {
		const kurs = mykKurs([0, 0, 0, 0, 90, 90, 90, 90], 2);
		expect(kurs[0]).toBe(0);
		expect(kurs.at(-1)).toBe(90);
		for (let i = 1; i < kurs.length; i++) {
			expect(kurs[i]).toBeGreaterThanOrEqual(kurs[i - 1]);
			expect(kurs[i] - kurs[i - 1]).toBeLessThanOrEqual(90 / 5 + 1e-9);
		}
	});

	it("svinger den korteste veien forbi nord", () => {
		const kurs = mykKurs([350, 350, 350, 10, 10, 10], 1);
		expect(kurs[2]).toBeCloseTo(356.667, 2);
		expect(kurs[3]).toBeCloseTo(3.333, 2);
	});
});

describe("banePunkt", () => {
	const punkter = [[5.0, 59.0], [5.01, 59.0], [5.01, 59.01], [5.02, 59.01]];

	it("går gjennom punktene", () => {
		punkter.forEach((p, i) => {
			const [lng, lat] = banePunkt(punkter, i);
			expect(lng).toBeCloseTo(p[0], 9);
			expect(lat).toBeCloseTo(p[1], 9);
		});
	});

	it("runder av svingen i stedet for å gå rett mellom punktene", () => {
		// Midt på det første, rette stykket bøyer banen seg allerede mot svingen
		const [lng, lat] = banePunkt(punkter, 0.5);
		expect(lng).toBeGreaterThan(5.0);
		expect(lng).toBeLessThan(5.01);
		expect(lat).not.toBeCloseTo(59.0, 6);
	});

	it("har ingen knekk i punktene: retningen like før og etter er den samme", () => {
		const d = 1e-4;
		const [a, b, c] = [banePunkt(punkter, 1 - d), banePunkt(punkter, 1), banePunkt(punkter, 1 + d)];
		expect(retning(a, b)).toBeCloseTo(retning(b, c), 0);
	});

	it("holder seg på banen utenfor endene og tåler ett punkt", () => {
		expect(banePunkt(punkter, -2)[0]).toBeCloseTo(punkter[0][0], 9);
		expect(banePunkt(punkter, 99)[0]).toBeCloseTo(punkter[3][0], 9);
		expect(banePunkt(punkter, 99)[1]).toBeCloseTo(punkter[3][1], 9);
		expect(banePunkt([[5, 59]], 0.4)).toEqual([5, 59]);
	});
});

describe("kursVed", () => {
	it("går jevnt mellom kursene, korteste vei over nord", () => {
		expect(kursVed([10, 30], 0.5)).toBeCloseTo(20);
		expect(kursVed([350, 10], 0.5)).toBeCloseTo(0);
		expect(kursVed([350, 10], 0.25)).toBeCloseTo(355);
		expect(kursVed([10, 350], 0.75)).toBeCloseTo(355);
	});

	it("gir første og siste kurs utenfor endene", () => {
		expect(kursVed([10, 30, 50], -1)).toBe(10);
		expect(kursVed([10, 30, 50], 7)).toBe(50);
		expect(kursVed([42], 0.3)).toBe(42);
	});
});

describe("friVinkel", () => {
	// Kameraet ser nordover (kurs 0) mot midt, og står derfor sør for det
	const midt = [5.3, 59.3];
	const felles = { midt, kurs: 0, avstand: 700, vinkler: [62, 46, 30], klaring: 60 };
	it("beholder den ønskede vinkelen i flatt terreng", () => {
		expect(friVinkel({ ...felles, høyde: () => 100 })).toBe(62);
	});
	it("vipper brattere ned når bakken bak punktet er høyere enn kameraet", () => {
		// Kameraet i 62° står 330 m over midten og 620 m sør for den; lia stiger 1,2 m per meter sørover
		const li = (lng, lat) => 100 + Math.max(0, (midt[1] - lat) * 111320) * 1.2;
		expect(friVinkel({ ...felles, høyde: li })).toBe(30);
	});
	it("nøyer seg med en mellomvinkel når den holder", () => {
		const li = (lng, lat) => 100 + Math.max(0, (midt[1] - lat) * 111320) * 0.6;
		expect(friVinkel({ ...felles, høyde: li })).toBe(46);
	});
	it("bryr seg ikke om en li foran kameraet (nord for punktet)", () => {
		const li = (lng, lat) => 100 + Math.max(0, (lat - midt[1]) * 111320) * 2;
		expect(friVinkel({ ...felles, høyde: li })).toBe(62);
	});
	it("bruker den bratteste vinkelen når ingen gir fri sikt", () => {
		const vegg = (lng, lat) => (lat < midt[1] - 0.0005 ? 5000 : 100);
		expect(friVinkel({ ...felles, høyde: vegg })).toBe(30);
	});
	it("regner sikten som fri der høyden ikke er kjent", () => {
		expect(friVinkel({ ...felles, høyde: () => null })).toBe(62);
		expect(friVinkel({ ...felles, høyde: (lng, lat) => (lat === midt[1] ? 100 : null) })).toBe(62);
	});
});

describe("stederNær (navnelappene i 3D)", () => {
	const steder = [
		{ id: "a", lng: 5.3, lat: 59.3 },
		{ id: "b", lng: 5.3, lat: 59.305 },
		{ id: "c", lng: 5.3, lat: 59.35 },
	];
	it("gir stedene nær linja, de nærmeste først", () => {
		const linje = [[5.3, 59.306], [5.3, 59.31]];
		expect(stederNær(steder, linje, { radiusM: 1000, maks: 5 }).map((s) => s.id)).toEqual(["b", "a"]);
	});
	it("gir høyst maks steder, og ingen langt unna", () => {
		expect(stederNær(steder, [[5.3, 59.3]], { radiusM: 1000, maks: 1 }).map((s) => s.id)).toEqual(["a"]);
		expect(stederNær(steder, [[6, 60]], { radiusM: 1000, maks: 5 })).toEqual([]);
	});
});

describe("kameraForTur (hele turen i 3D)", () => {
	const skjerm = { bredde: 390, høyde: 664, luft: { top: 110, bottom: 190, left: 40, right: 70 }, maksZoom: 16 };
	// Om lag Karmøymarsjen: 14 km fra nord til sør
	const lang = [[5.2876, 59.2801], [5.2611, 59.2104], [5.2531, 59.1547]];

	it("viser en lang tur nærmere på skrå enn rett ovenfra, der den er like lang som på kartet", () => {
		const skrå = kameraForTur(lang, { ...skjerm, pitch: 62 });
		const ovenfra = kameraForTur(lang, { ...skjerm, pitch: 0 });
		expect(skrå.zoom).toBeGreaterThan(ovenfra.zoom + 0.7);
		expect(skrå.center[0]).toBeGreaterThan(5.2);
		expect(skrå.center[0]).toBeLessThan(5.35);
	});

	it("zoomer ikke nærmere enn maksZoom på en kort tur, og gir null når skjermen ikke har plass", () => {
		expect(kameraForTur([[5.25, 59.2], [5.2502, 59.2001]], { ...skjerm, pitch: 62 }).zoom).toBe(16);
		expect(kameraForTur(lang, { ...skjerm, høyde: 200, pitch: 62 })).toBeNull();
	});
});
