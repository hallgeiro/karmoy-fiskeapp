import { afterEach, describe, expect, it, vi } from "vitest";

// Oppgavene byttes ut, så testen bare gjelder veien dit og tilbake
vi.mock("../public/flisoppgaver.js", () => ({ OPPGAVER: { doble: async (x) => ({ her: x * 2 }) } }));

/** En worker som svarer etter `svar`, eller feiler når den lages eller startes. */
function falskWorker({ svar = null, feiler = false } = {}) {
	return class {
		constructor() {
			queueMicrotask(() => (feiler ? this.onerror({ preventDefault() {} }) : this.onmessage({ data: { klar: true } })));
		}
		postMessage(melding) {
			queueMicrotask(() => this.onmessage({ data: { nr: melding.nr, ...svar(melding) } }));
		}
		terminate() {}
	};
}

async function medWorker(Worker) {
	vi.resetModules();
	vi.stubGlobal("Worker", Worker);
	return (await import("../public/flisarbeid.js")).flisarbeid;
}
afterEach(() => vi.unstubAllGlobals());

describe("flisarbeid", () => {
	it("lar workeren gjøre arbeidet og gir hvert svar til riktig oppgave", async () => {
		const flisarbeid = await medWorker(falskWorker({ svar: ({ args }) => ({ svar: args[0] * 2 }) }));
		expect(await Promise.all([flisarbeid("doble", 1), flisarbeid("doble", 2)])).toEqual([2, 4]);
	});
	it("kaster feilen fra workeren", async () => {
		const flisarbeid = await medWorker(falskWorker({ svar: () => ({ feil: "Høydeflis 404" }) }));
		await expect(flisarbeid("doble", 1)).rejects.toThrow("Høydeflis 404");
	});
	it("gjør arbeidet selv når workeren mangler eller ikke starter", async () => {
		expect(await (await medWorker(undefined))("doble", 3)).toEqual({ her: 6 });
		expect(await (await medWorker(falskWorker({ feiler: true })))("doble", 4)).toEqual({ her: 8 });
	});
});
