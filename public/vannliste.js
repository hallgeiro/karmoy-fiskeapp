// Vannlista: alle vannene i den valgte kommunen som liste, så et vann kan velges uten å lete i kartet
// (eieren 2026-12-22: «en listevisning av vann per kommune som vi har turer»). Hver gruppe er et
// nedtrekk som står lukket til brukeren åpner det eller søker (eieren 2026-12-22: «nedtrekk for at det
// ikke skal bli for mye info om gangen»). Gruppene er kommunens landsdeler der den har det (LANDSDELER:
// Karmøy har vest, øst, nord og fastlandet), ellers fiskeretten. Åpnes fra fiskepanelet. app.js eier
// vannene og åpner det som velges; her lages HTML-en.

import { esc } from "./felles.js";
import { LANDSDELER } from "./kommune.js";
import { nærmesteFørst } from "./naermeg.js";
import { forenkle } from "./sok.js";

/**
 * Rekkefølgen etter fiskerett (rad-id fra statusRader i tegnforklaring.js): der du kan fiske først,
 * forbudene sist. Brukes på gruppene, og på vannene inne i en landsdel.
 */
const FISKERETT = ["fiskekort", "fritt", "usikkert", "egen", "ukjent", "forbud"];

/**
 * Linja under navnet. I en landsdel står fiskeretten først (gruppa sier den ikke); ellers sonen
 * (kommunens, eller brukerens egen merking). Så artene og om du har fisket der.
 */
function undertekst(v, { rad, egenSone, harFisket, avstand }) {
	const deler = avstand ? [avstand] : [];
	if (rad) deler.push(rad.navn);
	else if (v.sone) deler.push(esc(v.sone));
	else if (egenSone) deler.push(`${esc(egenSone)} (din merking)`);
	deler.push(v.arter.length ? esc(v.arter.join(", ")) : "arter ikke kjent");
	if (harFisket) deler.push("du har fisket her");
	return deler.join(" · ");
}

/** «43 vann, 15 med fiskekort» for en landsdel; det siste skjules under et søk, der tallet foran er treffene. */
function delInfo(vann, kategori) {
	const medKort = vann.filter((v) => kategori(v) === "fiskekort").length;
	return `<span data-antall-vist>${vann.length}</span> vann${medKort ? `<span data-skjul-ved-søk>, ${medKort} med fiskekort</span>` : ""}`;
}

/**
 * Gruppene i lista: { id, navn, pin, info, vann, medRett }. Med landsdeler er det én gruppe per del,
 * med vannene etter fiskerett og så navn; ellers én per rad i tegnforklaringen, sortert på navn.
 * Med `nær` (posisjonen din, { lng, lat }) er det én gruppe med alle vannene, de nærmeste først.
 */
function grupperFor(vann, { rader, kategori, landsdeler, nær }) {
	if (nær) return [{ id: "naer", navn: "Nærmest deg", pin: "", info: `<span data-antall-vist>${vann.length}</span> vann, avstand i luftlinje`, vann: nærmesteFørst(vann, nær), medRett: true }];
	const påNavn = (a, b) => a.navn.localeCompare(b.navn, "nb");
	if (landsdeler) {
		const rett = (v) => FISKERETT.indexOf(kategori(v));
		return landsdeler.navn.map((navn, nr) => {
			const iDelen = vann.filter((v) => landsdeler.finn(v.lat, v.lng) === navn).sort((a, b) => rett(a) - rett(b) || påNavn(a, b));
			return { id: `del-${nr}`, navn, pin: "", info: delInfo(iDelen, kategori), vann: iDelen, medRett: true };
		});
	}
	return FISKERETT.flatMap((id) => {
		const rad = rader.find((r) => r.id === id);
		if (!rad) return [];
		const iGruppa = vann.filter((v) => kategori(v) === id).sort(påNavn);
		return [{ id, navn: rad.navn, pin: `<span class="pin ${rad.pin}">${rad.tekst}</span>`, info: `${rad.info} (<span data-antall-vist>${iGruppa.length}</span>)`, vann: iGruppa, medRett: false }];
	});
}

