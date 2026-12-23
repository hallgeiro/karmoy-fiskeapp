// Kameraet i 3D: veien til vannet («Fly veien», rute.js og veivalg.js), «Fly rundt», «Spill av dagen»
// og fartsvalget. Delt ut av 3d.js (gjennomgangen 2026-12-21).
import { $, AVSTAND, AVSTAND_NØKKEL, FART, FART_NØKKEL, FART_STANDARD, FLY_TIL_MS, FLYFOTO_MAKS_ZOOM, KORT_TUR_M, HELE_RUTA_MAKS_ZOOM, MELDING_MS, MINUTTER_PER_DØGN, NÆRBILDE, TERRENG_MAKS_ZOOM, TERRENG_URL, tilstand, valgtSted, visMelding } from "/3d-felles.js";
import { flyfotoMinne } from "/3d-fliser.js";
import { oppdaterSol } from "/3d-himmel.js";
import { visNavnIgjen, visNavnVedKamera } from "/3d-navn.js";
import { esc, KARMØY_OMRÅDE } from "/felles.js";
import { fartFor, fliserLangs, lagFlisKø, sonerFor, sonerNær } from "/flislast.js";
import { ESRI_RUTE_NØKKEL } from "/nokler.js";
import { avstandM, banePunkt, friVinkel, heleLinja, hentRutevalg, hovedKurs, jevnePunkter, kursVed, lesStartsted, mykKurs, områdeMedRute, retning, ruteOverskrift, ruteSomGeojson, ruteTekst } from "/rute.js";
import { lagTerrengFlis } from "/terreng.js";
import { lagVeivalg } from "/veivalg.js";

/**
 * Lengste tidssteg (ms) «Spill av dagen» tar i ett bilde. Når et bilde tar lang tid (nye kartbilder
 * lastes), går klokka heller litt saktere enn å hoppe fram.
 */
const MAKS_STEG_MS = 40;

// ---------- Veien til vannet (Esri, se rute.js) ----------
/** Avstand mellom kamerapunktene langs veien i «Fly veien». */
const VEI_STEG_M = 150;
/** Kameraet ser mot punktet så mange steg fram, så det svinger i god tid. */
const VEI_SE_FRAM = 5;
/** Kameraet snur bare når veien har skiftet retning mer enn dette (grader). */
const VEI_SNU_GRADER = 30;
/** En sving fordeles over så mange steg før og etter (myke svinger, eieren 2026-12-21). */
const VEI_SVING_STEG = 3;
const VEI_ZOOM = 15.2;
/** Navnelappene gjelder stedet så mange steg foran kameraets midtpunkt: det er der en ser. */
const VEI_NAVN_FRAM = 2;
/**
 * Før «Fly veien» starter, venter kameraet over startpunktet til kartbildene der er lastet, så turen
 * ikke begynner rutete og uklar (eieren 2026-12-21). Går nettet tregt, flyr det likevel etter så lang tid.
 */
const VEI_VENT_MAKS_MS = 12000;
/**
 * Kartbildene «Fly veien» henter på forhånd (flislast.js): hvilke flisnivåer kartet bruker hvor, målt
 * i meter fra punktet kameraet ser på (`fra`–`til` framover, negativt er mot kameraet) og til hver
 * side (`side0` + `sideBred` · bredde/høyde på skjermen). Målt med kartets egen utregning
 * (`coveringTiles`) med kameraet som i flyturen (VEI_ZOOM, FLY_PITCH) på 390 × 844 og 1280 × 800, med
 * litt overlapp: de fineste bildene ligger nærmest kameraet, de grovere mot horisonten.
 */
const VEI_FLYFOTO_SONER = [
	{ z: 14, fra: 1000, til: 3000, side0: 830, sideBred: 1100 },
	{ z: 15, fra: -200, til: 1700, side0: 270, sideBred: 950 },
	{ z: 16, fra: -1000, til: 500, side0: 140, sideBred: 550 },
	{ z: 17, fra: -1000, til: -300, side0: 120, sideBred: 270 },
];
/** Høydene finnes til nivå 15 (TERRENG_MAKS_ZOOM), så nivå 15 dekker alt nær kameraet. */
const VEI_TERRENG_SONER = [
	{ z: 14, fra: 1000, til: 3000, side0: 830, sideBred: 1100 },
	{ z: 15, fra: -1300, til: 1700, side0: 270, sideBred: 950 },
];
/** Kartbildene hentes så mange sekunder flytid foran kameraet, så mange om gangen. */
const VEI_HENT_FRAM_S = 30;
const VEI_HENT_SAMTIDIG = 10;
/**
 * Høyst så mange kartbilder og høydefliser hentes foran kameraet, under halvparten av det minnene
 * rommer (FLYFOTO_HUSK og HUSK_FLISER i terreng.js). Minnet glemmer det som lengst har ligget urørt,
 * og det er bildene kameraet snart kommer til: på bred skjerm ble 420 av 1871 bilder glemt og hentet
 * på nytt på veien Skudeneshavn–Kalstø (målt 2026-12-21).
 */
