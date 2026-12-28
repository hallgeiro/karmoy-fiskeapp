// Felles for delene av 3D-siden (3d.js og 3d-*.js): tilstanden de deler, konstanter flere av dem
// bruker, meldingen øverst og fargene. Delt ut av 3d.js (gjennomgangen 2026-12-21).
import { STATUS } from "/felles.js";
import { KART_SENTRUM, KART_STARTUTSNITT } from "/kommune.js";

export const $ = (sel) => document.querySelector(sel);

// ---------- Konstanter ----------
export const TIDSSONE = "Europe/Oslo";
export const MIN_MS = 60000;
export const MINUTTER_PER_DØGN = 1440;
export const TERRENG_URL = "/fliser/terreng/{z}/{x}/{y}.png"; // AWS Terrain Tiles via Workeren (worker/fliser.js)
export const TERRENG_MAKS_ZOOM = 15;
/**
 * Karmøy er flatt; høydene forsterkes litt så terrenget synes. 2 → 1,8 (eieren 2026-12-17, «10 % mindre»),
 * så 1,2 etter sammenligning av ×1,8, ×1,4 og ×1,0 (eieren 2026-12-18: «Bruk 1.2x på høyden»).
 */
export const TERRENG_FORSTERKNING = 1.2;
// Nattlys fra NASA GIBS: VIIRS Night Lights 2016 (hvite lys med gjennomsiktighet, maks zoom 8, ca. 600 m).
export const NATTLYS_URL = "/fliser/nattlys/{z}/{x}/{y}.png"; // NASA GIBS via Workeren (worker/fliser.js)
export const NATTLYS_PROTOKOLL = "nattlys";
/** Høydeflisene går via terreng.js, som retter feilpunkter (dype groper i sjøen). */
export const TERRENG_PROTOKOLL = "terreng";
/**
 * Flyfotoet går via et lite minne (flislast.js), så bildene «Fly veien» har hentet foran kameraet,
 * er klare i det kartet ber om dem. Bare i minnet mens siden er åpen; ingenting lagres (Esris vilkår).
 */
export const FLYFOTO_PROTOKOLL = "flyfoto";
/** De stiplede stiene fra kartet over flyfotoet (stilag.js). */
export const STILAG_PROTOKOLL = "stilag";
/**
 * Det dypeste nivået Esri har flyfoto på hos oss: nivå 19 ga 404 på alle stedene som ble prøvd i de
 * åtte kommunene 2026-12-22. Kartet forstørrer nivå 18 når det zoomes lenger inn (som i det vanlige kartet).
 */
export const FLYFOTO_MAKS_ZOOM = 18;
/** Så mange flyfoto-bilder holdes i minnet (ca. 10 kB hver). */
export const FLYFOTO_HUSK = 1200;
/**
 * Lysprikkene lages ned til zoom 16, så de er skarpe også nært (husene ligger fortsatt på et
 * rutenett med ca. 40 m mellom mulige hus); dypere zoom forstørrer dem.
 */
export const NATTLYS_MAKS_ZOOM = 16;
export const KARMØY_SENTRUM = KART_SENTRUM;
export const NABO_RADIUS_M = 4000;
export const NABO_MAKS = 8;
export const NABO_MIN_ZOOM = 13;
/** Et trykk så nær en vann-sirkel (piksler) regnes som treff; sirklene er små på skrå. */
export const TREFF_PX = 20;
export const OVERSIKT = { zoom: 10.4, pitch: 45, bearing: 0 };
/** Kommunens utsnitt som [[vest, sør], [øst, nord]], slik MapLibre vil ha det. */
export const KOMMUNE_UTSNITT = [[KART_STARTUTSNITT[0][1], KART_STARTUTSNITT[0][0]], [KART_STARTUTSNITT[1][1], KART_STARTUTSNITT[1][0]]];
/** Luft (piksler) rundt kommunen når oversikten zoomer inn på en liten kommune. */
export const OVERSIKT_LUFT_PX = 20;
/**
 * Når kameraet flyttes så en tur eller en vei synes i sin helhet, zoomer det aldri lenger inn enn
 * dette. En stibit på noen titalls meter ga ellers zoom 19,5: uklart flyfoto og ingenting rundt.
 */
