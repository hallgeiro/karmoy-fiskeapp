import { describe, expect, it } from "vitest";
import { artSvg, silhuettNøkkel } from "../public/arter.js";
import { bølgeI, fjærSteg, tempoFor } from "../public/artfilm.js";
import { FILMER, hvile, lagFilm, munnTil, roligStilling, spor, velgSlutt } from "../public/artfilmer.js";

const ARTER = ["ørret", "røye", "laks", "gjedde", "abbor", "ål", "karpe", "stingsild", "nipigget stingsild", "sjøørret", "regnbueørret", "karuss", "suter", "torsk", "lyr", "sei", "makrell", "leppefisk", "flyndre", "steinbit", "horngjel", "ukjent art"];

/** En figur som tar imot alt filmen setter på den, uten nettleser. */
const figur = () => ({ setAttribute() {}, getAttribute: () => "0", children: Array.from({ length: 7 }, () => ({ setAttribute() {} })) });
/** Hvor mange figurer av hvert slag filmene lager (som i figurene deres). */
const ANTALL = { ".art-følge": 2, ".puff": 2, ".art-plask": 3, ".spor": 4, ".art-sandsky": 4, ".art-mudder": 8, ".art-skjell": 3, ".art-dyr": 3 };
const finn = Object.assign(() => figur(), { alle: (velger) => Array.from({ length: ANTALL[velger] }, figur) });

