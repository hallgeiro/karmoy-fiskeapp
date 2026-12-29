// Liv ved sjøfiskeplassene: solglitter på sjøen (3D) og måker som av og til seiler over (kartet og
// 3D), eieren 2026-12-18. Felles for app.js (Leaflet) og 3d.js (MapLibre); her ligger utvalget av
// steder og innholdet, mens kartene legger elementene ut og fjerner dem. Sjøen finnes i Kartverkets
// topografiske kart (vannkart.js). Brenning langs stranden ble prøvd og
// tatt bort igjen (eieren: ser ikke bra ut). Utformingen står i style.css under «Liv ved
// sjøfiskeplassene». Ingenting ved redusert bevegelse (ringerAv i ringer.js).

import { erVannVed } from "./vannkart.js";

// ---------- Konstanter ----------
/** Solglitter i 3D: så mange glimt, og bare når sola står over denne høyden (grader). */
export const GLITTER_ANTALL = 7;
export const GLITTER_MIN_SOLHØYDE = 1;
/** Ett glimt: en liten firtakket stjerne som blinker (CSS). */
export const GLITTER_HTML = '<svg viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0 -6 L1 -1 L6 0 L1 1 L0 6 L-1 1 L-6 0 L-1 -1 Z"/></svg>';
/**
 * Steder i sjøen for glitteret, i skjermpiksler: så langt til land minst, avstanden fra plassen (tett
 * rundt den, eieren), og hvor mange tilfeldige punkter som prøves.
 */
const GLITTER_KANT_PX = 8;
const GLITTER_AVSTAND_MIN_PX = 22;
const GLITTER_AVSTAND_MAKS_PX = 75;
const GLITTER_KANDIDATER = 60;
/** Zoom for vannsjekken i Kartverkets kart. */
const GLITTER_SJEKK_ZOOM = 15;
/** Hvor lenge ett glimt varer (s, tilfeldig mellom), og største forsinkelse før første glimt. Rolig (eieren). */
export const GLITTER_TID_MIN = 5;
export const GLITTER_TID_MAKS = 9;
export const GLITTER_VENT_MAKS = 6;

// ---------- Måker: utseende ----------
/**
 * Måkene som kan komme, sett ovenfra (eieren 2026-12-28: mer realistisk preg). `andel` er hvor ofte de kommer, og
 * `skala` er størrelsen: svartbaken er størst og fiskemåken minst. Full størrelse
 * er 28 px mellom vingespissene når plassen åpnes, og følger så zoomen (måkeZoomSkala). `flekk` er de
 * hvite flekkene på vingespissen, som ungfuglen ikke har.
 */
export const MÅKER = [
	{ navn: "gråmåke", andel: 0.45, skala: [0.7, 0.95], rygg: "#a7b0b8", spiss: "#24272b", kropp: "#fbfcfc", hale: "#fbfcfc", bakkant: "#fbfcfc", nebb: "#e9b52f", flekk: true },
	{ navn: "fiskemåke", andel: 0.25, skala: [0.5, 0.68], rygg: "#96a2ae", spiss: "#1f2226", kropp: "#fbfcfc", hale: "#fbfcfc", bakkant: "#fbfcfc", nebb: "#cdbf45", flekk: true },
	{ navn: "svartbak", andel: 0.15, skala: [0.85, 1], rygg: "#3d4248", spiss: "#1b1d20", kropp: "#fbfcfc", hale: "#fbfcfc", bakkant: "#fbfcfc", nebb: "#e9b52f", flekk: true },
	{ navn: "ung gråmåke", andel: 0.15, skala: [0.7, 0.95], rygg: "#a3937f", spiss: "#4a4038", kropp: "#d3c8b9", hale: "#6b5d50", bakkant: "#8a7b6a", nebb: "#4b4440", flekk: false },
];

