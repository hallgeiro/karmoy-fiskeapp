import { describe, expect, it } from "vitest";
import { LYS, gråere, kompass, lysFor, nattlysStyrke, regnFlis, skyggeStyrke, solTekst, værIkon } from "../public/3d-lys.js";

describe("lys, sol og vær i 3D", () => {
	it("blander lyset mellom stoppunktene og holder seg innenfor ytterpunktene", () => {
		expect(lysFor(-30)).toBe(LYS[0]);
		expect(lysFor(40)).toBe(LYS.at(-1));
		const midt = lysFor(5); // mellom 2° og 8°
		expect(midt.lysstyrke).toBeCloseTo(0.95, 5);
		expect(midt.himmel).toMatch(/^#[0-9a-f]{6}$/);
		expect(gråere("#ff0000", 1)).toBe("#4c4c4c");
	});

	it("skygger om dagen, nattlys om natta", () => {
		expect(skyggeStyrke(-10)).toBe(0);
		expect(skyggeStyrke(6)).toBeCloseTo(0.7);
		expect(nattlysStyrke(10)).toBe(0);
		expect(nattlysStyrke(-20)).toBe(1);
	});

	it("tekster om sol og vær", () => {
		expect(kompass(225)).toBe("sørvest");
		expect(solTekst(20, 180)).toBe("Sola 20° i sør");
		expect(solTekst(-10, 0)).toContain("under horisonten");
		expect(værIkon({ nedbør: 1 }, 10)).toBe("regn");
		expect(værIkon({ sky: 10 }, -5)).toBe("måne");
	});

	it("regnmønsteret blir likt med samme frø", () => {
		const lag = { str: 64, antall: 20, lengde: [4, 8], bredde: [0.5, 1], alfa: [0.3, 0.6] };
		expect(regnFlis(lag, 1, 7)).toBe(regnFlis(lag, 1, 7));
		expect(regnFlis(lag, 1, 7)).not.toBe(regnFlis(lag, 1, 8));
	});
});
