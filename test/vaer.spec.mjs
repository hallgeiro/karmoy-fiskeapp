import { describe, expect, it } from "vitest";
import { lesPosisjon, stedsværKilde, svarVær, tidevannKilde, værKilde } from "../worker/vaer.js";
import { KOMMUNER } from "../public/kommuner.js";

const ADRESSE = "https://karmoyfiske.hallgeirolsen.com";
const NÅ = new Date("2026-12-21T10:30:00Z");

/** Enkel hurtigbuffer i minnet, med samme match/put som Cloudflares caches.default. */
function lagCache() {
	const lager = new Map();
	return { lager, match: async (req) => lager.get(req.url)?.clone(), put: async (req, res) => void lager.set(req.url, res) };
}

/** Kilde som teller kallene og svarer med gitt innhold. */
function lagKilde(kropp, type, status = 200) {
	const kall = [];
	return { kall, hent: async (url) => (kall.push(url), new Response(kropp, { status, headers: { "Content-Type": type } })) };
}

const spør = (sti, valg, metode = "GET") => svarVær(new Request(`${ADRESSE}${sti}`, { method: metode }), { nå: NÅ, ...valg });

describe("kildeadressene", () => {
	it("været spør Open-Meteo om samme punkt og felt som appen", () => {
		const url = new URL(værKilde());
		expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
		expect(Object.fromEntries(url.searchParams)).toMatchObject({ latitude: "59.27", longitude: "5.28", timeformat: "unixtime", past_days: "1", forecast_days: "3", wind_speed_unit: "ms" });
		expect(url.searchParams.get("hourly")).toContain("surface_pressure");
	});
	it("tidevannet spør Kartverket fra i går til tre døgn fram", () => {
		const q = new URL(tidevannKilde({ lat: "59.27", lon: "5.28" }, NÅ)).searchParams;
		expect(Object.fromEntries(q)).toMatchObject({ tide_request: "locationdata", lat: "59.27", lon: "5.28", datatype: "TAB", refcode: "CD", fromtime: "2026-12-20T00:00", totime: "2026-12-24T00:00", tzone: "0" });
	});
});

describe("lesPosisjon", () => {
	const pos = (q) => lesPosisjon(new URL(`${ADRESSE}/api/tidevann?${q}`));
	it("runder til to desimaler", () => expect(pos("lat=59.27461&lon=5.28499")).toEqual({ lat: "59.27", lon: "5.28" }));
	it("avviser manglende tall, tekst og steder utenfor Karmøy", () => {
		for (const q of ["", "lat=59.27", "lat=abc&lon=5.2", "lat=59.27&lon=5.2e1", "lat=60.39&lon=5.32", "lat=59.27&lon=10.7"]) expect(pos(q)).toBeNull();
	});
});

