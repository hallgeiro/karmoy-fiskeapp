/**
 * Serverdelen til Tur og Fisk: felles data som brukerne melder inn, og som eieren godkjenner
 * før andre ser det (eieren 2026-12-21). Alt annet er fortsatt statiske filer fra public/, og
 * brukerens logg, bilder og erfaringer blir på enheten.
 *
 * Adresser (bare /api/* og /fliser/* kommer hit, se run_worker_first i wrangler.jsonc):
 *   POST /api/art          – meld en art på et sted (art, sted, stedsnavn, dag og vekt når fisken er veid)
 *   GET  /api/arter        – godkjente arter per sted, og samlet vekt av de veide fangstene per sted og art
 *   POST /api/tur          – meld inn en tur (navn, punkter, linje, km)
 *   GET  /api/turer        – godkjente turer
 *   POST /api/admin/slett-tur – eieren slettet en egen tur: fjern den delte kopien
 *   POST /api/varsel       – meld forhold på et sted (is, vannstand, sti, parkering, hinder)
 *   GET  /api/naa          – fangstrapporter siste 7 dager og varsler som gjelder nå
 *   POST /api/retting      – meld feil eller mangel ved et vann eller en sjøplass (eieren godkjenner)
 *   GET  /api/rettinger    – godkjente rettinger per sted
 *   POST /api/plasstips    – tips om en sjøfiskeplass som mangler: navn, tekst og punkt i kartet (eieren godkjenner)
 *   GET  /api/plasstips    – godkjente tips om fiskeplasser
 *   POST /api/toppliste    – bli med på felles toppliste: kallenavn og antall topper (eieren godkjenner kallenavnet)
 *   GET  /api/toppliste    – topplisten: godkjente kallenavn og antall topper
 *   POST /api/telling      – tell en bruk (appen åpnet, vann, sjøplass, tur, 3D) eller en feil i appen, uten å spore personer
 *   GET  /api/admin/statistikk – tellingene siste 30 dager (krever nøkkelen)
 *   GET  /api/admin/venter – det som venter på godkjenning (krever nøkkelen)
 *   GET  /api/admin/venter-antall – bare tallet, til knappen på kartet hos eieren (krever nøkkelen)
 *   POST /api/admin/vurder – godkjenn eller avvis (krever nøkkelen)
 *   GET/POST /api/admin/prove – «Ting å prøve» og svarene på dem (worker/prove.js, krever nøkkelen)
 *   GET  /api/vaer         – værvarselet for ?kommune=… fra Open-Meteo, mellomlagret 15 min (worker/vaer.js)
 *                            eller for ett sted med ?lat=…&lon=… (med vindkast)
 *   GET  /api/farevarsel   – farevarslene fra Meteorologisk institutt for ?lat=…&lon=…, mellomlagret 5 min (worker/vaer.js)
 *   GET  /api/tidevann     – flo og fjære fra Kartverket for ?lat=…&lon=…, mellomlagret 6 timer (worker/vaer.js)
 *   PUT/GET/DELETE /api/overforing/<id> – kryptert backup på vei til ny telefon, høyst 24 timer i R2 (worker/overforing.js)
 *   GET  /fliser/<kilde>/<z>/<x>/<y>.png – kartbilder, mellomlagret i Cloudflare (worker/fliser.js)
 *
 * Personvern: ingen kontoer, navn eller IP-adresser lagres. Fartsgrensen teller per dag på en
 * enveis-hash av IP-adressen og dagen (tellingen slettes etter to dager).
 *
 * Databasen er D1 (bindingen DB). Tabellene lages og endres første gang Workeren brukes (nummererte
 * endringer i worker/skjema.js), så publisering via Workers Builds ikke trenger et eget migreringssteg. Nøkkelen er hemmeligheten ADMIN_NOKKEL, som
 * eieren legger inn i Cloudflare-panelet.
 */

import { svarFlis } from "./fliser.js";
import { svarOverføring } from "./overforing.js";
import { hentTing, lagreSvar } from "./prove.js";
import { oppgraderSkjema } from "./skjema.js";
import { svarVær } from "./vaer.js";
import { KOMMUNER, SERVER_TUR_OMRÅDE } from "../public/kommuner.js";
import { LOVLIGE_ARTER, MAKS_DELT_VEKT_GRAM, RETTINGSFELT, VARSELTYPER } from "../public/lister.js";

// ---------- Grenser ----------

/**
 * Ferskvann har Kartverket-id «s123» eller kommunens «k3-almannamyr» (seed.sql), sjøfiskeplassene
 * «sjo-12» (sjofiske.json), og plasser brukerne har tipset om, «tips-7» (tabellen plasstips).
 */
const STED_ID = /^(s\d{1,10}|sjo-\d{1,3}|tips-\d{1,9}|k\d{1,3}-[a-z0-9æøå-]{1,40})$/;
/** Turer må ligge innenfor dette, [[vest, sør], [øst, nord]] (public/kommuner.js). */
const OMRÅDE = SERVER_TUR_OMRÅDE;
const MAKS_NAVN = 60;
const MAKS_PUNKTER = 40;
const MAKS_LINJEPUNKTER = 8000;
const MAKS_KM = 100;
const MAKS_KROPP_BYTE = 400_000;
/** Meldinger per IP-adresse per døgn. */
const FARTSGRENSE = { art: 30, tur: 5, varsel: 10, retting: 5, plasstips: 5, telling: 300, toppliste: 30, overforing: 5, feilnokkel: 20 };
/** Hva som telles (eieren 2026-12-21: statistikk uten å spore personer). */
export const TELLETYPER = ["start", "vann", "sjo", "tur", "3d", "feil"];
/** For «feil» er id-en navnet på fila feilen kom fra (public/feilfanger.js), eller tom. */
const FEILKILDE = /^[a-z0-9-]{0,40}$/;
/** Tellingene beholdes så mange dager. */
const TELLING_DAGER = 400;
const STATISTIKK_DAGER = 30;
const MAKS_RETTING = 500;
const MAKS_TIPSTEKST = 500;
/** Et tips nærmere enn dette (grader, om lag 30 m) et tips med samme navn som venter eller er godkjent, er det samme tipset. */
const SAMME_PLASS_GRADER = 0.0003;
/** Fangstrapportene viser så mange dager tilbake. */
const RAPPORT_DAGER = 7;
/** Mellomlagring for /api/naa (sekunder): ferske varsler betyr mer enn få kall. */
const NÅ_MELLOMLAGRING_S = 60;
/** Stopper innmelding når så mye venter, så søppel ikke kan fylle databasen. */
const MAKS_VENTER = 300;
/** Topplisten: kallenavn 2–20 tegn, og ikke flere topper enn det kan finnes i kommunene. */
const MIN_KALLENAVN = 2;
const MAKS_KALLENAVN = 20;
const MAKS_TOPPER = 1000;
const TOPPLISTE_LENGDE = 50;
/** Godkjente lister kan mellomlagres så lenge (sekunder). */
const MELLOMLAGRING_S = 300;

