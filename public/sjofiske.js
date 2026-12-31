// Sjøfiske fra land. Karmøy: de 96 sjøfiskeplassene i kommunens «Tur- og fiskekart for Karmøy kommune».
// De andre kommunene har ikke noe sjøfiskekart; plassene der er satt sammen for hånd fra kilder som sier at
// det fiskes på stedet, og hver plass har `kilde` og `lenke` (og `regel` når den ligger i en fredningssone).
// Plasser med `forslag: true` har ingen kilde for fiske: de er offentlige steder ved sjøen som appen foreslår
// ut fra kart, og vises i oransje og merket «Forslag» så de ikke blandes med plassene som har kilde
// (eieren 2026-12-22: «det bør være en måte å finne flere fiskeplasser på»).
// Et tilleggsvalg i Tegnforklaringen; ferskvann er hovedvisningen (eieren 2026-12-18: «Det er
// ferskvann som er hovedfokus, men sjøfiske kan være et tilleggsvalg»). Plassene lages av
// scripts/hent-sjofiske.py (public/data/sjofiske.json); teksten er kommunens, posisjonen er lest
// av kartet og rettet mot Kartverkets kystlinje.

import { artSvg } from "./arter.js";
import { MELDT_KILDE, meldteArter, meldtMerke, sammeArt } from "./deling.js";
import { esc, visDato } from "./felles.js";
import { DATA_MAPPE, KILDER, KOMMUNE_ID, KOMMUNENR, SJØFISKE, TEKST } from "./kommune.js";
import { TIPS_MERKE, hentPlasstips, tipsAdvarselHtml } from "./plasstips.js";

// ---------- Kilder ----------
export const SJØ_KILDER = {
	fiskekart: KILDER.fiskekart,
	kommunen: KILDER.fritidsfiske,
	minstemål: "https://www.fiskeridir.no/fritidsfiske/minstemaal",
	fredet: "https://www.fiskeridir.no/fritidsfiske/freda-og-delvis-freda-artar",
	fritidsfiske: "https://www.fiskeridir.no/fritidsfiske",
	leppefisk: "https://www.fiskeridir.no/fritidsfiske/artar/leppefisk",
	høsting: "https://lovdata.no/dokument/SF/forskrift/2021-12-23-3910",
	lyr: "https://lovdata.no/dokument/SF/forskrift/2026-12-21-3142",
	laksefisk: "https://lovdata.no/dokument/SF/forskrift/2003-06-20-736",
};
const DATA_URL = `${DATA_MAPPE}/sjofiske.json`;

/** Rogaland har minstemål 11 cm på krabbe, og fylkene nordover (Etne og Sveio i Vestland) 13 cm. */
const I_ROGALAND = KOMMUNENR.startsWith("11");

/**
 * Minstemål i cm for vanlige arter sør for 62° N, fra Fiskeridirektoratet og høstingsforskriften § 47
 * (lest 2026-12-31). Laks og sjøørret: åpningsforskriften § 3. `fra` er datoen minstemålet begynner å gjelde.
 * Krabbe måles over skallet og kan ikke logges som fisk (`skall`). Sei og makrell til eget bruk har ikke
 * minstemål (§ 48). `bareVedArt` er mål som vises ved arten og i loggen, men ikke i den korte lista over vanlige arter.
 */
const MINSTEMÅL = [
	{ art: "Torsk", cm: 40 },
	{ art: "Lyr", cm: 45, fra: "2027-01-01" },
	{ art: "Hyse", cm: 32 },
	{ art: "Hvitting", cm: 32 },
	{ art: "Sjøørret", cm: 35 },
	{ art: "Laks", cm: 35 },
	{ art: "Rødspette", cm: 29 },
	{ art: "Lomre", cm: 25, bareVedArt: true },
	{ art: "Sandflyndre", cm: 23, bareVedArt: true },
	{ art: "Skrubbe", cm: 20, bareVedArt: true },
	{ art: "Sild", cm: 20, bareVedArt: true },
	{ art: "Krabbe", cm: I_ROGALAND ? 11 : 13, skall: true },
];
/** Kveite er fredet hele året sør for 62° N (høstingsforskriften § 39), så minstemålet på 84 cm er ikke tatt med. */
const FREDET_KVEITE = "Kveite er fredet hele året sør for 62° N. Er den levedyktig, skal den slippes ut igjen.";

/** Lokal dato som «ÅÅÅÅ-MM-DD», så den kan sammenlignes med `fra`. */
const datoTekst = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const gjelder = (m, dato) => !m.fra || dato >= m.fra;

