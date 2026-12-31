import { describe, expect, it } from "vitest";
import { håndter, sjekkArt, sjekkTur } from "../worker/index.js";
import { lagD1 } from "./hjelp/d1.mjs";

const NÅ = new Date("2026-12-21T10:00:00Z");
const NØKKEL = "hemmelig-test-nokkel";
const lagEnv = () => ({ DB: lagD1(), ADMIN_NOKKEL: NØKKEL });

function kall(env, metode, sti, kropp, { ip = "1.2.3.4", nøkkel, origin } = {}) {
	const hoder = { "CF-Connecting-IP": ip, "Content-Type": "application/json" };
	if (nøkkel) hoder.Authorization = `Bearer ${nøkkel}`;
	if (origin) hoder.Origin = origin;
	const req = new Request(`https://karmoyfiske.hallgeirolsen.com${sti}`, { method: metode, headers: hoder, body: kropp === undefined ? undefined : JSON.stringify(kropp) });
	return håndter(req, env, NÅ);
}

const SEI = { art: "sei", sted: "sjo-5", stedsnavn: "Sandve", dag: "2026-12-20" };
const TUR = {
	navn: "Rundt Fotvatnet",
	punkter: [{ lng: 5.2, lat: 59.3, navn: "Start", vann: "s1" }, { lng: 5.21, lat: 59.31 }],
	linje: [[5.2, 59.3], [5.205, 59.305], [5.21, 59.31]],
	km: 1.4,
};

describe("sjekkArt og sjekkTur", () => {
	it("godtar en vanlig melding og retter skrivemåten av arten", () => {
		expect(sjekkArt(SEI, NÅ)).toEqual({ art: "Sei", sted: "sjo-5", stedsnavn: "Sandve", dag: "2026-12-20", ny: true, vekt_gram: null });
		expect(sjekkArt({ ...SEI, ny: false }, NÅ).ny).toBe(false);
	});
	it("avviser ukjent art, sted, dato fram i tid og for gamle datoer", () => {
		expect(() => sjekkArt({ ...SEI, art: "Hai" }, NÅ)).toThrow("Ukjent art");
		expect(() => sjekkArt({ ...SEI, sted: "../x" }, NÅ)).toThrow("Ukjent sted");
		expect(() => sjekkArt({ ...SEI, dag: "2026-12-22" }, NÅ)).toThrow("innen siste år");
		expect(() => sjekkArt({ ...SEI, dag: "2025-01-01" }, NÅ)).toThrow("innen siste år");
	});
	it("tar bort HTML-tegn og styretegn fra navn", () => {
		expect(sjekkArt({ ...SEI, stedsnavn: "<b>Sandve</b>\n" }, NÅ).stedsnavn).toBe("b Sandve /b");
	});
	it("sender bare navn og posisjon for punktene, og avviser turer utenfor Karmøy", () => {
		const t = sjekkTur(TUR);
		expect(t.punkter).toEqual([{ lng: 5.2, lat: 59.3, navn: "Start" }, { lng: 5.21, lat: 59.31, navn: "Punkt 2" }]);
		expect(() => sjekkTur({ ...TUR, linje: [[10.7, 59.9], [10.8, 59.9]] })).toThrow("utenfor området appen dekker");
		expect(() => sjekkTur({ ...TUR, km: 500 })).toThrow("Lengden");
		expect(() => sjekkTur({ ...TUR, navn: "x".repeat(61) })).toThrow("for lang");
	});
});

