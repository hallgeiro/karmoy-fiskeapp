// Backup, gjenoppretting og «Flytt til ny telefon» med hele loggen: alle brukertabellene, sesongmål og
// bilder. Dette er det eneste stedet en feil kan koste brukeren loggen, så testene sammenligner alt
// før og etter. Overføringen går gjennom den ekte serverkoden (worker/overforing.js) med en bøtte i minnet.
import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { LEVETID_MS, svarOverføring } from "../worker/overforing.js";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

const AKSNES = "s123643";

let feil;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
	// Serverdelen ellers (godkjente arter, varsler, telling) er ikke tema her
	await page.route(/\/api\/(arter|naa|rettinger|turer|toppliste|telling)$/, (r) => r.fulfill({ json: {} }));
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

// ---------- Hjelpere ----------

/**
 * Fyller loggen med én rad i hver brukertabell (to fangster), et sesongmål og to bilder.
 * `merke` skiller innholdet i to logger fra hverandre.
 */
async function fyllLogg(page, merke = "") {
	await page.evaluate(
		async ({ vann, merke }) => {
			const { batch } = await import("/db.js");
			const { lagreBilde } = await import("/bilder.js");
			const bilde = async (farge) => {
				const lerret = new OffscreenCanvas(40, 30);
				const ctx = lerret.getContext("2d");
				ctx.fillStyle = farge;
				ctx.fillRect(0, 0, 40, 30);
				return new File([await lerret.convertToBlob({ type: "image/png" })], "foto.png", { type: "image/png" });
			};
			const fangstBilde = await lagreBilde(await bilde("#c33"), "fangst");
			const erfaringBilde = await lagreBilde(await bilde("#36c"), "erfaring");
			await batch([
				{
					sql: "INSERT INTO fangster (vann_id, vann_navn, dato, art, vekt_gram, lengde_cm, redskap, vaer_vind, lat, lng, bilde_filnavn, notat, delt_vekt_gram) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 450)",
					bind: [vann, "Aksnesvatnet", "2026-06-12T18:30", "Ørret", 450, 32.5, "Sluk", "Sørvest 4 m/s", 59.3821, 5.3502, fangstBilde, `Tok på første kast${merke}`],
				},
				{ sql: "INSERT INTO fangster (vann_id, vann_navn, dato, art) VALUES (?, ?, ?, ?)", bind: ["sjo-5", "Sandve", "2026-07-01T06:10", "Sei"] },
				{
					sql: "INSERT INTO erfaringer (vann_id, vann_navn, dato, tittel, tekst, vindretning_tips, bilde_filnavn) VALUES (?, ?, ?, ?, ?, ?, ?)",
					bind: [vann, "Aksnesvatnet", "2026-06-13", `Best fra nordsiden${merke}`, "Dypt rett utenfor steinen.", "Sørvest", erfaringBilde],
				},
				{ sql: "INSERT INTO egne_soner (vann_id, sone, kilde) VALUES (?, ?, ?)", bind: ["s607048", "Vest-Karmøy", "Avklart med grunneierlaget"] },
				{ sql: "INSERT INTO toppbesok (topp_id, topp_navn, dato, notat) VALUES (?, ?, ?, ?)", bind: ["t1", "Søre Sålefjell", "2026-08-02", "Klarvær"] },
				{
					sql: "INSERT INTO egne_turer (navn, punkter, linje, km) VALUES (?, ?, ?, ?)",
					bind: [`Rundt Aksnesvatnet${merke}`, JSON.stringify([{ lng: 5.35, lat: 59.382, navn: "Start" }, { lng: 5.355, lat: 59.385, navn: "Nord" }]), JSON.stringify([[5.35, 59.382], [5.355, 59.385]]), 2.1],
				},
				{ sql: "INSERT INTO egne_steder (navn, lng, lat) VALUES (?, ?, ?)", bind: ["Hytta", 5.351, 59.383] },
				{ sql: "INSERT OR REPLACE INTO meta (nokkel, verdi) VALUES ('maal:2026', ?)", bind: [JSON.stringify({ turer: 10, fisk: 25 })] },
			]);
		},
		{ vann: AKSNES, merke },
	);
}

