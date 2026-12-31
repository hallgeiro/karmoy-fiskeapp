// Backup og gjenoppretting av brukerens data (zip med JSON, SQLite-fil og bilder). Flyttet fra
// logg.js (plans/rydding.md, steg 6). Ny brukertabell: ta den med både i eksporten og i
// gjenopprettingen, og la eldre backuper uten tabellen beholde det som finnes (se CLAUDE.md).

import { alleBilder, slettBilde } from "/bilder.js";
import { batch, eksporterDb, lagreBildefil, query } from "/db.js";
import { visDato } from "/felles.js";
import { APP_NAVN } from "/kommune.js";
import { beOmVarigLagring, oppdaterBackupVarsel, settMeta, visMinLogg } from "/logg.js";
import { riktigId, utenDobleSoner } from "/samme-sted.js";

const $ = (sel) => document.querySelector(sel);

let jszipLaster;
function lastJSZip() {
	if (window.JSZip) return Promise.resolve(window.JSZip);
	jszipLaster ??= new Promise((løs, avvis) => {
		const s = Object.assign(document.createElement("script"), { src: "/vendor/jszip/jszip.min.js" });
		s.onload = () => løs(window.JSZip);
		s.onerror = () => avvis(new Error("Klarte ikke laste zip-biblioteket"));
		document.head.append(s);
	});
	return jszipLaster;
}

/**
 * Lager en zip med fangster, erfaringer, egne sonemerkinger, toppbesøk, egne turer, egne steder, sesongmål, hele databasen og bildene.
 * @returns {Promise<{ blob: Blob, navn: string, innhold: string }>} `innhold` sier hva som ble med
 */
export async function lagBackup() {
	const JSZip = await lastJSZip();
	const [fangster, erfaringer, egneSoner, toppbesok, egneTurer, egneSteder, målRader, bilder, dbBytes] = await Promise.all([
		query("SELECT * FROM fangster ORDER BY id"),
		query("SELECT * FROM erfaringer ORDER BY id"),
		query("SELECT * FROM egne_soner ORDER BY vann_id"),
		query("SELECT * FROM toppbesok ORDER BY id"),
		query("SELECT * FROM egne_turer ORDER BY id"),
		query("SELECT * FROM egne_steder ORDER BY id"),
		query("SELECT nokkel, verdi FROM meta WHERE nokkel GLOB 'maal:*'"),
		alleBilder(),
		eksporterDb(),
	]);
	const zip = new JSZip();
	const nå = new Date();
	zip.file(
		"fiskedagbok.json",
		JSON.stringify(
			{ app: APP_NAVN, format: 4, eksportert: nå.toISOString(), fangster, erfaringer, egneSoner, toppbesok, egneTurer, egneSteder, mål: Object.fromEntries(målRader.map((r) => [r.nokkel.slice(5), r.verdi])) },
			null,
			2,
		),
	);
	zip.file("karmoy.sqlite3", dbBytes);
	const mappe = zip.folder("bilder");
	for (const b of bilder) mappe.file(b.navn, b.fil);
	zip.file(
		"LES-MEG.txt",
		[
			`Backup av fiskedagboka fra ${APP_NAVN}.`,
			"",
			"fiskedagbok.json – fangster, erfaringer, egne sonemerkinger, toppbesøk, egne turer, egne steder og sesongmål (brukes ved gjenoppretting i appen)",
			"karmoy.sqlite3   – hele SQLite-databasen (kan åpnes med f.eks. DB Browser for SQLite)",
			"bilder/          – bildene (JPEG)",
			"",
			"Gjenopprett: Min logg → «Gjenopprett fra backup» og velg denne zip-fila.",
		].join("\n"),
	);
	const blob = await zip.generateAsync({ type: "blob", compression: "STORE" }); // JPEG er allerede komprimert
	const navn = `karmoy-fiskedagbok-${nå.toISOString().slice(0, 10)}.zip`;
	const innhold = `${fangster.length} fangster, ${erfaringer.length} erfaringer, ${egneSoner.length} egne sonemerkinger, ${toppbesok.length} toppbesøk, ${egneTurer.length} egne turer, ${egneSteder.length} egne steder, ${bilder.length} bilder`;
	return { blob, navn, innhold };
}

