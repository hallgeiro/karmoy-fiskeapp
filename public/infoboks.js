// Infoboksene: HTML-en for et vann og en sjøfiskeplass (fanene Info, Erfaringer og Fangster).
// Flyttet fra app.js (plans/rydding.md, steg 3). app.js åpner arket, flytter kartet og fyller
// fanene; her lages bare innholdet.

import { artSvg } from "/arter.js";
import { MELDT_KILDE, delteVekter, fellesNåHtml, meldteArter, meldtMerke, rettingerHtml, sammeArt } from "/deling.js";
import { STATUS, esc } from "/felles.js";
import { ikon } from "/ikoner.js";
import { fisketidKortHtml } from "/fisketider.js";
import { SONEMERKING, TEKST } from "/kommune.js";
import { BARN_INFO, KILDER, salgHtml, soneNavn } from "/regler.js";
import { MÅNEDER, sesongListeHtml } from "/sesong.js";
import { STEDSVÆR_FELT } from "/stedsvaer.js";
import { snittvektHtml } from "/snittvekt.js";
import { SJØ_KILDER, arterVedPlassen, sjøInfoHtml, sjøMerkeHtml } from "/sjofiske.js";

export { soneNavn };

const ARTER_KILDE = {
	fiskekart: KILDER.fiskekart ? `<a href="${KILDER.fiskekart}" target="_blank" rel="noopener">kommunens fiskekart</a>` : "",
	gbif: `fiskefunn i <a href="https://www.gbif.org/" target="_blank" rel="noopener">GBIF</a> (NINA, Vannmiljø, Artsobservasjoner m.fl.)`,
};
/** «GBIF 2024» (nyeste funn) under arter med funn i GBIF, ellers «Fiskekartet». */
export function artFunn(v, art) {
	const g = v.arter_gbif?.[art];
	if (!g) return `<small class="art-funn">${String(v.arter_kilde ?? "").includes("fiskekart") ? "Fiskekartet" : ""}</small>`;
	const [fra, til, n] = g;
	// Bare nyeste år vises; hele spennet og antall funn ligger i verktøytipset
	return `<small class="art-funn" title="${n} funn i GBIF${fra != null ? `, ${fra === til ? fra : `${fra}–${til}`}` : ""}">GBIF ${til ?? "år ukjent"}</small>`;
}

export const artKilde = (k) => {
	const deler = String(k ?? "").split(",").map((x) => ARTER_KILDE[x]).filter(Boolean);
	return deler.length ? `Kilde: ${deler.join(" og ")}.` : "";
};

/** Fanene Info, Erfaringer og Fangster; Erfaringer og Fangster fylles av app.js (visFane). */
function fanerHtml(etikett, infoNavn, info) {
	return `<div class="faner" role="tablist" aria-label="${etikett}">
			<button type="button" role="tab" data-fane="info">${infoNavn}</button>
			<button type="button" role="tab" data-fane="erfaringer">Erfaringer <span class="antall" data-antall="erfaringer"></span></button>
			<button type="button" role="tab" data-fane="fangster">Fangster <span class="antall" data-antall="fangster"></span></button>
		</div>
		<div class="fane-innhold" role="tabpanel" data-panel="info">${info}</div>
		<div class="fane-innhold" role="tabpanel" data-panel="erfaringer" hidden></div>
		<div class="fane-innhold" role="tabpanel" data-panel="fangster" hidden></div>`;
}

/**
 * Liten lenke til Google Maps for å kjøre bil med stemmenavigasjon. Appens egen vei («Vis veien hit»)
 * er hovedvalget (eieren 2026-12-21); Google får bare målet, ikke hvor du er.
 */
const kjørLenkeHtml = ({ lat, lng }) =>
	`<p class="kjor-lenke"><a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving" target="_blank" rel="noopener">Kjør hit i Google Maps</a></p>`;

/** Liten 3D-knapp ved siden av stedsnavnet (eieren 2026-12-21); erstatter «Se i 3D» i knapperaden. Står utenfor overskriften, så navnet leses alene. */
const knapp3dHtml = (se3d) => `<a href="${esc(se3d)}" class="knapp-3d" data-se-3d aria-label="Se i 3D" title="Se i 3D">3D</a>`;

/** Kommunens eget merke for et vann med fiskekort: én tekst for alle, eller én per kortordning (TEKST.fiskekortMerke). */
const fiskekortMerke = (sone) => (typeof TEKST.fiskekortMerke === "string" ? TEKST.fiskekortMerke : TEKST.fiskekortMerke?.[sone]);

/**
 * Infoboksen for et vann: statusen som merkelapp rett under navnet, så «Vis veien hit» (`veiValg`, HTML)
 * og kjørelenken til Google Maps (eieren 2026-12-21), arter, «Gode tider i dag» under fiskefigurene,
 * forklaringen til statusen (eller din egen merking `egen`), kjøp av fiskekort, adkomst og knapperaden.
 * 3D-knappen (`se3d`) står ved navnet.
 */