describe("svarVær", () => {
	it("lar andre adresser gå videre", async () => {
		expect(await spør("/api/arter")).toBeNull();
	});

	it("henter været én gang og svarer fra bufferen etterpå", async () => {
		const cache = lagCache();
		const kilde = lagKilde('{"hourly":{}}', "application/json; charset=utf-8");
		const første = await spør("/api/vaer?x=1", { cache, hent: kilde.hent });
		expect(første.status).toBe(200);
		expect(første.headers.get("Cache-Control")).toBe("public, max-age=900");
		expect(await første.text()).toBe('{"hourly":{}}');
		expect((await spør("/api/vaer?x=2", { cache, hent: kilde.hent })).status).toBe(200);
		expect(kilde.kall).toEqual([værKilde()]);
	});

	it("været for ett sted lagres per avrundet posisjon, med vindkast, og avvises utenfor området", async () => {
		const cache = lagCache();
		const kilde = lagKilde('{"hourly":{}}', "application/json");
		await spør("/api/vaer?lat=59.271&lon=5.281", { cache, hent: kilde.hent });
		await spør("/api/vaer?lat=59.274&lon=5.284", { cache, hent: kilde.hent });
		expect(kilde.kall).toEqual([stedsværKilde({ lat: "59.27", lon: "5.28" })]);
		expect(kilde.kall[0]).toContain("wind_gusts_10m");
		expect((await spør("/api/vaer?lat=60.39&lon=5.32", { cache, hent: kilde.hent })).status).toBe(400);
	});

	it("farevarslene hentes for den avrundede posisjonen, og appen sier hvem den er", async () => {
		const cache = lagCache();
		const kall = [];
		const hent = async (url, valg) => (kall.push([url, valg.headers]), new Response('{"features":[]}', { headers: { "Content-Type": "application/json" } }));
		await spør("/api/farevarsel?lat=59.271&lon=5.281", { cache, hent });
		const svar = await spør("/api/farevarsel?lat=59.274&lon=5.284", { cache, hent });
		expect(svar.headers.get("Cache-Control")).toBe("public, max-age=300");
		expect(kall).toEqual([["https://api.met.no/weatherapi/metalerts/2.0/current.json?lat=59.27&lon=5.28", { "User-Agent": expect.stringContaining("turogfisk.no") }]]);
	});

	it("tidevann lagres per avrundet posisjon og dag", async () => {
		const cache = lagCache();
		const kilde = lagKilde("<tide/>", "text/xml; charset=utf-8");
		await spør("/api/tidevann?lat=59.271&lon=5.281", { cache, hent: kilde.hent });
		await spør("/api/tidevann?lat=59.274&lon=5.284", { cache, hent: kilde.hent });
		expect(kilde.kall).toHaveLength(1);
		await spør("/api/tidevann?lat=59.40&lon=5.28", { cache, hent: kilde.hent });
		await spør("/api/tidevann?lat=59.271&lon=5.281", { cache, hent: kilde.hent, nå: new Date("2026-12-22T00:10:00Z") });
		expect(kilde.kall).toHaveLength(3);
	});

	it("lagrer ikke feil fra kilden, og avviser ugyldige forespørsler", async () => {
		const cache = lagCache();
		expect((await spør("/api/vaer", { cache, hent: lagKilde("for mange", "application/json", 429).hent })).status).toBe(502);
		expect((await spør("/api/vaer", { cache, hent: lagKilde("<html>", "text/html").hent })).status).toBe(502);
		expect((await spør("/api/vaer", { cache, hent: async () => Promise.reject(new Error("nede")) })).status).toBe(502);
		expect(cache.lager.size).toBe(0);
		expect((await spør("/api/tidevann?lat=1&lon=2", { cache })).status).toBe(400);
		expect((await spør("/api/vaer", { cache }, "POST")).status).toBe(405);
	});
});

describe("vær per kommune", () => {
	it("henter været for kommunen appen spør om, og for Karmøy når eldre versjoner spør uten", async () => {
		const { værKilde, værKommune } = await import("../worker/vaer.js");
		expect(værKommune(new URL("https://x.test/api/vaer")).id).toBe("karmoy");
		const bokn = værKommune(new URL("https://x.test/api/vaer?kommune=bokn"));
		expect(bokn.id).toBe("bokn");
		expect(værKilde(bokn)).toContain("latitude=59.21&longitude=5.44");
		expect(værKilde()).toContain("latitude=59.27&longitude=5.28");
	});

	it("avviser kommuner som ikke finnes eller ikke er klare", async () => {
		const { svarVær, værKommune } = await import("../worker/vaer.js");
		expect(værKommune(new URL("https://x.test/api/vaer?kommune=oslo"))).toBeNull();
		// Kommunene som ennå står som «kommer» (ingen når alle åtte er klare)
		for (const k of KOMMUNER.filter((x) => !x.klar)) expect(værKommune(new URL(`https://x.test/api/vaer?kommune=${k.id}`)), k.navn).toBeNull();
		const svar = await svarVær(new Request("https://x.test/api/vaer?kommune=oslo"));
		expect(svar.status).toBe(400);
	});
});
