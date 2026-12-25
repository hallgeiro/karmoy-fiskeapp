import { describe, expect, it } from "vitest";
import { artListeHtml, artMenyTittel, artSammendrag, artTelling, filterStatusHtml, statusRader, tegnforklaringHtml, toppValgHtml } from "../public/tegnforklaring.js";

describe("tegnforklaringen", () => {
	it("teller arter, flest vann først, og lager teksten på artsmenyen", () => {
		const vann = [{ arter: ["ørret", "abbor"] }, { arter: ["ørret"] }, { arter: [] }];
		expect(artTelling(vann)).toEqual([["ørret", 2], ["abbor", 1]]);
		expect(artSammendrag(new Set())).toBe("");
		expect(artMenyTittel(true, false)).toBe("Arter ferskvann");
		expect(artMenyTittel(false, true)).toBe("Arter sjø");
		expect(artMenyTittel(true, true)).toBe("Alle arter");
		expect(artSammendrag(new Set(["ørret", "abbor"]))).toBe("ørret, abbor");
		expect(artSammendrag(new Set(["ørret", "abbor", "gjedde"]))).toBe("3 valgt");
	});

	it("viser «Din egen merking» bare når brukeren har merket et vann, og tilleggene som av/på", () => {
		expect(statusRader(false).map((r) => r.id)).toEqual(["fiskekort", "forbud", "ukjent"]);
		const html = tegnforklaringHtml({ rader: statusRader(true), antall: { fiskekort: 43 }, skjulte: new Set(["forbud"]), visSjø: true, antallSjø: 96 });
		expect(html).toContain('data-filter="egen"');
		expect(html).toContain('data-filter="forbud" aria-pressed="false"');
		expect(html).toContain("Godkjent fiskevann (43)");
		expect(html).toContain('data-sjo aria-pressed="true"');
		expect(html).toContain("sjøfiskeplasser (96)");
		// Turer og topper ligger under turikonet, ikke i fiskepanelet
		expect(html).not.toContain("data-vis-turliste");
		expect(html).not.toContain("data-topp");
		expect(toppValgHtml(true, 412)).toContain('data-topp aria-pressed="true"');
		expect(toppValgHtml(false, 412)).toContain("topper fra Kartverket (412)");
		expect(toppValgHtml(false, 412, true)).toContain('data-stilag aria-pressed="true"');
		expect(toppValgHtml(false, 412, false)).toContain('data-stilag aria-pressed="false"');
		expect(filterStatusHtml(10, 135, true)).toContain("Viser 10 av 135 vann (vann uten kjente arter skjules)");
	});

	it("har ferskvannsfiske som eget valg med statusradene under, og skjuler dem når valget er av", () => {
		const felles = { rader: statusRader(false), antall: { fiskekort: 43 }, skjulte: new Set(), antallFersk: 135, visSjø: false, antallSjø: 96 };
		const på = tegnforklaringHtml({ ...felles, visFersk: true });
		expect(på).toContain('data-fersk aria-pressed="true"');
		expect(på).toContain("Vann og tjern (135)");
		expect(på.indexOf("data-fersk")).toBeLessThan(på.indexOf('data-filter="fiskekort"'));
		expect(på.indexOf('data-filter="ukjent"')).toBeLessThan(på.indexOf("data-sjo"));
		const av = tegnforklaringHtml({ ...felles, visFersk: false });
		expect(av).toContain('data-fersk aria-pressed="false"');
		expect(av).not.toContain("data-filter=");
		expect(av).toContain("data-sjo");
	});

	it("viser bare artene for det som er valgt: ferskvann, sjø eller begge", () => {
		const fersk = [["ørret", 40]];
		const sjø = [["Lyr", 34]];
		const bareSjø = artListeHtml([], new Set(), sjø);
		expect(bareSjø).toContain('data-art="Lyr"');
		expect(bareSjø).not.toContain("ørret");
		expect(bareSjø).not.toContain("Ferskvann");
		expect(artListeHtml(fersk, new Set(), [])).not.toContain("Lyr");
		expect(artListeHtml([], new Set(), [])).toContain("Slå på «Ferskvannsfiske» eller «Sjøfiske fra land»");
		expect(filterStatusHtml(0, 135, true, { synlige: 34, totalt: 96 }, false)).toContain("Viser 34 av 96 sjøplasser (steder uten kjente arter skjules)");
	});

	it("viser sjøartene i artsmenyen under egen overskrift når sjøfiske er på", () => {
		const fersk = [["ørret", 40]];
		expect(artListeHtml(fersk, new Set())).not.toContain("Sjøfiske fra land");
		const html = artListeHtml(fersk, new Set(["Lyr"]), [["Lyr", 34], ["Sei", 18]]);
		expect(html).toContain("Ferskvann");
		expect(html).toContain("Sjøfiske fra land");
		expect(html).toContain('data-art="Lyr" aria-pressed="true"');
		expect(html).toContain('data-art="Sei" aria-pressed="false"');
		expect(html.indexOf("ørret")).toBeLessThan(html.indexOf("Lyr"));
		expect(filterStatusHtml(3, 135, true, { synlige: 34, totalt: 96 })).toContain("Viser 3 av 135 vann og 34 av 96 sjøplasser");
		expect(filterStatusHtml(130, 135, false, { synlige: 96, totalt: 96 })).toContain("Viser 130 av 135 vann.");
	});
});

describe("tegnforklaringen i en kommune med usikre vann", () => {
	it("viser den oransje raden «Usikkert» bare når kommunen har slike vann", () => {
		expect(statusRader(false).map((r) => r.id)).not.toContain("usikkert");
		const rader = statusRader(false, { harUsikkert: true });
		expect(rader.map((r) => r.id)).toEqual(["fiskekort", "forbud", "usikkert", "ukjent"]);
		expect(rader.find((r) => r.id === "usikkert").pin).toBe("pin-usikkert");
	});
});

describe("tegnforklaringen i en kommune med fritt fiske", () => {
	it("viser «Fritt fiske» og skjuler «Ukjent fiskerett» og sjøfiske når kommunen ikke har det", () => {
		const rader = statusRader(false, { harFritt: true, harUkjent: false });
		expect(rader.map((r) => r.id)).toEqual(["fiskekort", "forbud", "fritt"]);
		expect(rader[0].info).toBe("Fiskekort påbudt");
		const html = tegnforklaringHtml({ rader, antall: { fritt: 33 }, skjulte: new Set(), visSjø: false, antallSjø: 0, harSjø: false });
		expect(html).toContain("Fritt fiske");
		expect(html).toContain("(33)");
		expect(html).not.toContain("Sjøfiske fra land");
	});
});
