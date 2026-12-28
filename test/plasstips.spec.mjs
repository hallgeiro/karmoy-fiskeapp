import { beforeEach, describe, expect, it } from "vitest";
import { antallTips, hentPlasstips, sendPlasstips, tipsAdvarselHtml, tipsSkjemaHtml, tipsSomPlass } from "../public/plasstips.js";
import { sjøArterHtml, sjøInfoHtml, sjøMerkeHtml } from "../public/sjofiske.js";
import { tegnforklaringHtml, statusRader } from "../public/tegnforklaring.js";

const TIPS = [
	{ id: 7, kommune: "tysvaer", navn: "Kaien i Hervik", tekst: "Dypt rett utenfor. Sei og lyr om kvelden.", lat: 59.33, lng: 5.62, dato: "2026-12-22" },
	{ id: 8, kommune: "bokn", navn: "Svaberget", tekst: "Makrell om sommeren.", lat: 59.2, lng: 5.45, dato: "2026-12-22" },
];
const svar = (data, status = 200) => async () => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

/** Et lite localStorage for testene (Node har ikke et som virker uten oppsett). */
function lagLager() {
	const verdier = new Map();
	return { getItem: (k) => verdier.get(k) ?? null, setItem: (k, v) => verdier.set(k, String(v)), removeItem: (k) => verdier.delete(k) };
}

beforeEach(() => {
	globalThis.localStorage = lagLager();
});

describe("godkjente tips om fiskeplasser", () => {
	it("blir sjøplasser i kommunen som er valgt, med egen id og merket som tips", async () => {
		const plasser = await hentPlasstips("tysvaer", svar({ tips: TIPS }));
		expect(plasser).toEqual([{ id: "tips-7", navn: "Kaien i Hervik", annet: "Dypt rett utenfor. Sei og lyr om kvelden.", adkomst: "", lat: 59.33, lng: 5.62, tips: true, dato: "2026-12-22" }]);
		expect(antallTips([...plasser, { id: "sjo-1" }])).toBe(1);
	});

	it("bruker kopien fra forrige gang uten nett, og tom liste når ingenting er hentet", async () => {
		const utenNett = async () => {
			throw new TypeError("Failed to fetch");
		};
		expect(await hentPlasstips("bokn", utenNett)).toEqual([]);
		await hentPlasstips("bokn", svar({ tips: TIPS }));
		expect((await hentPlasstips("bokn", utenNett)).map((p) => p.navn)).toEqual(["Svaberget"]);
		// Testserveren har ikke serverdelen: et svar som ikke er listen, rører ikke kopien
		expect((await hentPlasstips("bokn", svar({ feil: "Finnes ikke." }, 404))).map((p) => p.navn)).toEqual(["Svaberget"]);
	});

	it("vises med eget merke og advarsel, og artene er fra tipset", () => {
		const p = { ...tipsSomPlass(TIPS[0]), sjø: true };
		const html = sjøInfoHtml(p);
		expect(sjøMerkeHtml(p)).toContain("Tips fra en bruker");
		expect(html).toContain("Ikke kontrollert mot en kilde");
		expect(html).toContain("Dypt rett utenfor.");
		expect(html).not.toContain("kommunens kart");
		expect(sjøArterHtml(p, [], [])).toContain("Fra tipset om plassen.");
		expect(tipsAdvarselHtml({ dato: "" })).not.toContain("undefined");
	});

	it("setter teksten fra brukeren inn uten HTML", () => {
		const html = sjøInfoHtml({ ...tipsSomPlass({ ...TIPS[0], tekst: "<img src=x onerror=alert(1)>" }), sjø: true });
		expect(html).not.toContain("<img");
	});
});

describe("å sende et tips", () => {
	const TIPSET = { kommune: "tysvaer", navn: "Kaien i Hervik", tekst: "Dypt rett utenfor.", lat: 59.33, lng: 5.62 };

	it("sender bare kommunen, navnet, teksten og punktet", async () => {
		let sendt;
		const hent = async (adresse, valg) => {
			sendt = { adresse, valg };
			return new Response(JSON.stringify({ ok: true, status: "venter" }), { status: 201 });
		};
		const { ok, melding } = await sendPlasstips(TIPSET, hent);
		expect(ok).toBe(true);
		expect(melding).toContain("når appens eier har godkjent det");
		expect(sendt.adresse).toBe("/api/plasstips");
		expect(JSON.parse(sendt.valg.body)).toEqual(TIPSET);
		expect(sendt.valg.headers.Authorization).toBeUndefined();
	});

	it("sender eierens nøkkel med fra eierens enhet, og sier at tipset er lagt ut", async () => {
		localStorage.setItem("godkjennNokkel", " hemmelig ");
		let hoder;
		const hent = async (_adresse, valg) => {
			hoder = valg.headers;
			return new Response(JSON.stringify({ ok: true, status: "godkjent" }), { status: 201 });
		};
		expect((await sendPlasstips(TIPSET, hent)).melding).toContain("lagt ut");
		expect(hoder.Authorization).toBe("Bearer hemmelig");
	});

	it("sier fra uten å sende når navn eller tekst mangler, og viser serverens forklaring", async () => {
		const skalIkkeKalles = async () => {
			throw new Error("skulle ikke sendt");
		};
		expect((await sendPlasstips({ ...TIPSET, navn: " " }, skalIkkeKalles)).melding).toBe("Skriv hva stedet heter.");
		expect((await sendPlasstips({ ...TIPSET, tekst: "" }, skalIkkeKalles)).melding).toBe("Skriv litt om plassen.");
		expect(await sendPlasstips(TIPSET, svar({ feil: "For mange tips i dag. Prøv igjen i morgen." }, 429))).toEqual({ ok: false, melding: "For mange tips i dag. Prøv igjen i morgen." });
		expect((await sendPlasstips(TIPSET, skalIkkeKalles)).melding).toContain("Fikk ikke kontakt");
	});

	it("skjemaet sier hva som sendes, og ber om ikke å skrive navn på personer", () => {
		const html = tipsSkjemaHtml();
		expect(html).toContain("ikke hvem du er eller hvor du er");
		expect(html).toContain("Ikke skriv navn eller telefonnummer");
		expect(html).toContain('maxlength="500"');
	});
});

describe("tips i tegnforklaringen", () => {
	const felles = { rader: statusRader(false), antall: {}, skjulte: new Set(), antallSjø: 4 };
	it("viser knappen og antall tips bare når sjøfiske er på", () => {
		const på = tegnforklaringHtml({ ...felles, visSjø: true, antallSjøTips: 2 });
		expect(på).toContain("data-tips-plass");
		expect(på).toContain("ikke kontrollert mot en kilde (2)");
		expect(på).toContain("sjøfiskeplasser (4)");
		const utenTips = tegnforklaringHtml({ ...felles, visSjø: true });
		expect(utenTips).toContain("data-tips-plass");
		expect(utenTips).not.toContain("Tips fra brukere");
		expect(tegnforklaringHtml({ ...felles, visSjø: false, antallSjøTips: 2 })).not.toContain("data-tips-plass");
		expect(tegnforklaringHtml({ ...felles, visSjø: true, harSjø: false })).not.toContain("data-tips-plass");
	});
});
