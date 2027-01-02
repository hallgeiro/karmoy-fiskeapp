/**
 * Tabellene i D1 som nummererte endringer (gjennomgangen 2026-12-21, B4). Workeren kjører de
 * endringene databasen mangler, første gang den brukes etter en publisering.
 *
 * Slik endrer du en tabell: legg en NY liste med SQL-setninger nederst i ENDRINGER. Endre aldri en
 * endring som er publisert: databasen har allerede kjørt den og kjører den ikke igjen.
 * test/skjema.spec.mjs feiler hvis en publisert endring er rørt.
 */

// ---------- Endringene ----------

/** Endring 1: tabellene slik de var 2026-12-21. Alt er «IF NOT EXISTS», så den er trygg på databasen fra før nummereringen. */
const ENDRING_1 = [
	`CREATE TABLE IF NOT EXISTS artsmeldinger (
		id      INTEGER PRIMARY KEY AUTOINCREMENT,
		sted    TEXT NOT NULL,
		art     TEXT NOT NULL,
		dag     TEXT NOT NULL,
		mottatt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	)`,
	`CREATE INDEX IF NOT EXISTS idx_artsmeldinger_sted ON artsmeldinger (sted, art)`,
	// Én rad per art og sted: eieren godkjenner arten på stedet én gang, ikke hver melding
	`CREATE TABLE IF NOT EXISTS stedsarter (
		sted      TEXT NOT NULL,
		art       TEXT NOT NULL,
		stedsnavn TEXT NOT NULL,
		status    TEXT NOT NULL DEFAULT 'venter' CHECK (status IN ('venter', 'godkjent', 'avvist')),
		vurdert   TEXT,
		PRIMARY KEY (sted, art)
	)`,
	`CREATE TABLE IF NOT EXISTS turer (
		id      INTEGER PRIMARY KEY AUTOINCREMENT,
		navn    TEXT NOT NULL,
		punkter TEXT NOT NULL,
		linje   TEXT NOT NULL,
		km      REAL NOT NULL,
		status  TEXT NOT NULL DEFAULT 'venter' CHECK (status IN ('venter', 'godkjent', 'avvist')),
		mottatt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		vurdert TEXT
	)`,
	// Navnet på stedet slik appen sendte det sist, til godkjenningssiden
	`CREATE TABLE IF NOT EXISTS steder (
		sted TEXT PRIMARY KEY,
		navn TEXT NOT NULL
	)`,
	`CREATE TABLE IF NOT EXISTS varsler (
		id      INTEGER PRIMARY KEY AUTOINCREMENT,
		sted    TEXT NOT NULL,
		type    TEXT NOT NULL,
		antall  INTEGER NOT NULL DEFAULT 1,
		mottatt TEXT NOT NULL,
		sist    TEXT NOT NULL,
		utloper TEXT NOT NULL
	)`,
	`CREATE INDEX IF NOT EXISTS idx_varsler_sted ON varsler (sted, type)`,
	`CREATE TABLE IF NOT EXISTS rettinger (
		id      INTEGER PRIMARY KEY AUTOINCREMENT,
		sted    TEXT NOT NULL,
		felt    TEXT NOT NULL,
		tekst   TEXT NOT NULL,
		status  TEXT NOT NULL DEFAULT 'venter' CHECK (status IN ('venter', 'godkjent', 'avvist')),
		mottatt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		vurdert TEXT
	)`,
	// Bruk per dag: ingen id for personer, enheter eller IP, bare hva som ble åpnet
	`CREATE TABLE IF NOT EXISTS telling (
		dag    TEXT NOT NULL,
		hva    TEXT NOT NULL,
		id     TEXT NOT NULL DEFAULT '',
		antall INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (dag, hva, id)
	)`,
	// Felles toppliste: én rad per enhet som er med. `kode` er en enveis-hash av en tilfeldig kode som
	// bare ligger på enheten, så bare den kan endre raden. Kallenavnet vises først når det er godkjent.
	`CREATE TABLE IF NOT EXISTS toppliste (
		id        INTEGER PRIMARY KEY AUTOINCREMENT,
		kode      TEXT NOT NULL UNIQUE,
		navn      TEXT NOT NULL,
		antall    INTEGER NOT NULL,
		status    TEXT NOT NULL DEFAULT 'venter' CHECK (status IN ('venter', 'godkjent', 'avvist')),
		oppdatert TEXT NOT NULL,
		vurdert   TEXT
	)`,
	`CREATE TABLE IF NOT EXISTS teller (
		nokkel TEXT NOT NULL,
		dag    TEXT NOT NULL,
		antall INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (nokkel, dag)
	)`,
];

