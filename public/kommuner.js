// Det som er felles for alle kommunene i Tur og Fisk: appens navn og adresse, lista over kommunene
// som kan velges, hvilken som er valgt, og områdene serverdelen godtar. Innstillingene for hver
// kommune står i public/kommuner/<id>.js, og appen laster bare fila for den valgte kommunen
// (public/kommune.js). Fila har ingen importer, så nettleseren, workerne i appen, Node (skriptene
// og testene) og Cloudflare-Workeren leser den som den er.
//
// Ny kommune: docs/ny-kommune.md.

// ---------- Appen ----------

/** Appens navn, slik det står i titler, backupen og delte lenker. */
export const APP_NAVN = "Tur og Fisk";
/** Adressen appen er publisert på (uten skråstrek til slutt). Esri-rutenøkkelen er låst til den. */
export const APP_ADRESSE = "https://turogfisk.no";
/**
 * Adresser appen lå på før. De viser fortsatt appen, men sender rett videre til APP_ADRESSE
 * (public/flyttet.js).
 */
export const GAMLE_ADRESSER = ["https://karmoyfiske.hallgeirolsen.com"];
/** Tidssonen klokkeslett vises i (Fisketider, flo og fjære). */
export const TIDSSONE = "Europe/Oslo";

// ---------- Kommunene ----------

/**
 * Kommunene på Haugalandet (eieren 2026-12-22), i den rekkefølgen de står i velgeren.
 *   id        navnet på innstillingsfila (public/kommuner/<id>.js) og datamappa (public/data/<id>/)
 *   nr        Kartverkets kommunenummer
 *   klar      om kommunen kan velges; de andre står i velgeren som «kommer»
 *   værpunkt  ett punkt midt i kommunen som værvarselet hentes for (appen og worker/vaer.js)
 */
export const KOMMUNER = [
	{ id: "karmoy", navn: "Karmøy", nr: "1149", klar: true, værpunkt: { lat: 59.27, lng: 5.28 } },
	{ id: "bokn", navn: "Bokn", nr: "1145", klar: true, værpunkt: { lat: 59.21, lng: 5.44 } },
	{ id: "haugesund", navn: "Haugesund", nr: "1106", klar: true, værpunkt: { lat: 59.43, lng: 5.27 } },
	{ id: "tysvaer", navn: "Tysvær", nr: "1146", klar: true, værpunkt: { lat: 59.36, lng: 5.6 } },
	{ id: "sveio", navn: "Sveio", nr: "4612", klar: true, værpunkt: { lat: 59.55, lng: 5.36 } },
	{ id: "vindafjord", navn: "Vindafjord", nr: "1160", klar: true, værpunkt: { lat: 59.58, lng: 5.82 } },
	{ id: "etne", navn: "Etne", nr: "4611", klar: true, værpunkt: { lat: 59.75, lng: 6.1 } },
	{ id: "utsira", navn: "Utsira", nr: "1151", klar: true, værpunkt: { lat: 59.31, lng: 4.89 } },
];

/** Kommunen som er valgt når brukeren ikke har valgt selv: den appen startet med. */
export const STANDARD_KOMMUNE = "karmoy";
/** Nøkkelen i localStorage for valgt kommune. */
export const KOMMUNE_NØKKEL = "kommune";
/** Navnet i adressen når kommunevalget følger med fra en gammel adresse: ?kommune=<id> (db-start.js). */
export const KOMMUNE_PARAMETER = "kommune";
/** Workerne i appen har ikke localStorage; de får kommunen i navnet sitt («kommune:bokn», db-start.js). */
export const WORKER_NAVN_FORSTAVELSE = "kommune:";

/** Kommunen med denne id-en hvis den kan velges, ellers null. */
export const kommuneMedId = (id) => KOMMUNER.find((k) => k.id === id && k.klar) ?? null;

/** Det brukeren, workeren eller skriptet har bedt om, uten å sjekke at kommunen finnes. */
function ønsketKommune() {
	try {
		const lagret = globalThis.localStorage?.getItem(KOMMUNE_NØKKEL);
		if (lagret) return lagret;
	} catch {
		/* privat modus, eller Node uten lager */
	}
	const navn = typeof globalThis.name === "string" ? globalThis.name : "";
	if (navn.startsWith(WORKER_NAVN_FORSTAVELSE)) return navn.slice(WORKER_NAVN_FORSTAVELSE.length);
	const prosess = globalThis.process;
	const arg = prosess?.argv?.indexOf("--kommune") ?? -1;
	if (arg >= 0) return prosess.argv[arg + 1];
	return prosess?.env?.KOMMUNE ?? null;
}

/**
 * Id-en til den valgte kommunen. I nettleseren er det valget i localStorage, i appens workere navnet
 * workeren fikk, og i skriptene `--kommune <id>` eller miljøvariabelen KOMMUNE. Uten valg, eller med
 * en kommune som ikke kan velges, gjelder STANDARD_KOMMUNE.
 */
export function valgtKommuneId() {
	return kommuneMedId(ønsketKommune())?.id ?? STANDARD_KOMMUNE;
}

/** Husker valget av kommune. Gir false når det ikke kan lagres (privat modus) eller kommunen ikke kan velges. */
export function lagreKommunevalg(id) {
	if (!kommuneMedId(id)) return false;
	try {
		globalThis.localStorage.setItem(KOMMUNE_NØKKEL, id);
		return true;
	} catch {
		return false;
	}
}

// ---------- Veien mellom kommunene ----------

/**
 * Veien til et vann kan starte hvor som helst innenfor dette, [[vest, sør], [øst, nord]], uansett
 * hvilken kommune som er valgt: startstedet huskes når du bytter kommune (eieren 2026-12-23). Rommer
 * kartområdet til alle kommunene, men ikke resten av landet.
 */
export const START_OMRÅDE = [[4.5, 58.9], [7.8, 60.5]];

// ---------- Områdene i serverdelen ----------
// Serverdelen er felles for alle kommunene, så områdene dekker hele Haugalandet med margin.

/** Turer som deles, må ligge innenfor dette, [[vest, sør], [øst, nord]] (worker/index.js). */
export const SERVER_TUR_OMRÅDE = [[4.5, 58.9], [6.8, 60.2]];
/** Flo og fjære hentes bare for punkter innenfor dette (worker/vaer.js). */
export const SERVER_TIDEVANN_OMRÅDE = { vest: 4.5, sør: 58.9, øst: 6.8, nord: 60.2 };
/**
 * Kartbilder innenfor dette mellomlagres i Cloudflare; resten sendes videre til kilden, så Workeren
 * ikke blir en åpen mellomstasjon (worker/fliser.js).
 */
export const SERVER_FLIS_OMRÅDE = { vest: 4.0, sør: 58.5, øst: 7.8, nord: 60.5 };
