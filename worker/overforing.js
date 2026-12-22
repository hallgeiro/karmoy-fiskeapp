/**
 * Flytt loggen til ny telefon (plans/serverdel-videre.md, del H; eieren 2026-12-21: «Engangsoverføring
 * med kode»). Den gamle telefonen krypterer backupen sin med en nøkkel laget av en kode som bare
 * vises på skjermen, og laster den opp hit. Den nye telefonen henter den med samme kode.
 *
 * Serveren ser aldri koden: adressen er en enveis-hash av den (regnet ut på telefonen), og innholdet
 * er kryptert (AES-GCM) før det sendes. Kopien ligger i R2 (bindingen OVERFORING) i høyst 24 timer
 * og slettes når den nye telefonen har hentet og gjenopprettet den.
 *
 *   PUT    /api/overforing/<id>  – last opp (kryptert, høyst MAKS_BYTE). 409 når id-en er brukt.
 *   GET    /api/overforing/<id>  – hent. 404 når den ikke finnes eller er utløpt.
 *   DELETE /api/overforing/<id>  – slett etter vellykket gjenoppretting.
 */

// ---------- Oppsett ----------

const STI = /^\/api\/overforing\/([a-f0-9]{32})$/;
/**
 * Workers tar imot høyst 100 MB per forespørsel; litt margin. Innholdet sendes som en strøm rett til
 * R2 og leses aldri inn i Workerens minne (128 MB), så grensen kan stå så høyt.
 */
export const MAKS_BYTE = 95 * 1024 * 1024;
export const LEVETID_MS = 24 * 3600 * 1000;
/** Så mange overføringer kan ligge samtidig; flere må vente til noen er hentet eller utløpt. */
const MAKS_SAMTIDIG = 200;

const JSON_HODE = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: JSON_HODE });
const feil = (melding, status) => svar({ feil: melding }, status);

// ---------- Hjelpere ----------

const utløpt = (objekt, nå) => nå.getTime() - new Date(objekt.uploaded).getTime() > LEVETID_MS;

/** Sletter utløpte overføringer og gir antallet som fortsatt ligger. */
async function ryddOgTell(bøtte, nå) {
	const { objects } = await bøtte.list({ limit: 1000 });
	const gamle = objects.filter((o) => utløpt(o, nå)).map((o) => o.key);
	if (gamle.length) await bøtte.delete(gamle);
	return objects.length - gamle.length;
}

async function lastOpp(request, bøtte, id, nå, innenforFartsgrense) {
	const lengde = Number(request.headers.get("Content-Length"));
	if (!(lengde > 0)) return feil("Innholdet mangler.", 400);
	if (lengde > MAKS_BYTE) return feil("Loggen er for stor til å sendes. Bruk «Eksporter backup» og flytt fila selv.", 413);
	if (!(await innenforFartsgrense())) return feil("For mange overføringer i dag. Prøv igjen i morgen.", 429);
	if ((await ryddOgTell(bøtte, nå)) >= MAKS_SAMTIDIG) return feil("Mange overføringer ligger og venter. Prøv igjen senere.", 503);
	if (await bøtte.head(id)) return feil("Koden er brukt. Lag en ny.", 409);
	if (!request.body) return feil("Innholdet mangler.", 400);
	// Strømmen går rett til R2. R2 krever kjent lengde, og den har strømmen fra Content-Length.
	const lagret = await bøtte.put(id, request.body);
	// Content-Length er avsenderens påstand; størrelsen R2 faktisk lagret er fasiten
	if (lagret.size > MAKS_BYTE) {
		await bøtte.delete(id);
		return feil("Loggen er for stor til å sendes. Bruk «Eksporter backup» og flytt fila selv.", 413);
	}
	return svar({ ok: true, utloper: new Date(nå.getTime() + LEVETID_MS).toISOString() }, 201);
}

async function hent(bøtte, id, nå) {
	const objekt = await bøtte.get(id);
	if (!objekt) return feil("Fant ingen overføring med den koden. Sjekk koden, eller lag en ny på den gamle telefonen.", 404);
	if (utløpt(objekt, nå)) {
		await bøtte.delete(id);
		return feil("Overføringen er utløpt. Lag en ny kode på den gamle telefonen.", 404);
	}
	return new Response(objekt.body, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "Content-Length": String(objekt.size) } });
}

// ---------- Forespørselen ----------

/**
 * Svarer på /api/overforing/<id>, eller gir null for andre adresser. `innenforFartsgrense` (fra
 * index.js) sier om denne IP-adressen kan laste opp flere i dag.
 * @param {Request} request
 * @param {{ OVERFORING?: R2Bucket }} env
 * @param {{ nå?: Date, innenforFartsgrense?: () => Promise<boolean> }} [valg]
 * @returns {Promise<Response | null>}
 */
export async function svarOverføring(request, env, { nå = new Date(), innenforFartsgrense = async () => true } = {}) {
	const url = new URL(request.url);
	if (!url.pathname.startsWith("/api/overforing")) return null;
	const id = STI.exec(url.pathname)?.[1];
	if (!id) return feil("Finnes ikke.", 404);
	const bøtte = env.OVERFORING;
	if (!bøtte) return feil("Lageret for overføringer er ikke koblet til.", 503);
	// Skriving bare fra appens egen side (nettlesere sender Origin på PUT og DELETE)
	const origin = request.headers.get("Origin");
	if (request.method !== "GET" && origin && origin !== url.origin) return feil("Ikke tillatt.", 403);
	try {
		if (request.method === "PUT") return await lastOpp(request, bøtte, id, nå, innenforFartsgrense);
		if (request.method === "GET") return await hent(bøtte, id, nå);
		if (request.method === "DELETE") {
			await bøtte.delete(id);
			return svar({ ok: true });
		}
		return feil("Ikke tillatt.", 405);
	} catch (e) {
		console.error(e);
		return feil("Noe gikk galt på serveren.", 500);
	}
}
