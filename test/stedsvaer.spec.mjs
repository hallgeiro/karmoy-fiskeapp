// Været de neste timene i infoboksen (public/stedsvaer.js).
import { describe, expect, it } from "vitest";
import { farevarselHtml, farevarselLinje, gyldigeFarevarsler, stedsværHtml, værBolker } from "../public/stedsvaer.js";

const TIME = 3600000;
const START = Date.UTC(2026, 11, 23, 0);
/** Et varsel på 48 timer der tallene følger timen, så summene er lette å regne etter. */
const varsel = (endring = {}) => {
	const timer = Array.from({ length: 48 }, (_, i) => i);
	return { tider: timer.map((i) => START + i * TIME), temp: timer, nedbør: timer.map((i) => i / 10), vind: timer, kast: timer.map((i) => i + 5), ...endring };
};

describe("værBolker", () => {
	it("begynner i timen vi er i, og samler nedbøren i de tre timene etterpå", () => {
		const bolker = værBolker(varsel(), START + 10 * TIME + 40 * 60000);
		expect(bolker).toHaveLength(4);
		expect(bolker[0]).toMatchObject({ fra: START + 10 * TIME, temp: 10, vind: 12, kast: 17 });
		// Nedbøren kl. 11, 12 og 13 gjelder timene før klokkeslettet: 1,1 + 1,2 + 1,3
		expect(bolker[0].nedbør).toBeCloseTo(3.6);
		expect(bolker[1].fra).toBe(START + 13 * TIME);
	});

	it("tar ikke med timer varselet ikke dekker, og gir ingenting når det er for gammelt", () => {
		expect(værBolker(varsel(), START + 43 * TIME)).toHaveLength(1);
		expect(værBolker(varsel(), START + 60 * TIME)).toEqual([]);
	});

	it("lar tall som mangler, være ukjente i stedet for null", () => {
		expect(værBolker(varsel({ kast: null, nedbør: null, temp: null }), START)[0]).toMatchObject({ kast: null, nedbør: null, temp: null });
	});
});

describe("stedsværHtml", () => {
	it("uthever sterke vindkast og viser kilden", () => {
		const html = stedsværHtml(varsel(), { nå: START + 10 * TIME });
		expect(html).toContain('<small class="sterk">kast 17</small>');
		expect(html).toContain("Open-Meteo");
		expect(stedsværHtml(varsel({ nedbør: varsel().tider.map(() => 0) }), { nå: START })).toContain("Opphold");
	});

	it("sier fra når varselet er lagret og gjelder kommunen, og når det ikke finnes noe varsel", () => {
		expect(stedsværHtml(varsel({ fraCache: true, hentet: START }), { nå: START + TIME })).toContain("siste lagrede varsel for hele Karmøy kommune");
		expect(stedsværHtml(null)).toContain("Fikk ikke hentet været");
	});
});

describe("farevarsler", () => {
	/** Samme form som svaret fra MetAlerts 2.0 (lest 2026-12-23), forkortet. */
	const lag = (egenskaper, fra = 1, til = 9) => ({
		type: "Feature",
		when: { interval: [START + fra * TIME, START + til * TIME].map((ms) => new Date(ms).toISOString()) },
		properties: { status: "Actual", type: "Alert", riskMatrixColor: "Yellow", eventAwarenessName: "Kuling", area: "Obrestad - Karmøy", description: "Sørlig stiv kuling.", instruction: "La båten ligge.", web: "https://www.met.no/kuling", ...egenskaper },
	});

	it("tar med det som gjelder eller kommer, alvorligste først, og ikke det som er over, avlyst eller en øvelse", () => {
		const varsler = gyldigeFarevarsler([lag({}), lag({ riskMatrixColor: "Red", eventAwarenessName: "Ekstremt vær" }, 5), lag({}, 0, 1), lag({ type: "Cancel" }), lag({ status: "Test" })], START + 2 * TIME);
		expect(varsler.map((v) => v.eventAwarenessName)).toEqual(["Ekstremt vær", "Kuling"]);
	});

	it("viser nivå, tid og kilde, og setter teksten trygt inn", () => {
		const html = farevarselHtml(gyldigeFarevarsler([lag({ description: "<img src=x>", web: "javascript:alert(1)" })], START));
		expect(html).toContain("Kuling, gult nivå");
		expect(html).toContain("Fra onsdag kl. 02:00 til onsdag kl. 10:00");
		expect(html).toContain("&lt;img");
		expect(html).not.toContain("javascript:");
	});

	it("skiller mellom ingen varsler og at de ikke kunne hentes", () => {
		expect(farevarselLinje([])).toContain("Ingen farevarsler her nå");
		expect(farevarselLinje(null)).toContain("Fikk ikke sjekket");
	});
});