/** Alt brukeren eier, slik det ligger på enheten: radene i hver tabell, sesongmålene og bildene (navn og størrelse). */
function lesLogg(page) {
	return page.evaluate(async () => {
		const { query } = await import("/db.js");
		const { alleBilder } = await import("/bilder.js");
		const ut = {};
		for (const [tabell, orden] of [["fangster", "id"], ["erfaringer", "id"], ["egne_soner", "vann_id"], ["toppbesok", "id"], ["egne_turer", "id"], ["egne_steder", "id"]]) {
			ut[tabell] = await query(`SELECT * FROM ${tabell} ORDER BY ${orden}`);
		}
		ut.mål = await query("SELECT nokkel, verdi FROM meta WHERE nokkel GLOB 'maal:*' ORDER BY nokkel");
		ut.bilder = (await alleBilder()).map((b) => ({ navn: b.navn, byte: b.fil.size })).sort((a, b) => a.navn.localeCompare(b.navn));
		return ut;
	});
}

/** Tømmer loggen, som på en ny telefon. */
async function tømLogg(page) {
	await page.evaluate(async () => {
		const { batch } = await import("/db.js");
		const { alleBilder, slettBilde } = await import("/bilder.js");
		await batch(["fangster", "erfaringer", "egne_soner", "toppbesok", "egne_turer", "egne_steder"].map((t) => ({ sql: `DELETE FROM ${t}` })).concat({ sql: "DELETE FROM meta WHERE nokkel GLOB 'maal:*'" }));
		for (const b of await alleBilder()) await slettBilde(b.navn);
	});
}

async function åpneMinLogg(page) {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#nav-logg");
	await expect(page.locator("[data-eksporter]")).toBeVisible();
}

/** Trykker «Eksporter backup» og gir zip-fila som Buffer. */
async function eksporter(page) {
	const [nedlasting] = await Promise.all([page.waitForEvent("download"), page.click("[data-eksporter]")]);
	expect(nedlasting.suggestedFilename()).toMatch(/^karmoy-fiskedagbok-\d{4}-\d{2}-\d{2}\.zip$/);
	const strøm = await nedlasting.createReadStream();
	const deler = [];
	for await (const del of strøm) deler.push(del);
	return Buffer.concat(deler);
}

/** Velger en backup-fil i «Gjenopprett fra backup» og svarer `svar` på spørsmålet om å erstatte loggen. */
async function gjenopprett(page, buffer, svar = "ja") {
	page.once("dialog", (d) => (svar === "ja" ? d.accept() : d.dismiss()));
	await page.setInputFiles("[data-importer]", { name: "backup.zip", mimeType: "application/zip", buffer });
}

// ---------- Backup og gjenoppretting ----------

test("backup og gjenoppretting gir tilbake hele loggen: alle tabellene, sesongmål og bilder", async ({ page }) => {
	await åpneMinLogg(page);
	await fyllLogg(page);
	const før = await lesLogg(page);
	expect(før.fangster).toHaveLength(2);
	expect(før.bilder).toHaveLength(2);

	const zipBuffer = await eksporter(page);
	await expect(page.locator("#toast")).toContainText("Backup laget: 2 fangster, 1 erfaringer, 1 egne sonemerkinger, 1 toppbesøk, 1 egne turer, 1 egne steder, 2 bilder");
	// Fila inneholder det LES-MEG lover: JSON, hele databasen og bildene
	const zip = await JSZip.loadAsync(zipBuffer);
	const json = JSON.parse(await zip.file("fiskedagbok.json").async("string"));
	expect(json.format).toBe(4);
	expect(json.fangster).toEqual(før.fangster);
	expect(json.mål).toEqual({ 2026: JSON.stringify({ turer: 10, fisk: 25 }) });
	expect((await zip.file("karmoy.sqlite3").async("uint8array")).slice(0, 15)).toEqual(new Uint8Array(Buffer.from("SQLite format 3")));
	expect(Object.keys(zip.files).filter((n) => /^bilder\/.+/.test(n)).sort()).toEqual(før.bilder.map((b) => `bilder/${b.navn}`));

	// Ny telefon med en annen logg: alt der skal erstattes, også bildet som ikke hører til backupen
	await tømLogg(page);
	await fyllLogg(page, " (annen logg)");
	expect((await lesLogg(page)).bilder.map((b) => b.navn)).not.toEqual(før.bilder.map((b) => b.navn));

	await gjenopprett(page, zipBuffer);
	await expect(page.locator("#toast")).toContainText("Gjenopprettet 2 fangster, 1 erfaringer, 1 sonemerkinger, 1 toppbesøk, 1 egne turer, 1 egne steder");
	expect(await lesLogg(page)).toEqual(før);
	// Bildet kan åpnes igjen, ikke bare filnavnet
	const bildeOk = await page.evaluate(async (navn) => {
		const { hentBildefil } = await import("/bilder.js");
		const bilde = await createImageBitmap(await hentBildefil(navn));
		return bilde.width;
	}, før.fangster[0].bilde_filnavn);
	expect(bildeOk).toBe(40);
});

