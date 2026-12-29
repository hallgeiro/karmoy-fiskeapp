// Workeren som regner på kartbildene (flisoppgaver.js), så kartet kan flytte seg jevnt imens.
import { OPPGAVER } from "/flisoppgaver.js";

self.onmessage = async ({ data: { nr, oppgave, args } }) => {
	try {
		const svar = await OPPGAVER[oppgave](...args);
		const flyttes = svar instanceof ArrayBuffer || svar instanceof ImageBitmap ? [svar] : [];
		self.postMessage({ nr, svar }, flyttes);
	} catch (feil) {
		self.postMessage({ nr, feil: feil?.message ?? "Kartbildet kunne ikke lages" });
	}
};
self.postMessage({ klar: true });
