// Sjekken etter publisering (scripts/sjekk-publisert.mjs) prøves her mot en etterlignet nettside,
// så en feil i sjekken selv ikke gir falsk trygghet.
import { describe, expect, it } from "vitest";
import { flisFor, kjørSjekker, lagSjekker, ventPåVersjon, versjonstall } from "../scripts/sjekk-publisert.mjs";
import { APP_NAVN } from "../public/kommune.js";
import { KOMMUNER } from "../public/kommuner.js";

const ADRESSE = "https://eksempel.test";

/** Svarene en frisk app gir, per sti. */
const FRISK = {
	"/": { kropp: `<html><title>${APP_NAVN}</title></html>` },
	"/sw.js": { kropp: "const SHELL_FILES = [];" },
	"/kommuner.js": { kropp: "export const KOMMUNER = [];" },
	// Vanndataene for hver kommune som kan velges, så en ny kommune ikke krever en ny linje her
	...Object.fromEntries(KOMMUNER.filter((k) => k.klar).map((k) => [`/data/${k.id}/seed.sql`, { kropp: "INSERT INTO ferskvann VALUES (1);" }])),
	"/3d": { kropp: "<html></html>" },
	"/godkjenn": { kropp: "<html></html>", hoder: { "content-security-policy": "default-src 'self'; script-src 'self'" } },
	"/finnes-ikke-sjekk": { status: 404, kropp: "Fant ikke siden" },
	"/api/turer": { kropp: JSON.stringify({ turer: [] }) },
	"/api/arter": { kropp: JSON.stringify({ steder: {} }) },
};

/** En etterlignet fetch: svarer fra `sider`, kartbilder som bilde, og 404 på resten. */
const hentFra = (sider) => async (adresse) => {
	const sti = new URL(adresse).pathname;
	if (sti.startsWith("/fliser/") && !(sti in sider)) return new Response("png", { headers: { "content-type": "image/png" } });
	const side = sider[sti];
	if (!side) return new Response("mangler", { status: 404 });
	return new Response(side.kropp, { status: side.status ?? 200, headers: side.hoder ?? {} });
};

describe("sjekken etter publisering", () => {
	it("leser tallet i versjonen", () => {
		expect(versjonstall("1.0.512")).toBe(512);
		expect(versjonstall("1.0.513+")).toBe(513);
		expect(versjonstall("ukjent")).toBeNull();
		expect(versjonstall(undefined)).toBeNull();
	});

	it("finner kartbildet over et punkt", () => {
		expect(flisFor([5.25, 59.28], 10)).toEqual({ z: 10, x: 526, y: 301 });
	});

	it("er grønn når alt svarer som ventet", async () => {
		const svar = await kjørSjekker({ adresse: ADRESSE, hent: hentFra(FRISK) });
		expect(svar.filter((r) => !r.ok)).toEqual([]);
		expect(svar).toHaveLength(lagSjekker().length);
	});

	it("sier fra når serveren er nede", async () => {
		const svar = await kjørSjekker({ adresse: ADRESSE, hent: hentFra({ ...FRISK, "/api/turer": { status: 500, kropp: "feil" } }) });
		expect(svar.filter((r) => !r.ok).map((r) => r.tekst)).toEqual(["/api/turer ga status 500, ventet 200"]);
	});

	it("sier fra når en adresse som ikke finnes, gir forsiden", async () => {
		const svar = await kjørSjekker({ adresse: ADRESSE, hent: hentFra({ ...FRISK, "/finnes-ikke-sjekk": FRISK["/"] }) });
		expect(svar.filter((r) => !r.ok).map((r) => r.navn)).toEqual(["en adresse som ikke finnes"]);
	});

	it("sier fra når godkjenningssiden mangler sikkerhetsreglene, og når kartbildet ikke er et bilde", async () => {
		const flis = lagSjekker().find((s) => s.sti.startsWith("/fliser/")).sti;
		const svar = await kjørSjekker({ adresse: ADRESSE, hent: hentFra({ ...FRISK, "/godkjenn": { kropp: "<html></html>" }, [flis]: { kropp: "<html></html>", hoder: { "content-type": "text/html" } } }) });
		expect(svar.filter((r) => !r.ok).map((r) => r.navn)).toEqual(["godkjenningssiden med sikkerhetsregler", "et kartbilde"]);
	});

	it("sier fra når nettet feiler, uten å stoppe de andre spørringene", async () => {
		const svar = await kjørSjekker({ adresse: ADRESSE, hent: async () => Promise.reject(new Error("uten nett")) });
		expect(svar.every((r) => !r.ok && r.tekst.includes("uten nett"))).toBe(true);
	});

	describe("venter på versjonen", () => {
		/** En klokke som går bare når sjekken sover. */
		const klokke = () => {
			let t = 0;
			return { nå: () => t, sov: async (ms) => void (t += ms) };
		};
		const versjonsvar = (versjon) => new Response(JSON.stringify({ versjon, commit: "abc1234" }));

		it("godtar versjonen som ventes, og en nyere", async () => {
			expect((await ventPåVersjon({ adresse: ADRESSE, ventet: 512, hent: async () => versjonsvar("1.0.512"), ...klokke() })).ok).toBe(true);
			expect((await ventPåVersjon({ adresse: ADRESSE, ventet: 512, hent: async () => versjonsvar("1.0.514"), ...klokke() })).ok).toBe(true);
		});

		it("venter til den nye versjonen kommer", async () => {
			let kall = 0;
			const svar = await ventPåVersjon({ adresse: ADRESSE, ventet: 512, hent: async () => versjonsvar(++kall < 4 ? "1.0.510" : "1.0.512"), ...klokke() });
			expect(svar.ok).toBe(true);
			expect(kall).toBe(4);
		});

		it("gir opp etter fristen og sier hva som er ute", async () => {
			const svar = await ventPåVersjon({ adresse: ADRESSE, ventet: 512, hent: async () => versjonsvar("1.0.510"), maksMs: 60_000, pauseMs: 15_000, ...klokke() });
			expect(svar.ok).toBe(false);
			expect(svar.tekst).toContain("v1.0.510");
		});

		it("tåler at nettet feiler underveis", async () => {
			let kall = 0;
			const hent = async () => (++kall < 3 ? Promise.reject(new Error("uten nett")) : versjonsvar("1.0.512"));
			expect((await ventPåVersjon({ adresse: ADRESSE, ventet: 512, hent, ...klokke() })).ok).toBe(true);
		});
	});
});