test("en eldre backup uten de nyere tabellene beholder dem som ligger på enheten", async ({ page }) => {
	await åpneMinLogg(page);
	await fyllLogg(page);
	const før = await lesLogg(page);
	// Format 1 hadde bare fangster og erfaringer
	const zip = new JSZip();
	const gammelFangst = { id: 7, vann_id: AKSNES, vann_navn: "Aksnesvatnet", dato: "2025-05-01T10:00", art: "Gjedde", vekt_gram: 2100, lengde_cm: null, redskap: null, vaer_vind: null, lat: null, lng: null, bilde_filnavn: null, notat: null, opprettet: "2025-05-01T08:00:00.000Z" };
	zip.file("fiskedagbok.json", JSON.stringify({ app: "Karmøy Fiskevann", format: 1, eksportert: "2025-05-02T12:00:00.000Z", fangster: [gammelFangst], erfaringer: [] }));

	await gjenopprett(page, await zip.generateAsync({ type: "nodebuffer" }));
	await expect(page.locator("#toast")).toContainText("Gjenopprettet 1 fangster, 0 erfaringer.");
	const etter = await lesLogg(page);
	expect(etter.fangster).toEqual([{ ...gammelFangst, delt_vekt_gram: null }]); // kolonnen kom etter backupen
	expect(etter.erfaringer).toEqual([]);
	for (const tabell of ["egne_soner", "toppbesok", "egne_turer", "egne_steder", "mål"]) expect(etter[tabell], tabell).toEqual(før[tabell]);
	// Bildene hørte til fangsten og erfaringen som ble erstattet
	expect(etter.bilder).toEqual([]);
});

test("loggen står urørt når brukeren svarer nei, og når fila ikke er en backup", async ({ page }) => {
	await åpneMinLogg(page);
	await fyllLogg(page);
	const før = await lesLogg(page);
	const zipBuffer = await eksporter(page);

	await tømLogg(page);
	await fyllLogg(page, " (annen logg)");
	const annen = await lesLogg(page);
	expect(annen).not.toEqual(før);
	await gjenopprett(page, zipBuffer, "nei");
	expect(await lesLogg(page)).toEqual(annen);

	const feilZip = new JSZip();
	feilZip.file("notat.txt", "ikke en backup");
	await page.setInputFiles("[data-importer]", { name: "feil.zip", mimeType: "application/zip", buffer: await feilZip.generateAsync({ type: "nodebuffer" }) });
	await expect(page.locator("#toast")).toContainText("Gjenoppretting feilet: Fila er ikke en backup fra denne appen");
	// En backup med ødelagte rader skal ikke slette noe: alt skjer i én transaksjon
	const ødelagt = new JSZip();
	ødelagt.file("fiskedagbok.json", JSON.stringify({ format: 4, eksportert: "2026-12-21T12:00:00.000Z", fangster: [{ id: 1, dato: null, art: null }], erfaringer: [] }));
	await gjenopprett(page, await ødelagt.generateAsync({ type: "nodebuffer" }));
	await expect(page.locator("#toast")).toContainText("Gjenoppretting feilet");
	const etter = await lesLogg(page);
	for (const tabell of ["fangster", "erfaringer", "egne_soner", "toppbesok", "egne_turer", "egne_steder", "mål"]) expect(etter[tabell], tabell).toEqual(annen[tabell]);
});

