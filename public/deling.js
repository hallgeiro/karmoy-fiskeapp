// Felles data fra brukerne (eieren 2026-12-21): fangster du deler (art, sted, dag og vekten i et vann), nye arter for
// et sted, varsler om forhold (is, vannstand, sti, parkering) og turer du har laget. Bare det du selv velger å dele, sendes til serverdelen
// (worker/index.js); eieren godkjenner før noe vises for andre. Resten av loggen blir på enheten.
import { silhuettNøkkel } from "./arter.js";
import { RETTINGSFELT, VARSELTYPER } from "./lister.js";
import { esc, visDato } from "./felles.js";
import { ikon } from "./ikoner.js";

// ---------- Oppsett ----------

const API = "/api";
/** Eierens nøkkel, lagt inn på godkjenningssiden (godkjenn.js) på samme enhet. */
const EIER_NØKKEL = "godkjennNokkel";
/** Godkjente arter lagres på enheten, så de vises også uten nett. */
const ARTER_LAGER = "fellesArter";
/** Fangstrapporter og varsler (siste henting); vises bare når de er ferske nok. */
const NÅ_LAGER = "fellesNaa";
/** Godkjente rettinger (siste henting). */
const RETTINGER_LAGER = "fellesRettinger";
/** Artsmeldinger som ikke er sendt ennå (uten nett). */
const KØ_LAGER = "delingsKø";
const MAKS_KØ = 100;
const NETT_TIDSFRIST = 8000;

/** Svar fra serveren som betyr at meldingen aldri kan sendes: den tas ut av køen. */
const GIR_OPP = new Set([400, 403, 404, 413]);

const les = (nøkkel, standard) => {
	try {
		return JSON.parse(localStorage.getItem(nøkkel)) ?? standard;
	} catch {
		return standard;
	}
};
const skriv = (nøkkel, verdi) => {
	try {
		localStorage.setItem(nøkkel, JSON.stringify(verdi));
	} catch {
		// Fullt lager eller privat modus: det er bare en kopi, appen virker uten
	}
};

async function api(sti, valg = {}) {
	const ctrl = new AbortController();
	const tid = setTimeout(() => ctrl.abort(), NETT_TIDSFRIST);
	try {
		const res = await fetch(`${API}${sti}`, {
			...valg,
			signal: ctrl.signal,
			headers: { "Content-Type": "application/json", ...(valg.headers ?? {}) },
		});
		const data = await res.json().catch(() => ({}));
		return { status: res.status, ok: res.ok, data };
	} finally {
		clearTimeout(tid);
	}
}

// ---------- Arter ----------

/** To artsnavn er samme art (samme navn eller samme tegning, f.eks. «Brunørret» og «Ørret»). */
export function sammeArt(a, b) {
	const x = String(a ?? "").trim().toLowerCase();
	const y = String(b ?? "").trim().toLowerCase();
	if (!x || !y) return false;
	return x === y || (silhuettNøkkel(x) !== "fisk" && silhuettNøkkel(x) === silhuettNøkkel(y));
}

const arterKopi = les(ARTER_LAGER, {});
let fellesArter = arterKopi.steder ?? {};
/** Samlet vekt av de veide fangstene som er delt, per sted: [{ art, sum, antall }]. */
let fellesVekt = arterKopi.vekt ?? {};

/**
 * Godkjente arter brukerne har meldt på et sted: [{ art, antall, sist }]. Fra siste henting (også
 * uten nett); tom liste når ingen er meldt.
 */
export const meldteArter = (stedId) => fellesArter[stedId] ?? [];

/**
 * De veide fangstene som er delt på et sted: summen fra serveren og dine egne som venter på nett. Bare arter
 * som er kjent for stedet (`kjente`) eller godkjent fra brukerne er med, som i fangstrapporten.
 */
export function delteVekter(stedId, kjente = []) {
	const vises = [...kjente, ...meldteArter(stedId).map((m) => m.art)];
	return {
		server: (fellesVekt[stedId] ?? []).filter((f) => vises.some((k) => sammeArt(k, f.art))),
		kø: les(KØ_LAGER, []).filter((m) => m.sted === stedId && m.vekt_gram > 0),
	};
}

