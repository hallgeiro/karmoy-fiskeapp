import { describe, expect, it } from "vitest";
import { feilkilde, kobleFeilfanger, skalMeldes } from "../public/feilfanger.js";

describe("skalMeldes", () => {
	it("melder vanlige feil", () => {
		expect(skalMeldes("TypeError Cannot read properties of undefined (reading 'navn')")).toBe(true);
		expect(skalMeldes("Error Databasen kunne ikke starte")).toBe(true);
	});
	it("hopper over støy fra nettleseren og nettfeil", () => {
		for (const t of ["ResizeObserver loop limit exceeded", "Script error.", "TypeError Failed to fetch", "TypeError Load failed", "AbortError The operation was aborted.", "TimeoutError signal timed out", "TypeError NetworkError when attempting to fetch resource."])
			expect(skalMeldes(t), t).toBe(false);
	});
});

describe("feilkilde", () => {
	it("gir filnavnet uten sti og endelse", () => {
		expect(feilkilde("https://karmoyfiske.hallgeirolsen.com/turkart.js")).toBe("turkart");
		expect(feilkilde("http://localhost:8787/vendor/sqlite/index.mjs")).toBe("index");
		expect(feilkilde("", "TypeError: x\n    at tegn (https://eksempel.no/3d-lys.js:12:3)\n    at https://eksempel.no/app.js:1:1")).toBe("3d-lys");
	});
	it("gir tom tekst når kilden ikke er kjent, og aldri annet enn små bokstaver, tall og bindestrek", () => {
		expect(feilkilde("", "")).toBe("");
		expect(feilkilde(undefined, undefined)).toBe("");
		expect(feilkilde("https://x.no/Min_Fil.js")).toBe("minfil");
		expect(feilkilde(`https://x.no/${"a".repeat(80)}.js`)).toHaveLength(40);
	});
});

describe("kobleFeilfanger", () => {
	function oppsett() {
		const mål = new EventTarget();
		const vist = [];
		const telt = [];
		let klokke = 0;
		kobleFeilfanger({ vis: (t) => vist.push(t), tell: (hva, id) => telt.push([hva, id]), mål, nå: () => klokke });
		const feil = (felt) => mål.dispatchEvent(Object.assign(new Event("error"), felt));
		const avvist = (reason) => mål.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason }));
		return { vist, telt, feil, avvist, gå: (ms) => (klokke += ms) };
	}

	it("viser en melding og teller bare filnavnet", () => {
		const o = oppsett();
		o.feil({ message: "Uncaught TypeError: x er ikke en funksjon", filename: "https://x.no/turkart.js", error: new TypeError("x er ikke en funksjon") });
		expect(o.vist).toHaveLength(1);
		expect(o.vist[0]).toContain("Noe gikk galt");
		expect(o.telt).toEqual([["feil", "turkart"]]);
	});

	it("tar også løfter som feiler uten at noen tar seg av det", () => {
		const o = oppsett();
		const e = new Error("Databasen svarte ikke");
		e.stack = "Error: Databasen svarte ikke\n    at kall (https://x.no/db.js:40:9)";
		o.avvist(e);
		o.avvist("bare en tekst");
		expect(o.telt).toEqual([["feil", "db"], ["feil", ""]]);
	});

	it("sier ingenting om nettfeil og bilder som ikke lot seg laste", () => {
		const o = oppsett();
		o.avvist(new TypeError("Failed to fetch"));
		o.avvist(Object.assign(new Error("signal timed out"), { name: "TimeoutError" }));
		o.feil({});
		expect(o.vist).toEqual([]);
		expect(o.telt).toEqual([]);
	});

	it("viser meldingen høyst hvert halve minutt og teller høyst fem feil per åpning", () => {
		const o = oppsett();
		for (let i = 0; i < 8; i++) o.feil({ message: "feil", filename: "/app.js" });
		expect(o.vist).toHaveLength(1);
		expect(o.telt).toHaveLength(5);
		o.gå(31_000);
		o.feil({ message: "feil", filename: "/app.js" });
		expect(o.vist).toHaveLength(2);
		expect(o.telt).toHaveLength(5);
	});
});