// ---------- Flytt til ny telefon ----------

/** R2-bøtte i minnet med de kallene worker/overforing.js bruker. */
function lagBøtte() {
	const lager = new Map();
	return {
		lager,
		head: async (k) => lager.get(k) ?? null,
		get: async (k) => (lager.has(k) ? { ...lager.get(k), body: lager.get(k).bytes } : null),
		put: async (k, kropp) => {
			const bytes = new Uint8Array(await new Response(kropp).arrayBuffer());
			const objekt = { key: k, bytes, size: bytes.byteLength, uploaded: new Date() };
			lager.set(k, objekt);
			return objekt;
		},
		delete: async (k) => void [k].flat().forEach((x) => lager.delete(x)),
		list: async () => ({ objects: [...lager.values()] }),
	};
}

/** Lar appens kall til /api/overforing/* gå til den ekte serverkoden. `nå()` er serverens klokke. */
async function ekteOverføring(page, bøtte, nå = () => new Date()) {
	await page.route("**/api/overforing/*", async (rute) => {
		const req = rute.request();
		const kropp = req.postDataBuffer();
		const hoder = { Origin: new URL(req.url()).origin, ...(kropp ? { "Content-Length": String(kropp.byteLength) } : {}) };
		const svar = await svarOverføring(new Request(req.url(), { method: req.method(), headers: hoder, body: kropp ?? undefined }), { OVERFORING: bøtte }, { nå: nå() });
		await rute.fulfill({ status: svar.status, contentType: svar.headers.get("Content-Type"), body: Buffer.from(await svar.arrayBuffer()) });
	});
}

test("flytt til ny telefon: hele loggen med bilder går gjennom serveren og kommer likt fram", async ({ page }) => {
	const bøtte = lagBøtte();
	await ekteOverføring(page, bøtte);
	await åpneMinLogg(page);
	await fyllLogg(page);
	const før = await lesLogg(page);

	await page.click("[data-overforing]");
	await page.click("[data-send-overforing]");
	const kode = await page.locator("[data-kode]").innerText();
	await expect(page.locator(".overforing")).toContainText("Sendt: 2 fangster, 1 erfaringer, 1 egne sonemerkinger, 1 toppbesøk, 1 egne turer, 1 egne steder, 2 bilder");
	// Serveren har én kryptert kopi og kan ikke lese den
	expect(bøtte.lager.size).toBe(1);
	const [kopi] = [...bøtte.lager.values()];
	expect(Buffer.from(kopi.bytes).toString("latin1")).not.toContain("fiskedagbok.json");

	// Den nye telefonen: tom logg, samme kode
	await tømLogg(page);
	page.once("dialog", (d) => d.accept());
	await page.fill(".overforing [name=kode]", kode);
	await page.click("[data-hent-overforing]");
	await expect(page.locator("#toast")).toContainText("Gjenopprettet 2 fangster");
	expect(await lesLogg(page)).toEqual(før);
	// Kopien slettes fra serveren når loggen er på plass
	await expect.poll(() => bøtte.lager.size).toBe(0);
});

test("flytt til ny telefon: en kode som er over 24 timer gammel, gir beskjed og rører ikke loggen", async ({ page }) => {
	const bøtte = lagBøtte();
	let forskyvning = 0;
	await ekteOverføring(page, bøtte, () => new Date(Date.now() + forskyvning));
	await åpneMinLogg(page);
	await fyllLogg(page);
	await page.click("[data-overforing]");
	await page.click("[data-send-overforing]");
	const kode = await page.locator("[data-kode]").innerText();

	await tømLogg(page);
	await fyllLogg(page, " (annen logg)");
	const annen = await lesLogg(page);
	forskyvning = LEVETID_MS + 60_000;
	await page.fill(".overforing [name=kode]", kode);
	await page.click("[data-hent-overforing]");
	await expect(page.locator(".overforing .skjema-feil")).toContainText("Overføringen er utløpt");
	expect(await lesLogg(page)).toEqual(annen);
	expect(bøtte.lager.size).toBe(0);
	// 404 for den utløpte koden står i konsollen; det er ventet her
	expect(feil.filter((f) => !f.startsWith("Failed to load resource"))).toEqual([]);
	feil.length = 0;
});