describe("artsmeldinger", () => {
	it("vises ikke før eieren har godkjent, og så for alle med antall meldinger", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/art", SEI)).status).toBe(201);
		expect((await kall(env, "POST", "/api/art", { ...SEI, dag: "2026-12-19" }, { ip: "5.6.7.8" })).status).toBe(201);
		expect(await (await kall(env, "GET", "/api/arter")).json()).toEqual({ steder: {}, vekt: {} });

		const venter = await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json();
		expect(venter.arter).toMatchObject([{ sted: "sjo-5", art: "Sei", stedsnavn: "Sandve", antall: 2, forst: "2026-12-19", sist: "2026-12-20" }]);

		expect((await kall(env, "POST", "/api/admin/vurder", { type: "art", sted: "sjo-5", art: "Sei", status: "godkjent" }, { nøkkel: NØKKEL })).status).toBe(200);
		const arter = await (await kall(env, "GET", "/api/arter")).json();
		expect(arter.steder).toEqual({ "sjo-5": [{ art: "Sei", antall: 2, sist: "2026-12-20" }] });
	});

	it("summerer vekten av de veide fangstene per sted og art, uten avviste arter", async () => {
		const env = lagEnv();
		const ørret = { art: "Ørret", sted: "s123643", stedsnavn: "Aksnesvatnet", dag: "2026-12-20", ny: false };
		for (const vekt_gram of [300, 500, undefined]) expect((await kall(env, "POST", "/api/art", { ...ørret, vekt_gram })).status).toBe(201);
		await kall(env, "POST", "/api/art", { ...ørret, art: "Karpe", ny: true, vekt_gram: 900 });
		await kall(env, "POST", "/api/admin/vurder", { type: "art", sted: "s123643", art: "Karpe", status: "avvist" }, { nøkkel: NØKKEL });
		expect((await (await kall(env, "GET", "/api/arter")).json()).vekt).toEqual({ s123643: [{ art: "Ørret", sum: 800, antall: 2 }] });
	});

	it("avviser en vekt som ikke kan stemme", async () => {
		for (const vekt_gram of [0, -5, 1.5, "300", 60_000]) expect((await kall(lagEnv(), "POST", "/api/art", { ...SEI, vekt_gram })).status).toBe(400);
	});

	it("avviste arter vises ikke, selv om de meldes igjen", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/art", SEI);
		await kall(env, "POST", "/api/admin/vurder", { type: "art", sted: "sjo-5", art: "Sei", status: "avvist" }, { nøkkel: NØKKEL });
		const svar = await (await kall(env, "POST", "/api/art", SEI)).json();
		expect(svar.status).toBe("avvist");
		expect((await (await kall(env, "GET", "/api/arter")).json()).steder).toEqual({});
		expect((await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json()).arter).toEqual([]);
	});

	it("har fartsgrense per IP-adresse og lagrer ikke IP-en", async () => {
		const env = lagEnv();
		const statuser = [];
		for (let i = 0; i < 31; i++) statuser.push((await kall(env, "POST", "/api/art", SEI)).status);
		expect(statuser.slice(0, 30).every((s) => s === 201)).toBe(true);
		expect(statuser[30]).toBe(429);
		expect((await kall(env, "POST", "/api/art", SEI, { ip: "9.9.9.9" })).status).toBe(201);
		const alt = JSON.stringify(env.DB.sql.prepare("SELECT * FROM teller").all());
		expect(alt).not.toContain("1.2.3.4");
	});

	it("avviser skriving fra andre nettsider", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/art", SEI, { origin: "https://ondsinnet.example" })).status).toBe(403);
	});
});

describe("fangstrapporter", () => {
	it("kjente arter vises i rapporten med en gang uten å gå til godkjenning", async () => {
		const env = lagEnv();
		const ørret = { art: "Ørret", sted: "s123643", stedsnavn: "Aksnesvatnet", ny: false };
		await kall(env, "POST", "/api/art", { ...ørret, dag: "2026-12-20" });
		await kall(env, "POST", "/api/art", { ...ørret, dag: "2026-12-19" });
		await kall(env, "POST", "/api/art", { ...ørret, dag: "2026-12-01" }); // for gammel for rapporten
		const nå = await (await kall(env, "GET", "/api/naa")).json();
		expect(nå.fangster).toEqual({ s123643: [{ art: "Ørret", antall: 2, sist: "2026-12-20" }] });
		const venter = await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json();
		expect(venter.arter).toEqual([]);
		expect(venter.rapporter).toHaveLength(3);
		expect(venter.rapporter[0].stedsnavn).toBe("Aksnesvatnet");
	});
	it("avviste arter er ikke med, og eieren kan slette en rapport", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/art", SEI);
		await kall(env, "POST", "/api/admin/vurder", { type: "art", sted: "sjo-5", art: "Sei", status: "avvist" }, { nøkkel: NØKKEL });
		expect((await (await kall(env, "GET", "/api/naa")).json()).fangster).toEqual({});
		const { rapporter } = await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json();
		expect((await kall(env, "POST", "/api/admin/vurder", { type: "melding", id: rapporter[0].id, status: "slett" }, { nøkkel: NØKKEL })).status).toBe(200);
		expect((await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json()).rapporter).toEqual([]);
	});
});

