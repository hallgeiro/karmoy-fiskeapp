// Tegnefilmene til fiskeartene: hver art spiller en liten film når artslista vises (infoboksen,
// sjøfiskeplassene og håven), og puster rolig videre etterpå. arter.js lager «riggen» (tegningen delt
// i ledd, med brystfinne, øyne og gap som egne deler); her står bevegelsen.
//
// Slik er en film bygd opp:
//   - En film er en funksjon av tiden (sekunder siden start) som fyller ut en «stilling»: hvor fisken
//     er, hvor mye kroppen bølger, hvor den ser, om gapet er åpent. Samme tid gir alltid samme
//     stilling, så filmene kan testes uten nettleser (test/artfilm.spec.mjs).
//   - Småfigurene rundt (flue, bobler, plask, vannflate) er egne SVG-figurer filmen flytter på.
//   - Én felles løkke (requestAnimationFrame) tegner alle fiskene som er på siden og synlige.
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
const støt = (t, start, slutt) => (t <= start || t >= slutt ? 0 : Math.sin((Math.PI * (t - start)) / (slutt - start)));

const begrens = (v, min, maks) => Math.min(maks, Math.max(min, v));

// ---------- Stilling ----------

/** Midten av fisken i viewBox: den roterer og strekkes rundt dette punktet. */
const MIDT = { x: 60, y: 25 };
const VANNFARGE = "#4a90c2";
/** Boblene er en anelse mørkere blå enn vannet ellers, så de synes tydelig (eieren 2026-12-18). */
const BOBLEFARGE = "#2f75ad";

/**
 * Stillingen i ro. En film endrer bare det den trenger.
 * x, y: forskyvning fra plassen i lista. rot: grader, positiv = snuten opp. sx, sy: strekk og klem.
 * bølge: utslaget i svømmebølgen ved halen. takt: haleslag per sekund. bøy: hele kroppen i en bue,
 * positiv = hode og hale ned (som over toppen av et hopp). klump: [x, styrke], en kul som vandrer
 * langs kroppen (noe fisken har svelget). rygg: hvor høyt ryggfinnen er reist (1 = som tegnet).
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
const RO_BOBLE = { hver: 7, spredning: 2.5, tid: 1.9, mellom: 0.6 };

// ---------- Småfigurer ----------

/** En boble som stiger fra (x, y): u = 0..1 gjennom boblens liv. Usynlig utenfor. */
function tegnBoble(el, u, x, y, r, frø = 0) {
	if (u <= 0 || u >= 1) return el.setAttribute("opacity", 0);
	const opp = LETT.ut(u) * 9 + u * 17;
	el.setAttribute("cx", (x - 2 * u + Math.sin(u * 10 + frø * 7) * 1.4 * u).toFixed(2));
	el.setAttribute("cy", (y - opp).toFixed(2));
	// Sprekker helt til slutt: blåses litt opp og blir borte
	el.setAttribute("r", (r * (0.6 + 0.5 * u + (u > 0.93 ? (u - 0.93) * 6 : 0))).toFixed(2));
	el.setAttribute("opacity", (Math.min(1, u * 8) * (u > 0.93 ? (1 - u) / 0.07 : 1) * 0.9).toFixed(2));
}

const bobleHtml = (antall, klasse = "") =>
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

// ---------- Filmene ----------
// Hver film: { lengde, figurer: { bak, foran } (SVG-tekst), tegn(t, p, f) } der p er stillingen
// filmen fyller ut, og f(velger) finner filmens egne figurer. scene = { munn, fx } der fx er
// størrelsen på småfigurene (større for små fisker, så flua er like stor på skjermen).