/** Lager backupen og laster den ned. `toast` viser hva som ble med. */
export async function eksporterBackup({ toast }) {
	const { blob, navn, innhold } = await lagBackup();
	const fil = new File([blob], navn, { type: "application/zip" });
	const url = URL.createObjectURL(fil);
	Object.assign(document.createElement("a"), { href: url, download: navn }).click();
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
	await settMeta("sist_backup", new Date().toISOString());
	await oppdaterBackupVarsel();
	if (!$("#logg").hidden) await visMinLogg();
	toast(`Backup laget: ${innhold}.`, 6000);
}

const FANGST_KOL = ["id", "vann_id", "vann_navn", "dato", "art", "vekt_gram", "lengde_cm", "redskap", "vaer_vind", "lat", "lng", "bilde_filnavn", "notat", "opprettet", "delt_vekt_gram"];
const EGEN_SONE_KOL = ["vann_id", "sone", "kilde", "opprettet"];
const TOPPBESØK_KOL = ["id", "topp_id", "topp_navn", "dato", "notat", "opprettet"];
const EGEN_TUR_KOL = ["id", "navn", "punkter", "linje", "km", "opprettet"];
const EGET_STED_KOL = ["id", "navn", "lng", "lat", "opprettet"];
const ERFARING_KOL = ["id", "vann_id", "vann_navn", "dato", "tittel", "tekst", "vindretning_tips", "bilde_filnavn", "opprettet"];
const TRYGT_FILNAVN = /^[a-z0-9_-]+\.(jpe?g|png|webp)$/i;

/** Raden med id-en stedet har nå: en eldre backup kan peke på en dobbel oppføring som er tatt ut (samme-sted.js). */
const medRiktigId = (r) => ({ ...r, ...(r.vann_id && { vann_id: riktigId(r.vann_id) }), ...(r.topp_id && { topp_id: riktigId(r.topp_id) }) });

/**
 * Gjenoppretter fra en backup-zip (spør først). Tabeller som mangler i eldre backuper (egne
 * sonemerkinger, toppbesøk, egne turer, egne steder, sesongmål), beholdes. `påEndring` oppdaterer det som vises etterpå.
 * @returns {Promise<boolean>} true når loggen ble gjenopprettet, false når brukeren svarte nei
 */