const VEI_FLYFOTO_FORAN = 500;
const VEI_TERRENG_FORAN = 150;
/**
 * Full fart når bildene er hentet så mange sekunder foran kameraet. Henger nettet etter, sakker
 * kameraet gradvis (over VEI_FART_MYK_MS) ned mot VEI_MIN_FART av farten i stedet for å fly over
 * tomme ruter.
 */
const VEI_BUFFER_S = 2;
const VEI_MIN_FART = 0.1;
const VEI_FART_MYK_MS = 800;
/** Tar et bilde lenger enn dette, flytter kameraet seg som om det tok så lang tid (ingen hopp). */
const VEI_MAKS_BILDE_MS = 50;
/** Byttes kameraavstanden underveis, glir kameraet til den nye høyden over omtrent så lang tid. */
const VEI_ZOOM_MYK_MS = 600;
/**
 * I bratt terreng vipper kameraet brattere ned til det har fri sikt (friVinkel i rute.js): minst så
 * mange meter over bakken, prøvd med FLY_PITCH og så disse vinklene. Vinkelen endres mykt, over
 * VEI_ZOOM_MYK_MS.
 */
const VEI_KLARING_M = 60;
const VEI_BRATTERE_VINKLER = [54, 46, 38, 30];
/** Så nær målet er glidingen ferdig, så zoom og vinkel ikke nærmer seg målet i det uendelige. */
const ZOOM_NÆR_NOK = 0.005;
const VINKEL_NÆR_NOK = 0.05;
/** Kartets synsfelt i høyden (MapLibres standard) og flisstørrelsen zoomen regnes etter. */
const SYNSFELT_GRADER = 36.87;
const VERDEN_PX = 512;
const JORDA_OMKRETS_M = 40075016.686;

/** Bakkens høyde i kartet (meter, med kartets forsterkning), eller null der høydene ikke er lastet. */
const bakkeHøyde = (lng, lat) => tilstand.kart.queryTerrainElevation([lng, lat]);

/** Avstanden i meter fra kameraet til punktet midt i bildet ved denne zoomen og breddegraden. */
function kameraAvstandM(zoom, lat) {
	const mPerPx = (JORDA_OMKRETS_M * Math.cos((lat * Math.PI) / 180)) / (VERDEN_PX * 2 ** zoom);
	return (tilstand.kart.getCanvas().clientHeight / 2 / Math.tan((SYNSFELT_GRADER * Math.PI) / 360)) * mPerPx;
}
/**
 * Veien i 3D: dempet rosa og tynnere enn i kartet, så flyfotoet synes rundt den (eieren 2026-12-18).
 * Kartet beholder den sterke RUTE_FARGE, som må synes over de mange fargene der.
 */
export const RUTE_FARGE_3D = "#e2559f";
export const RUTE_KANT_3D_OPASITET = 0.75;
/** Veien i 3D (flyten i veivalg.js): meldinger nederst, ruta som lag i kartet og teksten i panelet. */
export const vei = lagVeivalg({
	melding: (tekst, ms) => visMelding(tekst, ms),
	tegn: () => visRutevalg(),
	// Til en tur går veien til der turen starter, som til en sjøplass: ett mål, selve punktet
	hent: async (fra, mål) => {
		const valg = await hentRutevalg(fra, mål, ESRI_RUTE_NØKKEL, { sjø: mål.sjø });
		return mål.turStart ? valg.map((r) => ({ ...r, tilTur: true })) : valg;
	},
	// Veien tas bort; turen som vises (om noen) blir stående
	skjul: () => {
		stoppVeiFly();
		tilstand.kart?.setMaxBounds(KARMØY_OMRÅDE);
		tilstand.gåturRute = tilstand.tur3d;
		if (tilstand.stilKlar) tilstand.kart.getSource("rute").setData(tilstand.tur3d?.iRuteLag ? ruteSomGeojson(tilstand.tur3d) : { type: "FeatureCollection", features: [] });
		visVeiValg();
	},
});
let veiRunde = 0;
export const flyrVeien = () => $("#fly-veien").getAttribute("aria-pressed") === "true";

/** Linja «Fly veien» følger: veien, og så hele turen når veien går til en tur. */
function flyLinje(rute) {
	const turen = vei.rute && vei.vann.turStart && tilstand.tur3d ? tilstand.tur3d.vei : [];
	return [...heleLinja(rute), ...turen];
}