describe("varsler om forhold", () => {
	const IS = { sted: "s123643", stedsnavn: "Aksnesvatnet", type: "is" };
	it("vises med en gang, telles opp når flere melder det samme, og kan skjules av eieren", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/varsel", IS)).status).toBe(201);
		await kall(env, "POST", "/api/varsel", IS, { ip: "5.5.5.5" });
		const { varsler } = await (await kall(env, "GET", "/api/naa")).json();
		expect(varsler.s123643).toMatchObject([{ type: "is", antall: 2, utloper: "2026-12-28T10:00:00.000Z" }]);
		const id = varsler.s123643[0].id;
		await kall(env, "POST", "/api/admin/vurder", { type: "varsel", id, status: "slett" }, { nøkkel: NØKKEL });
		expect((await (await kall(env, "GET", "/api/naa")).json()).varsler).toEqual({});
	});
	it("bare faste typer, og varselet går ut av seg selv", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/varsel", { ...IS, type: "fritekst" })).status).toBe(400);
		await kall(env, "POST", "/api/varsel", { ...IS, type: "parkering" });
		const senere = new Request("https://karmoyfiske.hallgeirolsen.com/api/naa");
		const svar = await (await håndter(senere, env, new Date("2026-12-23T10:00:00Z"))).json();
		expect(svar.varsler).toEqual({});
	});
});

describe("rettinger", () => {
	const RETT = { sted: "s123643", stedsnavn: "Aksnesvatnet", felt: "adkomst", tekst: "Bommen ved\nparkeringen er stengt <b>" };
	it("vises først når eieren har godkjent dem, uten HTML", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/retting", RETT)).status).toBe(201);
		expect((await (await kall(env, "GET", "/api/rettinger")).json()).steder).toEqual({});
		const { rettinger } = await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json();
		expect(rettinger).toMatchObject([{ felt: "adkomst", stedsnavn: "Aksnesvatnet", tekst: "Bommen ved parkeringen er stengt b" }]);
		await kall(env, "POST", "/api/admin/vurder", { type: "retting", id: rettinger[0].id, status: "godkjent" }, { nøkkel: NØKKEL });
		const { steder } = await (await kall(env, "GET", "/api/rettinger")).json();
		expect(steder.s123643).toMatchObject([{ felt: "adkomst", tekst: "Bommen ved parkeringen er stengt b" }]);
	});
	it("avviser ukjente felt og for lang tekst", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/retting", { ...RETT, felt: "pris" })).status).toBe(400);
		expect((await kall(env, "POST", "/api/retting", { ...RETT, tekst: "x".repeat(501) })).status).toBe(400);
	});
});