/** Flue: en flue danser ned foran fisken, som følger den med blikket, tar sats, snapper og tygger. */
function filmFlue({ munn, fx }) {
	const [mx, my] = munn;
	const INN = 1.15;
	const SNAPP = 3.0;
	const fra = [mx - 34, my - 34];
	const til = [mx - 9, my - 12];
	/** Der flua er: en sløyfete vei ned, så blir den hengende og sitre foran snuten. */
	const flue = (t) => {
		const u = LETT.innut(begrens((t - 0.5) / 1.9, 0, 1));
		const løs = 1 - u;
		return [fra[0] + (til[0] - fra[0]) * u + Math.sin(u * 15) * 8 * løs + Math.sin(t * 19) * 0.7, fra[1] + (til[1] - fra[1]) * u + Math.cos(u * 12) * 5 * løs + Math.cos(t * 15) * 0.7];
	};
	const sats = spor([[2.5, 0], [2.84, 1], [SNAPP, 0, "inn"]]);
	// Utfallet er regnet ut slik at munnen treffer flua: vridd 10° opp og flyttet fram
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
			if (t > 1.0 && t < SNAPP) p.mål = [fx0, fy0];
			const s = sats(t);
			const u = utfall(t);
			p.x += 3.5 * s - 9.9 * u;
			p.y += 0.6 * s - 2.3 * u;
			p.rot += -3 * s + 10 * u;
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
			// Flua glir ned: en liten kul vandrer bakover, og fisken gjør et fornøyd vrikk med et smil
			if (t > 3.3 && t < 4.0) p.klump = [spor([[3.3, 30], [4.0, 78, "jevn"]])(t), 0.1 * støt(t, 3.3, 4.0)];
			p.smil = spor([[3.7, 0], [3.95, 1], [4.6, 1], [5.0, 0]])(t);
			p.rot += 3 * støt(t, 4.0, 4.25) - 3 * støt(t, 4.25, 4.5);
			if (t > 3.9 && t < 4.7) p.bølge = PUST.bølge + 1.6 * støt(t, 3.9, 4.7);
			p.gap = Math.max(støt(t, 2.86, 3.07), 0.45 * støt(t, 3.3, 3.5), 0.45 * støt(t, 3.55, 3.75), 0.5 * støt(t, 4.15, 4.4));
			p.blunk = Math.max(støt(t, 3.85, 4.15), 0.55 * støt(t, 4.15, 4.7));
			if (t >= SNAPP && t < 3.9) p.blikk = [-0.5, 0.2];

			const fig = f(".art-flue");
			const synlig = t < SNAPP ? Math.min(1, (t - 0.4) * 4) : 0;
			fig.setAttribute("opacity", Math.max(0, synlig).toFixed(2));
			fig.setAttribute("transform", `translate(${fx0.toFixed(2)} ${fy0.toFixed(2)}) scale(${(fx * 1.25).toFixed(2)})`);
			f(".art-vinger").setAttribute("transform", `scale(1 ${(0.35 + 0.65 * Math.abs(Math.sin(t * 34))).toFixed(2)})`);
			tegnGnist(f(".art-gnist"), (t - SNAPP) / 0.3, til[0], til[1], fx);
			const [bx, by] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - 4.25) / 0.9, bx - 2, by, 2.2 * fx);
		},
	};
}

/** Vannflata i hoppet (y i viewBox), og hvor høyt over den laksen når. */
const HOPP = { flate: 9, høyde: 15, ut: 0.8, ned: 1.55, utX: 40, nedX: 2 };