describe("tegnefilmene til artene", () => {
	it("et spor følger punktene og står stille før og etter", () => {
		const s = spor([[1, 0], [2, 10, "jevn"], [3, 4]]);
		expect(s(0)).toBe(0);
		expect(s(1.5)).toBe(5);
		expect(s(2)).toBe(10);
		expect(s(2.5)).toBeCloseTo(7);
		expect(s(9)).toBe(4);
	});

	it("svømmebølgen holder hodet stille og slår mest ved halen", () => {
		expect(bølgeI(20, 3, 1, 30)).toBe(0);
		const utslag = (x) => Math.max(...Array.from({ length: 40 }, (_, i) => Math.abs(bølgeI(x, 3, i / 6, 30))));
		expect(utslag(60)).toBeLessThan(utslag(110));
		expect(utslag(110)).toBeLessThanOrEqual(3 * 1.15 ** 1.5);
	});

	it("hver art har en film, og riggen har ledd, øye og gap", () => {
		for (const art of ARTER) {
			const html = artSvg(art, 112, { film: true });
			const film = html.match(/data-film="([^"]+)"/)[1];
			expect(Object.keys(FILMER), art).toContain(film);
			expect(html.match(/class="art-ledd"/g).length, art).toBeGreaterThan(6);
			expect(html, art).toContain('class="art-øye"');
			expect(html, art).toContain('class="art-gap"');
			// Øyet og brystfinnen ligger oppå leddene, ikke også inne i tegningen som bølger
			expect(html.match(/class="art-øye"/g).length, art).toBe(art === "flyndre" ? 2 : 1);
		}
		expect(artSvg("ørret", 40)).not.toContain("data-film");
	});

	it("arter med egen tegning får den, og ikke tegningen til en art med kortere navn", () => {
		for (const art of ["Sjøørret", "Regnbueørret", "Karuss", "Suter", "Nipigget stingsild"]) expect(silhuettNøkkel(art)).toBe(art.toLowerCase());
		expect(silhuettNøkkel("sjøaure")).toBe("sjøørret");
		expect(silhuettNøkkel("trepigget stingsild")).toBe("stingsild");
		expect(silhuettNøkkel("liten regnbueørret")).toBe("regnbueørret");
		expect(silhuettNøkkel("ørret")).toBe("ørret");
	});

	it("hver film slutter i ro på plassen sin, så overgangen til hvile ikke gjør et hopp", () => {
		for (const navn of Object.keys(FILMER)) for (const slutt of [0, 1, 2]) {
			const film = lagFilm(navn, { munn: [4, 26], fx: 1, mal: "mal", slutt });
			for (let t = 0; t <= film.lengde; t += 0.05) {
				const p = roligStilling();
				film.tegn(t, p, finn);
				for (const [felt, verdi] of Object.entries(p)) if (typeof verdi === "number") expect(Number.isFinite(verdi), `${navn} ${felt} ved ${t.toFixed(2)}`).toBe(true);
			}
			const stilling = roligStilling();
			film.tegn(film.lengde - 0.001, stilling, finn);
			expect(Math.abs(stilling.x), navn).toBeLessThan(0.2);
			expect(Math.abs(stilling.y), navn).toBeLessThan(0.2);
			expect(Math.abs(stilling.rot), navn).toBeLessThan(0.5);
			expect(stilling.sx, navn).toBeCloseTo(1, 1);
			expect(stilling.synlig, navn).toBe(1);
			if (navn !== "håv") expect(stilling.gap, navn).toBeLessThan(0.05);
		}
	});

	it("hvilen begynner i ro og blunker av og til", () => {
		const start = hvile(0, 0.3);
		expect(start.y).toBe(0);
		expect(start.rot).toBe(0);
		const blunk = Array.from({ length: 400 }, (_, i) => hvile(i * 0.05, 0.3).blunk);
		expect(Math.max(...blunk)).toBeGreaterThan(0.8);
		expect(blunk.filter((b) => b === 0).length).toBeGreaterThan(350);
		expect(hvile(3, 0.3, { påBunnen: true }).y).toBeCloseTo(0);
	});

	it("figurene rundt fisken ligger utenfor fisken, så de ikke flytter seg med den", () => {
		for (const art of ARTER) {
			// Alt som er åpnet når figurene foran begynner, skal være svg-en selv
			const før = artSvg(art, 112, { film: true }).split('<g class="art-foran">')[0];
			expect((før.match(/<g[ >]/g) ?? []).length, art).toBe((før.match(/<\/g>/g) ?? []).length);
		}
	});

	it("ingen fisk spinner rundt: den vris aldri så mye som 90 grader", () => {
		for (const navn of Object.keys(FILMER)) for (const slutt of [0, 1, 2]) {
			const film = lagFilm(navn, { munn: [4, 26], fx: 1, mal: "mal", slutt });
			for (let t = 0; t < film.lengde; t += 0.02) {
				const p = roligStilling();
				film.tegn(t, p, finn);
				expect(Math.abs(p.rot), `${navn} ${slutt} ved ${t.toFixed(2)} s`).toBeLessThan(90);
			}
		}
	});

	it("rundturen kan komme hos alle artene, og samme slutt kommer aldri to ganger på rad", () => {
		const mulige = (film, forrige) => new Set(Array.from({ length: 30 }, (_, i) => velgSlutt(film, forrige, i / 30)));
		for (const film of Object.keys(FILMER)) expect(mulige(film), film).toEqual(new Set(["svøm", "håv"].includes(film) ? [0, 1] : [0, 1, 2]));
		for (const forrige of [0, 1, 2]) expect(mulige("flue", forrige).has(forrige)).toBe(false);
		expect(lagFilm("grav", { munn: [4, 26], fx: 1, mal: "mal", slutt: 2 }).påBunnen).toBe(true);
	});

	it("munnTil flytter fisken slik at munnen treffer punktet, også når fisken er vridd", () => {
		const { x, y } = munnTil([10, 40], [4, 26], 0);
		expect([x, y]).toEqual([6, 14]);
		const vridd = munnTil([60, 25], [60, 25], 30);
		expect(vridd.x).toBeCloseTo(0);
		expect(vridd.y).toBeCloseTo(0);
	});

	it("finnene faller til ro der filmen vil ha dem, og små fisker er raskere enn store", () => {
		const fjær = { verdi: 0, fart: 0 };
		fjærSteg(fjær, 10, 300, 0.15);
		expect(fjær.verdi).toBeGreaterThan(5);
		fjærSteg(fjær, 10, 300, 3);
		expect(fjær.verdi).toBeCloseTo(10, 2);
		expect(tempoFor(0.4)).toBeGreaterThan(tempoFor(1));
	});
});