describe("tips om fiskeplasser", () => {
	const TIPS = { kommune: "tysvaer", navn: "Kaien i Hervik", tekst: "Dypt rett utenfor kaien.\nRing Ola <b>", lat: 59.3312345, lng: 5.6198765 };
	const venter = async (env) => (await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json()).plasstips;
	const godkjente = async (env) => (await (await kall(env, "GET", "/api/plasstips")).json()).tips;

	it("vises først når eieren har godkjent det, uten HTML og med avrundet posisjon", async () => {
		const env = lagEnv();
		const svar = await kall(env, "POST", "/api/plasstips", TIPS);
		expect(svar.status).toBe(201);
		expect((await svar.json()).status).toBe("venter");
		expect(await godkjente(env)).toEqual([]);
		const [t] = await venter(env);
		expect(t).toMatchObject({ kommune: "tysvaer", navn: "Kaien i Hervik", tekst: "Dypt rett utenfor kaien. Ring Ola b", lat: 59.33123, lng: 5.61988 });
		expect((await kall(env, "POST", "/api/admin/vurder", { type: "plasstips", id: t.id, status: "godkjent" })).status).toBe(401);
		expect((await kall(env, "POST", "/api/admin/vurder", { type: "plasstips", id: t.id, status: "godkjent" }, { nøkkel: NØKKEL })).status).toBe(200);
		// Datoen er dagen eieren godkjente tipset (D1 skriver tiden i UTC)
		const iDag = new Date().toISOString().slice(0, 10);
		expect(await godkjente(env)).toMatchObject([{ id: t.id, kommune: "tysvaer", navn: "Kaien i Hervik", dato: iDag }]);
		// «Skjul igjen» tar det bort for alle
		await kall(env, "POST", "/api/admin/vurder", { type: "plasstips", id: t.id, status: "venter" }, { nøkkel: NØKKEL });
		expect(await godkjente(env)).toEqual([]);
	});

	it("eieren kan rette navnet og teksten før godkjenning, og avviste tips vises ikke", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/plasstips", TIPS);
		await kall(env, "POST", "/api/plasstips", { ...TIPS, navn: "Tull", lat: 59.4 });
		const [a, b] = await venter(env);
		await kall(env, "POST", "/api/admin/vurder", { type: "plasstips", id: a.id, status: "godkjent", navn: "Hervik kai", tekst: "Dypt rett utenfor kaien." }, { nøkkel: NØKKEL });
		await kall(env, "POST", "/api/admin/vurder", { type: "plasstips", id: b.id, status: "avvist" }, { nøkkel: NØKKEL });
		expect(await godkjente(env)).toMatchObject([{ navn: "Hervik kai", tekst: "Dypt rett utenfor kaien." }]);
		expect((await kall(env, "POST", "/api/admin/vurder", { type: "plasstips", id: a.id, status: "godkjent", navn: "", tekst: "x" }, { nøkkel: NØKKEL })).status).toBe(400);
	});

	it("samme tips to ganger blir ett, og tips fra eieren vises med en gang", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/plasstips", TIPS);
		expect((await kall(env, "POST", "/api/plasstips", { ...TIPS, navn: "kaien i hervik", lat: 59.3313 })).status).toBe(200);
		expect(await venter(env)).toHaveLength(1);
		const fraEier = await kall(env, "POST", "/api/plasstips", { ...TIPS, navn: "Svaberget", lat: 59.34 }, { nøkkel: NØKKEL });
		expect((await fraEier.json()).status).toBe("godkjent");
		expect(await godkjente(env)).toMatchObject([{ navn: "Svaberget" }]);
	});

	it("avviser ukjent kommune, punkt utenfor området, manglende og for lang tekst", async () => {
		const env = lagEnv();
		const status = async (endring) => (await kall(env, "POST", "/api/plasstips", { ...TIPS, ...endring })).status;
		expect(await status({ kommune: "oslo" })).toBe(400);
		expect(await status({ lat: 59.91, lng: 10.75 })).toBe(400);
		expect(await status({ lat: null })).toBe(400);
		expect(await status({ navn: " " })).toBe(400);
		expect(await status({ tekst: "x".repeat(501) })).toBe(400);
		expect(await status({ navn: "x".repeat(61) })).toBe(400);
		expect(await venter(env)).toEqual([]);
	});

	it("har fartsgrense per IP-adresse, lagrer ikke IP-en og teller med i det som venter", async () => {
		const env = lagEnv();
		const statuser = [];
		for (let i = 0; i < 6; i++) statuser.push((await kall(env, "POST", "/api/plasstips", { ...TIPS, navn: `Plass ${i}` })).status);
		expect(statuser).toEqual([201, 201, 201, 201, 201, 429]);
		expect(await (await kall(env, "GET", "/api/admin/venter-antall", undefined, { nøkkel: NØKKEL })).json()).toEqual({ antall: 5, maks: 300 });
		expect(JSON.stringify(env.DB.sql.prepare("SELECT * FROM plasstips").all())).not.toContain("1.2.3.4");
		expect(Object.keys(env.DB.sql.prepare("SELECT * FROM plasstips").get()).sort()).toEqual(["id", "kommune", "lat", "lng", "mottatt", "navn", "status", "tekst", "vurdert"]);
	});

	it("arter og varsler kan meldes på en godkjent tipsplass", async () => {
		const env = lagEnv();
		expect((await kall(env, "POST", "/api/art", { ...SEI, sted: "tips-7", stedsnavn: "Kaien i Hervik" })).status).toBe(201);
	});
});

