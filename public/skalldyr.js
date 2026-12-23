// Krabbe og hummer (tillegg i fiskepanelet, eieren 2026-12-23): områdene der fiskerne tar krabbe og hummer, og
// fredningsområdene for hummer. Begge deler er fra Fiskeridirektoratets åpne kartdata og hentes med
// scripts/hent-skalldyr.mjs til én fil for alle kommunene. Feltene er grovt tegnet etter intervju med
// fiskere, og flere er gamle, så appen kaller dem områder og ikke plasser og viser året. Fredningsområdene
// tegnes alltid sammen med feltene og over dem, så ingen ledes til å sette teiner der det er forbudt.
//
// Reglene er for fritidsfiske, lest hos Fiskeridirektoratet 2026-12-23. Sjekk dem på nytt før hver
// hummersesong (1. oktober) sammen med `npm run skalldyr:hent`.

import { esc } from "./felles.js";

// ---------- Konstanter ----------

/** Nøkkelen i localStorage for «vis krabbe og hummer» (av som standard, som sjøfiske). */
export const SKALLDYR_NØKKEL = "vis-skalldyr";
const DATA_URL = "/data/skalldyr.json";
const FDIR = "https://www.fiskeridir.no/fritidsfiske";
const LENKER = {
	hummer: `${FDIR}/hummar`,
	krabbe: `${FDIR}/krabbefiske`,
	fredet: `${FDIR}/hummar/fredingstider-og-fredingsomrade-for-hummar`,
	påmelding: "https://www.fiskeridir.no/skjema/hummer-pamelding",
	mattilsynet: "https://www.mattilsynet.no/mat-og-drikke/forbrukere/unnga-fisk-og-skalldyr-fra-forurensede-havner-fjorder-og-innsjoer",
	snlKrabbe: "https://snl.no/taskekrabbe",
	snlHummer: "https://snl.no/hummer",
};
/** Minstemålet for krabbe etter fylket (de to første sifrene i kommunenummeret). */
const KRABBE_MINSTEMÅL = { 11: ["Rogaland", "11 cm"], 46: ["Vestland", "13 cm"] };
/** Karmøys kommunenummer: tips her får rådet om Karmsundet med. */
const KARMØY_NR = "1149";
const MÅNEDER = { JAN: "januar", FEB: "februar", MAR: "mars", APR: "april", MAI: "mai", JUN: "juni", JUL: "juli", AUG: "august", SEP: "september", OKT: "oktober", NOV: "november", DES: "desember" };

// ---------- Data ----------

let lastet = null;

/** { felt, fredet } fra datafila, eller null uten nett og uten lagret kopi. */
export function lastSkalldyr() {
	lastet ??= fetch(DATA_URL)
		.then((svar) => (svar.ok ? svar.json() : Promise.reject(new Error(String(svar.status)))))
		.catch(() => {
			lastet = null;
			return null;
		});
	return lastet;
}

/** Hvor mange av feltene i kommunen som er fra Fiskeridirektoratet (lokale tips er ikke med). */
export const feltIKommunen = (data, kommunenr) => data.felt.filter((f) => !f.lokalt && f.kommuner.includes(kommunenr)).length;

/** Om kommunen har et område fra et lokalt tips. */
export const harLokaltTips = (data, kommunenr) => data.felt.some((f) => f.lokalt && f.kommuner.includes(kommunenr));

/**
 * Grensene for Mattilsynets råd om ikke å spise krabbe og skjell fra Karmsundet, [[lat, lng], [lat, lng]], ved
 * Kartverkets stedsnavn: Storøya–Tonjer i nord og Nordstokke–Krokaneset i sør (rådet lest 2026-12-23).
 */
export const KARMSUNDET_GRENSER = [
	{ linje: [[59.4135, 5.22914], [59.42494, 5.23731]], lapp: "Ikke spis krabbe sør for linja" },
	{ linje: [[59.26595, 5.32342], [59.26812, 5.35413]], lapp: "Ikke spis krabbe nord for linja" },
];