/** Lengden av linja ([lng, lat]-punkter) i meter. */
function lengdeM(linje) {
	let sum = 0;
	for (let i = 1; i < linje.length; i++) sum += avstandM({ lng: linje[i - 1][0], lat: linje[i - 1][1] }, { lng: linje[i][0], lat: linje[i][1] });
	return sum;
}

/** Viser valgene for veien: startsted, og «Fly veien» / «Skjul veien» når veien vises. */
export function visVeiValg() {
	$("#vei-fra-sist").hidden = !lesStartsted();
	const { valg, nr } = vei;
	const rute = vei.rute ?? tilstand.gåturRute;
	$("#fly-veien").hidden = !rute;
	$("#skjul-veien").hidden = !rute;
	$("#vei-valg [data-avstand-syklus]").hidden = !rute;
	veiLengdeM = rute ? lengdeM(flyLinje(rute)) : null;
	visAvstand();
	// En tur fra turlista: «Fly turen» står framme ved «Fly rundt», ikke gjemt under «Veien» (eieren 2026-12-21)
	const turVises = !vei.rute && !!tilstand.gåturRute;
	$("#fly-turen").hidden = !turVises;
	// «Fortsett» etter en stopp underveis, så lenge samme rute vises (eieren 2026-12-21)
	if (veiPause && veiPause.rute !== rute) veiPause = null;
	$("#fortsett-fly").hidden = !veiPause;
	$("#annen-rute").hidden = valg.length < 2;
	$("#annen-rute").textContent = `Annen rute (${nr + 1}/${valg.length})`;
	// Ruta og gangtiden står i panelet til veien skjules (eieren 2026-12-18)
	const tekst = $("#rute3d");
	tekst.hidden = !rute;
	if (vei.rute) tekst.innerHTML = `<strong>${esc(ruteOverskrift(rute))}</strong> ${esc(ruteTekst(rute))}${vei.vann.turStart && tilstand.tur3d ? ` <strong>Så turen:</strong> ${esc(tilstand.tur3d.tekst)}` : ""}`;
	else if (tilstand.gåturRute) tekst.innerHTML = `<strong>Gåtur</strong> ${esc(tilstand.gåturRute.tekst)}`;
}

/**
 * Viser veien fra `fra` til vannet som er valgt, rutevalg nr. `nr` (fra kartet via ?rute=; 0 er
 * raskeste). Gir true når ruta vises.
 */
export async function visVeien(fra, nr = 0) {
	if (!tilstand.valgt) return visMelding("Velg et vann først.", MELDING_MS);
	return vei.vis(fra, tilstand.valgt, nr);
}

/** Leser ?fra=lng,lat&rute=n&fly=1 fra kartet. Gir null når det ikke er noe startsted. */
export function ruteFraAdressen(søk) {
	const [lng, lat] = (søk.get("fra") ?? "").split(",").map(Number);
	if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
	const nr = Number.parseInt(søk.get("rute") ?? "0", 10);
	return { fra: { lng, lat }, nr: nr >= 0 ? nr : 0, fly: søk.get("fly") === "1" };
}

/** Tegner rutevalget som vises og flytter kameraet så hele ruta synes. */
function visRutevalg() {
	const { rute, fra } = vei;
	stoppVeiFly();
	tilstand.kart.getSource("rute").setData(ruteSomGeojson(rute));
	visVeiValg();
	const mål = vei.vann;
	const turen = mål.turStart && tilstand.tur3d ? tilstand.tur3d.vei : [];
	// Veien til en tur vises sammen med hele turen (eieren 2026-12-21)
	if (turen.length && tilstand.tur3d.iRuteLag) {
		const data = ruteSomGeojson(rute);
		data.features.push(...ruteSomGeojson(tilstand.tur3d).features);
		tilstand.kart.getSource("rute").setData(data);
	}
	const punkter = [[fra.lng, fra.lat], ...heleLinja(rute), [mål.lng, mål.lat], ...turen];
	const lng = punkter.map((p) => p[0]);
	const lat = punkter.map((p) => p[1]);
	stoppFly();
	// En vei fra en annen kommune går ut over kommunens kartområde
	tilstand.kart.setMaxBounds(områdeMedRute(KARMØY_OMRÅDE, punkter));
	tilstand.kart.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], {
		padding: { top: 90, bottom: $(".panel3d").offsetHeight + 30, left: 40, right: 70 },
		pitch: FLY_PITCH,
		bearing: retning([fra.lng, fra.lat], [mål.lng, mål.lat]),
		maxZoom: HELE_RUTA_MAKS_ZOOM,
		duration: FLY_TIL_MS,
	});
}

