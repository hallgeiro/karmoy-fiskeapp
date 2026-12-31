// Brukerens tabeller i SQLite på enheten, som nummererte endringer (gjennomgangen 2026-12-21, F3).
// db-worker.js kjører de endringene databasen mangler, hver gang appen starter.
//
// Slik endrer du en brukertabell:
//   1. Legg en NY tekst nederst i ENDRINGER (f.eks. «ALTER TABLE fangster ADD COLUMN …»). Endre aldri
//      en endring som er publisert: telefonene har allerede kjørt den og kjører den ikke igjen.
//      test/skjema.spec.mjs feiler hvis en publisert endring er rørt.
//   2. Ny tabell: ta den også med i BRUKERTABELLER i db-worker.js og i backup.js.
//   3. Brukerens data skal overleve: en endring flytter eller utvider, den sletter ikke.

// ---------- Endringene ----------

/** Endring 1: tabellene slik de var 2026-12-21. Alt er «IF NOT EXISTS», så den er trygg på databaser fra før nummereringen. */
const ENDRING_1 = `
CREATE TABLE IF NOT EXISTS fangster (
	id            INTEGER PRIMARY KEY AUTOINCREMENT,
	vann_id       TEXT,              -- ferskvann.id (OSM-id); kan bli foreldreløs hvis vannet forsvinner fra datasettet
	vann_navn     TEXT,              -- navnet da fangsten ble logget, så den kan vises uansett
	dato          TEXT NOT NULL,     -- lokal tid, 'YYYY-MM-DDTHH:MM'
	art           TEXT NOT NULL,
	vekt_gram     INTEGER CHECK (vekt_gram IS NULL OR vekt_gram > 0),
	lengde_cm     REAL    CHECK (lengde_cm IS NULL OR lengde_cm > 0),
	redskap       TEXT,
	vaer_vind     TEXT,
	lat           REAL,              -- fiskeplass fra GPS, hvis brukeren ville
	lng           REAL,
	bilde_filnavn TEXT,              -- fil i OPFS-mappa /bilder
	notat         TEXT,
	opprettet     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_fangster_vann ON fangster (vann_id, dato DESC);
CREATE INDEX IF NOT EXISTS idx_fangster_dato ON fangster (dato DESC);
CREATE TABLE IF NOT EXISTS erfaringer (
	id               INTEGER PRIMARY KEY AUTOINCREMENT,
	vann_id          TEXT,
	vann_navn        TEXT,
	dato             TEXT NOT NULL,  -- 'YYYY-MM-DD'
	tittel           TEXT NOT NULL,
	tekst            TEXT,
	vindretning_tips TEXT,
	bilde_filnavn    TEXT,
	opprettet        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_erfaringer_vann ON erfaringer (vann_id, dato DESC);
-- Brukerens egen merking: «dette vannet hører til fiskekortsone X». Ikke bekreftet av kommunen.
CREATE TABLE IF NOT EXISTS egne_soner (
	vann_id   TEXT PRIMARY KEY,
	sone      TEXT NOT NULL CHECK (sone IN ('Vest-Karmøy', 'Øst-Karmøy', 'Avaldsnes', 'Fastlandet/Fosen')),
	kilde     TEXT,              -- hvor brukeren har det fra, f.eks. «Avklart med grunneierlaget»
	opprettet TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Topptellingen: topper brukeren har vært på (public/topper.js). topp_id er id-en i data/topper.json.
CREATE TABLE IF NOT EXISTS toppbesok (
	id        INTEGER PRIMARY KEY AUTOINCREMENT,
	topp_id   TEXT NOT NULL,
	topp_navn TEXT,              -- navnet da besøket ble lagret, så det kan vises uansett
	dato      TEXT NOT NULL,     -- 'YYYY-MM-DD'
	notat     TEXT,
	opprettet TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_toppbesok_topp ON toppbesok (topp_id, dato DESC);
-- Dine egne turer (turlista): en gåtur lagret med navn (public/app.js, lagreGåtur).
CREATE TABLE IF NOT EXISTS egne_turer (
	id        INTEGER PRIMARY KEY AUTOINCREMENT,
	navn      TEXT NOT NULL,
	punkter   TEXT NOT NULL,     -- JSON: [{ lng, lat, navn, id?, vann? }] som i gåturen (gatur.js)
	linje     TEXT NOT NULL,     -- JSON: gangveien [[lng, lat], …], så turen vises uten å regnes ut igjen
	km        REAL NOT NULL,
	opprettet TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Dine egne steder: navn du har gitt punkter i «Lag egen tur» (public/app.js). Nye turer som starter
-- ved eller går innom stedet, får navnet.
CREATE TABLE IF NOT EXISTS egne_steder (
	id        INTEGER PRIMARY KEY AUTOINCREMENT,
	navn      TEXT NOT NULL,
	lng       REAL NOT NULL,
	lat       REAL NOT NULL,
	opprettet TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);`;