// ---------- Tekst ----------

const lenke = (adresse, tekst) => `<a href="${esc(adresse)}" target="_blank" rel="noopener">${tekst}</a>`;

/** «Krabbe», «Hummer» eller «Krabbe og hummer». */
export function artTekst(felt) {
	const navn = ["Krabbe", "Hummer"].filter((art) => felt.arter.some((a) => a.art === art));
	return navn.join(" og ").replace("og Hummer", "og hummer");
}

/** «juli–desember», «hele året», eller tom når fiskerne ikke har oppgitt noen tid. */
export function sesongTekst({ fra, til }) {
	if (!MÅNEDER[fra] || !MÅNEDER[til]) return "";
	return fra === "JAN" && til === "DES" ? "hele året" : `${MÅNEDER[fra]}–${MÅNEDER[til]}`;
}

/** Minstemålet for krabbe der feltet ligger; begge målene når det går over fylkesgrensa. */
export function krabbeMinstemål(kommuner) {
	const mål = Object.entries(KRABBE_MINSTEMÅL).filter(([fylke]) => kommuner.some((k) => k.startsWith(fylke)));
	if (mål.length === 1) return mål[0][1][1];
	return mål.map(([, [fylke, cm]]) => `${cm} i ${fylke}`).join(" og ");
}

/** Vinduet i kartet for et område der det fiskes krabbe eller hummer. */
export function feltHtml(f) {
	const år = (f.oppdatert ?? f.registrert)?.slice(0, 4);
	const krabbe = f.arter.find((a) => a.art === "Krabbe");
	const hummer = f.arter.find((a) => a.art === "Hummer");
	const krabbeTid = krabbe && sesongTekst(krabbe);
	if (f.lokalt)
		return `<div class="skalldyr-info"><strong>${esc(f.navn)}</strong>
		<p><span class="badge badge-tips">Lokalt tips</span></p>
		<p>${esc(f.tekst)}</p>
		${krabbe ? `<p><b>Krabbe:</b> minstemål ${krabbeMinstemål(f.kommuner)} over skallet.</p>` : ""}
		${f.kommuner.includes(KARMØY_NR) ? `<p class="skalldyr-forbud">${KARMSUNDET_HTML}</p>` : ""}
		<p><small>Fra en lokalkjent, ${år}, ikke fra Fiskeridirektoratet. Omrisset er grovt tegnet.</small></p>
		<p><button type="button" class="lenke-knapp" data-skalldyr-regler>Regler for krabbe og hummer</button></p></div>`;
	return `<div class="skalldyr-info"><strong>${esc(f.navn)}</strong>
		<p>Område der yrkesfiskere tar ${artTekst(f).toLowerCase()}.</p>
		${f.fredet ? `<p class="skalldyr-forbud"><strong>Deler av området er fredet for hummer</strong> (${esc(new Intl.ListFormat("nb").format(f.fredet))}). Der er alle teiner forbudt, også krabbeteiner. Se de røde områdene.</p>` : ""}
		${krabbe ? `<p><b>Krabbe:</b> ${krabbeTid ? `fiskerne oppgir ${krabbeTid}. ` : ""}Minstemål ${krabbeMinstemål(f.kommuner)} over skallet.</p>` : ""}
		${hummer ? "<p><b>Hummer:</b> bare 1. oktober kl. 08 til 30. november, og du må være påmeldt. Minstemål 9 cm ryggskjold.</p>" : ""}
		<p><small>Grovt tegnet etter opplysninger fra ${f.opphav ? esc(f.opphav) : "fiskere"}${år ? `, ${år}` : ""}. Det er ikke et nøyaktig punkt. Kilde: Fiskeridirektoratet.</small></p>
		<p><button type="button" class="lenke-knapp" data-skalldyr-regler>Regler for krabbe og hummer</button></p></div>`;
}

