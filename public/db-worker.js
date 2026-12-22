// SQLite (WASM) i egen worker, lagret i nettleserens OPFS.
//
// Lagring, i prioritert rekkefølge:
//   1. "opfs"          – krever COOP/COEP-headerne i public/_headers (SharedArrayBuffer)
//   2. "opfs-sahpool"  – OPFS uten SharedArrayBuffer
//   3. minne           – ingen lagring (f.eks. privat vindu); data hentes på nytt hver gang
//
// Ved oppstart sammenlignes versjonslinja i /data/<kommune>/seed.sql med den som sist ble
// importert. Er den ny, eller er en annen kommune valgt, importeres fila i én transaksjon. Uten
// nett brukes det som allerede ligger i databasen. Tabellen ferskvann har bare vannene i den valgte
// kommunen; brukerens logg er felles for alle kommunene.
//
// Brukerens egne data (fangster, erfaringer) ligger i egne tabeller (skjema.js, nummererte
// endringer) som seed.sql aldri rører: seed.sql erstatter bare tabellen ferskvann, og workeren nekter å
// kjøre en seed-fil som nevner brukertabellene. Bildene ligger som filer i
// OPFS-mappa /bilder; databasen lagrer bare filnavnet.
//
// Meldinger inn:  { id, type: "query", sql, bind? }        → { id, rader }
//                 { id, type: "run", sql, bind? }          → { id, endringer, sisteId }
//                 { id, type: "batch", setninger: [{sql, bind}] } (én transaksjon) → { id }
//                 { id, type: "lagre-bilde", navn, blob }  → { id }
//                 { id, type: "slett-bilde", navn }        → { id }
//                 { id, type: "eksporter-db" }             → { id, bytes }  (Uint8Array)
// Meldinger ut:   { type: "klar", lagring, sqlite, dataVersjon, importert, frakoblet, tregtNett }
//                 { id, feil } ved feil
import { STANDARD_KOMMUNE, valgtKommuneId } from "/kommuner.js";
import { oppgraderSkjema } from "/skjema.js";
import sqlite3InitModule from "/vendor/sqlite/index.mjs";

const DB_FIL = "/karmoy.sqlite3";
/** Kommunen vannene hentes for (fra navnet db-start.js ga workeren). */
const KOMMUNE = valgtKommuneId();
const SEED_URL = `/data/${KOMMUNE}/seed.sql`;
/**
 * Har vi vann lagret fra før, venter vi høyst så lenge (ms) på å sjekke om det finnes nye. Ved
 * vannet er dekningen ofte dårlig, og da skal appen starte med de lagrede vannene i stedet for å vente.
 */
const SEED_TIDSFRIST = 3000;

let db;
let sqlite3;

/** Navnene på brukerens tabeller (skjema.js). En seed.sql som nevner dem, kjøres ikke. */
const BRUKERTABELLER = /\b(fangster|erfaringer|egne_soner|toppbesok|egne_turer|egne_steder|meta)\b/i;

// Feil i SQLites hjelpe-workere håndteres av SQLite selv (den faller tilbake til
// annen lagring). Ikke la dem boble opp til siden som «databasen feilet».
addEventListener("error", (e) => {
	console.warn("Feil i SQLite-worker:", e.message);
	e.preventDefault();
});

async function åpne() {
	const sqlite3 = await sqlite3InitModule();
	// sqlite3.oo1.OpfsDb finnes bare når "opfs"-VFS-en ble installert
	if (sqlite3.oo1.OpfsDb) {
		try {
			return { db: new sqlite3.oo1.OpfsDb(DB_FIL, "c"), lagring: "opfs", sqlite3 };
		} catch (e) {
			console.warn("OPFS-VFS feilet, prøver opfs-sahpool", e);
		}
	}
	try {
		// sahpool låser filene eksklusivt; venter vi på en annen fane, gi opp etter litt
		const pool = await Promise.race([
			sqlite3.installOpfsSAHPoolVfs({ name: "karmoy-sahpool" }),
			new Promise((_, avvis) => setTimeout(() => avvis(new Error("tidsavbrudd")), 4000)),
		]);
		return { db: new pool.OpfsSAHPoolDb(DB_FIL), lagring: "opfs-sahpool", sqlite3 };
	} catch (e) {
		console.warn("OPFS er ikke tilgjengelig – bruker minne", e);
	}
	return { db: new sqlite3.oo1.DB(":memory:", "c"), lagring: "minne", sqlite3 };
}

const versjonAv = (sql) => sql.match(/^-- versjon: (\S+)/)?.[1] ?? null;

/** Versjonen av vannene som ligger i databasen, eller null når de er for en annen kommune enn den valgte. */
function lagretVersjon() {
	// Før kommunevalget fantes, var alle vann Karmøys
	const kommune = db.selectValue("SELECT verdi FROM meta WHERE nokkel = 'data_kommune'") ?? STANDARD_KOMMUNE;
	if (kommune !== KOMMUNE) return null;
	return db.selectValue("SELECT verdi FROM meta WHERE nokkel = 'data_versjon'") ?? null;
}

/**
 * Vannene som ligger lagret, er for en annen kommune, og de nye kunne ikke hentes: tøm tabellen, så
 * kartet ikke viser vann fra feil kommune. De hentes neste gang appen startes med nett.
 */