// ---------- Skjema ----------

const skjemaKlart = new WeakMap();
/** Kjører endringene databasen mangler (skjema.js), én gang per Worker-instans (og per database i testene). */
function sikreSkjema(db) {
	if (!skjemaKlart.has(db))
		skjemaKlart.set(
			db,
			oppgraderSkjema(db).catch((e) => {
				skjemaKlart.delete(db);
				throw e;
			}),
		);
	return skjemaKlart.get(db);
}

// ---------- Validering ----------

/** Feil som skal til brukeren som 400 med teksten. */
class Ugyldig extends Error {}

const iOmrådet = (lng, lat) =>
	Number.isFinite(lng) && Number.isFinite(lat) && lng >= OMRÅDE[0][0] && lng <= OMRÅDE[1][0] && lat >= OMRÅDE[0][1] && lat <= OMRÅDE[1][1];

/** Ren tekst på én linje, uten styretegn, høyst `maks` tegn. */
function renTekst(s, maks) {
	const t = String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();
	if (!t) throw new Ugyldig("Tekst mangler.");
	if (t.length > maks) throw new Ugyldig(`Teksten er for lang (høyst ${maks} tegn).`);
	return t;
}

/** Dagens dato i Norge, 'YYYY-MM-DD'. */
export const dagIDag = (nå = new Date()) => nå.toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });

/**
 * Sjekker en artsmelding. Dagen kan være opptil et år tilbake (meldinger i kø uten nett), aldri
 * fram i tid. Kaster Ugyldig med en forklaring.
 * @returns {{ art: string, sted: string, stedsnavn: string, dag: string, ny: boolean, vekt_gram: number | null }}
 */
export function sjekkArt(kropp, nå = new Date()) {
	const { sted, stedsnavn } = sjekkSted(kropp);
	const art = LOVLIGE_ARTER.find((a) => a.toLowerCase() === String(kropp?.art ?? "").trim().toLowerCase());
	if (!art) throw new Ugyldig("Ukjent art.");
	const dag = String(kropp?.dag ?? "");
	if (!/^\d{4}-\d{2}-\d{2}$/.test(dag) || Number.isNaN(Date.parse(dag))) throw new Ugyldig("Ugyldig dato.");
	const iDag = dagIDag(nå);
	const ettÅrSiden = dagIDag(new Date(nå.getTime() - 366 * 864e5));
	if (dag > iDag || dag < ettÅrSiden) throw new Ugyldig("Datoen må være innen siste år.");
	// Eldre versjoner av appen (v1.0.306) sendte bare nye arter og hadde ikke feltet
	const ny = kropp?.ny === undefined ? true : kropp.ny === true;
	// Vekten er valgfri: en fangst som ikke er veid, og eldre versjoner av appen, sender den ikke
	const vekt_gram = kropp?.vekt_gram ?? null;
	if (vekt_gram !== null && !(Number.isInteger(vekt_gram) && vekt_gram > 0 && vekt_gram <= MAKS_DELT_VEKT_GRAM)) throw new Ugyldig("Ugyldig vekt.");
	return { art, sted, stedsnavn, dag, ny, vekt_gram };
}

/** Sted-id og navn i en melding. */
function sjekkSted(kropp) {
	const sted = String(kropp?.sted ?? "");
	if (!STED_ID.test(sted)) throw new Ugyldig("Ukjent sted.");
	return { sted, stedsnavn: renTekst(kropp?.stedsnavn, MAKS_NAVN) };
}

/**
 * Sjekker en retting: et kjent felt og en tekst på høyst MAKS_RETTING tegn. Fritekst er lov her,
 * fordi eieren leser og godkjenner hver retting før den vises.
 */
export function sjekkRetting(kropp) {
	const { sted, stedsnavn } = sjekkSted(kropp);
	const felt = String(kropp?.felt ?? "");
	if (!Object.hasOwn(RETTINGSFELT, felt)) throw new Ugyldig("Ukjent felt.");
	return { sted, stedsnavn, felt, tekst: renTekst(kropp?.tekst, MAKS_RETTING) };
}

/**
 * Sjekker et tips om en fiskeplass: kommunen appen var stilt på, navnet på stedet, en kort tekst og
 * punktet brukeren trykket på i kartet (ikke brukerens egen posisjon). Fritekst er lov, fordi eieren
 * leser og godkjenner hvert tips før det vises.
 * @returns {{ kommune: string, navn: string, tekst: string, lat: number, lng: number }}
 */
