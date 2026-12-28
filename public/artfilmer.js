// Filmene til fiskeartene: hva hver fisk gjør, figurene rundt den (flue, krabbe, stein …) og miljøet
// bak. artfilm.js spiller dem av og setter stillingen på tegningen.
//
//   - En film er en funksjon av tiden (sekunder siden start) som fyller ut en «stilling»: hvor fisken
//     er, hvor mye kroppen bølger, hvor den ser, om gapet er åpent. Samme tid gir alltid samme
//     stilling, så filmene kan testes uten nettleser (test/artfilm.spec.mjs).
//   - Småfigurene rundt er egne SVG-figurer filmen flytter på.
// Mål og tider: enheter i viewBox (fisken er 120 bred, hodet til venstre), tid i sekunder.

// ---------- Tidskurver ----------

/** Hvordan en verdi beveger seg mellom to punkter i et spor. */
export const LETT = {
	jevn: (u) => u,
	/** Starter sakte (fart som bygges opp) */
	inn: (u) => u * u,
	/** Bremser mykt inn mot målet */
	ut: (u) => 1 - (1 - u) ** 3,
	/** Myk start og myk slutt */
	innut: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
	/** Skyter litt forbi målet og faller tilbake */
	sprett: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
};

/**
 * Et spor: en verdi som følger tidfestede punkter. punkter = [[tid, verdi, kurve]], der kurve
 * (navn i LETT, «innut» når den mangler) gjelder veien fram til punktet. Før første og etter
 * siste punkt står verdien stille.
 */
export function spor(punkter) {
	return (t) => {
		if (t <= punkter[0][0]) return punkter[0][1];
		for (let i = 1; i < punkter.length; i++) {
			const [t1, v1, kurve = "innut"] = punkter[i];
			if (t > t1) continue;
			const [t0, v0] = punkter[i - 1];
			return v0 + (v1 - v0) * LETT[kurve]((t - t0) / (t1 - t0));
		}
		return punkter.at(-1)[1];
	};
}

/** Et kort støt: 0 → 1 → 0 mellom start og slutt (for blunk, gap og rykk). */
export const støt = (t, start, slutt) => (t <= start || t >= slutt ? 0 : Math.sin((Math.PI * (t - start)) / (slutt - start)));

export const begrens = (v, min, maks) => Math.min(maks, Math.max(min, v));

// ---------- Stilling ----------

/** Midten av fisken i viewBox: den roterer og strekkes rundt dette punktet. */
export const MIDT = { x: 60, y: 25 };
const VANNFARGE = "#4a90c2";
/** Boblene er en anelse mørkere blå enn vannet ellers, så de synes tydelig (eieren 2026-12-18). */
const BOBLEFARGE = "#2f75ad";

/**
 * Stillingen i ro. En film endrer bare det den trenger.
 * x, y: forskyvning fra plassen i lista. rot: grader, positiv = snuten opp (for fisken i lista, som ser mot venstre). sx, sy: strekk og klem.
 * bølge: utslaget i svømmebølgen ved halen. takt: haleslag per sekund. bøy: hele kroppen i en bue,
 * positiv = hode og hale ned (som over toppen av et hopp). klump: [x, styrke], en kul som vandrer
 * langs kroppen (noe fisken har svelget; styrken er hvor langt den stikker ut). rygg: hvor høyt ryggfinnen er reist (1 = som tegnet).
 * hale: hvor mye halefinnen er spilt ut. bryst: brystfinnen, grader ut fra kroppen. mål: punktet
 * fisken ser på (ellers blikk, −1..1). blunk, gap og smil: 0..1. øye: forstørring.
 * I ro er stillingen nøyaktig tegningen i arter.js: filmene ender alltid der (eieren 2026-12-22).
 */
export function roligStilling() {
	return { x: 0, y: 0, rot: 0, sx: 1, sy: 1, synlig: 1, bølge: PUST.bølge, takt: 1.1, bøy: 0, klump: null, rygg: 1, hale: 1, bryst: PUST.bryst, mål: null, blikk: [0, 0], blunk: 0, gap: 0, smil: 0, øye: 1 };
}

/** Den svake bevegelsen i hvile: nok til at fisken lever, lite nok til at tegningen er den samme. */
const PUST = { bølge: 0.9, bryst: 8 };

// ---------- Hvile (etter filmen) ----------
// Fisken står og puster: en svak bølge i kroppen, brystfinnen vifter, den ser seg litt rundt,
// blunker av og til og slipper et par bobler. Rytmen er ulik per fisk (frø), så de ikke går i takt.

const HVILE_INN = 1.2;
const BLUNK_TID = 0.16;

/** Stillingen i hvile, t sekunder etter at filmen er ferdig. frø: tall 0..1 som gir egen rytme. */
export function hvile(t, frø, { påBunnen = false } = {}) {
	const p = roligStilling();
	const inn = Math.min(1, t / HVILE_INN);
	const duv = påBunnen ? 0 : inn;
	p.y = 0.8 * duv * Math.sin((2 * Math.PI * t) / (3.2 + frø));
	p.rot = 0.9 * duv * Math.sin((2 * Math.PI * t) / (5 + 2 * frø) + 1);
	p.bølge = påBunnen ? 0.35 : PUST.bølge;
	p.bryst = PUST.bryst + 9 * inn * Math.sin(2 * Math.PI * t * 1.3);
	p.rygg = 1 + 0.05 * inn * Math.sin((2 * Math.PI * t) / 4.1);
	p.blikk = [0.55 * inn * Math.sin(t * 0.6 + frø * 6), 0.4 * inn * Math.sin(t * 0.43 + frø * 11)];
	const blunkHver = 4.2 + 2.6 * frø;
	const iBlunk = (t + 1.5) % blunkHver;
	p.blunk = støt(iBlunk, 0, BLUNK_TID);
	return p;
}

/** Hvor ofte fisken slipper bobler i hvile (sekunder), og hvor lenge en boble lever. */
export const RO_BOBLE = { hver: 7, spredning: 2.5, tid: 1.9, mellom: 0.6 };

// ---------- Småfigurer ----------

/** En boble som stiger fra (x, y): u = 0..1 gjennom boblens liv. Usynlig utenfor. */
export function tegnBoble(el, u, x, y, r, frø = 0) {
	if (u <= 0 || u >= 1) return el.setAttribute("opacity", 0);
	const opp = LETT.ut(u) * 9 + u * 17;
	el.setAttribute("cx", (x - 2 * u + Math.sin(u * 10 + frø * 7) * 1.4 * u).toFixed(2));
	el.setAttribute("cy", (y - opp).toFixed(2));
	// Sprekker helt til slutt: blåses litt opp og blir borte
	el.setAttribute("r", (r * (0.6 + 0.5 * u + (u > 0.93 ? (u - 0.93) * 6 : 0))).toFixed(2));
	el.setAttribute("opacity", (Math.min(1, u * 8) * (u > 0.93 ? (1 - u) / 0.07 : 1) * 0.9).toFixed(2));
}

export const bobleHtml = (antall, klasse = "") =>
	Array.from({ length: antall }, () => `<circle class="art-boble ${klasse}" r="2" fill="${BOBLEFARGE}" fill-opacity=".14" stroke="${BOBLEFARGE}" stroke-width="1.1" opacity="0"/>`).join("");

/** Tyngden som dråpene i et plask faller med (viewBox-enheter per s²). */
const TYNGDE = 190;
const DRÅPER = [[-52, -62, 2.2], [-22, -86, 2.6], [6, -94, 2], [30, -78, 2.5], [56, -56, 2.1]];
const PLASK_TID = 0.75;

const plaskHtml = () =>
	`<g class="art-plask" opacity="0" fill="${VANNFARGE}"><ellipse class="art-ring" fill="none" stroke="${VANNFARGE}" stroke-width="1.4"/><ellipse class="art-ring" fill="none" stroke="${VANNFARGE}" stroke-width="1"/>${DRÅPER.map(() => `<circle/>`).join("")}</g>`;

/** Plask på vannflata i (x, y): ringer som brer seg og dråper som kastes opp og faller. t = tid siden plasket. */
function tegnPlask(el, t, x, y, styrke = 1) {
	if (t <= 0 || t >= PLASK_TID) return el.setAttribute("opacity", 0);
	const u = t / PLASK_TID;
	el.setAttribute("opacity", 1);
	const [ring1, ring2, ...dråper] = el.children;
	[ring1, ring2].forEach((ring, i) => {
		const v = begrens(u * 1.3 - i * 0.25, 0, 1);
		ring.setAttribute("cx", x);
		ring.setAttribute("cy", y);
		ring.setAttribute("rx", (3 + 15 * LETT.ut(v) * styrke).toFixed(2));
		ring.setAttribute("ry", (0.8 + 2.4 * LETT.ut(v)).toFixed(2));
		ring.setAttribute("opacity", (v <= 0 ? 0 : 1 - v).toFixed(2));
	});
	dråper.forEach((dråpe, i) => {
		const [vx, vy, r] = DRÅPER[i];
		const dy = vy * styrke * t + (TYNGDE * t * t) / 2;
		dråpe.setAttribute("cx", (x + vx * 0.5 * styrke * t).toFixed(2));
		dråpe.setAttribute("cy", (y + Math.min(dy, 0)).toFixed(2));
		dråpe.setAttribute("r", (r * (1 - 0.4 * u)).toFixed(2));
		dråpe.setAttribute("opacity", dy > 0 ? 0 : 1);
	});
}

/** Små streker som spretter ut fra et punkt (et «snapp» eller en boble som sprekker). */
const gnistHtml = (farge) => `<g class="art-gnist" opacity="0" stroke="${farge}" stroke-width="1.2" stroke-linecap="round">${[0, 1, 2, 3, 4].map(() => `<path/>`).join("")}</g>`;