/**
 * Endring 2: fire vann og ni topper sto to ganger (samme-sted.js, 2026-12-23). Det brukeren har lagret på
 * oppføringen som er tatt ut, flyttes til den som er igjen. En egen sonemerking som alt finnes der, beholdes.
 */
const ENDRING_2 = `
UPDATE fangster SET vann_id = 's791983' WHERE vann_id = 's909318';
UPDATE fangster SET vann_id = 's125084' WHERE vann_id = 's549218';
UPDATE fangster SET vann_id = 's707148' WHERE vann_id = 's792328';
UPDATE fangster SET vann_id = 's100141' WHERE vann_id = 's731276';
UPDATE erfaringer SET vann_id = 's791983' WHERE vann_id = 's909318';
UPDATE erfaringer SET vann_id = 's125084' WHERE vann_id = 's549218';
UPDATE erfaringer SET vann_id = 's707148' WHERE vann_id = 's792328';
UPDATE erfaringer SET vann_id = 's100141' WHERE vann_id = 's731276';
UPDATE OR IGNORE egne_soner SET vann_id = 's791983' WHERE vann_id = 's909318';
UPDATE OR IGNORE egne_soner SET vann_id = 's125084' WHERE vann_id = 's549218';
UPDATE OR IGNORE egne_soner SET vann_id = 's707148' WHERE vann_id = 's792328';
UPDATE OR IGNORE egne_soner SET vann_id = 's100141' WHERE vann_id = 's731276';
UPDATE toppbesok SET topp_id = 't60534' WHERE topp_id = 't366876';
UPDATE toppbesok SET topp_id = 't609970' WHERE topp_id = 't302170';
UPDATE toppbesok SET topp_id = 't363962' WHERE topp_id = 't912937';
UPDATE toppbesok SET topp_id = 't913663' WHERE topp_id = 't936898';
UPDATE toppbesok SET topp_id = 't147809' WHERE topp_id = 't428284';
UPDATE toppbesok SET topp_id = 't278058' WHERE topp_id = 't269939';
UPDATE toppbesok SET topp_id = 't56286' WHERE topp_id = 't725414';
UPDATE toppbesok SET topp_id = 't792333' WHERE topp_id = 't482770';
UPDATE toppbesok SET topp_id = 't280461' WHERE topp_id = 't523657';`;

/**
 * Endring 3: om fangsten er delt, og med hvilken vekt (eieren 2026-12-31). NULL = ikke delt herfra (eller delt
 * før dette ble lagret), 0 = delt uten vekt, ellers vekten som ble sendt. Da telles ikke fisken to ganger i
 * snittet av alle fangster (snittvekt.js), og den samme fangsten deles ikke på nytt.
 */
const ENDRING_3 = "ALTER TABLE fangster ADD COLUMN delt_vekt_gram INTEGER";

/** Alle endringene i rekkefølge. Nummeret er plassen i lista (første er 1). */
export const ENDRINGER = [ENDRING_1, ENDRING_2, ENDRING_3];

// ---------- Oppgradering ----------

/**
 * Kjører endringene databasen mangler, én transaksjon per endring, og husker hvor langt den er kommet
 * i SQLites `user_version`. Feiler en endring, rulles den tilbake og feilen kastes; databasen står
 * da på forrige nummer. En database som er nyere enn koden (appen startet fra en eldre lagret kopi),
 * røres ikke.
 * @param {{ selectValue: (sql: string) => unknown, transaction: (fn: (t: { exec: (sql: string) => unknown }) => void) => void }} db SQLite-databasen (oo1-grensesnittet)
 * @param {string[]} [endringer]
 * @returns {{ fra: number, til: number }} nummeret før og etter
 */
export function oppgraderSkjema(db, endringer = ENDRINGER) {
	const fra = Number(db.selectValue("PRAGMA user_version")) || 0;
	let til = fra;
	for (let nr = fra; nr < endringer.length; nr++) {
		db.transaction((t) => {
			t.exec(endringer[nr]);
			t.exec(`PRAGMA user_version = ${nr + 1}`);
		});
		til = nr + 1;
	}
	return { fra, til };
}