export function sjekkPlasstips(kropp) {
	const kommune = String(kropp?.kommune ?? "");
	if (!KOMMUNER.some((k) => k.id === kommune)) throw new Ugyldig("Ukjent kommune.");
	const lat = Number(kropp?.lat);
	const lng = Number(kropp?.lng);
	if (kropp?.lat == null || kropp?.lng == null || !iOmrådet(lng, lat)) throw new Ugyldig("Plassen er utenfor området appen dekker.");
	return { kommune, ...sjekkTipstekst(kropp), lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
}

/** Navnet og teksten i et tips, også når eieren retter dem før godkjenning. */
function sjekkTipstekst(kropp) {
	return { navn: renTekst(kropp?.navn, MAKS_NAVN), tekst: renTekst(kropp?.tekst, MAKS_TIPSTEKST) };
}

/** Sjekker en telling: fast type, og for vann, sjøplasser, turer og feil en id av kjent form. */
export function sjekkTelling(kropp) {
	const hva = String(kropp?.hva ?? "");
	if (!TELLETYPER.includes(hva)) throw new Ugyldig("Ukjent telling.");
	const id = String(kropp?.id ?? "");
	if (hva === "start" || hva === "3d") return { hva, id: "" };
	if (hva === "feil") {
		if (!FEILKILDE.test(id)) throw new Ugyldig("Ukjent id.");
		return { hva, id };
	}
	if (hva === "tur" ? !/^[a-z0-9-]{1,40}$/.test(id) : !STED_ID.test(id)) throw new Ugyldig("Ukjent id.");
	return { hva, id };
}

/**
 * Sjekker en melding til topplisten: enhetens tilfeldige kode, kallenavnet og antall topper.
 * `fjern: true` melder enheten av; da trengs bare koden.
 */
export function sjekkToppliste(kropp) {
	const kode = String(kropp?.kode ?? "");
	if (!/^[a-f0-9]{32}$/.test(kode)) throw new Ugyldig("Ugyldig kode.");
	if (kropp?.fjern === true) return { kode, fjern: true };
	const navn = renTekst(kropp?.navn, MAKS_KALLENAVN);
	if (navn.length < MIN_KALLENAVN) throw new Ugyldig(`Kallenavnet må ha minst ${MIN_KALLENAVN} tegn.`);
	const antall = Number(kropp?.antall);
	if (!Number.isInteger(antall) || antall < 0 || antall > MAKS_TOPPER) throw new Ugyldig("Ugyldig antall topper.");
	return { kode, navn, antall };
}

/** Sjekker et varsel om forhold: bare de faste typene. */
export function sjekkVarsel(kropp) {
	const { sted, stedsnavn } = sjekkSted(kropp);
	const type = String(kropp?.type ?? "");
	if (!Object.hasOwn(VARSELTYPER, type)) throw new Ugyldig("Ukjent varsel.");
	return { sted, stedsnavn, type };
}

/** Sjekker en liste [[lng, lat], …] i området. */
function sjekkLinje(linje, maks, hva) {
	if (!Array.isArray(linje) || linje.length < 2 || linje.length > maks) throw new Ugyldig(`${hva} må ha 2–${maks} punkter.`);
	return linje.map((p) => {
		const [lng, lat] = Array.isArray(p) ? p.map(Number) : [];
		if (!iOmrådet(lng, lat)) throw new Ugyldig(`${hva} er utenfor området appen dekker.`);
		return [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6];
	});
}

/**
 * Sjekker en innmeldt tur fra «Mine turer» (tabellen egne_turer i appen). Punktene får bare navn
 * og posisjon med seg; vann-id-er og annet som appen lagrer lokalt, sendes ikke videre.
 * @returns {{ navn: string, punkter: Array<{lng:number,lat:number,navn:string}>, linje: number[][], km: number }}
 */
export function sjekkTur(kropp) {
	const navn = renTekst(kropp?.navn, MAKS_NAVN);
	if (!Array.isArray(kropp?.punkter)) throw new Ugyldig("Punktene mangler.");
	const koordinater = sjekkLinje(kropp.punkter.map((p) => [p?.lng, p?.lat]), MAKS_PUNKTER, "Turen");
	const punkter = koordinater.map(([lng, lat], i) => {
		const n = String(kropp.punkter[i]?.navn ?? "").trim();
		return { lng, lat, navn: n ? renTekst(n, MAKS_NAVN) : `Punkt ${i + 1}` };
	});
	const linje = sjekkLinje(kropp?.linje, MAKS_LINJEPUNKTER, "Linja");
	const km = Number(kropp?.km);
	if (!(km > 0 && km <= MAKS_KM)) throw new Ugyldig(`Lengden må være mellom 0 og ${MAKS_KM} km.`);
	return { navn, punkter, linje, km: Math.round(km * 100) / 100 };
}

// ---------- Hjelpere ----------

const JSON_HODE = { "Content-Type": "application/json; charset=utf-8", "Cross-Origin-Resource-Policy": "same-origin" };
const svar = (data, status = 200, hoder = {}) => new Response(JSON.stringify(data), { status, headers: { ...JSON_HODE, "Cache-Control": "no-store", ...hoder } });
const feil = (melding, status) => svar({ feil: melding }, status);

async function lesKropp(request) {
	const tekst = await request.text();
	if (tekst.length > MAKS_KROPP_BYTE) throw new Ugyldig("For mye data.");
	try {
		return JSON.parse(tekst);
	} catch {
		throw new Ugyldig("Ikke gyldig JSON.");
	}
}

async function sha256(tekst) {
	const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst));
	return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Sammenligner nøkler uten å avsløre hvor langt de er like. */
async function sammeNøkkel(a, b) {
	const [x, y] = await Promise.all([sha256(`n:${a}`), sha256(`n:${b}`)]);
	let ulik = 0;
	for (let i = 0; i < x.length; i++) ulik |= x.charCodeAt(i) ^ y.charCodeAt(i);
	return ulik === 0;
}

/** Nøkkelen i tabellen `teller` for denne IP-adressen, dagen og typen (en hash, så IP-en ikke kan leses ut). */
async function tellerNøkkel(request, env, type, dag) {
	const ip = request.headers.get("CF-Connecting-IP") ?? "ukjent";
	return `${type}:${(await sha256(`${ip}|${dag}|${env.ADMIN_NOKKEL ?? ""}`)).slice(0, 32)}`;
}

/**
 * Om denne IP-adressen har brukt opp forsøkene sine på eierens nøkkel i dag. Leser bare; forsøkene
 * telles av innenforFartsgrense(…, "feilnokkel") når nøkkelen er feil.
 */
async function forMangeFeilNøkler(db, request, env, nå) {
	const dag = dagIDag(nå);
	const rad = await db.prepare("SELECT antall FROM teller WHERE nokkel = ? AND dag = ?").bind(await tellerNøkkel(request, env, "feilnokkel", dag), dag).first();
	return (rad?.antall ?? 0) >= FARTSGRENSE.feilnokkel;
}

/**
 * Teller en melding mot fartsgrensen. Nøkkelen er en hash av IP, dag og en hemmelighet, så IP-en
 * ikke kan leses ut av databasen. Gamle tellere slettes.
 * @returns {Promise<boolean>} false når grensen er nådd
 */