/**
 * Lista over vannene som nedtrekk (se grupperFor). `rader` er radene fra statusRader, `kategori(v)` gir
 * rad-id-en til et vann, `egenSone(v)` brukerens egen sonemerking (eller undefined) og `fisket` er
 * id-ene til vannene med fangst eller erfaring i loggen. Knappene har `data-vann` (id) og `data-søk`
 * (navn og arter, forenklet) som søkefeltet filtrerer på. `åpne` er id-ene til gruppene som skal stå
 * åpne (se åpneGrupper); de andre er lukket. `landsdeler` er kommunens LANDSDELER (byttes ut i testene).
 */
export function vannlisteHtml(vann, { rader, kategori, egenSone = () => undefined, fisket = new Set(), åpne = new Set(), landsdeler = LANDSDELER, nær = null }) {
	if (!vann.length) return `<p class="muted">Vannene er ikke hentet ennå. Prøv igjen når du har dekning.</p>`;
	const grupper = grupperFor(vann, { rader, kategori, landsdeler, nær }).filter((g) => g.vann.length);
	const html = grupper
		.map((g) => {
			// En kommune med bare én gruppe har ingenting å velge mellom: vis vannene med en gang
			const åpen = åpne.has(g.id) || grupper.length === 1;
			return `<details class="vannliste-gruppe" data-gruppe="${g.id}"${åpen ? " open" : ""}>
			<summary>${g.pin}<span>${g.navn}<small>${g.info}</small></span></summary>
			<ul class="turliste">${g.vann
				.map((v) => {
					const rad = rader.find((r) => r.id === kategori(v));
					return `<li><button type="button" data-vann="${esc(v.id)}" data-søk="${esc(forenkle(`${v.navn} ${v.arter.join(" ")}`))}">
					<span class="pin ${rad.pin}">${rad.tekst}</span><span><strong>${esc(v.navn)}</strong><small>${undertekst(v, { rad: g.medRett ? rad : null, egenSone: egenSone(v)?.sone, harFisket: fisket.has(v.id), avstand: v.avstand })}</small></span></button></li>`;
				})
				.join("")}</ul>
		</details>`;
		})
		.join("");
	return `${html}<p class="muted vannliste-tom" hidden>Ingen vann passer til søket.</p>`;
}

/** Id-ene til gruppene brukeren selv har åpnet i `rot` (vannlista eller topplista), så de står åpne når lista tegnes på nytt. */
export function åpneGrupper(rot) {
	return new Set([...rot.querySelectorAll(".vannliste-gruppe[open]:not([data-åpnet-av-søk])")].map((g) => g.dataset.gruppe));
}

/**
 * Viser bare vannene i `rot` (innholdet fra vannlisteHtml, eller toppene fra topplisteHtml) som har alle
 * ordene i `tekst` i `data-søk` (navnet og artene). Grupper uten treff skjules, og tallet i overskriften følger med. Under et søk åpnes
 * gruppene med treff; de lukkes igjen når søket tømmes (ikke de brukeren selv åpnet). Returnerer antall treff.
 */
export function filtrerVannliste(rot, tekst) {
	const ord = forenkle(tekst).split(/\s+/).filter(Boolean);
	let treff = 0;
	for (const gruppe of rot.querySelectorAll(".vannliste-gruppe")) {
		let iGruppa = 0;
		for (const knapp of gruppe.querySelectorAll("[data-søk]")) {
			const vis = ord.every((o) => knapp.dataset.søk.includes(o));
			knapp.parentElement.hidden = !vis;
			if (vis) iGruppa++;
		}
		gruppe.hidden = iGruppa === 0;
		if (ord.length && !gruppe.open) {
			gruppe.open = true;
			gruppe.dataset.åpnetAvSøk = "";
		} else if (!ord.length && "åpnetAvSøk" in gruppe.dataset) {
			gruppe.open = false;
			delete gruppe.dataset.åpnetAvSøk;
		}
		gruppe.querySelector("[data-antall-vist]").textContent = iGruppa;
		const utenSøk = gruppe.querySelector("[data-skjul-ved-søk]");
		if (utenSøk) utenSøk.hidden = ord.length > 0;
		treff += iGruppa;
	}
	const tom = rot.querySelector(".vannliste-tom");
	if (tom) tom.hidden = treff > 0;
	return treff;
}