/**
 * Endring 2: tips om fiskeplasser fra brukerne (eieren 2026-12-22). Bare navnet på stedet, en kort
 * tekst, punktet i kartet og kommunen lagres; ingenting om hvem som sendte tipset.
 */
const ENDRING_2 = [
	`CREATE TABLE IF NOT EXISTS plasstips (
		id      INTEGER PRIMARY KEY AUTOINCREMENT,
		kommune TEXT NOT NULL,
		navn    TEXT NOT NULL,
		tekst   TEXT NOT NULL,
		lat     REAL NOT NULL,
		lng     REAL NOT NULL,
		status  TEXT NOT NULL DEFAULT 'venter' CHECK (status IN ('venter', 'godkjent', 'avvist')),
		mottatt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		vurdert TEXT
	)`,
];

/** Endring 3: vekten på en delt fangst (eieren 2026-12-31), til snittet av alle fangster i vannet. NULL når den ikke er veid. */
const ENDRING_3 = ["ALTER TABLE artsmeldinger ADD COLUMN vekt_gram INTEGER"];

/** Endring 4: svarene på «Ting å prøve» (worker/prove.js, eieren 2027-01-02). Ny tabell, rører ingen andre data. */
const ENDRING_4 = [
	`CREATE TABLE IF NOT EXISTS prove_svar (
		id      TEXT PRIMARY KEY,
		svar    TEXT NOT NULL CHECK (svar IN ('virker', 'feil')),
		merknad TEXT NOT NULL DEFAULT '',
		svart   TEXT NOT NULL
	)`,
];

/** Alle endringene i rekkefølge. Nummeret er plassen i lista (første er 1). */
export const ENDRINGER = [ENDRING_1, ENDRING_2, ENDRING_3, ENDRING_4];

// ---------- Oppgradering ----------

/** Én rad som sier hvilket nummer databasen er kommet til. */
const VERSJONSTABELL = `CREATE TABLE IF NOT EXISTS skjemaversjon (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	nr INTEGER NOT NULL
)`;
const LES_NR = "SELECT nr FROM skjemaversjon WHERE id = 1";
const SETT_NR = "INSERT INTO skjemaversjon (id, nr) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET nr = excluded.nr";

async function lesNr(db) {
	const [, lest] = await db.batch([db.prepare(VERSJONSTABELL), db.prepare(LES_NR)]);
	return lest.results[0]?.nr ?? 0;
}

/**
 * Kjører endringene databasen mangler. Hver endring er én `batch` (en transaksjon i D1) sammen med
 * det nye nummeret, så en endring som feiler, ikke blir halvveis. To Worker-instanser kan starte
 * samtidig etter en publisering: feiler en endring fordi den andre instansen rakk den først, leses
 * nummeret på nytt og oppgraderingen fortsetter derfra.
 * @param {D1Database} db
 * @param {string[][]} [endringer]
 * @returns {Promise<{ fra: number, til: number }>} nummeret før og etter
 */
export async function oppgraderSkjema(db, endringer = ENDRINGER) {
	const fra = await lesNr(db);
	let nr = fra;
	while (nr < endringer.length) {
		try {
			await db.batch([...endringer[nr].map((sql) => db.prepare(sql)), db.prepare(SETT_NR).bind(nr + 1)]);
			nr++;
		} catch (e) {
			const nå = await lesNr(db);
			if (nå <= nr) throw e;
			nr = nå;
		}
	}
	return { fra, til: nr };
}