async function innenforFartsgrense(db, request, env, type, nå) {
	const dag = dagIDag(nå);
	const nøkkel = await tellerNøkkel(request, env, type, dag);
	const igår = dagIDag(new Date(nå.getTime() - 864e5));
	const [, rad] = await db.batch([
		db.prepare("DELETE FROM teller WHERE dag < ?").bind(igår),
		db.prepare("INSERT INTO teller (nokkel, dag, antall) VALUES (?, ?, 1) ON CONFLICT (nokkel, dag) DO UPDATE SET antall = antall + 1 RETURNING antall").bind(nøkkel, dag),
	]);
	return (rad.results?.[0]?.antall ?? 1) <= FARTSGRENSE[type];
}

/** Hvor mye som venter på eieren: nye arter, turer, rettinger, kallenavn og tips om fiskeplasser til sammen. */
async function antallVenter(db) {
	const rad = await db
		.prepare(
			"SELECT (SELECT COUNT(*) FROM stedsarter WHERE status = 'venter') + (SELECT COUNT(*) FROM turer WHERE status = 'venter') + (SELECT COUNT(*) FROM rettinger WHERE status = 'venter') + (SELECT COUNT(*) FROM toppliste WHERE status = 'venter') + (SELECT COUNT(*) FROM plasstips WHERE status = 'venter') AS n",
		)
		.first();
	return rad?.n ?? 0;
}

async function forMyeVenter(db) {
	return (await antallVenter(db)) >= MAKS_VENTER;
}

/**
 * Tallet til knappen på kartet hos eieren: hvor mye som venter, og hvor køen stopper (da avvises
 * nye innmeldinger). Et lite svar, så appen kan spørre ved hver oppstart.
 */
async function venterAntall(_request, env) {
	return svar({ antall: await antallVenter(env.DB), maks: MAKS_VENTER });
}

// ---------- Adresser ----------

async function meldArt(request, env, nå) {
	const m = sjekkArt(await lesKropp(request), nå);
	const db = env.DB;
	if (!(await innenforFartsgrense(db, request, env, "art", nå))) return feil("For mange meldinger i dag. Prøv igjen i morgen.", 429);
	const finnes = await db.prepare("SELECT status FROM stedsarter WHERE sted = ? AND art = ?").bind(m.sted, m.art).first();
	// Bare arter som er nye for stedet, skal til eierens godkjenning; kjente arter er bare fangstrapport
	const tilGodkjenning = m.ny && !finnes;
	if (tilGodkjenning && (await forMyeVenter(db))) return feil("Mange meldinger venter på godkjenning. Prøv igjen senere.", 503);
	await db.batch([
		db.prepare("INSERT INTO artsmeldinger (sted, art, dag, vekt_gram) VALUES (?, ?, ?, ?)").bind(m.sted, m.art, m.dag, m.vekt_gram),
		lagreStedsnavn(db, m),
		...(tilGodkjenning ? [db.prepare("INSERT OR IGNORE INTO stedsarter (sted, art, stedsnavn) VALUES (?, ?, ?)").bind(m.sted, m.art, m.stedsnavn)] : []),
	]);
	return svar({ ok: true, status: finnes?.status ?? (tilGodkjenning ? "venter" : "rapport") }, 201);
}

const lagreStedsnavn = (db, { sted, stedsnavn }) =>
	db.prepare("INSERT INTO steder (sted, navn) VALUES (?, ?) ON CONFLICT (sted) DO UPDATE SET navn = excluded.navn").bind(sted, stedsnavn);

async function meldVarsel(request, env, nå) {
	const v = sjekkVarsel(await lesKropp(request));
	const db = env.DB;
	if (!(await innenforFartsgrense(db, request, env, "varsel", nå))) return feil("For mange varsler i dag. Prøv igjen i morgen.", 429);
	const tid = nå.toISOString();
	const utløper = new Date(nå.getTime() + VARSELTYPER[v.type].dager * 864e5).toISOString();
	await db.batch([db.prepare("DELETE FROM varsler WHERE utloper < ?").bind(tid), lagreStedsnavn(db, v)]);
	// Samme varsel som gjelder fra før: tell opp og forleng i stedet for en ny rad
	const før = await db.prepare("SELECT id FROM varsler WHERE sted = ? AND type = ?").bind(v.sted, v.type).first();
	if (før) await db.prepare("UPDATE varsler SET antall = antall + 1, sist = ?, utloper = ? WHERE id = ?").bind(tid, utløper, før.id).run();
	else await db.prepare("INSERT INTO varsler (sted, type, mottatt, sist, utloper) VALUES (?, ?, ?, ?, ?)").bind(v.sted, v.type, tid, tid, utløper).run();
	return svar({ ok: true }, 201);
}

/**
 * Det som gjelder nå: fangstrapporter siste RAPPORT_DAGER dager per sted og art (ikke arter eieren
 * har avvist der), og varsler som ikke har gått ut. Appen viser bare arter som er kjent for stedet.
 */
async function nå(_request, env, nå) {
	const db = env.DB;
	const fra = dagIDag(new Date(nå.getTime() - (RAPPORT_DAGER - 1) * 864e5));
	const [fangster, varsler] = await db.batch([
		db.prepare(
			`SELECT m.sted, m.art, COUNT(*) AS antall, MAX(m.dag) AS sist FROM artsmeldinger m
			 LEFT JOIN stedsarter s ON s.sted = m.sted AND s.art = m.art
			 WHERE m.dag >= ? AND COALESCE(s.status, '') <> 'avvist' GROUP BY m.sted, m.art ORDER BY antall DESC, m.art`,
		).bind(fra),
		db.prepare("SELECT id, sted, type, antall, sist, utloper FROM varsler WHERE utloper >= ? ORDER BY sist DESC").bind(nå.toISOString()),
	]);
	const gruppert = (rader, til) => {
		const ut = {};
		for (const r of rader) (ut[r.sted] ??= []).push(til(r));
		return ut;
	};
	return svar(
		{
			dager: RAPPORT_DAGER,
			fangster: gruppert(fangster.results, (r) => ({ art: r.art, antall: r.antall, sist: r.sist })),
			varsler: gruppert(varsler.results, (r) => ({ id: r.id, type: r.type, antall: r.antall, sist: r.sist, utloper: r.utloper })),
		},
		200,
		{ "Cache-Control": `public, max-age=${NÅ_MELLOMLAGRING_S}` },
	);
}