/** Skulder og håndledd i vingen (tegningens enheter, om lag cm, fra midten av kroppen). Vingen bøyes i disse to. */
const SKULDER = [4, -9];
const HÅNDLEDD = [30, -17];
/** Omrisset av høyre vinge: armen (skulder til håndledd) og hånden (håndledd til spiss). Venstre er speilbildet. */
const ARM = "M2 -13 C9 -14.5 18 -20 28 -20.5 C32 -20.5 35 -18 36 -14 L35.5 -5 C27 -3 15 -1.5 3 5 Z";
const HÅND = "M27 -20.4 C40 -20.5 57 -11 70 2.5 C60 -0.5 48 -3.6 35 -4.4 L26 -5 Z";
/** Kantlinjene langs vingen er åpne, så skjøten i håndleddet ikke synes. */
const ARM_KANT = "M2 -13 C9 -14.5 18 -20 28 -20.5 M35.5 -5 C27 -3 15 -1.5 3 5";
const HÅND_KANT = "M28 -20.5 C40 -20.5 57 -11 70 2.5 C60 -0.5 48 -3.6 35 -4.4";
const KROPP = "M0 -27.4 C3.4 -27.4 4.9 -25 4.9 -22.4 C4.9 -20 5.1 -17.5 5.8 -14 C7 -8 6.6 1 4.4 9 C3.6 12 3.4 13.5 3.6 15 L-3.6 15 C-3.4 13.5 -3.6 12 -4.4 9 C-6.6 1 -7 -8 -5.8 -14 C-5.1 -17.5 -4.9 -20 -4.9 -22.4 C-4.9 -25 -3.4 -27.4 0 -27.4 Z";
const HALE = "M-3.4 11 L-7.6 26 Q0 29.5 7.6 26 L3.4 11 Z";
const RYGG = "M0 -16.5 C3.5 -16.5 6 -15 9 -14 L9 0.5 C6.6 2 5.4 4.5 3.8 7.8 Q0 10.8 -3.8 7.8 C-5.4 4.5 -6.6 2 -9 0.5 L-9 -14 C-6 -15 -3.5 -16.5 0 -16.5 Z";

/** SVG med begge vingene av `vinge` (innholdet i arm og hånd) og `kropp` over dem, hodet opp. */
const fuglSvg = (klasse, hånd, arm, kropp) => {
	const vinge = `<g class="maake-arm"><g class="maake-haand">${hånd}</g>${arm}</g>`;
	return `<svg class="${klasse}" viewBox="0 0 144 64" aria-hidden="true"><g transform="translate(72 32)"><g>${vinge}</g><g transform="scale(-1 1)">${vinge}</g>${kropp}</g></svg>`;
};

/** Skyggen måken kaster ned på sjøen: samme omriss, uten farger. */
const skyggeSvg = () => fuglSvg("maake-skygge", `<path d="${HÅND}"/>`, `<path d="${ARM}"/>`, `<path d="${KROPP}"/><path d="${HALE}"/>`);

/** Tegningen av måken `m` (se MÅKER). «maake-lys» er skyggen som legger seg på vingen når den løftes. */
function måkeSvg(m) {
	const hånd = `<path class="maake-kant" d="${HÅND_KANT}"/>
		<path fill="${m.rygg}" d="${HÅND}"/>
		<path fill="${m.bakkant}" d="M26 -7.6 C38 -7 48 -5.6 57 -2.6 L55 -1.8 C48 -3.6 42 -4 35 -4.4 L26 -5 Z"/>
		<path fill="${m.spiss}" d="M70 2.5 C64 -3.6 57 -9.2 49.5 -13.4 C51.5 -9.5 51.5 -6 49 -3 C56 -1.7 63 0.4 70 2.5 Z"/>
		${m.flekk ? '<ellipse cx="64.6" cy="-0.8" rx="2.5" ry="1.3" transform="rotate(38 64.6 -0.8)" fill="#fff"/>' : ""}
		<path class="maake-lys" d="${HÅND}"/>`;
	const arm = `<path class="maake-kant" d="${ARM_KANT}"/>
		<path fill="${m.rygg}" d="${ARM}"/>
		<path fill="${m.bakkant}" d="M35.7 -8 C27 -6 15 -4.8 3 1.4 L3 5 C15 -1.5 27 -3 35.5 -5 Z"/>
		<path class="maake-lys" d="${ARM}"/>`;
	const kropp = `<path fill="${m.nebb}" d="M-1.5 -26 L-0.9 -31 Q0 -32 0.9 -31 L1.5 -26 Z"/>
		<path class="maake-kant" d="${HALE}"/><path class="maake-kant" d="${KROPP}"/>
		<path fill="${m.hale}" d="${HALE}"/><path fill="${m.kropp}" d="${KROPP}"/>
		<path fill="${m.rygg}" d="${RYGG}"/>
		<circle cx="-3.4" cy="-24" r="0.8" fill="#23262a"/><circle cx="3.4" cy="-24" r="0.8" fill="#23262a"/>`;
	return fuglSvg("maake-fugl", hånd, arm, kropp);
}

/** Et tilfeldig tall mellom `fra` og `til`. */
const mellom = (fra, til) => fra + Math.random() * (til - fra);

/** Trekk en måke etter `andel`. */
function trekkMåke() {
	let r = Math.random();
	return MÅKER.find((m) => (r -= m.andel) < 0) ?? MÅKER[0];
}