export const HELE_RUTA_MAKS_ZOOM = 16;
/** Start-kamera: 72° viser himmel og horisont. «Fly rundt» senker vinkelen, se FLY_PITCH. */
export const NÆRBILDE = { zoom: 14.6, pitch: 72, bearing: 20 };
export const FLY_TIL_MS = 2500;
/**
 * Fart for «Fly rundt» (sekunder per runde) og «Spill av dagen» (sekunder per døgn). Valget huskes.
 * Sakte er standard: da rekker kartbildene å laste, og telefonen hakker mindre.
 */
export const FART = {
	sakte: { rundeSek: 180, døgnSek: 90, veiMps: 120 },
	normal: { rundeSek: 90, døgnSek: 40, veiMps: 250 },
	rask: { rundeSek: 45, døgnSek: 20, veiMps: 500 },
};
export const FART_STANDARD = "sakte";
export const FART_NØKKEL = "3d-fart";
/**
 * Hvor nær terrenget kameraet er i «Fly rundt», «Fly veien» og «Fly turen» (eieren 2026-12-22: «litt nærmere
 * terrenget, eller velge det. Kan være veldig nyttig på korte turer»). `zoom` legges til kameraets
 * zoom: ett nivå er halve avstanden, omtrent 310 m over bakken i stedet for 620 m på en telefon. Et helt nivå,
 * så kartbildene som hentes på forhånd, er de samme rutene ett nivå finere (sonerNær i flislast.js);
 * to nivåer nærmere ble uklart, flyfotoet har ikke flere detaljer. `fart` ganges med farten, så
 * bakken går like fort over skjermen som fra høyden.
 */
export const AVSTAND = {
	høyt: { zoom: 0, fart: 1 },
	nært: { zoom: 1, fart: 0.5 },
};
export const AVSTAND_NØKKEL = "3d-avstand";
/** Kortere turer enn dette flys nært til brukeren velger noe annet: fra høyden synes hele turen på én gang. */
export const KORT_TUR_M = 2000;
export const PANEL_SAMMEN_NØKKEL = "3d-panel-sammen";
export const MELDING_MS = 9000;


const PRIKK_KANT = "#ffffff";
/** Fyllet i prikken til et vann brukeren selv har merket med sone. */
const EGEN_FYLL = "#ffffff";
const cssFarge = (navn) => getComputedStyle(document.documentElement).getPropertyValue(navn).trim();
export const statusFarge = (status) => cssFarge((STATUS[status] ?? STATUS.ukjent_grunneier).cssVar);
/** Farge for en sjøfiskeplass, som i kartet: mørkeblå, oransje for et forslag og lilla for et tips. */
const sjøFarge = (p) => cssFarge(p.forslag ? "--status-usikkert" : p.tips ? "--fisket" : "--sjo");
/** Farge for et vann eller en sjøfiskeplass. */
export const fargeFor = (v) => {
	if (v.sjø) return sjøFarge(v);
	return v.egen ? EGEN_FYLL : statusFarge(v.status);
};
/**
 * Kanten rundt prikken. Brukerens egen merking er snudd (hvit prikk med grønn kant), så den aldri
 * ser ut som kommunens fiskekortvann (grønn prikk med hvit kant).
 */
export const kantFor = (v) => (v.egen ? statusFarge("fiskekort") : PRIKK_KANT);
/** Stilen til en prikk i HTML (navnelapper og linja under navnet), samme farger som i kartet. */
export const prikkStil = (v) => `background:${fargeFor(v)};border-color:${kantFor(v)}`;