async function meldRetting(request, env, nå) {
	const m = sjekkRetting(await lesKropp(request));
	const db = env.DB;
	if (!(await innenforFartsgrense(db, request, env, "retting", nå))) return feil("For mange rettinger i dag. Prøv igjen i morgen.", 429);
	if (await forMyeVenter(db)) return feil("Mange meldinger venter på godkjenning. Prøv igjen senere.", 503);
	await db.batch([
		db.prepare("INSERT INTO rettinger (sted, felt, tekst) VALUES (?, ?, ?)").bind(m.sted, m.felt, m.tekst),
		lagreStedsnavn(db, m),
	]);
	return svar({ ok: true, status: "venter" }, 201);
}

async function godkjenteRettinger(_request, env) {
	const { results } = await env.DB.prepare("SELECT id, sted, felt, tekst, vurdert FROM rettinger WHERE status = 'godkjent' ORDER BY vurdert").all();
	const steder = {};
	for (const r of results) (steder[r.sted] ??= []).push({ id: r.id, felt: r.felt, tekst: r.tekst, dato: (r.vurdert ?? "").slice(0, 10) });
	return svar({ steder }, 200, { "Cache-Control": `public, max-age=${MELLOMLAGRING_S}` });
}

// ---------- Tips om fiskeplasser ----------

/**
 * Tar imot et tips om en sjøfiskeplass som ikke står i appen. Det vises ikke for andre før eieren har
 * godkjent det. Fra eieren (riktig nøkkel) godkjennes det med en gang, som for turer. Samme navn på
 * samme sted to ganger blir ett tips.
 */
async function meldPlasstips(request, env, nå) {
	const t = sjekkPlasstips(await lesKropp(request));
	const db = env.DB;
	const eier = await erEier(request, env);
	if (!eier && !(await innenforFartsgrense(db, request, env, "plasstips", nå))) return feil("For mange tips i dag. Prøv igjen i morgen.", 429);
	const fins = await db
		.prepare("SELECT id, status FROM plasstips WHERE navn = ? COLLATE NOCASE AND status <> 'avvist' AND ABS(lat - ?) < ? AND ABS(lng - ?) < ?")
		.bind(t.navn, t.lat, SAMME_PLASS_GRADER, t.lng, SAMME_PLASS_GRADER * 2)
		.first();
	if (fins) return svar({ ok: true, id: fins.id, status: fins.status });
	if (!eier && (await forMyeVenter(db))) return feil("Mange meldinger venter på godkjenning. Prøv igjen senere.", 503);
	const status = eier ? "godkjent" : "venter";
	const rad = await db
		.prepare("INSERT INTO plasstips (kommune, navn, tekst, lat, lng, status, vurdert) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id")
		.bind(t.kommune, t.navn, t.tekst, t.lat, t.lng, status, eier ? nå.toISOString() : null)
		.first();
	return svar({ ok: true, id: rad.id, status }, 201);
}

const tipsFraRad = (r) => ({ id: r.id, kommune: r.kommune, navn: r.navn, tekst: r.tekst, lat: r.lat, lng: r.lng, dato: (r.vurdert ?? r.mottatt).slice(0, 10) });

async function godkjentePlasstips(_request, env) {
	const { results } = await env.DB.prepare("SELECT id, kommune, navn, tekst, lat, lng, mottatt, vurdert FROM plasstips WHERE status = 'godkjent' ORDER BY id").all();
	return svar({ tips: results.map(tipsFraRad) }, 200, { "Cache-Control": `public, max-age=${MELLOMLAGRING_S}` });
}

// ---------- Felles toppliste ----------

/**
 * Bli med på, oppdater eller meld deg av topplisten. Bare kallenavn og antall topper lagres; ingen
 * posisjon, og ikke hvilke topper. Et nytt eller endret kallenavn venter på eierens godkjenning
 * (fritekst vises aldri uten), mens et nytt antall under samme kallenavn gjelder med en gang.
 */
async function meldToppliste(request, env, nå) {
	const m = sjekkToppliste(await lesKropp(request));
	const db = env.DB;
	const kode = await sha256(m.kode);
	if (m.fjern) {
		await db.prepare("DELETE FROM toppliste WHERE kode = ?").bind(kode).run();
		return svar({ ok: true, status: "fjernet" });
	}
	if (!(await innenforFartsgrense(db, request, env, "toppliste", nå))) return feil("For mange endringer i dag. Prøv igjen i morgen.", 429);
	const opptatt = await db.prepare("SELECT 1 FROM toppliste WHERE navn = ? COLLATE NOCASE AND kode <> ?").bind(m.navn, kode).first();
	if (opptatt) return feil("Kallenavnet er i bruk. Velg et annet.", 409);
	const eier = await erEier(request, env);
	const fins = await db.prepare("SELECT navn, status FROM toppliste WHERE kode = ?").bind(kode).first();
	const tid = nå.toISOString();
	if (fins) {
		const sammeNavn = fins.navn === m.navn;
		const status = eier ? "godkjent" : sammeNavn ? fins.status : "venter";
		await db.prepare("UPDATE toppliste SET navn = ?, antall = ?, status = ?, oppdatert = ?, vurdert = ? WHERE kode = ?").bind(m.navn, m.antall, status, tid, status === "venter" ? null : tid, kode).run();
		return svar({ ok: true, status });
	}
	if (!eier && (await forMyeVenter(db))) return feil("Mange meldinger venter på godkjenning. Prøv igjen senere.", 503);
	const status = eier ? "godkjent" : "venter";
	await db.prepare("INSERT INTO toppliste (kode, navn, antall, status, oppdatert, vurdert) VALUES (?, ?, ?, ?, ?, ?)").bind(kode, m.navn, m.antall, status, tid, eier ? tid : null).run();
	return svar({ ok: true, status }, 201);
}

