// Avspilleren til tegnefilmene av fiskeartene: hver art spiller en liten film når artslista vises
// (infoboksen, sjøfiskeplassene og håven), og puster rolig videre etterpå. Et trykk på fisken spiller
// filmen igjen med en annen slutt. arter.js lager «riggen» (tegningen delt i ledd, med brystfinne,
// øyne og gap som egne deler), artfilmer.js har filmene, og her settes stillingen på tegningen.
// Én felles løkke (requestAnimationFrame) tegner alle fiskene som er på siden og synlige.
import { GJEMT_FRA, MIDT, RO_BOBLE, begrens, bobleHtml, hvile, innUt, lagFilm, miljøHtml, roligStilling, støt, tegnBoble, tegnMiljø, velgSlutt } from "./artfilmer.js";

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

/** Halve bredden på kulen fra noe fisken har svelget (viewBox-enheter), og hvor langt inn på kroppen den dekker. */
const KUL_BREDDE = 13;
const KUL_INN = 1.3;
/** Antall punkter kroppens omriss måles i. */
const OMRISS_PUNKTER = 160;

/** Omrisset av kroppen: øverste og nederste y for en x, målt på banen til kroppen. */
function lesOmriss(bane) {
	const lengde = bane.getTotalLength();
	const punkter = Array.from({ length: OMRISS_PUNKTER }, (_, i) => bane.getPointAtLength((lengde * i) / OMRISS_PUNKTER));
	return (x) => {
		const nær = punkter.filter((q) => Math.abs(q.x - x) < 2.5).map((q) => q.y);
		return { topp: Math.min(...nær), bunn: Math.max(...nær) };
	};
}

/**
 * Kulen i ryggen og buken når fisken har svelget noe: en myk bue utenpå omrisset, som følger
 * kroppens egen form og bølge. forskyv: hvor mye kroppen er skjøvet opp eller ned i x.
 */
