// Halvrealistiske tegninger (sett fra siden, hodet til venstre) av fiskeartene på Karmøy.
// Egne tegninger som inline SVG – ingen eksterne bilder, virker offline.
// viewBox 0 0 120 48. Kroppen har en fargeovergang fra mørk rygg til lys buk (egen gradient per
// tegning, så id-ene er unike på siden), en tynn kontur så lys buk synes på lys bakgrunn, og
// artstrekk som prikker, striper og finner. Ikke helt realistisk: få detaljer, så de også leses
// i liten størrelse (40 px) i loggen.

// ---------- Byggeklosser ----------

/** Fargeovergang rygg → side → buk for kroppen. */
const overgang = (id, { rygg, side, buk }) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
	<stop offset="0" stop-color="${rygg}"/><stop offset=".5" stop-color="${side}"/><stop offset="1" stop-color="${buk}"/></linearGradient></defs>`;

/** Kroppen med fargeovergang og kontur. */
const kropp = (id, d, kontur) => `<path d="${d}" fill="url(#${id})" stroke="${kontur}" stroke-width=".8" stroke-linejoin="round"/>`;

/** Finne med noen tynne finnestråler (stråler: liste av [x1, y1, x2, y2]). */
const finne = (d, farge, stråler = [], opasitet = 0.92) =>
	`<path d="${d}" fill="${farge}" fill-opacity="${opasitet}"/>${stråler
		.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#000" stroke-opacity=".18" stroke-width=".5"/>`)
		.join("")}`;

/** Øye med pupill og et lite lysglimt. */
const øye = (x, y, r = 2.4) =>
	`<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f1e6"/><circle cx="${x - 0.3}" cy="${y}" r="${r * 0.55}" fill="#15171a"/><circle cx="${x - 0.9}" cy="${y - 0.7}" r="${r * 0.2}" fill="#fff"/>`;

/** Gjellelokk (bue bak hodet) og munnlinje. */
const hode = (gjelle, munn) =>
	`<path d="${gjelle}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".9" stroke-linecap="round"/><path d="${munn}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".8" stroke-linecap="round"/>`;

/** Sidelinja langs kroppen. */
const sidelinje = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`;

const prikker = (liste, farge, r, opasitet = 0.75) => liste.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farge}" fill-opacity="${opasitet}"/>`).join("");

// ---------- Laksefisk (ørret, røye, laks) ----------
// Spoleformet kropp, fettfinne, kløftet hale. gaffel = hvor dypt halen er kløftet.
const laksefiskKropp = (gaffel) =>
	`M4 26 C6 20 14 14.5 28 13 C44 11.5 62 12.5 78 16 C86 18 92 20 97 21.5 L113 ${10 - gaffel} Q${110 - gaffel} 18 ${107 - gaffel} 25 Q${110 - gaffel} 32 113 ${40 + gaffel} L97 28.5 C90 31 80 35 66 37 C50 39 30 38 18 35 C10 33 5 30 4 26 Z`;

const laksefisk = (id, farger, { gaffel = 0, finnefarge, flekker = "", bukfinner }) => `${overgang(id, farger)}
	${finne("M46 13.5 C48 7 54 3 60 4 L64 13 Z", finnefarge, [[50, 12, 52, 6], [54, 12, 56, 4.5], [58, 12.5, 60, 4.5]])}
	${finne("M82 16.8 Q85 12.5 88.5 18 Z", finnefarge)}
	${finne(`M98 22 L113 ${10 - gaffel} L${108 - gaffel} 25 L113 ${40 + gaffel} L98 28 Z`, finnefarge, [[100, 23, 111, 13 - gaffel], [102, 25, 108, 25], [100, 27, 111, 37 + gaffel]], 0.5)}
	${finne("M56 37.5 L60 43.5 L65.5 37 Z", bukfinner ?? finnefarge)}
	${finne("M72 35 L76.5 41.5 L83 33.5 Z", bukfinner ?? finnefarge)}
	${kropp(id, laksefiskKropp(gaffel), farger.rygg)}
	${sidelinje("M20 24 C40 22 66 22.5 96 24.5")}
	${flekker}
	${finne("M22 30 Q29 32 35 38 Q27 37 21.5 32.5 Z", bukfinner ?? finnefarge, [[24, 31.5, 31, 36]])}
	${hode("M18 16.5 Q23 25 18.5 33.5", "M4.5 26.5 L12 27.5")}
	${øye(13, 22.5)}`;

