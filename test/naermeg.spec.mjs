import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { delLenke } from "../public/del.js";
import { nærmesteFørst } from "../public/naermeg.js";
import { statusRader } from "../public/tegnforklaring.js";
import { topplisteHtml } from "../public/toppliste.js";
import { turlisteHtml } from "../public/turer.js";
import { vannlisteHtml } from "../public/vannliste.js";

const HER = { lng: 5.3, lat: 59.3 };
const NÆR = { id: "s1", navn: "Østre", lng: 5.3, lat: 59.301, arter: [], kat: "ukjent" };
const FJERN = { id: "s2", navn: "Aust", lng: 5.3, lat: 59.32, arter: [], kat: "fiskekort" };

describe("Nærmest meg", () => {
	it("sorterer etter avstand og lar stedene ellers være urørt", () => {
		const ut = nærmesteFørst([FJERN, NÆR], HER);
		expect(ut.map((s) => [s.id, s.avstand])).toEqual([["s1", "110 m unna"], ["s2", "2,2 km unna"]]);
		expect(FJERN.avstand).toBeUndefined();
	});
	it("vannlista og topplista får én åpen gruppe med avstanden først i linja", () => {
		const vann = vannlisteHtml([FJERN, NÆR], { rader: statusRader(false), kategori: (v) => v.kat, nær: HER });
		expect(vann.match(/data-gruppe="/g)).toHaveLength(1);
		expect(vann).toContain('data-gruppe="naer" open');
		expect(vann.indexOf("Østre")).toBeLessThan(vann.indexOf("Aust"));
		expect(vann).toContain("<small>110 m unna · ");
		const topper = topplisteHtml([{ ...FJERN, id: "t2", moh: 200, type: "fjell" }, { ...NÆR, id: "t1", moh: 10, type: "ås" }], { nær: HER });
		expect(topper.indexOf("Østre")).toBeLessThan(topper.indexOf("Aust"));
		expect(topper).toContain("110 m unna · ca. 10 moh.");
	});
	it("turlista har alle turene fra den vanlige lista, de nærmeste først", () => {
		const les = (fil) => JSON.parse(readFileSync(new URL(`../public/data/karmoy/${fil}.json`, import.meta.url)));
		const [data, forslag] = [les("turer"), les("turforslag")];
		const knapper = (html) => [...html.matchAll(/data-(?:tur-rute|forslag|egen-tur)="([^"]+)"/g)].map((m) => m[1]);
		const start = forslag.turer.find((t) => t.id === "martasetra-fra-vea").linje[0];
		const html = turlisteHtml(data, [], forslag, [], null, { nær: { lng: start[0], lat: start[1] }, visAlle: true });
		expect(knapper(html).sort()).toEqual(knapper(turlisteHtml(data, [], forslag)).sort());
		expect(knapper(html)[0]).toBe("martasetra-fra-vea");
	});
});

describe("lenken som deles", () => {
	it("har med kommunen og stedet", () => {
		expect(delLenke({ kommune: "etne", anker: "#vann-s123" })).toBe("https://turogfisk.no/?kommune=etne#vann-s123");
	});
	it("bruker 3D-lenken for turer uten adresse i kartet", () => {
		expect(delLenke({ kommune: "bokn", anker: "", lenke3d: "/3d.html?gatur=5.3,59.2&navn=Min%20tur" })).toContain("/3d.html?gatur=5.3%2C59.2&navn=Min+tur&kommune=bokn");
		expect(delLenke({ kommune: "bokn", anker: "" })).toBeNull();
		// Id-en til en egen tur eller en tur fra en bruker gjelder bare på enheten, så punktene deles
		for (const anker of ["#egentur-3", "#fellestur-3"]) {
			expect(delLenke({ kommune: "bokn", anker, lenke3d: "/3d.html?gatur=5.3,59.2" })).toBe("https://turogfisk.no/3d.html?gatur=5.3%2C59.2&kommune=bokn");
		}
	});
});
