// Liten etterligning av Cloudflare D1 på Node sin innebygde SQLite, for testene av worker/index.js.
// Bare det Workeren bruker: prepare().bind().first()/all()/run() og batch().
import { DatabaseSync } from "node:sqlite";

export function lagD1() {
	const db = new DatabaseSync(":memory:");
	const kjør = (sql, verdier) => {
		const stmt = db.prepare(sql);
		if (stmt.columns().length) return { results: stmt.all(...verdier), meta: { changes: 0 } };
		const r = stmt.run(...verdier);
		return { results: [], meta: { changes: Number(r.changes) } };
	};
	const setning = (sql, verdier = []) => ({
		bind: (...v) => setning(sql, v),
		first: async () => kjør(sql, verdier).results[0] ?? null,
		all: async () => kjør(sql, verdier),
		run: async () => kjør(sql, verdier),
		kjør: () => kjør(sql, verdier),
	});
	return {
		prepare: (sql) => setning(sql),
		batch: async (setninger) => {
			db.exec("BEGIN");
			try {
				const res = setninger.map((s) => s.kjør());
				db.exec("COMMIT");
				return res;
			} catch (e) {
				db.exec("ROLLBACK");
				throw e;
			}
		},
		sql: db,
	};
}
