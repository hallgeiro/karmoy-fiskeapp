// Regler og fiskekort: teksten i «Regler & kort» og visningen av kjøpesteder og grunneierlag.
// Kjøpestedene, grunneierlagene og kommunens lenker står i kommune.js, som også importen
// (scripts/hent-vann.mjs) leser, så de ikke kan bli ulike. Teksten i reglerHtml() er skrevet for Karmøy.

import { esc } from "/felles.js";
import { GRUNNEIERLAG, KILDER as KOMMUNE_KILDER, KOMMUNE_NAVN, SALG_PER_SONE } from "/kommune.js";
import { sjøReglerHtml } from "/sjofiske.js";

export const KILDER = {
	njff: "https://www.njff.no/fiske/fiskeregler",
	fritidsfiske: KOMMUNE_KILDER.fritidsfiske,
	fiskekart: KOMMUNE_KILDER.fiskekart,
};
/** Kjøpesteder per sone, fra kommunens side om fritidsfiske (kommune.js). */
export const KJØPESTEDER = SALG_PER_SONE;
export { GRUNNEIERLAG };
export const grunneierlagHtml = (sone) =>
	GRUNNEIERLAG[sone]
		? `<p class="grunneierlag">Fiskekortene utstedes av <strong>${esc(GRUNNEIERLAG[sone])}</strong>.</p>`
		: `<p class="grunneierlag muted">Kommunen oppgir ikke hvilket grunneierlag som står for denne sonen.</p>`;