function tømVannFraAnnenKommune() {
	try {
		db.exec("DELETE FROM ferskvann; DELETE FROM meta WHERE nokkel IN ('data_versjon', 'data_kommune')");
	} catch {
		/* ingen vann lagret ennå */
	}
}

async function oppdaterData() {
	db.exec("CREATE TABLE IF NOT EXISTS meta (nokkel TEXT PRIMARY KEY, verdi TEXT)");
	const før = lagretVersjon();
	let sql;
	try {
		// no-cache: revaliderer mot serveren (ETag), så uendret fil koster lite
		const signal = før ? AbortSignal.timeout(SEED_TIDSFRIST) : undefined;
		const res = await fetch(SEED_URL, { cache: "no-cache", signal });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		sql = await res.text();
	} catch (e) {
		// Tregt nett: bruk vannene vi har, og sjekk på nytt neste gang appen startes
		if (e.name === "TimeoutError") return { dataVersjon: før, importert: false, frakoblet: false, tregtNett: true };
		// Uten nett og uten lagrede vann: fangstloggen skal likevel virke
		if (!før) tømVannFraAnnenKommune();
		return { dataVersjon: før, importert: false, frakoblet: true, ingenVann: !før };
	}
	const ny = versjonAv(sql);
	// En vann-fil som ikke kan brukes skal aldri stoppe appen: behold forrige vann-data
	const avvis = (grunn) => {
		console.error(`Vann-data ble ikke importert: ${grunn}`);
		return { dataVersjon: før, importert: false, frakoblet: false, ingenVann: !før, importFeil: grunn };
	};
	if (!ny) return avvis("seed.sql mangler versjonslinje");
	// Sikring: vann-data skal aldri kunne røre brukerens fangster og erfaringer
	if (BRUKERTABELLER.test(sql.replace(/^--.*$/gm, ""))) return avvis("seed.sql nevner brukertabellene – stoppet for å beskytte dine data");
	if (ny === før) return { dataVersjon: før, importert: false, frakoblet: false };

	try {
		// Én transaksjon: feiler noe, rulles alt tilbake og forrige vann-data beholdes
		db.transaction((t) => {
			t.exec(sql);
			t.exec({ sql: "INSERT OR REPLACE INTO meta (nokkel, verdi) VALUES ('data_versjon', ?), ('data_kommune', ?)", bind: [ny, KOMMUNE] });
		});
	} catch (e) {
		return avvis(e.message);
	}
	return { dataVersjon: ny, importert: true, frakoblet: false };
}

const klar = (async () => {
	const åpnet = await åpne();
	db = åpnet.db;
	sqlite3 = åpnet.sqlite3;
	oppgraderSkjema(db);
	const status = await oppdaterData();
	return { lagring: åpnet.lagring, sqlite: åpnet.sqlite3.version.libVersion, ...status };
})();

klar.then(
	(info) => postMessage({ type: "klar", ...info }),
	(e) => postMessage({ type: "klar", feil: e.message }),
);

// ---------- Bilder i OPFS (/bilder) ----------
const TRYGT_FILNAVN = /^[a-z0-9_-]+\.(jpe?g|png|webp)$/i;

async function bildemappe() {
	const rot = await navigator.storage.getDirectory();
	return rot.getDirectoryHandle("bilder", { create: true });
}

async function lagreBilde(navn, blob) {
	if (!TRYGT_FILNAVN.test(navn)) throw new Error("Ugyldig filnavn");
	const fil = await (await bildemappe()).getFileHandle(navn, { create: true });
	const data = new Uint8Array(await blob.arrayBuffer());
	if (fil.createSyncAccessHandle) {
		// Støttes i workere i alle moderne nettlesere (også Safari)
		const h = await fil.createSyncAccessHandle();
		try {
			h.truncate(0);
			h.write(data, { at: 0 });
			h.flush();
		} finally {
			h.close();
		}
	} else {
		const w = await fil.createWritable();
		await w.write(data);
		await w.close();
	}
}

async function slettBilde(navn) {
	if (!TRYGT_FILNAVN.test(navn)) throw new Error("Ugyldig filnavn");
	try {
		await (await bildemappe()).removeEntry(navn);
	} catch (e) {
		if (e.name !== "NotFoundError") throw e;
	}
}

onmessage = async ({ data }) => {
	const { id, type, sql, bind } = data;
	try {
		await klar;
		if (type === "query") {
			postMessage({ id, rader: db.exec({ sql, bind, rowMode: "object", returnValue: "resultRows" }) });
		} else if (type === "run") {
			db.exec({ sql, bind });
			postMessage({ id, endringer: db.changes(), sisteId: Number(db.selectValue("SELECT last_insert_rowid()")) });
		} else if (type === "batch") {
			db.transaction((t) => {
				for (const s of data.setninger) t.exec({ sql: s.sql, bind: s.bind });
			});
			postMessage({ id });
		} else if (type === "lagre-bilde") {
			await lagreBilde(data.navn, data.blob);
			postMessage({ id });
		} else if (type === "slett-bilde") {
			await slettBilde(data.navn);
			postMessage({ id });
		} else if (type === "eksporter-db") {
			const bytes = sqlite3.capi.sqlite3_js_db_export(db);
			postMessage({ id, bytes }, [bytes.buffer]);
		} else {
			throw new Error(`Ukjent meldingstype: ${type}`);
		}
	} catch (e) {
		postMessage({ id, feil: e.message });
	}
};
