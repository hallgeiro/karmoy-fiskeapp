import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { TUR_FARGE, TUR_UTEN_NAVN_FARGE, forslagFakta, kommuneturLengde, kommuneturOppgitt, navngitteRuter, ruteDeler, ruteFakta, ruteLinje, ruteNr, turFarge, turlisteHtml, turNavn } from "../public/turer.js";

/** Tre biter av en rundtur, lagret i tilfeldig rekkefølge og retning, og én bit uten navn. */
const DATA = {
	deler: [
		{ linje: [[2, 0], [2, 2]] }, // B: høyre side, oppover
		{ linje: [[0, 0], [2, 0]] }, // A: bunnen, mot høyre
		{ linje: [[0, 2], [2, 2]] }, // C: toppen, men lagret fra venstre mot høyre
		{ linje: [[5, 5], [6, 6]] },
	],
	ruter: [
		{ navn: "Testrunden", deler: [0, 1, 2], km: 6 },
		{ navn: null, deler: [3], km: 1 },
	],
};

describe("turstier: farger og linja å fly langs", () => {
	it("gir navngitte ruter én farge og stier uten navn en dempet farge", () => {
		expect(turFarge(DATA, 1)).toBe(TUR_FARGE);
		expect(turFarge(DATA, 3)).toBe(TUR_UTEN_NAVN_FARGE);
	});

	it("setter sammen bitene i rekkefølge fra en ende, og snur dem som peker feil vei", () => {
		const linje = ruteLinje(DATA, 0);
		// Fra en ende (0,0 eller 0,2) rundt til den andre, uten hopp og uten doble punkter
		const start = JSON.stringify(linje[0]);
		expect(["[0,0]", "[0,2]"]).toContain(start);
		expect(linje).toHaveLength(4);
		for (let i = 1; i < linje.length; i++) expect(Math.abs(linje[i][0] - linje[i - 1][0]) + Math.abs(linje[i][1] - linje[i - 1][1])).toBe(2);
		expect(ruteLinje(DATA, 3)).toEqual([[5, 5], [6, 6]]);
	});
});

/** To ruter som deler en stibit (nr. 1), og en rute uten navn. */
const DELT = {
	deler: [{ linje: [[0, 0], [1, 0]] }, { linje: [[1, 0], [2, 0]] }, { linje: [[2, 0], [3, 0]] }, { linje: [[9, 9], [9, 8]] }],
	ruter: [
		{ navn: "Store runden", deler: [0, 1, 2], km: 3, gradering: "G", type: "NT", vedlikehold: "Turlaget" },
		{ navn: "Lille runden", deler: [1], km: 1, gradering: null, type: null, vedlikehold: null },
		{ navn: null, deler: [3], km: 0.5 },
	],
};

describe("turlista og valgt rute", () => {
	it("velger ruta fra lista også når stibiten hører til flere ruter", () => {
		expect(ruteNr(DELT, 1)).toBe(0);
		expect(ruteNr(DELT, 1, 1)).toBe(1);
		expect(ruteDeler(DELT, 1, 1)).toEqual([1]);
		expect(turNavn(DELT, 1)).toBe("Store runden / Lille runden");
		expect(turNavn(DELT, 1, 1)).toBe("Lille runden");
		// En rute biten ikke hører til, gir standardruta
		expect(ruteNr(DELT, 3, 0)).toBe(-1);
		expect(ruteDeler(DELT, 3)).toEqual([3]);
	});

	it("lister bare navngitte ruter, sortert på navn, med fakta", () => {
		expect(navngitteRuter(DELT).map((r) => [r.navn, r.nr])).toEqual([
			["Lille runden", 1],
			["Store runden", 0],
		]);
		expect(ruteFakta(DELT.ruter[0])).toBe("3 km · Grønn – enkel · Natursti");
		expect(ruteFakta(DELT.ruter[1])).toBe("1 km · Gradering ikke oppgitt");
	});

	it("viser egne turer først og escaper navnet", () => {
		const html = turlisteHtml(DELT, [{ id: 7, navn: "<b>Min</b>", km: 2.5 }]);
		expect(html.indexOf("Mine turer")).toBeLessThan(html.indexOf("Merkede turer"));
		expect(html).toContain('data-egen-tur="7"');
		expect(html).toContain("&lt;b&gt;Min&lt;/b&gt;");
		expect(html).toContain('data-tur-rute="1"');
		expect(turlisteHtml(null, [])).toContain("Ingen ennå");
	});
});

