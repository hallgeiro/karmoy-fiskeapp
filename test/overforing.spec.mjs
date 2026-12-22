import { describe, expect, it } from "vitest";
import { LEVETID_MS, MAKS_BYTE, svarOverføring } from "../worker/overforing.js";

const ADRESSE = "https://karmoyfiske.hallgeirolsen.com";
const ID = "0123456789abcdef0123456789abcdef";
const NÅ = new Date("2026-12-21T12:00:00Z");

/** R2-bøtte i minnet med de kallene Workeren bruker. */
function lagBøtte() {
	const lager = new Map();
	return {
		lager,
		head: async (k) => lager.get(k) ?? null,
		get: async (k) => (lager.has(k) ? { ...lager.get(k), body: lager.get(k).bytes } : null),
		put: async (k, kropp) => {
			const bytes = new Uint8Array(await new Response(kropp).arrayBuffer());
			const objekt = { key: k, bytes, somStrøm: kropp instanceof ReadableStream, size: bytes.byteLength, uploaded: lagBøtte.nå };
			lager.set(k, objekt);
			return objekt;
		},
		delete: async (k) => void [k].flat().forEach((x) => lager.delete(x)),
		list: async () => ({ objects: [...lager.values()] }),
	};
}

function kall(env, metode, id = ID, { kropp, nå = NÅ, origin, lengde, tillatt = true } = {}) {
	lagBøtte.nå = nå;
	const hoder = {};
	if (origin) hoder.Origin = origin;
	if (kropp || lengde) hoder["Content-Length"] = String(lengde ?? kropp.byteLength);
	return svarOverføring(new Request(`${ADRESSE}/api/overforing/${id}`, { method: metode, headers: hoder, body: kropp }), env, { nå, innenforFartsgrense: async () => tillatt });
}

const BYTES = new Uint8Array([1, 2, 3, 4, 5]);

describe("overføring til ny telefon", () => {
	it("lar andre adresser gå videre og avviser ugyldige id-er", async () => {
		expect(await svarOverføring(new Request(`${ADRESSE}/api/arter`), {})).toBeNull();
		expect((await kall({ OVERFORING: lagBøtte() }, "GET", "abc")).status).toBe(404);
		expect((await kall({}, "GET")).status).toBe(503);
	});

	it("laster opp, henter de samme bytene og sletter", async () => {
		const env = { OVERFORING: lagBøtte() };
		const opp = await kall(env, "PUT", ID, { kropp: BYTES });
		expect(opp.status).toBe(201);
		expect((await opp.json()).utloper).toBe(new Date(NÅ.getTime() + LEVETID_MS).toISOString());
		const ned = await kall(env, "GET");
		expect(ned.headers.get("Cache-Control")).toBe("no-store");
		expect(new Uint8Array(await ned.arrayBuffer())).toEqual(BYTES);
		expect((await kall(env, "DELETE")).status).toBe(200);
		expect((await kall(env, "GET")).status).toBe(404);
	});

	it("sender innholdet som en strøm til lageret, uten å lese det inn i minnet først", async () => {
		const env = { OVERFORING: lagBøtte() };
		await kall(env, "PUT", ID, { kropp: BYTES });
		expect(env.OVERFORING.lager.get(ID).somStrøm).toBe(true);
	});

	it("sletter en opplasting som viser seg å være større enn Content-Length påsto", async () => {
		const env = { OVERFORING: lagBøtte() };
		const forStor = new Uint8Array(MAKS_BYTE + 1);
		expect((await kall(env, "PUT", ID, { kropp: forStor, lengde: 10 })).status).toBe(413);
		expect(env.OVERFORING.lager.size).toBe(0);
	});

	it("en id kan ikke overskrives, og en utløpt overføring slettes", async () => {
		const env = { OVERFORING: lagBøtte() };
		await kall(env, "PUT", ID, { kropp: BYTES });
		expect((await kall(env, "PUT", ID, { kropp: BYTES })).status).toBe(409);
		const senere = new Date(NÅ.getTime() + LEVETID_MS + 1000);
		expect((await kall(env, "GET", ID, { nå: senere })).status).toBe(404);
		expect(env.OVERFORING.lager.size).toBe(0);
	});

	it("neste opplasting rydder bort utløpte", async () => {
		const env = { OVERFORING: lagBøtte() };
		await kall(env, "PUT", ID, { kropp: BYTES });
		const annen = "f".repeat(32);
		await kall(env, "PUT", annen, { kropp: BYTES, nå: new Date(NÅ.getTime() + LEVETID_MS + 1000) });
		expect([...env.OVERFORING.lager.keys()]).toEqual([annen]);
	});

	it("avviser for store, tomme, for mange og opplasting fra andre nettsteder", async () => {
		const env = { OVERFORING: lagBøtte() };
		expect((await kall(env, "PUT", ID, { kropp: BYTES, lengde: MAKS_BYTE + 1 })).status).toBe(413);
		expect((await kall(env, "PUT")).status).toBe(400);
		expect((await kall(env, "PUT", ID, { kropp: BYTES, tillatt: false })).status).toBe(429);
		expect((await kall(env, "PUT", ID, { kropp: BYTES, origin: "https://ondsinnet.example" })).status).toBe(403);
		expect((await kall(env, "POST", ID, { kropp: BYTES })).status).toBe(405);
		expect(env.OVERFORING.lager.size).toBe(0);
	});
});
