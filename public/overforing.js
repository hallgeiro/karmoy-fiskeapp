// Flytt loggen til ny telefon (eieren 2026-12-21: «Engangsoverføring med kode»). Den gamle telefonen
// lager en backup (backup.js), krypterer den med en nøkkel laget av en tilfeldig kode og laster den
// opp til appens server (worker/overforing.js). Koden vises bare på skjermen. Den nye telefonen
// skriver koden, henter kopien, låser den opp og gjenoppretter. Serveren ser verken koden eller
// innholdet, og kopien slettes etter gjenopprettingen eller etter 24 timer.

// ---------- Oppsett ----------

const API = "/api/overforing";
/** Uten I, L, O, 0 og 1, som er lette å forveksle når koden skrives av. */
const ALFABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** 12 tegn av 31 mulige gir om lag 59 biter; sammen med PBKDF2 er koden ikke mulig å gjette seg til. */
const KODE_LENGDE = 12;
const GRUPPE = 4;
const PBKDF2_RUNDER = 310_000;
const IV_BYTE = 12;
const GCM_MERKE_BYTE = 16;
/** Faste tekster som skiller adressen fra nøkkelen, så serveren ikke kan regne seg fra den ene til den andre. */
const ID_MERKE = "karmoy-overforing-id:";
const NØKKEL_SALT = "karmoy-overforing-nokkel";
const NETT_TIDSFRIST_MS = 120_000;
/** Samme grense som MAKS_BYTE i worker/overforing.js, så en for stor logg stoppes før den sendes. */
const MAKS_BYTE = 95 * 1024 * 1024;
/** Tregeste linje opplastingen skal tåle (om lag 0,5 Mbit/s); tidsfristen vokser med størrelsen. */
const TREGESTE_BYTE_PER_SEK = 64 * 1024;
const FOR_STOR = "Loggen er for stor til å sendes. Bruk «Eksporter backup» og flytt fila selv.";

// ---------- Koden (testes i test/overforing-kode.spec.mjs) ----------

/** En ny tilfeldig kode, f.eks. «K7QM-2XRA-9HTP». */
export function nyKode() {
	const tegn = [];
	// Byteverdier over 247 forkastes, så alle 31 tegn er like sannsynlige
	const grense = 256 - (256 % ALFABET.length);
	while (tegn.length < KODE_LENGDE) {
		for (const b of crypto.getRandomValues(new Uint8Array(KODE_LENGDE * 2))) {
			if (b < grense && tegn.length < KODE_LENGDE) tegn.push(ALFABET[b % ALFABET.length]);
		}
	}
	return visKode(tegn.join(""));
}

/** «K7QM2XRA9HTP» → «K7QM-2XRA-9HTP». */
function visKode(ren) {
	return ren.match(new RegExp(`.{${GRUPPE}}`, "g")).join("-");
}

/**
 * Rydder en kode slik den ble skrevet inn (små bokstaver, mellomrom, bindestreker). Gir koden på
 * formen «K7QM-2XRA-9HTP», eller null når den ikke kan være en gyldig kode.
 */
export function lesKode(tekst) {
	const ren = String(tekst ?? "").toUpperCase().replace(/[\s-]/g, "");
	if (ren.length !== KODE_LENGDE || [...ren].some((t) => !ALFABET.includes(t))) return null;
	return visKode(ren);
}

const heks = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const utf8 = (tekst) => new TextEncoder().encode(tekst);

/** Adressen på serveren: en enveis-hash av koden, så serveren aldri får koden selv. */
export async function idFor(kode) {
	return heks(await crypto.subtle.digest("SHA-256", utf8(ID_MERKE + kode))).slice(0, 32);
}

async function nøkkelFor(kode) {
	const råd = await crypto.subtle.importKey("raw", utf8(kode), "PBKDF2", false, ["deriveKey"]);
	return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: utf8(NØKKEL_SALT), iterations: PBKDF2_RUNDER }, råd, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Krypterer `bytes` (ArrayBuffer) med koden. Svaret er IV etterfulgt av det krypterte innholdet. */
export async function krypter(kode, bytes) {
	const iv = crypto.getRandomValues(new Uint8Array(IV_BYTE));
	const kryptert = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await nøkkelFor(kode), bytes);
	const ut = new Uint8Array(IV_BYTE + kryptert.byteLength);
	ut.set(iv);
	ut.set(new Uint8Array(kryptert), IV_BYTE);
	return ut;
}

/** Låser opp det `krypter` laget. Kaster feil når koden er feil eller innholdet er endret. */
export async function dekrypter(kode, bytes) {
	const alt = new Uint8Array(bytes);
	return crypto.subtle.decrypt({ name: "AES-GCM", iv: alt.slice(0, IV_BYTE) }, await nøkkelFor(kode), alt.slice(IV_BYTE));
}

// ---------- Nett ----------

async function kall(kode, valg) {
	let svar;
	try {
		const tidsfrist = NETT_TIDSFRIST_MS + ((valg.body?.byteLength ?? 0) / TREGESTE_BYTE_PER_SEK) * 1000;
		svar = await fetch(`${API}/${await idFor(kode)}`, { ...valg, signal: AbortSignal.timeout(tidsfrist) });
	} catch {
		throw new Error("Fikk ikke kontakt med serveren. Prøv igjen når du har nett.");
	}
	if (!svar.ok) throw new Error((await svar.json().catch(() => null))?.feil ?? `Serveren svarte ${svar.status}.`);
	return svar;
}

/**
 * Krypterer backupen og laster den opp. Koden lages her og sendes aldri til serveren.
 * @param {Blob} zip backupen fra lagBackup() i backup.js
 * @returns {Promise<{ kode: string, utløper: string }>}
 */
export async function sendOverføring(zip) {
	// Krypteringen legger til IV og kontrollsum (28 byte)
	if (zip.size + IV_BYTE + GCM_MERKE_BYTE > MAKS_BYTE) throw new Error(FOR_STOR);
	const kode = nyKode();
	const kryptert = await krypter(kode, await zip.arrayBuffer());
	const svar = await kall(kode, { method: "PUT", body: kryptert, headers: { "Content-Type": "application/octet-stream" } });
	return { kode, utløper: (await svar.json()).utloper };
}

/** Henter og låser opp backupen som hører til koden. @returns {Promise<Blob>} zip-fila */
export async function hentOverføring(kode) {
	const svar = await kall(kode, { method: "GET", cache: "no-store" });
	try {
		return new Blob([await dekrypter(kode, await svar.arrayBuffer())], { type: "application/zip" });
	} catch {
		throw new Error("Klarte ikke låse opp overføringen. Lag en ny kode på den gamle telefonen.");
	}
}

/** Sletter kopien på serveren når den er gjenopprettet. Feiler stille; den slettes uansett etter 24 timer. */
export async function slettOverføring(kode) {
	await kall(kode, { method: "DELETE" }).catch(() => {});
}