/**
 * Tekst når en fisk fra sjøen er fredet eller under minstemålet, ellers tom. `dato` er dagen fisken ble
 * tatt («ÅÅÅÅ-MM-DD», gjerne med klokkeslett bak), for et nytt minstemål gjelder ikke eldre fangster.
 */
export function underMinstemål(art, lengdeCm, dato = datoTekst(new Date())) {
	const navn = art?.trim().toLowerCase();
	if (navn === "kveite") return FREDET_KVEITE;
	const mål = MINSTEMÅL.find((m) => !m.skall && m.art.toLowerCase() === navn);
	if (!mål || !gjelder(mål, dato) || !(lengdeCm > 0) || lengdeCm >= mål.cm) return "";
	return `Under minstemålet for ${navn} (${mål.cm} cm) – fisken skal settes ut igjen.`;
}

// ---------- Regler per art ----------
/** Flyndre er flere arter med hvert sitt minstemål. */
const FLYNDRER = ["Rødspette", "Lomre", "Sandflyndre", "Skrubbe"];
/** Arter uten minstemål når fisken er til eget bruk (§ 48 for sei og makrell; de andre står ikke i § 47). */
const UTEN_MINSTEMÅL = ["sei", "makrell", "steinbit", "horngjel"];
/** Arter teksten om en plass kan nevne, som ikke tegnes, men som har en regel. */
const REGEL_UTEN_TEGNING = [
	["Kveite", /\bkveite\b/i],
	["Sild", /\bsild\b/i],
];
const LAKSEFISK = ["laks", "sjøørret"];
const finnMål = (art) => MINSTEMÅL.find((m) => !m.skall && m.art.toLowerCase() === art.trim().toLowerCase());
const kildeLenke = (url, tekst) => `<a href="${url}" target="_blank" rel="noopener">${tekst}</a>`;

/** Kort regel som står rett under arten («Minst 40 cm»), eller tom når appen ikke kjenner noen regel. */
export function artRegelKort(art, nå = new Date()) {
	const navn = art.trim().toLowerCase();
	if (navn === "kveite") return "Fredet";
	if (navn === "flyndre") return "Minstemål etter art";
	if (navn === "leppefisk") return "Egne regler";
	if (UTEN_MINSTEMÅL.includes(navn)) return "Ikke minstemål";
	const mål = finnMål(art);
	if (!mål) return "";
	return `Minst ${mål.cm} cm${gjelder(mål, datoTekst(nå)) ? "" : ` fra ${visDato(mål.fra)}`}`;
}

/** Reglene som trenger mer enn den korte teksten under arten, som avsnitt med kilde. Tom når ingen av artene har noen. */
export function artReglerHtml(arter, nå = new Date()) {
	const navn = new Set(arter.map((a) => a.trim().toLowerCase()));
	const dato = datoTekst(nå);
	const linjer = [];
	if (navn.has("kveite")) linjer.push(`${FREDET_KVEITE.replace("Kveite er fredet", "<strong>Kveite er fredet</strong>")} ${kildeLenke(SJØ_KILDER.fredet, "Fiskeridirektoratet")}`);
	const lyr = finnMål("Lyr");
	if (navn.has("lyr"))
		linjer.push(`<strong>Lyr:</strong> ${gjelder(lyr, dato) ? `minst ${lyr.cm} cm.` : `nytt minstemål på ${lyr.cm} cm fra ${visDato(lyr.fra)}. Fram til da er det ikke minstemål.`} ${kildeLenke(SJØ_KILDER.lyr, "Lovdata")}`);
	const sild = finnMål("Sild");
	if (navn.has("sild")) linjer.push(`<strong>Sild:</strong> minst ${sild.cm} cm. ${kildeLenke(SJØ_KILDER.høsting, "Lovdata")}`);
	if (navn.has("flyndre"))
		linjer.push(`<strong>Flyndre:</strong> ${FLYNDRER.map((a) => `${a.toLowerCase()} minst ${finnMål(a).cm} cm`).join(", ")}. ${kildeLenke(SJØ_KILDER.høsting, "Lovdata")}`);
	if (navn.has("leppefisk"))
		linjer.push(`<strong>Leppefisk:</strong> ikke lov å fiske med ruse. Størrelsesgrensene settes for ett år om gangen; sjekk dem hos ${kildeLenke(SJØ_KILDER.leppefisk, "Fiskeridirektoratet")}`);
	const laksefisk = LAKSEFISK.filter((a) => navn.has(a));
	if (laksefisk.length) {
		const hvem = laksefisk.join(" og ");
		const fredning = TEKST.sjøregler?.some((r) => r.laksefredning) ? " Kan være fredet i mars og april, se «Fiske i sjøen» lenger ned." : "";
		linjer.push(`<strong>${hvem[0].toUpperCase()}${hvem.slice(1)}:</strong> minst ${finnMål("Laks").cm} cm. Hold minst 100 m avstand til munningen når elva er stengt for fiske.${fredning} ${kildeLenke(SJØ_KILDER.laksefisk, "Lovdata")}`);
	}
	return linjer.length ? `<ul class="art-regler" aria-label="Regler for fisken her">${linjer.map((l) => `<li>${l}</li>`).join("")}</ul>` : "";
}