function tegnKul(a, klump, forskyv) {
	const { kul } = a.deler;
	if (!kul) return;
	kul.el.setAttribute("opacity", klump ? 1 : 0);
	if (!klump) return;
	kul.omriss ??= lesOmriss(kul.bane);
	const [x, styrke] = klump;
	const steg = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((d) => {
		const xi = x + d * KUL_BREDDE;
		const { topp, bunn } = kul.omriss(xi);
		return { xi, ut: styrke * Math.cos((Math.PI * d) / 2) ** 2, topp: topp + forskyv(xi), bunn: bunn + forskyv(xi) };
	});
	const linje = (punkter) => punkter.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(2)}`).join(" L");
	for (const [i, side, retning] of [[0, "topp", -1], [2, "bunn", 1]]) {
		const ytre = steg.map((s) => [s.xi, s[side] + retning * s.ut]);
		const indre = steg.map((s) => [s.xi, s[side] - retning * (KUL_INN * s.ut) / styrke]).reverse();
		kul.el.children[i].setAttribute("d", `M${linje(ytre)} L${linje(indre)} Z`);
		kul.el.children[i + 1].setAttribute("d", `M${linje(ytre)}`);
	}
}

/** Sett stillingen p på riggen til én fisk. */
function tegnStilling(a, p) {
	const { deler } = a;
	a.svg.style.opacity = p.synlig >= 1 ? "" : p.synlig.toFixed(2);
	deler.fisk.setAttribute("transform", `translate(${(p.x + MIDT.x).toFixed(2)} ${(p.y + MIDT.y).toFixed(2)}) rotate(${p.rot.toFixed(2)}) scale(${p.sx.toFixed(3)} ${p.sy.toFixed(3)}) translate(${-MIDT.x} ${-MIDT.y})`);
	// Svømmebølgen pluss buen i hele kroppen: hvor langt kroppen er skjøvet opp eller ned i x
	const forskyv = (x) => bølgeI(x, p.bølge, a.fase, a.bølgeFra) + p.bøy * ((x - MIDT.x) / MIDT.x) ** 2 + (x > MIDT.x ? a.treghet.slep.verdi * ((x - MIDT.x) / MIDT.x) ** 2 : 0);
	// Hvert ledd skyves og skråstilles så kantene møter naboleddet: en sammenhengende, bølgende kropp
	let y0 = forskyv(deler.ledd[0].x0);
	for (const ledd of deler.ledd) {
		const y1 = forskyv(ledd.x1);
		ledd.y0 = y0;
		ledd.skrå = (y1 - y0) / (ledd.x1 - ledd.x0);
		ledd.el.setAttribute("transform", `matrix(1 ${ledd.skrå.toFixed(4)} 0 1 0 ${(y0 - ledd.skrå * ledd.x0).toFixed(3)})`);
		y0 = y1;
	}
	tegnKul(a, p.klump, forskyv);
	/** Delene som ligger oppå leddene (øye, brystfinne, gap) følger leddet de sitter på. */
	const følg = (x) => {
		const ledd = deler.ledd.find((l) => x < l.x1) ?? deler.ledd.at(-1);
		return `translate(0 ${(ledd.y0 + ledd.skrå * (x - ledd.x0)).toFixed(2)})`;
	};
	for (const finne of deler.rygg) finne.el.setAttribute("transform", `translate(0 ${finne.y}) skewX(${a.treghet.len.verdi.toFixed(2)}) scale(1 ${p.rygg.toFixed(3)}) translate(0 ${-finne.y})`);
	for (const finne of deler.hale) finne.el.setAttribute("transform", `translate(${finne.x} ${finne.y}) scale(${(1 + (p.hale - 1) * 0.3).toFixed(3)} ${p.hale.toFixed(3)}) translate(${-finne.x} ${-finne.y})`);
	if (deler.bryst) deler.bryst.el.setAttribute("transform", `${følg(deler.bryst.x)} rotate(${a.treghet.bryst.verdi.toFixed(1)} ${deler.bryst.x} ${deler.bryst.y})`);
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

// ---------- Tyngde og etterslep ----------
// Finnene og halen henger litt etter kroppen og svinger seg på plass, som i en tegnefilm. Hver er en
// fjær som dras mot der filmen vil ha den. Store fisker har mykere fjærer og roligere takt, små
// fisker er raske og rykkvise (eieren 2026-12-28).

const FJÆR_DEMPING = 0.5;
const FJÆR_STEG = 1 / 120;
/** Hvor mye ryggfinnen legger seg bakover i fart (grader per enhet i sekundet) og på det meste. */
const LEN_PER_FART = 0.22;
const LEN_MAKS = 24;
/** Hvor mye halen henger etter når fisken vrir seg (enheter per grad i sekundet) og på det meste. */
const SLEP_PER_VRI = 0.02;
const SLEP_MAKS = 5;

const nyFjær = (verdi = 0) => ({ verdi, fart: 0 });

/** Flytt en fjær mot målet i steg sekunder. stivhet: hvor raskt den svarer. */
export function fjærSteg(fjær, mål, stivhet, steg) {
	const demping = 2 * FJÆR_DEMPING * Math.sqrt(stivhet);
	for (let igjen = steg; igjen > 1e-6; igjen -= FJÆR_STEG) {
		const dt = Math.min(FJÆR_STEG, igjen);
		fjær.fart += (stivhet * (mål - fjær.verdi) - demping * fjær.fart) * dt;
		fjær.verdi += fjær.fart * dt;
	}
}

/** Stivheten i fjærene for en fisk med denne størrelsen (0,4 minst, 1 størst). */
const stivhetFor = (skala) => 620 - 400 * skala;
/** Hvor fort filmen og haleslagene går for en fisk med denne størrelsen. */
export const tempoFor = (skala) => 1.13 - 0.18 * skala;
const taktFor = (skala) => 1.3 - 0.4 * skala;

const nyTreghet = () => ({ bryst: null, len: nyFjær(), slep: nyFjær(), x: null, rot: 0 });

/** Oppdater finnene og halen etter stillingen p, steg sekunder etter forrige bilde. */
function følgEtter(a, p, steg) {
	const tr = a.treghet;
	tr.bryst ??= nyFjær(p.bryst);
	if (tr.x !== null && steg > 0) {
		// Finnene legger seg bakover også når fisken har snudd og svømmer mot høyre
		const fart = ((p.x - tr.x) / steg) * Math.sign(p.sx);
		const vri = p.rot - tr.rot;
		fjærSteg(tr.bryst, p.bryst, a.stivhet, steg);
		fjærSteg(tr.len, begrens(fart * LEN_PER_FART, -LEN_MAKS, LEN_MAKS / 2), a.stivhet, steg);
		fjærSteg(tr.slep, begrens((-vri / steg) * SLEP_PER_VRI, -SLEP_MAKS, SLEP_MAKS), a.stivhet, steg);
	}
	tr.x = p.x;
	tr.rot = p.rot;
}

// ---------- Avspilling ----------

/** Fiskene i en liste starter én etter én. */
const VENT_PER_FISK = 0.24;
const VENT_MAKS = 0.96;
/** Så stor del av fisken må være på skjermen før filmen starter, så den ikke er ferdig når brukeren blar ned til den. */
const SYNLIG_ANDEL = 0.5;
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

/** Gjør aktøren klar til å spille artens film med slutten a.slutt: nye figurer og nytt miljø. */
function settFilm(a) {
	const { svg } = a;
	a.film = lagFilm(svg.dataset.film, { munn: a.munn, fx: a.fx, mal: a.mal, slutt: a.slutt });
	const bak = svg.querySelector(".art-bak");
	const foran = svg.querySelector(".art-foran");
	// Uten hopp er det ingen vannflate å vise
	const miljø = a.film.rundtur && svg.dataset.miljo === "flate" ? "lys" : svg.dataset.miljo;
	const gjem = a.film.gjemt ? `<defs><clipPath id="${a.mal}-gjem"><rect x="-60" y="-60" width="${GJEMT_FRA + 60}" height="180"/></clipPath></defs>` : "";
	bak.innerHTML = `${gjem}${miljø ? `<g class="art-miljø" opacity="0">${miljøHtml(miljø, a.mal)}</g>` : ""}${a.film.figurer.bak ?? ""}`;
	foran.innerHTML = `${a.film.figurer.foran ?? ""}${bobleHtml(2, "ro")}`;
	a.roBobler = [...foran.querySelectorAll(".ro")];
	a.miljø = miljø ? { el: bak.querySelector(".art-miljø"), strå: [...bak.querySelectorAll(".art-strå")], lys: bak.querySelector(".art-lys") } : null;
	a.treghet = nyTreghet();
	a.ryddet = false;
	a.start = null;
}

/** Finn delene i riggen og lag filmens figurer. */
function lagAktør(svg, nr) {
	const tall = (tekst) => tekst.split(" ").map(Number);
	const fisk = svg.querySelector(".art-fisk");
	const brystEl = svg.querySelector(".art-bryst");
	const feste = brystEl?.querySelector("path")?.getAttribute("d").match(/M([\d.]+) ([\d.]+)/);
	const munn = tall(svg.dataset.munn);
	const skala = Number(svg.dataset.skala);
	const finn = (velger) => svg.querySelector(velger);
	finn.alle = (velger) => [...svg.querySelectorAll(velger)];
	const mal = svg.querySelector("defs > g").id;
	const kul = svg.querySelector(".art-kul");
	const kropp = svg.querySelector(`[id="${mal}"] path[fill="url(#${mal.replace(/-t$/, "")})"]`);
	kul?.querySelectorAll("path[fill=none]").forEach((strek) => strek.setAttribute("stroke", kropp.getAttribute("stroke")));
	const a = {
		svg,
		mal,
		finn,
		munn,
		fx: begrens(1 / skala ** 0.7, 1, 1.8),
		tempo: tempoFor(skala),
		taktfaktor: taktFor(skala),
		stivhet: stivhetFor(skala),
		// Hvilken slutt som spilles er tilfeldig, men aldri den samme to ganger på rad
		slutt: velgSlutt(svg.dataset.film),
		ut: null,
		forrigeStilling: null,
		bølgeFra: Number(svg.dataset.bolgeFra),
		frø: (nr * 0.37 + 0.13) % 1,
		vent: svg.closest(".arter") ? Math.min(nr * VENT_PER_FISK, VENT_MAKS) : 0,
		start: null,
		forrige: null,
		fase: 0,
		synlig: true,
		/** Er fisken kommet til syne? Filmen venter i første stilling til da. */
		sett: false,
		deler: {
			fisk,
			scene: svg.querySelector(".art-scene"),
			kul: kul && kropp ? { el: kul, bane: kropp } : null,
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
	settFilm(a);
	return a;
}

/** Hvor lenge fisken bruker på å svømme ut når filmen skal spilles igjen (s), og hvor langt den kommer. */
const UT_TID = 0.45;
const UT_LANGT = 95;

/** Fisken tar sats og svømmer ut til venstre, u = 0..1, fra stillingen den hadde da den ble trykket på. */
function utStilling(fra, u) {
	const p = roligStilling();
	const igjen = 1 - Math.min(1, u * 3);
	p.x = (fra?.x ?? 0) * igjen + 6 * støt(u, 0, 0.45) - UT_LANGT * Math.max(0, u - 0.25) ** 2 * 1.78;
	p.y = (fra?.y ?? 0) * igjen;
	p.rot = (fra?.rot ?? 0) * igjen;
	p.sx = 1 - 0.08 * støt(u, 0, 0.4) + 0.1 * Math.max(0, u - 0.3);
	p.sy = 1 / p.sx;
	p.bølge = 1 + 3 * u;
	p.takt = 5;
	p.rygg = 1 - 0.35 * u;
	p.synlig = begrens((1 - u) * 3, 0, 1);
	return p;
}

/** Spill filmen til en fisk om igjen, med en annen slutt: fisken svømmer ut, og så starter den på nytt. */
function spillIgjen(a) {
	if (a.ut !== null) return;
	a.film.tegn(a.film.lengde + ETTER_FILMEN, roligStilling(), a.finn);
	a.miljø?.el.setAttribute("opacity", 0);
	a.roBobler.forEach((boble) => boble.setAttribute("opacity", 0));
	a.deler.scene.removeAttribute("clip-path");
	a.sett = true;
	a.fraStilling = a.forrigeStilling;
	a.ut = performance.now();
}

/** Stillingen til aktøren t sekunder etter start: filmen først, så hvile. Tegner også figurene. */
function stillingVed(a, t) {
	const { film } = a;
	if (t < film.lengde) {
		const p = roligStilling();
		film.tegn(t, p, a.finn);
		if (film.gjemt) a.deler.scene.setAttribute("clip-path", `url(#${a.mal}-gjem)`);
		if (a.miljø) {
			a.miljø.el.setAttribute("opacity", innUt(t, film.miljøTil ?? film.lengde).toFixed(2));
			tegnMiljø(a.miljø, t);
		}
		return p;
	}
	if (!a.ryddet) {
		// Filmens figurer settes i sluttstillingen (borte) én gang, så ingen blir stående igjen halvt synlige
		film.tegn(film.lengde + ETTER_FILMEN, roligStilling(), a.finn);
		a.miljø?.el.setAttribute("opacity", 0);
		a.deler.scene.removeAttribute("clip-path");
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
		if (a.ut !== null && nå - a.ut >= UT_TID * 1000) {
			a.ut = null;
			a.vent = 0;
			a.slutt = velgSlutt(a.svg.dataset.film, a.slutt);
			settFilm(a);
		}
		if (!a.sett) continue;
		if (a.ut === null) a.start ??= nå + a.vent * 1000;
		const t = Math.max(0, (nå - a.start) / 1000) * a.tempo;
		const steg = Math.min(STEG_MAKS, a.forrige === null ? 0 : (nå - a.forrige) / 1000);
		const iHvile = a.ut === null && t >= a.film.lengde;
		if (!a.synlig || (iHvile && bildeNr % HVILE_HVERT)) continue;
		a.forrige = nå;
		const p = a.ut === null ? stillingVed(a, t) : utStilling(a.fraStilling, Math.max(0, nå - a.ut) / (UT_TID * 1000));
		a.forrigeStilling = p;
		a.fase += 2 * Math.PI * p.takt * a.taktfaktor * steg;
		følgEtter(a, p, steg);
		tegnStilling(a, p);
	}
	løkke = aktører.size ? requestAnimationFrame(bilde) : 0;
}

