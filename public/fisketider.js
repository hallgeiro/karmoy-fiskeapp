// «Fisketider»: svaret først (dagens beste vindu), og bak «Vis detaljer» 3-dagers huggtabell og døgnfigur.
// Sol og måne regnes ut lokalt (astro.js); bare lufttrykk og temperatur hentes fra Open-Meteo.
// Uten nett vises sol og måne likevel, og siste lagrede varsel brukes hvis det finnes.
// Reglene ligger i huggtabell.js.
import { leggTilDager, lokalDato } from "./astro.js";
import { besteNå, besteVinduer, byggDag, byggUke, godeTider, SKY_KLART_PST as SKY_KLART, SKY_SKYET_PST as SKY_SKYET, toppVindu, VIND_GUNSTIG_MS as VIND_GUNSTIG, VIND_KRAFTIG_MS as VIND_KRAFTIG } from "./huggtabell.js";
import { esc } from "/felles.js";
import { STED, VARSEL_GYLDIG_MS, hentOgLagreVarsel, lagretVarsel } from "/varsel.js";
import { MÅNEDER, SESONGARTER, sesongFor, sesongListeHtml } from "/sesong.js";

const $ = (sel, rot = document) => rot.querySelector(sel);

// ---------- Oppsett ----------
/** Antall dager i tabellen: i dag og de to neste. */
const ANTALL_DAGER = 3;
const TIME_MS = 3600000;

// ---------- Tilstand ----------
let varsel = null; // { tider, trykk, temp, hentet, tidssone, fraCache }
let dager = [];
let valgtDato = null;
let status = "";
let lastet = false;
let sisteHenting = 0;
let figurBredde = 0;
/** Om «Vis detaljer» er åpnet. Huskes mens appen er åpen, så valget overlever at panelet tegnes på nytt. */
let detaljerÅpne = false;


