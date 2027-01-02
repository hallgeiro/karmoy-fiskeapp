import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { ENDRINGER as ENHET, oppgraderSkjema as oppgraderEnhet } from "../public/skjema.js";
import { ENDRINGER as SERVER, oppgraderSkjema as oppgraderServer } from "../worker/skjema.js";
import { lagD1 } from "./hjelp/d1.mjs";

const hash = (tekst) => createHash("sha256").update(tekst).digest("hex").slice(0, 16);

/**
 * Fingeravtrykk av endringene som er publisert. En publisert endring kjøres aldri igjen på
 * telefonene eller i D1, så den skal ikke røres: legg en ny endring nederst i ENDRINGER, og før
 * fingeravtrykket av den inn her.
 */
const PUBLISERT = {
	enhet: ["ea2f54a2440868cd", "41f8607cf024ecc4", "00173a6b906c48a9"],
	server: ["ac3f9579aa659920", "faa5b2d75f123002", "368ce373ffd148c9", "9df21e64b27e832c"],
};

/** Node sin SQLite med de tre kallene oppgraderingen bruker fra SQLite WASM (oo1). */
function lagEnhetDb() {
	const sql = new DatabaseSync(":memory:");
	const db = {
		sql,
		exec: (tekst) => sql.exec(tekst),
		selectValue: (tekst) => Object.values(sql.prepare(tekst).get() ?? {})[0],
		transaction(fn) {
			sql.exec("BEGIN");
			try {
				fn(db);
				sql.exec("COMMIT");
			} catch (e) {
				sql.exec("ROLLBACK");
				throw e;
			}
		},
	};
	return db;
}

const tabeller = (sql) => sql.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);

describe("publiserte endringer er ikke rørt", () => {
	it("på enheten", () => {
		expect(ENHET.map(hash), "En publisert endring i public/skjema.js er endret. Legg en ny nederst i stedet.").toEqual(PUBLISERT.enhet);
	});
	it("på serveren", () => {
		expect(SERVER.map((e) => hash(e.join(";"))), "En publisert endring i worker/skjema.js er endret. Legg en ny nederst i stedet.").toEqual(PUBLISERT.server);
	});
});

describe("databasen på enheten", () => {
	it("en ny database får alle tabellene og siste nummer", () => {
		const db = lagEnhetDb();
		expect(oppgraderEnhet(db)).toEqual({ fra: 0, til: ENHET.length });
		expect(tabeller(db.sql)).toEqual(["egne_soner", "egne_steder", "egne_turer", "erfaringer", "fangster", "toppbesok"]);
		expect(oppgraderEnhet(db)).toEqual({ fra: ENHET.length, til: ENHET.length });
	});

	it("en database fra før nummereringen beholder dataene og får nummer", () => {
		const db = lagEnhetDb();
		db.exec(ENHET[0]);
		db.exec("INSERT INTO fangster (dato, art) VALUES ('2026-12-01T10:00', 'Ørret')");
		expect(db.selectValue("PRAGMA user_version")).toBe(0);
		oppgraderEnhet(db);
		expect(db.selectValue("PRAGMA user_version")).toBe(ENHET.length);
		expect(db.selectValue("SELECT art FROM fangster")).toBe("Ørret");
	});

	it("en ny endring kjøres én gang, og bare den", () => {
		const db = lagEnhetDb();
		oppgraderEnhet(db);
		db.exec("INSERT INTO fangster (dato, art) VALUES ('2026-12-01T10:00', 'Ørret')");
		const med = [...ENHET, "ALTER TABLE fangster ADD COLUMN agn TEXT"];
		expect(oppgraderEnhet(db, med)).toEqual({ fra: ENHET.length, til: ENHET.length + 1 });
		expect(oppgraderEnhet(db, med)).toEqual({ fra: ENHET.length + 1, til: ENHET.length + 1 });
		expect(db.sql.prepare("SELECT art, agn FROM fangster").get()).toEqual({ art: "Ørret", agn: null });
	});

	it("en endring som feiler, rulles helt tilbake og nummeret står", () => {
		const db = lagEnhetDb();
		oppgraderEnhet(db);
		const med = [...ENHET, "ALTER TABLE fangster ADD COLUMN agn TEXT; ALTER TABLE finnes_ikke ADD COLUMN x TEXT"];
		expect(() => oppgraderEnhet(db, med)).toThrow();
		expect(db.selectValue("PRAGMA user_version")).toBe(ENHET.length);
		expect(db.sql.prepare("PRAGMA table_info(fangster)").all().map((k) => k.name)).not.toContain("agn");
	});

	it("en database som er nyere enn koden, røres ikke", () => {
		const db = lagEnhetDb();
		oppgraderEnhet(db, [...ENHET, "ALTER TABLE fangster ADD COLUMN agn TEXT"]);
		expect(oppgraderEnhet(db)).toEqual({ fra: ENHET.length + 1, til: ENHET.length + 1 });
	});
});

describe("databasen på serveren (D1)", () => {
	const NY = ["ALTER TABLE turer ADD COLUMN merknad TEXT"];

	it("en ny database får alle tabellene og siste nummer", async () => {
		const db = lagD1();
		expect(await oppgraderServer(db)).toEqual({ fra: 0, til: SERVER.length });
		expect(tabeller(db.sql)).toEqual(["artsmeldinger", "plasstips", "prove_svar", "rettinger", "skjemaversjon", "steder", "stedsarter", "teller", "telling", "toppliste", "turer", "varsler"]);
		expect(await oppgraderServer(db)).toEqual({ fra: SERVER.length, til: SERVER.length });
	});

	it("databasen fra før nummereringen beholder dataene, og en ny endring kjøres én gang", async () => {
		const db = lagD1();
		for (const sql of SERVER[0]) db.sql.exec(sql);
		db.sql.exec("INSERT INTO steder (sted, navn) VALUES ('sjo-5', 'Sandve')");
		expect(await oppgraderServer(db, [...SERVER, NY])).toEqual({ fra: 0, til: SERVER.length + 1 });
		expect(await oppgraderServer(db, [...SERVER, NY])).toEqual({ fra: SERVER.length + 1, til: SERVER.length + 1 });
		expect(db.sql.prepare("SELECT navn FROM steder").get().navn).toBe("Sandve");
	});

	it("en endring som feiler, rulles tilbake og nummeret står", async () => {
		const db = lagD1();
		await oppgraderServer(db);
		await expect(oppgraderServer(db, [...SERVER, [...NY, "ALTER TABLE finnes_ikke ADD COLUMN x TEXT"]])).rejects.toThrow();
		expect(db.sql.prepare("SELECT nr FROM skjemaversjon").get().nr).toBe(SERVER.length);
		expect(db.sql.prepare("PRAGMA table_info(turer)").all().map((k) => k.name)).not.toContain("merknad");
	});

	it("to instanser som oppgraderer samtidig, ender begge på siste nummer", async () => {
		const db = lagD1();
		await oppgraderServer(db);
		// Den andre instansen rekker endringen mellom lesingen og skrivingen til den første
		let kall = 0;
		const treg = {
			...db,
			batch: async (setninger) => {
				// Første kall leser nummeret, andre kall er endringen
				if (++kall === 2) await oppgraderServer(db, [...SERVER, NY]);
				return db.batch(setninger);
			},
		};
		expect(await oppgraderServer(treg, [...SERVER, NY])).toEqual({ fra: SERVER.length, til: SERVER.length + 1 });
	});
});
