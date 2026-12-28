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
	`<path d="${d}" fill="${farge}" fill-opacity="${opasitet}" stroke="${farge}" stroke-opacity="${opasitet}" stroke-width=".8" stroke-linejoin="round"/>${stråler
		.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#000" stroke-opacity=".18" stroke-width=".5"/>`)
		.join("")}`;

/** Hvitt øye, som i en tegnefilm. Artene som er tegnet etter plansjen, har artens egen irisfarge. */
const ØYEHVITT = "#f4f1e6";

/**
 * Øye med pupill og et lite lysglimt. Egen gruppe med midtpunkt og radius (data-oye), så
 * tegnefilmen (artfilm.js) kan flytte pupillen og blunke. kant: mørk ring rundt en farget iris.
 */
const øye = (x, y, r = 2.4, { iris = ØYEHVITT, kant } = {}) =>
	`<g class="art-øye" data-oye="${x} ${y} ${r}"><circle cx="${x}" cy="${y}" r="${r}" fill="${iris}"${kant ? ` stroke="${kant}" stroke-width=".5"` : ""}/><g class="art-pupill"><circle cx="${x - 0.3}" cy="${y}" r="${r * 0.55}" fill="#15171a"/><circle cx="${x - 0.9}" cy="${y - 0.7}" r="${r * 0.2}" fill="#fff"/></g></g>`;

/** Brystfinnen: egen gruppe, så tegnefilmen kan vifte med den rundt festet (første punkt i tegningen). */
const bryst = (finneHtml) => `<g class="art-bryst">${finneHtml}</g>`;

/** Ryggfinne: egen gruppe, så tegnefilmen kan reise og legge den (fra festet, første punkt i tegningen). */
const rygg = (finneHtml) => `<g class="art-rygg">${finneHtml}</g>`;

/** Halefinnen: egen gruppe, så tegnefilmen kan spile den ut og klemme den sammen fra haleroten. */
const hale = (finneHtml) => `<g class="art-hale">${finneHtml}</g>`;

/** Gjellelokk (bue bak hodet) og munnlinje. */
const hode = (gjelle, munn) =>
	`<path d="${gjelle}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".9" stroke-linecap="round"/><path d="${munn}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".8" stroke-linecap="round"/>`;

/** Sidelinja langs kroppen. */
const sidelinje = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`;

const prikker = (liste, farge, r, opasitet = 0.75) => liste.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farge}" fill-opacity="${opasitet}"/>`).join("");

/** Mange runde prikker i én figur (billigere å tegne enn én sirkel per prikk når kroppen bølger). */
const prikkestrøk = (liste, farge, bredde, opasitet = 1) =>
	`<path d="${liste.map(([x, y]) => `M${x} ${y}h0`).join("")}" fill="none" stroke="${farge}" stroke-opacity="${opasitet}" stroke-width="${bredde}" stroke-linecap="round"/>`;

// ---------- Laksefisk (røye, laks) ----------
// Spoleformet kropp, fettfinne, kløftet hale. gaffel = hvor dypt halen er kløftet.
const laksefiskKropp = (gaffel) =>
	`M4 26 C6 20 14 14.5 28 13 C44 11.5 62 12.5 78 16 C86 18 92 20 97 21.5 C102 19 107 ${14 - gaffel} 110.5 ${11 - gaffel} Q113.5 ${8.5 - gaffel} 113.2 ${11.5 - gaffel} Q${110.5 - gaffel} 18 ${107 - gaffel} 25 Q${110.5 - gaffel} 32 113.2 ${38.5 + gaffel} Q113.5 ${41.5 + gaffel} 110.5 ${39 + gaffel} C107 ${34 + gaffel} 102 31 97 28.5 C90 31 80 35 66 37 C50 39 30 38 18 35 C10 33 5 30 4 26 Z`;

const laksefisk = (id, farger, { gaffel = 0, finnefarge, flekker = "", bukfinner, øyeR = 2.4 }) => `${overgang(id, farger)}
	${rygg(finne("M46 13.5 C48 7.5 53 3.5 57.5 3.5 Q61 3.6 61.8 7 L64 13 Z", finnefarge, [[50, 12, 52, 6], [54, 12, 56, 4.5], [58, 12.5, 60, 4.5]]))}
	${rygg(finne("M82 16.8 Q84.5 13 86.5 14.5 Q87.8 15.8 88.5 18 Z", finnefarge))}
	${hale(finne(`M98 22 L111 ${11.5 - gaffel} L${108 - gaffel} 25 L111 ${38.5 + gaffel} L98 28 Z`, finnefarge, [[100, 23, 111, 13 - gaffel], [102, 25, 108, 25], [100, 27, 111, 37 + gaffel]], 0.5))}
	${finne("M58.2 37.4 Q56 37.5 57.2 39.3 L58.8 41.7 Q60 43.5 61.4 41.8 L64.1 38.7 Q65.5 37 63.3 37.1 Z", bukfinner ?? finnefarge)}
	${finne("M74.2 34.7 Q72 35 73.3 36.8 L75.2 39.7 Q76.5 41.5 77.9 39.8 L81.6 35.2 Q83 33.5 80.8 33.8 Z", bukfinner ?? finnefarge)}
	${kropp(id, laksefiskKropp(gaffel), farger.rygg)}
	${sidelinje("M20 24 C40 22 66 22.5 96 24.5")}
	${flekker}
	${bryst(finne("M22 30 Q29 32 33.5 36.5 Q34.5 38.2 32 37.6 Q26.5 36.3 21.5 32.5 Z", bukfinner ?? finnefarge, [[24, 31.5, 31, 36]]))}
	${hode("M18 16.5 Q23 25 18.5 33.5", "M4.5 26.5 L12 27.5")}
	${øye(13, 22.5, øyeR)}`;

// ---------- Tegningene ----------
// Hver tegning er en funksjon av gradient-id-en, så hver svg får sin egen.

const FARGER = {
	ørret: { rygg: "#4a4420", side: "#c8932f", buk: "#f6b944" },
	laks: { rygg: "#3d5266", side: "#a3b2bf", buk: "#f1f4f6" },
	røye: { rygg: "#3c4a36", side: "#8c6d4c", buk: "#dc6a2e" },
	gjedde: { rygg: "#33501f", side: "#76963f", buk: "#ebe8c6" },
	abbor: { rygg: "#2f3d22", side: "#a9ad6c", buk: "#f5eed6" },
	ål: { rygg: "#332d1f", side: "#6d6143", buk: "#cdc192" },
	karpe: { rygg: "#5e4614", side: "#b48a36", buk: "#efdc98" },
	stingsild: { rygg: "#45431f", side: "#b2b192", buk: "#f4f3ec" },
	// Sjøfisk (vises når «Sjøfiske fra land» er slått på, og for fangster i sjøen)
	torsk: { rygg: "#4f4a2a", side: "#9a8a55", buk: "#efe8d2" },
	lyr: { rygg: "#4a3f24", side: "#a38b4f", buk: "#e9dfc3" },
	sei: { rygg: "#2d3a34", side: "#6f7f78", buk: "#d9dfdc" },
	makrell: { rygg: "#1f5a6e", side: "#6a9fb0", buk: "#eef3f5" },
	leppefisk: { rygg: "#3e5a3a", side: "#7f8c4c", buk: "#d9a46a" },
	flyndre: { rygg: "#6a5a3e", side: "#8f7c56", buk: "#a8946a" },
	steinbit: { rygg: "#3a3e44", side: "#7a8088", buk: "#c8ccd0" },
	horngjel: { rygg: "#1f5a52", side: "#6fa89a", buk: "#eef4f0" },
	fisk: { rygg: "#2f4c63", side: "#6d8da5", buk: "#e1e9ef" },
};

