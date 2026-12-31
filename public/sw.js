// Service worker for Tur og Fisk.
// - App-filene (HTML/JS/CSS) hentes fra nettet først, så en ny versjon vises med
//   en gang etter publisering. Svarer nettet tregt når appen åpnes (dårlig dekning
//   ved vannene), startes hele appen fra lagret kopi i stedet; se nettFørst.
// - Fiskevann-data ligger i SQLite/OPFS (db-worker.js), så /data/<kommune>/seed.sql går
//   rett til nettet; uten nett bruker workeren det som allerede er lagret.
// - De andre datafilene for den valgte kommunen (/data/<kommune>/*.json) lagres første gang appen
//   henter dem (app.js henter dem etter oppstart), ikke ved installasjonen: da lastes bare den
//   valgte kommunens data.
// - Kartbilder fra /fliser/ (Kartverket, høyder, nattlys og kommunens stier via Workeren, se
//   worker/fliser.js): lagres etter hvert som du ser på dem (maks MAX_TILES). Esris flyfoto lagres ikke.
const VERSION = "v45";
const NETT_TIDSFRIST = 4000;
/** Vannene per kommune: /data/<kommune>/seed.sql. Hentes alltid fra nettet (ligger i SQLite på enheten). */
const SEED_STI = /^\/data\/[a-z-]+\/seed\.sql$/;
/**
 * Svarer ikke nettet på siden innen så mange ms når appen åpnes, startes appen fra lagret kopi.
 * Før ventet hver fil for seg på nettet (opptil NETT_TIDSFRIST), etter hverandre, og med dårlig
 * dekning tok oppstarten 13–50 sekunder (målt 2026-12-17).
 */
const TREG_NETT_MS = 1500;
const SHELL = `shell-${VERSION}`;
/**
 * Uavhengig av appversjonen, så kartflisene beholdes ved oppdatering. v2: bildene kommer nå fra
 * /fliser/ i stedet for rett fra Kartverket, så de gamle (v1) slettes.
 */
const TILES = "tiles-v2";
/**
 * De delte turene fra forrige gang appen hadde nett. Appen skriver og leser dem selv
 * (DELTE_TURER_LAGER i deling.js, samme navn); her står navnet bare for at de ikke skal slettes
 * når appen oppdateres.
 */
const DELTE_TURER = "delte-turer-v1";
/** Kartbilder fra alle kildene til sammen (ca. 10–40 kB hver). */
const MAX_TILES = 1500;
/**
 * Ryddingen lister alle lagrede kartbilder, og det tar lengre tid jo flere som ligger der. I 3D og
 * «Fly veien» kommer det mange bilder i sekundet, så det ryddes høyst så ofte (ms).
 */
const RYDD_PAUSE_MS = 60_000;

const SHELL_FILES = [
	"/",
	"/index.html",
	"/style.css",
	"/app.js",
	"/felles.js",
	"/ikoner.js",
	"/feilfanger.js",
	"/kommune.js",
	"/kommuner.js",
	"/kommuner/karmoy.js",
	"/kommuner/bokn.js",
	"/kommuner/haugesund.js",
	"/kommuner/sveio.js",
	"/kommuner/utsira.js",
	"/kommuner/vindafjord.js",
	"/kommuner/etne.js",
	"/kommuner/tysvaer.js",
	"/kommunepunkt.js",
	"/kommunevalg.js",
	"/sidezoom.js",
	"/nokler.js",
	"/overforing.js",
	"/flytt.js",
	"/rute.js",
	"/vannkart.js",
	"/ringer.js",
	"/vaksted.js",
	"/sjopynt.js",
	"/db.js",
	"/db-start.js",
	"/bilder.js",
	"/logg.js",
	"/merker.js",
	"/arter.js",
	"/artfilm.js",
	"/artfilmer.js",
	"/lister.js",
	"/astro.js",
	"/huggtabell.js",
	"/fisketider.js",
	"/varsel.js",
	"/terreng.js",
	"/flislast.js",
	"/flismaate.js",
	"/flisarbeid.js",
	"/flisarbeider.js",
	"/flisoppgaver.js",
	"/nattlys.js",
	"/jevnzoom.js",
	"/vannflate.js",
	"/flyfotolag.js",
	"/stilag.js",
	"/flyttet.js",
	"/gangvei.js",
	"/folgmeg.js",
	"/nodhjelp.js",
	"/naermeg.js",
	"/del.js",
	"/lakseelver.js",
	"/stedsvaer.js",
	"/sjofiske.js",
	"/plasstips.js",
	"/friluft.js",
	"/skalldyr.js",
	"/data/skalldyr.json",
	"/samme-sted.js",
	"/sok.js",
	"/turer.js",
	"/vannliste.js",
	"/turkart.js",
	"/egentur.js",
	"/topper.js",
	"/toppliste.js",
	"/toppkart.js",
	"/regler.js",
	"/veivalg.js",
	"/infoboks.js",
	"/snittvekt.js",
	"/tegnforklaring.js",
	"/backup.js",
	"/deling.js",
	"/gatur.js",
	"/stedsnavn.js",
	"/tidevann.js",
	"/sesong.js",
	"/vendor/jszip/jszip.min.js",
	"/db-worker.js",
	"/skjema.js",
	"/vendor/sqlite/index.mjs",
	"/vendor/sqlite/sqlite3.wasm",
	// SQLite starter hjelpe-workeren med ?vfs=… og leser parameteren fra sin egen URL,
	// så disse må lagres og matches med query
	"/vendor/sqlite/sqlite3-opfs-async-proxy.js?vfs=opfs",
	"/vendor/sqlite/sqlite3-opfs-async-proxy.js?vfs=opfs-wl",
	"/manifest.webmanifest",
	"/vendor/leaflet/leaflet.css",
	"/vendor/leaflet/leaflet.js",
	"/icons/icon.svg",
	"/icons/icon-192.png",
];