/**
 * Henter godkjente arter og vekter fra serveren. `fersk` går forbi nettleserens mellomlager (etter at du
 * selv har delt en fangst). Feiler stille uten nett; da brukes forrige kopi.
 */
export async function hentFellesArter(fersk = false) {
	try {
		const { ok, data } = await api("/arter", fersk ? { cache: "reload" } : {});
		if (!ok || typeof data?.steder !== "object") return false;
		fellesArter = data.steder;
		fellesVekt = data.vekt ?? {};
		skriv(ARTER_LAGER, data);
		return true;
	} catch {
		return false;
	}
}

/** Forklaringen under artslista når brukerne har meldt arter der. */
export const MELDT_KILDE = "«Meldt av brukere» er fangster andre har delt, godkjent av appens eier – ikke kommunens eller GBIFs data.";

/** Merket på en art brukerne har meldt: antall meldinger og siste dag i verktøytipset. */
export const meldtMerke = (m) =>
	`<small class="art-meldt" title="${esc(`${m.antall} ${m.antall === 1 ? "melding" : "meldinger"}, sist ${m.sist ?? "ukjent dato"}`)}">Meldt av brukere${m.antall > 1 ? ` (${m.antall})` : ""}</small>`;

/**
 * Om en art er ny for stedet: ikke i kommunens eller GBIFs liste (`kjente`) og ikke godkjent fra
 * brukerne før. Bare da tilbys deling, så eieren slipper å godkjenne ørret i hvert vann.
 */
export function nyArtHer(art, stedId, kjente = []) {
	if (!String(art ?? "").trim() || !stedId) return false;
	return ![...kjente, ...meldteArter(stedId).map((m) => m.art)].some((k) => sammeArt(k, art));
}

/**
 * Legger en delt fangst i køen og prøver å sende den. Bare art, sted (id og navn), dag, om arten er ny for
 * stedet og vekten når fisken er veid, sendes. Nye arter går til eierens godkjenning; kjente blir
 * fangstrapport med en gang. To veide fisk samme dag er to fangster; uten vekt slås like meldinger i køen sammen.
 * @param {{ art: string, sted: string, stedsnavn: string, dag: string, ny: boolean, vekt_gram?: number | null }} melding
 */
export function meldArt({ art, sted, stedsnavn, dag, ny, vekt_gram }) {
	const kø = les(KØ_LAGER, []);
	const veid = vekt_gram > 0;
	const lik = (m) => m.art === art && m.sted === sted && m.dag === dag && !m.vekt_gram;
	if (veid || !kø.some(lik)) kø.push({ art, sted, stedsnavn, dag, ny: !!ny, ...(veid && { vekt_gram }) });
	skriv(KØ_LAGER, kø.slice(-MAKS_KØ));
	return sendKø();
}

/** Antall artsmeldinger som venter på nett. */
export const iKø = () => les(KØ_LAGER, []).length;

let sender = null;
/** Sender det som ligger i køen. Det som ikke kom fram på grunn av nett eller fartsgrense, blir liggende. */
export function sendKø() {
	sender ??= (async () => {
		const kø = les(KØ_LAGER, []);
		const igjen = [];
		for (const m of kø) {
			try {
				const { ok, status } = await api("/art", { method: "POST", body: JSON.stringify(m) });
				if (!ok && !GIR_OPP.has(status)) igjen.push(m);
			} catch {
				igjen.push(m);
			}
		}
		// Nye meldinger kan ha kommet til mens vi sendte
		const behandlet = kø.map((m) => JSON.stringify(m));
		const nye = les(KØ_LAGER, []).filter((m) => {
			const i = behandlet.indexOf(JSON.stringify(m));
			if (i >= 0) behandlet.splice(i, 1); // to like fisk er to meldinger: ta bort én om gangen
			return i < 0;
		});
		skriv(KØ_LAGER, [...igjen, ...nye]);
		return { sendt: kø.length - igjen.length, igjen: igjen.length + nye.length };
	})().finally(() => (sender = null));
	return sender;
}

