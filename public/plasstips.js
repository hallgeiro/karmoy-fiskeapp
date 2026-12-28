// Tips om fiskeplasser fra brukerne (eieren 2026-12-22: «det bør være en måte å finne flere
// fiskeplasser på»). Du trykker i kartet der plassen er, gir den et navn og skriver en kort tekst.
// Bare det sendes til serverdelen (worker/index.js): ikke hvem du er eller hvor du er. Appens eier
// godkjenner tipset før det vises for andre, og godkjente tips vises som egne lilla merker blant
// sjøfiskeplassene, merket «Tips fra en bruker», så de ikke blandes med plassene som har en kilde.

import { esc } from "./felles.js";

// ---------- Oppsett ----------

const ADRESSE = "/api/plasstips";
/** Godkjente tips (siste henting), så de vises også uten nett. */
const LAGER = "fellesPlasstips";
/** Eierens nøkkel, lagt inn på godkjenningssiden (godkjenn.js) på samme enhet. */
const EIER_NØKKEL = "godkjennNokkel";
/** Sjøplassene skal ikke vente lenge på tipsene; kommer de ikke, brukes kopien fra forrige gang. */
const HENT_TIDSFRIST = 4000;
const SEND_TIDSFRIST = 8000;
export const MAKS_TIPSNAVN = 60;
export const MAKS_TIPSTEKST = 500;
/** Id-en til en tipsplass i appen: «tips-7» (serveren kjenner formen igjen, se STED_ID i worker/index.js). */
export const TIPS_FORSTAVELSE = "tips-";

const lesKopi = () => {
	try {
		const tips = JSON.parse(localStorage.getItem(LAGER))?.tips;
		return Array.isArray(tips) ? tips : [];
	} catch {
		return [];
	}
};

// ---------- Godkjente tips ----------

/**
 * Gjør et godkjent tips om til en sjøplass slik resten av appen kjenner dem (sjofiske.js): teksten
 * står der kildens tekst ellers står, og `tips: true` gir eget merke og egen forklaring.
 */
export function tipsSomPlass(t) {
	return { id: `${TIPS_FORSTAVELSE}${t.id}`, navn: String(t.navn), annet: String(t.tekst), adkomst: "", lat: Number(t.lat), lng: Number(t.lng), tips: true, dato: String(t.dato ?? "") };
}

/**
 * Godkjente tips i kommunen `kommuneId`, som sjøplasser. Med nett hentes de fra serveren og lagres på
 * enheten; uten nett (eller når serveren ikke svarer i tide) kommer kopien fra forrige gang.
 * @returns {Promise<Array<{ id: string, navn: string, annet: string, lat: number, lng: number, tips: true, dato: string }>>}
 */
export async function hentPlasstips(kommuneId, hent = globalThis.fetch) {
	let tips = lesKopi();
	try {
		const svar = await hent(ADRESSE, { signal: AbortSignal.timeout(HENT_TIDSFRIST) });
		const data = svar.ok ? await svar.json() : null;
		if (Array.isArray(data?.tips)) {
			tips = data.tips;
			localStorage.setItem(LAGER, JSON.stringify({ tips }));
		}
	} catch {
		// Uten nett, eller fullt lager: kopien fra forrige gang brukes
	}
	return tips.filter((t) => t?.kommune === kommuneId && Number.isFinite(Number(t.lat)) && Number.isFinite(Number(t.lng))).map(tipsSomPlass);
}

/** Hvor mange av sjøplassene som er tips fra brukere. */
export const antallTips = (plasser) => plasser.filter((p) => p.tips).length;

// ---------- Innsending ----------

/**
 * Sender et tips. Krever nett. Fra eierens enhet sendes nøkkelen med, og tipset legges ut med en gang.
 * @returns {Promise<{ ok: boolean, melding: string }>}
 */