// ---------- Måker: vingeslag ----------
/** Ett vingeslag (ms), hvor mange det er i en omgang, og hvor lenge måken glir mellom omgangene (ms). */
const SLAG_MS = 620;
const SLAG_ANTALL = [3, 6];
const GLI_MS = [2200, 5200];
/** De seine måkene seiler mest: så mye lenger glir de mellom omgangene. */
const GLI_SEIN = 1.7;
/** Hånden henger så mye etter armen (andel av et slag). Det er dette som gjør slaget mykt. */
const HÅND_ETTER = 0.14;
/** Hvor tett vingene tegnes opp (ms) i slagene og i glideflukten. */
const SLAG_STEG_MS = 62;
const GLI_STEG_MS = 400;

/** Hvor mye vingen er trukket inn (0 = strakt ut, 1 = på vei opp) `u` slag ut i en omgang på `antall` slag. */
const innfelt = (u, antall) => (u <= 0 || u >= antall ? 0 : (1 - Math.cos(2 * Math.PI * u)) / 2);

/** Drei og krymp (langs vingen) rundt leddet [x, y]. */
const ledd = ([x, y], grader, skala) => `translate(${x}px, ${y}px) rotate(${grader.toFixed(2)}deg) scaleX(${skala.toFixed(3)}) translate(${-x}px, ${-y}px)`;

/**
 * Vingeslagene for en hel flytur på `tid` ms, som nøkkelbilder for arm, hånd og skyggen på vingen: noen slag, så
 * glideflukt, og så videre med ujevne mellomrom. På vei opp bøyes håndleddet og spissen trekkes bakover, på vei ned er
 * vingen strakt. `sveip` er hvor mye spissene peker bakover i glideflukt (grader), så silhuettene blir ulike.
 */
export function måkeVinger(tid, sveip, sein = false) {
	const [arm, hånd, lys] = [[], [], []];
	const fase = Math.random() * 7;
	const legg = (t, u, antall) => {
		const [a, h] = [innfelt(u, antall), innfelt(u - HÅND_ETTER, antall)];
		const offset = t / tid;
		// I glideflukt retter måken seg litt etter vinden hele tiden
		const vind = Math.sin(t / 1100 + fase);
		arm.push({ offset, transform: ledd(SKULDER, -7 * a + vind * 1.2, 1 - 0.16 * a) });
		hånd.push({ offset, transform: ledd(HÅNDLEDD, sveip + vind * 3 + 23 * h, 1 - 0.2 * h) });
		lys.push({ offset, opacity: (0.2 * h).toFixed(3) });
	};
	let t = 0;
	let gli = Math.random() < 0.5;
	while (t < tid) {
		const antall = gli ? 0 : Math.round(mellom(...SLAG_ANTALL));
		const varighet = gli ? mellom(...GLI_MS) * (sein ? GLI_SEIN : 1) : (antall + HÅND_ETTER) * SLAG_MS;
		const steg = gli ? GLI_STEG_MS : SLAG_STEG_MS;
		for (let i = 0; i < varighet && t + i < tid; i += steg) legg(t + i, i / SLAG_MS, antall);
		t += varighet;
		gli = !gli;
	}
	legg(tid, 0, 0);
	return { arm, hånd, lys };
}

// ---------- Måker: når og hvor de flyr ----------
/** Pause mellom måkene (ms): ujevn, så de bare dukker opp av og til. */
const MÅKE_PAUSE_MIN = 9000;
const MÅKE_PAUSE_MAKS = 26000;
/** Hvor lenge en måke bruker over kartet (ms), fra kant til kant. Saktere enn før (eieren). */
const MÅKE_TID_MIN = 13000;
const MÅKE_TID_MAKS = 18000;
/** Noen måker (andelen MÅKE_SEIN_ANDEL) seiler enda saktere, 20–25 s over skjermen (eieren). */
const MÅKE_SEIN_ANDEL = 0.35;
const MÅKE_SEIN_MIN = 20000;
const MÅKE_SEIN_MAKS = 25000;
/** Ny retning skal skille seg minst så mye (grader) fra forrige måke. */
const MÅKE_NY_RETNING = 70;

// ---------- Hjelpere ----------
/** Tilfeldig pause før neste måke. */
export const måkePause = () => MÅKE_PAUSE_MIN + Math.random() * (MÅKE_PAUSE_MAKS - MÅKE_PAUSE_MIN);


/** Glitteret er i full størrelse fra denne zoomen og innover, og krymper utover til GLITTER_MIN_SKALA. */
const GLITTER_FULL_ZOOM = 15.5;
const GLITTER_MIN_ZOOM = 12;
const GLITTER_MIN_SKALA = 0.35;