/** Målet for veien når en tur vises og ikke noe vann er valgt: der turen starter. */
function turMål() {
	if (!tilstand.tur3d?.vei.length) return null;
	const [lng, lat] = tilstand.tur3d.vei[0];
	return { lng, lat, sjø: true, turStart: true };
}

export function veiFra(kilde) {
	const mål = tilstand.valgt ?? turMål();
	if (!mål) return visMelding("Velg et vann først.", MELDING_MS);
	return vei.fraKilde(kilde, mål);
}

/**
 * Der «Fly veien» ble stoppet underveis: ruta og hvor langt kameraet var kommet (punktnummer med
 * desimal, se banePunkt). «Fortsett» flyr videre derfra (eieren 2026-12-21) så lenge samme rute
 * vises; «Fly veien» begynner fra starten.
 */
let veiPause = null;
/** Ruta som flys nå og hvor langt kameraet er kommet, mens «Fly veien» går. */
let veiSted = null;
/** Henter kartbilder og høyder foran kameraet mens «Fly veien» går (flislast.js). */
let veiKøer = [];
let veiRaf = null;
/** Lengden på veien som flys nå (meter), eller null: korte turer flys nært (KORT_TUR_M). */
let veiLengdeM = null;
/** Satt mens «Fly veien» går: bytter kameraavstand underveis (velgAvstand). */
let veiNyAvstand = null;

/**
 * Køene som henter flyfoto og høyder langs `p` før kameraet kommer dit, inn i de samme minnene som
 * kartet leser fra. Kameraet begynner ved punkt `fraSteg`, og bare veien derfra hentes. Før hentet
 * «Fortsett» hele veien fra starten på nytt (2179 kartbilder etter 20 km til Kalstø), og kameraet
 * krøp i minstefart til køen hadde tatt igjen kameraet («stopper nesten opp», eieren 2026-12-21).
 * `nivåer` er hvor mange zoomnivåer nærmere enn VEI_ZOOM kameraet flyr (AVSTAND).
 */
function lagVeiKøer(p, kurs, fraSteg, nivåer) {
	const forhold = window.innerWidth / window.innerHeight;
	return [
		lagFlisKø(fliserLangs(p, kurs, sonerFor(sonerNær(VEI_FLYFOTO_SONER, nivåer, FLYFOTO_MAKS_ZOOM), forhold), fraSteg), (f) => flyfotoMinne.hent(f.z, f.x, f.y), VEI_HENT_SAMTIDIG, VEI_FLYFOTO_FORAN),
		lagFlisKø(fliserLangs(p, kurs, sonerFor(sonerNær(VEI_TERRENG_SONER, nivåer, TERRENG_MAKS_ZOOM), forhold), fraSteg), (f) => lagTerrengFlis(TERRENG_URL, f.z, f.x, f.y), VEI_HENT_SAMTIDIG, VEI_TERRENG_FORAN),
	];
}

/**
 * «Fly veien»: kameraet følger veien i én jevn bevegelse og ser litt fram langs den, så det siste
 * stykket i terrenget, og ender over vannet. Farten følger fartsvalget. Posisjonen regnes ut for
 * hvert bilde langs en myk bane gjennom punktene (banePunkt); før gikk kameraet i rette steg på
 * VEI_STEG_M med en liten stans og knekk mellom hvert («den hakker litt», eieren 2026-12-21).
 * Kartbildene hentes foran kameraet (lagVeiKøer), og farten sakker hvis de ikke rekker fram.
 * Med `fortsett` begynner turen der den sist ble stoppet (veiPause).
 */
