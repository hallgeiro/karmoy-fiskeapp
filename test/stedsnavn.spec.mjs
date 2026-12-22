import { describe, expect, it } from "vitest";
import { erNummerNavn, navnFraTreff, stedVed } from "../public/stedsnavn.js";

const treff = (navn, meter, nord, øst, type = "Vann") => ({
	meterFraPunkt: meter,
	navneobjekttype: type,
	stedstatus: "aktiv",
	representasjonspunkt: { nord, øst },
	stedsnavn: [
		{ skrivemåte: `${navn}, gammel`, skrivemåtestatus: "godkjent" },
		{ skrivemåte: navn, skrivemåtestatus: "godkjent og prioritert" },
	],
});
const punkt = { lng: 5.27, lat: 59.2385 };

describe("navnFraTreff", () => {
	it("bruker navnet alene når punktet ligger på stedet", () => {
		expect(navnFraTreff(punkt, { navn: [treff("Vaulen", 40, 59.2386, 5.2702)] })).toEqual({ navn: "Vaulen", sted: { navn: "Vaulen", lng: 5.2702, lat: 59.2386 } });
	});

	it("sier hvilken side av nærmeste sted punktet ligger på", () => {
		const svar = { navn: [treff("Nedre Buadalsvatnet", 392, 59.24171, 5.26718), treff("Strigvatnet", 312, 59.2413, 5.27)] };
		expect(navnFraTreff(punkt, svar)).toEqual({ navn: "sør for Strigvatnet", sted: { navn: "Strigvatnet", lng: 5.27, lat: 59.2413 } });
		expect(navnFraTreff(punkt, { navn: [treff("Storhaug", 300, 59.2385, 5.2753)] }).navn).toBe("vest for Storhaug");
	});

	it("hopper over veinavn og gir null uten treff", () => {
		expect(navnFraTreff(punkt, { navn: [treff("Stavavegen", 20, 59.2385, 5.27, "Adressenavn")] })).toBeNull();
		expect(navnFraTreff(punkt, { navn: [] })).toBeNull();
		expect(navnFraTreff(punkt, null)).toBeNull();
	});
});

describe("stedVed", () => {
	it("spør Kartverket om punktet og gir null når oppslaget feiler", async () => {
		let adresse = "";
		const hent = async (url) => {
			adresse = url;
			return { ok: true, json: async () => ({ navn: [treff("Vaulen", 10, 59.2385, 5.27)] }) };
		};
		expect((await stedVed(punkt, hent)).navn).toBe("Vaulen");
		expect(adresse).toContain("nord=59.23850&ost=5.27000&koordsys=4258");
		expect(await stedVed(punkt, async () => ({ ok: false }))).toBeNull();
		expect(await stedVed(punkt, async () => Promise.reject(new Error("uten nett")))).toBeNull();
	});
});

describe("erNummerNavn", () => {
	it("kjenner igjen punkter uten eget navn", () => {
		expect(erNummerNavn("Punkt 3")).toBe(true);
		expect(erNummerNavn("Punkt")).toBe(true);
		expect(erNummerNavn("Punktet")).toBe(false);
		expect(erNummerNavn("sør for Strigvatnet")).toBe(false);
	});
});