/** Størrelse (1 = full) for solglitteret på zoom `z`: mindre langt unna, som nå når man zoomer inn. */
export function glitterSkala(z) {
	const t = (z - GLITTER_MIN_ZOOM) / (GLITTER_FULL_ZOOM - GLITTER_MIN_ZOOM);
	return GLITTER_MIN_SKALA + (1 - GLITTER_MIN_SKALA) * Math.max(0, Math.min(1, t));
}

/**
 * Opptil GLITTER_ANTALL steder for solglitter på sjøen rundt plassen. `tilLngLat(dx, dy)` gjør om en
 * forskyvning i skjermpiksler fra plassen til [lng, lat]. Stedet og fire punkter rundt det må være
 * vann. Gir [] når kartet ikke kan hentes (uten nett).
 */
export async function finnGlitter(tilLngLat) {
	const kandidater = Array.from({ length: GLITTER_KANDIDATER }, () => {
		const vinkel = Math.random() * 2 * Math.PI;
		const px = GLITTER_AVSTAND_MIN_PX + Math.random() * (GLITTER_AVSTAND_MAKS_PX - GLITTER_AVSTAND_MIN_PX);
		const [dx, dy, k] = [Math.cos(vinkel) * px, Math.sin(vinkel) * px, GLITTER_KANT_PX];
		return [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]].map(([kx, ky]) => tilLngLat(dx + kx, dy + ky));
	});
	const vannVed = (p) => erVannVed(p, GLITTER_SJEKK_ZOOM).catch(() => null);
	const iVann = await Promise.all(kandidater.map(async (punkter) => (await Promise.all(punkter.map(vannVed))).every(Boolean)));
	return kandidater
		.filter((_, i) => iVann[i])
		.map(([sted]) => sted)
		.slice(0, GLITTER_ANTALL);
}

/** Zoomen der måkene har full størrelse: om lag der en sjøfiskeplass åpnes, i kartet og i 3D. */
export const MÅKE_FULL_ZOOM = 14;
export const MÅKE_FULL_ZOOM_3D = 14.6;
/**
 * Så mange zoomtrinn skal til for at måken dobles, og minste og største skala. Bare litt (eieren 2026-12-28: «ikke
 * mye større», et lite påskeegg), så den følger ikke målestokken i kartet.
 */
const MÅKE_DOBLES = 5;
const MÅKE_ZOOM_MIN = 0.7;
const MÅKE_ZOOM_MAKS = 1.4;

/** Hvor store måkene er på zoom `z` (1 = full størrelse): litt større jo lenger inne man er (eieren 2026-12-28). */
export const måkeZoomSkala = (z, full = MÅKE_FULL_ZOOM) => Math.max(MÅKE_ZOOM_MIN, Math.min(MÅKE_ZOOM_MAKS, 2 ** ((z - full) / MÅKE_DOBLES)));

/** Skalaen måkene i hvert kart har nå (beholder → tekst), så nye måker får den med seg. */
const måkeZoom = new WeakMap();
/**
 * La måkene i `beholder` følge zoomen `z`, også dem som er i lufta. Verdien settes på måkene og ikke på
 * kartet: der måtte nettleseren regne ut stilen til alle merkene på nytt i hvert bilde av en zoom.
 */
export function settMåkeZoom(beholder, z, full) {
	const skala = måkeZoomSkala(z, full).toFixed(2);
	if (måkeZoom.get(beholder) === skala) return;
	måkeZoom.set(beholder, skala);
	for (const måke of beholder.querySelectorAll(":scope > .maake")) måke.style.setProperty("--maake-zoom", skala);
}

/** Utenfor kanten av kartet (piksler) der måken starter og slutter: også den største, med skyggen, er helt ute. */
const MÅKE_UTENFOR_PX = 60;
/** Hvor langt fra plassen (piksler) banen kan gå forbi. */
const MÅKE_FORBI_PX = 70;
/** Banen er en rolig bue: så langt ut til siden (andel av lengden) og så mange svinger på veien. */
const MÅKE_BUE = [0.025, 0.06];
const MÅKE_SVINGER = [0.6, 1.3];
const MÅKE_BANE_STEG = 48;

/**
 * Banen fra `fra` til `til` (piksler) som punkter med flyretning: en rolig bue med utslag `bue` piksler og `svinger`
 * bølger, forskjøvet med `fase` (radianer). `vinkel` er graden tegningen (hodet opp) skal dreies for å peke framover.
 */