function tegnGnist(el, u, x, y, størrelse = 1) {
	if (u <= 0 || u >= 1) return el.setAttribute("opacity", 0);
	el.setAttribute("opacity", (1 - u).toFixed(2));
	[...el.children].forEach((strek, i) => {
		const vinkel = -Math.PI * (0.08 + 0.21 * i);
		const a = (2.5 + 5 * LETT.ut(u)) * størrelse;
		const b = a + 3 * størrelse * (1 - u);
		strek.setAttribute("d", `M${(x + Math.cos(vinkel) * a).toFixed(1)} ${(y + Math.sin(vinkel) * a).toFixed(1)} L${(x + Math.cos(vinkel) * b).toFixed(1)} ${(y + Math.sin(vinkel) * b).toFixed(1)}`);
	});
}

// ---------- Felles biter av filmene ----------

/** Hvor langt til høyre for plassen sin fisken er når den svømmer inn. */
const INN_FRA = 44;

/**
 * Svøm inn fra høyre med kraftige haleslag, brems med brystfinnene, gli litt for langt og fall til ro.
 * t = 0..lengde. Fyller ut stillingen p.
 */
function svømInn(p, t, lengde = 1.15) {
	const brems = lengde * 0.7;
	p.synlig = spor([[0, 0], [0.2, 1, "jevn"]])(t);
	p.x = spor([[0, INN_FRA], [brems, -3.5, "ut"], [lengde, 0]])(t);
	p.y = spor([[0, 5], [brems, -0.8, "ut"], [lengde, 0]])(t);
	p.rot = spor([[0, 6], [brems, -2.5, "ut"], [lengde, 0]])(t);
	p.bølge = spor([[0, 3.4], [brems * 0.8, 2.4, "jevn"], [lengde, PUST.bølge, "ut"]])(t);
	p.takt = spor([[0, 3.6], [brems, 2.4, "jevn"], [lengde, 1.1]])(t);
	// Strukket i fart, klemt sammen i bremsen: finnene legges flatt, så spiles de ut som bremser
	p.sx = spor([[0, 1.08], [brems * 0.7, 1.05, "jevn"], [brems, 0.93], [lengde, 1]])(t);
	p.sy = 1 / p.sx;
	p.rygg = spor([[0, 0.6], [brems * 0.7, 0.6], [brems, 1.3, "ut"], [lengde, 1]])(t);
	p.hale = spor([[0, 0.85], [brems * 0.7, 0.85], [brems, 1.25, "ut"], [lengde, 1]])(t);
	p.bøy = spor([[0, -1.5], [brems, 1.2], [lengde, 0]])(t);
	p.bryst = spor([[0, -6], [brems * 0.7, -6], [brems, 46, "ut"], [lengde, PUST.bryst]])(t);
}

/** Punktet munnen havner i når fisken er forskjøvet og vridd som i stillingen p. */
function munnI(p, [mx, my]) {
	const v = (p.rot * Math.PI) / 180;
	const dx = (mx - MIDT.x) * p.sx;
	const dy = (my - MIDT.y) * p.sy;
	return [MIDT.x + p.x + dx * Math.cos(v) - dy * Math.sin(v), MIDT.y + p.y + dx * Math.sin(v) + dy * Math.cos(v)];
}

/** Forskyvningen (x, y) som får munnen til å treffe punktet til når fisken er vridd rot grader. */
export function munnTil([tx, ty], munn, rot = 0) {
	const [x, y] = munnI({ x: 0, y: 0, rot, sx: 1, sy: 1 }, munn);
	return { x: tx - x, y: ty - y };
}

/** Flytt og vri stillingen p mot en annen, u = 0..1 (utenfor 0..1 går den litt forbi). */
function mot(p, { x = 0, y = 0, rot = 0 }, u) {
	p.x += x * u;
	p.y += y * u;
	p.rot += rot * u;
}

/** Inn i begynnelsen og ut mot slutten av filmen: synligheten til det som bare hører filmen til. */
export const innUt = (t, lengde, ut = 0.9) => begrens(Math.min(t / 0.35, (lengde - t) / ut), 0, 1);