export function startVeiFly({ fortsett = false } = {}) {
	const rute = vei.rute ?? tilstand.gåturRute;
	if (!rute) return;
	stoppFly();
	stoppVeiFly();
	$("#fly-veien").setAttribute("aria-pressed", "true");
	$("#fly-veien").textContent = "Stopp";
	const runde = ++veiRunde;
	// Med veien til en tur flyr kameraet først veien og så hele turen
	const p = jevnePunkter(flyLinje(rute), VEI_STEG_M);
	const kurs = mykKurs(hovedKurs(p, VEI_SE_FRAM, VEI_SNU_GRADER), VEI_SVING_STEG);
	const sist = p.length - 1;
	let u = fortsett && veiPause?.rute === rute ? Math.min(veiPause.u, sist) : 0;
	veiPause = null;
	veiSted = { rute, u };
	let avstand = AVSTAND[avstandNå()];
	let zoom = VEI_ZOOM + avstand.zoom;
	let køer = lagVeiKøer(p, kurs, Math.floor(u), avstand.zoom);
	veiKøer = køer;
	const mps = () => FART[tilstand.fart].veiMps * avstand.fart;
	const stegPerSek = () => mps() / VEI_STEG_M;
	const hentFram = () => køer.forEach((kø) => kø.fram(Math.ceil(u + stegPerSek() * VEI_HENT_FRAM_S), Math.floor(u)));
	hentFram();
	// Ny kameraavstand underveis: kartet trenger andre kartbilder, så køene lages på nytt derfra
	veiNyAvstand = () => {
		avstand = AVSTAND[avstandNå()];
		køer.forEach((kø) => kø.stopp());
		køer = lagVeiKøer(p, kurs, Math.floor(u), avstand.zoom);
		veiKøer = køer;
		hentFram();
	};
	let andel = 1;
	let navnSteg = -1;
	let vinkel = FLY_PITCH;
	let forrige = null;
	const bilde = (nå) => {
		if (runde !== veiRunde) return;
		const gått = forrige === null ? 0 : nå - forrige;
		const ms = Math.min(gått, VEI_MAKS_BILDE_MS);
		forrige = nå;
		const buffer = Math.min(...køer.map((kø) => kø.klarTil())) - u;
		andel += (fartFor(buffer, stegPerSek() * VEI_BUFFER_S, VEI_MIN_FART) - andel) * Math.min(1, ms / VEI_FART_MYK_MS);
		const i = Math.min(Math.floor(u), sist - 1);
		const stegM = i < 0 ? 1 : Math.max(1, avstandM({ lng: p[i][0], lat: p[i][1] }, { lng: p[i + 1][0], lat: p[i + 1][1] }));
		u = Math.min(sist, u + (mps() * andel * ms) / 1000 / stegM);
		veiSted.u = u;
		// Høyde og vinkel følger klokka (ikke VEI_MAKS_BILDE_MS), så byttet går like fort når bildene kommer sakte
		const mykt = Math.min(1, gått / VEI_ZOOM_MYK_MS);
		const målZoom = VEI_ZOOM + avstand.zoom;
		zoom = Math.abs(målZoom - zoom) < ZOOM_NÆR_NOK ? målZoom : zoom + (målZoom - zoom) * mykt;
		const midt = banePunkt(p, u);
		const retning = kursVed(kurs, u);
		const friSikt = friVinkel({ midt, kurs: retning, avstand: kameraAvstandM(zoom, midt[1]), vinkler: [FLY_PITCH, ...VEI_BRATTERE_VINKLER], klaring: VEI_KLARING_M, høyde: bakkeHøyde });
		vinkel = Math.abs(friSikt - vinkel) < VINKEL_NÆR_NOK ? friSikt : vinkel + (friSikt - vinkel) * mykt;
		tilstand.kart.jumpTo({ center: midt, bearing: retning, zoom, pitch: vinkel });
		// Navnene på det kameraet flyr forbi, regnet på nytt for hvert punkt på veien (ikke hvert bilde)
		if (Math.floor(u) !== navnSteg) {
			navnSteg = Math.floor(u);
			visNavnVedKamera(p[Math.min(sist, navnSteg + VEI_NAVN_FRAM)], avstand.zoom);
		}
		if (u >= sist) {
			// Framme: fortsett med «Fly rundt» rundt vannet til brukeren trykker Stopp (eieren 2026-12-17)
			stoppVeiFly({ framme: true });
			startFly({ zoom: rundtZoom(avstandNå()) });
			return;
		}
		hentFram();
		veiRaf = requestAnimationFrame(bilde);
	};
	tilstand.kart.easeTo({ center: banePunkt(p, u), zoom, pitch: FLY_PITCH, bearing: kursVed(kurs, u), duration: FLY_TIL_MS });
	tilstand.kart.once("moveend", async () => {
		if (runde !== veiRunde) return;
		lasterKartet = true;
		visPanel();
		await ventPåKartbildene(VEI_VENT_MAKS_MS);
		if (runde !== veiRunde) return;
		lasterKartet = false;
		visPanel();
		veiRaf = requestAnimationFrame(bilde);
	});
	visVeiValg();
	visPanel();
}

/** Sann mens kameraet flytter seg, også i «Fly veien» (som flytter det bilde for bilde). */
export const kameraGår = () => tilstand.kart.isMoving() || flyrVeien();

/** Sann mens «Fly veien» venter på kartbildene ved startpunktet (teksten i panelet sier det). */
let lasterKartet = false;

/**
 * Venter til kartet er ferdig tegnet med alle kartbilder og høyder der kameraet står («idle»), men
 * aldri lenger enn `maksMs`. Må kalles når kameraet står stille; da tegnes kartet ferdig og «idle» kommer.
 */