export async function sendPlasstips({ kommune, navn, tekst, lat, lng }, hent = globalThis.fetch) {
	if (!String(navn ?? "").trim()) return { ok: false, melding: "Skriv hva stedet heter." };
	if (!String(tekst ?? "").trim()) return { ok: false, melding: "Skriv litt om plassen." };
	let nøkkel = "";
	try {
		nøkkel = localStorage.getItem(EIER_NØKKEL)?.trim() ?? "";
	} catch {
		// Privat modus: tipset sendes som fra en vanlig bruker
	}
	try {
		const svar = await hent(ADRESSE, {
			method: "POST",
			signal: AbortSignal.timeout(SEND_TIDSFRIST),
			headers: { "Content-Type": "application/json", ...(nøkkel ? { Authorization: `Bearer ${nøkkel}` } : {}) },
			body: JSON.stringify({ kommune, navn, tekst, lat, lng }),
		});
		const data = await svar.json().catch(() => ({}));
		if (!svar.ok) return { ok: false, melding: data?.feil ?? "Tipset ble ikke sendt." };
		if (data?.status === "godkjent") return { ok: true, melding: "Tipset er lagt ut. Det vises for alle om noen minutter." };
		return { ok: true, melding: "Takk! Tipset vises når appens eier har godkjent det." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

/** Skjemaet for et tips på punktet brukeren trykket på. */
export function tipsSkjemaHtml() {
	return `<form class="skjema" novalidate>
		<h2>Tips om en fiskeplass</h2>
		<p class="muted">Appens eier leser tipset og godkjenner det før det vises for andre. Bare navnet, teksten og punktet du trykket på
		i kartet sendes, ikke hvem du er eller hvor du er. Ikke skriv navn eller telefonnummer til personer.</p>
		<label class="felt">Hva heter stedet?
			<input name="navn" maxlength="${MAKS_TIPSNAVN}" autocomplete="off" required>
		</label>
		<label class="felt">Hva kan du si om plassen?
			<textarea name="tekst" rows="4" maxlength="${MAKS_TIPSTEKST}" required placeholder="Hva slags fisk, hvor man parkerer, og om det er trygt å stå der."></textarea>
		</label>
		<p class="skjema-feil" role="alert" hidden></p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">Send tipset</button></div>
	</form>`;
}

/**
 * Styrer «Tips om en fiskeplass»: `start()` ber brukeren trykke i kartet, `trykk(punkt)` tar imot
 * trykket (gir true når det ble brukt) og åpner skjemaet.
 * - `kommune`: id-en til kommunen som er valgt.
 * - `boks`: elementet som viser «Trykk i kartet …» med en avbryt-knapp.
 * - `dialog` og `innhold`: skjemadialogen (#skjema) og elementet skjemaet settes inn i.
 * - `merk(punkt)`: vis punktet i kartet; gir en funksjon som tar merket bort igjen.
 * - `førValg()`: valgfri, kalles før brukeren skal trykke (lukker paneler som dekker kartet).
 * - `send`: kan byttes ut i testene.
 */
export function lagPlasstips({ kommune, boks, dialog, innhold, toast, merk = () => () => {}, førValg = () => {}, send = sendPlasstips }) {
	let venter = false;
	let fjernMerke = () => {};

	function avbryt() {
		venter = false;
		boks.hidden = true;
		fjernMerke();
		fjernMerke = () => {};
	}

	boks.addEventListener("click", (e) => e.target.closest("[data-tips-avbryt]") && avbryt());
	// Lukkes skjemaet (Avbryt, Esc eller sendt), tas merket i kartet bort
	dialog.addEventListener("close", () => !venter && avbryt());

	function åpneSkjema(punkt) {
		innhold.innerHTML = tipsSkjemaHtml();
		const form = innhold.querySelector("form");
		const feil = form.querySelector(".skjema-feil");
		form.querySelector("[data-avbryt]").addEventListener("click", () => dialog.close());
		form.addEventListener("submit", async (e) => {
			e.preventDefault();
			const knapp = form.querySelector("[type=submit]");
			knapp.disabled = true;
			const { ok, melding } = await send({ kommune, navn: form.navn.value, tekst: form.tekst.value, lat: punkt.lat, lng: punkt.lng });
			knapp.disabled = false;
			if (!ok) {
				feil.textContent = melding;
				feil.hidden = false;
				return;
			}
			dialog.close();
			toast(melding, 6000);
		});
		dialog.showModal();
	}

	return {
		/** Sant mens appen venter på at brukeren trykker i kartet. */
		get venter() {
			return venter;
		},
		start() {
			førValg();
			venter = true;
			boks.innerHTML = `<p><strong>Tips om en fiskeplass:</strong> trykk i kartet der plassen er.</p>
				<div class="vei-knapper"><button type="button" data-tips-avbryt>Avbryt</button></div>`;
			boks.hidden = false;
		},
		trykk({ lat, lng }) {
			if (!venter) return false;
			venter = false;
			boks.hidden = true;
			fjernMerke = merk({ lat, lng });
			åpneSkjema({ lat, lng });
			return true;
		},
		avbryt,
	};
}

// ---------- Tekst ----------

/** Merket under navnet i infoboksen for en plass som er et tips fra en bruker. */
export const TIPS_MERKE = `<div class="badge badge-tips">✎ Tips fra en bruker</div>`;

/** Advarselen i Info-fanen for et tips, rett under fiskene. */
export function tipsAdvarselHtml(p, visDato = (d) => d) {
	return `<div class="alert alert-info"><span class="icon" aria-hidden="true">ℹ</span><div><strong>Ikke kontrollert mot en kilde</strong>
			<p>En bruker har tipset om plassen, og appens eier har godkjent tipset${p.dato ? ` ${esc(visDato(p.dato))}` : ""}. Se selv om det går an å fiske trygt,
			og om det er skilt eller forbud på stedet. Punktet er satt av brukeren og kan ligge et stykke fra der du fisker.</p></div></div>`;
}