const flytt = (el, x, y, resten = "") => el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})${resten}`);
const vis = (el, synlig) => el.setAttribute("opacity", begrens(synlig, 0, 1).toFixed(2));

// ---------- Miljøet rundt fisken ----------
// Et lite stykke vann bak fisken mens filmen går: lys ovenfra, og siv, tang, sand eller mudder etter
// hvor arten holder til. Toner bort mot slutten, så lista ser ut som før (eieren 2026-12-28).

/** Bunnen i miljøene (y i viewBox). */
const BUNN = 45.5;
const bunnHtml = (farge, mørk) => `<path d="M-16 ${BUNN + 5} Q-4 ${BUNN - 1} 22 ${BUNN} T70 ${BUNN - 0.5} T112 ${BUNN} Q128 ${BUNN} 136 ${BUNN + 5} Q100 ${BUNN + 6.5} 60 ${BUNN + 6} Q10 ${BUNN + 6.5} -16 ${BUNN + 5} Z" fill="${farge}"/><path d="M8 ${BUNN + 3} h5 M30 ${BUNN + 4} h3 M52 ${BUNN + 2.6} h6 M80 ${BUNN + 4} h4 M104 ${BUNN + 3} h5" stroke="${mørk}" stroke-width="1" stroke-linecap="round" stroke-opacity=".5"/>`;
/** Et strå eller blad som svaier: [x, høyde, bøy]. */
const strå = ([x, høyde, bøy], farge, bredde) => `<path class="art-strå" data-fot="${x}" d="M${x} ${BUNN + 4} Q${x + bøy * 0.2} ${BUNN - høyde * 0.5} ${x + bøy} ${BUNN - høyde}" fill="none" stroke="${farge}" stroke-width="${bredde}" stroke-linecap="round"/>`;
const tangblad = ([x, høyde]) => `<path class="art-strå" data-fot="${x}" d="M${x} ${BUNN + 4} q-5 ${-høyde * 0.25} 0 ${-høyde * 0.5} t1 ${-høyde * 0.5} q4 ${høyde * 0.22} 1.6 ${høyde * 0.5} t0.4 ${høyde * 0.5} Z" fill="#7a7a34"/>`;

const PLANTER = {
	siv: () => `${[[-9, 44, 3], [-4, 34, -4], [2, 24, 4], [116, 30, -4], [122, 48, 3], [128, 38, 5], [133, 26, 6]].map((s) => strå(s, "#7d9a4a", 1.8)).join("")}<path class="art-strå" data-fot="122" d="M124.6 3 l.4 -6" stroke="#7a4f2a" stroke-width="3.4" stroke-linecap="round"/>`,
	tang: () => [[-8, 26], [-2, 16], [114, 20], [121, 34], [128, 24]].map(tangblad).join(""),
};
/** Hva hvert miljø består av. lys: styrken på strålene. */
const MILJØER = {
	lys: { lys: 1 },
	siv: { lys: 1, bunn: ["#b9ab7c", "#8c7f52"], planter: "siv" },
	tang: { lys: 0.8, bunn: ["#cbbd97", "#9a8b62"], planter: "tang" },
	sand: { lys: 1, bunn: ["#dcc898", "#b39c66"] },
	mudder: { lys: 0.6, bunn: ["#a08a62", "#6e5a38"], planter: "siv" },
	dyp: { lys: 0.35, dyp: true },
	flate: { lys: 0 },
};

/** Miljøet som SVG-tekst. id: gjør gradientene unike for hver tegning. */
export function miljøHtml(navn, id) {
	const m = MILJØER[navn] ?? MILJØER.lys;
	const flate = navn === "flate";
	const farge = m.dyp ? "#1d4e7a" : VANNFARGE;
	return `<defs><radialGradient id="${id}-vann" gradientUnits="userSpaceOnUse" cx="60" cy="${flate ? HOPP.flate : 26}" r="86" gradientTransform="translate(0 ${flate ? HOPP.flate * 0.5 : 13}) scale(1 .5)"><stop offset="0" stop-color="${farge}" stop-opacity="${m.dyp ? 0.36 : 0.24}"/><stop offset=".6" stop-color="${farge}" stop-opacity="${m.dyp ? 0.2 : 0.15}"/><stop offset="1" stop-color="${farge}" stop-opacity="0"/></radialGradient>
		<linearGradient id="${id}-lys" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
		<rect x="-28" y="${flate ? HOPP.flate : -20}" width="176" height="${flate ? 46 : 90}" fill="url(#${id}-vann)"/>
		${m.lys ? `<g class="art-lys" style="--styrke:${m.lys}" fill="url(#${id}-lys)"><path d="M18 -16 h9 l-20 62 h-17 Z"/><path d="M52 -17 h6 l-16 64 h-13 Z"/><path d="M84 -16 h12 l-18 62 h-20 Z"/></g>` : ""}
		${m.planter ? PLANTER[m.planter]() : ""}${m.bunn ? bunnHtml(...m.bunn) : ""}`;
}

/** Hvor mye strå svaier (grader), og hvor lyset vandrer. deler: { strå, lys } fra miljøet. */
export function tegnMiljø(deler, t) {
	deler.strå.forEach((el, i) => el.setAttribute("transform", `rotate(${(2.6 * Math.sin(t * 1.5 + el.dataset.fot * 0.12) + 0.8 * Math.sin(t * 3.1 + i)).toFixed(2)} ${el.dataset.fot} ${BUNN + 4})`));
	deler.lys?.setAttribute("transform", `translate(${(5 * Math.sin(t * 0.5)).toFixed(2)} 0)`);
}

// ---------- Filmene ----------
// Hver film: { lengde, figurer: { bak, foran } (SVG-tekst), tegn(t, p, f) } der p er stillingen
// filmen fyller ut, og f(velger) finner filmens egne figurer. scene = { munn, fx, mal, slutt } der
// fx er størrelsen på småfigurene (større for små fisker, så flua er like stor på skjermen), mal er
// id-en til tegningen, og slutt (0 eller 1) er hvilken av de to sluttene som spilles (eieren 2026-12-28).
// lagFilm() nederst gir filmen, og legger til rundturen som alle artene kan få.

/**
 * Flue: en flue danser ned foran fisken, som følger den med blikket, tar sats og snapper.
 * Slutt 0: den tygger fornøyd. Slutt 1: flua smetter unna, og fisken blir stående og lure.
 */
function filmFlue({ munn, fx, slutt }) {
	const fanget = !slutt;
	const [mx, my] = munn;
	const INN = 1.15;
	const SNAPP = 3.0;
	const fra = [mx - 34, my - 34];
	const til = [mx - 14, my - 9];
	const treff = { ...munnTil(til, munn, 10), rot: 10 };
	/** Der flua er: en sløyfete vei ned, så blir den hengende og sitre foran snuten. */
	const flue = (t) => {
		if (!fanget && t > SNAPP - 0.12) {
			// Smetter opp i siste liten, gjør en sløyfe og stikker av
			const v = t - SNAPP + 0.12;
			return [til[0] - 6 * Math.sin(v * 5) - 16 * v * v, til[1] - 20 * LETT.ut(Math.min(1, v * 2.4)) - 9 * v + 3 * Math.sin(v * 9)];
		}
		const u = LETT.innut(begrens((t - 0.5) / 1.9, 0, 1));
		const løs = 1 - u;
		return [fra[0] + (til[0] - fra[0]) * u + Math.sin(u * 15) * 8 * løs + Math.sin(t * 19) * 0.7, fra[1] + (til[1] - fra[1]) * u + Math.cos(u * 12) * 5 * løs + Math.cos(t * 15) * 0.7];
	};
	const sats = spor([[2.5, 0], [2.84, 1], [SNAPP, 0, "inn"]]);
	const utfall = spor([[2.84, 0], [SNAPP - 0.02, 1, "inn"], [3.12, 1], [3.75, -0.12], [4.1, 0]]);
	return {
		lengde: 5.2,
		figurer: {
			foran: `<g class="art-flue" opacity="0"><g class="art-vinger" fill="${VANNFARGE}" fill-opacity=".45" stroke="${VANNFARGE}" stroke-width=".5"><ellipse cx="-1.6" cy="-2.6" rx="2.2" ry="3.6" transform="rotate(-24 -1.6 -2.6)"/><ellipse cx="1.4" cy="-2.6" rx="2" ry="3.4" transform="rotate(20 1.4 -2.6)"/></g>
				<ellipse class="art-flue-kropp" cx="0" cy="0" rx="3.4" ry="1.4"/><circle class="art-flue-kropp" cx="-3.4" cy="-.3" r="1.2"/><path class="art-flue-hale" d="M3.2 0 L7.4 -1.6 M3.2 .2 L7.6 1" fill="none" stroke-width=".5"/></g>
				${gnistHtml("currentColor")}${bobleHtml(1, "rap")}`,
		},
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			const [fx0, fy0] = flue(t);
			if (t > 1.0 && t < (fanget ? SNAPP : 4.3)) p.mål = [fx0, fy0];
			const s = sats(t);
			const u = utfall(t);
			mot(p, { x: 3.5, y: 0.6, rot: -3 }, s);
			mot(p, treff, u);
			// Satsen klemmer fisken sammen som en fjær, utfallet strekker den ut
			p.sx *= 1 - 0.11 * s + 0.16 * støt(t, 2.84, 3.12);
			p.sy = 1 / p.sx;
			p.bøy += -2.2 * s + 3 * støt(t, 2.86, 3.2) - 1.6 * støt(t, 3.2, 3.8);
			if (t >= INN) {
				// Ryggfinnen reiser seg når fisken får øye på flua, og halen spiles ut i utfallet
				p.rygg = 1 + 0.3 * spor([[1.3, 0], [1.6, 1, "sprett"], [3.0, 1], [3.5, 0]])(t);
				p.hale = 1 + 0.25 * støt(t, 2.8, 3.3);
				p.øye = 1 + 0.3 * spor([[1.3, 0], [1.5, 1, "sprett"], [2.9, 0.8], [3.2, 0]])(t);
			}
			if (t > 2.4 && t < 3.2) {
				p.bølge = 0.5 + 2.6 * støt(t, 2.8, 3.2);
				p.takt = 5;
			}
			p.gap = støt(t, 2.86, 3.07);
			if (fanget) {
				// Flua glir ned: en liten kul vandrer bakover, og fisken gjør et fornøyd vrikk med et smil
				if (t > 3.3 && t < 4.0) p.klump = [spor([[3.3, 34], [4.0, 78, "jevn"]])(t), 1.1 * støt(t, 3.3, 4.0)];
				p.smil = spor([[3.7, 0], [3.95, 1], [4.6, 1], [5.0, 0]])(t);
				p.rot += 3 * støt(t, 4.0, 4.25) - 3 * støt(t, 4.25, 4.5);
				if (t > 3.9 && t < 4.7) p.bølge = PUST.bølge + 1.6 * støt(t, 3.9, 4.7);
				p.gap = Math.max(p.gap, 0.45 * støt(t, 3.3, 3.5), 0.45 * støt(t, 3.55, 3.75), 0.5 * støt(t, 4.15, 4.4));
				p.blunk = Math.max(støt(t, 3.85, 4.15), 0.55 * støt(t, 4.15, 4.7));
				if (t >= SNAPP && t < 3.9) p.blikk = [-0.5, 0.2];
			} else {
				// Bom: store øyne etter flua, to forvirrede blunk og et lite sukk
				p.øye += 0.35 * støt(t, 3.1, 4.3);
				p.rygg -= 0.25 * støt(t, 3.6, 5.0);
				p.rot += 4 * støt(t, 3.3, 4.4);
				p.blunk = Math.max(støt(t, 4.3, 4.45), støt(t, 4.5, 4.65));
				p.gap = Math.max(p.gap, 0.4 * støt(t, 4.2, 4.6));
			}

			const fig = f(".art-flue");
			const synlig = fanget ? (t < SNAPP ? Math.min(1, (t - 0.4) * 4) : 0) : Math.min(1, (t - 0.4) * 4, (4.4 - t) * 3);
			fig.setAttribute("opacity", Math.max(0, synlig).toFixed(2));
			fig.setAttribute("transform", `translate(${fx0.toFixed(2)} ${fy0.toFixed(2)}) scale(${(fx * 1.25 * (fanget ? 1 - 0.6 * begrens((t - SNAPP + 0.08) / 0.08, 0, 1) : 1)).toFixed(2)})`);
			f(".art-vinger").setAttribute("transform", `scale(1 ${(0.35 + 0.65 * Math.abs(Math.sin(t * 34))).toFixed(2)})`);
			tegnGnist(f(".art-gnist"), fanget ? (t - SNAPP) / 0.3 : 0, til[0], til[1], fx);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - 4.25) / 0.9, bx - 2, by, 2.2 * fx);
		},
	};
}

/** Vannflata i hoppet (y i viewBox), og hvor høyt over den laksen når. */
const HOPP = { flate: 9, høyde: 15, ut: 0.8, ned: 1.55, utX: 40, nedX: 2 };

/**
 * Hopp: fisken kommer i fart under vann, bryter flata, går i en bue gjennom lufta og stuper ned igjen.
 * Slutt 0: et smil. Slutt 1: den stikker snuten ned og klasker med halen i vannflata.
 */
function filmHopp({ fx, mal, slutt }) {
	const { flate, høyde, ut, ned, utX, nedX } = HOPP;
	const oppe = flate - MIDT.y;
	const x = spor([[0.2, 62], [ut, utX, "inn"], [ned, nedX, "jevn"], [1.95, -5, "ut"], [2.7, 0]]);
	const underVann = spor([[0.2, 8], [ut, oppe, "inn"], [ned, oppe], [1.95, 5, "ut"], [2.7, 0]]);
	const rot = spor([[0.2, 30], [ut, 56, "inn"], [ned, -56, "jevn"], [1.8, -34, "jevn"], [2.25, 7], [2.7, 0]]);
	/** Haleklasket: tida halen treffer vannet. */
	const KLASK = 2.95;
	const stup = slutt ? spor([[2.35, 0], [2.7, 1], [KLASK, 0.8, "inn"], [3.7, 0]]) : () => 0;
	/** Når vannlinja og vannet er tonet bort. */
	const FLATE_BORTE = slutt ? 4.1 : 3.2;
	const flateSynlig = spor([[0, 0], [0.3, 0.85, "jevn"], [FLATE_BORTE - 0.7, 0.85], [FLATE_BORTE, 0, "jevn"]]);
	const bølger = Array.from({ length: 13 }, (_, i) => `q6 ${i % 2 ? 2.4 : -2.4} 12 0`).join(" ");
	return {
		lengde: slutt ? 4.4 : 3.6,
		miljøTil: FLATE_BORTE,
		figurer: {
			bak: `<defs><linearGradient id="${mal}-flate" gradientUnits="userSpaceOnUse" x1="-36" y1="0" x2="120" y2="0"><stop offset="0" stop-color="${VANNFARGE}" stop-opacity="0"/><stop offset=".2" stop-color="${VANNFARGE}"/><stop offset=".85" stop-color="${VANNFARGE}"/><stop offset="1" stop-color="${VANNFARGE}" stop-opacity="0"/></linearGradient></defs><path class="art-flate" d="M-36 ${flate} ${bølger}" fill="none" stroke="url(#${mal}-flate)" stroke-width="1.5" stroke-linecap="round" opacity="0"/>`,
			foran: `${plaskHtml()}${plaskHtml()}${plaskHtml()}${bobleHtml(4, "spor")}`,
		},
		tegn(t, p, f) {
			const iLufta = t > ut && t < ned;
			const u = (t - ut) / (ned - ut);
			p.synlig = spor([[0.2, 0], [0.4, 1, "jevn"]])(t);
			p.x = x(t);
			p.y = iLufta ? oppe - 4 * høyde * u * (1 - u) : underVann(t);
			p.rot = rot(t);
			p.bølge = spor([[0.2, 3.6], [ut, 3], [ned, 2.2], [2.2, 2.4], [2.9, PUST.bølge]])(t);
			p.takt = spor([[0.2, 4.2], [ned, 3.6], [2.7, 1.1]])(t);
			p.sx = 1 + 0.12 * støt(t, 0.5, 1.0) - 0.12 * støt(t, ned, 1.95) + 0.05 * støt(t, 1.95, 2.4);
			p.sy = 1 / p.sx;
			// Laksen spenner kroppen som en bue: bakoverbøyd på vei opp, krum over toppen og inn i stupet
			p.bøy = spor([[0.4, 0], [ut, -5], [(ut + ned) / 2, 4, "jevn"], [ned, 6.5, "jevn"], [1.95, -3], [2.4, 1], [2.8, 0]])(t);
			p.rygg = spor([[0.2, 0.6], [ut, 0.6], [ut + 0.2, 1.35, "ut"], [ned, 1.2], [1.8, 0.6], [2.3, 1.25], [2.8, 1]])(t);
			p.hale = spor([[0.2, 0.9], [ut, 0.9], [ut + 0.2, 1.3, "ut"], [ned, 1.15], [1.8, 0.85], [2.8, 1]])(t);
			p.bryst = spor([[0, -8], [ut, -8], [ut + 0.2, 50, "ut"], [ned, 30], [1.7, -8], [2.0, 44, "ut"], [2.8, PUST.bryst]])(t);
			p.øye = 1 + 0.3 * støt(t, ut, ned);
			p.gap = 0.6 * støt(t, ut + 0.1, ned - 0.1);
			const s = stup(t);
			if (slutt) {
				mot(p, { x: -4, y: 7, rot: -24 }, s);
				p.bøy += 7 * støt(t, 2.45, KLASK) - 5 * støt(t, KLASK - 0.05, KLASK + 0.3);
				p.hale = 1 + 0.3 * s;
			}
			const glad = slutt ? 0.75 : 0;
			p.smil = spor([[2.6 + glad, 0], [2.85 + glad, 1], [3.3 + glad, 1], [3.6 + glad, 0]])(t);
			p.blunk = støt(t, 2.75 + glad, 3.0 + glad);

			const flateEl = f(".art-flate");
			flateEl.setAttribute("opacity", flateSynlig(t).toFixed(2));
			flateEl.setAttribute("transform", `translate(${((t * 9) % 24).toFixed(2)} 0)`);
			const [plaskUt, plaskNed, plaskHale] = f.alle(".art-plask");
			// Plasket står der kroppen bryter vannflata: snuten først på vei ut, og snuten først på vei ned
			tegnPlask(plaskUt, t - ut + 0.12, MIDT.x + utX - 14, flate, 0.85);
			tegnPlask(plaskNed, t - ned + 0.16, MIDT.x + nedX - 6, flate, 1.15);
			tegnPlask(plaskHale, slutt ? t - KLASK : 0, MIDT.x + 44, flate, 1.2);
			// Bobler etter stupet, sluppet én etter én langs veien ned
			f.alle(".spor").forEach((boble, i) => {
				const start = ned + 0.1 + i * 0.1;
				tegnBoble(boble, (t - start) / 0.9, MIDT.x + nedX - 22 + i * 7, flate + 16 + (i % 2) * 5, (2.4 - i * 0.3) * fx, i);
			});
		},
	};
}

/**
 * Lur: gjedda glir inn og står stille. En småfisk kommer forbi, gjedda sikter og slår til.
 * Slutt 0: den svelger byttet. Slutt 1: småfisken smetter unna, og gjedda glir surt tilbake.
 */
function filmLur({ munn, fx, slutt }) {
	const fanget = !slutt;
	const [mx, my] = munn;
	const INN = 1.3;
	const HUGG = 2.62;
	/** Gjedda stopper et stykke til høyre for plassen sin mens den lurer, så byttet får plass foran. */
	const LURER = 13;
	const byttetX = spor([[1.0, mx - 32], [2.3, mx + LURER - 13, "ut"]]);
	/** Flukten i slutt 1: rett opp og bort, raskere enn gjedda. */
	const flukt = (t) => (fanget ? 0 : Math.max(0, t - HUGG));
	const sats = spor([[1.9, 0], [2.55, 1], [HUGG, 0.6, "inn"], [HUGG + 0.12, 0, "jevn"]]);
	const plass = spor([[0, LURER], [HUGG - 0.04, LURER], [HUGG + 0.1, -9, "inn"], [2.95, -9], [3.8, 1.5], [4.2, 0]]);
	return {
		lengde: 5.2,
		figurer: {
			bak: `<g class="art-fart" opacity="0" stroke="${VANNFARGE}" stroke-width="1.3" stroke-linecap="round"><path d="M0 -7 h16"/><path d="M4 0 h20"/><path d="M0 7 h14"/></g>`,
			foran: `<g class="art-bytte" opacity="0"><path d="M-7 0 L-11.5 -3.2 L-10.4 0 L-11.5 3.2 Z" fill="#8fa3b0"/><path d="M6 0 C3 -3.4 -4 -3.2 -7.4 0 C-4 3 3 3.2 6 0 Z" fill="#c6d2da" stroke="#6f8494" stroke-width=".6"/><path d="M4.6 -1 C1 -2.6 -3.6 -2.4 -6 -0.6" fill="none" stroke="#6f8494" stroke-width=".9" stroke-opacity=".7"/><circle class="art-bytte-øye" cx="3.4" cy="-.5" r=".9" fill="#15171a"/></g>
				${bobleHtml(3, "puff")}${bobleHtml(1, "rap")}`,
		},
		tegn(t, p, f) {
			if (t < INN) {
				svømInn(p, t, INN);
				// Gjedda sniker seg inn: rolige haleslag
				p.bølge *= 0.6;
				p.takt *= 0.55;
			}
			const skjelv = t > 2.3 && t < HUGG ? Math.sin(t * 70) * 0.5 : 0;
			const unna = flukt(t);
			const bx = byttetX(t) + skjelv - 62 * unna;
			const by = my - 1 + Math.sin(t * 9) * (t < 2.3 ? 0.9 : 0.2) - 26 * LETT.ut(Math.min(1, unna * 1.8));
			if (t > 1.1 && t < (fanget ? HUGG : 3.7)) p.mål = [bx, by];
			const s = sats(t);
			p.x += 5 * s + plass(t);
			// Gjedda trekker seg sammen som en fjær i en S, og strekker seg helt ut i hugget
			p.sx *= 1 - 0.1 * s + 0.2 * støt(t, HUGG - 0.04, HUGG + 0.3);
			p.sy = 1 / p.sx;
			p.bøy = 2.4 * s * Math.sin(t * 5) - 1.5 * støt(t, HUGG, HUGG + 0.4);
			p.hale = 1 + 0.3 * s + 0.2 * støt(t, HUGG, 3.1);
			p.rygg = 1 + 0.25 * s;
			if (t >= INN && t < 1.9) p.bølge = 0.25;
			if (t >= 1.9 && t < 4.2) {
				// Halen dirrer før hugget, pisker i hugget og roer seg på vei tilbake
				p.bølge = 0.25 + 0.9 * s + 3 * støt(t, HUGG - 0.05, 3.0) + 0.6 * støt(t, 3.0, 4.2);
				p.takt = t < HUGG ? 8 : spor([[HUGG, 5], [4.2, 1.1]])(t);
			}
			p.bryst = PUST.bryst + 30 * s;
			p.øye = 1 + 0.2 * s;
			p.gap = Math.max(støt(t, HUGG - 0.02, HUGG + 0.22), fanget ? Math.max(0.4 * støt(t, 3.2, 3.42), 0.4 * støt(t, 3.5, 3.72), 0.5 * støt(t, 4.25, 4.5)) : 0);
			if (fanget) {
				// Svelget: byttet vandrer som en kul bakover i kroppen
				if (t > 2.95 && t < 4.1) p.klump = [spor([[2.95, 44], [4.1, 80, "jevn"]])(t), 2.6 * støt(t, 2.9, 4.15)];
				p.blunk = Math.max(støt(t, 4.0, 4.25), 0.5 * støt(t, 4.5, 5.0));
				p.smil = spor([[4.3, 0], [4.55, 1], [4.9, 1], [5.2, 0]])(t);
			} else {
				p.øye += 0.3 * støt(t, 2.8, 3.6);
				p.blunk = 0.55 * støt(t, 3.7, 5.1);
				p.rygg -= 0.2 * støt(t, 3.4, 5.0);
			}

			const bytte = f(".art-bytte");
			bytte.setAttribute("opacity", t < 1.0 || (fanget ? t > HUGG + 0.06 : unna > 0.6) ? 0 : Math.min(1, (t - 1.0) * 5, (0.6 - unna) * 5).toFixed(2));
			bytte.setAttribute("transform", `translate(${bx.toFixed(2)} ${by.toFixed(2)}) scale(${fx}) rotate(${(Math.sin(t * 9) * 5).toFixed(1)})${unna ? " scale(-1 1) rotate(24)" : ""}`);
			f(".art-bytte-øye").setAttribute("r", t > 2.3 ? 1.5 : 0.9);
			const fart = f(".art-fart");
			fart.setAttribute("opacity", (0.8 * støt(t, HUGG, HUGG + 0.35)).toFixed(2));
			fart.setAttribute("transform", `translate(${(116 + p.x + 8).toFixed(1)} ${MIDT.y})`);
			f.alle(".puff").forEach((boble, i) => tegnBoble(boble, (t - HUGG - 0.08 - i * 0.07) / 0.8, mx - 4 + i * 5, my - 2 - i, (1.6 + i * 0.4) * fx, i));
			const [rx, ry] = munnI(p, munn);
			tegnBoble(f(".rap"), fanget ? (t - 4.35) / 0.85 : 0, rx - 2, ry, 2.4 * fx);
		},
	};
}

/**
 * Rot (karpe, karuss og suter): fisken stuper snuten i bunnen og roter så mudderet virvler.
 * Slutt 0: den spytter ut en stein. Slutt 1: den drar opp en mark og suger den i seg.
 */
function filmRot({ munn, fx, slutt }) {
	const INN = 1.1;
	const SUG = [1.75, 2.2, 2.65, 3.05];
	const SPYTT = 4.05;
	const nede = { ...munnTil([munn[0] + 2, BUNN + 1], munn, -26), rot: -26 };
	const ned = spor([[1.15, 0], [1.6, 1], [3.2, 1], [3.75, -0.08], [4.05, 0]]);
	const sky = SUG.flatMap((s, i) => [{ start: s, x: -5 - i, stor: 1 }, { start: s + 0.12, x: 5 + i * 2, stor: 0.75 }]);
	return {
		lengde: 5.4,
		figurer: {
			foran: `${sky.map(() => `<ellipse class="art-mudder" fill="#8a7048" opacity="0"/>`).join("")}<circle class="art-stein" r="${(1.7 * fx).toFixed(2)}" fill="#8d9499" stroke="#5d666c" stroke-width=".6" opacity="0"/><path class="art-mark" fill="none" stroke="#c4736a" stroke-width="${(1.5 * fx).toFixed(2)}" stroke-linecap="round" opacity="0"/>${bobleHtml(2, "puff")}`,
		},
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			const u = ned(t);
			mot(p, nede, u);
			const sug = SUG.reduce((sum, s) => sum + støt(t, s - 0.2, s + 0.2), 0);
			// Rykker og dytter i bunnen, og halen jobber for å holde snuten nede
			p.x += -2.2 * sug * u + 1.2 * u * Math.sin(t * 6);
			if (t > 1.3 && t < 3.4) {
				p.bølge = 1 + 2 * u;
				p.takt = 2.6;
				p.bryst = PUST.bryst + 24 * u * Math.sin(t * 9);
				p.mål = [munn[0], BUNN + 6];
			}
			p.rygg = 1 + 0.25 * u;
			p.gap = Math.max(0.8 * sug, slutt ? 0.35 * støt(t, 3.2, 4.5) : Math.max(0.35 * støt(t, 3.4, 3.6), 0.35 * støt(t, 3.65, 3.85), 0.9 * støt(t, SPYTT - 0.1, SPYTT + 0.15)));
			p.blunk = Math.max(0.5 * støt(t, 1.6, 3.2), støt(t, 4.7, 4.9));
			p.smil = spor([[4.45, 0], [4.65, 1], [5.05, 1], [5.35, 0]])(t);

			f.alle(".art-mudder").forEach((el, i) => {
				const { start, x, stor } = sky[i];
				const v = begrens((t - start) / 1.7, 0, 1);
				el.setAttribute("cx", (munn[0] + x * (1 + 1.4 * LETT.ut(v))).toFixed(1));
				el.setAttribute("cy", (BUNN + 1 - 13 * LETT.ut(v) * stor).toFixed(1));
				el.setAttribute("rx", (2 + 9 * LETT.ut(v) * stor).toFixed(1));
				el.setAttribute("ry", (1.4 + 5 * LETT.ut(v) * stor).toFixed(1));
				vis(el, v <= 0 ? 0 : 0.5 * (1 - v));
			});
			const [bx, by] = munnI(p, munn);
			const stein = f(".art-stein");
			const s = t - SPYTT;
			vis(stein, slutt || s < 0 ? 0 : (5.3 - t) * 4);
			stein.setAttribute("cx", (bx - Math.min(s, 0.62) * 24).toFixed(1));
			stein.setAttribute("cy", Math.min(BUNN + 1, by - 22 * s + 80 * s * s).toFixed(1));
			// Marken henger og spreller fra munnen, og blir kortere mens den suges inn
			const mark = f(".art-mark");
			const lengde = 13 * spor([[3.15, 0.5], [3.4, 1], [3.85, 1], [4.5, 0, "inn"]])(t);
			vis(mark, slutt && t > 3.15 && t < 4.5 ? 1 : 0);
			const sleng = 3.4 * Math.sin(t * 17);
			mark.setAttribute("d", `M${bx.toFixed(1)} ${(by + 0.6).toFixed(1)} q${(-sleng).toFixed(1)} ${(lengde * 0.3).toFixed(1)} ${(-lengde * 0.15).toFixed(1)} ${(lengde * 0.55).toFixed(1)} t${sleng.toFixed(1)} ${(lengde * 0.45).toFixed(1)}`);
			f.alle(".puff").forEach((boble, i) => tegnBoble(boble, (t - 2.3 - i * 0.6) / 1.2, munn[0] - 3 + i * 5, BUNN - 6, (1.8 - i * 0.4) * fx, i));
		},
	};
}

/** Krabben torsken finner: skall, klør, bein og øyne på stilk. Midt i (0, 0), beina ned til y = 3. */
const krabbeHtml = () => `<g class="art-krabbe" opacity="0"><path d="M-4 1 L-6.6 3.4 M-3 2 L-4.6 4 M4 1 L6.6 3.4 M3 2 L4.6 4" stroke="#8f3f22" stroke-width=".9" stroke-linecap="round" fill="none"/>
	<path d="M-4.8 0 C-4.6 -3.2 4.6 -3.2 4.8 0 C4 3 -4 3 -4.8 0 Z" fill="#c8623a" stroke="#8f3f22" stroke-width=".6"/>
	<path d="M-1.4 -2.4 v-1.8 M1.4 -2.4 v-1.8" stroke="#8f3f22" stroke-width=".6"/><circle cx="-1.4" cy="-4.4" r=".8" fill="#15171a"/><circle cx="1.4" cy="-4.4" r=".8" fill="#15171a"/>
	<g class="art-klør" fill="#c8623a" stroke="#8f3f22" stroke-width=".6"><path d="M-4.4 -1 q-3.2 -1.4 -3 -4.4 q2.6 0 2 1.8 q2 .2 1 2.6 Z"/><path d="M4.4 -1 q3.2 -1.4 3 -4.4 q-2.6 0 -2 1.8 q-2 .2 -1 2.6 Z"/></g></g>`;

/**
 * Bunn (torsk): fisken leter langs bunnen med skjeggtråden til en krabbe dukker opp av sanden.
 * Slutt 0: den tar krabben. Slutt 1: krabben klyper, og torsken skvetter bakover.
 */
function filmBunn({ munn, fx, slutt }) {
	const INN = 1.15;
	const FUNN = 2.55;
	const TA = 3.35;
	const krabbeX = munn[0] - 13;
	const lete = { ...munnTil([munn[0] + 1, BUNN - 6], munn, -13), rot: -13 };
	const grip = { ...munnTil([krabbeX, BUNN - 2], munn, -20), rot: -20 };
	const ned = spor([[1.2, 0], [1.7, 1], [TA - 0.25, 1], [TA, 0, "inn"]]);
	const hugg = slutt ? spor([[TA - 0.25, 0], [TA, 0.62, "inn"], [TA + 0.16, 0, "ut"]]) : spor([[TA - 0.25, 0], [TA, 1, "inn"], [TA + 0.15, 1], [4.15, -0.06], [4.4, 0]]);
	return {
		lengde: 5.4,
		figurer: { foran: `${krabbeHtml()}<ellipse class="art-sandsky" cy="${BUNN + 1}" fill="#c9b48a" opacity="0"/>${gnistHtml("currentColor")}${bobleHtml(1, "rap")}` },
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			const u = ned(t);
			mot(p, lete, u);
			mot(p, grip, hugg(t));
			// Leter fram og tilbake med tråden i sanden
			if (t > 1.5 && t < FUNN) p.x += 5 * Math.sin((t - 1.5) * 6) * støt(t, 1.4, FUNN + 0.1);
			if (t > 1.3 && t < TA) {
				p.bølge = 1.6;
				p.takt = 1.6;
				p.mål = [krabbeX, BUNN];
				p.øye = 1 + 0.3 * spor([[FUNN + 0.1, 0], [FUNN + 0.25, 1, "sprett"], [TA, 0.6]])(t);
				p.rygg = 1 + 0.25 * spor([[FUNN, 0], [FUNN + 0.25, 1]])(t);
			}
			if (slutt) {
				// Au: rett bakover med store øyne, rister på hodet og blir stående og se etter krabben
				const au = spor([[TA, 0], [TA + 0.18, 1, "ut"], [TA + 0.6, 1], [4.7, 0]])(t);
				mot(p, { x: 13, y: -5, rot: 7 }, au);
				p.rot += 5 * Math.sin(t * 26) * støt(t, TA + 0.25, TA + 0.95);
				p.sx = 1 - 0.1 * støt(t, TA, TA + 0.35);
				p.sy = 1 / p.sx;
				p.øye += 0.45 * au;
				p.rygg += 0.3 * au;
				p.gap = Math.max(støt(t, TA - 0.2, TA + 0.05) * 0.8, 0.6 * støt(t, TA + 0.02, TA + 0.7));
				p.bryst = PUST.bryst + 34 * au;
				if (t > TA && t < 4.8) p.mål = [krabbeX - 8, BUNN];
				p.blunk = Math.max(støt(t, 4.5, 4.65), støt(t, 4.72, 4.87));
			} else {
				p.gap = Math.max(støt(t, TA - 0.18, TA + 0.1), 0.45 * støt(t, 3.6, 3.8), 0.45 * støt(t, 3.85, 4.05), 0.5 * støt(t, 4.55, 4.8));
				if (t > 3.75 && t < 4.7) p.klump = [spor([[3.75, 38], [4.7, 78, "jevn"]])(t), 2 * støt(t, 3.75, 4.7)];
				p.blunk = støt(t, 4.4, 4.62);
				p.smil = spor([[4.6, 0], [4.8, 1], [5.1, 1], [5.4, 0]])(t);
			}

			// Krabben kommer opp av sanden, vifter med klørne, og blir tatt eller løper sidelengs vekk
			const krabbe = f(".art-krabbe");
			const opp = spor([[FUNN - 0.25, 0], [FUNN + 0.1, 1, "sprett"]])(t);
			const løp = slutt ? Math.max(0, t - TA - 0.35) : 0;
			vis(krabbe, t < FUNN - 0.25 || (!slutt && t > TA) ? 0 : 1 - (løp - 0.5) * 3);
			flytt(krabbe, krabbeX - 26 * løp, BUNN - 2 + 4 * (1 - opp) - (slutt ? 4 * støt(t, TA - 0.12, TA + 0.15) : 0) - Math.abs(Math.sin(løp * 22)), ` scale(${(fx * 1.15).toFixed(2)} ${(fx * 1.15 * Math.max(0.05, opp)).toFixed(2)})`);
			f(".art-klør").setAttribute("transform", `translate(0 ${(-1.4 * Math.abs(Math.sin(t * 9))).toFixed(2)})`);
			const sky = f(".art-sandsky");
			const v = begrens((t - FUNN + 0.25) / 0.9, 0, 1);
			sky.setAttribute("cx", krabbeX);
			sky.setAttribute("rx", (4 + 9 * LETT.ut(v)).toFixed(1));
			sky.setAttribute("ry", (1.6 + 3 * LETT.ut(v)).toFixed(1));
			vis(sky, v <= 0 ? 0 : 0.8 * (1 - v));
			tegnGnist(f(".art-gnist"), (t - TA) / 0.3, krabbeX + 3, BUNN - 6, fx);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), slutt ? 0 : (t - 4.6) / 0.75, bx - 2, by, 2 * fx);
		},
	};
}

/**
 * Plukk (leppefisk): fisken biter skjell av en stein med de sterke tennene.
 * Slutt 0: tre raske bit. Slutt 1: det siste sitter fast, og fisken må dra til den tumler bakover.
 */
function filmPlukk({ munn, fx, slutt }) {
	const [mx, my] = munn;
	const INN = 1.1;
	const BIT = [1.65, 2.3, 2.95];
	const LØSNER = 3.75;
	const skjell = [[mx - 10.5, my - 8], [mx - 8.6, my + 7], [mx - 8.4, my - 0.5]];
	const treff = skjell.map((s) => munnTil([s[0] + 1.5, s[1]], munn));
	return {
		lengde: 5.4,
		figurer: {
			bak: `<g class="art-berg" opacity="0"><path d="M${mx - 34} ${BUNN + 5} C${mx - 36} ${my + 2} ${mx - 31} ${my - 14} ${mx - 20} ${my - 15} C${mx - 12} ${my - 15.5} ${mx - 9.5} ${my - 7} ${mx - 8.6} ${my} C${mx - 8} ${my + 8} ${mx - 7} ${BUNN} ${mx - 5} ${BUNN + 5} Z" fill="#8b9397" stroke="#5f686d" stroke-width=".8"/><path d="M${mx - 29} ${my + 4} q5 -9 10 -11 M${mx - 24} ${my + 14} q5 -4 9 -4" fill="none" stroke="#5f686d" stroke-width=".8" stroke-opacity=".6" stroke-linecap="round"/><path d="M${mx - 25} ${my - 13.6} q5 -4 11 0.6" fill="none" stroke="#7a8c3e" stroke-width="2.6" stroke-linecap="round"/></g>`,
			foran: `${skjell.map(() => `<path class="art-skjell" d="M-1.6 2.6 C-3 0 -1.4 -2.8 1.6 -3 C2.6 -.4 1.4 2.4 -1.6 2.6 Z M-1.2 2 Q.4 .2 1.3 -2.4" fill="#3b4468" stroke="#23293f" stroke-width=".5" opacity="0"/>`).join("")}${gnistHtml("currentColor")}${bobleHtml(1, "rap")}`,
		},
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			vis(f(".art-berg"), innUt(t, 5.4));
			const drar = slutt ? spor([[BIT[2], 0], [BIT[2] + 0.12, 1], [LØSNER, 1], [LØSNER + 0.03, 0]])(t) : 0;
			BIT.forEach((bit, i) => {
				const fast = slutt && i === 2;
				mot(p, treff[i], spor([[bit - 0.3, 0], [bit, 1, "inn"], [fast ? LØSNER : bit + 0.08, 1], [fast ? LØSNER + 0.12 : bit + 0.36, 0, "ut"]])(t));
				p.gap = Math.max(p.gap, støt(t, bit - 0.25, bit + 0.04), fast ? 0 : 0.4 * støt(t, bit + 0.14, bit + 0.3));
				p.sx *= 1 + 0.07 * støt(t, bit - 0.1, bit + 0.2);
			});
			if (t > INN && t < 3.2) p.blikk = [-0.9, 0.1];
			// Drar: kroppen strekkes ut fra munnen, halen pisker og øynene klemmes igjen
			p.sx *= 1 + drar * (0.09 + 0.04 * Math.sin(t * 24));
			p.sy = 1 / p.sx;
			p.x += drar * 5;
			p.gap = Math.max(p.gap, 0.35 * drar);
			if (drar > 0.1) {
				p.bølge = 3.6;
				p.takt = 5;
			}
			const tumle = slutt ? spor([[LØSNER, 0], [LØSNER + 0.25, 1, "ut"], [4.9, 0]])(t) : 0;
			mot(p, { x: 15, y: -3, rot: 16 }, tumle);
			p.øye = 1 + 0.4 * tumle;
			p.hale = 1 + 0.25 * drar + 0.25 * tumle;
			p.rygg = 1 + 0.2 * drar + 0.25 * tumle + 0.15 * støt(t, 1.3, 3.2);
			p.blunk = Math.max(0.75 * drar, støt(t, slutt ? 4.75 : 3.9, slutt ? 4.95 : 4.1));
			p.smil = slutt ? 0 : spor([[3.6, 0], [3.8, 1], [4.7, 1], [5.1, 0]])(t);
			if (!slutt && t > 3.3 && t < 4.2) {
				p.klump = [spor([[3.3, 36], [4.2, 74, "jevn"]])(t), 1.4 * støt(t, 3.3, 4.2)];
				p.bølge = PUST.bølge + 1.4 * støt(t, 3.5, 4.2);
			}

			f.alle(".art-skjell").forEach((el, i) => {
				const [x, y] = skjell[i];
				const fast = slutt && i === 2;
				const løs = Math.max(0, t - (fast ? LØSNER : BIT[i]));
				vis(el, løs && !fast ? 0 : Math.min(innUt(t, 5.4), 1 - (løs - 0.7) * 3));
				// Skjellet som løsner, flyr i en bue over fisken
				flytt(el, x + 34 * løs, Math.min(BUNN + 1, y - 52 * løs + 95 * løs * løs), ` rotate(${(løs * 500).toFixed(0)}) scale(${(fx * 0.95).toFixed(2)})`);
			});
			const sist = slutt && t > 3.3 ? LØSNER : ([...BIT].reverse().find((b) => t >= b) ?? 99);
			const nr = sist === LØSNER ? 2 : Math.max(0, BIT.indexOf(sist));
			tegnGnist(f(".art-gnist"), (t - sist) / 0.3, skjell[nr][0], skjell[nr][1], fx * 0.8);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - 4.3) / 0.9, bx - 2, by, 2 * fx);
		},
	};
}

/**
 * Dyp (røye): fisken glir rolig fram i mørkt vann og snapper små krepsdyr som svever.
 * Slutt 0: ett, og de andre spretter unna. Slutt 1: alle tre, ett etter ett.
 */
function filmDyp({ munn, fx, slutt }) {
	const [mx, my] = munn;
	const INN = 1.6;
	const dyr = [[mx - 12, my - 8], [mx - 14, my + 6], [mx - 11, my - 1]];
	const SNAPP = slutt ? [2.4, 3.0, 3.55] : [2.7];
	const treff = dyr.map((d, i) => ({ ...munnTil(d, munn, [8, -6, 2][i]), rot: [8, -6, 2][i] }));
	return {
		lengde: 5.2,
		figurer: {
			foran: `${dyr.map(() => `<g class="art-dyr" opacity="0"><path d="M-2.4 .4 C-1.4 -1.8 1.6 -1.6 2.6 .2 C1.4 1.6 -1.2 1.6 -2.4 .4 Z" fill="#e58a4a" stroke="#b4572a" stroke-width=".4"/><path d="M-2 0 q-1.6 -2 -3.4 -1.8 M-2 .2 q-1.8 0 -3 1.4 M-.6 1.4 l-.6 1.4 M.6 1.4 l0 1.4 M2.6 .2 l1.8 -1 M2.6 .2 l1.8 .8" fill="none" stroke="#b4572a" stroke-width=".5" stroke-linecap="round"/><circle cx="-1.5" cy="-.3" r=".4" fill="#15171a"/></g>`).join("")}${gnistHtml("currentColor")}${bobleHtml(1, "rap")}`,
		},
		tegn(t, p, f) {
			if (t < INN) {
				svømInn(p, t, INN);
				p.bølge *= 0.7;
				p.takt *= 0.6;
			}
			p.y += 1.6 * Math.sin(t * 1.6) * støt(t, INN, 5.2);
			SNAPP.forEach((s, i) => {
				mot(p, treff[i], spor([[s - 0.3, 0], [s, 1, "inn"], [s + 0.06, 1], [s + 0.42, 0]])(t));
				p.gap = Math.max(p.gap, 0.9 * støt(t, s - 0.2, s + 0.06), 0.35 * støt(t, s + 0.15, s + 0.32));
				p.bølge += 1.6 * støt(t, s - 0.3, s + 0.2);
				p.sx *= 1 + 0.07 * støt(t, s - 0.2, s + 0.15);
			});
			p.sy = 1 / p.sx;
			const siste = SNAPP.at(-1);
			const neste = SNAPP.findIndex((s) => t < s);
			if (t > 1 && neste >= 0) p.mål = dyr[neste];
			p.rygg = 1 + 0.2 * støt(t, 1.4, siste + 0.6);
			p.øye = 1 + 0.2 * støt(t, 1.2, SNAPP[0]);
			p.blunk = støt(t, siste + 0.6, siste + 0.85);
			p.smil = spor([[siste + 0.5, 0], [siste + 0.7, 1], [4.7, 1], [5.1, 0]])(t);

			f.alle(".art-dyr").forEach((el, i) => {
				const tatt = i < SNAPP.length;
				// De som ikke blir tatt, spretter bort i små rykk
				const bort = tatt ? 0 : Math.max(0, t - SNAPP[0]);
				vis(el, tatt && t > SNAPP[i] ? 0 : Math.min((t - 0.4 - i * 0.2) * 2, 1 - (bort - 0.6) * 2));
				const [x, y] = dyr[i];
				const ro = Math.min(1, Math.max(0, SNAPP[i] === undefined ? 1 : SNAPP[i] - t));
				flytt(el, x + 1.6 * ro * Math.sin(t * 1.4 + i * 2) - 26 * LETT.ut(Math.min(1, bort)), y + 2 * ro * Math.sin(t * 2.1 + i) + (i === 1 ? 9 : -9) * bort, ` scale(${fx.toFixed(2)}) rotate(${(12 * Math.sin(t * 5 + i)).toFixed(0)})`);
			});
			const nr = Math.max(0, SNAPP.findLastIndex((s) => t >= s));
			tegnGnist(f(".art-gnist"), (t - SNAPP[nr]) / 0.25, dyr[nr][0], dyr[nr][1], fx * 0.7);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - 4.2) / 0.95, bx - 2, by, 2 * fx);
		},
	};
}

/** Kanten ålen kommer fram fra (x i viewBox): alt til høyre for den er skjult bak steinen. */
export const GJEMT_FRA = 121;

/**
 * Hule (ål): hodet titter fram fra en stein, og så bukter ålen seg ut.
 * Slutt 0: den ser seg rundt og kommer. Slutt 1: den blir skremt av en boble og må ta mot til seg igjen.
 */
function filmHule({ munn, fx, slutt }) {
	const INN_IGJEN = 1.75;
	const ut = slutt ? 2.75 : 1.8;
	const framme = ut + 1.7;
	const x = spor([[0.3, 120], [0.85, 82, "ut"], ...(slutt ? [[INN_IGJEN, 82], [INN_IGJEN + 0.18, 116, "ut"], [2.35, 116], [ut, 88]] : [[ut, 82]]), [framme, -3], [framme + 0.4, 0]]);
	const lengde = framme + 1.3;
	return {
		lengde,
		gjemt: true,
		figurer: {
			foran: `<g class="art-hule" opacity="0"><path d="M99 ${BUNN + 5} C95 40 98 24 105 16 C112 9 128 9 136 18 C143 27 144 42 142 ${BUNN + 5} Z" fill="#7f878a" stroke="#555e63" stroke-width="1"/><path d="M108 22 q7 -7 16 -5 M106 40 q4 -8 10 -9 M126 34 q6 2 8 9" fill="none" stroke="#555e63" stroke-width="1" stroke-opacity=".6" stroke-linecap="round"/><path d="M108 15 q10 -7 22 -1" fill="none" stroke="#7a8c3e" stroke-width="3.4" stroke-linecap="round"/></g>${bobleHtml(1, "skremt")}${bobleHtml(1, "rap")}`,
		},
		tegn(t, p, f) {
			p.x = x(t);
			p.synlig = Math.min(1, t * 6);
			// Bukter seg ut: hele kroppen i store svinger som roer seg når den er framme
			p.bølge = spor([[0, 1.2], [ut, 1.6], [ut + 0.3, 8], [framme - 0.3, 6], [framme + 0.7, PUST.bølge]])(t);
			p.takt = spor([[ut, 1], [ut + 0.3, 2], [framme, 1.4], [framme + 0.6, 1.1]])(t);
			p.y = 3 * spor([[0, 1], [ut, 1], [framme, 0]])(t) + 2.4 * Math.sin((t - ut) * 5) * støt(t, ut, framme);
			p.rot = 4 * Math.sin((t - ut) * 5 + 1) * støt(t, ut, framme);
			p.blikk = [spor([[0.9, -0.6], [1.1, -0.9], [1.35, 0.8], [1.6, -0.8]])(t), -0.3];
			p.øye = 1 + 0.25 * støt(t, 0.7, 1.7);
			p.blunk = Math.max(støt(t, 1.2, 1.36), støt(t, framme + 0.5, framme + 0.7));
			p.smil = spor([[framme + 0.2, 0], [framme + 0.4, 1], [framme + 0.9, 1], [framme + 1.2, 0]])(t);
			vis(f(".art-hule"), Math.min(innUt(t, lengde), t < framme ? 1 : 1 - (t - framme - 0.4) / 0.7));
			// Bobla som skremmer den, stiger opp rett foran snuten og sprekker
			const boble = f(".skremt");
			tegnBoble(boble, slutt ? (t - 0.95) / 0.85 : 0, munn[0] + 72, BUNN - 6, 3 * fx);
			if (slutt && t > 1 && t < INN_IGJEN) p.mål = [munn[0] + 70, 30];
			if (slutt) p.øye += 0.5 * støt(t, INN_IGJEN - 0.15, INN_IGJEN + 0.35) + 0.25 * støt(t, 2.35, ut + 0.3);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - framme - 0.2) / 0.9, bx - 2, by, 2 * fx);
		},
	};
}

/**
 * Grav: flyndra daler ned som et blad, lander mykt, rister seg ned i sanden og ser seg rundt.
 * Slutt 1: den graver seg helt ned, så bare øynene titter opp, og rister sanden av seg igjen.
 */
function filmGrav({ munn, slutt }) {
	const lengde = slutt ? 5.6 : 4.4;
	const dekket = slutt ? spor([[2.1, 0], [2.8, 1], [4.4, 1], [4.75, 0, "ut"]]) : () => 0;
	const dx = munn[0];
	const LAND = 1.5;
	const sky = (x) => `<ellipse class="art-sandsky" cx="${x}" cy="41" rx="6" ry="3" fill="#c9b48a" opacity="0"/>`;
	const korn = [[22, 40], [36, 43], [50, 44], [64, 44], [78, 43], [92, 40], [30, 9], [56, 5], [82, 8]];
	return {
		lengde,
		påBunnen: true,
		figurer: {
			bak: [14, 96].map(sky).join(""),
			foran: `<g class="art-sanddekke" opacity="0"><path d="M${dx - 18} 50 C${dx - 2} 47 ${dx + 6} 39 ${dx + 16} 31 C${dx + 28} 22 ${dx + 46} 19 ${dx + 60} 20 C${dx + 82} 22 ${dx + 96} 40 ${dx + 118} 50 Q${dx + 50} 54 ${dx - 18} 50 Z" fill="#dcc898" stroke="#b39c66" stroke-width=".7"/><path d="M${dx + 30} 30 h3 M${dx + 46} 25 h2 M${dx + 62} 31 h4 M${dx + 78} 36 h2 M${dx + 22} 42 h4 M${dx + 44} 40 h3 M${dx + 92} 45 h4 M${dx + 66} 45 h2" stroke="#b39c66" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".7"/></g>${[34, 76].map(sky).join("")}<g class="art-korn" fill="#b89f70">${korn.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.2 + (i % 3) * 0.5}" opacity="0"/>`).join("")}</g>`,
		},
		tegn(t, p, f) {
			const ned = begrens(t / LAND, 0, 1);
			const sving = (1 - ned) * Math.sin(t * 5.2);
			p.synlig = Math.min(1, t * 5);
			p.x = 26 * (1 - LETT.ut(ned)) + 7 * sving;
			p.y = -20 * (1 - LETT.innut(ned));
			p.rot = -9 * sving;
			p.bølge = 0.35 + 1.6 * (1 - ned) + 2.2 * støt(t, 2.0, 2.9);
			p.takt = t > 1.9 && t < 3 ? 5.5 : 1.6;
			// Landingen: klemmes flat og spretter tilbake
			p.sy = 1 - 0.14 * støt(t, LAND - 0.05, LAND + 0.3) + 0.04 * støt(t, LAND + 0.3, LAND + 0.6);
			p.sx = 1 / p.sy;
			p.x += t > 2 && t < 2.9 ? Math.sin(t * 40) * 0.6 : 0;
			p.blikk = [spor([[3.0, 0], [3.3, -1], [3.7, 1], [4.1, 0]])(t), 0];
			p.øye = 1 + 0.35 * støt(t, 2.95, 4.1);
			p.blunk = slutt ? Math.max(støt(t, 3.45, 3.6), støt(t, 5.1, 5.3)) : støt(t, 4.1, 4.35);
			const d = dekket(t);
			if (slutt) {
				// Rister sanden av seg
				p.x += Math.sin(t * 40) * 0.8 * støt(t, 4.35, 4.95);
				p.bølge += 2.4 * støt(t, 4.3, 5.0);
				p.smil = spor([[4.8, 0], [5.0, 1], [5.3, 1], [5.6, 0]])(t);
			}
			// Trykker seg flat ned i sanden
			p.sy *= 1 - 0.35 * d;
			p.y += 8 * d;
			const dekke = f(".art-sanddekke");
			vis(dekke, d * 1.6);
			dekke.setAttribute("transform", `translate(0 ${(50 * (1 - d)).toFixed(2)}) scale(1 ${Math.max(0.01, d).toFixed(3)})`);

			f.alle(".art-sandsky").forEach((el, i) => {
				const start = slutt && t > 4.3 ? 4.35 : LAND + (i > 1 ? 0.55 : 0);
				const u = begrens((t - start) / 1.2, 0, 1);
				el.setAttribute("opacity", (u <= 0 ? 0 : 0.75 * (1 - u)).toFixed(2));
				el.setAttribute("rx", (5 + 11 * LETT.ut(u)).toFixed(1));
				el.setAttribute("ry", (2.5 + 5 * LETT.ut(u)).toFixed(1));
				el.setAttribute("transform", `translate(${((i % 2 ? 1 : -1) * 6 * LETT.ut(u)).toFixed(1)} ${(-4 * u).toFixed(1)})`);
			});
			[...f(".art-korn").children].forEach((el, i) => {
				const start = (slutt && t > 4.3 ? 4.35 : 2.0) + (i % 4) * (slutt && t > 4.3 ? 0.08 : 0.18);
				const u = begrens((t - start) / 0.7, 0, 1);
				const oppe = korn[i][1] < 24 ? -1 : 1;
				el.setAttribute("opacity", (u <= 0 || u >= 1 ? 0 : 0.9).toFixed(1));
				el.setAttribute("transform", `translate(${((i % 2 ? 3 : -3) * u).toFixed(1)} ${(oppe * (-18 * u + 22 * u * u)).toFixed(1)})`);
			});
		},
	};
}