export function vannArkHtml(v, { egen, veiValg, se3d }) {
	const s = STATUS[v.status];
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=14&lat=${v.lat}&lon=${v.lng}&markerLat=${v.lat}&markerLon=${v.lng}`;
	const areal = v.areal_m2 ? (v.areal_m2 >= 100_000 ? `${(v.areal_m2 / 1e6).toLocaleString("nb", { maximumFractionDigits: 2 })} km²` : `${(v.areal_m2 / 1000).toLocaleString("nb", { maximumFractionDigits: 1 })} daa`) : null;

	let status;
	if (s.forbud)
		status = `<div class="alert alert-danger" role="alert"><span class="icon">${ikon("forbud", 26)}</span><div><strong>${esc(s.forklaring)}</strong>${esc(v.advarsel)}</div></div>`;
	else if (v.status === "fiskekort")
		status = salgHtml(v);
	else if (v.status === "fritt")
		status = `<div class="alert alert-fritt"><span class="icon" aria-hidden="true">✓</span><div><strong>${esc(TEKST.frittTittel)}</strong>
			${esc(TEKST.frittTekst)}</div></div>`;
	else if (v.status === "usikkert")
		status = `<div class="alert alert-usikkert"><span class="icon" aria-hidden="true">?</span><div><strong>${esc(s.forklaring)}</strong>
			${esc(v.advarsel)}</div></div>
			<div class="alert alert-info"><span class="icon" aria-hidden="true">ℹ</span><div>${BARN_INFO}</div></div>`;
	else if (egen) {
		const e = egen;
		status = `<div class="egen-merking">
				<div class="badge badge-egen">✎ Din egen merking – ikke bekreftet av kommunen</div>
				<p>Du har merket vannet som del av <strong>${esc(soneNavn(e.sone))}</strong>.${e.kilde ? ` Kilde: «${esc(e.kilde)}».` : ""}
				Vannet er ikke med i kommunens fiskekart – er du usikker, spør grunneier.</p>
				<button type="button" class="lenkeknapp" data-fjern-sone>Fjern merkingen</button>
			</div>
			${salgHtml({ salg: null, sone: e.sone })}`;
	} else
		status = `<div class="alert alert-ukjent"><span class="icon" aria-hidden="true">?</span><div><strong>${esc(TEKST.ukjentTittel)}</strong>
			${esc(TEKST.ukjentTekst)}</div></div>
			${SONEMERKING ? `<button type="button" class="knapp-stor sekundær" data-merk-sone>Merk som del av fiskekortsone …</button>` : ""}
			<div class="alert alert-info"><span class="icon" aria-hidden="true">ℹ</span><div>${BARN_INFO}</div></div>`;

	// Statusen som merkelapp rett under navnet (eieren 2026-12-22): svaret på «kan jeg fiske her?» først.
	// Forklaringen, kjøp av fiskekort og kildens ord står fortsatt lenger nede. Forbud har sin egen røde boks øverst.
	let merke = "";
	if (v.status === "fiskekort")
		merke = `<div class="badge badge-fiskekort">${fiskekortMerke(v.sone) ? esc(fiskekortMerke(v.sone)) : `✓ Godkjent fiskevann · Sone ${esc(v.sone)}${v.kartnr ? ` · Nr. ${esc(v.kartnr)} i fiskekartet` : ""}`}</div>`;
	else if (v.status === "fritt") merke = `<div class="badge merke-fritt">✓ ${esc(s.forklaring)}</div>`;
	else if (v.status === "usikkert") merke = `<div class="badge merke-usikkert">? ${esc(s.forklaring)}</div>`;
	else if (egen) merke = `<div class="badge merke-egen">✎ Din egen merking · ${esc(soneNavn(egen.sone))}</div>`;
	else if (!s.forbud) merke = `<div class="badge merke-ukjent">? ${esc(s.forklaring)}</div>`;

	const måned = new Date().getMonth() + 1;
	const sesong = sesongListeHtml(v.arter, måned);
	// Arter brukerne har meldt og eieren godkjent (deling.js): alltid etter kildenes arter og merket
	const meldte = meldteArter(v.id).filter((m) => !v.arter.some((a) => sammeArt(a, m.art)));
	const meldteLi = meldte.map((m) => `<li>${artSvg(m.art, 112, { film: true })}<span>${esc(m.art)}</span>${meldtMerke(m)}</li>`).join("");
	const arter = `<section class="arter-blokk" aria-label="Arter i vannet"><h3>Arter i vannet</h3>${
		v.arter.length
			? `<ul class="arter">${v.arter.map((a) => `<li>${artSvg(a, 112, { film: true })}<span>${esc(a)}</span>${artFunn(v, a)}</li>`).join("")}${meldteLi}</ul>${
					s.forbud ? `<p class="muted">Artene finnes i vannet, men det er ikke lov å fiske her.</p>` : ""
				}<p class="arter-kilde">${artKilde(v.arter_kilde)}${meldte.length ? ` ${MELDT_KILDE}` : ""}</p>${sesong ? `<div class="sesong"><h4>Nå i ${MÅNEDER[måned - 1]}</h4>${sesong}</div>` : ""}`
			: meldte.length
				? `<ul class="arter">${meldteLi}</ul><p class="arter-kilde">${KILDER.fiskekart ? "Verken kommunens fiskekart eller GBIF har" : "GBIF har ikke"} arter for vannet. ${MELDT_KILDE}</p>`
				: `<p class="muted arter-ukjent">Arter ikke registrert – ${KILDER.fiskekart ? "verken kommunens fiskekart eller fiskefunn i GBIF har" : "fiskefunn i GBIF har ikke"} opplysninger om dette vannet.</p>`
	}<div class="snittvekt" data-snittvekt>${snittvektHtml(v.id, [], { delte: delteVekter(v.id, v.arter) })}</div></section>`;
	const info = `
		${arter}
		${s.forbud ? "" : fisketidKortHtml(v)}
		${s.forbud ? "" : status}
		${v.beskrivelse ? `<p>${esc(v.beskrivelse)}</p>` : ""}
		<dl>
			${v.adkomst ? `<dt>Parkering og adkomst</dt><dd>${esc(v.adkomst)}<br><small class="muted">Fra kommunens fiskekart – kan være utdatert.</small></dd>` : ""}
			${areal ? `<dt>Areal</dt><dd>${areal}</dd>` : ""}
		</dl>
		<div class="actions">
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
			${KILDER.fiskekart ? `<a href="${KILDER.fiskekart}" target="_blank" rel="noopener" class="secondary">Kommunens fiskekart</a>` : ""}
		</div>
		${rettingBlokk(v.id)}`;

	return `
		${s.forbud ? status : ""}
		<div class="ark-tittel"><h2>${esc(v.navn)}</h2>${knapp3dHtml(se3d)}</div>
		${merke ? `<div class="status-topp">${merke}</div>` : ""}
		${veiValg}
		${kjørLenkeHtml(v)}
		${s.forbud ? "" : `<button type="button" class="knapp-stor logg-hurtig" data-ny="fangst">+ Logg fangst</button>`}
		${s.forbud ? "" : fellesNåBlokk(v.id, v.arter)}
		${fanerHtml("Om vannet", "Info &amp; fiskekort", info)}`;
}

/** Varsler, fangstrapport og «Meld forhold» fra brukerne (deling.js); fylles på nytt i app.js. */
const fellesNåBlokk = (id, kjente) => `<section class="felles-naa" aria-label="Meldt av brukere nå" data-felles-naa>${fellesNåHtml(id, kjente)}</section>`;

/** Godkjente rettinger og «Meld feil eller mangel» (deling.js); fylles på nytt i app.js. */
const rettingBlokk = (id) => `<section class="rettinger" aria-label="Rettinger fra brukere" data-rettinger>${rettingerHtml(id)}</section>`;

/** Flo og fjære; fylles av app.js når Kartverket har svart. */
const TIDEVANN_FELT = `<section class="sjo-tidevann" aria-label="Flo og fjære"><h3>Flo og fjære</h3><div data-tidevann><p class="muted">Henter fra Kartverket …</p></div></section>`;

/**
 * Infoboksen for en sjøfiskeplass, i samme rekkefølge som for et vann (eieren 2026-12-28): merket under navnet,
 * veien, loggknappen, og i Info-fanen fiskene først, så «Gode tider i dag», været, flo og fjære, tekst og regler.
 */
export function sjøArkHtml(p, { veiValg, se3d, område = null }) {
	const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${p.lat}&lon=${p.lng}&markerLat=${p.lat}&markerLon=${p.lng}`;
	const info = `
		${sjøInfoHtml(p, { etterArter: `${fisketidKortHtml(p)}${STEDSVÆR_FELT}${TIDEVANN_FELT}` })}
		<div class="actions">
			<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
			${p.tips ? "" : p.lenke ? `<a href="${esc(p.lenke)}" target="_blank" rel="noopener" class="secondary">Kilden</a>` : `<a href="${SJØ_KILDER.fiskekart}" target="_blank" rel="noopener" class="secondary">Kommunens fiskekart</a>`}
			${område && område.lenke !== p.lenke ? `<a href="${esc(område.lenke)}" target="_blank" rel="noopener" class="secondary">Friluftsområdet</a>` : ""}
			<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
		</div>
		${rettingBlokk(p.id)}`;
	// Samme faner og loggknapp som for vannene (eieren 2026-12-18: «Ta loggføring neste»)
	return `
		<div class="ark-tittel"><h2>${esc(p.navn)}</h2>${knapp3dHtml(se3d)}</div>
		<div class="status-topp">${sjøMerkeHtml(p)}</div>
		${veiValg}
		${kjørLenkeHtml(p)}
		<button type="button" class="knapp-stor logg-hurtig" data-ny="fangst">+ Logg fangst</button>
		${fellesNåBlokk(p.id, arterVedPlassen(p))}
		${fanerHtml("Om plassen", "Info &amp; regler", info)}`;
}
