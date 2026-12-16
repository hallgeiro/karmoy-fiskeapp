import { describe, expect, it } from "vitest";
import { erIVann, erVannFarge, erVannPiksel, rutePiksel } from "../public/vannkart.js";

/** Kartrute 256 × 256 der `vann(x, y)` avgjør fargen. */
function lagRute(vann) {
	const data = new Uint8ClampedArray(256 * 256 * 4);
	for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data.set(vann(x, y) ? [209, 245, 255, 255] : [241, 241, 224, 255], (y * 256 + x) * 4);
	return data;
}

describe("vann i Kartverkets kart", () => {
	it("kjenner igjen Kartverkets vannfarger og ikke land", () => {
		// Farger hentet fra Kartverkets topografiske kart ved Kopervik, Buadal og Tjøsvoll
		for (const vann of [[166, 229, 255], [184, 237, 255], [209, 245, 255], [230, 255, 255], [224, 254, 254]]) expect(erVannFarge(...vann)).toBe(true);
		for (const land of [[241, 241, 224], [210, 224, 150], [237, 214, 194], [110, 110, 110], [255, 255, 255], [255, 255, 219]]) expect(erVannFarge(...land)).toBe(false);
	});

	it("tekst, tekstkant og myr på vann teller som vann, men ikke blå offentlige bygg", () => {
		for (const p of [[0, 92, 230], [240, 254, 254], [246, 254, 254], [154, 203, 231], [157, 206, 234]]) expect(erVannPiksel(...p)).toBe(true);
		for (const p of [[90, 135, 222], [254, 254, 254], [254, 254, 237], [241, 241, 224], [110, 110, 110]]) expect(erVannPiksel(...p)).toBe(false);
		// Strandkanten for veien regner ikke myr som vann
		expect(erVannPiksel(154, 203, 231, false)).toBe(false);
	});

	it("vann og land på hver sin side av en strandkant", () => {
		const rute = lagRute((x) => x < 128);
		expect(erIVann(rute, 40, 100)).toBe(true);
		expect(erIVann(rute, 200, 100)).toBe(false);
		expect(erIVann(rute, 133, 100)).toBe(false); // litt inne på land
	});

	it("tekst skrevet oppå vannet regnes som vann (Tjøsvollvatnet)", () => {
		// Vann overalt, unntatt en 2 piksler bred «bokstavstrek» gjennom punktet
		const rute = lagRute((x) => x < 99 || x > 100);
		expect(erIVann(rute, 100, 100)).toBe(true);
	});

	it("rutePiksel gir riktig kartrute for Kopervik på zoom 14", () => {
		const { x, y, px, py } = rutePiksel(5.307, 59.282, 14);
		expect([x, y]).toEqual([8433, 4822]);
		expect(px).toBeGreaterThanOrEqual(0);
		expect(px).toBeLessThan(256);
		expect(py).toBeGreaterThanOrEqual(0);
		expect(py).toBeLessThan(256);
	});
});