// ---------- Tegningene ----------
// Hver tegning er en funksjon av gradient-id-en, så hver svg får sin egen.

const FARGER = {
	ørret: { rygg: "#4f4020", side: "#957c45", buk: "#eadcae" },
	laks: { rygg: "#3d5266", side: "#a3b2bf", buk: "#f1f4f6" },
	røye: { rygg: "#3c4a36", side: "#8c6d4c", buk: "#dc6a2e" },
	gjedde: { rygg: "#33501f", side: "#76963f", buk: "#ebe8c6" },
	abbor: { rygg: "#3f5018", side: "#8b9e3c", buk: "#ebe6bd" },
	ål: { rygg: "#332d1f", side: "#6d6143", buk: "#cdc192" },
	karpe: { rygg: "#5e4614", side: "#b48a36", buk: "#efdc98" },
	fisk: { rygg: "#2f4c63", side: "#6d8da5", buk: "#e1e9ef" },
};

const SILHUETT = {
	ørret: (id) =>
		laksefisk(id, FARGER.ørret, {
			gaffel: -2,
			finnefarge: "#7a6436",
			flekker: `${prikker([[26, 17], [34, 15.5], [42, 18], [52, 16], [60, 18.5], [68, 17.5], [74, 20], [38, 21], [48, 21.5], [30, 20.5]], "#2e2212", 1.3)}
				${[[44, 26], [56, 25.5], [66, 26.5], [36, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#f3e6c4" fill-opacity=".8"/><circle cx="${x}" cy="${y}" r="1.1" fill="#c23a24"/>`).join("")}`,
		}),
	laks: (id) =>
		laksefisk(id, FARGER.laks, {
			gaffel: 3,
			finnefarge: "#56697a",
			flekker: [[36, 16.5], [46, 15.5], [55, 17.5], [64, 16.5], [72, 19]]
				.map(([x, y]) => `<path d="M${x - 0.8} ${y - 0.8} L${x + 0.8} ${y + 0.8} M${x + 0.8} ${y - 0.8} L${x - 0.8} ${y + 0.8}" stroke="#1d2833" stroke-opacity=".75" stroke-width=".7" stroke-linecap="round"/>`)
				.join(""),
		}),
	røye: (id) =>
		laksefisk(id, FARGER.røye, {
			gaffel: 0,
			finnefarge: "#4a5640",
			bukfinner: "#c9512a",
			flekker: `${prikker([[28, 18], [38, 16.5], [48, 18.5], [58, 17], [68, 19], [76, 20], [44, 23], [56, 23.5], [34, 22]], "#f4e2b8", 1.2, 0.8)}
				<path d="M56.2 37.8 L60 43.5 M72.2 35.3 L76.5 41.5 M22 30.3 Q29 32.3 35 38" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`,
		}),
	gjedde: (id) => `${overgang(id, FARGER.gjedde)}
		${finne("M78 17.5 C82 11 88 9 94 10.5 L97.5 21 Z", "#4d6a2a", [[83, 16, 85, 11], [88, 17, 90, 10], [93, 19, 94, 11]])}
		${finne("M80 32 C84 38 90 39.5 95 38 L97.5 28 Z", "#4d6a2a", [[85, 33, 87, 38], [90, 31, 92, 38.5]])}
		${finne("M100 22 L115.5 12 Q118 18 117 24 Q118 30 115.5 36 L100 27 Z", "#4d6a2a", [[102, 23, 115, 15], [102, 24.5, 116.5, 24], [102, 26, 115, 33]], 0.75)}
		${finne("M52 33 L57 39.5 L62.5 33 Z", "#6c8638")}
		${kropp(id, "M2 25 C4 22 10 20.5 18 20 C30 18 46 16.5 62 16.5 C76 16.5 88 18 96 20.5 L101 22 L101 27 C94 30 82 32.5 66 33 C48 33.5 30 32 18 30 C10 29 5 28 2 26.5 Z", FARGER.gjedde.rygg)}
		${sidelinje("M22 24.5 C44 23 70 23 99 24.5")}
		${[[30, 21.5], [40, 20], [50, 21], [60, 19.5], [70, 21], [80, 20.5], [88, 22], [36, 26], [46, 27], [56, 26], [66, 27], [76, 26], [86, 26.5]]
			.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" fill="#eeeac2" fill-opacity=".7"/>`)
			.join("")}
		${finne("M22 28.5 Q28 31 32 35.5 Q25 34 21.5 30.5 Z", "#6c8638")}
		${hode("M21 20.5 Q25 25 21 29.5", "M2 25.6 L15 26.4")}
		${øye(15.5, 22.2, 2.1)}`,
	abbor: (id) => `${overgang(id, FARGER.abbor)}
		${finne("M27 11 L29 2 L32 8 L35 1 L38 7 L41 0.5 L44 6.5 L47 1 L50 7 L53 2.5 L56 9.5 Z", "#5d6a33", [[29, 2, 30, 10], [35, 1, 35.5, 9], [41, 0.5, 41, 8.5], [47, 1, 47, 8.5], [53, 2.5, 53, 9]])}
		<circle cx="51" cy="6.5" r="2.3" fill="#1b2010" fill-opacity=".85"/>
		${finne("M62 11 C66 5.5 74 5.5 80 9 L84.5 17 Z", "#5d6a33", [[66, 10, 68, 6.5], [72, 11, 74, 6.5]])}
		${finne("M96 23 L110 11 Q107.5 20 104.5 27 Q107.5 34 110 42 L96 31 Z", "#6e7d38", [[98, 24, 108.5, 14], [98, 27, 105, 27], [98, 30, 108.5, 39]], 0.85)}
		${finne("M68 40.5 L74.5 47 L80.5 37.5 Z", "#d4612b")}
		${kropp(id, "M5 28 C6 22 10 17 18 13 C26 9 38 7 50 8 C64 9 78 14 88 20 L96.5 23 L96.5 31 C88 35 78 40 64 42.5 C50 44.5 34 44 22 41 C12 38 6 33 5 28 Z", FARGER.abbor.rygg)}
		${[30, 41, 52, 63, 74, 84]
			.map((x, i) => `<path d="M${x} ${10 + i * 0.6} q2.5 ${12 - i} 0 ${24 - i * 3} l-4 -1 q2.2 -${11 - i} 0 -${22 - i * 3} z" fill="#1d260b" fill-opacity=".42"/>`)
			.join("")}
		${finne("M28 41 L33 47.5 L39.5 42 Z", "#d4612b")}
		${finne("M22 31 Q29 33 34 39 Q26 37.5 21 33.5 Z", "#c9a13a", [[24, 32.5, 31, 37.5]])}
		${hode("M20 15.5 Q26 25 20.5 36", "M5.5 28.2 L13 29.5")}
		${øye(15, 24, 2.7)}`,
	ål: (id) => `${overgang(id, FARGER.ål)}
		<path d="M40 24.9 C52 25.4 62 20.9 74 19.9 C86 18.9 98 20.4 108 21.9 C113 22.7 117 23.6 119.6 25 C117 26.8 113 27.8 108 28.2 C98 29 86 29.2 74 29.7 C64 30.2 58 31.8 50 31.8" fill="none" stroke="${FARGER.ål.side}" stroke-opacity=".6" stroke-width="1.3" stroke-linejoin="round"/>
		${kropp(id, "M2 24 C4 21.5 8 20.5 13 21 C22 22 30 25 40 25.5 C52 26 62 21.5 74 20.5 C86 19.5 98 21 108 22.5 C113 23.3 117 24 119 25 C117 26.5 113 27.2 108 27.5 C98 28.3 86 28.5 74 29 C62 29.5 52 31.5 40 31 C30 30.5 22 28 13 27.5 C8 27.3 4 26.5 2 26 Z", FARGER.ål.rygg)}
		${sidelinje("M14 24.4 C26 25.6 32 28 40 28.2 C54 28.6 62 24.6 74 24.6 C90 24.4 104 25 116 25")}
		${finne("M14.5 25.5 Q18 21.5 20 26 Q17.5 27.5 14.5 25.5 Z", FARGER.ål.side)}
		${hode("M12 22 Q13.5 24.3 12 27", "M2 25 L6 25.4")}
		${øye(6, 23.4, 1.5)}`,
	karpe: (id) => `${overgang(id, FARGER.karpe)}
		${finne("M42 7 L49 0.5 L88 12 L89.5 18 Z", "#7a5a1c", [[49, 0.5, 50, 6], [56, 2.6, 57, 7], [64, 5, 65, 9], [72, 7.3, 73, 11], [80, 9.6, 81, 13.5]])}
		${finne("M97 23.5 L111 12 Q108.5 21 106 28 Q108.5 35 111 44 L97 32 Z", "#8d6a24", [[99, 25, 109.5, 15], [99, 28, 106, 28], [99, 31, 109.5, 41]], 0.85)}
		${finne("M70 42.5 L76 48 L82.5 38.5 Z", "#8d6a24")}
		${finne("M42 45.5 L47 48 L54 45.5 Z", "#8d6a24")}
		${kropp(id, "M8 28 C8 21 12 15 20 11 C30 6 44 4.5 58 6 C72 7.5 84 13 92 20 L98 23.5 L98 32 C90 38 78 44 62 46 C46 47.5 30 46 20 42 C12 38.5 8 34 8 28 Z", FARGER.karpe.rygg)}
		${[0, 1, 2, 3, 4]
			.flatMap((rad) => [0, 1, 2, 3, 4, 5].map((kol) => [32 + kol * 10 + (rad % 2) * 5, 13 + rad * 6.5]))
			.filter(([x, y]) => x < 92 - Math.abs(y - 26) * 0.6 && x > 26 + Math.abs(y - 26) * 0.4)
			.map(([x, y]) => `<path d="M${x} ${y - 3} a3.4 3.4 0 0 1 0 6.8" fill="none" stroke="#3a2a08" stroke-opacity=".3" stroke-width=".7"/>`)
			.join("")}
		${sidelinje("M24 25 C44 24 70 24.5 96 27")}
		${finne("M24 33 Q31 35 36 41 Q28 39.5 23 35.5 Z", "#a88234", [[26, 34.5, 33, 39.5]])}
		<path d="M9.5 30.5 q-3.5 2 -5.5 6.5 M11 31.5 q-1.5 2.5 -2 5" fill="none" stroke="${FARGER.karpe.rygg}" stroke-width="1.1" stroke-linecap="round"/>
		${hode("M23 13 Q29 25 23.5 40", "M8.3 28.5 L13 29.5")}
		${øye(17.5, 23.5, 2.5)}`,
	fisk: (id) => `${overgang(id, FARGER.fisk)}
		${finne("M46 12.5 C48 7 54 4 60 5 L65 13 Z", "#4a6880", [[51, 12, 53, 6], [56, 12, 58, 5.5]])}
		${finne("M99 23 L112 12 L108 25 L112 38 L99 28 Z", "#4a6880", [[101, 24, 110.5, 15], [101, 25.5, 108, 25.5], [101, 27, 110.5, 35]], 0.6)}
		${finne("M60 36 L65 43 L71 35 Z", "#4a6880")}
		${kropp(id, "M6 26 C12 15.5 28 11.5 48 11.5 C64 11.5 78 15 90 21 L100 23 L100 28 L90 30 C78 36 62 39 46 38 C28 37 12 34 6 26 Z", FARGER.fisk.rygg)}
		${sidelinje("M22 24 C44 22.5 70 23 98 25")}
		${finne("M26 30 Q32 32 37 37.5 Q30 36.5 25.5 32.5 Z", "#4a6880", [[28, 31.5, 34, 36]])}
		${hode("M21 16 Q26 25 21.5 33.5", "M6.2 26.3 L13 27.3")}
		${øye(15.5, 22.5)}`,
};

/** Hovedfarge per art (brukes som currentColor og i fallback) – mellomtoner som synes i lyst og mørkt tema. */
const FARGE = { ørret: "#8a7340", røye: "#b0563a", laks: "#6d7f8f", gjedde: "#5f7d3a", abbor: "#6f7f2a", ål: "#8a7a5c", karpe: "#a07d2c", fisk: "#4f6f86" };

/** Relativ størrelse: gjedde og laks størst, karpe minst, de andre i midten. */
const STØRRELSE = { gjedde: 1, laks: 1, ørret: 0.6, røye: 0.6, abbor: 0.6, ål: 0.6, fisk: 0.6, karpe: 0.4 };

const ALIAS = { aure: "ørret", "sjøørret": "laks", "sjøaure": "laks", "regnbueørret": "ørret", "røyr": "røye", "ål": "ål", "al": "ål" };

/** Hvilken silhuett passer arten? Ukjente arter får en generell fisk. */
export function silhuettNøkkel(art) {
	const n = String(art ?? "").trim().toLowerCase();
	if (SILHUETT[n]) return n;
	if (ALIAS[n]) return ALIAS[n];
	for (const k of Object.keys(SILHUETT)) if (n.includes(k)) return k;
	return "fisk";
}

// ---------- Animasjon per art ----------
// Hver art har én fast animasjon i infoboksen (eieren 2026-12-16). Selve bevegelsen står i
// style.css under «Silhuetter av fiskeartene»; her ligger bare hvilken animasjon arten har, og de
// små ekstra figurene (plask, flue, bobler). De er usynlige (opacity 0) til CSS-animasjonen viser
// dem, så de synes aldri i lister uten animasjon.

/** Animasjon per silhuett: hopp, flue (snapper etter flue), lur (gjedde), bobler eller svøm. */
const ANIMASJON = { laks: "hopp", ørret: "flue", abbor: "flue", gjedde: "lur", røye: "bobler", karpe: "bobler", ål: "bobler", fisk: "svøm" };

/** Munnen (x, y i viewBox) per silhuett: der fluen forsvinner og boblene starter. */
const MUNN = { ørret: [4, 26], røye: [4, 26], laks: [4, 26], gjedde: [2, 25], abbor: [6, 28], ål: [2, 25], karpe: [8, 28], fisk: [6, 26] };

const VANNFARGE = "#4a90c2";

/** Ekstra SVG-figurer for animasjonen, tegnet i samme koordinater som silhuetten. */
function animasjonsFigurer(k) {
	const [mx, my] = MUNN[k];
	const anim = ANIMASJON[k];
	if (anim === "hopp")
		return `<g class="art-plask" opacity="0" fill="${VANNFARGE}" stroke="${VANNFARGE}">
			<ellipse cx="60" cy="44" rx="16" ry="3" fill="none" stroke-width="1.6"/>
			<circle class="art-dråpe" cx="48" cy="42" r="2.4" stroke="none"/>
			<circle class="art-dråpe" cx="60" cy="40" r="2.6" stroke="none"/>
			<circle class="art-dråpe" cx="72" cy="42" r="2.4" stroke="none"/></g>`;
	if (anim === "flue")
		return `<g class="art-flue" opacity="0" style="transform-origin:${mx}px ${my - 2}px">
			<ellipse cx="${mx - 1}" cy="${my - 5}" rx="2.6" ry="1.6" fill="${VANNFARGE}" fill-opacity=".6"/>
			<ellipse cx="${mx + 2}" cy="${my - 5}" rx="2.6" ry="1.6" fill="${VANNFARGE}" fill-opacity=".6"/>
			<circle class="art-flue-kropp" cx="${mx}" cy="${my - 2}" r="2.8"/></g>`;
	if (anim === "bobler")
		return [0, 1, 2]
			.map((i) => `<circle class="art-boble" cx="${mx + i * 3}" cy="${my - 3 - i}" r="${3.4 - i * 0.6}" fill="none" stroke="${VANNFARGE}" stroke-width="1.2" opacity="0"/>`)
			.join("");
	return "";
}

/** Rolige bobler som alle artene slipper av og til så lenge infoboksen er åpen (eieren 2026-12-16). */
function roBobler(k) {
	const [mx, my] = MUNN[k];
	return `<g class="art-ro" fill="none" stroke="${VANNFARGE}" stroke-width="1.2">${[0, 1]
		.map((i) => `<circle cx="${mx + i * 3}" cy="${my - 3 - i}" r="${3 - i * 0.7}" opacity="0"/>`)
		.join("")}</g>`;
}

/** Teller for unike gradient-id-er (flere tegninger av samme art kan stå på siden samtidig). */
let tegningNr = 0;

/**
 * SVG-silhuett for arten. størrelse = bredden til den største arten (gjedde/laks);
 * de andre tegnes mindre etter STØRRELSE, sentrert i en boks med fast bredde så
 * lister og navn står på linje.
 */
export function artSvg(art, størrelse = 96) {
	const k = silhuettNøkkel(art);
	const b = Math.round(størrelse * STØRRELSE[k]);
	const id = `art-farge-${++tegningNr}`;
	return `<span class="art-boks" style="width:${størrelse}px;height:${Math.round(størrelse * 0.4)}px"><svg class="art-svg" viewBox="0 0 120 48" width="${b}" height="${Math.round(b * 0.4)}" fill="${FARGE[k]}" color="${FARGE[k]}" role="img" aria-label="${k === "fisk" ? "Fisk" : k}" data-anim="${ANIMASJON[k]}"><g class="art-fisk">${SILHUETT[k](id)}</g>${animasjonsFigurer(k)}${roBobler(k)}</svg></span>`;
}