describe("statistikk", () => {
	it("teller bruk per dag uten å lagre hvem, og bare eieren ser den", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/telling", { hva: "start" });
		await kall(env, "POST", "/api/telling", { hva: "vann", id: "s123643" }, { ip: "8.8.8.8" });
		await kall(env, "POST", "/api/telling", { hva: "vann", id: "s123643" });
		expect((await kall(env, "POST", "/api/telling", { hva: "spor", id: "x" })).status).toBe(400);
		// Feil i appen: bare navnet på fila, aldri fri tekst
		await kall(env, "POST", "/api/telling", { hva: "feil", id: "turkart" });
		await kall(env, "POST", "/api/telling", { hva: "feil", id: "turkart" });
		await kall(env, "POST", "/api/telling", { hva: "feil", id: "" });
		expect((await kall(env, "POST", "/api/telling", { hva: "feil", id: "TypeError: Ola sin fangst" })).status).toBe(400);
		expect((await kall(env, "GET", "/api/admin/statistikk")).status).toBe(401);
		const st = await (await kall(env, "GET", "/api/admin/statistikk", undefined, { nøkkel: NØKKEL })).json();
		expect(st.perDag).toEqual([{ dag: "2026-12-21", hva: "feil", antall: 3 }, { dag: "2026-12-21", hva: "start", antall: 1 }, { dag: "2026-12-21", hva: "vann", antall: 2 }]);
		expect(st.feil).toEqual([{ fil: "turkart", antall: 2, sist: "2026-12-21" }, { fil: "", antall: 1, sist: "2026-12-21" }]);
		expect(st.mest).toEqual([{ hva: "vann", id: "s123643", navn: "s123643", antall: 2 }]);
		expect(Object.keys(env.DB.sql.prepare("SELECT * FROM telling").all()[0])).toEqual(["dag", "hva", "id", "antall"]);
	});
});

describe("eierens nøkkel kan ikke gjettes ved å prøve seg fram", () => {
	const venter = (env, valg) => kall(env, "GET", "/api/admin/venter", undefined, valg);

	it("stopper alle forsøk fra samme IP etter 20 feil nøkler, også med riktig nøkkel", async () => {
		const env = lagEnv();
		for (let i = 0; i < 20; i++) expect((await venter(env, { nøkkel: `gjett-${i}` })).status).toBe(401);
		const stoppet = await venter(env, { nøkkel: "gjett-21" });
		expect(stoppet.status).toBe(429);
		expect((await stoppet.json()).feil).toContain("For mange forsøk");
		expect((await venter(env, { nøkkel: NØKKEL })).status).toBe(429);
		// En annen IP (eieren hjemme) er ikke berørt, og dagen etter er grensen borte
		expect((await venter(env, { nøkkel: NØKKEL, ip: "9.9.9.9" })).status).toBe(200);
		const iMorgen = new Request("https://karmoyfiske.hallgeirolsen.com/api/admin/venter", { headers: { "CF-Connecting-IP": "1.2.3.4", Authorization: `Bearer ${NØKKEL}` } });
		expect((await håndter(iMorgen, env, new Date(NÅ.getTime() + 864e5))).status).toBe(200);
	});

	it("teller ikke kall uten nøkkel, og riktig nøkkel bruker ikke opp forsøk", async () => {
		const env = lagEnv();
		for (let i = 0; i < 25; i++) expect((await venter(env)).status).toBe(401);
		for (let i = 0; i < 25; i++) expect((await venter(env, { nøkkel: NØKKEL })).status).toBe(200);
		// IP-adressen lagres ikke: bare en hash
		expect(JSON.stringify(env.DB.sql.prepare("SELECT * FROM teller").all())).not.toContain("1.2.3.4");
	});
});

