// Delte turer skal vises også uten nett (gjennomgangen 2026-12-21, punkt F7): appen lagrer siste
// svar fra /api/turer i nettleserens hurtiglager og bruker kopien når serveren ikke svarer.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

const TUR = { id: 7, navn: "Rundt Aksnesvatnet", km: 2.1, punkter: [], linje: [[5.3, 59.3], [5.31, 59.31]], dato: "2026-12-20" };

/** Et hurtiglager i minnet med det lille appen bruker av Cache Storage. */
function lagHurtiglager() {
	const lagre = new Map();
	return {
		lagre,
		open: async (navn) => {
			if (!lagre.has(navn)) lagre.set(navn, new Map());
			const innhold = lagre.get(navn);
			return { put: async (adresse, svar) => void innhold.set(adresse, await svar.text()), match: async (adresse) => (innhold.has(adresse) ? new Response(innhold.get(adresse)) : undefined) };
		},
	};
}

const svarMed = (kropp, status = 200) => new Response(JSON.stringify(kropp), { status, headers: { "Content-Type": "application/json" } });

describe("delte turer uten nett", () => {
	let deling;
	beforeEach(async () => {
		vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
		vi.stubGlobal("caches", lagHurtiglager());
		deling = await import("../public/deling.js");
	});
	afterEach(() => vi.unstubAllGlobals());

	it("gir tom liste når turene aldri er hentet og nettet er borte", async () => {
		vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("uten nett")));
		expect(await deling.lagredeFellesTurer()).toEqual([]);
		expect(await deling.hentFellesTurer()).toEqual([]);
	});

	it("lagrer turene fra serveren og gir kopien når nettet er borte", async () => {
		vi.stubGlobal("fetch", async () => svarMed({ turer: [TUR] }));
		expect(await deling.hentFellesTurer()).toEqual([TUR]);
		await vi.waitFor(async () => expect(await deling.lagredeFellesTurer()).toEqual([TUR]));
		vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("uten nett")));
		expect(await deling.hentFellesTurer()).toEqual([TUR]);
	});

	it("bruker kopien når serveren svarer med feil, og lar kopien stå", async () => {
		vi.stubGlobal("fetch", async () => svarMed({ turer: [TUR] }));
		await deling.hentFellesTurer();
		await vi.waitFor(async () => expect(await deling.lagredeFellesTurer()).toEqual([TUR]));
		vi.stubGlobal("fetch", async () => svarMed({ feil: "nede" }, 500));
		expect(await deling.hentFellesTurer()).toEqual([TUR]);
		expect(await deling.lagredeFellesTurer()).toEqual([TUR]);
	});

	it("en tom liste fra serveren erstatter kopien (turen er fjernet)", async () => {
		vi.stubGlobal("fetch", async () => svarMed({ turer: [TUR] }));
		await deling.hentFellesTurer();
		await vi.waitFor(async () => expect(await deling.lagredeFellesTurer()).toEqual([TUR]));
		vi.stubGlobal("fetch", async () => svarMed({ turer: [] }));
		expect(await deling.hentFellesTurer()).toEqual([]);
		await vi.waitFor(async () => expect(await deling.lagredeFellesTurer()).toEqual([]));
	});

	it("virker uten hurtiglager i nettleseren", async () => {
		vi.stubGlobal("caches", undefined);
		vi.stubGlobal("fetch", async () => svarMed({ turer: [TUR] }));
		expect(await deling.hentFellesTurer()).toEqual([TUR]);
		expect(await deling.lagredeFellesTurer()).toEqual([]);
	});

	it("service workeren beholder kopien når appen oppdateres", () => {
		const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
		expect(sw.match(/const DELTE_TURER = "([^"]+)";/)?.[1]).toBe(deling.DELTE_TURER_LAGER);
		expect(sw).toMatch(/const keep = new Set\(\[[^\]]*\bDELTE_TURER\b[^\]]*\]\)/);
	});
});
