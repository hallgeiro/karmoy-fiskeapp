// Regler og fiskekort: teksten i «Regler & kort» og visningen av kjøpesteder og grunneierlag.
// Kjøpestedene, grunneierlagene og kommunens lenker står i kommune.js, som også importen
// (scripts/hent-vann.mjs) leser, så de ikke kan bli ulike. Det som gjelder overalt (barn, laks, deling),
// står her; det kommunen har oppgitt om fiskekort, smittevern og andre vann, kommer fra TEKST i kommunens fil.

import { esc } from "/felles.js";
import { ikon } from "/ikoner.js";
import { GRUNNEIERLAG, I_KOMMUNEN, KILDER as KOMMUNE_KILDER, KOMMUNE_NAVN, LAKSEELVER, LANDSDELER, SALG_PER_SONE, SJØFISKE, FRILUFT_SIDE, SONER, SONE_VISNINGSNAVN, STANDARD_STATUS, TEKST, UTSALG } from "/kommune.js";
import { lakseelverHtml } from "/lakseelver.js";
import { minstemålHtml, sjøReglerHtml } from "/sjofiske.js";
import { FRILUFT_FORKLARING } from "/friluft.js";
import { skalldyrReglerHtml } from "/skalldyr.js";

export const KILDER = {
	njff: "https://www.njff.no/fiske/fiskeregler",
	fritidsfiske: KOMMUNE_KILDER.fritidsfiske,
	fiskekart: KOMMUNE_KILDER.fiskekart,
};
/** Kjøpesteder per sone, fra kommunens side om fritidsfiske (kommune.js). */
export const KJØPESTEDER = SALG_PER_SONE;
export { GRUNNEIERLAG };
/** Sonens navn i løpende tekst («Fastlandet/Fosen» heter «Fastlandssiden og Fosen»). */
export const soneNavn = (sone) => SONE_VISNINGSNAVN[sone] ?? sone;
/** Linja over kjøpestedene: kommunens egen tekst (TEKST.salgInnledning), ellers grunneierlaget for sonen. */
export const grunneierlagHtml = (sone) => {
	if (TEKST.salgInnledning) return `<p class="grunneierlag">${esc(TEKST.salgInnledning)}</p>`;
	return GRUNNEIERLAG[sone]
		? `<p class="grunneierlag">Fiskekortene utstedes av <strong>${esc(GRUNNEIERLAG[sone])}</strong>.</p>`
		: `<p class="grunneierlag muted">Kommunen oppgir ikke hvilket grunneierlag som står for denne sonen.</p>`;
};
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
		}${s.info ? `<small>${esc(s.info)}</small>` : ""}</span>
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
		<p class="muted">${esc(TEKST.salgFot)}${salg.some((s) => s.type === "vipps") ? " eller se prisen i Vipps" : ""}.</p>`;
}

const liste = (deler, siste = " og ") => (deler.length > 1 ? `${deler.slice(0, -1).join(", ")}${siste}${deler.at(-1)}` : deler.join(""));

/**
 * Én sone i «Regler & kort» som en gruppe som åpnes (som i vannlista), så de samme butikkene ikke
 * står etter hverandre for hver sone. Linja under navnet sier hvor mange kjøpesteder sonen har.
 */
function soneGruppeHtml(sone) {
	const steder = KJØPESTEDER[sone];
	const antall = steder.length === 1 ? "1 kjøpested" : `${steder.length} kjøpesteder`;
	return `<details class="vannliste-gruppe sone-gruppe"><summary><span>${esc(soneNavn(sone))}<small>${steder.length ? antall : "Ingen kjøpesteder oppgitt"}</small></span></summary>
			${grunneierlagHtml(sone)}<ul class="salg-liste">${steder.map(kjøpestedHtml).join("")}</ul></details>`;
}

/** Avsnittet om fiskekortsonene, laget fra sonene og kjøpestedene i kommunens fil. */
function sonerHtml() {
	const soner = Object.keys(KJØPESTEDER);
	const sonetekst = soner.map((sone) => {
		const vipps = KJØPESTEDER[sone].find((s) => s.type === "vipps");
		return `<strong>${esc(soneNavn(sone))}</strong>${vipps ? ` (bl.a. Vipps ${esc(vipps.nummer)})` : ""}`;
	});
	const butikker = Object.values(UTSALG).filter((s) => s.type === "butikk").map((s) => esc(s.navn));
	return `<li><h3>${ikon("kort")} De ${soner.length} fiskekortsonene</h3>
				<p>${liste(sonetekst, ",\n\t\t\t\tsamt ")}.</p>
				<p>Utsalgssteder lokalt er bl.a. ${liste(butikker)}.
				<a href="${KILDER.fritidsfiske}" target="_blank" rel="noopener">Kilde: ${esc(KOMMUNE_NAVN)} kommune</a></p>
				${soner.map(soneGruppeHtml).join("")}
				<p class="muted">${esc(TEKST.reglerFiskekortFot)}</p>
				<p class="pins-forklaring"><span class="pin pin-fiskekort"></span> Grønne vann på kartet er godkjente fiskevann.</p></li>`;
}

/** Avsnittet om fiskekort i en kommune uten soner: kommunens egen tekst (TEKST.reglerFiskekort) og kontakten. */
function fiskekortUtenSonerHtml() {
	const t = TEKST.reglerFiskekort;
	const kilde = t.kildeLenke ? `<a href="${esc(t.kildeLenke)}" target="_blank" rel="noopener">Kilde: ${esc(t.kildeNavn)}</a>` : `<span class="muted">Kilde: ${esc(t.kildeNavn)}</span>`;
	return `<li><h3>${ikon("kort")} ${esc(t.tittel)}</h3>
				${t.avsnitt.map((a) => `<p>${esc(a)}</p>`).join("")}
				<ul class="salg-liste">${Object.values(UTSALG).map(kjøpestedHtml).join("")}</ul>
				<p>${kilde}</p>
				${TEKST.reglerFiskekortFot ? `<p class="muted">${esc(TEKST.reglerFiskekortFot)}</p>` : ""}
				${SONER.length ? `<p class="pins-forklaring"><span class="pin pin-fiskekort"></span> Grønne vann på kartet krever fiskekort.</p>
				<p class="pins-forklaring"><span class="pin pin-forbud">!</span> Røde vann har fiskeforbud.</p>` : ""}
				${STANDARD_STATUS === "fritt" || TEKST.frittTekst ? `<p class="pins-forklaring"><span class="pin pin-fritt"></span> Blå vann er frie å fiske i ifølge kommunen.</p>` : ""}</li>`;
}

/** Smittevern fra kommunens kilde, eller tomt når kommunen ikke har oppgitt noe. */
function smittevernHtml() {
	const t = TEKST.smittevern;
	if (!t) return "";
	return `<li class="regel-advarsel"><h3>${ikon("varsel")} ${esc(t.tittel)}</h3>
				<p>${esc(t.tekst)}
				og fisk <strong>aldri</strong> i vann merket med rødt forbud.
				<a href="${esc(t.kildeLenke)}" target="_blank" rel="noopener">Kilde: ${esc(t.kildeNavn)}</a></p>
				<p class="pins-forklaring"><span class="pin pin-forbud">!</span> Røde vann har fiskeforbud.</p></li>`;
}

/**
 * «Regler & kort»: barn, fiskekort i kommunen med kjøpesteder, smittevern, sjøfiske, laks og andre vann.
 * `lagring` er hvordan vanndataene er lagret (fra db-worker), eller null før de er lastet.
 */
export function reglerHtml(lagring) {
	const LAGRING = { opfs: "lagret i nettleseren (OPFS)", "opfs-sahpool": "lagret i nettleseren (OPFS)", minne: "ikke lagret – hentes på nytt ved hvert besøk" };
	return `
		<ul class="regler">
			<li><h3>${ikon("barn")} Barn og unge</h3>
				<p>Barn under 16 år fisker gratis med stang og håndsnøre i innlandsvann fra 1. januar til 20. august
				(gjelder ikke lakse- og sjøørretførende vassdrag). <a href="${KILDER.njff}" target="_blank" rel="noopener">Kilde: NJFF</a></p></li>
			${TEKST.reglerFiskekort ? fiskekortUtenSonerHtml() : sonerHtml()}
			<li><h3>${ikon("liste")} Finn et vann eller en topp i en liste</h3>
				<p>Trykk på fiskeikonet oppe til høyre i kartet og velg «Velg vann fra liste». ${LANDSDELER ? `Vannene er delt i ${esc(new Intl.ListFormat("nb").format(LANDSDELER.navn.map((n) => n.toLowerCase())))} etter hvor de ligger; inndelingen er appens egen og grov.` : "Vannene er gruppert etter fiskerett."} Åpne en gruppe, eller søk på navn eller art, og trykk på vannet for å se det i kartet. Lukker du vannet, kommer du tilbake til lista.</p>
				<p>Turlista står med turene som starter nærmest deg først når appen får bruke posisjonen din. Søk på navn, eller velg en lengde. I listene over vann og topper trykker du «Nærmest meg» for å få det samme. Trykk igjen for å få gruppene tilbake. Posisjonen brukes bare i telefonen.</p>
				<p>Toppene har sin egen liste: trykk på turikonet og velg «Topper». Øverst står toppene appen har en tur til${LANDSDELER ? "" : ", og resten er delt etter høyde"}. Trykk på en topp for å se den i kartet; har appen en tur dit, står den under «Tur hit».</p></li>
			<li><h3>${ikon("vind")} Vær og farevarsler</h3>
				<p>Åpne en tur eller en sjøfiskeplass for å se været de neste tolv timene der. Vindkast på 14 m/s eller mer er uthevet. Gjelder et farevarsel fra Meteorologisk institutt på stedet, står det øverst. For en tur gjelder varselet midten av turen, så sjekk selv når turen er lang. Uten nett viser appen siste lagrede varsel for kommunen og ingen farevarsler.</p></li>
			<li><h3>${ikon("støvel")} Stier på flyfoto og egne turer</h3>
				<p>Bytter du til flyfoto og zoomer inn, ligger de stiplede stiene fra kartet over bildet i gult. Slå dem av og på med turikonet. Når du lager en egen tur og trykker nær en sti, legges punktet på stien, og turen følger stiene der det går. En sti i kartet kan være gjengrodd eller vanskelig å se i terrenget.</p></li>
			<li><h3>${ikon("støvel")} Følg meg på turen</h3>
				<p>Åpne en tur og trykk «Følg meg på turen». Da flytter prikken din seg i kartet mens du går, og appen sier fra når du har kommet bort fra turen. Det virker bare med appen åpen og skjermen på, og det bruker mer batteri enn vanlig. Posisjonen din lagres ikke og sendes ikke.</p></li>
			<li><h3>${ikon("varsel")} Nødhjelp</h3>
				<p>Trykk på «SOS» til høyre i kartet. Der står nødnumrene og posisjonen din i store tall, til å lese opp eller sende. Det virker uten nett, men du må ha dekning for å ringe. Appen varsler ingen for deg.</p></li>
			${smittevernHtml()}
			${SJØFISKE ? `<li><h3>${ikon("bølge")} Sjøfiske fra land</h3>
				${sjøReglerHtml()}
				<p class="pins-forklaring"><span class="pin pin-sjo"></span> Trykk på fiskeikonet oppe til høyre i kartet og velg «Ferskvannsfiske», «Sjøfiske fra land» eller begge. Artsmenyen under («Arter ferskvann», «Arter sjø» eller «Alle arter») viser artene for det du har valgt, og kartet viser stedene der arten er kjent.</p>
				${TEKST.sjøregler ? `<p class="pins-forklaring"><span class="pin pin-sjo pin-sjo-forslag"></span> Oransje merker er forslag: offentlige steder ved sjøen der appen ikke har funnet noen kilde som sier at det fiskes. Blå merker har en kilde som nevner fiske.</p>` : ""}
				<p class="pins-forklaring"><span class="pin pin-sjo pin-sjo-tips"></span> Lilla merker er tips fra brukere, godkjent av appens eier, men ikke kontrollert mot en kilde. Kjenner du en plass som mangler, velg «Tips om en fiskeplass som mangler» under «Sjøfiske fra land» og trykk i kartet der plassen er.</p></li>` : ""}
			<li id="skalldyr"><h3>${ikon("krabbe")} Krabbe og hummer</h3>
				${skalldyrReglerHtml()}</li>
			${FRILUFT_SIDE ? `<li><h3>${ikon("tre")} ${SJØFISKE ? "Friluftsområder" : "Friluftsområder og fiske i sjøen"}</h3>
				<p class="pins-forklaring"><span class="pin pin-friluft"></span> ${FRILUFT_FORKLARING} Slå dem av og på under fiskeikonet oppe til høyre i kartet.</p>
				${SJØFISKE ? "" : `<p>Fiske i sjøen med stang og håndsnøre krever ikke fiskekort. Reglene står hos Fiskeridirektoratet.</p>
				${minstemålHtml()}`}</li>` : ""}
			<li id="lakseelver"><h3>${ikon("fisk")} Laks og sjøørret i elv</h3>
				${lakseelverHtml(LAKSEELVER, { iKommunen: I_KOMMUNEN })}</li>
			${TEKST.andreVann ? `<li><h3>${ikon("hus")} Andre vann</h3>
				<p class="pins-forklaring"><span class="pin pin-ukjent"></span> ${esc(TEKST.andreVann)}</p></li>` : ""}
			<li><h3>${ikon("vekt")} Snittvekt i vannet</h3>
				<p>Fører du vekten når du logger en fangst, viser infoboksen for vannet snittvekten av fisken du har veid der. Fangster andre har delt med vekt, regnes med i det samme snittet, og da står det «Alle fangster» og hvor mange som er dine. Noen vann har også vekt fra prøvefiske eller en annen kilde, med lenke. Prøvefisket kan være gammelt; årstallet står ved siden av.</p></li>
			<li><h3>${ikon("del")} Send et sted til en venn</h3>
				<p>Trykk på delikonet ved siden av krysset når et vann, en sjøfiskeplass, en topp eller en tur er åpen. Vennen får en lenke som åpner stedet i appen, også når de har valgt en annen kommune. En tur du har laget selv, åpnes i 3D; punktene i turen står i lenken, så del den ikke hvis den starter hjemme hos deg og du ikke vil vise det.</p></li>
			<li><h3>${ikon("del")} Del arter og turer med andre</h3>
				<p>Loggen din blir på telefonen. Når du logger en fangst, kan du krysse av for å dele den: da sendes bare art, sted og dag, og vekten når fisken er tatt i et vann. Fangsten vises for alle i «Fått her siste 7 dager», og vekten regnes med i snittvekten for vannet. Er arten ny for stedet, godkjenner appens eier den før den står i artslista. En tur under «Mine turer» kan deles med navnet, punktene og linja; den godkjennes også først.</p>
				<p>Under «Meld forhold her» i infoboksen kan du melde is, høy vannstand, stengt sti, full parkering eller annet hinder. Varselet vises for alle med en gang og forsvinner etter noen dager. Ser du noe som er feil eller mangler, bruk «Meld feil eller mangel her» nederst i infoboksen; appens eier godkjenner rettingen før den vises. Et tips om en sjøfiskeplass som mangler, sender bare navnet og teksten du skriver og punktet du trykker på i kartet, og vises først når appens eier har godkjent det. Alt fra andre er merket «Meldt av brukere». Ingenting deles uten at du velger det, og ingen konto, navn eller IP-adresse lagres. Skal du bytte telefon, finner du «Flytt til ny telefon» under Backup i Min logg: loggen sendes kryptert med en kode og slettes fra serveren etterpå. I Min logg kan du bli med på en felles toppliste med et kallenavn; bare kallenavnet og antall topper sendes. Turer appens eier lager, deles med alle med en gang. Appen teller hvor ofte vann, sjøplasser og turer åpnes, uten noe som kan knyttes til deg, og ikke når nettleseren ber om å ikke bli sporet.</p></li>
		</ul>
		<div class="actions"><button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder og lisenser</button></div>
		<p class="kilde">Vann og kartdata: OpenStreetMap-bidragsytere (ODbL) og Kartverket. Fiskevann-data er ${LAGRING[lagring] ?? "ikke lastet"}.
		${KILDER.fiskekart ? "Sjekk alltid kommunens fiskekart før du drar" : "Spør kommunen eller grunneier hvis du er usikker"} – reglene kan endre seg.</p>`;
}
