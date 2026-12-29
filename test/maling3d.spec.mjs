// Tallene fra målingen av hakking i 3D (public/maaltall.js)
import { describe, expect, it } from "vitest";
import { bildeTall, turTekst } from "../public/maaltall.js";

const JEVNT = Array.from({ length: 99 }, () => ({ ms: 16, fliser: 0 }));

describe("måling av hakking i 3D", () => {
	it("skiller et jevnt bilde fra et hakk, og ser at hakket kom med et kartbilde", () => {
		const t = bildeTall([...JEVNT, { ms: 216, fliser: 1 }]);
		expect(t).toMatchObject({ p50: 16, p95: 16, lengst: 216, hakkMedFlis: 100, alleMedFlis: 1 });
		expect(t.perSek).toBe(56);
		expect(t.hakkPerMin).toBe(33);
	});
	it("tåler en tur uten hakk og en tur uten bilder", () => {
		expect(bildeTall(JEVNT)).toMatchObject({ hakkPerMin: 0, hakkMedFlis: 0 });
		expect(bildeTall([])).toBeNull();
	});
	it("sier fra når siden ble lastet på nytt midt i en tur", () => {
		expect(turTekst("Egen tråd", { avbrutt: true })).toBe("Egen tråd: siden lastet på nytt underveis");
	});
});