// ---------- Fangstrapporter og varsler om forhold ----------

let fellesNå = les(NÅ_LAGER, { dager: 7, fangster: {}, varsler: {} });

/**
 * Henter fangstrapporter og varsler. `fersk` går forbi nettleserens mellomlager (etter at du selv
 * har meldt noe). Feiler stille uten nett.
 */
export async function hentNå(fersk = false) {
	try {
		const { ok, data } = await api("/naa", fersk ? { cache: "reload" } : {});
		if (!ok || typeof data?.fangster !== "object") return false;
		fellesNå = data;
		skriv(NÅ_LAGER, data);
		return true;
	} catch {
		return false;
	}
}

/**
 * Fangstrapport og varsler for et sted. Varsler som har gått ut, tas bort her også (kopien kan være
 * gammel uten nett). Rapporten tar bare med arter som er kjent for stedet (`kjente`) eller godkjent
 * fra brukerne, så en ny art ikke vises før eieren har godkjent den.
 */
export function nåFor(stedId, kjente = [], nå = new Date()) {
	const godkjente = meldteArter(stedId).map((m) => m.art);
	const fangster = (fellesNå.fangster?.[stedId] ?? []).filter((f) => [...kjente, ...godkjente].some((k) => sammeArt(k, f.art)));
	const varsler = (fellesNå.varsler?.[stedId] ?? []).filter((v) => VARSELTYPER[v.type] && new Date(v.utloper) > nå);
	return { dager: fellesNå.dager ?? 7, fangster, varsler };
}

/** «i dag», «i går» eller «for 3 dager siden» fra et tidspunkt eller en dag. */
function sidenTekst(tid, nå = new Date()) {
	const dager = Math.round((Date.parse(nå.toLocaleDateString("sv-SE")) - Date.parse(String(tid).slice(0, 10))) / 864e5);
	return dager <= 0 ? "i dag" : dager === 1 ? "i går" : `for ${dager} dager siden`;
}

/**
 * Blokken øverst i infoboksen: varsler om forhold, fangstrapporten og knappen «Meld forhold». Alt
 * er merket som meldt av brukere, så det ikke blandes med kommunens opplysninger.
 */
export function fellesNåHtml(stedId, kjente = [], nå = new Date()) {
	const { dager, fangster, varsler } = nåFor(stedId, kjente, nå);
	const varselHtml = varsler
		.map((v) => {
			const t = VARSELTYPER[v.type];
			return `<p class="varsel-forhold">${ikon(t.ikon)} <strong>${esc(t.navn)}</strong> <small>meldt av ${v.antall > 1 ? `${v.antall} brukere` : "en bruker"}, sist ${esc(sidenTekst(v.sist, nå))}</small></p>`;
		})
		.join("");
	const rapport = fangster.length
		? `<p class="fangstrapport"><strong>Fått her siste ${dager} dager:</strong> ${fangster.map((f) => `${esc(f.art.toLowerCase())} (${f.antall})`).join(", ")} <small class="art-meldt">Meldt av brukere</small></p>`
		: "";
	return `${varselHtml}${rapport}<details class="meld-forhold"><summary>Meld forhold her …</summary>
		<p class="muted">Vises for alle i noen dager. Bare stedet og hva du velger, sendes.</p>
		<div class="meld-forhold-valg">${Object.entries(VARSELTYPER)
			.map(([type, t]) => `<button type="button" class="secondary" data-meld-forhold="${type}">${ikon(t.ikon)} ${esc(t.navn)}</button>`)
			.join("")}</div></details>`;
}