/** Hopp: fisken kommer i fart under vann, bryter flata, går i en bue gjennom lufta og stuper ned igjen. */
function filmHopp({ fx }) {
	const { flate, høyde, ut, ned, utX, nedX } = HOPP;
	const oppe = flate - MIDT.y;
	const x = spor([[0.2, 62], [ut, utX, "inn"], [ned, nedX, "jevn"], [1.95, -5, "ut"], [2.7, 0]]);
	const underVann = spor([[0.2, 8], [ut, oppe, "inn"], [ned, oppe], [1.95, 5, "ut"], [2.7, 0]]);
	const rot = spor([[0.2, 30], [ut, 56, "inn"], [ned, -56, "jevn"], [1.8, -34, "jevn"], [2.25, 7], [2.7, 0]]);
	const flateSynlig = spor([[0, 0], [0.3, 0.85, "jevn"], [2.5, 0.85], [3.2, 0, "jevn"]]);
	const bølger = Array.from({ length: 13 }, (_, i) => `q6 ${i % 2 ? 2.4 : -2.4} 12 0`).join(" ");
	return {
		lengde: 3.6,
		figurer: {
			bak: `<path class="art-flate" d="M-36 ${flate} ${bølger}" fill="none" stroke="${VANNFARGE}" stroke-width="1.5" stroke-linecap="round" opacity="0"/>`,
			foran: `${plaskHtml()}${plaskHtml()}${bobleHtml(4, "spor")}`,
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
			p.smil = spor([[2.6, 0], [2.85, 1], [3.3, 1], [3.6, 0]])(t);
			p.blunk = støt(t, 2.75, 3.0);

			const flateEl = f(".art-flate");
			flateEl.setAttribute("opacity", flateSynlig(t).toFixed(2));
			flateEl.setAttribute("transform", `translate(${((t * 9) % 24).toFixed(2)} 0)`);
			const [plaskUt, plaskNed] = f.alle(".art-plask");
			tegnPlask(plaskUt, t - ut, MIDT.x + utX - 6, flate, 0.85);
			tegnPlask(plaskNed, t - ned, MIDT.x + nedX - 6, flate, 1);
			// Bobler etter stupet, sluppet én etter én langs veien ned
			f.alle(".spor").forEach((boble, i) => {
				const start = ned + 0.1 + i * 0.1;
				tegnBoble(boble, (t - start) / 0.9, MIDT.x + nedX - 22 + i * 7, flate + 16 + (i % 2) * 5, (2.4 - i * 0.3) * fx, i);
			});
		},
	};
}

/** Lur: gjedda glir inn og står stille. En småfisk kommer forbi, gjedda sikter, slår til og svelger. */
function filmLur({ munn, fx }) {
	const [mx, my] = munn;
	const INN = 1.3;
	const HUGG = 2.62;
	/** Gjedda stopper et stykke til høyre for plassen sin mens den lurer, så byttet får plass foran. */
	const LURER = 13;
	const byttetX = spor([[1.0, mx - 32], [2.3, mx + LURER - 12, "ut"]]);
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
			const bx = byttetX(t) + skjelv;
			const by = my - 3 + Math.sin(t * 9) * (t < 2.3 ? 0.9 : 0.2);
			if (t > 1.1 && t < HUGG) p.mål = [bx, by];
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
			p.gap = Math.max(støt(t, HUGG - 0.02, HUGG + 0.22), 0.4 * støt(t, 3.2, 3.42), 0.4 * støt(t, 3.5, 3.72), 0.5 * støt(t, 4.25, 4.5));
			// Svelget: byttet vandrer som en kul bakover i kroppen
			if (t > 2.95 && t < 4.0) p.klump = [spor([[2.95, 36], [4.0, 92, "jevn"]])(t), 0.22 * støt(t, 2.9, 4.05)];
			p.blunk = Math.max(støt(t, 4.0, 4.25), 0.5 * støt(t, 4.5, 5.0));
			p.smil = spor([[4.3, 0], [4.55, 1], [4.9, 1], [5.2, 0]])(t);

			const bytte = f(".art-bytte");
			bytte.setAttribute("opacity", t < 1.0 || t > HUGG + 0.06 ? 0 : Math.min(1, (t - 1.0) * 5).toFixed(2));
			bytte.setAttribute("transform", `translate(${bx.toFixed(2)} ${by.toFixed(2)}) scale(${fx}) rotate(${(Math.sin(t * 9) * 5).toFixed(1)})`);
			f(".art-bytte-øye").setAttribute("r", t > 2.3 ? 1.5 : 0.9);
			const fart = f(".art-fart");
			fart.setAttribute("opacity", (0.8 * støt(t, HUGG, HUGG + 0.35)).toFixed(2));
			fart.setAttribute("transform", `translate(${(116 + p.x + 8).toFixed(1)} ${MIDT.y})`);
			f.alle(".puff").forEach((boble, i) => tegnBoble(boble, (t - HUGG - 0.08 - i * 0.07) / 0.8, mx - 4 + i * 5, my - 2 - i, (1.6 + i * 0.4) * fx, i));
			const [rx, ry] = munnI(p, munn);
			tegnBoble(f(".rap"), (t - 4.35) / 0.85, rx - 2, ry, 2.4 * fx);
		},
	};
}

