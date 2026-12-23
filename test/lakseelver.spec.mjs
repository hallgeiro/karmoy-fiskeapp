// Lakseelvene (public/lakseelver.js): om elva er åpen en dag, og teksten i «Regler & kort».
import { describe, expect, it } from "vitest";
import { LAKSEELVER as ETNE } from "../public/kommuner/etne.js";
import { LAKSEELVER as VINDAFJORD } from "../public/kommuner/vindafjord.js";
import { elvStatus, lakseelverHtml } from "../public/lakseelver.js";

const elv = (liste, navn) => liste.find((e) => e.navn.startsWith(navn));
const dag = (d) => new Date(`${d}T12:00`);

describe("elvStatus", () => {
	it("følger fisketiden, også første og siste dag", () => {
		const mosnes = elv(ETNE, "Mosneselva");
		expect(["2026-06-30", "2026-07-01", "2026-09-15", "2026-09-16"].map((d) => elvStatus(mosnes, dag(d)))).toEqual(["stengt", "åpen", "åpen", "stengt"]);
	});

	it("er stengt på ukedagene elva ikke er åpnet", () => {
		const vikedal = elv(VINDAFJORD, "Vikedalselva");
		// 6. juli 2026 er en mandag
		expect(["2026-07-06", "2026-07-07", "2026-07-08"].map((d) => elvStatus(vikedal, dag(d)))).toEqual(["stengt", "stengt", "åpen"]);
	});

	it("sier ikke «åpen» når forskriften og elveeierlaget er uenige, eller når året er et annet", () => {
		const etne = elv(ETNE, "Etneelva");
		expect(["2026-06-20", "2026-07-10", "2026-08-20", "2026-10-01"].map((d) => elvStatus(etne, dag(d)))).toEqual(["ukjent", "åpen", "ukjent", "stengt"]);
		expect(elvStatus(etne, dag("2027-07-10"))).toBe("ukjent");
		expect(elvStatus(elv(VINDAFJORD, "Oselva"), dag("2027-07-10"))).toBe("ikke åpnet");
	});
});

describe("lakseelverHtml", () => {
	it("viser tid, stengte dager, kvote og kilde, og ber deg sjekke selv året etter", () => {
		const i2026 = lakseelverHtml(VINDAFJORD, { iKommunen: "i Vindafjord", nå: dag("2026-07-08") });
		expect(i2026).toContain("1. juli–15. august");
		expect(i2026).toContain("mandag og tirsdag");
		expect(i2026).toContain("I fisketiden i dag");
		expect(i2026).toContain("lovdata.no");
		const i2027 = lakseelverHtml(VINDAFJORD, { iKommunen: "i Vindafjord", nå: dag("2027-07-08") });
		expect(i2027).toContain("Sjekk fisketiden for 2027");
		expect(i2027).not.toContain("I fisketiden i dag");
	});

	it("sier at ingen elver er åpne der forskriften ikke har noen", () => {
		expect(lakseelverHtml([], { iKommunen: "på Karmøy" })).toContain("Ingen elver på Karmøy er åpne");
	});
});