/** Runden, sett litt ovenfra: når den går, hvor langt ut til sidene, og hvor mye høyere og mindre fisken er bakerst. */
const RUNDE = { fra: 1.35, til: 4.3, bredde: 30, opp: 9, mindre: 0.28 };
/** Så smal er fisken når den snur og vender mot oss eller bort fra oss. */
const SMALEST = 0.24;
const vinkelIRunden = spor([[RUNDE.fra, 0], [RUNDE.til, 2 * Math.PI, "innut"]]);

/** Fisken svømmer en runde: ut til venstre, snur, tilbake lenger bak, snur igjen og hjem på plassen sin. */
function svømRunde(p, t) {
	if (t <= RUNDE.fra || t >= RUNDE.til) return;
	const v = vinkelIRunden(t);
	const bak = (1 - Math.cos(v)) / 2;
	const størrelse = 1 - RUNDE.mindre * bak;
	const snur = Math.abs(Math.sin(v)) ** 3;
	p.x = -RUNDE.bredde * Math.sin(v);
	p.y = -RUNDE.opp * bak;
	p.sx = størrelse * Math.sign(Math.cos(v)) * Math.max(SMALEST, Math.abs(Math.cos(v)) ** 0.6);
	p.sy = størrelse;
	p.bøy = 4 * snur;
	p.bølge = PUST.bølge + 1.8 * støt(t, RUNDE.fra, RUNDE.til);
	p.takt = 2.4;
	p.bryst = PUST.bryst + 20 * snur;
}

