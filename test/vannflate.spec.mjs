import { describe, expect, it } from "vitest";
import { bølgeHøyder, bølgePiksler, erFjæreFarge, grunnBeltePx, jevnUt, kanStåIVann, maskeUtsnitt, vannlagPiksler, vannOmråde } from "../public/vannflate.js";

const PX = 256;
const VANN = [209, 245, 255, 255];
const LAND = [241, 241, 224, 255];
const SKRIFT = [20, 20, 20, 255];

/** Kartrute 256 × 256 der `farge(x, y)` gir fargen (RGBA). */
function lagRute(farge) {
	const data = new Uint8ClampedArray(PX * PX * 4);
	for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) data.set(farge(x, y), (y * PX + x) * 4);
	return data;
}
const ved = (verdier, x, y) => verdier[y * PX + x];

describe("vannflata: hvor vannet er", () => {
	it("jevner ut med kantpikselen utenfor bildet", () => {
		const alt = new Float32Array(16).fill(1);
		expect([...jevnUt(alt, 4, 1)]).toEqual(Array(16).fill(1));
		const ett = new Float32Array(9);
		ett[4] = 9;
		expect([...jevnUt(ett, 3, 1)]).toEqual(Array(9).fill(1));
		expect(jevnUt(ett, 3, 0)).toBe(ett);
	});

	it("vann til venstre og land til høyre, med kanten flyttet litt inn over land", () => {
		const vann = vannOmråde(lagRute((x) => (x < 100 ? VANN : LAND)));
		expect(ved(vann, 50, 128)).toBe(1);
		expect(ved(vann, 100, 128)).toBe(1);
		expect(ved(vann, 104, 128)).toBe(0);
		expect(ved(vann, 200, 128)).toBe(0);
	});

	it("skrift som står i vannet, blir vann, men ikke en holme like stor", () => {
		const iBoks = (x, y) => x >= 120 && x < 132 && y >= 120 && y < 132;
		expect(ved(vannOmråde(lagRute((x, y) => (iBoks(x, y) ? SKRIFT : VANN))), 126, 126)).toBe(1);
		expect(ved(vannOmråde(lagRute((x, y) => (iBoks(x, y) ? LAND : VANN))), 126, 126)).toBe(0);
	});

	it("skrift på land og tynne bekker blir ikke vann", () => {
		const vann = vannOmråde(lagRute((x, y) => (y === 100 ? VANN : x > 50 && x < 90 && y > 50 && y < 60 ? SKRIFT : LAND)));
		expect(vann.includes(1)).toBe(false);
	});

	it("fjæra regnes som vann, og land og vanlig vannfarge er ikke fjære", () => {
		expect(erFjæreFarge(214, 231, 231)).toBe(true);
		expect(erFjæreFarge(217, 241, 241)).toBe(true);
		for (const farge of [LAND, [255, 255, 255], [244, 244, 244], [209, 245, 255], [178, 178, 178]]) expect(erFjæreFarge(...farge)).toBe(false);
		expect(ved(vannOmråde(lagRute((x) => (x < 100 ? [214, 231, 231, 255] : LAND))), 50, 128)).toBe(1);
	});

	it("skrift og blå streker kan stå i vann, lyse landflater kan ikke", () => {
		for (const farge of [[20, 20, 20], [176, 84, 0], [150, 150, 150], [0, 92, 230], [170, 200, 220]]) expect(kanStåIVann(...farge)).toBe(true);
		for (const farge of [[241, 241, 224], [255, 255, 255], [211, 236, 193]]) expect(kanStåIVann(...farge)).toBe(false);
	});
});

describe("vannflata: farge og bølger", () => {
	it("gjennomsiktig over land, grunn farge ved land og dyp farge ute på vannet", () => {
		const vann = new Float32Array(PX * PX);
		for (let y = 0; y < PX; y++) for (let x = 0; x < 128; x++) vann[y * PX + x] = 1;
		const lag = vannlagPiksler(vann, 20);
		const piksel = (x) => [...lag.slice((128 * PX + x) * 4, (128 * PX + x) * 4 + 4)];
		expect(piksel(200)[3]).toBe(0);
		const [ute, vedLand] = [piksel(20), piksel(126)];
		expect(ute[3]).toBeGreaterThan(200);
		expect(vedLand[3]).toBeGreaterThan(100);
		// Grønnere og lysere inn mot land
		expect(vedLand[1]).toBeGreaterThan(ute[1] + 20);
		// Vannet fortsetter i naboruta: ingen «strand» langs kanten av bildet
		expect(piksel(0)).toEqual(ute);
	});

	it("det grunne beltet er like bredt i terrenget på alle nivåer", () => {
		expect(grunnBeltePx(15, 59.3) / grunnBeltePx(14, 59.3)).toBeCloseTo(2);
		expect(grunnBeltePx(14, 59.3)).toBeGreaterThan(5);
		expect(grunnBeltePx(14, 59.3)).toBeLessThan(15);
	});

	it("bølgemønsteret er likt hver gang, holder seg mellom −1 og 1 og kan gjentas uten skjøt", () => {
		const bølge = { frø: 7, antall: 10, tall: [3, 9], spredning: 1, lys: 0.2, mørk: 0.2 };
		const a = bølgeHøyder(bølge, 64);
		expect([...bølgeHøyder(bølge, 64)]).toEqual([...a]);
		expect(Math.max(...a)).toBeLessThanOrEqual(1);
		expect(Math.min(...a)).toBeGreaterThanOrEqual(-1);
		expect(Math.max(...a) - Math.min(...a)).toBeGreaterThan(0.5);
		// Uten skjøt: spranget over kanten er ikke større enn sprangene inne i mønsteret
		let størst = 0;
		for (let y = 0; y < 64; y++) for (let x = 0; x < 63; x++) størst = Math.max(størst, Math.abs(a[y * 64 + x + 1] - a[y * 64 + x]));
		for (let y = 0; y < 64; y++) expect(Math.abs(a[y * 64] - a[y * 64 + 63])).toBeLessThanOrEqual(størst + 1e-6);
		// Toppene er lyse og dalene mørke, og ingen av dem dekker helt
		const piksler = bølgePiksler(bølge, 64);
		for (let p = 0; p < piksler.length; p += 4) expect(piksler[p + 3]).toBeLessThanOrEqual(255 * 0.2);
	});

	it("finere flyfoto enn kartet bruker utsnittet av kartruta over seg", () => {
		expect(maskeUtsnitt(14, 8427, 4830)).toEqual({ z: 14, x: 8427, y: 4830, fraX: 0, fraY: 0, side: 256 });
		expect(maskeUtsnitt(18, 134837, 77283)).toEqual({ z: 16, x: 33709, y: 19320, fraX: 64, fraY: 192, side: 64 });
	});
});
