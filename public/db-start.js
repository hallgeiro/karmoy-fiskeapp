// Starter databasen (db-worker.js med SQLite WASM, ca. 1,5 MB) med en gang siden lastes, samtidig
// med resten av appen. Uten denne startet den først når alle modulene til app.js var hentet, og
// vannene kom tilsvarende senere. Vanlig skript (ikke modul), så det kjører før modulene.
// db.js tar over workeren og meldingene den har rukket å sende.
//
// Workeren har ikke localStorage, så den valgte kommunen sendes med i navnet («kommune:bokn»).
// Nøkkelen og forstavelsen er de samme som i kommuner.js (KOMMUNE_NØKKEL, WORKER_NAVN_FORSTAVELSE);
// workeren sjekker selv at kommunen finnes.
(() => {
	let kommune = "";
	try {
		kommune = localStorage.getItem("kommune") ?? "";
	} catch {
		/* privat modus: workeren bruker standardkommunen */
	}
	const worker = new Worker("/db-worker.js", { type: "module", name: `kommune:${kommune}` });
	const meldinger = [];
	const feil = [];
	worker.onmessage = (e) => meldinger.push(e);
	worker.onerror = (e) => feil.push(e);
	globalThis.tidligDb = { worker, meldinger, feil };
})();