/** Rundtur: fisken svømmer inn, tar en runde og smiler. Kan dukke opp hos alle artene (eieren 2026-12-28). */
function filmRundtur({ munn, fx }) {
	const INN = 1.25;
	return {
		lengde: 5.4,
		figurer: { foran: bobleHtml(1, "rap") },
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			svømRunde(p, t);
			if (t < RUNDE.til) p.blikk = [-0.7, -0.2];
			p.blunk = støt(t, 4.55, 4.8);
			p.smil = spor([[4.2, 0], [4.45, 1], [4.95, 1], [5.3, 0]])(t);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - 4.4) / 0.9, bx - 2, by, 2 * fx);
		},
	};
}

/**
 * Svøm: fisken kommer i stim. To til av samme art glir forbi bak og videre, den nærmeste blir igjen.
 * Slutt 0: den svømmer en runde: snur, svømmer tilbake lenger bak og snur igjen (eieren 2026-12-28:
 * ikke spinning). Slutt 1: den spurter etter stimen, ombestemmer seg og glir tilbake.
 */
function filmSvøm({ mal, slutt }) {
	const INN = 1.25;
	const følge = [
		{ skala: 0.62, y: -9, start: 0.0, fart: 68 },
		{ skala: 0.5, y: 13, start: 0.45, fart: 60 },
	];
	return {
		lengde: slutt ? 4.2 : 5.2,
		figurer: { bak: følge.map(() => `<use class="art-følge" href="#${mal}" opacity="0"/>`).join("") },
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			if (slutt) {
				const spurt = spor([[1.45, 0], [1.7, -0.25], [2.15, 1, "inn"], [2.45, 1.05, "ut"], [3.5, 0]])(t);
				mot(p, { x: -26, y: -3 }, spurt);
				p.rot += 7 * støt(t, 1.8, 2.4) - 5 * støt(t, 2.4, 3.3);
				p.sx = 1 - 0.08 * støt(t, 1.5, 1.85) + 0.12 * støt(t, 1.8, 2.3) - 0.07 * støt(t, 2.3, 2.7);
				p.bryst = PUST.bryst + 40 * støt(t, 2.2, 3.2);
				p.hale = 1 + 0.25 * støt(t, 2.2, 2.9);
				p.øye = 1 + 0.25 * støt(t, 2.2, 3.0);
				if (t > 1.5 && t < 3.4) {
					p.bølge = PUST.bølge + 2.8 * støt(t, 1.6, 2.5);
					p.takt = t < 2.4 ? 5 : 1.6;
				}
			}
			p.sy = 1 / p.sx;
			if (!slutt) svømRunde(p, t);
			const glad = slutt ? 0.8 : 1.8;
			p.smil = spor([[2.4 + glad, 0], [2.6 + glad, 1], [3.1 + glad, 1], [3.4 + glad, 0]])(t);
			if (t < (slutt ? 2.8 : RUNDE.til)) p.blikk = [-0.8, -0.3];
			p.blunk = støt(t, 2.75 + glad, 3.0 + glad);
			f.alle(".art-følge").forEach((el, i) => {
				const { skala, y, start, fart } = følge[i];
				const tid = t - start;
				const x = 78 - fart * tid;
				el.setAttribute("opacity", (tid <= 0 ? 0 : 0.42 * Math.min(1, tid * 5) * begrens((x + 150) / 40, 0, 1)).toFixed(2));
				el.setAttribute("transform", `translate(${(MIDT.x + x).toFixed(1)} ${(MIDT.y + y + Math.sin(tid * 7 + i) * 1.2).toFixed(1)}) rotate(${(Math.sin(tid * 14 + i) * 3).toFixed(1)}) scale(${skala}) translate(${-MIDT.x} ${-MIDT.y})`);
			});
		},
	};
}

