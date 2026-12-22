// Felles feilfanger (gjennomgangen 2026-12-21, F5). Feil som ingen kode tar seg av, stoppet før appen
// uten at brukeren fikk beskjed og uten at eieren fikk vite det. Nå får brukeren en kort melding, og
// eieren ser antall feil per dag og per fil på statistikksiden. Bare filnavnet telles: ingen
// feilmelding, ingen innhold fra loggen og ingen id for personen eller enheten.

// ---------- Oppsett ----------

const MELDING = "Noe gikk galt i appen. Virker den ikke som den skal, lukk den og åpne den på nytt.";
const MELDING_MS = 6000;
/** Én feil gir ofte flere etter seg; meldingen vises høyst så ofte (ms). */
const MELDING_PAUSE_MS = 30_000;
/** Høyst så mange feil telles per åpning av appen, så en feil i en løkke ikke fyller tellingen. */
const MAKS_TELLINGER = 5;
const KILDE_MAKS = 40;
/** Støy fra nettleseren som ikke er feil i appen. */
const UVESENTLIG = /ResizeObserver loop|^Script error\.?$/i;
/** Nettet falt ut eller en forespørsel ble avbrutt: det tar koden som ba om det seg av, eller det går over. */
const NETTFEIL = /Failed to fetch|NetworkError|Load failed|AbortError|TimeoutError|signal timed out|operation was aborted/i;

// ---------- Vurdering (testes i test/feilfanger.spec.mjs) ----------

/** Om feilen skal vises og telles. `tekst` er feilmeldingen, gjerne med navnet på feiltypen foran. */
export function skalMeldes(tekst) {
	const t = String(tekst ?? "");
	return !UVESENTLIG.test(t) && !NETTFEIL.test(t);
}

/**
 * Hvilken av appens filer feilen kom fra, uten sti og endelse («turkart»), eller "" når det ikke er
 * kjent. Leses fra `filnavn` (ErrorEvent.filename) eller første linje i stakken som nevner en .js-fil.
 * @param {string} [filnavn]
 * @param {string} [stakk]
 */
export function feilkilde(filnavn, stakk) {
	const treff = /([\w-]+)\.m?js\b/.exec(String(filnavn ?? "")) ?? /([\w-]+)\.m?js\b/.exec(String(stakk ?? ""));
	return (treff?.[1] ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, KILDE_MAKS);
}

// ---------- Kobling ----------

/**
 * Lytter på feil ingen har tatt seg av (`error` og `unhandledrejection`). `vis` viser en kort
 * melding til brukeren, og `tell` teller feilen for eieren (tell() i deling.js, som ikke teller når
 * nettleseren ber om å ikke bli sporet). Feilen går videre til konsollen som før.
 * @param {{ vis: (tekst: string, ms: number) => void, tell: (hva: string, id: string) => void, mål?: EventTarget, nå?: () => number }} valg
 */
export function kobleFeilfanger({ vis, tell, mål = globalThis, nå = Date.now }) {
	let sistVist = -Infinity;
	let telt = 0;
	const meld = (tekst, filnavn, stakk) => {
		if (!skalMeldes(tekst)) return;
		if (telt < MAKS_TELLINGER) {
			telt++;
			tell("feil", feilkilde(filnavn, stakk));
		}
		if (nå() - sistVist < MELDING_PAUSE_MS) return;
		sistVist = nå();
		vis(MELDING, MELDING_MS);
	};
	mål.addEventListener("error", (e) => {
		// Bilder og skript som ikke lot seg laste, gir også «error», men uten feilmelding
		if (!e.message && !e.error) return;
		meld(`${e.error?.name ?? ""} ${e.message ?? e.error?.message ?? ""}`, e.filename, e.error?.stack);
	});
	mål.addEventListener("unhandledrejection", (e) => {
		const grunn = e.reason;
		meld(`${grunn?.name ?? ""} ${grunn?.message ?? grunn ?? ""}`, "", grunn?.stack);
	});
}