describe("turforslag", () => {
	const punkt = (navn) => ({ navn, lng: 5, lat: 59 });
	it("sier om turen er én vei eller rundtur, og hva kilden oppgir", () => {
		expect(forslagFakta({ km: 6, oppgitt: { km: 6.1, tur_retur: false }, punkter: [punkt("Vea"), punkt("Martasetrå")] })).toBe("Ca. 6 km én vei · oppgitt 6,1 km");
		expect(forslagFakta({ km: 2.5, oppgitt: { km: 6.3, tur_retur: true }, punkter: [punkt("A"), punkt("B")] })).toBe("Ca. 2,5 km én vei · oppgitt 6,3 km tur/retur");
		expect(forslagFakta({ km: 3, oppgitt: null, punkter: [punkt("A"), punkt("B"), punkt("A")] })).toBe("Ca. 3 km rundtur");
	});

	it("står mellom dine turer og Kartverkets i lista", () => {
		const html = turlisteHtml(DELT, [], { turer: [{ id: "x-y", navn: "Til Y", km: 1, oppgitt: null, punkter: [punkt("X"), punkt("Y")] }] });
		expect(html.indexOf("Mine turer")).toBeLessThan(html.indexOf("Turforslag"));
		expect(html.indexOf("Turforslag")).toBeLessThan(html.indexOf("Merkede turer"));
		expect(html).toContain('data-forslag="x-y"');
		expect(turlisteHtml(DELT, [], null)).not.toContain("Turforslag");
	});
});