// Ørretens prikker: mørke på hode, rygg og sider, og røde med lys ring langs sida
const ØRRET_MØRKE = [[10.5, 23.4], [14.6, 19.2], [17.8, 17.8], [19.6, 21], [21.4, 17], [23, 24], [24.6, 19.6], [25.4, 27], [27, 15.6], [31, 14.4], [31.6, 18], [34.6, 15.8], [35.6, 20.4], [38, 13.6], [39.4, 17.6], [42, 14.8], [43.6, 19.4], [46, 13.2], [47.4, 16.8], [50.4, 14.4], [51.6, 19], [54, 13.4], [55.6, 16.8], [58.4, 14.4], [60, 19], [62, 15.8], [65, 17.8], [67.4, 15.6], [69.4, 19.6], [72, 17.2], [75.4, 19.4], [78, 17.8], [81, 20.4], [84.4, 19.8], [88, 21.6], [92, 21.4]];
const ØRRET_RØDE = [[33.4, 24], [38.6, 27.4], [41.4, 23], [46, 26], [49.4, 22.6], [52.6, 28], [56.4, 24.2], [61, 26.6], [64.4, 22.8], [68.4, 26.2], [73, 23.4], [77, 26.6], [81.4, 24], [86.4, 26], [91, 24.6]];