describe("felles toppliste", () => {
	const KODE = "a".repeat(32);
	const ANNEN = "b".repeat(32);
	const liste = async (env) => (await (await kall(env, "GET", "/api/toppliste")).json()).liste;

	it("kallenavnet vises først når eieren har godkjent det; nytt antall gjelder med en gang", async () => {
		const env = lagEnv();
		const svar = await kall(env, "POST", "/api/toppliste", { kode: KODE, navn: "Fjellgeita", antall: 3 });
		expect(svar.status).toBe(201);
		expect((await svar.json()).status).toBe("venter");
		expect(await liste(env)).toEqual([]);
		const { kallenavn } = await (await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).json();
		expect(kallenavn).toMatchObject([{ navn: "Fjellgeita", antall: 3 }]);
		await kall(env, "POST", "/api/admin/vurder", { type: "kallenavn", id: kallenavn[0].id, status: "godkjent" }, { nøkkel: NØKKEL });
		expect(await liste(env)).toEqual([{ navn: "Fjellgeita", antall: 3 }]);
		expect((await (await kall(env, "POST", "/api/toppliste", { kode: KODE, navn: "Fjellgeita", antall: 5 })).json()).status).toBe("godkjent");
		expect(await liste(env)).toEqual([{ navn: "Fjellgeita", antall: 5 }]);
		// Nytt kallenavn må godkjennes på nytt
		expect((await (await kall(env, "POST", "/api/toppliste", { kode: KODE, navn: "Geita", antall: 5 })).json()).status).toBe("venter");
		expect(await liste(env)).toEqual([]);
	});

	it("et kallenavn kan bare brukes av én, sorteres etter antall, og avmelding fjerner raden", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/toppliste", { kode: KODE, navn: "Eier", antall: 2 }, { nøkkel: NØKKEL });
		expect((await kall(env, "POST", "/api/toppliste", { kode: ANNEN, navn: "eier", antall: 9 })).status).toBe(409);
		await kall(env, "POST", "/api/toppliste", { kode: ANNEN, navn: "Toppen", antall: 9 }, { nøkkel: NØKKEL });
		expect(await liste(env)).toEqual([{ navn: "Toppen", antall: 9 }, { navn: "Eier", antall: 2 }]);
		expect((await (await kall(env, "POST", "/api/toppliste", { kode: ANNEN, fjern: true })).json()).status).toBe("fjernet");
		expect(await liste(env)).toEqual([{ navn: "Eier", antall: 2 }]);
	});

	it("avviser ugyldig kode, for kort kallenavn, HTML og umulige antall", async () => {
		const env = lagEnv();
		for (const kropp of [{ kode: "x", navn: "Ola", antall: 1 }, { kode: KODE, navn: "A", antall: 1 }, { kode: KODE, navn: "Ola", antall: -1 }, { kode: KODE, navn: "Ola", antall: 5000 }, { kode: KODE, navn: "x".repeat(21), antall: 1 }])
			expect((await kall(env, "POST", "/api/toppliste", kropp)).status).toBe(400);
		await kall(env, "POST", "/api/toppliste", { kode: KODE, navn: "<b>Ola</b>", antall: 1 }, { nøkkel: NØKKEL });
		expect((await liste(env))[0].navn).not.toMatch(/[<>]/);
	});
});

