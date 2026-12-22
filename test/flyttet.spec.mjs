// Den gamle adressen sender videre til den nye, med sti, #-del og valgt kommune.
import { describe, expect, it } from "vitest";
import { nyAdresse } from "../public/flyttet.js";
import { APP_ADRESSE, GAMLE_ADRESSER } from "../public/kommuner.js";

const GAMMEL = GAMLE_ADRESSER[0];
const sted = (deler) => ({ origin: GAMMEL, pathname: "/", search: "", hash: "", ...deler });

describe("nyAdresse", () => {
	it("sender forsiden på den gamle adressen til den nye", () => {
		expect(nyAdresse(sted({}), null)).toBe(`${APP_ADRESSE}/`);
	});

	it("tar med stien, #-delen og den valgte kommunen", () => {
		expect(nyAdresse(sted({ hash: "#vann-s365076" }), "bokn")).toBe(`${APP_ADRESSE}/?kommune=bokn#vann-s365076`);
		expect(nyAdresse(sted({ pathname: "/3d", search: "?vann=s1" }), "bokn")).toBe(`${APP_ADRESSE}/3d?vann=s1&kommune=bokn`);
	});

	it("gjør ingenting på den nye adressen eller lokalt", () => {
		expect(GAMLE_ADRESSER).not.toContain(APP_ADRESSE);
		expect(nyAdresse(sted({ origin: APP_ADRESSE }), "bokn")).toBeNull();
		expect(nyAdresse(sted({ origin: "http://localhost:8787" }), null)).toBeNull();
	});
});
