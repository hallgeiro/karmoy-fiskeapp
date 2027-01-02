import { describe, expect, it } from "vitest";
import { håndter } from "../worker/index.js";
import { TING_Å_PRØVE } from "../worker/prove.js";
import { lagD1 } from "./hjelp/d1.mjs";

const NØKKEL = "hemmelig-test-nokkel";
const lagEnv = () => ({ DB: lagD1(), ADMIN_NOKKEL: NØKKEL });
const kall = (env, metode, kropp, nøkkel = NØKKEL) =>
	håndter(new Request("https://turogfisk.no/api/admin/prove", { method: metode, headers: { Authorization: `Bearer ${nøkkel}` }, body: kropp && JSON.stringify(kropp) }), env);
const ting = async (env, id) => (await (await kall(env, "GET")).json()).ting.find((t) => t.id === id);

describe("Ting å prøve", () => {
	const { id } = TING_Å_PRØVE[0];

	it("har faste, ulike id-er og en forklaring på hver ting", () => {
		expect(new Set(TING_Å_PRØVE.map((t) => t.id)).size).toBe(TING_Å_PRØVE.length);
		for (const t of TING_Å_PRØVE) expect(t.tittel && t.prove && /^\d{4}-\d\d-\d\d$/.test(t.dato), t.id).toBeTruthy();
	});
	it("lagrer «Feil» med merknad, «Virker» uten, og kan angres", async () => {
		const env = lagEnv();
		expect((await ting(env, id)).svar).toBe(null);
		expect((await kall(env, "POST", { id, svar: "feil", merknad: " Hakker " })).status).toBe(200);
		expect(await ting(env, id)).toMatchObject({ svar: "feil", merknad: "Hakker" });
		await kall(env, "POST", { id, svar: "virker", merknad: "x" });
		expect(await ting(env, id)).toMatchObject({ svar: "virker", merknad: "" });
		await kall(env, "POST", { id, svar: null });
		expect((await ting(env, id)).svar).toBe(null);
	});
	it("krever nøkkelen, og avviser ukjente ting og svar", async () => {
		const env = lagEnv();
		expect((await kall(env, "GET", undefined, "feil")).status).toBe(401);
		expect((await kall(env, "POST", { id, svar: "virker" }, "feil")).status).toBe(401);
		expect((await kall(env, "POST", { id: "finnes-ikke", svar: "virker" })).status).toBe(400);
		expect((await kall(env, "POST", { id, svar: "kanskje" })).status).toBe(400);
	});
});
