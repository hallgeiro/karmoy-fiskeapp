// Snittvekten for fisken i et vann (eieren 2026-12-31): regnet av alle fangstene som er veid der, dine og
// dem andre har delt, og vekten kildene oppgir (SNITTVEKT i kommunefila). Fangstene og kildene vises
// hver for seg og blandes aldri.

import { sammeArt } from "./deling.js";
import { esc, vekt } from "./felles.js";
import { SNITTVEKT } from "./kommune.js";

// ---------- Utregning ----------

const INGEN_DELTE = { server: [], kø: [] };

/**
 * Snittvekten per art av alle fangstene som er veid: dine egne og dem andre har delt. Fangster uten vekt
 * teller ikke. Samme art skrevet på to måter («Brunørret» og «Ørret») regnes sammen, under navnet på den første.
 *
 * Fangster du selv har delt, ligger både i loggen og i summen fra serveren. De telles derfor bare i summen
 * fra serveren, eller i køen når de ikke er sendt ennå. Har serveren færre enn du har sendt (arten venter
 * på godkjenning, eller kopien på enheten er gammel), brukes bare din egen logg.
 * @param {{ art: string, vekt_gram: number | null, delt_vekt_gram?: number | null }[]} egne fangstene i loggen din
 * @param {{ server: { art: string, sum: number, antall: number }[], kø: { art: string, vekt_gram: number }[] }} [delte] fra delteVekter (deling.js)
 * @returns {{ art: string, snitt: number, antall: number, egne: number, andre: number }[]} flest veide først
 */
export function snittPerArt(egne, delte = INGEN_DELTE) {
	const grupper = [];
	const gruppe = (art) => {
		let g = grupper.find((x) => sammeArt(x.art, art));
		if (!g) grupper.push((g = { art, egne: [], udelte: [], kø: [], sum: 0, antall: 0 }));
		return g;
	};
	for (const f of egne) {
		if (!(f.vekt_gram > 0)) continue;
		const g = gruppe(f.art);
		g.egne.push(f.vekt_gram);
		if (!(f.delt_vekt_gram > 0)) g.udelte.push(f.vekt_gram);
	}
	for (const f of delte.kø) gruppe(f.art).kø.push(f.vekt_gram);
	for (const f of delte.server) {
		const g = gruppe(f.art);
		g.sum += f.sum;
		g.antall += f.antall;
	}
	const summer = (vekter) => vekter.reduce((a, b) => a + b, 0);
	return grupper
		.map((g) => {
			const sendt = g.egne.length - g.udelte.length - g.kø.length;
			const medAndre = g.antall > 0 && g.antall >= sendt;
			const lokale = medAndre ? [...g.udelte, ...g.kø] : g.egne;
			const antall = lokale.length + (medAndre ? g.antall : 0);
			const sum = summer(lokale) + (medAndre ? g.sum : 0);
			return { art: g.art, snitt: Math.round(sum / antall), antall, egne: g.egne.length, andre: Math.max(0, antall - g.egne.length) };
		})
		.filter((g) => g.antall > 0)
		.sort((a, b) => b.antall - a.antall || a.art.localeCompare(b.art, "nb"));
}

// ---------- Visning ----------

const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const rad = (art, tall, under, klasse = "") => `<li${klasse}><span>${esc(stor(art))}</span> <b>${tall}</b><small>${under}</small></li>`;

/** Raden for fangstene: «Dine fangster» når bare du har veid fisk her, ellers ett snitt av alle. */
function fangstRad({ art, snitt, antall, egne, andre }) {
	const tall = esc(vekt(snitt));
	const fisk = antall === 1 ? "1 fisk veid" : `snitt av ${antall} veide fisk`;
	if (!andre) return rad(art, tall, `Dine fangster: ${fisk}`, ' class="vekt-egen"');
	return rad(art, tall, `Alle fangster: ${fisk}${egne ? `, ${egne} av dem ${egne === 1 ? "din" : "dine"}` : ""}. Meldt av brukere.`, ' class="vekt-alle"');
}

function kildeRad(k) {
	const lenke = `<a href="${esc(k.lenke)}" target="_blank" rel="noopener">${esc(k.kilde)}</a>`;
	const merknad = k.merknad ? ` (${esc(k.merknad)})` : "";
	if (k.snitt) return rad(k.art, esc(vekt(k.snitt)), `Prøvefiske med garn i ${k.år}: snitt av ${k.antall} fisk${merknad}. ${lenke}`);
	return rad(k.art, `${k.fra}–${k.til} g`, `Oppgitt størrelse, ikke et målt snitt${merknad}. ${lenke}`);
}

/**
 * «Snittvekt» under artene i infoboksen, eller tom tekst når verken fangstene eller kildene har vekt for vannet.
 * @param {string} vannId
 * @param {Parameters<typeof snittPerArt>[0]} fangster dine fangster i vannet
 * @param {{ delte?: Parameters<typeof snittPerArt>[1], kilder?: typeof SNITTVEKT }} [valg]
 */
export function snittvektHtml(vannId, fangster, { delte = INGEN_DELTE, kilder = SNITTVEKT } = {}) {
	const rader = [...snittPerArt(fangster, delte).map(fangstRad), ...(kilder[vannId] ?? []).map(kildeRad)];
	return rader.length ? `<h3>Snittvekt</h3><ul>${rader.join("")}</ul>` : "";
}