// ---------- Data ----------
let lastet = null;

/**
 * Sjøfiskeplassene: [{ id, nr, navn, adkomst, annet, lat, lng, sjø: true }], og etter dem plassene
 * brukerne har tipset om og eieren godkjent (`tips: true`, se plasstips.js). Tom liste uten nett.
 */
export function lastSjøplasser() {
	if (!SJØFISKE) return Promise.resolve([]);
	lastet ??= Promise.all([fetch(DATA_URL).then((svar) => (svar.ok ? svar.json() : { plasser: [] })), hentPlasstips(KOMMUNE_ID)])
		.then(([d, tips]) => [...d.plasser, ...tips].map((p) => ({ ...p, sjø: true })))
		.catch(() => {
			lastet = null;
			return [];
		});
	return lastet;
}

// ---------- Tekst ----------
/** Reglene for fiske i sjøen fra land, til infoboksen og «Regler & kort». */
export function sjøReglerHtml() {
	if (TEKST.sjøregler)
		return `<p><strong>Gratis fra land og båt</strong> med stang eller håndsnøre i sjøen. Ikke fiskekort.</p>
		${TEKST.sjøregler.map((r) => `<p>${esc(r.tekst)} <a href="${esc(r.kildeLenke)}" target="_blank" rel="noopener">Kilde: ${esc(r.kildeNavn)}</a></p>`).join("")}
		${minstemålHtml()}`;
	return `<p><strong>Gratis fra land og båt</strong> med stang eller håndsnøre i sjøen. Ikke fiskekort.</p>
		<p><strong>Laks, sjøørret og sjørøye:</strong> fisk minst 100 m fra grensa mellom elv og sjø, og fra båt
		bare med stang eller håndsnøre. <a href="${SJØ_KILDER.kommunen}" target="_blank" rel="noopener">Kilde: Karmøy kommune</a></p>
		${minstemålHtml()}`;
}

/**
 * Minstemålene i sjøen med lenker til Fiskeridirektoratet. Gjelder hele landet sør for 62° N, så de
 * vises også i kommunene uten sjøfiskeplasser i kartet (ved friluftsområdene i «Regler & kort»).
 */
export function minstemålHtml(nå = new Date()) {
	const dato = datoTekst(nå);
	const liste = (mål) => mål.filter((m) => !m.bareVedArt).map((m) => `${m.art} ${m.cm} cm`).join(", ");
	const kommer = MINSTEMÅL.filter((m) => !gjelder(m, dato));
	const nye = kommer.map((m) => `<strong>Nytt fra ${visDato(m.fra)}:</strong> ${m.art} ${m.cm} cm. `).join("");
	const uten = new Intl.ListFormat("nb").format(["makrell", "sei", ...kommer.map((m) => m.art.toLowerCase())]);
	return `<p><strong>Minstemål</strong> (Fiskeridirektoratet, sør for 62° N): ${liste(MINSTEMÅL.filter((m) => gjelder(m, dato)))}.
		${nye}Ikke minstemål på ${uten} til eget bruk${kommer.length ? " i dag" : ""}.
		<strong>Kveite er fredet</strong> hele året.
		<a href="${SJØ_KILDER.minstemål}" target="_blank" rel="noopener">Alle minstemål</a> ·
		<a href="${SJØ_KILDER.fredet}" target="_blank" rel="noopener">Fredede arter</a> ·
		<a href="${SJØ_KILDER.fritidsfiske}" target="_blank" rel="noopener">Regler for fritidsfiske</a></p>`;
}

/**
 * Artene vi har tegning av, med ordene kommunens tekst bruker om dem. Artene vises bare når teksten
 * om plassen nevner dem (ikke gjett). Kveite er nevnt to steder, men er ikke vanlig på Karmøy og er
 * tatt ut (eieren 2026-12-18).
 */
