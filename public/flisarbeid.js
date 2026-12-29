// Sender regnearbeidet med kartbildene til en egen worker. Brukes bare av målingen i 3D (3d-maling.js):
// da alle kartbildene gikk denne veien (v1.0.799), hakket 3D mer på iPad (eieren 2026-12-29), og den ble
// tatt tilbake til årsaken er funnet. Virker ikke workeren, gjøres arbeidet i denne tråden.

/** Svarer ikke workeren med «klar» innen så lenge, gjøres arbeidet i denne tråden. */
const KLAR_FRIST_MS = 10000;

/** Løfte om en worker som virker, eller null når den ikke kan brukes. */
let arbeider = null;
let nr = 0;
/** Oppgavene som venter på svar: nummer → { løs, avvis }. */
const venter = new Map();

function startArbeider() {
	return new Promise((løs) => {
		if (typeof Worker === "undefined") return løs(null);
		let worker;
		const giOpp = () => {
			worker?.terminate();
			arbeider = Promise.resolve(null);
			for (const { avvis } of venter.values()) avvis(new Error("Workeren stoppet"));
			venter.clear();
			løs(null);
		};
		try {
			worker = new Worker("/flisarbeider.js", { type: "module" });
		} catch {
			return løs(null);
		}
		const frist = setTimeout(giOpp, KLAR_FRIST_MS);
		worker.onerror = (e) => {
			e.preventDefault();
			clearTimeout(frist);
			giOpp();
		};
		worker.onmessage = ({ data }) => {
			if (data.klar) {
				clearTimeout(frist);
				return løs(worker);
			}
			const oppgave = venter.get(data.nr);
			venter.delete(data.nr);
			if (data.feil) oppgave?.avvis(new Error(data.feil));
			else oppgave?.løs(data.svar);
		};
	});
}

/**
 * Kjører en av OPPGAVER i flisoppgaver.js og gir svaret. Kaster feil når oppgaven feiler, som om
 * funksjonen ble kalt direkte.
 */
export async function flisarbeid(oppgave, ...args) {
	arbeider ??= startArbeider();
	const worker = await arbeider;
	if (!worker) return (await import("./flisoppgaver.js")).OPPGAVER[oppgave](...args);
	return new Promise((løs, avvis) => {
		venter.set(++nr, { løs, avvis });
		worker.postMessage({ nr, oppgave, args });
	});
}