// ---------- Formatering ----------
const tidFormat = new Map();
/** «11:00» i stedets tidssone. */
function tid(ms) {
	const tz = tidssone();
	if (!tidFormat.has(tz)) tidFormat.set(tz, new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
	return tidFormat.get(tz).format(new Date(ms));
}
/** Klokkeslettet en periode slutter. En periode som slutter ved midnatt, slutter «24:00», ikke «00:00». */
const sluttTid = (p) => (p.til > p.fra && tid(p.til) === "00:00" ? "24:00" : tid(p.til));
/** «08:47–10:37». */
const periode = (p) => `${tid(p.fra)}–${sluttTid(p)}`;
const hPa = (v) => `${v.toLocaleString("nb", { maximumFractionDigits: 1, signDisplay: "exceptZero" })} hPa`;
const gradTall = (v) => v.toLocaleString("nb", { maximumFractionDigits: 0 });
const tidssone = () => varsel?.tidssone ?? STED.tidssone;
const iDag = () => lokalDato(tidssone(), Date.now());
const trykkTekst = (p) => `${p.retning === "faller" ? "Faller" : "Stiger"} ${periode(p)} (${hPa(p.endring)})`;

function dagNavn(dag, kort = false) {
	const f = new Intl.DateTimeFormat("nb", { timeZone: tidssone(), weekday: kort ? "short" : "long", day: "numeric", month: "short" });
	const tekst = f.format(new Date(dag.start + 12 * TIME_MS)).replace(/\.$/, "");
	return tekst.charAt(0).toUpperCase() + tekst.slice(1);
}

const MÅNE_TYPE = { øvre: "månen høyest", nedre: "månen lavest", opp: "måneoppgang", ned: "månenedgang" };

// ---------- Månefase som liten tegning ----------
/**
 * Månen som SVG. `fase` er 0 (nymåne) – 0,5 (fullmåne) – 1. På den nordlige halvkule er den
 * høyre siden opplyst når månen tiltar og den venstre når den avtar.
 */
function månefaseSvg(fase, lyst, størrelse = 22) {
	const r = 10;
	const c = 11;
	const k = Math.cos(2 * Math.PI * fase); // 1 ved nymåne, −1 ved fullmåne
	const rx = Math.abs(k) * r;
	const sti = `M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c} ${c + r} A ${rx.toFixed(2)} ${r} 0 0 ${k > 0 ? 0 : 1} ${c} ${c - r} Z`;
	const speil = fase > 0.5 ? ` transform="translate(${2 * c},0) scale(-1,1)"` : "";
	return `<svg class="ft-måne" viewBox="0 0 22 22" width="${størrelse}" height="${størrelse}" role="img" aria-label="Månen er ${Math.round(lyst * 100)} % opplyst">
		<circle cx="${c}" cy="${c}" r="${r}" class="ft-måne-mørk"/><path d="${sti}" class="ft-måne-lys"${speil}/></svg>`;
}

// ---------- Svaret øverst ----------
const storForbokstav = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
const vinduGrunner = (v) => [...v.grunner, ...v.pluss, ...v.minus].join(", ");

/**
 * Én stor linje med det beste vinduet som ikke er over: «Best i dag 08:49 til 10:52». Under står
 * hvorfor, de andre vinduene som er igjen samme dag, og det beste vinduet hver av de neste dagene.
 * Er alle dagens vinduer over, gjelder linja i morgen. Reglene ligger i huggtabell.js (besteNå).
 */
function svarHtml() {
	const nå = Date.now();
	const svar = besteNå(dager, nå);
	if (!svar) return `<div class="ft-svar"><p class="ft-svar-grunn">Ingen tydelig beste tid de neste dagene. Se detaljene for lys, vær og måne.</p></div>`;
	const { dag, vindu, andre, passert } = svar;
	const nr = dager.indexOf(dag);
	let når = dagNavn(dag).toLowerCase();
	if (nr === 0) når = passert ? "resten av dagen" : "i dag";
	else if (nr === 1) når = "i morgen";
	const pågår = vindu.fra <= nå ? ` <span class="ft-svar-nå">pågår nå</span>` : "";
	const rad = (etikett, tekst) => `<li><span class="ft-svar-etikett">${esc(etikett)}</span> <span>${tekst}</span></li>`;
	// Radene under er korte: bare grunnen og det som trekker ned (kraftig vind). Resten står i detaljene.
	const vinduTekst = (v) => `<span class="ft-svar-vindu"><b>${periode(v)}</b> ${esc([...v.grunner, ...v.minus].join(", "))}</span>`;
	const rader = [];
	if (passert) rader.push(rad("Dagens beste var", vinduTekst(passert)));
	if (andre.length) rader.push(rad(nr === 0 ? "Også i dag" : "Samme dag", andre.map(vinduTekst).join("")));
	for (const neste of dager.slice(nr + 1)) {
		if (neste.tilstand !== "normal") continue;
		const vinduer = besteVinduer(neste);
		if (vinduer.length) rader.push(rad(dager.indexOf(neste) === 1 ? "I morgen" : dagNavn(neste, true), vinduTekst(toppVindu(vinduer))));
	}
	return `<div class="ft-svar">
		<p class="ft-svar-tittel">Best ${esc(når)}${pågår}</p>
		<p class="ft-svar-tid">${tid(vindu.fra)} til ${sluttTid(vindu)}</p>
		<p class="ft-svar-grunn">${esc(storForbokstav(vinduGrunner(vindu)))}</p>
		${rader.length ? `<ul class="ft-svar-mer">${rader.join("")}</ul>` : ""}
	</div>`;
}

// ---------- Dagens beste vinduer ----------
const VINDU_TRINN_TIMER = 3;
const VINDU_MARG_TIMER = 1;

/**
 * Ett avrundet bånd for dagslyset: natt, grålysning, dag og skumring, med «nå»-strek,
 * tidsakse og forklaring. Båndet viser bare lys; trykk, kulde og måne ligger i figuren under.
 * Ved midnattssol og mørketid vises hele døgnet i én farge, uten grålysning og skumring.
 */
function vinduBånd(dag) {
	const polar = dag.tilstand !== "normal";
	const timer = (ms) => (ms - dag.start) / TIME_MS;
	const fraT = polar || !dag.gråLys ? 0 : Math.max(0, Math.floor((timer(dag.gråLys.fra) - VINDU_MARG_TIMER) / VINDU_TRINN_TIMER) * VINDU_TRINN_TIMER);
	const tilT = polar || !dag.skumring ? 24 : Math.min(24, Math.ceil((timer(dag.skumring.til) + VINDU_MARG_TIMER) / VINDU_TRINN_TIMER) * VINDU_TRINN_TIMER);
	const fra = dag.start + fraT * TIME_MS;
	const til = dag.start + tilT * TIME_MS;
	const pst = (ms) => Math.max(0, Math.min(100, ((ms - fra) / (til - fra)) * 100));
	const del = (a, b, klasse, tittel) => (b > a ? `<span class="ft-v ${klasse}" style="left:${pst(a).toFixed(2)}%;width:${(pst(b) - pst(a)).toFixed(2)}%" title="${esc(tittel)}"></span>` : "");

	let deler = "";
	let sol = "";
	if (dag.tilstand === "midnattssol") deler = del(fra, til, "ft-v-dag", "Midnattssol");
	else if (dag.tilstand === "mørketid") deler = "";
	else {
		const { opp, ned } = dag.sol;
		if (opp && ned) {
			deler += del(opp, ned, "ft-v-dag", `Sola er oppe ${tid(opp)}–${tid(ned)}`);
			sol = `sol ${tid(opp)}–${tid(ned)}`;
		}
		if (dag.gråLys && opp) {
			deler += del(dag.gråLys.fra, opp, "ft-v-mork", `Grålysning ${periode(dag.gråLys)}`);
			deler += del(opp, dag.gråLys.til, "ft-v-lys", `Grålysning ${periode(dag.gråLys)}`);
		}
		if (dag.skumring && ned) {
			deler += del(dag.skumring.fra, ned, "ft-v-lys", `Skumring ${periode(dag.skumring)}`);
			deler += del(ned, dag.skumring.til, "ft-v-mork", `Skumring ${periode(dag.skumring)}`);
		}
	}
	if (dag.tilstand === "midnattssol") sol = "midnattssol";
	if (dag.tilstand === "mørketid") sol = "mørketid";

	let akse = "";
	for (let t = fraT; t <= tilT; t += VINDU_TRINN_TIMER) {
		akse += `<span class="ft-v-tikk" style="left:${((t - fraT) / (tilT - fraT)) * 100}%">${tid(dag.start + t * TIME_MS).slice(0, 2)}</span>`;
	}

	const nå = dag.dato === iDag() ? Date.now() : null;
	const visNå = nå && nå >= fra && nå < til;
	const nålinje = visNå ? `<span class="ft-v-nå" style="left:${pst(nå).toFixed(2)}%"></span>` : "";

	// De beste vinduene: én linje med svaret og en markering over båndet (huggtabell.js: besteVinduer).
	// Vær som gjelder alle vinduene (f.eks. fallende trykk hele dagen), står én gang til slutt.
	const beste = polar ? [] : besteVinduer(dag);
	const iAlle = (g) => beste.length > 1 && beste.every((v) => [...v.pluss, ...v.minus].includes(g));
	const felles = beste.length > 1 ? [...beste[0].pluss, ...beste[0].minus].filter(iAlle) : [];
	const grunnTekst = (v) => [...v.grunner, ...v.pluss, ...v.minus].filter((g) => !felles.includes(g)).join(", ");
	const besteLinje = beste.length
		? `<p class="ft-v-beste"><span class="ft-v-beste-tittel">Beste vinduer:</span> ${beste
				.map((v) => `<span class="ft-v-beste-tid${v.ekstra ? " ekstra" : ""}">${v.ekstra ? '<span class="ft-v-stjerne" aria-label="best">★</span> ' : ""}<b>${periode(v)}</b> ${esc(grunnTekst(v))}</span>`)
				.join("")}${felles.length ? `<span class="ft-v-felles">Hele dagen: ${esc(felles.join(", "))}</span>` : ""}</p>`
		: "";
	const markører = beste
		.filter((v) => v.til > fra && v.fra < til)
		.map((v) => {
			const a = pst(v.fra);
			const tittel = `${periode(v)}: ${grunnTekst(v)}`;
			return `<span class="ft-v-merke${v.ekstra ? " ekstra" : ""}" style="left:${a.toFixed(2)}%;width:${(pst(v.til) - a).toFixed(2)}%" title="${esc(tittel)}"><span class="ft-v-merke-tid">${tid(v.fra)}<span class="lang">–${periode(v).slice(6)}</span></span></span>`;
		})
		.join("");

	const tegnforklaring = [];
	if (dag.gråLys && !polar) tegnforklaring.push(`<span class="ft-v-lg"><i class="ft-v-lys"></i>Grålysning <b>${periode(dag.gråLys)}</b></span>`);
	if (dag.skumring && !polar) tegnforklaring.push(`<span class="ft-v-lg"><i class="ft-v-lys"></i>Skumring <b>${periode(dag.skumring)}</b></span>`);
	if (visNå) tegnforklaring.push(`<span class="ft-v-lg"><i class="ft-v-nå-prikk"></i>Nå <b>${tid(nå)}</b></span>`);

	return `<div class="ft-vindu">
		<div class="ft-v-topp"><span>Dagens beste vinduer</span><span class="ft-v-sol">${esc(sol)}</span></div>
		${besteLinje}
		${markører ? `<div class="ft-v-merker" aria-hidden="true">${markører}</div>` : ""}
		<div class="ft-v-bånd" role="img" aria-label="Dagslys ${esc(dagNavn(dag))}: ${esc(sol)}">${deler}${nålinje}</div>
		<div class="ft-v-akse" aria-hidden="true">${akse}</div>
		<div class="ft-v-lgr">${tegnforklaring.join("")}</div>
	</div>`;
}

// ---------- Døgnfigur ----------
const FIGUR = { etikett: 46, høyreMarg: 8, akse: 22, bane: 24, mellom: 8 };

/** SVG med døgnet fra 00:00 til 24:00 og ett bånd per lag: lufttrykk, kaldt vær og måne. */
function figurSvg(dag, bredde) {
	const plassB = bredde - FIGUR.etikett - FIGUR.høyreMarg;
	const x = (ms) => FIGUR.etikett + Math.max(0, Math.min(1, (ms - dag.start) / (dag.slutt - dag.start))) * plassB;
	const baner = [];
	const bånd = (fra, til, klasse, tittel, tekst = "", dekning = null) => {
		const a = x(fra);
		const b = x(til);
		if (b - a < 1) return "";
		const midt = (a + b) / 2;
		return `<rect x="${a.toFixed(1)}" y="0" width="${(b - a).toFixed(1)}" height="${FIGUR.bane}" rx="4" class="${klasse}"${dekning == null ? "" : ` fill-opacity="${dekning.toFixed(2)}"`}><title>${esc(tittel)}</title></rect>${
			tekst && b - a > 64 ? `<text x="${midt.toFixed(1)}" y="${FIGUR.bane / 2 + 4}" text-anchor="middle" class="ft-btekst">${esc(tekst)}</text>` : ""
		}`;
	};
	// Bakgrunn for hvert lag: natt og dag i dempede farger, slik at man ser når på døgnet et vindu ligger
	const spor = () => {
		const rekt = (a, b, klasse) => (b > a ? `<rect x="${a.toFixed(1)}" width="${(b - a).toFixed(1)}" height="${FIGUR.bane}" class="${klasse}"/>` : "");
		const venstre = FIGUR.etikett;
		const høyre = FIGUR.etikett + plassB;
		let indre;
		if (dag.tilstand === "midnattssol") indre = rekt(venstre, høyre, "ft-spor-dag");
		else if (dag.tilstand === "mørketid" || !dag.sol.opp || !dag.sol.ned) indre = rekt(venstre, høyre, "ft-spor-natt");
		else indre = rekt(venstre, høyre, "ft-spor-natt") + rekt(x(dag.sol.opp), x(dag.sol.ned), "ft-spor-dag");
		return `<g clip-path="url(#ft-klipp)">${indre}</g>`;
	};
	const bane = (navn, innhold, notat = "") => baner.push({ navn, innhold, notat });

	// Lag 1: lufttrykk
	if (dag.trykk)
		bane(
			"Trykk",
			spor() +
				dag.trykk.map((p) => bånd(p.fra, p.til, p.retning === "faller" ? "ft-faller" : "ft-stiger", trykkTekst(p), p.retning === "faller" ? hPa(p.endring) : "")).join(""),
		);

	// Lag 2: vind (gunstig og kraftig)
	if (dag.vind)
		bane(
			"Vind",
			spor() +
				dag.vind.gunstige.map((p) => bånd(p.fra, p.til, "ft-vind-bra", `Lett til moderat vind ${periode(p)}`)).join("") +
				dag.vind.kraftige.map((p) => bånd(p.fra, p.til, "ft-vind-sterk", `Kraftig vind ${periode(p)}`)).join(""),
		);

	// Lag 3: skydekke, en rute per time, mørkere jo mer skyet
	if (dag.skyTimer?.length)
		bane("Skyer", spor() + dag.skyTimer.map((h) => bånd(h.fra, h.til, "ft-sky", `Skydekke ${Math.round(h.pst)} % kl. ${tid(h.fra)}`, "", 0.1 + 0.75 * (h.pst / 100))).join(""));

	// Lag 4: kaldt vær
	if (dag.kaldtBånd) bane("Kaldt", `${spor()}${bånd(dag.kaldtBånd.fra, dag.kaldtBånd.til, "ft-kaldt", "Kaldt vann: midt på dagen kan også være bra")}`);

	// Lag 5: måne, mer diskret
	bane(
		"Måne",
		spor() +
			dag.måne.bi.map((p) => bånd(p.fra, p.til, "ft-mane-bi", `Kort månetid: ${MÅNE_TYPE[p.type]} ${tid(p.midt)}`)).join("") +
			dag.måne.hoved.map((p) => bånd(p.fra, p.til, "ft-mane-hoved", `Lang månetid: ${MÅNE_TYPE[p.type]} ${tid(p.midt)}`)).join(""),
	);

	// Timeakse: en strek hver tredje time, med klokkeslett i stedets tid
	let akse = "";
	for (let t = dag.start, i = 0; t < dag.slutt; t += 3 * TIME_MS, i++) {
		const px = x(t).toFixed(1);
		akse += `<line x1="${px}" x2="${px}" y1="${FIGUR.akse - 4}" y2="__H__" class="ft-rutenett"/><text x="${px}" y="12" text-anchor="middle" class="ft-akse">${tid(t).slice(0, 2)}</text>`;
	}
	const høyde = FIGUR.akse + baner.length * (FIGUR.bane + FIGUR.mellom);
	akse = akse.replaceAll("__H__", String(høyde - FIGUR.mellom));

	const rader = baner
		.map((b, i) => {
			const y = FIGUR.akse + i * (FIGUR.bane + FIGUR.mellom);
			return `<g transform="translate(0,${y})"><text x="0" y="${FIGUR.bane / 2 + 4}" class="ft-etikett">${b.navn}</text>${b.innhold}</g>`;
		})
		.join("");

	const nå = dag.dato === iDag() ? Date.now() : null;
	const nålinje =
		nå && nå >= dag.start && nå < dag.slutt
			? `<line x1="${x(nå).toFixed(1)}" x2="${x(nå).toFixed(1)}" y1="${FIGUR.akse - 6}" y2="${høyde - FIGUR.mellom}" class="ft-nå"/><text x="${x(nå).toFixed(1)}" y="${høyde + 6}" text-anchor="middle" class="ft-nå-tekst">nå</text>`
			: "";

	return `<svg class="ft-svg" width="${bredde}" height="${høyde + (nå ? 12 : 0)}" viewBox="0 0 ${bredde} ${høyde + (nå ? 12 : 0)}" role="img" aria-label="Beste huggtider gjennom døgnet, ${esc(dagNavn(dag))}"><defs><clipPath id="ft-klipp"><rect x="${FIGUR.etikett}" width="${plassB}" height="${FIGUR.bane}" rx="4"/></clipPath></defs>${akse}${rader}${nålinje}</svg>`;
}

/** Forklaring under figuren: hva som ligger i hvert lag denne dagen. */
function figurForklaring(dag) {
	const punkter = [];
	if (dag.tilstand === "midnattssol") punkter.push(`<li><span class="ft-prikk ft-sol"></span><span><strong>Midnattssol</strong> – sola går ikke ned. Det er lyst hele døgnet, så det finnes ingen egen grålysning eller skumring.</span></li>`);
	else if (dag.tilstand === "mørketid") punkter.push(`<li><span class="ft-prikk ft-natt"></span><span><strong>Mørketid</strong> – sola kommer ikke over horisonten i dag.</span></li>`);
	if (dag.trykk) {
		const fall = dag.trykk.filter((p) => p.retning === "faller");
		const stig = dag.trykk.filter((p) => p.retning === "stiger");
		if (!dag.trykk.length) punkter.push(`<li><span class="ft-prikk ft-skinne"></span><span><strong>Lufttrykk:</strong> stabilt (mindre enn 1 hPa på 3 timer).</span></li>`);
		for (const p of fall) punkter.push(`<li><span class="ft-prikk ft-faller"></span><span><strong>${trykkTekst(p)}</strong> – trykkfall før værskifte. Ofte bra for ørret og gjedde; abbor kan bli mindre aktiv.</span></li>`);
		for (const p of stig) punkter.push(`<li><span class="ft-prikk ft-stiger"></span><span>${trykkTekst(p)}</span></li>`);
	}
	if (dag.vind) {
		const v = dag.vind;
		const lister = (l) => l.map(periode).join(", ");
		let tekst;
		if (v.gunstige.length) tekst = `<strong>Lett til moderat vind</strong> (${VIND_GUNSTIG.fra}–${VIND_GUNSTIG.til} m/s) ${lister(v.gunstige)}: krusninger på vannet gjør fisken tryggere, og pålandsvind samler ofte næring langs bredden.`;
		else if (v.maks < VIND_GUNSTIG.fra) tekst = `<strong>Nesten vindstille.</strong> Blankt vann gjør fisken var, så fisk forsiktig.`;
		else tekst = `<strong>Vind:</strong> ingen perioder med lett til moderat vind i dag.`;
		if (v.kraftige.length) tekst += ` <strong>Kraftig vind</strong> (${VIND_KRAFTIG} m/s eller mer) ${lister(v.kraftige)}: mer en sikkerhetssak enn fiske.`;
		punkter.push(`<li><span class="ft-prikk ft-vind-bra"></span><span>${tekst}<small class="muted">I dagslys: snitt ${gradTall(v.snitt)} m/s${v.navn ? ` fra ${v.navn}` : ""}, opp til ${gradTall(v.maks)} m/s. På vannet kan retning og styrke bli en annen enn i varselet.</small></span></li>`);
	}
	if (dag.sky) {
		const pst = dag.sky.snitt;
		const ord = pst < SKY_KLART ? "klart" : pst > SKY_SKYET ? "skyet" : "delvis skyet";
		const råd = pst < SKY_KLART ? "Fisken står ofte dypere eller søker skygge midt på dagen, særlig i klart vann, så grålysning og skumring blir viktigere." : pst > SKY_SKYET ? "Jevnt lys gir ofte mindre sky fisk og mer aktivitet, også midt på dagen." : "Verken klart eller tett skydekke.";
		punkter.push(`<li><span class="ft-prikk ft-sky"></span><span><strong>Skydekke:</strong> ${ord} i dagslys (${gradTall(pst)} %). ${råd}</span></li>`);
	}
	if (dag.kaldt)
		punkter.push(
			`<li><span class="ft-prikk ft-kaldt"></span><span><strong>Kaldt vann:</strong> fisken er treg. Midt på dagen (${tid(dag.kaldtBånd.fra)}–${tid(dag.kaldtBånd.til)}), når vannet er varmest, kan også være bra – i tillegg til grålysning og skumring. Døgnets snitt er ${gradTall(dag.temp.snitt)} °C i lufta, så vannet er trolig kaldt, men vannet henger etter lufta.</span></li>`,
		);
	const hoved = dag.måne.hoved.map((p) => `${periode(p)} (${MÅNE_TYPE[p.type]})`).join(", ");
	const bi = dag.måne.bi.map((p) => `${periode(p)} (${MÅNE_TYPE[p.type]})`).join(", ");
	punkter.push(
		`<li><span class="ft-prikk ft-mane-hoved"></span><span><strong>Måne:</strong> ${hoved ? `lang månetid ${hoved}` : "ingen lang månetid i dag"}${bi ? `; kort månetid ${bi}` : ""}.
			<small class="muted">Månen har svakere faglig belegg enn lys og trykk – bruk den som et ekstra hint.</small></span></li>`,
	);
	return `<ul class="ft-forklaring">${punkter.join("")}</ul>`;
}

// ---------- Tabell ----------
function tabellRad(dag) {
	const dagensDato = iDag();
	const lys = (p) => (dag.tilstand === "midnattssol" ? "Midnattssol" : dag.tilstand === "mørketid" ? "Mørketid" : p ? periode(p) : "–");
	let trykk;
	if (!dag.trykk) trykk = `<span class="muted" title="Ingen værvarsel for denne dagen">–</span>`;
	else if (!dag.trykk.length) trykk = "Stabilt";
	else trykk = dag.trykk.map((p) => `<span class="ft-trykk ${p.retning === "faller" ? "ft-trykk-faller" : "ft-trykk-stiger"}">${p.retning === "faller" ? "↓" : "↑"} ${trykkTekst(p)}</span>`).join("");
	let vær;
	if (!dag.vind && !dag.sky) vær = `<span class="muted" title="Ingen værvarsel for denne dagen">–</span>`;
	else
		vær =
			(dag.vind ? `<span class="ft-tid">Vind ${gradTall(dag.vind.snitt)} m/s${dag.vind.navn ? ` fra ${dag.vind.navn}` : ""} <small>maks ${gradTall(dag.vind.maks)}</small></span>` : "") +
			(dag.sky ? `<span class="ft-tid">Skyer ${gradTall(dag.sky.snitt)} %</span>` : "");
	const måne = (liste) => (liste.length ? liste.map((p) => `<span class="ft-tid">${periode(p)} <small>${MÅNE_TYPE[p.type]}</small></span>`).join("") : "–");
	const celle = (etikett, innhold, klasse = "") => `<td data-label="${etikett}"${klasse ? ` class="${klasse}"` : ""}><div class="ft-celle">${innhold}</div></td>`;
	return `<tr data-dato="${dag.dato}" class="${dag.dato === valgtDato ? "valgt" : ""}">
		<th scope="row"><button type="button" class="ft-dag" data-dato="${dag.dato}" aria-pressed="${dag.dato === valgtDato}">${esc(dagNavn(dag, true))}${dag.dato === dagensDato ? ' <small class="ft-idag">i dag</small>' : ""}</button></th>
		${celle("Grålysning", lys(dag.gråLys), "ft-lys")}
		${celle("Skumring", lys(dag.skumring), "ft-lys")}
		${celle("Lufttrykk", trykk, "ft-trykkcelle")}
		${celle("Vær (dagslys)", vær, "ft-vær")}
		${celle("Måne", `${månefaseSvg(dag.måne.fase, dag.måne.lyst)}<span>${Math.round(dag.måne.lyst * 100)} %</span>`, "ft-fase")}
		${celle("Lang månetid", måne(dag.måne.hoved))}
		${celle("Kort månetid", måne(dag.måne.bi))}
	</tr>`;
}

const GUIDE = `<details class="ft-guide">
	<summary>Slik bruker du Fisketider</summary>
	<p class="muted">Dette er tommelfingerregler fra fiskere, ikke noe fasitsvar. Bruk Fisketider til å velge <em>når</em> du drar, og se på forholdene ved vannet for å velge <em>hvordan</em>.</p>
	<dl>
		<dt>Best i dag</dt><dd>Den store linja øverst er det beste vinduet som ikke er over ennå. Er dagens beste allerede over, står det «Best resten av dagen», og er alle over, gjelder linja i morgen. Under står de andre gode tidene samme dag og det beste vinduet hver av de to neste dagene. Trykk «Vis detaljer» for tidslinja, været time for time, månen og tabellen for tre dager.</dd>
		<dt>Beste vinduer</dt><dd>Øverst i detaljene står dagens gode tider: grålysning, skumring, månen høyest og lavest (lang månetid) og (i kaldt vær) midt på dagen, med været som gjør dem bedre (fallende trykk, lett vind) eller dårligere (kraftig vind). ★ markerer den eller de beste: grålysning og skumring teller mest, månen minst. Er alle like gode, får ingen stjerne. Vær som gjelder hele dagen, står én gang til slutt.</dd>
		<dt>Lys</dt><dd>Grålysning og skumring er ofte de mest pålitelige periodene, særlig for ørret, abbor og gjedde. Fisken er mer aktiv når lyset skifter.</dd>
		<dt>Lufttrykk</dt><dd>Værskifte og ustabilt vær gir ofte godt fiske, særlig for ørret og gjedde, så fallende trykk før et skifte kan være bra. Abbor liker oftere stabilt vær og høytrykk, og kan bli mindre aktiv når trykket faller. Sterkt og raskt stigende trykk gjør ofte fisken kresen.</dd>
		<dt>Vanntemperatur</dt><dd>I kaldt vann (omtrent under 5 °C) er fisken tregere, og midt på dagen, når vannet er varmest, kan også være bra – i tillegg til grålysning og skumring. I varmt sommervann er tidlig morgen og sen kveld best, og fisken står gjerne dypere midt på dagen. Tabellen kjenner bare lufttemperaturen, så sjekk vannet selv hvis du kan.</dd>
		<dt>Vind</dt><dd>Litt vind som kruser overflaten er nesten alltid bra: fisken blir mindre var, og vind inn mot land virvler opp næring, særlig på grunt og klart vann. Helt blankt vann gjør fisken var. Nordavind regnes ofte som minst gunstig, særlig for ørret og røye i fjellet, fordi kald vind gjør insektene mindre aktive, mens sør og sørøst ofte gir best fiske. Er det veldig varmt, kan likevel kald nordavind gjøre sørsiden (pålandsvind) best. Kraftig vind (rundt 10 m/s og mer) er mer en sikkerhetssak. Tabellen viser værvarselets vind. På vannet kan retning og styrke bli en annen på grunn av terreng og bukter, og vinden virker gjerne først noen timer etter at den har skiftet.</dd>
		<dt>Skydekke</dt><dd>Overskyet vær gir jevnt lys, og fisken er mindre var, også midt på dagen. Klarvær og sterk sol gjør ofte fisket tregere midt på dagen, særlig i klare vann, der ørreten trekker dypere eller til skygge. Abbor tåler sol bedre og liker gjerne stabilt vær. Bruk skydekke som et lite pluss, ikke som fasit.</dd>
		<dt>Måne</dt><dd>Lang månetid (±1 time rundt at månen står høyest eller lavest) regnes som sterkest, kort månetid (±30 minutter rundt at den går opp eller ned) som svakere. Månens betydning er likevel svakest dokumentert. Bruk den som et ekstra hint når lys og trykk allerede peker i samme retning.</dd>
	</dl>
	<p class="muted">Sjekk alltid fiskekort og regler for vannet i kartet og under «Regler &amp; kort» før du fisker.</p>
</details>`;

// ---------- Visning ----------
/** Hva norske kilder sier om artene på Karmøy denne måneden, med gytetid (sesong.js). */
function årstidHtml() {
	const måned = new Date().getMonth() + 1;
	return `<h3 class="ft-tittel">Årstiden <small>${MÅNEDER[måned - 1]}</small></h3>
		${sesongListeHtml(SESONGARTER, måned, { medGyting: true })}
		<p class="ft-hint muted">Fra Store norske leksikon (SNL), Norges Jeger- og Fiskerforbund (NJFF) og Lovdata. Ingen av kildene gjelder Karmøy spesielt, og lokale fiskeregler kan ha egne fredningstider.</p>`;
}

function stedHtml() {
	const lat = STED.lat.toLocaleString("nb", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const lng = STED.lng.toLocaleString("nb", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	return `<div class="ft-sted">
		<div><strong>${esc(STED.navn)}</strong> <small class="muted">${lat}° N, ${lng}° Ø</small></div>
		<p class="ft-status muted" role="status" ${status ? "" : "hidden"}>${status}</p>
	</div>`;
}

function tegn() {
	const rot = $("#fisketider-content");
	if (!rot) return;
	const dag = dager.find((d) => d.dato === valgtDato) ?? dager[0];
	rot.innerHTML = `${stedHtml()}
		${dager.length ? svarHtml() : ""}
		<details class="ft-detaljer"${detaljerÅpne ? " open" : ""}>
			<summary><span class="ft-når-lukket">Vis detaljer</span><span class="ft-når-åpen">Skjul detaljer</span> <small>tidslinje, vær, måne og tre dager</small></summary>
			<h3 id="ft-døgn-tittel" class="ft-tittel">Beste huggtider gjennom døgnet <small>${dag ? esc(dagNavn(dag)) : ""}</small></h3>
			<div id="ft-figur" class="ft-figur"></div>
			<div id="ft-forklaring">${dag ? figurForklaring(dag) : ""}</div>
			<h3 class="ft-tittel">Huggtabell – de neste tre dagene</h3>
			<div class="ft-tabell-ramme"><table class="ft-tabell">
				<thead><tr><th scope="col">Dag</th><th scope="col">Grålysning</th><th scope="col">Skumring</th><th scope="col">Lufttrykk</th><th scope="col">Vær</th><th scope="col">Måne</th><th scope="col">Lang månetid</th><th scope="col">Kort månetid</th></tr></thead>
				<tbody>${dager.map(tabellRad).join("")}</tbody>
			</table></div>
			<p class="ft-hint muted">Trykk på en dag for å se døgnfiguren for den dagen. Lang månetid er ±1 time rundt månens høyeste og laveste punkt, kort månetid ±30 minutter rundt opp- og nedgang (i eldre huggtabeller kalt hoved- og biperioder).</p>
		</details>
		${årstidHtml()}
		${GUIDE}
		<p class="kilde">Sol og måne er regnet ut i appen og stemmer til noen minutter. Lufttrykk, temperatur, vind og skydekke: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0).</p>`;
	tegnFigur();
}

/**
 * Tegner figuren i bredden den har fått. Kalles også når panelet skifter størrelse og når
 * «Vis detaljer» åpnes: en lukket figur har ingen bredde og tegnes ikke.
 */
function tegnFigur() {
	const boks = $("#ft-figur");
	const dag = dager.find((d) => d.dato === valgtDato) ?? dager[0];
	if (!boks?.clientWidth || !dag) return;
	figurBredde = Math.max(300, Math.floor(boks.clientWidth));
	boks.innerHTML = vinduBånd(dag) + figurSvg(dag, figurBredde);
}

function oppdaterValgtDag() {
	const dag = dager.find((d) => d.dato === valgtDato);
	if (!dag) return;
	for (const r of document.querySelectorAll("#fisketider-content tbody tr")) {
		const valgt = r.dataset.dato === valgtDato;
		r.classList.toggle("valgt", valgt);
		$("button", r).setAttribute("aria-pressed", String(valgt));
	}
	$("#ft-døgn-tittel small").textContent = dagNavn(dag);
	$("#ft-forklaring").innerHTML = figurForklaring(dag);
	tegnFigur();
}

// ---------- Data ----------
async function last() {
	status = "Henter værvarsel …";
	tegn();
	try {
		varsel = await hentOgLagreVarsel();
		status = "";
	} catch {
		varsel = lagretVarsel();
		status = varsel
			? `Ingen nett akkurat nå. Viser lagret varsel fra ${new Date(varsel.hentet).toLocaleString("nb", { dateStyle: "short", timeStyle: "short" })}.`
			: "Fikk ikke hentet værvarsel (ingen nett?). Sol og måne er regnet ut i appen, men lufttrykk og temperatur mangler.";
	}
	sisteHenting = Date.now();
	bygg();
}

function bygg() {
	const tz = tidssone();
	dager = byggUke({ tidssone: tz, breddegrad: STED.lat, lengdegrad: STED.lng, varsel }, iDag(), ANTALL_DAGER);
	if (!dager.some((d) => d.dato === valgtDato)) valgtDato = dager[0].dato;
	tegn();
}

// ---------- Kort i infoboksen ----------
/** Så mange gode tider vises i infoboksen. */
const KORT_MAKS_TIDER = 3;

/**
 * Én linje med dagens gode tider for et vann ({ lat, lng }) til infoboksen. Bruker et lagret
 * værvarsel hvis Fisketider har hentet ett (for vinden), men henter aldri noe selv, så infoboksen
 * åpnes like raskt med og uten nett. Er alle dagens tider passert, vises morgendagens.
 */
export function fisketidKortHtml(v) {
	const tz = tidssone();
	const lagret = varsel ?? lagretVarsel();
	const nå = Date.now();
	const iDagDato = lokalDato(tz, nå);
	const lag = (dato) => byggDag({ dato, tidssone: tz, breddegrad: v.lat, lengdegrad: v.lng, varsel: lagret });
	let dag = lag(iDagDato);
	let tider = godeTider(dag, nå);
	let når = "i dag";
	if (!tider.length) {
		dag = lag(leggTilDager(iDagDato, 1));
		tider = godeTider(dag, nå);
		når = "i morgen";
	}
	const liste = tider
		.slice(0, KORT_MAKS_TIDER)
		.map((t) => `<span class="ft-kort-tid"><b>${tid(t.fra)}–${tid(t.til)}</b> ${esc(t.grunner.join(", "))}</span>`)
		.join("");
	const vind = dag.vind ? ` Vind ca. ${gradTall(dag.vind.snitt)} m/s${dag.vind.navn ? ` fra ${esc(dag.vind.navn)}` : ""}.` : "";
	// Årstiden for den første arten i vannet som kildene sier noe om (se sesong.js)
	const måned = new Date().getMonth() + 1;
	const art = (v.arter ?? []).find((a) => sesongFor(a, måned) && !sesongFor(a, måned).forbud);
	const sesong = art ? `<span class="ft-kort-sesong">${esc(art[0].toUpperCase() + art.slice(1))} i ${MÅNEDER[måned - 1]}: ${esc(sesongFor(art, måned).tekst)}</span>` : "";
	return `<button type="button" class="ft-kort" data-vis-fisketider aria-label="Gode tider ${når}, åpne Fisketider">
		<span class="ft-kort-tittel">Gode tider ${når}</span>
		<span class="ft-kort-tider">${liste || "Ingen flere i dag."}</span>
		${sesong}
		<span class="ft-kort-mer">${vind ? `${vind.trim()} ` : ""}Se Fisketider ›</span>
	</button>`;
}

// ---------- Oppstart ----------
/** Kalles hver gang panelet åpnes. Første gang hentes varselet; senere bare når det er eldre enn 30 minutter. */
export async function visFisketider() {
	if (lastet && Date.now() - sisteHenting < VARSEL_GYLDIG_MS) {
		bygg(); // «i dag» kan ha skiftet siden sist
		return;
	}
	lastet = true;
	valgtDato = null;
	await last();
}

const rot = $("#fisketider");
rot?.addEventListener("click", (e) => {
	const dagKnapp = e.target.closest("[data-dato]");
	if (dagKnapp) {
		valgtDato = dagKnapp.dataset.dato;
		oppdaterValgtDag();
		$("#ft-figur")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
		return;
	}
});
// «toggle» bobler ikke, så den fanges på vei ned. Figuren tegnes først når detaljene åpnes.
rot?.addEventListener(
	"toggle",
	(e) => {
		if (!e.target.matches?.(".ft-detaljer")) return;
		detaljerÅpne = e.target.open;
		if (detaljerÅpne) tegnFigur();
	},
	true,
);
// Figuren tegnes i pikslene den har, så den må tegnes på nytt når bredden endres
if (rot && "ResizeObserver" in window) {
	new ResizeObserver(() => {
		const b = $("#ft-figur")?.clientWidth;
		if (b && Math.abs(b - figurBredde) > 4) tegnFigur();
	}).observe(rot);
}