// ---------- Tilstand ----------
/**
 * Tilstanden delene av 3D-siden deler. Ett objekt, fordi en modul ikke kan sette en variabel i en
 * annen: alle leser og skriver `tilstand.kart`, `tilstand.valgt` osv.
 */
export const tilstand = {
	/** MapLibre-kartet (settes i lagKart i 3d.js). */
	kart: null,
	alleVann: [],
	/** Sjøfiskeplassene (tillegg, se sjofiske.js): lastes når 3D åpnes for en sjøplass, og til navnelappene (3d-navn.js). */
	sjøPlasser: [],
	/** Vannet eller sjøplassen som er valgt, eller null. */
	valgt: null,
	/** Toppen som vises (et element fra topper.json), eller null. Et vann og en topp er aldri valgt samtidig. */
	topp: null,
	/** Merket med navnet på det som er valgt (vann, sjøplass eller topp). */
	markør: null,
	/** Date: midnatt i dag, lokal tid. */
	dagStart: null,
	fart: FART_STANDARD,
	/** Kameraavstanden brukeren har valgt («høyt» eller «nært», se AVSTAND), eller null før første valg. */
	avstandValgt: null,
	/** Satt når stilen er lastet. isStyleLoaded() kan ikke brukes: den er false så lenge fliser lastes. */
	stilKlar: false,
	/** Været ved klokkeslettet i panelet (varsel.js), eller null. */
	vær: null,
	/**
	 * Turen 3D er åpnet for (gåtur, turforslag eller merket tur). Den blir stående når veien dit vises
	 * og skjules igjen; `iRuteLag` er sann når den tegnes i laget «rute» (ikke for merkede turer).
	 */
	tur3d: null,
	/** Gåturen som vises, i samme form som en rute ({ vei: linje }) så «Fly veien» kan fly den. */
	gåturRute: null,
	/** Startsted og rutevalg fra kartet (?fra=&rute=&fly=), vises når kartet er lastet. */
	startRute: null,
	/** Punktene fra kartet (?gatur=…), regnes ut når kartet er lastet. */
	startGåtur: null,
	/** Turforslaget fra turlista (?forslag=<id>): { id, fly }, eller null. */
	startForslag: null,
	/** Stibiten fra kartet (?tur=<nr>, «Se i 3D» i infoboksen for en tur), eller null. */
	startTur: null,
	/** Ruta (?rute=<nr>) når stibiten hører til flere; -1 gir den første navngitte. */
	startTurRute: -1,
	/** «Fly turen i 3D» (?tur=<nr>&fly=1): fly langs turen når den vises. */
	startTurFly: false,
	/** Toppen fra kartet (?topp=<id>, «Se i 3D» i infoboksen for en topp), eller null. */
	startTopp: null,
	/** «Fly rundt i 3D» (?topp=<id>&fly=1): gå i ring rundt toppen når kameraet er der. */
	startToppFly: false,
};

/** Stedet kameraet hører til nå: vannet, sjøplassen eller toppen som er valgt, eller null. */
export const valgtSted = () => tilstand.valgt ?? tilstand.topp;

export const lysPunkt = () => {
	const sted = valgtSted();
	return sted ? [sted.lat, sted.lng] : [KARMØY_SENTRUM[1], KARMØY_SENTRUM[0]];
};

/** Hvor tilbakeknappen øverst går, og hva den heter for skjermlesere. */
export function settTilbake(adresse, tekst = "Tilbake til kartet") {
	const knapp = $("#tilbake");
	knapp.href = adresse;
	knapp.title = tekst;
	knapp.setAttribute("aria-label", tekst);
}

/** Viser en melding øverst; med `ms` forsvinner den av seg selv. */
export function visMelding(tekst, ms = 0) {
	const el = $("#melding3d");
	el.textContent = tekst;
	el.hidden = !tekst;
	clearTimeout(visMelding.t);
	if (tekst && ms) visMelding.t = setTimeout(() => (el.hidden = true), ms);
}