const ARTER_I_TEKST = [
	["Lyr", /\blyr/i],
	["Sei", /\bsei(?:fiske)?\b/i],
	["Torsk", /\btorsk/i],
	["Makrell", /\bmakrell/i],
	["Leppefisk", /leppefisk|berggylt|grønngylt/i],
	["Flyndre", /flyndre|rødspette|skrubbe/i],
	["Sjøørret", /sjøørret|sjøaure/i],
	["Laks", /\blaks/i],
	["Steinbit", /steinbit/i],
	["Horngjel", /horngjel/i],
];

const stedTekst = (p) => `${p.annet ?? ""} ${p.adkomst ?? ""}`;

/** Artene kommunens tekst nevner for plassen, i rekkefølgen over. */
export function arterVedPlassen(p) {
	const tekst = stedTekst(p);
	return ARTER_I_TEKST.filter(([, mønster]) => mønster.test(tekst)).map(([navn]) => navn);
}

/**
 * Tegninger med animasjon av fisken ved plassen (samme stil som «Arter i vannet»): artene kommunens
 * tekst nevner, og arter du selv har logget her (`egne`, fra loggen), merket «Din fangst» så de
 * skilles fra kommunens opplysninger (eieren 2026-12-18). Minstemål og andre fangstregler står ved hver
 * art (eieren 2026-12-31). Tom når det ikke er noe å vise.
 */
export function sjøArterHtml(p, egne = [], meldte = meldteArter(p.id), nå = new Date()) {
	const kommunens = arterVedPlassen(p);
	const fellesMeldte = meldte.filter((m) => !kommunens.some((k) => sammeArt(k, m.art)));
	const kjente = [...kommunens, ...fellesMeldte.map((m) => m.art)];
	const dine = [];
	for (const a of egne.map((x) => String(x ?? "").trim()).filter(Boolean))
		if (!kjente.some((k) => sammeArt(k, a)) && !dine.some((d) => sammeArt(d, a))) dine.push(a);
	if (!kjente.length && !dine.length) return "";
	const tittel = kommunens.length ? "Fisk som nevnes her" : fellesMeldte.length ? "Fisk som er fått her" : "Fisk du har fått her";
	const kilde = [
		kommunens.length ? (p.tips ? "Fra tipset om plassen." : p.kilde ? "Fra det kilden sier om plassen." : "Fra kommunens tekst om plassen.") : "",
		fellesMeldte.length ? MELDT_KILDE : "",
		dine.length ? "«Din fangst» er fra loggen din." : "",
	].filter(Boolean).join(" ");
	const regel = (art) => {
		const kort = artRegelKort(art, nå);
		return kort ? `<small class="art-regel">${esc(kort)}</small>` : "";
	};
	const tekst = stedTekst(p);
	const bareRegel = REGEL_UTEN_TEGNING.filter(([, mønster]) => mønster.test(tekst)).map(([navn]) => navn);
	return `<section class="arter-blokk" aria-label="${tittel}"><h3>${tittel}</h3>
		<ul class="arter">${[
			...kommunens.map((a) => `<li>${artSvg(a, 112, { film: true })}<span>${esc(a)}</span>${regel(a)}</li>`),
			...fellesMeldte.map((m) => `<li>${artSvg(m.art, 112, { film: true })}<span>${esc(m.art)}</span>${regel(m.art)}${meldtMerke(m)}</li>`),
			...dine.map((a) => `<li>${artSvg(a, 112, { film: true })}<span>${esc(a)}</span>${regel(a)}<small class="art-egen">Din fangst</small></li>`),
		].join("")}</ul>
		${artReglerHtml([...bareRegel, ...kjente, ...dine], nå)}
		<p class="arter-kilde">${kilde}</p></section>`;
}

/** Står der fiskene ellers står når teksten om plassen ikke nevner noen art, som «Arter ikke registrert» for vannene. */
const ARTER_IKKE_NEVNT = `<section class="arter-blokk" aria-label="Fisk som nevnes her"><p class="muted arter-ukjent">Arter ikke kjent – teksten om plassen nevner ingen fisk.</p></section>`;

/** Merket under navnet i infoboksen: hvor plassen er hentet fra, eller at den er et forslag eller et tips. */
export function sjøMerkeHtml(p) {
	if (p.forslag) return `<div class="badge badge-forslag">? Forslag · ingen kilde for fiske</div>`;
	if (p.tips) return TIPS_MERKE;
	return `<div class="badge badge-sjo">${p.kilde ? `≈ Sjøfiskeplass · ${esc(p.kilde)}` : `≈ Sjøfiskeplass nr. ${esc(p.nr)} i kommunens tur- og fiskekart`}</div>`;
}