/** Topplisten: godkjente kallenavn med antall topper, flest først (ved likt antall den som kom dit først). */
async function toppliste(_request, env) {
	const { results } = await env.DB.prepare("SELECT navn, antall FROM toppliste WHERE status = 'godkjent' AND antall > 0 ORDER BY antall DESC, oppdatert LIMIT ?").bind(TOPPLISTE_LENGDE).all();
	return svar({ liste: results }, 200, { "Cache-Control": `public, max-age=${MELLOMLAGRING_S}` });
}

async function tell(request, env, nå) {
	const t = sjekkTelling(await lesKropp(request));
	const db = env.DB;
	// Over fartsgrensen telles det bare ikke; appen trenger ikke vite det
	if (!(await innenforFartsgrense(db, request, env, "telling", nå))) return svar({ ok: true }, 202);
	const dag = dagIDag(nå);
	await db.batch([
		db.prepare("INSERT INTO telling (dag, hva, id, antall) VALUES (?, ?, ?, 1) ON CONFLICT (dag, hva, id) DO UPDATE SET antall = antall + 1").bind(dag, t.hva, t.id),
		db.prepare("DELETE FROM telling WHERE dag < ?").bind(dagIDag(new Date(nå.getTime() - TELLING_DAGER * 864e5))),
	]);
	return svar({ ok: true }, 202);
}

/** Eierens statistikk: per dag, de mest brukte vannene, sjøplassene og turene, og feil per fil, siste 30 dager. */
async function statistikk(_request, env, nå) {
	const db = env.DB;
	const fra = dagIDag(new Date(nå.getTime() - (STATISTIKK_DAGER - 1) * 864e5));
	const [perDag, mest, feil] = await db.batch([
		db.prepare("SELECT dag, hva, SUM(antall) AS antall FROM telling WHERE dag >= ? GROUP BY dag, hva ORDER BY dag").bind(fra),
		db.prepare(
			`SELECT t.hva, t.id, COALESCE(n.navn, t.id) AS navn, SUM(t.antall) AS antall FROM telling t
			 LEFT JOIN steder n ON n.sted = t.id WHERE t.dag >= ? AND t.hva IN ('vann', 'sjo', 'tur')
			 GROUP BY t.hva, t.id ORDER BY antall DESC LIMIT 30`,
		).bind(fra),
		db.prepare("SELECT id AS fil, SUM(antall) AS antall, MAX(dag) AS sist FROM telling WHERE dag >= ? AND hva = 'feil' GROUP BY id ORDER BY antall DESC LIMIT 20").bind(fra),
	]);
	return svar({ dager: STATISTIKK_DAGER, perDag: perDag.results, mest: mest.results, feil: feil.results });
}

/**
 * Godkjente arter per sted, og `vekt`: summen og antallet av de veide fangstene per sted og art, så appen
 * kan regne ett snitt av dem og brukerens egne. Avviste arter er ikke med; arter som venter på
 * godkjenning, viser appen ikke før de er godkjent.
 */
async function godkjenteArter(_request, env) {
	const [arter, vekter] = await env.DB.batch([
		env.DB.prepare(
			`SELECT s.sted, s.art, COUNT(m.id) AS antall, MAX(m.dag) AS sist
			 FROM stedsarter s LEFT JOIN artsmeldinger m ON m.sted = s.sted AND m.art = s.art
			 WHERE s.status = 'godkjent' GROUP BY s.sted, s.art ORDER BY s.sted, s.art`,
		),
		env.DB.prepare(
			`SELECT m.sted, m.art, SUM(m.vekt_gram) AS sum, COUNT(*) AS antall FROM artsmeldinger m
			 LEFT JOIN stedsarter s ON s.sted = m.sted AND s.art = m.art
			 WHERE m.vekt_gram IS NOT NULL AND COALESCE(s.status, '') <> 'avvist' GROUP BY m.sted, m.art ORDER BY m.sted, m.art`,
		),
	]);
	const steder = {};
	for (const r of arter.results) (steder[r.sted] ??= []).push({ art: r.art, antall: r.antall, sist: r.sist });
	const vekt = {};
	for (const r of vekter.results) (vekt[r.sted] ??= []).push({ art: r.art, sum: r.sum, antall: r.antall });
	return svar({ steder, vekt }, 200, { "Cache-Control": `public, max-age=${MELLOMLAGRING_S}` });
}

/**
 * Tar imot en tur. Fra eieren (riktig nøkkel) godkjennes den med en gang (eieren 2026-12-21: «turer
 * som jeg lager … tas med for alle»), og samme tur to ganger blir ikke to turer.
 */
async function meldTur(request, env, nå) {
	const t = sjekkTur(await lesKropp(request));
	const db = env.DB;
	const punkter = JSON.stringify(t.punkter);
	const linje = JSON.stringify(t.linje);
	if (await erEier(request, env)) {
		const fins = await db.prepare("SELECT id FROM turer WHERE navn = ? AND linje = ? AND status <> 'avvist'").bind(t.navn, linje).first();
		if (fins) {
			await db.prepare("UPDATE turer SET status = 'godkjent', vurdert = COALESCE(vurdert, ?) WHERE id = ?").bind(nå.toISOString(), fins.id).run();
			return svar({ ok: true, id: fins.id, status: "godkjent" }, 200);
		}
		const rad = await db
			.prepare("INSERT INTO turer (navn, punkter, linje, km, status, vurdert) VALUES (?, ?, ?, ?, 'godkjent', ?) RETURNING id")
			.bind(t.navn, punkter, linje, t.km, nå.toISOString())
			.first();
		return svar({ ok: true, id: rad.id, status: "godkjent" }, 201);
	}
	if (!(await innenforFartsgrense(db, request, env, "tur", nå))) return feil("For mange turer i dag. Prøv igjen i morgen.", 429);
	if (await forMyeVenter(db)) return feil("Mange meldinger venter på godkjenning. Prøv igjen senere.", 503);
	const rad = await db.prepare("INSERT INTO turer (navn, punkter, linje, km) VALUES (?, ?, ?, ?) RETURNING id").bind(t.navn, punkter, linje, t.km).first();
	return svar({ ok: true, id: rad.id, status: "venter" }, 201);
}

/**
 * Eieren har slettet en av sine egne turer i appen: den delte kopien (samme navn og linje) fjernes
 * også, så den ikke blir stående hos andre (eieren 2026-12-21).
 */
