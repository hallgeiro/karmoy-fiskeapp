// Starter databasen (db-worker.js med SQLite WASM, ca. 1,5 MB) med en gang siden lastes, samtidig
// med resten av appen. Uten denne startet den først når alle modulene til app.js var hentet, og
// vannene kom tilsvarende senere. Vanlig skript (ikke modul), så det kjører før modulene.
// db.js tar over workeren og meldingene den har rukket å sende.
(() => {
	const worker = new Worker("/db-worker.js", { type: "module" });
	const meldinger = [];
	const feil = [];
	worker.onmessage = (e) => meldinger.push(e);
	worker.onerror = (e) => feil.push(e);
	globalThis.tidligDb = { worker, meldinger, feil };
})();