/** Bobler: fisken svømmer inn, former munnen og slipper tre bobler den ser etter. Den siste sprekker. */
function filmBobler({ munn, fx }) {
	const INN = 1.15;
	const SLIPP = [1.7, 2.2, 2.7];
	const BOBLE_TID = 1.5;
	return {
		lengde: 5,
		figurer: { foran: `${bobleHtml(3, "blås")}${gnistHtml(BOBLEFARGE)}` },
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			// Snuten litt ned og opp igjen for hver boble, som et lite nikk
			const nikk = SLIPP.reduce((sum, s) => sum + støt(t, s - 0.25, s + 0.2), 0);
			p.rot += 3.5 * nikk;
			// Fisken trekker pusten og blir rund, og klemmes sammen idet bobla slippes
			const pust = SLIPP.reduce((sum, s) => sum + støt(t, s - 0.45, s - 0.05) - 0.6 * støt(t, s - 0.05, s + 0.25), 0);
			p.sy *= 1 + 0.12 * pust;
			p.sx = 1 / p.sy;
			p.rygg = 1 + 0.25 * pust;
			p.bryst = PUST.bryst + 30 * Math.max(0, pust);
			p.gap = Math.max(...SLIPP.map((s) => 0.75 * støt(t, s - 0.22, s + 0.16)));
			const [mx, my] = munnI(p, munn);
			let sist = null;
			f.alle(".blås").forEach((boble, i) => {
				const u = (t - SLIPP[i]) / BOBLE_TID;
				tegnBoble(boble, u, mx - 2, my - 1, (2.4 + i * 0.7) * fx, i);
				if (u > 0 && u < 1) sist = [Number(boble.getAttribute("cx")), Number(boble.getAttribute("cy"))];
			});
			if (sist) p.mål = sist;
			const sprekk = SLIPP[2] + BOBLE_TID * 0.96;
			tegnGnist(f(".art-gnist"), (t - sprekk) / 0.3, mx - 5, my - 27, fx * 0.8);
			// Bobla sprekker: fisken skvetter (store øyne, finnene rett ut) og rister det av seg
			const skvett = støt(t, sprekk, sprekk + 0.45);
			p.øye = 1 + 0.4 * skvett;
			p.rygg += 0.35 * skvett;
			p.hale = 1 + 0.3 * skvett;
			p.x += 2.5 * skvett;
			p.bøy = -2 * skvett;
			p.blunk = støt(t, sprekk + 0.5, sprekk + 0.75);
		},
	};
}