async function slettTur(request, env) {
	const kropp = await lesKropp(request);
	const navn = renTekst(kropp?.navn, MAKS_NAVN);
	const linje = JSON.stringify(sjekkLinje(kropp?.linje, MAKS_LINJEPUNKTER, "Linja"));
	const resultat = await env.DB.prepare("DELETE FROM turer WHERE navn = ? AND linje = ?").bind(navn, linje).run();
	return svar({ ok: true, slettet: resultat.meta?.changes ?? 0 });
}

const turFraRad = (r) => ({ id: r.id, navn: r.navn, km: r.km, punkter: JSON.parse(r.punkter), linje: JSON.parse(r.linje), dato: (r.vurdert ?? r.mottatt).slice(0, 10) });

async function godkjenteTurer(_request, env) {
	const { results } = await env.DB.prepare("SELECT id, navn, km, punkter, linje, mottatt, vurdert FROM turer WHERE status = 'godkjent' ORDER BY navn").all();
	return svar({ turer: results.map(turFraRad) }, 200, { "Cache-Control": `public, max-age=${MELLOMLAGRING_S}` });
}

// ---------- Eierens godkjenning ----------

async function erEier(request, env) {
	const nøkkel = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
	// Mellomrom eller linjeskift som fulgte med da nøkkelen ble limt inn i Cloudflare, teller ikke
	const riktig = String(env.ADMIN_NOKKEL ?? "").trim();
	return !!riktig && !!nøkkel && (await sammeNøkkel(nøkkel, riktig));
}

async function venter(_request, env) {
	const db = env.DB;
	const [arter, turer, vurderte, rapporter, varsler, rettinger, kallenavn, plasstips] = await db.batch([
		db.prepare(
			`SELECT s.sted, s.art, s.stedsnavn, COUNT(m.id) AS antall, MIN(m.dag) AS forst, MAX(m.dag) AS sist
			 FROM stedsarter s LEFT JOIN artsmeldinger m ON m.sted = s.sted AND m.art = s.art
			 WHERE s.status = 'venter' GROUP BY s.sted, s.art ORDER BY MIN(m.mottatt)`,
		),
		db.prepare("SELECT id, navn, km, punkter, linje, mottatt, vurdert FROM turer WHERE status = 'venter' ORDER BY mottatt"),
		db.prepare(
			`SELECT 'art' AS type, sted || '|' || art AS id, art || ' – ' || stedsnavn AS navn, status, vurdert FROM stedsarter WHERE status <> 'venter'
			 UNION ALL SELECT 'tur', CAST(id AS TEXT), navn, status, vurdert FROM turer WHERE status <> 'venter'
			 UNION ALL SELECT 'retting', CAST(r.id AS TEXT), r.felt || ' – ' || COALESCE(n.navn, r.sted) || ': ' || r.tekst, r.status, r.vurdert
			   FROM rettinger r LEFT JOIN steder n ON n.sted = r.sted WHERE r.status <> 'venter'
			 UNION ALL SELECT 'kallenavn', CAST(id AS TEXT), navn || ' (' || antall || ' topper)', status, vurdert FROM toppliste WHERE status <> 'venter'
			 UNION ALL SELECT 'plasstips', CAST(id AS TEXT), navn || ' (' || kommune || '): ' || tekst, status, vurdert FROM plasstips WHERE status <> 'venter'
			 ORDER BY vurdert DESC LIMIT 50`,
		),
		db.prepare(
			`SELECT m.id, m.sted, m.art, m.dag, m.vekt_gram, m.mottatt, COALESCE(n.navn, m.sted) AS stedsnavn FROM artsmeldinger m
			 LEFT JOIN steder n ON n.sted = m.sted ORDER BY m.id DESC LIMIT 50`,
		),
		db.prepare(
			`SELECT v.id, v.sted, v.type, v.antall, v.sist, v.utloper, COALESCE(n.navn, v.sted) AS stedsnavn FROM varsler v
			 LEFT JOIN steder n ON n.sted = v.sted WHERE v.utloper >= ? ORDER BY v.sist DESC`,
		).bind(new Date().toISOString()),
		db.prepare(
			`SELECT r.id, r.sted, r.felt, r.tekst, r.mottatt, COALESCE(n.navn, r.sted) AS stedsnavn FROM rettinger r
			 LEFT JOIN steder n ON n.sted = r.sted WHERE r.status = 'venter' ORDER BY r.mottatt`,
		),
		db.prepare("SELECT id, navn, antall, oppdatert FROM toppliste WHERE status = 'venter' ORDER BY oppdatert"),
		db.prepare("SELECT id, kommune, navn, tekst, lat, lng, mottatt, vurdert FROM plasstips WHERE status = 'venter' ORDER BY mottatt"),
	]);
	return svar({
		arter: arter.results,
		turer: turer.results.map(turFraRad),
		vurderte: vurderte.results,
		rapporter: rapporter.results,
		varsler: varsler.results.map((v) => ({ ...v, navn: VARSELTYPER[v.type]?.navn ?? v.type })),
		rettinger: rettinger.results,
		kallenavn: kallenavn.results,
		plasstips: plasstips.results.map(tipsFraRad),
	});
}

/**
 * { type: 'art', sted, art, status } eller { type: 'tur', id, status }; status 'godkjent' | 'avvist' |
 * 'venter'. { type: 'melding' | 'varsel', id, status: 'slett' } sletter en fangstrapport eller et varsel.
 * { type: 'plasstips', id, status, navn?, tekst? }: eieren kan rette navnet og teksten i samme slengen
 * (ta bort et navn eller telefonnummer) før tipset vises.
 */