function ventPåKartbildene(maksMs) {
	return new Promise((ferdig) => {
		const tidsfrist = setTimeout(() => {
			tilstand.kart.off("idle", klar);
			ferdig(false);
		}, maksMs);
		function klar() {
			clearTimeout(tidsfrist);
			ferdig(true);
		}
		tilstand.kart.once("idle", klar);
		tilstand.kart.triggerRepaint();
	});
}

/**
 * Stopper «Fly veien». Underveis huskes stedet, så «Fortsett» kan fly videre derfra; `framme` er
 * sann når turen er ferdig, og da er det ikke noe å fortsette på.
 */
export function stoppVeiFly({ framme = false } = {}) {
	if (!flyrVeien()) return;
	$("#fly-veien").setAttribute("aria-pressed", "false");
	$("#fly-veien").textContent = "Fly veien";
	// Også stoppet før kameraet rakk å flytte seg (mens kartet lastet): da fortsetter det fra starten
	veiPause = !framme && veiSted ? { ...veiSted } : null;
	veiSted = null;
	veiRunde++;
	cancelAnimationFrame(veiRaf);
	veiKøer.forEach((kø) => kø.stopp());
	veiKøer = [];
	veiNyAvstand = null;
	lasterKartet = false;
	tilstand.kart.stop();
	// Navnene som sto før flyturen (rundt vannet eller langs turen) kommer tilbake
	visNavnIgjen();
	visVeiValg();
	visPanel();
}

/**
 * Panelet folder seg sammen til «Stopp» og fart mens kameraet flyr, så det ikke er i veien
 * (eieren 2026-12-17: «knappen nederst tar mye plass og kommer i veien»).
 */
function visPanel() {
	const flyrNå = flyr() || flyrVeien();
	$(".panel3d").classList.toggle("flyr", flyrNå);
	if (lasterKartet && flyrVeien()) $("#flyr-tekst").textContent = "Laster kartet … (Stopp)";
	else $("#flyr-tekst").textContent = flyrVeien() ? "Stopp «Fly veien»" : "Stopp «Fly rundt»";
}

// ---------- Fly rundt og spill av dagen ----------
/** Øker ved hver start og stopp; en ventende «moveend» fra en gammel runde gjør da ingenting. */
let flyRunde = 0;
export const flyr = () => $("#fly-rundt").getAttribute("aria-pressed") === "true";
/**
 * Grader per steg i «Fly rundt». Et nytt fartsvalg avbryter steget og begynner et nytt (velgFart).
 * Mellom to steg går det tapt opptil ett bilde, så korte steg (30 grader før) gjorde «Rask» merkbart
 * tregere enn valgt når bildene kom sakte: målt 6,6 grader per sekund i stedet for 8 ved 1,3 bilder
 * i sekundet. Steget må være under 180 grader, ellers snur kameraet korteste vei.
 */
const FLY_STEG_GRADER = 90;
/** Sann mens kameraet går i ring; usann mens det først flytter seg på plass over vannet. */
let flyRoterer = false;
/**
 * Kameravinkel mens «Fly rundt» går (eieren 2026-12-16). Start-vinkelen (NÆRBILDE, 72°) viser himmel
 * og nattlys i horisonten, men koster nesten dobbelt så mye per bilde som 62°.
 */
export const FLY_PITCH = 62;
/** «Fly rundt» fra lenger unna enn dette zoomer inn hit først (NÆRBILDE er 14,6). */
const FLY_MIN_ZOOM = 13;
const FLY_START_MS = 800;
/** Byttes avstanden mens kameraet går rundt, glir det til den nye høyden over så lang tid. */
const RUNDT_ZOOM_MS = 1500;
/** Kameraets zoom i «Fly rundt» for «Høyt» (som når vannet åpnes) og «Nært» (halve avstanden). */
const rundtZoom = (avstand) => NÆRBILDE.zoom + AVSTAND[avstand].zoom;
/** Fra denne zoomen, midt mellom de to, står det «Nært» på knappen når runden begynner. */
const RUNDT_NÆRT_FRA = (rundtZoom("høyt") + rundtZoom("nært")) / 2;
/** Avstanden kameraet har i «Fly rundt» nå («høyt» eller «nært»). */
let rundtAvstand = "høyt";
/** Zoomen kameraet er på vei til mens det går rundt, eller null når avstanden ikke er byttet. */
let rundtNyZoom = null;
export let tidRaf = null;

/**
 * «Fly rundt» lar MapLibre rotere kameraet i korte, lineære steg (easeTo). Da regnes posisjonen ut i
 * samme bilde som tegnes; da koden selv snudde kameraet i hvert bilde, ble gangen ujevn («hopp»).
 */