export async function importerBackup(fil, { toast, påEndring }) {
	const JSZip = await lastJSZip();
	const zip = await JSZip.loadAsync(fil);
	const json = zip.file("fiskedagbok.json");
	if (!json) throw new Error("Fila er ikke en backup fra denne appen (mangler fiskedagbok.json).");
	const data = JSON.parse(await json.async("string"));
	if (!Array.isArray(data.fangster) || !Array.isArray(data.erfaringer)) throw new Error("Ugyldig backup.");
	// Backup fra før sonemerkinger fantes (format 1) har ikke egneSoner – da beholdes dagens merkinger
	const egneSoner = Array.isArray(data.egneSoner) ? data.egneSoner : null;
	// Toppbesøk kom med format 3; eldre backuper har dem ikke, og da beholdes dagens besøk
	const toppbesok = Array.isArray(data.toppbesok) ? data.toppbesok : null;
	// Egne turer kom med format 4; eldre backuper har dem ikke, og da beholdes dagens turer
	const egneTurer = Array.isArray(data.egneTurer) ? data.egneTurer : null;
	// Egne steder kom senere (samme format); eldre backuper har dem ikke, og da beholdes dagens steder
	const egneSteder = Array.isArray(data.egneSteder) ? data.egneSteder : null;
	// Sesongmål kom senere; eldre backuper har dem ikke, og da beholdes dagens mål
	const mål = data.mål && typeof data.mål === "object" ? Object.entries(data.mål).filter(([år, v]) => /^\d{4}$/.test(år) && typeof v === "string") : null;
	const [{ n }] = await query(
		"SELECT (SELECT COUNT(*) FROM fangster) + (SELECT COUNT(*) FROM erfaringer)" + (egneSoner ? " + (SELECT COUNT(*) FROM egne_soner)" : "") + (toppbesok ? " + (SELECT COUNT(*) FROM toppbesok)" : "") + (egneTurer ? " + (SELECT COUNT(*) FROM egne_turer)" : "") + (egneSteder ? " + (SELECT COUNT(*) FROM egne_steder)" : "") + " AS n",
	);
	if (
		!confirm(
			`Gjenopprette ${data.fangster.length} fangster, ${data.erfaringer.length} erfaringer` +
				(egneSoner ? `, ${egneSoner.length} egne sonemerkinger` : "") +
				(toppbesok ? `, ${toppbesok.length} toppbesøk` : "") +
				(egneTurer ? `, ${egneTurer.length} egne turer` : "") +
				(egneSteder ? `, ${egneSteder.length} egne steder` : "") +
				` fra ${visDato(data.eksportert?.slice(0, 10))}?` +
				(n ? `\n\nDette erstatter de ${n} oppføringene som ligger på denne enheten nå.` : ""),
		)
	)
		return false;

	// Bildene først, så databasen (én transaksjon)
	const iBackup = new Set();
	for (const f of Object.values(zip.files)) {
		const navn = f.name.replace(/^bilder\//, "");
		if (f.dir || !f.name.startsWith("bilder/") || !TRYGT_FILNAVN.test(navn)) continue;
		await lagreBildefil(navn, await f.async("blob"));
		iBackup.add(navn);
	}
	const ins = (tabell, kol, r) => ({ sql: `INSERT INTO ${tabell} (${kol.join(", ")}) VALUES (${kol.map(() => "?").join(", ")})`, bind: kol.map((k) => r[k] ?? null) });
	await batch([
		{ sql: "DELETE FROM fangster" },
		{ sql: "DELETE FROM erfaringer" },
		...data.fangster.map((r) => ins("fangster", FANGST_KOL, medRiktigId(r))),
		...data.erfaringer.map((r) => ins("erfaringer", ERFARING_KOL, medRiktigId(r))),
		...(egneSoner ? [{ sql: "DELETE FROM egne_soner" }, ...utenDobleSoner(egneSoner).map((r) => ins("egne_soner", EGEN_SONE_KOL, r))] : []),
		...(toppbesok ? [{ sql: "DELETE FROM toppbesok" }, ...toppbesok.map((r) => ins("toppbesok", TOPPBESØK_KOL, medRiktigId(r)))] : []),
		...(egneTurer ? [{ sql: "DELETE FROM egne_turer" }, ...egneTurer.map((r) => ins("egne_turer", EGEN_TUR_KOL, r))] : []),
		...(egneSteder ? [{ sql: "DELETE FROM egne_steder" }, ...egneSteder.map((r) => ins("egne_steder", EGET_STED_KOL, r))] : []),
		...(mål ? [{ sql: "DELETE FROM meta WHERE nokkel GLOB 'maal:*'" }, ...mål.map(([år, v]) => ({ sql: "INSERT INTO meta (nokkel, verdi) VALUES (?, ?)", bind: [`maal:${år}`, v] }))] : []),
	]);
	// Rydd bort bilder som ikke hører til den gjenopprettede loggen
	for (const b of await alleBilder()) if (!iBackup.has(b.navn)) await slettBilde(b.navn).catch(() => {});
	beOmVarigLagring();
	const nå = new Date().toISOString();
	await settMeta("sist_endret", nå);
	await settMeta("sist_backup", nå);
	await oppdaterBackupVarsel();
	toast(
		`Gjenopprettet ${data.fangster.length} fangster, ${data.erfaringer.length} erfaringer` + (egneSoner ? `, ${egneSoner.length} sonemerkinger` : "") + (toppbesok ? `, ${toppbesok.length} toppbesøk` : "") + (egneTurer ? `, ${egneTurer.length} egne turer` : "") + (egneSteder ? `, ${egneSteder.length} egne steder` : "") + ".",
		6000,
	);
	await påEndring();
	return true;
}