async function vurder(request, env) {
	const k = await lesKropp(request);
	if (k?.status === "slett" && (k.type === "melding" || k.type === "varsel")) {
		const tabell = k.type === "melding" ? "artsmeldinger" : "varsler";
		const r = await env.DB.prepare(`DELETE FROM ${tabell} WHERE id = ?`).bind(Number(k.id)).run();
		return r.meta?.changes ? svar({ ok: true }) : feil("Fant den ikke.", 404);
	}
	if (!["godkjent", "avvist", "venter"].includes(k?.status)) throw new Ugyldig("Ugyldig status.");
	const db = env.DB;
	const vurdert = k.status === "venter" ? null : new Date().toISOString();
	let resultat;
	if (k.type === "art") resultat = await db.prepare("UPDATE stedsarter SET status = ?, vurdert = ? WHERE sted = ? AND art = ?").bind(k.status, vurdert, String(k.sted), String(k.art)).run();
	else if (k.type === "retting") resultat = await db.prepare("UPDATE rettinger SET status = ?, vurdert = ? WHERE id = ?").bind(k.status, vurdert, Number(k.id)).run();
	else if (k.type === "kallenavn") resultat = await db.prepare("UPDATE toppliste SET status = ?, vurdert = ? WHERE id = ?").bind(k.status, vurdert, Number(k.id)).run();
	else if (k.type === "plasstips") {
		const rettet = k.navn === undefined && k.tekst === undefined ? null : sjekkTipstekst(k);
		resultat = rettet
			? await db.prepare("UPDATE plasstips SET status = ?, vurdert = ?, navn = ?, tekst = ? WHERE id = ?").bind(k.status, vurdert, rettet.navn, rettet.tekst, Number(k.id)).run()
			: await db.prepare("UPDATE plasstips SET status = ?, vurdert = ? WHERE id = ?").bind(k.status, vurdert, Number(k.id)).run();
	} else if (k.type === "tur") resultat = await db.prepare("UPDATE turer SET status = ?, vurdert = ? WHERE id = ?").bind(k.status, vurdert, Number(k.id)).run();
	else throw new Ugyldig("Ukjent type.");
	if (!resultat.meta?.changes) return feil("Fant den ikke.", 404);
	return svar({ ok: true });
}

const tingÅPrøve = async (_request, env) => svar({ ting: await hentTing(env.DB) });

async function svarPåTing(request, env, nå) {
	const melding = await lagreSvar(env.DB, await lesKropp(request), nå);
	if (melding) throw new Ugyldig(melding);
	return svar({ ok: true });
}

// ---------- Inngang ----------

const RUTER = {
	"POST /api/art": meldArt,
	"GET /api/arter": godkjenteArter,
	"POST /api/tur": meldTur,
	"GET /api/turer": godkjenteTurer,
	"POST /api/varsel": meldVarsel,
	"GET /api/naa": nå,
	"POST /api/retting": meldRetting,
	"POST /api/plasstips": meldPlasstips,
	"GET /api/plasstips": godkjentePlasstips,
	"POST /api/telling": tell,
	"POST /api/toppliste": meldToppliste,
	"GET /api/toppliste": toppliste,
	"GET /api/admin/statistikk": statistikk,
	"GET /api/rettinger": godkjenteRettinger,
	"GET /api/admin/venter": venter,
	"GET /api/admin/venter-antall": venterAntall,
	"POST /api/admin/vurder": vurder,
	"POST /api/admin/slett-tur": slettTur,
	"GET /api/admin/prove": tingÅPrøve,
	"POST /api/admin/prove": svarPåTing,
};

/**
 * Behandler en forespørsel til /api/*. `nå` kan settes i testene.
 * @param {Request} request
 * @param {{ DB: D1Database, ADMIN_NOKKEL?: string, ASSETS?: Fetcher }} env
 */
export async function håndter(request, env, nå = new Date()) {
	const url = new URL(request.url);
	const rute = RUTER[`${request.method} ${url.pathname}`];
	if (!rute) {
		if (url.pathname.startsWith("/api/")) return feil("Finnes ikke.", 404);
		return env.ASSETS ? env.ASSETS.fetch(request) : feil("Finnes ikke.", 404);
	}
	// Skriving bare fra appens egen side (nettlesere sender Origin på POST)
	if (request.method === "POST") {
		const origin = request.headers.get("Origin");
		if (origin && origin !== url.origin) return feil("Ikke tillatt.", 403);
	}
	if (url.pathname.startsWith("/api/admin/")) {
		// Sier fra når hemmeligheten mangler, så eieren ser forskjell på feil nøkkel og feil oppsett
		if (!String(env.ADMIN_NOKKEL ?? "").trim()) return feil("Nøkkelen er ikke lagt inn i Cloudflare (hemmeligheten ADMIN_NOKKEL mangler).", 401);
	}
	if (!env.DB) return feil("Databasen er ikke koblet til.", 503);
	try {
		await sikreSkjema(env.DB);
		if (url.pathname.startsWith("/api/admin/")) {
			// Etter for mange feil nøkler fra samme IP stoppes alle forsøk derfra resten av døgnet, også
			// med riktig nøkkel, så nøkkelen ikke kan gjettes ved å prøve seg fram
			if (await forMangeFeilNøkler(env.DB, request, env, nå)) return feil("For mange forsøk med feil nøkkel herfra i dag. Prøv igjen i morgen.", 429);
			if (!(await erEier(request, env))) {
				// Et kall uten nøkkel er ikke et forsøk på å gjette den
				if (request.headers.get("Authorization")) await innenforFartsgrense(env.DB, request, env, "feilnokkel", nå);
				return feil("Feil nøkkel.", 401);
			}
		}
		return await rute(request, env, nå);
	} catch (e) {
		if (e instanceof Ugyldig) return feil(e.message, 400);
		console.error(e);
		return feil("Noe gikk galt på serveren.", 500);
	}
}

/** Fartsgrensen for opplasting av overføringer (worker/overforing.js) teller i samme tabell som resten. */
async function overføringTillatt(request, env) {
	if (!env.DB) return true;
	await sikreSkjema(env.DB);
	return innenforFartsgrense(env.DB, request, env, "overforing", new Date());
}

export default {
	fetch(request, env, ctx) {
		if (new URL(request.url).pathname.startsWith("/fliser/")) {
			return svarFlis(request, { cache: caches.default, ventPå: (p) => ctx.waitUntil(p) });
		}
		const lager = { cache: caches.default, ventPå: (p) => ctx.waitUntil(p) };
		return svarVær(request, lager)
			.then((svar) => svar ?? svarOverføring(request, env, { innenforFartsgrense: () => overføringTillatt(request, env) }))
			.then((svar) => svar ?? håndter(request, env));
	},
};