/** Vinduet i kartet for et fredningsområde. */
export function fredetHtml(o) {
	return `<div class="skalldyr-info"><strong>${esc(o.navn)}: fredet for hummer</strong>
		<p class="skalldyr-forbud"><strong>Ikke sett teiner, ruser eller garn her</strong>, heller ikke etter krabbe.</p>
		<p>Lov: håndsnøre, fiskestang, juksa, dorg og snurpenot. Får du hummer, skal den rett ut igjen.</p>
		<p><small>${lenke(o.forskrift, "Forskriften")} · ${lenke(LENKER.fredet, "Fredningsområder")} hos Fiskeridirektoratet</small></p></div>`;
}

/** Rådet om Karmsundet. Står både i fiskepanelet og i reglene, fordi det gjelder helsa. */
export const KARMSUNDET_HTML = `<strong>Ikke spis krabbe eller skjell fra Karmsundet</strong>, fra linja Storøy–Tonjer fyr i nord til linja Nordstokke–Krokaneset i sør, om lag 2 km sør for Kopervik (${lenke(LENKER.mattilsynet, "Mattilsynet")}).`;

/** Avsnittet om krabbe og hummer i «Regler & kort». */
export function skalldyrReglerHtml() {
	return `<p class="pins-forklaring"><span class="pin pin-skalldyr"></span> Slå på «Krabbe og hummer» under fiskeikonet oppe til høyre i kartet. Da ser du områdene der yrkesfiskere tar krabbe og hummer. De er grovt tegnet av Fiskeridirektoratet etter opplysninger fra fiskerne, flere er over ti år gamle, og det finnes gode steder utenom dem.</p>
		<p class="pins-forklaring"><span class="pin pin-hummerfredet"></span> Røde områder er fredet for hummer. Der er teiner, ruser og garn forbudt, også til krabbe.</p>
		<p class="pins-forklaring"><span class="pin pin-skalldyr-tips"></span> Lilla områder er lokale tips, ikke fra Fiskeridirektoratet.</p>
		<p>${KARMSUNDET_HTML} Grensene er tegnet som oransje linjer i kartet. Mattilsynet vurderte rådet sist i 2005.</p>
		<p><strong>Krabbe:</strong> lov hele året. Minstemål 11 cm i Rogaland og 13 cm i Vestland (Sveio og Etne), målt over skallet på det bredeste. Høyst 20 teiner og ruser til sammen per person og båt. Teina skal ha to runde fluktåpninger på minst 8 cm og rømmingshull. ${lenke(LENKER.krabbe, "Regler for krabbefiske")}</p>
		<p><strong>Hummer:</strong> bare fra 1. oktober kl. 08 til og med 30. november, og du må ${lenke(LENKER.påmelding, "melde deg på")} hvert år. Bare hummerteiner, høyst 10 per person og båt, med to runde fluktåpninger på minst 6 cm og rømmingshull. Teinene skal røktes minst én gang i uka. Minstemålet er 9 cm ryggskjold, fra bakkant av øyehulen til bakkant av skjoldet. Hummer med utvendig rogn er fredet hele året. ${lenke(LENKER.hummer, "Regler for hummerfiske")}</p>
		<p><strong>Merking:</strong> både teina og vaket skal ha navn og adresse. Ved hummerfiske skal vaket også ha deltakernummeret ditt.</p>
		<p><strong>Hvor du kan lete:</strong> krabben står på stein- og sandbunn, ofte på 10–30 meter om våren og grunnere om sommeren, og er mest framme om natten. Hummeren holder seg i steinbunn med tare og sprekker på 5–40 meter, grunnest om sommeren. Kilde: Store norske leksikon (${lenke(LENKER.snlKrabbe, "taskekrabbe")}, ${lenke(LENKER.snlHummer, "hummer")}).</p>
		<p class="muted">Reglene er lest hos Fiskeridirektoratet 23.12.2026 og kan endre seg. Sjekk dem før sesongen.</p>`;
}
