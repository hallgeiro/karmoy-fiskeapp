// Sender regnearbeidet med kartbildene til en egen worker. Før gikk det i samme tråd som flytter
// kartet: hvert flyfoto med vann tok 5–10 ms på en Mac og flere ganger så mye på en telefon, og når
// flere kom samtidig, sto kartet stille imens (eieren 2026-12-29: «enda mer smooth opplevelse»).
// Virker ikke workeren (gammel nettleser), gjøres arbeidet her som før.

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