describe("kommunens turer (kommuneturer.json)", () => {
	const tur = (ekstra) => ({ id: "v-olen-a", gruppe: "olen", navn: "A", moh: 538, gradering: "B", tilrettelagt: false, tid: "3 timer", oppgitt: { km: 7, slag: "rundtur" }, km: 6.4, rundtur: true, mål: "A", linje: [[5.8, 59.6], [5.81, 59.61]], ...ekstra });
	const KOMMUNE = {
		kilde: { navn: "Vindafjord kommune", lenke: "https://www.vindafjord.kommune.no/turar/", kart: "https://kommunekart.com/klient/vindafjord/turkart" },
		antall_hos_kommunen: 5,
		grupper: [{ id: "olen", navn: "Ølen", lenke: "https://x/olen/" }, { id: "bjoa", navn: "Bjoa", lenke: "https://x/bjoa/" }, { id: "vats", navn: "Vats", lenke: "https://x/vats/" }],
		turer: [tur(), tur({ id: "v-olen-b", navn: "<b>B</b>", rundtur: false, km: 2.6, gradering: null, oppgitt: { km: 5.2, slag: "tr" } }), tur({ id: "v-vats-c", gruppe: "vats", navn: "C" })],
	};

	it("skiller lengden appen har målt, fra det kommunen oppgir", () => {
		expect(kommuneturLengde(tur())).toBe("Ca. 6,4 km rundtur");
		expect(kommuneturLengde(tur({ rundtur: false, km: 2.6 }))).toBe("Ca. 2,6 km én vei");
		expect(kommuneturOppgitt(tur())).toBe("Kommunen oppgir 7 km · 3 timer · Blå – middels · 538 moh.");
		expect(kommuneturOppgitt(tur({ oppgitt: { km: 5.2, slag: "tr" }, tid: null, gradering: null, moh: null, tilrettelagt: true }))).toBe("Kommunen oppgir 5,2 km tur/retur · tilrettelagt");
		expect(kommuneturOppgitt(tur({ oppgitt: { km: 3, slag: "en_vei" }, tid: null, gradering: "G", moh: null }))).toBe("Kommunen oppgir 3 km én vei · Grønn – enkel");
	});

	it("står i turlista med én nedtrekk per bygd som har turer, i kommunens rekkefølge", () => {
		const html = turlisteHtml(DELT, [], null, [], KOMMUNE);
		expect(html).toContain("Turer fra Vindafjord kommune");
		expect(html.match(/<details class="tur-gruppe">/g)).toHaveLength(2);
		expect(html.indexOf("Ølen")).toBeLessThan(html.indexOf("Vats"));
		expect(html).not.toContain("Bjoa");
		expect(html).toContain("2 turer");
		expect(html).toContain("1 tur<");
		expect(html).toContain('data-forslag="v-olen-b"');
		expect(html).toContain("&lt;b&gt;B&lt;/b&gt;");
		expect(html).toContain("3 av 5 turer er med");
		expect(html.indexOf("Mine turer")).toBeLessThan(html.indexOf("Turer fra Vindafjord kommune"));
		expect(html.indexOf("Turer fra Vindafjord kommune")).toBeLessThan(html.indexOf("Merkede turer"));
		expect(turlisteHtml(DELT, [], null, [], null)).not.toContain("tur-gruppe");
	});

	const DATA_ROT = new URL("../public/data/", import.meta.url).pathname;
	const filer = readdirSync(DATA_ROT).map((id) => `${DATA_ROT}${id}/kommuneturer.json`).filter((f) => existsSync(f));
	it.each(filer)("%s har turer med gruppe, lengde og en linje inne i kommunen", async (fil) => {
		const data = JSON.parse(readFileSync(fil, "utf8"));
		const id = fil.split("/").at(-2);
		const { IMPORT_BOKS } = await import(`../public/kommuner/${id}.js`);
		expect(data.kilde.lenke).toMatch(/^https:\/\//);
		expect(data.kilde.kart).toMatch(/^https:\/\//);
		expect(data.turer.length).toBeGreaterThan(0);
		expect(data.antall_hos_kommunen).toBeGreaterThanOrEqual(data.turer.length);
		const grupper = new Map(data.grupper.map((g) => [g.id, g]));
		for (const g of data.grupper) expect(g.lenke, g.navn).toMatch(/^https:\/\//);
		expect(new Set(data.turer.map((t) => t.id)).size).toBe(data.turer.length);
		for (const t of data.turer) {
			expect(grupper.has(t.gruppe), t.navn).toBe(true);
			expect(t.navn, t.id).toBeTruthy();
			expect(t.mål, t.id).toBeTruthy();
			expect(t.km, t.id).toBeGreaterThan(0);
			expect(["tr", "rundtur", "en_vei"], t.id).toContain(t.oppgitt.slag);
			expect([null, "G", "B", "R"], t.id).toContain(t.gradering);
			expect(t.linje.length, t.id).toBeGreaterThan(1);
			// Lengden skal stemme med kommunens innen 15 % (MAKS_AVVIK i scripts/hent-kommuneturer.py), med avrunding
			const sammenlign = t.oppgitt.slag === "tr" ? 2 * t.km : t.km;
			expect(Math.abs(sammenlign / t.oppgitt.km - 1), t.id).toBeLessThan(0.2);
			for (const [lng, lat] of t.linje) {
				expect(lng >= IMPORT_BOKS.vest && lng <= IMPORT_BOKS.øst && lat >= IMPORT_BOKS.sør && lat <= IMPORT_BOKS.nord, `${t.id} ${lng},${lat}`).toBe(true);
			}
		}
	});
});

describe("turforslag.json for hver kommune", () => {
	for (const k of KOMMUNER.filter((k) => k.klar)) {
		it(`${k.id}: hver tur har navn, kilde, punkter og en trase`, () => {
			const { turer } = JSON.parse(readFileSync(`public/data/${k.id}/turforslag.json`, "utf8"));
			expect(new Set(turer.map((t) => t.id)).size).toBe(turer.length);
			for (const t of turer) {
				expect(t.id, t.navn).toMatch(/^[a-z0-9-]+$/);
				expect(t.kilde?.navn, t.navn).toBeTruthy();
				expect(t.km, t.navn).toBeGreaterThan(0);
				expect(t.punkter.length, t.navn).toBeGreaterThanOrEqual(2);
				expect(t.linje.length, t.navn).toBeGreaterThanOrEqual(2);
			}
		});
	}
});

describe("Karmøymarsjen", () => {
	it("går fra Kopervik til Skudeneshavn over Søre Sålefjell og Røyningsbu, og lengden stemmer med linja", () => {
		const { turer } = JSON.parse(readFileSync("public/data/karmoy/turforslag.json", "utf8"));
		const tur = turer.find((t) => t.id === "karmoymarsjen");
		expect(tur.punkter.map((p) => p.navn)).toEqual(["Karmøyhallen", "Søre Sålefjell", "Burmavegen", "Røyningsbu", "Skudehallen"]);
		const meter = ([a, b], [c, d]) => Math.hypot((c - a) * 111_320 * Math.cos((b * Math.PI) / 180), (d - b) * 111_320);
		const steg = tur.linje.slice(1).map((p, i) => meter(tur.linje[i], p));
		expect(steg.reduce((sum, m) => sum + m, 0) / 1000).toBeCloseTo(tur.km, 0);
		// Lengste steg er en rett del av Burmavegen (301 m); lengre betyr at linja ikke følger sti eller vei
		expect(Math.max(...steg)).toBeLessThan(400);
	});
});