export function måkeBane(fra, til, bue, svinger, fase) {
	const [dx, dy] = [til.x - fra.x, til.y - fra.y];
	const lengde = Math.hypot(dx, dy);
	const [ux, uy] = [dx / lengde, dy / lengde];
	const bølge = 2 * Math.PI * svinger;
	const retning = (Math.atan2(dy, dx) * 180) / Math.PI;
	return Array.from({ length: MÅKE_BANE_STEG + 1 }, (_, i) => {
		const t = i / MÅKE_BANE_STEG;
		const side = bue * Math.sin(bølge * t + fase);
		const stigning = (bue * bølge * Math.cos(bølge * t + fase)) / lengde;
		return { t, x: fra.x + dx * t - uy * side, y: fra.y + dy * t + ux * side, vinkel: retning + 90 + (Math.atan(stigning) * 180) / Math.PI };
	});
}

/**
 * Send en måke over kartet i `beholder` (kartets element), forbi `plass` (skjermpiksler).
 * Første måke kommer fra siden; senere kommer hver måke fra en ny, tilfeldig retning (minst
 * MÅKE_NY_RETNING grader fra `forrigeRetning`), som en tilfeldig måke (MÅKER) med
 * tilfeldig fart. Måken flyr i en rolig bue med hodet i flyretningen og fjernes når den er over.
 * Gir retningen (grader), til neste gang.
 */
export function slippMåke(beholder, plass, forrigeRetning = null) {
	const { clientWidth: bredde, clientHeight: høyde } = beholder;
	// Er plassen utenfor bildet (f.eks. under «Fly veien»), flyr måken over midten av skjermen
	const synlig = plass.x >= 0 && plass.y >= 0 && plass.x <= bredde && plass.y <= høyde;
	const punkt = synlig ? plass : { x: bredde / 2, y: høyde / 2 };
	let retning;
	if (forrigeRetning == null) retning = Math.random() < 0.5 ? 0 : 180;
	else retning = (forrigeRetning + MÅKE_NY_RETNING + Math.random() * (360 - 2 * MÅKE_NY_RETNING)) % 360;
	const r = (retning * Math.PI) / 180;
	const [ux, uy] = [Math.cos(r), Math.sin(r)];
	// Forbi plassen litt til siden, og langt nok ut til at start og slutt er utenfor kartet
	const side = (Math.random() - 0.5) * 2 * MÅKE_FORBI_PX;
	const midt = { x: punkt.x - uy * side, y: punkt.y + ux * side };
	const lengde = Math.hypot(bredde, høyde) / 2 + MÅKE_UTENFOR_PX + Math.hypot(midt.x - bredde / 2, midt.y - høyde / 2);
	const fra = { x: midt.x - ux * lengde, y: midt.y - uy * lengde };
	const til = { x: midt.x + ux * lengde, y: midt.y + uy * lengde };
	const sein = Math.random() < MÅKE_SEIN_ANDEL;
	const tid = sein ? mellom(MÅKE_SEIN_MIN, MÅKE_SEIN_MAKS) : mellom(MÅKE_TID_MIN, MÅKE_TID_MAKS);
	const måke = trekkMåke();
	const el = document.createElement("div");
	el.className = "maake";
	el.setAttribute("aria-hidden", "true");
	el.innerHTML = skyggeSvg() + måkeSvg(måke);
	el.style.setProperty("--maake-skala", mellom(...måke.skala).toFixed(2));
	el.style.setProperty("--maake-zoom", måkeZoom.get(beholder) ?? "1");
	beholder.append(el);
	// Flytting og dreining går på grafikkbrikken (bare transform), så en sein måke hakker ikke mer enn en rask
	const bane = måkeBane(fra, til, mellom(...MÅKE_BUE) * 2 * lengde, mellom(...MÅKE_SVINGER), Math.random() * 2 * Math.PI);
	const spill = (velger, bilder) => {
		for (const del of el.querySelectorAll(velger)) del.animate(bilder, { duration: tid, fill: "both" });
	};
	const flytur = el.animate(bane.map((p) => ({ offset: p.t, transform: `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)` })), { duration: tid, fill: "both" });
	spill("svg", bane.map((p) => ({ offset: p.t, transform: `rotate(${p.vinkel.toFixed(2)}deg)` })));
	const vinger = måkeVinger(tid, mellom(-4, 16), sein);
	spill(".maake-arm", vinger.arm);
	spill(".maake-haand", vinger.hånd);
	spill(".maake-lys", vinger.lys);
	// Når flyturen er over, ikke etter en klokke: den kan gå fra animasjonen, og da forsvinner måken midt i bildet
	flytur.onfinish = () => el.remove();
	return retning;
}