self.addEventListener("install", (e) => {
	// cache: "reload" – ikke ta med gamle filer fra nettleserens HTTP-cache inn i den nye versjonen
	e.waitUntil(
		caches
			.open(SHELL)
			.then((c) => c.addAll(SHELL_FILES.map((u) => new Request(u, { cache: "reload" }))))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (e) => {
	const keep = new Set([SHELL, TILES, DELTE_TURER]);
	e.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (e) => {
	const req = e.request;
	if (req.method !== "GET") return;
	const url = new URL(req.url);

	if (url.origin !== self.location.origin) return;
	if (url.pathname.startsWith("/fliser/")) {
		e.respondWith(tile(req));
		return;
	}
	// Serverdelen (worker/index.js): alltid nettet; deling.js tar vare på en kopi selv
	if (url.pathname.startsWith("/api/")) return;

	// Sjøfiskeplassene, turstiene, toppene og turforslagene er små filer og lagres som appfilene (de er ikke i SQLite)
	if (SEED_STI.test(url.pathname)) return;

	e.respondWith(nettFørst(req));
});

/**
 * Om appen ble åpnet fra lagret kopi fordi nettet var tregt. Da hentes også resten av filene fra
 * lagret kopi, så alle filene er fra samme versjon og ingen venter på nettet.
 */
let fraLagret = false;

/** Lagret kopi av en app-fil. Sider matches uten «?…», og uten nett faller de tilbake til index.html. */
async function lagret(cache, req, tilForsiden = false) {
	if (req.mode !== "navigate") return cache.match(req);
	return (await cache.match(req, { ignoreSearch: true })) || (tilForsiden ? cache.match("/index.html") : undefined);
}

/**
 * App-filer: nettet først (ny versjon med en gang), lagret kopi uten nett. Når appen åpnes og nettet
 * ikke svarer innen TREG_NETT_MS, brukes lagret kopi av hele appen. Nettsvaret som kommer senere,
 * lagres ikke, så lagret kopi ikke blir en blanding av to versjoner.
 */
async function nettFørst(req) {
	const cache = await caches.open(SHELL);
	if (req.mode === "navigate") {
		const kopi = await lagret(cache, req);
		fraLagret = false;
		if (kopi) {
			const nett = fetch(req).catch(() => null);
			const svar = await Promise.race([nett, new Promise((løs) => setTimeout(() => løs("treg"), TREG_NETT_MS))]);
			if (svar === "treg" || !svar?.ok) {
				fraLagret = true;
				return kopi;
			}
			await cache.put(req, svar.clone());
			return svar;
		}
	} else if (fraLagret) {
		const kopi = await lagret(cache, req);
		if (kopi) return kopi;
	}
	try {
		const res = await Promise.race([
			fetch(req),
			new Promise((_, avvis) => setTimeout(() => avvis(new Error("tidsfrist")), NETT_TIDSFRIST)),
		]);
		if (res.ok) await cache.put(req, res.clone());
		return res;
	} catch {
		// Nettet svarte ikke: resten av oppstarten tar lagret kopi med en gang
		fraLagret = true;
		return (await lagret(cache, req, true)) || Response.error();
	}
}

async function tile(req) {
	const cache = await caches.open(TILES);
	const hit = await cache.match(req);
	if (hit) return hit;
	try {
		const res = await fetch(req);
		if (res.ok || res.type === "opaque") {
			await cache.put(req, res.clone());
			ryddVedBehov(cache);
		}
		return res;
	} catch {
		return Response.error();
	}
}

let sistRyddet = 0;

/**
 * Rydder når det er minst RYDD_PAUSE_MS siden sist. Mellom ryddingene kan lageret gå litt over
 * MAX_TILES. Nettleseren kan stoppe service workeren når som helst; da ryddes det ved neste kartbilde.
 */
function ryddVedBehov(cache) {
	const nå = Date.now();
	if (nå - sistRyddet < RYDD_PAUSE_MS) return;
	sistRyddet = nå;
	trim(cache).catch(() => {});
}

async function trim(cache) {
	const keys = await cache.keys();
	for (let i = 0; i < keys.length - MAX_TILES; i++) await cache.delete(keys[i]);
}
