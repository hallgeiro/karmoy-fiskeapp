// Forslaget til kommune ut fra posisjon: oppslaget hos Kartverket og teksten brukeren får.
import { describe, expect, it } from "vitest";
import { forslagstekst, kommuneVed } from "../public/kommunepunkt.js";

/** Et `fetch` som svarer med `kropp`, og husker adressen det ble spurt om. */
function falskHent(kropp, status = 200) {
	const hent = async (url) => {
		hent.url = url;
		return new Response(JSON.stringify(kropp), { status });
	};
	return hent;
}

const BOKN = { lat: 59.21, lng: 5.44 };

describe("kommuneVed", () => {
	it("spør Kartverket med punktet i WGS84 og finner kommunen i lista", async () => {
		const hent = falskHent({ kommunenavn: "Bokn", kommunenummer: "1145" });
		const funn = await kommuneVed(BOKN, hent);
		expect(hent.url).toBe("https://ws.geonorge.no/kommuneinfo/v1/punkt?nord=59.21000&ost=5.44000&koordsys=4326");
		expect(funn.kommune.id).toBe("bokn");
	});

	it("gir navnet, men ingen kommune, utenfor Haugalandet", async () => {
		expect(await kommuneVed({ lat: 58.97, lng: 5.73 }, falskHent({ kommunenavn: "Stavanger", kommunenummer: "1103" }))).toEqual({ navn: "Stavanger", kommune: null });
	});

	it("gir null ved feil, uten nett og til havs", async () => {
		expect(await kommuneVed(BOKN, falskHent({}, 404))).toBeNull();
		expect(await kommuneVed(BOKN, falskHent({}))).toBeNull();
		expect(
			await kommuneVed(BOKN, async () => {
				throw new TypeError("uten nett");
			}),
		).toBeNull();
	});
});

describe("forslagstekst", () => {
	const bokn = { id: "bokn", navn: "Bokn", klar: true };

	it("ber brukeren trykke på kommunen når den er klar og ikke valgt", () => {
		expect(forslagstekst({ navn: "Bokn", kommune: bokn }, "karmoy")).toBe("Du er i Bokn. Trykk på Bokn i lista for å bytte.");
	});

	it("sier fra når kommunen alt er valgt, ikke er klar, eller ikke er med i appen", () => {
		expect(forslagstekst({ navn: "Bokn", kommune: bokn }, "bokn")).toBe("Du er i Bokn, som er valgt.");
		expect(forslagstekst({ navn: "Etne", kommune: { id: "etne", navn: "Etne", klar: false } }, "karmoy")).toContain("ikke klar");
		expect(forslagstekst({ navn: "Stavanger", kommune: null }, "karmoy")).toContain("appen ikke dekker");
		expect(forslagstekst(null, "karmoy")).toBe("Fant ikke kommunen din. Velg i lista.");
	});
});