/**
 * Infoteksten for en sjøfiskeplass (uten veivalg og knapper, som legges til i app.js). Fiskene vises
 * alltid, slik som for ferskvann (eieren 2026-12-21; før bare når «Sjøfiske fra land» var på); dine
 * egne arter fylles inn etterpå i [data-sjo-arter] (app.js, fra loggen). `etterArter` er HTML som skal stå rett
 * under fiskene («Gode tider i dag», været og flo og fjære). Merket står under navnet (sjøMerkeHtml).
 */
export function sjøInfoHtml(p, { etterArter = "" } = {}) {
	if (p.forslag) return forslagInfoHtml(p, etterArter);
	if (p.tips) return tipsInfoHtml(p, etterArter);
	const forbehold = p.kilde
		? `Appens sammendrag av <a href="${esc(p.lenke)}" target="_blank" rel="noopener">${esc(p.kilde)}</a> – kan være utdatert. Posisjonen er fra Kartverkets stedsnavn eller kildens kart og kan ligge et stykke fra der du fisker.`
		: "Tekst fra kommunens kart – kan være utdatert. Plassen er lest av kommunens kart og rettet mot Kartverkets kystlinje; den kan ligge noen titalls meter feil.";
	return `<div data-sjo-arter>${sjøArterHtml(p) || ARTER_IKKE_NEVNT}</div>
		${etterArter}
		${p.annet ? `<p class="sjo-annet">${esc(p.annet)}</p>` : ""}
		${p.regel ? `<p class="sjo-sone"><strong>Fredning:</strong> ${esc(p.regel)}</p>` : ""}
		<dl>
			${p.adkomst ? `<dt>Parkering og adkomst</dt><dd>${esc(p.adkomst)}</dd>` : ""}
		</dl>
		<p class="muted">${forbehold}</p>
		<section class="sjo-regler" aria-label="Regler for fiske i sjøen"><h3>Fiske i sjøen</h3>${sjøReglerHtml()}</section>`;
}

/** Hvor mange av plassene som er forslag uten kilde for fiske. */
export const antallForslag = (plasser) => plasser.filter((p) => p.forslag).length;

/**
 * Infoteksten for et forslag: et offentlig sted ved sjøen der ingen kilde sier at det fiskes. Advarselen
 * står øverst, og kilden som nevnes, gjelder bare beskrivelsen av stedet og adkomsten.
 */
function forslagInfoHtml(p, etterArter) {
	return `<div class="alert alert-usikkert"><span class="icon" aria-hidden="true">?</span><div><strong>Ikke en bekreftet fiskeplass</strong>
			<p>Appen har ikke funnet noen kilde som sier at det fiskes her. Stedet er foreslått fordi det er offentlig tilgjengelig
			og ligger ved sjøen. Se selv om det går an å fiske trygt, og om det er skilt eller forbud på stedet.</p></div></div>
		<div data-sjo-arter>${sjøArterHtml(p)}</div>
		${etterArter}
		${p.annet ? `<p class="sjo-annet">${esc(p.annet)}</p>` : ""}
		${p.regel ? `<p class="sjo-sone"><strong>Fredning:</strong> ${esc(p.regel)}</p>` : ""}
		<dl>
			${p.adkomst ? `<dt>Parkering og adkomst</dt><dd>${esc(p.adkomst)}</dd>` : ""}
		</dl>
		<p class="muted">Beskrivelsen av stedet er appens sammendrag av <a href="${esc(p.lenke)}" target="_blank" rel="noopener">${esc(p.kilde)}</a>, som ikke sier noe om fiske. Posisjonen er omtrentlig.</p>
		<section class="sjo-regler" aria-label="Regler for fiske i sjøen"><h3>Fiske i sjøen</h3>${sjøReglerHtml()}</section>`;
}

/**
 * Infoteksten for en plass en bruker har tipset om: advarselen står rett under fiskene, og teksten er
 * brukerens egen (godkjent av eieren), ikke en kildes.
 */
function tipsInfoHtml(p, etterArter) {
	return `<div data-sjo-arter>${sjøArterHtml(p) || ARTER_IKKE_NEVNT}</div>
		${tipsAdvarselHtml(p, visDato)}
		${etterArter}
		<p class="sjo-annet">${esc(p.annet)}</p>
		<section class="sjo-regler" aria-label="Regler for fiske i sjøen"><h3>Fiske i sjøen</h3>${sjøReglerHtml()}</section>`;
}