const SILHUETT = {
	// Ørret etter plansjen (eieren 2026-12-18): gyllen med oransje buk og finner, mørke prikker også på
	// hodet og ryggfinnen, røde prikker med lys ring, bred haleror og en hale som er nesten rett bak
	ørret: (id) => `${overgang(id, FARGER.ørret)}
		${rygg(finne("M47 12.6 C49 7.4 52.6 3 56 2.6 Q59.4 3 60.8 7 L62.6 13.6 Z", "#6d6430", [[51, 11.6, 53.4, 5.4], [55, 11.6, 56.6, 4], [59, 12, 59.4, 5.6]]) + prikkestrøk([[52.4, 8.4], [55.6, 6.4], [57.6, 9.6], [54.4, 10.6]], "#2a2412", 1.2, 0.8))}
		${rygg(finne("M82 18 Q84 13.6 86.6 14 Q88.6 14.8 88 19 Z", "#b9772a"))}
		${hale(finne("M98 20.4 C102 18.6 107.6 14.4 111 11.8 Q113.4 10.6 113.4 13.4 Q112.4 19 112.4 25 Q112.4 31 113.4 36.6 Q113.4 39.4 111 38.2 C107.6 35.6 102 31.4 98 29.6 Z", "#6a5a2a", [[101, 22, 111.6, 14.4], [101, 23.8, 111.4, 20.6], [101, 25, 111.4, 25.4], [101, 26.4, 111.4, 30.2], [101, 28, 111.6, 35.6]], 0.95))}
		${finne("M56 35.6 Q56.4 39.6 60 42.4 Q64 44 66 41 Q67 37.4 66 34.6 Z", "#dd8a2c", [[59, 36.4, 61, 41.4], [62.4, 36, 64, 41.4]])}
		${finne("M72.6 33.4 Q74.4 38.6 78.6 41.2 Q83.4 42.6 85.4 38.6 Q86.4 34 85 30 Z", "#dd8a2c", [[76.4, 33.6, 79.4, 40], [80.4, 32.6, 82.6, 39.6]])}
		${kropp(id, "M4 26.4 C7 21.4 14 16.8 24 14 C34 11.4 46 11 58 12.4 C72 14 86 18 98 20.2 Q100.6 25 98 29.8 C88 30.8 78 33.6 67 35.8 C53 38.2 38 38.4 26 36.4 C16 34.6 8 32 5 29.6 Q3.4 28 4 26.4 Z", "#5a4a1c")}
		${prikkestrøk(ØRRET_MØRKE, "#231d0e", 1.6, 0.85)}
		${prikkestrøk(ØRRET_RØDE, "#fbeed2", 3.4, 0.9)}${prikkestrøk(ØRRET_RØDE, "#c22d22", 1.8)}
		${bryst(finne("M30 30.6 Q36 29.8 41 32.6 Q43 34.4 40.6 35.6 Q34.6 36.6 30.4 33.6 Z", "#a5682c", [[32.4, 32, 40, 33.4], [32.4, 33, 38.6, 35]]))}
		${hode("M26 16.6 Q31 25 26.4 34.6", "M4.4 27.6 L15.6 29.4")}
		${øye(14, 23, 1.8, { iris: "#c98a35", kant: "#2a2412" })}`,
	laks: (id) =>
		laksefisk(id, FARGER.laks, {
			gaffel: 3,
			øyeR: 1.7, // laksen tegnes størst, så øyet må være mindre i viewBox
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
				<path d="M56.2 37.8 L60 43.5 M72.2 35.3 L76.5 41.5 M22 30.3 Q29 32.3 33.5 36.7" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`,
		}),
	gjedde: (id) => `${overgang(id, FARGER.gjedde)}
		${rygg(finne("M78 17.5 C82 11.5 87 9.2 92 9.8 Q95 10.5 95.6 13.5 L97.5 21 Z", "#4d6a2a", [[83, 16, 85, 11], [88, 17, 90, 10], [93, 19, 94, 11]]))}
		${finne("M80 32 C84 37.5 88.5 39 92.5 38.6 Q95.4 38 95.8 35 L97.5 28 Z", "#4d6a2a", [[85, 33, 87, 38], [90, 31, 92, 38.5]])}
		${hale(finne("M100 22 C105 18 110 13.5 113.5 12.3 Q117.5 11.4 117.6 15.5 Q117.6 20 116.6 24 Q117.6 28 117.6 32.5 Q117.5 36.6 113.5 35.7 C110 34.5 105 30 100 27 Z", "#4d6a2a", [[102, 23, 115, 15], [102, 24.5, 116.5, 24], [102, 26, 115, 33]], 0.75))}
		${finne("M54.2 33 Q52 33 53.3 34.7 L55.7 37.8 Q57 39.5 58.4 37.8 L61.1 34.7 Q62.5 33 60.3 33 Z", "#6c8638")}
		${kropp(id, "M2 25 C4 22 10 20.5 18 20 C30 18 46 16.5 62 16.5 C76 16.5 88 18 96 20.5 L101 22 L101 27 C94 30 82 32.5 66 33 C48 33.5 30 32 18 30 C10 29 5 28 2 26.5 Z", FARGER.gjedde.rygg)}
		${sidelinje("M22 24.5 C44 23 70 23 99 24.5")}
		${[[30, 21.5], [40, 20], [50, 21], [60, 19.5], [70, 21], [80, 20.5], [88, 22], [36, 26], [46, 27], [56, 26], [66, 27], [76, 26], [86, 26.5]]
			.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" fill="#eeeac2" fill-opacity=".7"/>`)
			.join("")}
		${bryst(finne("M22 28.5 Q28 31 31 34.2 Q32 35.8 29.6 35.2 Q24.6 33.6 21.5 30.5 Z", "#6c8638"))}
		${hode("M21 20.5 Q25 25 21 29.5", "M2 25.6 L15 26.4")}
		${øye(15.5, 22.2, 1.6)}`,
	// Abbor etter plansjen (eieren 2026-12-18): spiss snute og pukkel i nakken, stor, piggete ryggfinne
	// med svart flekk bakerst, mørke tverrbånd som smalner nedover, rød hale og røde bukfinner
	abbor: (id) => `${overgang(id, FARGER.abbor)}
		${rygg(finne("M28 14 L27.4 6.4 L30 6 L31.4 2.8 L33.6 4 L35.6 1.2 L37.8 2.8 L40 0.8 L42 2.6 L44.4 1.2 L46.2 3.2 L48.6 2.2 L50.2 4.4 L52.4 3.8 L54 6 L56.4 6 L57.6 8.4 L60 9 L62 13.6 Z", "#85786a", [[31.4, 3.4, 32.4, 12], [35.6, 1.8, 36, 11.4], [40, 1.4, 40, 11], [44.4, 1.8, 44, 11], [48.6, 2.8, 48, 11], [52.4, 4.4, 51.6, 11.4], [56.4, 6.6, 55.6, 12]]) + `<path d="M55.6 12.6 L56.6 6.8 L60 9 L61.8 13.4 Z" fill="#1c2018" fill-opacity=".9"/>`)}
		${rygg(finne("M64.4 14.4 C66 9.4 68.6 5.6 71.4 5 Q77 7 80 12 Q82 15.6 82.6 20.4 Z", "#85786a", [[68, 14.4, 70.6, 6.8], [72, 15.6, 74, 7.6], [76, 17, 78, 11]]))}
		${hale(finne("M93.6 24 C98.6 22.4 105 18.4 109 15.6 Q111.6 14.4 111 17.2 Q107.4 22.4 105.8 27.8 Q107.2 33.6 110 38.8 Q110.6 41.6 108 40.4 C104 37.4 98.6 33.2 93.6 31.4 Z", "#c62a2c", [[97, 25.4, 109, 17.4], [97, 27.8, 105, 27.8], [97, 30, 108, 38.6]], 0.95))}
		${finne("M68 34.4 Q70 39.6 74 43 Q77.6 44.4 79.6 41 Q81.4 36.4 81 31 Z", "#d2502e", [[72, 35, 75, 42], [76, 33.8, 78, 41.4]])}
		${finne("M36.6 37 Q38 42 42 46 Q46.4 47.8 48.4 44 Q49.4 40.4 48.4 36.6 Z", "#e03a2e", [[40.4, 38, 43.4, 45.4], [44.4, 38, 46.2, 45]])}
		${kropp(id, "M5.4 29 C9 25.4 14 23 18.4 20.6 C22 17.8 25 14.8 30 13.2 C38 11 50 11 60 12.8 C70 14.8 80 20.4 94 24 L94 31.4 C86 31.2 78 32.6 70 35 C60 37.8 48 38.8 38 38.4 C27 38 14 35.4 7 32.4 Q4.4 30.8 5.4 29 Z", FARGER.abbor.rygg)}
		${[[34, 12, 22], [43, 11.6, 23], [52, 11.8, 21.6], [61, 13, 19.4], [70, 15.8, 15.6], [79, 19.4, 11.4], [87, 22.2, 8]]
			.map(([x, y, h]) => `<path d="M${x - 2.4} ${y + 0.4} L${x + 2.4} ${y + 0.8} Q${x + 2.2} ${y + h * 0.6} ${x + 0.4} ${y + h} Q${x - 1.8} ${y + h * 0.6} ${x - 2.4} ${y + 0.4} Z" fill="#1d2a1c" fill-opacity=".72"/>`)
			.join("")}
		${bryst(finne("M32 29 Q39 27.6 45 30.4 Q47.4 32.4 45 34 Q38 35.6 32.4 32.6 Z", "#d08a4e", [[34.4, 30.4, 44, 31.4], [34.4, 31.8, 42.6, 33.8]], 0.9))}
		${hode("M26.4 18 Q32 27 27 36", "M5.6 30.2 L13.6 31")}
		${øye(15.4, 25.4, 1.8, { iris: "#c9a34a", kant: "#1c2018" })}`,
	ål: (id) => `${overgang(id, FARGER.ål)}
		<path d="M40 24.9 C52 25.4 62 20.9 74 19.9 C86 18.9 98 20.4 108 21.9 C113 22.7 117 23.6 119.6 25 C117 26.8 113 27.8 108 28.2 C98 29 86 29.2 74 29.7 C64 30.2 58 31.8 50 31.8" fill="none" stroke="${FARGER.ål.side}" stroke-opacity=".6" stroke-width="1.3" stroke-linejoin="round"/>
		${kropp(id, "M2 24 C4 21.5 8 20.5 13 21 C22 22 30 25 40 25.5 C52 26 62 21.5 74 20.5 C86 19.5 98 21 108 22.5 C113 23.3 117 24 119 25 C117 26.5 113 27.2 108 27.5 C98 28.3 86 28.5 74 29 C62 29.5 52 31.5 40 31 C30 30.5 22 28 13 27.5 C8 27.3 4 26.5 2 26 Z", FARGER.ål.rygg)}
		${sidelinje("M14 24.4 C26 25.6 32 28 40 28.2 C54 28.6 62 24.6 74 24.6 C90 24.4 104 25 116 25")}
		${finne("M14.5 25.5 Q17.5 22 19.4 24.4 Q20.4 26.2 18 26.6 Q16 26.8 14.5 25.5 Z", FARGER.ål.side)}
		${hode("M12 22 Q13.5 24.3 12 27", "M2 25 L6 25.4")}
		${øye(6, 23.4, 1.5)}`,
	karpe: (id) => `${overgang(id, FARGER.karpe)}
		${rygg(finne("M44.1 7.5 Q42 7 43.6 5.5 L47.4 2 Q49 0.5 51.1 1.1 L85.9 11.4 Q88 12 88.5 14.1 L89 15.9 Q89.5 18 87.4 17.5 Z", "#7a5a1c", [[49, 0.5, 50, 6], [56, 2.6, 57, 7], [64, 5, 65, 9], [72, 7.3, 73, 11], [80, 9.6, 81, 13.5]]))}
		${hale(finne("M97 23.5 C101 19.5 105.5 15 109 12.8 Q111.8 11.4 111.2 14.6 Q108.5 21 106 28 Q108.5 35 111.2 41.4 Q111.8 44.6 109 43.2 C105.5 41 101 36 97 32 Z", "#8d6a24", [[99, 25, 109.5, 15], [99, 28, 106, 28], [99, 31, 109.5, 41]], 0.85))}
		${finne("M72.1 41.8 Q70 42.5 71.6 44 L74.4 46.5 Q76 48 77.2 46.2 L81.3 40.3 Q82.5 38.5 80.4 39.2 Z", "#8d6a24")}
		${finne("M44.2 45.5 Q42 45.5 44 46.5 L45 47 Q47 48 49.1 47.3 L51.9 46.2 Q54 45.5 51.8 45.5 Z", "#8d6a24")}
		${kropp(id, "M8 28 C8 21 12 15 20 11 C30 6 44 4.5 58 6 C72 7.5 84 13 92 20 L98 23.5 L98 32 C90 38 78 44 62 46 C46 47.5 30 46 20 42 C12 38.5 8 34 8 28 Z", FARGER.karpe.rygg)}
		${[0, 1, 2, 3, 4]
			.flatMap((rad) => [0, 1, 2, 3, 4, 5].map((kol) => [32 + kol * 10 + (rad % 2) * 5, 13 + rad * 6.5]))
			.filter(([x, y]) => x < 92 - Math.abs(y - 26) * 0.6 && x > 26 + Math.abs(y - 26) * 0.4)
			.map(([x, y]) => `<path d="M${x} ${y - 3} a3.4 3.4 0 0 1 0 6.8" fill="none" stroke="#3a2a08" stroke-opacity=".3" stroke-width=".7"/>`)
			.join("")}
		${sidelinje("M24 25 C44 24 70 24.5 96 27")}
		${bryst(finne("M24 33 Q31 35 34.6 39.4 Q35.6 41.2 33.2 40.6 Q27.6 39.2 23 35.5 Z", "#a88234", [[26, 34.5, 33, 39.5]]))}
		<path d="M9.5 30.5 q-3.5 2 -5.5 6.5 M11 31.5 q-1.5 2.5 -2 5" fill="none" stroke="${FARGER.karpe.rygg}" stroke-width="1.1" stroke-linecap="round"/>
		${hode("M23 13 Q29 25 23.5 40", "M8.3 28.5 L13 29.5")}
		${øye(17.5, 23.5, 2.5)}`,
	// ---------- Sjøfisk ----------
	// Torsk: kraftig forkropp, tre ryggfinner og to gattfinner, skjeggtråd under haken, marmorert
	// brungrønn rygg og en lys sidelinje som buer over brystfinnen.
	torsk: (id) => `${overgang(id, FARGER.torsk)}
		${rygg(finne("M34 12.4 C37 6 44 5 48 11.6 Z", "#6b6138", [[38, 11, 40, 7], [43, 11, 44, 6.5]]))}
		${rygg(finne("M54 12.6 C58 7.4 66 7.4 70 14 Z", "#6b6138", [[58, 12.5, 60, 9], [64, 13, 65, 9]]))}
		${rygg(finne("M76 16.2 C80 11.8 87 12.2 92 18.8 Z", "#6b6138", [[80, 16, 82, 13], [86, 17, 87, 14]]))}
		${hale(finne("M99 22 C103 20 108 17 113 15.6 Q115.5 15 115.3 18 L114.6 25 L115.3 32 Q115.5 35 113 34.4 C108 33 103 30 99 28 Z", "#6b6138", [[101, 23, 113, 17.5], [101, 25, 114, 25], [101, 27, 113, 32.5]], 0.85))}
		${finne("M56 36.6 C60 41 66 41 70 35.2 Z", "#6b6138")}
		${finne("M76 33.8 C80 38 86 37.6 91 31 Z", "#6b6138")}
		${kropp(id, "M4 25 C6 18 14 13 28 12 C44 11 62 12.5 78 16 C88 18.5 95 21 100 22.5 L100 27.5 C94 29.5 86 32 76 34 C62 37 44 38 28 37 C14 36 6 31 4 25 Z", FARGER.torsk.rygg)}
		${prikker([[24, 16], [32, 14.6], [40, 15.6], [48, 14.4], [56, 16.6], [64, 16], [72, 18.6], [80, 19.6], [88, 21.4], [36, 19.6], [52, 19.4], [68, 21.4], [44, 22.6]], "#2e2a14", 1.5, 0.45)}
		<path d="M16 22.6 C26 18.4 42 18.6 54 21.6 C66 24.4 84 24.8 100 25.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".9"/>
		${bryst(finne("M22 30 Q28 32 32 36.6 Q33 38.2 30.6 37.6 Q25.4 36 21.5 32.4 Z", "#8a7b48", [[24, 31.6, 30, 36]]))}
		${finne("M24 34.6 L26 40.4 L30 35 Z", "#8a7b48")}
		<path d="M8.4 28 q1.2 3 -0.4 6.2" fill="none" stroke="${FARGER.torsk.rygg}" stroke-width="1" stroke-linecap="round"/>
		${hode("M18 15.6 Q23.6 25 18.6 34", "M4.4 25.6 L11.6 27")}
		${øye(13, 21.6, 2.3)}`,
	// Lyr: slankere enn torsken, tydelig underbitt (underkjeven stikker fram), mørk, buet sidelinje,
	// gyllen brungrønn
	lyr: (id) => `${overgang(id, FARGER.lyr)}
		${rygg(finne("M34 13.2 C37 7 44 6 48 12.4 Z", "#6a5a30", [[38, 12, 40, 8], [43, 12, 44, 7.5]]))}
		${rygg(finne("M54 13.4 C58 8.4 66 8.4 70 14.8 Z", "#6a5a30", [[58, 13.4, 60, 10], [64, 14, 65, 10]]))}
		${rygg(finne("M76 17 C80 12.8 87 13.2 92 19.6 Z", "#6a5a30"))}
		${hale(finne("M99 22.4 C103 20 108 16.4 113 14.4 Q115.6 13.8 115 16.8 L112.4 25 L115 33.2 Q115.6 36.2 113 35.6 C108 33.6 103 30 99 27.6 Z", "#6a5a30", [[101, 23.4, 112.6, 16.6], [101, 25, 112, 25], [101, 26.6, 112.6, 33.4]], 0.85))}
		${finne("M54 35.2 C58 39.6 64 39.6 68 34.2 Z", "#6a5a30")}
		${finne("M74 32.8 C78 37 84 36.6 89 30.6 Z", "#6a5a30")}
		${kropp(id, "M3 24.6 C6 19 14 14.6 28 13.2 C44 12 62 13 78 16.6 C88 18.8 95 21 100 22.6 L100 27.4 C94 29.4 86 31.4 76 33 C62 35.4 44 36.4 28 35.6 C16 34.8 8 31.4 1.4 27.8 L6.6 26.4 Z", FARGER.lyr.rygg)}
		<path d="M15 22.6 C24 17.4 40 17.4 52 21 C64 24.4 82 24.8 100 25.2" fill="none" stroke="#2a2210" stroke-opacity=".6" stroke-width="1.1"/>
		${bryst(finne("M22 29.6 Q28 31.6 32 36 Q33 37.6 30.6 37 Q25.4 35.4 21.5 32 Z", "#8c7640", [[24, 31.2, 30, 35.4]]))}
		${hode("M17.6 16 Q23 24.6 18.2 33.4", "M1.6 27.6 L10 26.8")}
		${øye(12.6, 21.6, 2.4)}`,
	// Sei: som lyren, men mørk grønngrå rygg, lys og nesten rett sidelinje og tydeligere kløftet hale
	sei: (id) => `${overgang(id, FARGER.sei)}
		${rygg(finne("M34 13.4 C37 7.4 44 6.4 48 12.6 Z", "#3c4a44", [[38, 12, 40, 8], [43, 12, 44, 7.5]]))}
		${rygg(finne("M54 13.6 C58 8.6 66 8.6 70 15 Z", "#3c4a44", [[58, 13.4, 60, 10], [64, 14, 65, 10]]))}
		${rygg(finne("M76 17.2 C80 13 87 13.4 92 19.8 Z", "#3c4a44"))}
		${hale(finne("M99 22.6 C103 19.6 107 15.4 111.6 12.6 Q114.6 11.6 114 14.8 L109.6 25 L114 35.2 Q114.6 38.4 111.6 37.4 C107 34.6 103 30.4 99 27.4 Z", "#3c4a44", [[101, 23.4, 112, 14.6], [101, 25, 109.4, 25], [101, 26.6, 112, 35.4]], 0.85))}
		${finne("M54 35 C58 39.4 64 39.4 68 34 Z", "#3c4a44")}
		${finne("M74 32.6 C78 36.8 84 36.4 89 30.4 Z", "#3c4a44")}
		${kropp(id, "M2.6 24.8 C6 19 14 14.6 28 13.2 C44 12 62 13 78 16.6 C88 18.8 95 21 100 22.6 L100 27.4 C94 29.4 86 31.4 76 33 C62 35.4 44 36.4 28 35.6 C16 34.8 8 31.2 2 27 L5 26 Z", FARGER.sei.rygg)}
		${sidelinje("M15 21.6 C40 20.6 70 22.4 100 24.8")}
		${bryst(finne("M22 29.6 Q28 31.6 32 36 Q33 37.6 30.6 37 Q25.4 35.4 21.5 32 Z", "#56655e", [[24, 31.2, 30, 35.4]]))}
		${hode("M17.6 16 Q23 24.6 18.2 33.4", "M2.2 26.8 L10 26.6")}
		${øye(12.6, 21.6, 2.4)}`,
	// Makrell: slank spole, to ryggfinner langt fra hverandre, småfinner mot halen, dypt kløftet
	// hale, blågrønn rygg med mørke bølgestriper og sølvblank buk
	makrell: (id) => `${overgang(id, FARGER.makrell)}
		${rygg(finne("M36 14.4 C38 9 44 7.6 49 9.6 Q51 10.8 50.4 14.2 Z", "#2a6476", [[39, 13.6, 41, 9.6], [44, 13.6, 45, 8.8]]))}
		${rygg(finne("M64 15.8 C66 11.6 70 11.2 72.4 16.6 Z", "#2a6476"))}
		${finne("M64 33.8 C66 38 70 38 72.4 33 Z", "#2a6476")}
		${[78, 83, 88, 93].map((x) => `${finne(`M${x} ${18.4 + (x - 78) * 0.14} L${x + 2} ${15.8 + (x - 78) * 0.16} L${x + 3.4} ${19 + (x - 78) * 0.13} Z`, "#2a6476")}${finne(`M${x} ${31.4 - (x - 78) * 0.1} L${x + 2} ${34 - (x - 78) * 0.12} L${x + 3.4} ${30.8 - (x - 78) * 0.1} Z`, "#2a6476")}`).join("")}
		${hale(finne("M100 24 C104 21 108 16 111.6 12.6 Q114 11.6 113.6 14 L109 25.2 L113.6 36.6 Q114 39 111.6 38 C108 34.4 104 29.4 100 26.6 Z", "#2a6476", [[101.6, 24.4, 111.6, 15], [101.6, 26.2, 111.6, 35.6]], 0.9))}
		${kropp(id, "M3 25 C8 19 18 15 32 14.2 C50 13.6 68 15 82 19 C90 21.2 96 23 101 24 L101 26.6 C96 27.6 90 29 82 31 C68 34.4 50 35.6 32 35.2 C18 34.8 8 31 3 25 Z", FARGER.makrell.rygg)}
		${[28, 35, 42, 49, 56, 63, 70, 77, 84]
			.map((x, i) => `<path d="M${x} ${15.2 + i * 0.4} q2.6 2.2 0 4.4 q-2.6 2.2 0 4.4" fill="none" stroke="#0e2f3a" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>`)
			.join("")}
		${sidelinje("M18 25 C40 24.4 70 25 100 25.4")}
		${bryst(finne("M22 28.4 Q28 30.4 31.6 34.6 Q32.6 36.2 30.2 35.6 Q25.4 34 21.5 30.8 Z", "#4d8a9c", [[24, 30, 29.6, 34]]))}
		${hode("M16.6 17.2 Q21.6 25 17.2 32.6", "M3.4 25.6 L10.4 26.6")}
		${øye(11.6, 22.6, 2.2)}`,
	// Leppefisk (berggylt): høy kropp, tykke lepper, lang piggete ryggfinne, avrundet hale, flekket
	leppefisk: (id) => `${overgang(id, FARGER.leppefisk)}
		${rygg(finne("M24 10.4 L26 4.6 L29 8.6 L32 3.8 L35 7.8 L38 3.6 L41 7.4 L44 3.4 L47 7.2 L50 3.4 L53 7.2 L56 3.6 L59 7.4 L62 4.2 L65 8 C72 6 80 9 86 15 Z", "#4c6a40", [[29, 8.4, 29.4, 12], [35, 7.6, 35.2, 11], [41, 7.2, 41.2, 10], [47, 7, 47, 9.6], [53, 7, 53, 9.6], [59, 7.2, 59, 9.8]]))}
		${hale(finne("M97 22 C102 19 108 17 112 18 Q115 20.6 115 27 Q115 33.4 112 36 C108 37 102 35 97 31.6 Z", "#4c6a40", [[99, 23.4, 112, 19.6], [99, 26.6, 114, 26.8], [99, 29.8, 112, 34.4]], 0.85))}
		${finne("M62 42.6 C68 47 78 45.6 86 37.6 Z", "#c4703c")}
		${kropp(id, "M8 27 C8 20 12 14 20 10.6 C30 6.6 46 5.6 60 7 C74 8.8 86 14 94 20 L98 22.6 L98 31 C90 37 76 42 60 43.6 C44 44.8 28 43 18 39 C11 36 8 32 8 27 Z", FARGER.leppefisk.rygg)}
		${prikker([[28, 16], [36, 13.6], [44, 12.6], [52, 13], [60, 14], [68, 16.4], [76, 19.6], [32, 22], [40, 20], [48, 19.6], [56, 20.4], [64, 22], [72, 24.4], [84, 23.6], [36, 28.4], [46, 27.6], [56, 28.4], [66, 30], [76, 30.4], [44, 35], [54, 35.6], [64, 36.6]], "#f1e6b8", 1.2, 0.6)}
		${finne("M46 42.8 L50 47.6 L55 43.4 Z", "#c4703c")}
		${bryst(finne("M24 30.6 Q31 32.6 35 37.4 Q36 39 33.6 38.4 Q28 37 23.4 33.4 Z", "#c99a4a", [[26, 32, 32, 36.6]]))}
		<ellipse cx="8.4" cy="27" rx="3" ry="2.6" fill="#c9875a" stroke="${FARGER.leppefisk.rygg}" stroke-width=".6"/>
		${hode("M22 14.6 Q28.6 26 22.6 37.6", "M5.6 27.2 L11.6 27.4")}
		${øye(16.6, 22, 2.5)}`,
	// Flyndre sett ovenfra (slik den ligger på bunnen): flat og oval, finnekant rundt hele kroppen,
	// begge øynene på oversiden og oransje flekker (rødspette)
	flyndre: (id) => `${overgang(id, FARGER.flyndre)}
		${finne("M14 23 C14 13 32 4.4 56 4.4 C80 4.4 98 13 100 23.6 C98 35 80 43.6 56 43.6 C32 43.6 14 35 14 23 Z", "#7c6a44", [[30, 9, 31, 12.6], [42, 5.6, 42.6, 9], [56, 4.6, 56, 8], [70, 5.6, 69.4, 9], [82, 9, 81, 12.4], [30, 39, 31, 35.4], [42, 42.4, 42.6, 39], [56, 43.4, 56, 40], [70, 42.4, 69.4, 39], [82, 39, 81, 35.6]], 0.9)}
		${hale(finne("M99 24 C103 19 108 17.6 112 18.6 Q115 21 115 24 Q115 27 112 29.4 C108 30.4 103 29 99 24 Z", "#7c6a44", [[101, 23, 112, 20], [101, 24, 114.4, 24], [101, 25, 112, 28]], 0.9))}
		${kropp(id, "M10 24 C10 15.6 28 8.6 54 8.6 C78 8.6 96 15 99 24 C96 33 78 39.4 54 39.4 C28 39.4 10 32.4 10 24 Z", FARGER.flyndre.rygg)}
		${prikker([[34, 16], [48, 13.6], [62, 14.4], [76, 17.6], [40, 24.6], [56, 23.4], [70, 25.6], [86, 23.4], [46, 32.4], [62, 33], [78, 30.6]], "#e0682a", 2, 0.85)}
		${sidelinje("M22 24 C42 22.6 70 22.6 98 24")}
		<path d="M10.6 24.6 q2.6 1.6 4.6 -0.4" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round"/>
		${øye(19.6, 19.4, 2)}${øye(23.4, 15.4, 2)}`,
	// Steinbit: lang og kraftig, stort, butt hode med tenner, lange rygg- og gattfinner og mørke
	// tverrbånd på grå kropp
	steinbit: (id) => `${overgang(id, FARGER.steinbit)}
		${rygg(finne("M26 12.2 C40 8.6 70 11 106 20.6 L106 22.6 C80 18.6 50 14.4 26 13.6 Z", "#5a6068"))}
		${finne("M44 35.6 C70 33.6 92 30.4 106 28 L106 29.6 C90 32.6 66 36.6 44 37.6 Z", "#5a6068")}
		${hale(finne("M107 22 Q114 20.6 115.4 24.8 Q114 29.4 107 28 Z", "#5a6068", [[108, 23, 114, 22.8], [108, 25, 115, 25], [108, 27, 114, 27.2]]))}
		${kropp(id, "M3 24 C4 17 12 12.6 24 12 C40 11.6 60 14 80 17.6 C92 19.6 102 21 108 22.6 L108 27.4 C100 29.6 90 31 78 32.6 C58 35 40 36 24 35.6 C12 35 4 31 3 24 Z", FARGER.steinbit.rygg)}
		${[30, 40, 50, 60, 70, 80, 90]
			.map((x, i) => `<path d="M${x} ${13 + i * 0.9} q2 ${10 - i * 0.6} -0.6 ${20 - i * 2}" fill="none" stroke="#1d2024" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>`)
			.join("")}
		${bryst(finne("M20 28 Q27 30.6 31 35.6 Q32 37.2 29.6 36.6 Q24 35 19.4 31 Z", "#6c727a", [[22, 29.6, 28, 34.6]]))}
		<path d="M3.4 25.6 l1.2 1.8 l1 -1.8 l1 1.8 l1 -1.8 l1 1.8" fill="none" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>
		${hode("M16.6 13.6 Q22.6 24 17.6 34.4", "M3.2 25.4 L10.6 25.6")}
		${øye(11, 19.6, 2.1)}`,
	// Horngjel: svært slank, lange nebbformede kjever, ryggfinne og gattfinne langt bak, kløftet hale,
	// grønnblå rygg og sølvblank buk
	horngjel: (id) => `${overgang(id, FARGER.horngjel)}
		${rygg(finne("M78 20.6 C82 17.6 88 17.6 92 21.8 Z", "#2c6a62"))}
		${finne("M76 29 C80 32 86 32 90 28 Z", "#2c6a62")}
		${hale(finne("M101 23 C104 20 107 16.6 110 14.6 Q112 13.6 111.6 16 L107.6 24.8 L111.6 33.6 Q112 36 110 35 C107 33 104 29.6 101 26.6 Z", "#2c6a62", [[102.6, 23.6, 110.6, 16.4], [102.6, 26, 110.6, 33.4]], 0.9))}
		${kropp(id, "M1 24.6 L14 23.6 C22 21.6 34 20.2 50 20 C68 19.8 84 20.8 96 22.4 L102 23.2 L102 26.4 L96 27.2 C84 28.8 68 29.6 50 29.6 C34 29.4 22 28.2 14 26 L1 25.4 Z", FARGER.horngjel.rygg)}
		${sidelinje("M18 25.6 C40 26 70 26 100 25")}
		${bryst(finne("M24 26.6 Q28 28 30 30.6 Q30.4 31.6 29 31.2 Q26 30.2 23.6 28 Z", "#5c968a"))}
		${hode("M19.4 21.8 Q21.4 24.8 19.6 27.6", "M2 25 L14 24.8")}
		${øye(16, 23.6, 1.8)}`,
	// ---------- Ferskvann igjen ----------
	// Trepigget stingsild: liten, spiss snute, tre frie pigger foran ryggfinnen, bukpigg,
	// beinplater langs sida og en svært tynn halerot.
	stingsild: (id) => `${overgang(id, FARGER.stingsild)}
		${rygg(finne("M32.5 14.4 Q35 7 37.2 2.8 Q38 2.2 37.9 3.4 L37.4 14 Z", "#6b6740"))}
		${rygg(finne("M45 14 Q47.5 7.5 49.6 3.8 Q50.4 3.2 50.3 4.4 L49.8 14.4 Z", "#6b6740"))}
		${rygg(finne("M58 15.6 Q59.6 12.5 61 10.8 Q61.7 10.4 61.6 11.4 L61.6 16.4 Z", "#6b6740"))}
		${rygg(finne("M64 17 C68 12.8 75 12.6 80.5 17 Q82.6 18.8 83.8 21 Z", "#6b6740", [[68, 16.5, 69.5, 14], [73, 17.5, 74.5, 14], [78, 19, 79.5, 16.5]]))}
		${finne("M64 33 C68 37.4 75 37.6 80.5 33 Q82.6 31.2 83.8 29.5 Z", "#6b6740", [[68, 33.5, 69.5, 36], [73, 33, 74.5, 36.3]])}
		${hale(finne("M99.5 24.3 C103.5 21 107.5 18.6 111.6 17.6 Q114.6 17 114.3 20 L113.2 26 L114.3 32 Q114.6 35 111.6 34.4 C107.5 33.4 103.5 31 99.5 27.7 Z", "#7a7550", [[101.5, 25, 112, 19.5], [101.5, 26, 112.5, 26], [101.5, 27, 112, 32.5]], 0.85))}
		${kropp(id, "M4 26 C8 19 18 15 32 14 C48 13 62 16 74 20 C82 22.5 90 24 100 24.3 L100 27.7 C90 28 82 29.5 74 31 C62 34 48 37 32 37 C18 36.5 8 32 4 26 Z", FARGER.stingsild.rygg)}
		${[30, 35, 40, 45, 50, 55, 60]
			.map((x, i) => `<path d="M${x} ${18 + i * 0.3} q1.4 ${7 - i * 0.5} 0 ${14 - i * 1.2}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".7"/>`)
			.join("")}
		${[[29, 17.2, 3, 1.6], [40, 16.4, 2.2, 1.3], [51, 16.8, 3.4, 1.8], [63, 18.6, 2.6, 1.4], [73, 21, 2.2, 1.1], [45, 20.2, 1.8, 1.2], [58, 21.4, 2, 1.1]]
			.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2b2913" fill-opacity=".32"/>`)
			.join("")}
		${sidelinje("M20 24.5 C44 23.6 70 24.4 98 26")}
		${finne("M37.5 35.6 Q42 38.6 46 42.2 Q47 43.2 45.6 43 Q41.6 40.6 36.6 37.2 Z", "#6b6740")}
		${bryst(finne("M24 30 Q29.5 31.6 33.4 35 Q34.2 36.4 32.4 36 Q27.6 34.6 23.4 32.2 Z", "#b3ae86", [[26, 31.4, 31.5, 34.6]]))}
		${hode("M19 17.5 Q24 25.5 19.5 34", "M4.4 26.3 L10 27.3")}
		${øye(12.5, 23, 2.6)}`,
	fisk: (id) => `${overgang(id, FARGER.fisk)}
		${rygg(finne("M46 12.5 C48 7.5 53 4.3 57.5 4.4 Q61 4.6 62 7.8 L65 13 Z", "#4a6880", [[51, 12, 53, 6], [56, 12, 58, 5.5]]))}
		${hale(finne("M99 23 C103 19 107 14.5 110 12.8 Q112.6 11.6 112 14.4 L108.5 25 L112 35.6 Q112.6 38.4 110 37.2 C107 35.5 103 31 99 28 Z", "#4a6880", [[101, 24, 110.5, 15], [101, 25.5, 108, 25.5], [101, 27, 110.5, 35]], 0.6))}
		${finne("M62.2 35.8 Q60 36 61.3 37.8 L63.7 41.2 Q65 43 66.3 41.2 L69.7 36.8 Q71 35 68.8 35.2 Z", "#4a6880")}
		${kropp(id, "M6 26 C12 15.5 28 11.5 48 11.5 C64 11.5 78 15 90 21 L100 23 L100 28 L90 30 C78 36 62 39 46 38 C28 37 12 34 6 26 Z", FARGER.fisk.rygg)}
		${sidelinje("M22 24 C44 22.5 70 23 98 25")}
		${bryst(finne("M26 30 Q32 32 35.6 35.9 Q36.6 37.6 34.2 37.1 Q29.4 35.8 25.5 32.5 Z", "#4a6880", [[28, 31.5, 34, 36]]))}
		${hode("M21 16 Q26 25 21.5 33.5", "M6.2 26.3 L13 27.3")}
		${øye(15.5, 22.5)}`,
};

/** Hovedfarge per art (brukes som currentColor og i fallback) – mellomtoner som synes i lyst og mørkt tema. */
const FARGE = { ørret: "#8a7340", røye: "#b0563a", laks: "#6d7f8f", gjedde: "#5f7d3a", abbor: "#6f7f2a", ål: "#8a7a5c", karpe: "#a07d2c", stingsild: "#7d7a52", torsk: "#8a7b48", lyr: "#8c7640", sei: "#56655e", makrell: "#3f7f93", leppefisk: "#6a7a44", flyndre: "#7c6a44", steinbit: "#5a6068", horngjel: "#3f8478", fisk: "#4f6f86" };

/** Relativ størrelse: gjedde og laks størst, karpe og stingsild minst, de andre i midten. */
const STØRRELSE = { gjedde: 1, laks: 1, ørret: 0.6, røye: 0.6, abbor: 0.6, ål: 0.6, fisk: 0.6, karpe: 0.4, stingsild: 0.4, torsk: 0.8, lyr: 0.75, sei: 0.75, makrell: 0.6, leppefisk: 0.5, flyndre: 0.6, steinbit: 0.8, horngjel: 0.8 };

const ALIAS = { "trepigget stingsild": "stingsild", "nipigget stingsild": "stingsild", aure: "ørret", "sjøørret": "laks", "sjøaure": "laks", "regnbueørret": "ørret", "røyr": "røye", "ål": "ål", "al": "ål", berggylt: "leppefisk", grønngylt: "leppefisk", rødspette: "flyndre", skrubbe: "flyndre", sandflyndre: "flyndre", "sjølaks": "laks" };

/** Hvilken silhuett passer arten? Ukjente arter får en generell fisk. */
export function silhuettNøkkel(art) {
	const n = String(art ?? "").trim().toLowerCase();
	if (SILHUETT[n]) return n;
	if (ALIAS[n]) return ALIAS[n];
	for (const k of Object.keys(SILHUETT)) if (n.includes(k)) return k;
	return "fisk";
}

// ---------- Tegnefilm per art ----------
// Hver art har én fast liten film i infoboksen (eieren 2026-12-16; tegnefilm 2026-12-22). Selve
// bevegelsen står i artfilm.js; her ligger hvilken film arten har, og «riggen»: tegningen delt i
// ledd som kan bølge fra hode til hale, med brystfinne, øyne og munn som egne deler.

/** Film per silhuett: hopp, flue (snapper en flue), lur (gjedde), bobler, grav (flyndre) eller svøm (stim). */
const ANIMASJON = { laks: "hopp", ørret: "flue", abbor: "flue", gjedde: "lur", røye: "bobler", karpe: "bobler", ål: "bobler", stingsild: "svøm", torsk: "bobler", lyr: "flue", sei: "svøm", makrell: "svøm", leppefisk: "bobler", flyndre: "grav", steinbit: "lur", horngjel: "hopp", fisk: "svøm" };

/** Munnen (x, y i viewBox) per silhuett: der fluen forsvinner og boblene starter. */
const MUNN = { ørret: [4, 27.4], røye: [4, 26], laks: [4, 26], gjedde: [2, 25], abbor: [5.4, 30], ål: [2, 25], karpe: [8, 28], stingsild: [4, 26], torsk: [4, 26], lyr: [2, 27.4], sei: [2.6, 26], makrell: [3, 25.4], leppefisk: [6, 27], flyndre: [11, 24.4], steinbit: [3, 25], horngjel: [1, 25], fisk: [6, 26] };

/** Hvor på kroppen (x i viewBox) svømmebølgen begynner: hodet foran dette står stille. */
const BØLGE_FRA = { ål: 10, flyndre: 16, gjedde: 36, horngjel: 26, steinbit: 24 };
const BØLGE_FRA_VANLIG = 30;
/** Bredden på hvert ledd bak hodet. Smale ledd gir en jevn bølge; flere ledd koster mer å tegne. */
const LEDD_BREDDE = 13;
/** Leddene overlapper litt, så det ikke blir en tynn glipe mellom dem. */
const LEDD_OVERLAPP = 0.4;
/** Tegneflaten leddene klippes til (romslig, så finner og hale aldri klippes). */
const KLIPP = { venstre: -8, høyre: 128, topp: -40, høyde: 130 };

/**
 * Riggen til tegnefilmen: tegningen ligger én gang i <defs> og vises i ledd (loddrette striper)
 * som artfilm.js forskyver, så kroppen bølger. Brystfinne, øyne og gap ligger oppå som egne deler.
 * Uten artfilm.js (redusert bevegelse) ser riggen ut som den vanlige tegningen.
 */
function rigg(k, id) {
	const løse = [];
	const fast = SILHUETT[k](id).replace(/<g class="art-(?:bryst|øye)"[^>]*>.*?<\/g>/gs, (del) => (løse.push(del), ""));
	const fra = BØLGE_FRA[k] ?? BØLGE_FRA_VANLIG;
	const grenser = [KLIPP.venstre, fra];
	while (grenser.at(-1) + LEDD_BREDDE < KLIPP.høyre - LEDD_BREDDE / 2) grenser.push(grenser.at(-1) + LEDD_BREDDE);
	grenser.push(KLIPP.høyre);
	const ledd = grenser.slice(0, -1).map((x0, i) => ({ x0, x1: grenser[i + 1] }));
	const [mx, my] = MUNN[k];
	return `<defs><g id="${id}-t">${fast}</g>${ledd
		.map(({ x0, x1 }, i) => `<clipPath id="${id}-k${i}"><rect x="${x0 - (i ? LEDD_OVERLAPP : 0)}" y="${KLIPP.topp}" width="${x1 - x0 + (i ? 2 : 1) * LEDD_OVERLAPP}" height="${KLIPP.høyde}"/></clipPath>`)
		.join("")}</defs>
		<g class="art-bak"></g>
		<g class="art-fisk">${ledd.map(({ x0, x1 }, i) => `<g class="art-ledd" data-x="${x0} ${x1}" clip-path="url(#${id}-k${i})"><use href="#${id}-t"/></g>`).join("")}
			<path class="art-gap" d="M${mx + 0.3} ${my - 2} Q${mx + 3.4} ${my - 1.2} ${mx + 6.5} ${my + 0.4} Q${mx + 3.4} ${my + 1.6} ${mx + 0.3} ${my + 2.2} Z" fill="#3a1614" opacity="0"/>
			<path class="art-smil" d="M${mx + 7.2} ${my + 1.3} q2.4 0.6 3.2 -2.2" fill="none" stroke="#000" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round" opacity="0"/>
			${løse.join("")}</g>
		<g class="art-foran"></g>`;
}

/** Teller for unike gradient-id-er (flere tegninger av samme art kan stå på siden samtidig). */
let tegningNr = 0;

/**
 * SVG-silhuett for arten. størrelse = bredden til den største arten (gjedde/laks);
 * de andre tegnes mindre etter STØRRELSE, sentrert i en boks med fast bredde så
 * lister og navn står på linje.
 * @param {string} art artsnavnet slik det står i dataene
 * @param {number} størrelse bredden i px til den største arten
 * @param {{ film?: boolean | string }} [valg] film: true gir artens egen tegnefilm, en streng en
 *   navngitt film (for eksempel «håv»). Filmen starter først når spillFilmer() i artfilm.js kalles.
 */
export function artSvg(art, størrelse = 96, { film = false } = {}) {
	const k = silhuettNøkkel(art);
	const b = Math.round(størrelse * STØRRELSE[k]);
	const id = `art-farge-${++tegningNr}`;
	const filmdata = film ? ` data-film="${film === true ? ANIMASJON[k] : film}" data-munn="${MUNN[k].join(" ")}" data-skala="${STØRRELSE[k]}" data-bolge-fra="${BØLGE_FRA[k] ?? BØLGE_FRA_VANLIG}"` : "";
	return `<span class="art-boks" style="width:${størrelse}px;height:${Math.round(størrelse * 0.4)}px"><svg class="art-svg" viewBox="0 0 120 48" width="${b}" height="${Math.round(b * 0.4)}" fill="${FARGE[k]}" color="${FARGE[k]}" role="img" aria-label="${k === "fisk" ? "Fisk" : k}"${filmdata}>${film ? rigg(k, id) : `<g class="art-fisk">${SILHUETT[k](id)}</g>`}</svg></span>`;
}