/** Sender et varsel om forhold. Krever nett. */
export async function meldVarsel({ sted, stedsnavn, type }) {
	try {
		const { ok, data } = await api("/varsel", { method: "POST", body: JSON.stringify({ sted, stedsnavn, type }) });
		if (!ok) return { ok: false, melding: data?.feil ?? "Varselet ble ikke sendt." };
		await hentNå(true);
		return { ok: true, melding: "Takk! Varselet vises for alle i noen dager." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

// ---------- Rettinger av vann og plasser ----------

const MAKS_RETTING = 500;

let fellesRettinger = les(RETTINGER_LAGER, { steder: {} }).steder ?? {};

/** Henter godkjente rettinger. Feiler stille uten nett; da brukes forrige kopi. */
export async function hentRettinger() {
	try {
		const { ok, data } = await api("/rettinger");
		if (!ok || typeof data?.steder !== "object") return false;
		fellesRettinger = data.steder;
		skriv(RETTINGER_LAGER, data);
		return true;
	} catch {
		return false;
	}
}

/**
 * Godkjente rettinger for et sted, og et skjema for å melde feil eller mangel. Rettingene står i en
 * egen boks merket «Rettet av brukere», ved siden av kildens tekst (regelen «ikke gjett data»).
 */
export function rettingerHtml(stedId) {
	const godkjente = fellesRettinger[stedId] ?? [];
	const boks = godkjente.length
		? `<div class="rettinger-boks"><strong>Rettet av brukere</strong> <small class="muted">godkjent av appens eier – ikke kommunens opplysninger</small>
			<ul>${godkjente.map((r) => `<li><b>${esc(RETTINGSFELT[r.felt] ?? r.felt)}:</b> ${esc(r.tekst)} <small class="muted">${esc(visDato(r.dato))}</small></li>`).join("")}</ul></div>`
		: "";
	return `${boks}<details class="meld-retting"><summary>Meld feil eller mangel her …</summary>
		<p class="muted">Appens eier leser alle rettinger og godkjenner dem før de vises for andre. Ikke skriv navn eller telefonnummer.</p>
		<label class="felt">Gjelder <select name="retting_felt">${Object.entries(RETTINGSFELT).map(([k, navn]) => `<option value="${k}">${esc(navn)}</option>`).join("")}</select></label>
		<label class="felt">Hva er feil, eller hva mangler? <textarea name="retting_tekst" rows="3" maxlength="${MAKS_RETTING}"></textarea></label>
		<button type="button" class="secondary" data-send-retting>Send rettingen</button></details>`;
}

/** Sender en retting. Krever nett. */
export async function meldRetting({ sted, stedsnavn, felt, tekst }) {
	if (!String(tekst ?? "").trim()) return { ok: false, melding: "Skriv hva som er feil eller mangler." };
	try {
		const { ok, data } = await api("/retting", { method: "POST", body: JSON.stringify({ sted, stedsnavn, felt, tekst }) });
		if (!ok) return { ok: false, melding: data?.feil ?? "Rettingen ble ikke sendt." };
		return { ok: true, melding: "Takk! Rettingen vises når appens eier har godkjent den." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

// ---------- Felles toppliste ----------

/** Din plass på topplisten: { kode, navn, antall } (antall sist sendt), eller null når du ikke er med. */
const TOPPLISTE_MEG = "topplisteMeg";
/** Topplisten slik den så ut sist den ble hentet: [{ navn, antall }]. */
const TOPPLISTE_LAGER = "fellesToppliste";
const MAKS_KALLENAVN = 20;
/** Så mange vises i Min logg. */
const TOPPLISTE_VIS = 10;

export const topplisteMeg = () => les(TOPPLISTE_MEG, null);

/** En tilfeldig kode som bare ligger på enheten; serveren kjenner raden din igjen på den. */
function nyKode() {
	return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendToppliste(kropp) {
	const nøkkel = erEier() ? localStorage.getItem(EIER_NØKKEL).trim() : "";
	return api("/toppliste", { method: "POST", headers: nøkkel ? { Authorization: `Bearer ${nøkkel}` } : {}, body: JSON.stringify(kropp) });
}

/**
 * Blir med på topplisten, eller bytter kallenavn. Bare kallenavnet og antall topper sendes. Krever nett.
 * @returns {Promise<{ ok: boolean, melding: string }>}
 */
export async function meldToppliste({ navn, antall }) {
	const kode = topplisteMeg()?.kode ?? nyKode();
	try {
		const { ok, data } = await sendToppliste({ kode, navn, antall });
		if (!ok) return { ok: false, melding: data?.feil ?? "Det gikk ikke. Prøv igjen senere." };
		skriv(TOPPLISTE_MEG, { kode, navn: String(navn).trim(), antall });
		return { ok: true, melding: data.status === "godkjent" ? "Du er med på topplisten." : "Sendt. Du vises på topplisten når kallenavnet er godkjent." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

/** Melder deg av topplisten: raden slettes på serveren. Krever nett. */
export async function meldAvToppliste() {
	const meg = topplisteMeg();
	if (!meg) return { ok: true, melding: "Du er ikke med." };
	try {
		const { ok, data } = await sendToppliste({ kode: meg.kode, fjern: true });
		if (!ok) return { ok: false, melding: data?.feil ?? "Det gikk ikke. Prøv igjen senere." };
		localStorage.removeItem(TOPPLISTE_MEG);
		skriv(TOPPLISTE_LAGER, les(TOPPLISTE_LAGER, []).filter((r) => r.navn !== meg.navn));
		return { ok: true, melding: "Du er meldt av topplisten." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

/** Sender det nye antallet når du er med og tallet har endret seg. Feiler stille; prøves igjen senere. */
export async function oppdaterToppliste(antall) {
	const meg = topplisteMeg();
	if (!meg || meg.antall === antall) return;
	try {
		const { ok } = await sendToppliste({ kode: meg.kode, navn: meg.navn, antall });
		if (ok) skriv(TOPPLISTE_MEG, { ...meg, antall });
	} catch {
		// Uten nett: tallet sendes neste gang
	}
}

/** Henter topplisten og lagrer den. @returns {Promise<boolean>} true når den er hentet. */
export async function hentToppliste() {
	try {
		const { ok, data } = await api("/toppliste", { cache: "no-cache" });
		if (!ok || !Array.isArray(data?.liste)) return false;
		skriv(TOPPLISTE_LAGER, data.liste);
		return true;
	} catch {
		return false;
	}
}

/**
 * Felles toppliste i Min logg: de som har vært på flest topper, din plass og påmelding. `besøkt` er
 * antall topper du har vært på (det som sendes når du blir med).
 */
export function topplisteHtml(besøkt) {
	const meg = topplisteMeg();
	const liste = les(TOPPLISTE_LAGER, []);
	const plass = meg ? liste.findIndex((r) => r.navn === meg.navn) : -1;
	const rader = liste
		.slice(0, TOPPLISTE_VIS)
		.map((r, i) => `<li${i === plass ? ` class="meg"` : ""}>${esc(r.navn)}${i === plass ? " (deg)" : ""} <span class="muted">${Number(r.antall)} ${Number(r.antall) === 1 ? "topp" : "topper"}</span></li>`)
		.join("");
	const utenfor = plass >= TOPPLISTE_VIS ? `<p class="muted">Du er nummer ${plass + 1} med ${Number(liste[plass].antall)} topper.</p>` : "";
	const status = !meg
		? `<details class="toppliste-med">
				<summary>Bli med på topplisten …</summary>
				<p class="muted">Velg et kallenavn. Bare kallenavnet og hvor mange topper du har vært på (${besøkt}) sendes, ikke hvilke topper, når eller hvor du er. Ikke bruk fullt navn. Appens eier godkjenner kallenavnet før det vises, og tallet oppdateres når du merker nye topper.</p>
				<input type="text" name="kallenavn" maxlength="${MAKS_KALLENAVN}" autocomplete="off" placeholder="Kallenavn" aria-label="Kallenavn" />
				<button type="button" data-toppliste-med>Bli med</button>
			</details>`
		: `<p class="muted">${
				plass >= 0 ? `Du er med som «${esc(meg.navn)}».` : besøkt === 0 ? `Du er påmeldt som «${esc(meg.navn)}» og vises når du har merket din første topp.` : `Du er påmeldt som «${esc(meg.navn)}». Du vises når appens eier har godkjent kallenavnet.`
			} <button type="button" class="lenke-knapp" data-toppliste-av>Meld deg av</button></p>`;
	return `<section class="toppliste" data-toppliste="${Number(besøkt)}">
		<h3>Felles toppliste</h3>
		${rader ? `<ol class="beste-vann toppliste-rader">${rader}</ol>` : `<p class="muted">Ingen er med ennå.</p>`}
		${utenfor}${status}
		<p class="muted">Meldt av brukere. Tellingen er hver enkelts egen; ingen sjekker den.</p>
	</section>`;
}

// ---------- Statistikk for eieren ----------

/** Nettleseren ber om ikke å bli sporet (Do Not Track eller Global Privacy Control). */
const ikkeTell = () => globalThis.navigator?.doNotTrack === "1" || globalThis.navigator?.globalPrivacyControl === true;

/**
 * Teller at noe ble åpnet: «start», «vann», «sjo», «tur» eller «3d», med id for vann, sjøplass og
 * tur. Ingen id for personen eller enheten sendes, og ingenting telles når nettleseren ber om å
 * ikke bli sporet. Feiler stille.
 */
export function tell(hva, id = "") {
	if (ikkeTell()) return;
	try {
		navigator.sendBeacon(`${API}/telling`, JSON.stringify({ hva, id: String(id) }));
	} catch {
		// Uten sendBeacon eller nett telles det bare ikke
	}
}

// ---------- Turer ----------

/** Enheten har eierens nøkkel (lagt inn på godkjenningssiden). Turer herfra deles med alle med en gang. */
export function erEier() {
	try {
		return !!localStorage.getItem(EIER_NØKKEL)?.trim();
	} catch {
		return false;
	}
}

/**
 * Melder inn en av dine egne turer (fra egne_turer). Bare navn, punktenes navn og posisjon,
 * linja og lengden sendes. Krever nett. Fra eierens enhet sendes nøkkelen med, og turen vises for
 * alle med en gang (`status: "godkjent"`); ellers venter den på godkjenning.
 * @returns {Promise<{ ok: boolean, melding: string, status?: string }>}
 */
export async function meldTur({ navn, punkter, linje, km }) {
	const nøkkel = erEier() ? localStorage.getItem(EIER_NØKKEL).trim() : "";
	try {
		const { ok, data } = await api("/tur", {
			method: "POST",
			headers: nøkkel ? { Authorization: `Bearer ${nøkkel}` } : {},
			body: JSON.stringify({ navn, km, linje, punkter: punkter.map((p) => ({ lng: p.lng, lat: p.lat, navn: p.navn })) }),
		});
		if (!ok) return { ok: false, melding: data?.feil ?? "Turen ble ikke sendt." };
		if (data?.status === "godkjent") return { ok: true, status: "godkjent", melding: "Turen er delt med alle." };
		return { ok: true, status: "venter", melding: "Turen er sendt. Den vises for alle når den er godkjent." };
	} catch {
		return { ok: false, melding: "Fikk ikke kontakt med serveren. Prøv igjen når du har nett." };
	}
}

/**
 * Fjerner den delte kopien av en tur eieren har slettet hos seg (samme navn og linje). Bare fra
 * eierens enhet. @returns {Promise<boolean>} true når serveren har svart at det er gjort.
 */
export async function slettDeltTur({ navn, linje }) {
	if (!erEier()) return false;
	try {
		const { ok } = await api("/admin/slett-tur", {
			method: "POST",
			headers: { Authorization: `Bearer ${localStorage.getItem(EIER_NØKKEL).trim()}` },
			body: JSON.stringify({ navn, linje }),
		});
		return ok;
	} catch {
		return false;
	}
}

// ---------- Eieren: det som venter på godkjenning ----------

/** Nøkkelen serveren sist avviste. Den prøves ikke igjen: hvert forsøk med feil nøkkel telles på serveren. */
const AVVIST_NØKKEL_LAGER = "godkjennNokkelAvvist";
const HTTP_FEIL_NØKKEL = 401;

/**
 * Hvor mye som venter på godkjenning, for knappen på kartet hos eieren.
 * @returns {Promise<{ antall: number, maks: number } | null>} null når enheten ikke har nøkkelen,
 *   nøkkelen er avvist, eller serveren ikke svarer.
 */
export async function hentVenterAntall() {
	if (!erEier()) return null;
	try {
		const nøkkel = localStorage.getItem(EIER_NØKKEL).trim();
		if (localStorage.getItem(AVVIST_NØKKEL_LAGER) === nøkkel) return null;
		const { ok, status, data } = await api("/admin/venter-antall", { headers: { Authorization: `Bearer ${nøkkel}` } });
		if (status === HTTP_FEIL_NØKKEL) localStorage.setItem(AVVIST_NØKKEL_LAGER, nøkkel);
		return ok && Number.isInteger(data?.antall) && Number.isInteger(data?.maks) ? { antall: data.antall, maks: data.maks } : null;
	} catch {
		return null;
	}
}

/**
 * Teksten til knappen: tallet som vises (tomt når ingenting venter) og hele forklaringen for
 * skjermleser og verktøytips. Sier fra når køen er full, for da avvises nye innmeldinger.
 */
export function venterTekst({ antall, maks }) {
	if (antall <= 0) return { tall: "", tekst: "Godkjenning: ingenting venter" };
	if (antall >= maks) return { tall: String(antall), tekst: `Godkjenning: ${antall} venter. Køen er full, nye innmeldinger avvises til du har ryddet.` };
	return { tall: String(antall), tekst: `Godkjenning: ${antall} venter` };
}

/**
 * Kopien av de delte turene ligger i nettleserens hurtiglager (Cache Storage) og ikke i
 * localStorage: linjene kan være lange (opptil 8 000 punkter per tur), og localStorage har bare
 * plass til rundt 5 MB. Samme navn står i `keep` i sw.js, ellers sletter service workeren kopien
 * hver gang appen oppdateres (test/offline-liste.spec.mjs sjekker at navnene er like).
 */
export const DELTE_TURER_LAGER = "delte-turer-v1";
const TURER_ADRESSE = `${API}/turer`;

const turerFra = (data) => (Array.isArray(data?.turer) ? data.turer : null);

/**
 * De delte turene slik de var sist appen hadde nett: [{ id, navn, km, punkter, linje, dato }].
 * Tom liste når de aldri er hentet eller nettleseren ikke har hurtiglager.
 */
export async function lagredeFellesTurer() {
	try {
		const lager = await caches.open(DELTE_TURER_LAGER);
		const svar = await lager.match(TURER_ADRESSE);
		return turerFra(svar ? await svar.json() : null) ?? [];
	} catch {
		return [];
	}
}

/** Legger turene i hurtiglageret. Feiler stille (fullt lager, privat modus): det er bare en kopi. */
async function lagreFellesTurer(turer) {
	try {
		const lager = await caches.open(DELTE_TURER_LAGER);
		await lager.put(TURER_ADRESSE, new Response(JSON.stringify({ turer }), { headers: { "Content-Type": "application/json" } }));
	} catch {
		// Uten kopi vises turene bare med nett, som før
	}
}

/**
 * Godkjente turer fra brukerne. Med nett hentes de fra serveren og lagres på enheten; uten nett
 * (eller når serveren ikke svarer) kommer kopien fra forrige gang.
 */
export async function hentFellesTurer() {
	try {
		const { ok, data } = await api("/turer");
		const turer = ok ? turerFra(data) : null;
		if (!turer) return lagredeFellesTurer();
		lagreFellesTurer(turer);
		return turer;
	} catch {
		return lagredeFellesTurer();
	}
}

// ---------- Oppstart ----------

/** Henter godkjente arter, fangstrapporter og varsler og sender køen ved oppstart og når nettet kommer tilbake. */
export function startDeling(påNyeArter = () => {}) {
	const oppdater = async () => {
		if (iKø()) await sendKø();
		const [arter, nå, rettinger] = await Promise.all([hentFellesArter(), hentNå(), hentRettinger()]);
		if (arter || nå || rettinger) påNyeArter();
	};
	addEventListener("online", oppdater);
	return oppdater();
}