/** Grav: flyndra daler ned som et blad, lander mykt, rister seg ned i sanden og ser seg rundt. */
function filmGrav() {
	const LAND = 1.5;
	const sky = (x) => `<ellipse class="art-sandsky" cx="${x}" cy="41" rx="6" ry="3" fill="#c9b48a" opacity="0"/>`;
	const korn = [[22, 40], [36, 43], [50, 44], [64, 44], [78, 43], [92, 40], [30, 9], [56, 5], [82, 8]];
	return {
		lengde: 4.4,
		påBunnen: true,
		figurer: {
			bak: [14, 96].map(sky).join(""),
			foran: `${[34, 76].map(sky).join("")}<g class="art-korn" fill="#b89f70">${korn.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.2 + (i % 3) * 0.5}" opacity="0"/>`).join("")}</g>`,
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
			p.blunk = støt(t, 4.1, 4.35);

			f.alle(".art-sandsky").forEach((el, i) => {
				const u = begrens((t - LAND - (i > 1 ? 0.55 : 0)) / 1.2, 0, 1);
				el.setAttribute("opacity", (u <= 0 ? 0 : 0.75 * (1 - u)).toFixed(2));
				el.setAttribute("rx", (5 + 11 * LETT.ut(u)).toFixed(1));
				el.setAttribute("ry", (2.5 + 5 * LETT.ut(u)).toFixed(1));
				el.setAttribute("transform", `translate(${((i % 2 ? 1 : -1) * 6 * LETT.ut(u)).toFixed(1)} ${(-4 * u).toFixed(1)})`);
			});
			[...f(".art-korn").children].forEach((el, i) => {
				const start = 2.0 + (i % 4) * 0.18;
				const u = begrens((t - start) / 0.7, 0, 1);
				const oppe = korn[i][1] < 24 ? -1 : 1;
				el.setAttribute("opacity", (u <= 0 || u >= 1 ? 0 : 0.9).toFixed(1));
				el.setAttribute("transform", `translate(${((i % 2 ? 3 : -3) * u).toFixed(1)} ${(oppe * (-18 * u + 22 * u * u)).toFixed(1)})`);
			});
		},
	};
}

/** Svøm: fisken kommer i stim. To til av samme art glir forbi bak og videre, den nærmeste blir igjen. */
function filmSvøm({ mal }) {
	const INN = 1.25;
	const følge = [
		{ skala: 0.62, y: -9, start: 0.0, fart: 68 },
		{ skala: 0.5, y: 13, start: 0.45, fart: 60 },
	];
	return {
		lengde: 3.4,
		figurer: { bak: følge.map(() => `<use class="art-følge" href="#${mal}" opacity="0"/>`).join("") },
		tegn(t, p, f) {
			if (t < INN) svømInn(p, t, INN);
			// Framme: en glad saltomortale. Fisken tar sats, slår en sløyfe bakover og lander på plassen sin
			const rundt = spor([[1.5, 0], [1.75, -0.04], [2.45, 1, "innut"]])(t);
			if (t > 1.5 && t < 2.45) {
				p.rot = 360 * rundt;
				p.x += 7 * Math.sin(2 * Math.PI * rundt);
				p.y += -8 * (1 - Math.cos(2 * Math.PI * rundt)) / 2;
				p.bøy = -4 * støt(t, 1.6, 2.45);
				p.bølge = PUST.bølge + 2 * støt(t, 1.5, 2.45);
				p.takt = 3.4;
				p.rygg = 1 + 0.3 * støt(t, 1.5, 2.45);
			}
			p.sx *= 1 - 0.07 * støt(t, 2.45, 2.75);
			p.sy = 1 / p.sx;
			p.smil = spor([[2.4, 0], [2.6, 1], [3.1, 1], [3.4, 0]])(t);
			if (t < 1.5) p.blikk = [-0.8, -0.3];
			p.blunk = støt(t, 2.75, 3.0);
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

export const FILMER = { flue: filmFlue, hopp: filmHopp, lur: filmLur, bobler: filmBobler, grav: filmGrav, svøm: filmSvøm, håv: filmHåv };

// ---------- Fra stilling til tegning ----------

/** Bølgelengden i svømmebølgen (viewBox-enheter): omtrent én bølge langs kroppen. */
const BØLGELENGDE = 105;
const BAKERST = 120;
/** Hvor langt pupillen kan flytte seg, som andel av øyets radius. */
const BLIKK_VIDDE = 0.36;

/**
 * Hvor mye kroppen er forskjøvet opp eller ned i punktet x: ingenting ved hodet, mest ved halen,
 * og bølgen vandrer bakover. fase er hvor langt bølgen er kommet (radianer).
 */
export function bølgeI(x, bølge, fase, fra) {
	if (x <= fra) return 0;
	const andel = Math.min(1.15, (x - fra) / (BAKERST - fra));
	return bølge * andel ** 1.5 * Math.sin(fase - (2 * Math.PI * x) / BØLGELENGDE);
}

/** Hvor bred kulen fra noe fisken har svelget er (viewBox-enheter). */
const KLUMP_BREDDE = 11;

/** Sett stillingen p på riggen til én fisk. */
function tegnStilling(a, p) {
	const { deler } = a;
	a.svg.style.opacity = p.synlig >= 1 ? "" : p.synlig.toFixed(2);
	deler.fisk.setAttribute("transform", `translate(${(p.x + MIDT.x).toFixed(2)} ${(p.y + MIDT.y).toFixed(2)}) rotate(${p.rot.toFixed(2)}) scale(${p.sx.toFixed(3)} ${p.sy.toFixed(3)}) translate(${-MIDT.x} ${-MIDT.y})`);
	// Svømmebølgen pluss buen i hele kroppen: hvor langt kroppen er skjøvet opp eller ned i x
	const forskyv = (x) => bølgeI(x, p.bølge, a.fase, a.bølgeFra) + p.bøy * ((x - MIDT.x) / MIDT.x) ** 2;
	// Hvert ledd skyves og skråstilles så kantene møter naboleddet: en sammenhengende, bølgende kropp
	let y0 = forskyv(deler.ledd[0].x0);
	for (const ledd of deler.ledd) {
		const y1 = forskyv(ledd.x1);
		ledd.y0 = y0;
		ledd.skrå = (y1 - y0) / (ledd.x1 - ledd.x0);
		const midt = (ledd.x0 + ledd.x1) / 2;
		const tykk = p.klump && midt > a.bølgeFra ? 1 + p.klump[1] * Math.exp(-(((midt - p.klump[0]) / KLUMP_BREDDE) ** 2)) : 1;
		ledd.el.setAttribute("transform", `matrix(1 ${ledd.skrå.toFixed(4)} 0 ${tykk.toFixed(3)} 0 ${(y0 - ledd.skrå * ledd.x0 + MIDT.y * (1 - tykk)).toFixed(3)})`);
		y0 = y1;
	}
	/** Delene som ligger oppå leddene (øye, brystfinne, gap) følger leddet de sitter på. */
	const følg = (x) => {
		const ledd = deler.ledd.find((l) => x < l.x1) ?? deler.ledd.at(-1);
		return `translate(0 ${(ledd.y0 + ledd.skrå * (x - ledd.x0)).toFixed(2)})`;
	};
	for (const finne of deler.rygg) finne.el.setAttribute("transform", `translate(0 ${finne.y}) scale(1 ${p.rygg.toFixed(3)}) translate(0 ${-finne.y})`);
	for (const finne of deler.hale) finne.el.setAttribute("transform", `translate(${finne.x} ${finne.y}) scale(${(1 + (p.hale - 1) * 0.3).toFixed(3)} ${p.hale.toFixed(3)}) translate(${-finne.x} ${-finne.y})`);
	if (deler.bryst) deler.bryst.el.setAttribute("transform", `${følg(deler.bryst.x)} rotate(${p.bryst.toFixed(1)} ${deler.bryst.x} ${deler.bryst.y})`);
	for (const øye of deler.øyne) {
		let [bx, by] = p.blikk;
		if (p.mål) {
			const dx = p.mål[0] - (øye.x + p.x);
			const dy = p.mål[1] - (øye.y + p.y);
			const lengde = Math.hypot(dx, dy) || 1;
			[bx, by] = [dx / lengde, dy / lengde];
		}
		øye.pupill.setAttribute("transform", `translate(${(bx * øye.r * BLIKK_VIDDE).toFixed(2)} ${(by * øye.r * BLIKK_VIDDE).toFixed(2)})`);
		øye.el.setAttribute("transform", `${følg(øye.x)} translate(${øye.x} ${øye.y}) scale(${p.øye.toFixed(2)} ${(p.øye * (1 - 0.88 * p.blunk)).toFixed(2)}) translate(${-øye.x} ${-øye.y})`);
	}
	if (deler.gap) {
		deler.gap.el.setAttribute("opacity", p.gap > 0.02 ? 1 : 0);
		deler.gap.el.setAttribute("transform", `${følg(deler.gap.x)} translate(${deler.gap.x} ${deler.gap.y}) scale(${(0.5 + 0.5 * p.gap).toFixed(2)} ${p.gap.toFixed(2)}) translate(${-deler.gap.x} ${-deler.gap.y})`);
		deler.smil.setAttribute("opacity", p.smil.toFixed(2));
		deler.smil.setAttribute("transform", følg(deler.gap.x));
	}
}

// ---------- Avspilling ----------

/** Fiskene i en liste starter én etter én. */
const VENT_PER_FISK = 0.24;
const VENT_MAKS = 0.96;
/** Lengste tidssteg mellom to bilder (s): etter en pause skal ikke bølgen gjøre et hopp. */
const STEG_MAKS = 0.05;
/** I hvile holder det med hvert tredje bilde: bevegelsen er rolig, og det sparer batteri. */
const HVILE_HVERT = 3;
/** Så lenge etter filmens slutt er alle figurene dens garantert borte (s). */
const ETTER_FILMEN = 60;

const aktører = new Set();
let løkke = 0;
let bildeNr = 0;
let ser = null;

/** Finn delene i riggen og lag filmens figurer. */
function lagAktør(svg, nr) {
	const tall = (tekst) => tekst.split(" ").map(Number);
	const fisk = svg.querySelector(".art-fisk");
	const brystEl = svg.querySelector(".art-bryst");
	const feste = brystEl?.querySelector("path")?.getAttribute("d").match(/M([\d.]+) ([\d.]+)/);
	const munn = tall(svg.dataset.munn);
	const skala = Number(svg.dataset.skala);
	const lagFilm = FILMER[svg.dataset.film] ?? FILMER.svøm;
	const film = lagFilm({ munn, fx: begrens(1 / skala ** 0.7, 1, 1.8), mal: svg.querySelector("defs > g")?.id });
	svg.querySelector(".art-bak").innerHTML = film.figurer.bak ?? "";
	svg.querySelector(".art-foran").innerHTML = film.figurer.foran ?? "";
	const finn = (velger) => svg.querySelector(velger);
	finn.alle = (velger) => [...svg.querySelectorAll(velger)];
	const roBobler = [0, 1].map(() => {
		svg.querySelector(".art-foran").insertAdjacentHTML("beforeend", bobleHtml(1, "ro"));
		return svg.querySelector(".art-foran").lastElementChild;
	});
	return {
		svg,
		film,
		finn,
		munn,
		fx: begrens(1 / skala ** 0.7, 1, 1.8),
		roBobler,
		bølgeFra: Number(svg.dataset.bolgeFra),
		frø: (nr * 0.37 + 0.13) % 1,
		vent: svg.closest(".arter") ? Math.min(nr * VENT_PER_FISK, VENT_MAKS) : 0,
		start: null,
		forrige: null,
		fase: 0,
		synlig: true,
		deler: {
			fisk,
			ledd: [...svg.querySelectorAll(".art-ledd")].map((el) => ({ el, x0: tall(el.dataset.x)[0], x1: tall(el.dataset.x)[1] })),
			bryst: feste ? { el: brystEl, x: Number(feste[1]), y: Number(feste[2]) } : null,
			øyne: [...svg.querySelectorAll(".art-øye")].map((el) => {
				const [x, y, r] = tall(el.dataset.oye);
				return { el, pupill: el.querySelector(".art-pupill"), x, y, r };
			}),
			gap: svg.querySelector(".art-gap") ? { el: svg.querySelector(".art-gap"), x: munn[0] + 6.5, y: munn[1] + 0.4 } : null,
			smil: svg.querySelector(".art-smil"),
			// Finnene inne i tegningen: reises fra festet (første punkt), halen spiles ut fra haleroten
			rygg: [...svg.querySelectorAll(".art-rygg")].map((el) => ({ el, y: Number(el.querySelector("path").getAttribute("d").match(/M[\d.]+ ([\d.]+)/)[1]) })),
			hale: [...svg.querySelectorAll(".art-hale")].map((el) => {
				const d = el.querySelector("path").getAttribute("d");
				const [, x, y] = d.match(/M([\d.]+) ([\d.]+)/);
				const yNede = d.match(/([\d.]+) Z/)[1];
				return { el, x: Number(x), y: (Number(y) + Number(yNede)) / 2 };
			}),
		},
	};
}

/** Stillingen til aktøren t sekunder etter start: filmen først, så hvile. Tegner også figurene. */
function stillingVed(a, t) {
	const { film } = a;
	if (t < film.lengde) {
		const p = roligStilling();
		film.tegn(t, p, a.finn);
		return p;
	}
	if (!a.ryddet) {
		// Filmens figurer settes i sluttstillingen (borte) én gang, så ingen blir stående igjen halvt synlige
		film.tegn(film.lengde + ETTER_FILMEN, roligStilling(), a.finn);
		a.ryddet = true;
	}
	const ro = t - film.lengde;
	const p = hvile(ro, a.frø, { påBunnen: film.påBunnen });
	// Et par bobler av og til (eieren 2026-12-16), med et lite gap idet de slippes
	const hver = RO_BOBLE.hver + RO_BOBLE.spredning * a.frø;
	const iRunde = (ro + hver - 1.5 - 2 * a.frø) % hver;
	a.roBobler.forEach((boble, i) => tegnBoble(boble, (iRunde - i * RO_BOBLE.mellom) / RO_BOBLE.tid, a.munn[0] - 2, a.munn[1] + p.y - 1, (2.2 - i * 0.5) * a.fx, i));
	p.gap = 0.5 * Math.max(støt(iRunde, -0.2, 0.25), støt(iRunde, RO_BOBLE.mellom - 0.2, RO_BOBLE.mellom + 0.25));
	return p;
}

function bilde(nå) {
	bildeNr++;
	for (const a of aktører) {
		if (!a.svg.isConnected) {
			aktører.delete(a);
			ser?.unobserve(a.svg);
			continue;
		}
		a.start ??= nå + a.vent * 1000;
		const t = Math.max(0, (nå - a.start) / 1000);
		const steg = Math.min(STEG_MAKS, a.forrige === null ? 0 : (nå - a.forrige) / 1000);
		const iHvile = t >= a.film.lengde;
		if (!a.synlig || (iHvile && bildeNr % HVILE_HVERT)) continue;
		a.forrige = nå;
		const p = stillingVed(a, t);
		a.fase += 2 * Math.PI * p.takt * steg;
		tegnStilling(a, p);
	}
	løkke = aktører.size ? requestAnimationFrame(bilde) : 0;
}

/**
 * Start tegnefilmen for alle fisketegninger med film (artSvg(…, { film })) under rot som ikke
 * allerede spiller. Kalles rett etter at tegningene er satt inn på siden. Gjør ingenting for dem
 * som har slått av bevegelse: da står fiskene stille som vanlige tegninger.
 */
export function spillFilmer(rot = document) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	ser ??= new IntersectionObserver((treff) => {
		for (const t of treff) for (const a of aktører) if (a.svg === t.target) a.synlig = t.isIntersecting;
	});
	[...rot.querySelectorAll("svg.art-svg[data-film]:not([data-spiller])")].forEach((svg, nr) => {
		svg.dataset.spiller = "";
		const a = lagAktør(svg, nr);
		aktører.add(a);
		ser.observe(svg);
		// Første stilling settes med en gang, så fisken ikke vises et øyeblikk på plass før den svømmer inn
		tegnStilling(a, stillingVed(a, 0));
	});
	if (aktører.size && !løkke) løkke = requestAnimationFrame(bilde);
}

/**
 * Følg med på siden og start filmen for hver fisketegning med film idet den settes inn, uansett
 * hvem som setter den inn (infoboksen, sjøfiskeplassene, håven). Kalles én gang når appen starter.
 * Filmen starter før tegningen vises første gang, så fisken aldri blinker fram på plassen sin.
 */
export function følgFilmer() {
	new MutationObserver(() => spillFilmer()).observe(document.body, { childList: true, subtree: true });
	spillFilmer();
}