const kartsøk = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.adresse ? `${s.navn}, ${s.adresse}` : `${s.navn} ${KOMMUNE_NAVN}`)}`;
const telLenke = (t) => `<a class="tel" href="tel:+47${t.replace(/\s/g, "")}">${esc(t)}</a>`;

/** Én linje per kjøpested: Vipps med nummer og kopier-knapp, butikk med adresse, telefon og kart. */
export function kjøpestedHtml(s) {
	if (s.type === "vipps")
		return `<li class="salg salg-vipps">
			<span><strong>Vipps ${esc(s.nummer)}</strong>${s.mottaker ? `<small>${esc(s.mottaker)}</small>` : ""}${s.info ? `<small>${esc(s.info)}</small>` : ""}</span>
			${s.lenke ? `<a href="${esc(s.lenke)}" target="_blank" rel="noopener">Åpne Vipps</a>` : ""}
			<button type="button" data-kopier="${esc(s.nummer)}">Kopier nr.</button></li>`;
	return `<li class="salg">
		<span><strong>${esc(s.navn)}</strong>${s.adresse ? `<small>${esc(s.adresse)}</small>` : s.sted ? `<small>${esc(s.sted)}</small>` : ""}${
			s.telefon?.length ? `<small>Tlf. ${s.telefon.map(telLenke).join(" / ")}</small>` : ""
		}</span>
		<a href="${esc(s.lenke || kartsøk(s))}" target="_blank" rel="noopener">${s.lenke ? "Nettside" : "Vis på kart"}</a></li>`;
}

export const BARN_INFO = `<strong>Barn under 16 år</strong> fisker gratis med stang og håndsnøre i innlandsvann fra 1. januar til 20. august.
	Gjelder ikke i vassdrag med laks eller sjøørret, og ikke i vann med fiskeforbud.`;

/** «Kjøp fiskekort» i infoboksen: vannets egne kjøpesteder, ellers sonens. */
export function salgHtml(v) {
	const salg = v.salg?.length ? v.salg : KJØPESTEDER[v.sone] ?? [];
	return `<h3>Kjøp fiskekort</h3>
		${grunneierlagHtml(v.sone)}
		<ul class="salg-liste">${salg.map(kjøpestedHtml).join("")}</ul>
		<p class="muted">Kommunen oppgir ikke priser – spør i butikken${salg.some((s) => s.type === "vipps") ? " eller se prisen i Vipps" : ""}.</p>`;
}

/**
 * «Regler & kort»: barn, fiskekortsonene med kjøpesteder, smittevern, sjøfiske, laks og andre vann.
 * `lagring` er hvordan vanndataene er lagret (fra db-worker), eller null før de er lastet.
 */
export function reglerHtml(lagring) {
	const LAGRING = { opfs: "lagret i nettleseren (OPFS)", "opfs-sahpool": "lagret i nettleseren (OPFS)", minne: "ikke lagret – hentes på nytt ved hvert besøk" };
	return `
		<ul class="regler">
			<li><h3>👧 Barn og unge</h3>
				<p>Barn under 16 år fisker gratis med stang og håndsnøre i innlandsvann fra 1. januar til 20. august
				(gjelder ikke lakse- og sjøørretførende vassdrag). <a href="${KILDER.njff}" target="_blank" rel="noopener">Kilde: NJFF</a></p></li>
			<li><h3>🎫 De 4 fiskekortsonene</h3>
				<p><strong>Vest-Karmøy</strong> (bl.a. Vipps 629636), <strong>Øst-Karmøy</strong>, <strong>Avaldsnes</strong>,
				samt <strong>Fastlandssiden og Fosen</strong>.</p>
				<p>Utsalgssteder lokalt er bl.a. MX Sport Kopervik, Basen Redskaper AS og Salar Sportsfiske.
				<a href="${KILDER.fritidsfiske}" target="_blank" rel="noopener">Kilde: Karmøy kommune</a></p>
				${Object.entries(KJØPESTEDER)
					.map(([sone, steder]) => `<h4>${esc(sone === "Fastlandet/Fosen" ? "Fastlandssiden og Fosen" : sone)}</h4>${grunneierlagHtml(sone)}<ul class="salg-liste">${steder.map(kjøpestedHtml).join("")}</ul>`)
					.join("")}
				<p class="muted">Fiskekortsalget drives av grunneierlagene, ikke kommunen, og fiskeretten i vannene utenfor fiskekortsonene tilhører grunneierne. Spør om pris i butikkene eller se prisen i Vipps (Vest-Karmøy).</p>
				<p class="pins-forklaring"><span class="pin pin-fiskekort"></span> Grønne vann på kartet er godkjente fiskevann.</p></li>
			<li class="regel-advarsel"><h3>🦠 Smittevern (vasspest)</h3>
				<p>Tørk eller desinfiser alltid vadere, håv og sluker før du flytter deg til et nytt vann på Karmøy,
				og fisk <strong>aldri</strong> i vann merket med rødt forbud.
				<a href="${KILDER.fiskekart}" target="_blank" rel="noopener">Kilde: Tur- og fiskekart for Karmøy (PDF)</a></p>
				<p class="pins-forklaring"><span class="pin pin-forbud">!</span> Røde vann har fiskeforbud.</p></li>
			<li><h3>🌊 Sjøfiske fra land</h3>
				${sjøReglerHtml()}
				<p class="pins-forklaring"><span class="pin pin-sjo"></span> Trykk på fiskeikonet oppe til høyre i kartet og velg «Ferskvannsfiske», «Sjøfiske fra land» eller begge. Artsmenyen under («Arter ferskvann», «Arter sjø» eller «Alle arter») viser artene for det du har valgt, og kartet viser stedene der arten er kjent.</p></li>
			<li><h3>🐟 Laks og sjøørret</h3>
				<p>Fiske etter anadrom fisk i elver/vassdrag krever statlig fiskeravgift (for personer over 18 år) i tillegg til eget fiskekort.</p></li>
			<li><h3>🏡 Andre vann</h3>
				<p class="pins-forklaring"><span class="pin pin-ukjent"></span> Gule/grå vann er ikke med i fiskekartet. Fiskeretten tilhører grunneier – spør om lov før du fisker.</p></li>
			<li><h3>🤝 Del arter og turer med andre</h3>
				<p>Loggen din blir på telefonen. Når du logger en fangst, kan du krysse av for å dele den: da sendes bare art, sted og dag, og den vises for alle i «Fått her siste 7 dager». Er arten ny for stedet, godkjenner appens eier den før den står i artslista. En tur under «Mine turer» kan deles med navnet, punktene og linja; den godkjennes også først.</p>
				<p>Under «Meld forhold her» i infoboksen kan du melde is, høy vannstand, stengt sti, full parkering eller annet hinder. Varselet vises for alle med en gang og forsvinner etter noen dager. Ser du noe som er feil eller mangler, bruk «Meld feil eller mangel her» nederst i infoboksen; appens eier godkjenner rettingen før den vises. Alt fra andre er merket «Meldt av brukere». Ingenting deles uten at du velger det, og ingen konto, navn eller IP-adresse lagres. Skal du bytte telefon, finner du «Flytt til ny telefon» under Backup i Min logg: loggen sendes kryptert med en kode og slettes fra serveren etterpå. I Min logg kan du bli med på en felles toppliste med et kallenavn; bare kallenavnet og antall topper sendes. Turer appens eier lager, deles med alle med en gang. Appen teller hvor ofte vann, sjøplasser og turer åpnes, uten noe som kan knyttes til deg, og ikke når nettleseren ber om å ikke bli sporet.</p></li>
		</ul>
		<div class="actions"><button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder og lisenser</button></div>
		<p class="kilde">Vann og kartdata: OpenStreetMap-bidragsytere (ODbL) og Kartverket. Fiskevann-data er ${LAGRING[lagring] ?? "ikke lastet"}.
		Sjekk alltid kommunens fiskekart før du drar – reglene kan endre seg.</p>`;
}