describe("turer", () => {
	it("en innmeldt tur vises først når eieren har godkjent den", async () => {
		const env = lagEnv();
		const { id } = await (await kall(env, "POST", "/api/tur", TUR)).json();
		expect((await (await kall(env, "GET", "/api/turer")).json()).turer).toEqual([]);
		await kall(env, "POST", "/api/admin/vurder", { type: "tur", id, status: "godkjent" }, { nøkkel: NØKKEL });
		const { turer } = await (await kall(env, "GET", "/api/turer")).json();
		expect(turer).toMatchObject([{ id, navn: "Rundt Fotvatnet", km: 1.4, linje: TUR.linje }]);
		expect(turer[0].punkter[0]).not.toHaveProperty("vann");
	});

	it("en tur fra eieren vises for alle med en gang, og samme tur to ganger blir én", async () => {
		const env = lagEnv();
		const første = await kall(env, "POST", "/api/tur", TUR, { nøkkel: NØKKEL });
		expect(første.status).toBe(201);
		const { id, status } = await første.json();
		expect(status).toBe("godkjent");
		expect((await (await kall(env, "POST", "/api/tur", TUR, { nøkkel: NØKKEL })).json()).id).toBe(id);
		const { turer } = await (await kall(env, "GET", "/api/turer")).json();
		expect(turer).toMatchObject([{ id, navn: "Rundt Fotvatnet" }]);
		// Med feil nøkkel går turen til godkjenning som for alle andre
		expect((await (await kall(env, "POST", "/api/tur", { ...TUR, navn: "Annen" }, { nøkkel: "feil" })).json()).status).toBe("venter");
	});

	it("når eieren sletter en egen tur, forsvinner den delte kopien; andre kan ikke slette", async () => {
		const env = lagEnv();
		await kall(env, "POST", "/api/tur", TUR, { nøkkel: NØKKEL });
		const slett = { navn: TUR.navn, linje: TUR.linje };
		expect((await kall(env, "POST", "/api/admin/slett-tur", slett, { nøkkel: "feil" })).status).toBe(401);
		expect((await (await kall(env, "GET", "/api/turer")).json()).turer).toHaveLength(1);
		expect(await (await kall(env, "POST", "/api/admin/slett-tur", slett, { nøkkel: NØKKEL })).json()).toMatchObject({ ok: true, slettet: 1 });
		expect((await (await kall(env, "GET", "/api/turer")).json()).turer).toEqual([]);
	});

	it("gir 400 med forklaring for ugyldige turer", async () => {
		const res = await kall(lagEnv(), "POST", "/api/tur", { ...TUR, punkter: [] });
		expect(res.status).toBe(400);
		expect((await res.json()).feil).toMatch(/punkter/);
	});
});

describe("tallet til eierens knapp", () => {
	it("teller arter, turer, rettinger og kallenavn som venter, og krever nøkkelen", async () => {
		const env = lagEnv();
		const antall = async () => (await kall(env, "GET", "/api/admin/venter-antall", undefined, { nøkkel: NØKKEL })).json();
		expect(await antall()).toEqual({ antall: 0, maks: 300 });
		expect((await kall(env, "POST", "/api/art", SEI)).status).toBe(201);
		expect((await kall(env, "POST", "/api/tur", TUR)).status).toBe(201);
		expect(await antall()).toEqual({ antall: 2, maks: 300 });
		expect((await kall(env, "POST", "/api/admin/vurder", { type: "art", sted: "sjo-5", art: "Sei", status: "godkjent" }, { nøkkel: NØKKEL })).status).toBe(200);
		expect(await antall()).toEqual({ antall: 1, maks: 300 });
		expect((await kall(env, "GET", "/api/admin/venter-antall")).status).toBe(401);
	});
});

describe("eierens sider", () => {
	it("krever riktig nøkkel, og virker ikke uten at nøkkelen er satt", async () => {
		const env = lagEnv();
		expect((await kall(env, "GET", "/api/admin/venter")).status).toBe(401);
		expect((await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: "feil" })).status).toBe(401);
		expect((await kall({ DB: env.DB }, "GET", "/api/admin/venter", undefined, { nøkkel: "" })).status).toBe(401);
		expect((await (await kall({ DB: env.DB }, "GET", "/api/admin/venter", undefined, { nøkkel: "x" })).json()).feil).toMatch(/ikke lagt inn/);
		// Linjeskift som fulgte med da nøkkelen ble limt inn i Cloudflare
		expect((await kall({ ...env, ADMIN_NOKKEL: `${NØKKEL}\n` }, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).status).toBe(200);
		expect((await kall(env, "GET", "/api/admin/venter", undefined, { nøkkel: NØKKEL })).status).toBe(200);
	});
	it("ukjente adresser gir 404", async () => {
		expect((await kall(lagEnv(), "GET", "/api/finnes-ikke")).status).toBe(404);
	});
});