/** Gjør boksen rundt fisken til en knapp som spiller filmen igjen (eieren 2026-12-28). */
function gjørTrykkbar(svg) {
	const boks = svg.closest(".art-boks");
	boks.setAttribute("role", "button");
	boks.tabIndex = 0;
	boks.setAttribute("aria-label", `Se filmen med ${svg.getAttribute("aria-label").toLowerCase()} igjen`);
}

/** Fisken det ble trykket på, eller null. */
const trykketFisk = (mål) => {
	const svg = mål.closest?.(".art-boks[role=button]")?.querySelector("svg[data-spiller]");
	return svg ? ([...aktører].find((a) => a.svg === svg) ?? null) : null;
};

/**
 * Start tegnefilmen for alle fisketegninger med film (artSvg(…, { film })) under rot som ikke
 * allerede spiller. Kalles rett etter at tegningene er satt inn på siden. Gjør ingenting for dem
 * som har slått av bevegelse: da står fiskene stille som vanlige tegninger.
 */
export function spillFilmer(rot = document) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	ser ??= new IntersectionObserver((treff) => {
		for (const t of treff)
			for (const a of aktører)
				if (a.svg === t.target) {
					a.synlig = t.isIntersecting;
					a.sett ||= t.intersectionRatio >= SYNLIG_ANDEL;
				}
	}, { threshold: [0, SYNLIG_ANDEL] });
	[...rot.querySelectorAll("svg.art-svg[data-film]:not([data-spiller])")].forEach((svg, nr) => {
		svg.dataset.spiller = "";
		const a = lagAktør(svg, nr);
		aktører.add(a);
		ser.observe(svg);
		// Første stilling settes med en gang, så fisken ikke vises et øyeblikk på plass før den svømmer inn
		const p = stillingVed(a, 0);
		følgEtter(a, p, 0);
		tegnStilling(a, p);
		if (svg.closest(".arter")) gjørTrykkbar(svg);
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
	document.addEventListener("click", (e) => {
		const a = trykketFisk(e.target);
		if (a) spillIgjen(a);
	});
	document.addEventListener("keydown", (e) => {
		if (e.key !== "Enter" && e.key !== " ") return;
		const a = trykketFisk(e.target);
		if (!a) return;
		e.preventDefault(); // mellomrom skal ikke rulle infoboksen
		spillIgjen(a);
	});
	spillFilmer();
}