/**
 * Starter «Fly rundt». `zoom` flytter kameraet til den zoomen først (etter «Fly veien», og når
 * avstanden byttes før runden er i gang). Uten `zoom` går det til avstanden brukeren har valgt
 * («Høyt» eller «Nært»), og er ingen valgt, blir høyden stående som den er.
 */
export function startFly({ zoom = null } = {}) {
	stoppVeiFly();
	// Langt unna går kameraet i ring rundt et lite punkt; zoom inn først (eieren 2026-12-18)
	if (zoom === null && tilstand.avstandValgt) zoom = rundtZoom(tilstand.avstandValgt);
	if (zoom === null && tilstand.kart.getZoom() < FLY_MIN_ZOOM) zoom = FLY_MIN_ZOOM;
	rundtAvstand = (zoom ?? tilstand.kart.getZoom()) >= RUNDT_NÆRT_FRA ? "nært" : "høyt";
	rundtNyZoom = null;
	const knapp = $("#fly-rundt");
	knapp.setAttribute("aria-pressed", "true");
	const runde = ++flyRunde;
	flyRoterer = false;
	// Lavere vinkel mens kameraet går rundt (færre kartbilder mot horisonten, mindre hakking),
	// og vannet eller toppen midt i bildet så kameraet går i ring rundt det
	const sted = valgtSted();
	const pitch = Math.min(tilstand.kart.getPitch(), FLY_PITCH);
	tilstand.kart.easeTo({ ...(sted ? { center: [sted.lng, sted.lat] } : {}), ...(zoom === null ? {} : { zoom }), pitch, duration: zoom === null ? FLY_START_MS : FLY_TIL_MS });
	tilstand.kart.once("moveend", () => runde === flyRunde && roter());
	visAvstand();
	visPanel();
}

/**
 * Roterer kameraet steg for steg med farten som er valgt nå. Kalles også når farten byttes mens
 * kameraet går rundt: da avbrytes steget som går, og et nytt begynner fra der kameraet står. Før slo
 * et nytt fartsvalg først inn ved neste steg, opptil 15 sekunder senere på «Sakte» («hastigheten
 * endrer seg ikke», eieren 2026-12-22). Er avstanden byttet (rundtNyZoom), glir kameraet dit i det
 * første steget mens det fortsetter å gå rundt.
 */
function roter() {
	// Ny runde: «moveend» fra steget som avbrytes av easeTo under, skal ikke starte et steg til
	const runde = ++flyRunde;
	flyRoterer = true;
	const neste = () => {
		if (runde !== flyRunde) return;
		const msPerGrad = (FART[tilstand.fart].rundeSek * 1000) / 360;
		const bearing = tilstand.kart.getBearing();
		if (rundtNyZoom !== null) {
			tilstand.kart.easeTo({ zoom: rundtNyZoom, bearing: bearing + RUNDT_ZOOM_MS / msPerGrad, duration: RUNDT_ZOOM_MS, easing: (t) => t });
			tilstand.kart.once("moveend", () => {
				if (runde !== flyRunde) return;
				rundtNyZoom = null;
				neste();
			});
			return;
		}
		tilstand.kart.easeTo({ bearing: bearing + FLY_STEG_GRADER, duration: msPerGrad * FLY_STEG_GRADER, easing: (t) => t });
		tilstand.kart.once("moveend", neste);
	};
	neste();
}

/**
 * Stopper «Fly rundt». Kameraet blir stående med den vinkelen det har, så man kan se på vannet og
 * terrenget derfra (eieren 2026-12-18; før vippet det tilbake til 72°). Vinkelen endres med to fingre
 * eller kompasset.
 */
export function stoppFly() {
	if (!flyr()) return;
	$("#fly-rundt").setAttribute("aria-pressed", "false");
	flyRunde++;
	flyRoterer = false;
	rundtNyZoom = null;
	tilstand.kart.stop();
	visAvstand();
	visPanel();
}

function visTidKnapp(spiller) {
	const knapp = $("#spill-tid");
	knapp.setAttribute("aria-pressed", String(spiller));
	knapp.setAttribute("aria-label", spiller ? "Stopp" : "Spill av dagen");
	knapp.title = spiller ? "Stopp" : "Spill av dagen";
	knapp.querySelector(".ikon-spill").toggleAttribute("hidden", spiller);
	knapp.querySelector(".ikon-pause").toggleAttribute("hidden", !spiller);
}

