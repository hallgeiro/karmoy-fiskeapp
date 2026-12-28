import { describe, expect, it } from "vitest";
import { artSvg, silhuettNøkkel } from "../public/arter.js";
import { FILMER, bølgeI, hvile, roligStilling, spor } from "../public/artfilm.js";

const ARTER = ["ørret", "røye", "laks", "gjedde", "abbor", "ål", "karpe", "stingsild", "nipigget stingsild", "sjøørret", "regnbueørret", "karuss", "suter", "torsk", "lyr", "sei", "makrell", "leppefisk", "flyndre", "steinbit", "horngjel", "ukjent art"];

/** En figur som tar imot alt filmen setter på den, uten nettleser. */
const figur = () => ({ setAttribute() {}, getAttribute: () => "0", children: Array.from({ length: 7 }, () => ({ setAttribute() {} })) });
/** Hvor mange figurer av hvert slag filmene lager (som i figurene deres). */
const ANTALL = { ".art-følge": 2, ".blås": 3, ".puff": 3, ".art-plask": 2, ".spor": 4, ".art-sandsky": 4 };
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
		for (const [navn, lagFilm] of Object.entries(FILMER)) {
			const film = lagFilm({ munn: [4, 26], fx: 1, mal: "mal" });
			for (let t = 0; t <= film.lengde; t += 0.05) {
				const p = roligStilling();
				film.tegn(t, p, finn);
				for (const [felt, verdi] of Object.entries(p)) if (typeof verdi === "number") expect(Number.isFinite(verdi), `${navn} ${felt} ved ${t.toFixed(2)}`).toBe(true);
			}
			const slutt = roligStilling();
			film.tegn(film.lengde - 0.001, slutt, finn);
			expect(Math.abs(slutt.x), navn).toBeLessThan(0.2);
			expect(Math.abs(slutt.y), navn).toBeLessThan(0.2);
			expect(Math.abs(slutt.rot), navn).toBeLessThan(0.5);
			expect(slutt.sx, navn).toBeCloseTo(1, 1);
			expect(slutt.synlig, navn).toBe(1);
			if (navn !== "håv") expect(slutt.gap, navn).toBeLessThan(0.05);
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
});