/** Håv: fisken svømmer inn i håven (flyttingen står i style.css) og spreller når den løftes. */
function filmHåv() {
	return {
		lengde: 2.8,
		figurer: {},
		tegn(t, p) {
			p.bølge = spor([[0, 3.4], [0.9, 2.2], [1.3, 0.8], [1.5, 3.8, "ut"], [2.6, 2.4]])(t);
			p.takt = spor([[0, 3.6], [1.2, 1.4], [1.5, 6, "ut"], [2.6, 4]])(t);
			p.bryst = PUST.bryst + 30 * støt(t, 1.4, 2.2);
			p.bøy = 3 * støt(t, 1.5, 2.0) - 3 * støt(t, 2.0, 2.5);
			p.gap = 0.7 * støt(t, 1.5, 2.6);
			p.øye = 1 + 0.3 * støt(t, 1.3, 2.4);
			p.blikk = t > 1.3 ? [0.3, -0.9] : [-0.8, 0];
		},
	};
}

export const FILMER = { flue: filmFlue, hopp: filmHopp, lur: filmLur, rot: filmRot, bunn: filmBunn, plukk: filmPlukk, dyp: filmDyp, hule: filmHule, grav: filmGrav, svøm: filmSvøm, håv: filmHåv };

/** Slutten som er en rundtur i stedet for artens egen film. */
const RUNDTUR = 2;
/** Filmene som ikke får rundturen: stimen har den alt, og i håven er fisken fanget. */
const UTEN_RUNDTUR = new Set(["svøm", "håv"]);

/** Hvilken slutt som spilles nå: tilfeldig, men aldri den samme to ganger på rad. tall: 0..1 fra Math.random. */
export function velgSlutt(film, forrige = null, tall = Math.random()) {
	const valg = [0, 1, RUNDTUR].filter((s) => s !== forrige && !(s === RUNDTUR && UTEN_RUNDTUR.has(film)));
	return valg[Math.floor(tall * valg.length)];
}

/** Filmen til en art med slutten scene.slutt: artens egen (0 eller 1) eller rundturen. */
export function lagFilm(film, scene) {
	const egen = (FILMER[film] ?? FILMER.svøm)({ ...scene, slutt: scene.slutt === RUNDTUR ? 0 : scene.slutt });
	if (scene.slutt !== RUNDTUR) return egen;
	// Hvilen etterpå skal være artens egen, så flyndra blir liggende på bunnen
	return { ...filmRundtur(scene), påBunnen: egen.påBunnen, rundtur: true };
}