export function startTid() {
	visTidKnapp(true);
	const glider = $("#klokke");
	let minutter = Number(glider.value);
	let forrige = performance.now();
	const steg = (nå) => {
		const minutterPerMs = MINUTTER_PER_DØGN / (FART[tilstand.fart].døgnSek * 1000);
		minutter = (minutter + Math.min(nå - forrige, MAKS_STEG_MS) * minutterPerMs) % MINUTTER_PER_DØGN;
		forrige = nå;
		glider.value = String(Math.floor(minutter));
		oppdaterSol({ avspilling: true });
		tidRaf = requestAnimationFrame(steg);
	};
	tidRaf = requestAnimationFrame(steg);
}

export function stoppTid() {
	visTidKnapp(false);
	if (tidRaf) cancelAnimationFrame(tidRaf);
	tidRaf = null;
	oppdaterSol(); // siste lys stemmer med klokkeslettet der avspillingen stoppet
}

export function lesFart() {
	try {
		const lagret = localStorage.getItem(FART_NØKKEL);
		if (lagret in FART) return lagret;
	} catch {
		/* privat modus */
	}
	return FART_STANDARD;
}

const FART_NAVN = { sakte: "Sakte", normal: "Normal", rask: "Rask" };

export function velgFart(ny) {
	tilstand.fart = ny;
	// «Fly veien» og «Spill av dagen» leser farten for hvert bilde; «Fly rundt» går i steg og må begynne et nytt
	if (flyRoterer) roter();
	// Én knapp som bytter fart ved trykk (sparer en rad i panelet)
	for (const b of document.querySelectorAll("[data-fart-syklus]")) {
		b.textContent = FART_NAVN[ny];
		b.setAttribute("aria-label", `Fart: ${FART_NAVN[ny]}. Trykk for å bytte.`);
		b.title = "Fart for Fly rundt, Fly veien og Spill av dagen";
	}
	try {
		localStorage.setItem(FART_NØKKEL, ny);
	} catch {
		/* privat modus */
	}
}

// ---------- Kameraavstand i «Fly veien» og «Fly rundt» ----------
const AVSTAND_NAVN = { høyt: "Høyt", nært: "Nært" };
const AVSTAND_HJELP = { høyt: "høyt over terrenget", nært: "nær terrenget" };

/** Kameraavstanden brukeren valgte sist, eller null når ingenting er valgt. */
export function lesAvstand() {
	try {
		const lagret = localStorage.getItem(AVSTAND_NØKKEL);
		if (lagret in AVSTAND) return lagret;
	} catch {
		// localStorage kan være sperret; da gjelder standarden
	}
	return null;
}

/** Avstanden i «Fly veien»: brukerens valg, ellers nært på korte turer og høyt på lengre. */
function avstandNå() {
	if (tilstand.avstandValgt) return tilstand.avstandValgt;
	return veiLengdeM !== null && veiLengdeM < KORT_TUR_M ? "nært" : "høyt";
}

/** Avstanden knappene viser: den kameraet har i «Fly rundt», ellers den «Fly veien» bruker. */
const vistAvstand = () => (flyr() ? rundtAvstand : avstandNå());

/** Skriver avstanden som gjelder, på knappene (én knapp som bytter ved trykk, som farten). */
function visAvstand() {
	const nå = vistAvstand();
	for (const b of document.querySelectorAll("[data-avstand-syklus]")) {
		b.textContent = AVSTAND_NAVN[nå];
		b.setAttribute("aria-label", `Kamera: ${AVSTAND_HJELP[nå]}. Trykk for å bytte.`);
		b.title = "Hvor nær terrenget kameraet flyr i Fly rundt, Fly veien og Fly turen";
	}
}

/** Setter kameraavstanden uten å lagre den (ved oppstart; null er «ikke valgt»). */
export function settAvstand(valgt) {
	tilstand.avstandValgt = valgt;
	visAvstand();
}

/** Flytter kameraet til den nye avstanden mens «Fly rundt» går, eller er på vei på plass. */
function byttRundtAvstand(ny) {
	if (!flyRoterer) return startFly({ zoom: rundtZoom(ny) });
	rundtAvstand = ny;
	rundtNyZoom = rundtZoom(ny);
	roter();
}

/** Bytter mellom høyt og nært. Valget huskes, og slår inn med en gang når kameraet flyr. */
export function byttAvstand() {
	const rekke = Object.keys(AVSTAND);
	tilstand.avstandValgt = rekke[(rekke.indexOf(vistAvstand()) + 1) % rekke.length];
	try {
		localStorage.setItem(AVSTAND_NØKKEL, tilstand.avstandValgt);
	} catch {
		// Valget gjelder likevel til siden lukkes
	}
	if (flyr()) byttRundtAvstand(tilstand.avstandValgt);
	visAvstand();
	veiNyAvstand?.();
}
