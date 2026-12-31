// Snittvekten for fisken i et vann (eieren 2026-12-31): regnet av fangstene du selv har veid der, og
// vekten kildene oppgir (SNITTVEKT i kommunefila). De to vises hver for seg og blandes aldri.

import { sammeArt } from "./deling.js";
import { esc, vekt } from "./felles.js";
import { SNITTVEKT } from "./kommune.js";

// ---------- Utregning ----------

/**
 * Snittvekten per art av fangstene som er veid; fangster uten vekt teller ikke. Samme art skrevet på
 * to måter («Brunørret» og «Ørret») regnes sammen, under navnet på den første.
 * @param {{ art: string, vekt_gram: number | null }[]} fangster
 * @returns {{ art: string, snitt: number, antall: number }[]} flest veide først
 */
export function snittPerArt(fangster) {
	const grupper = [];
	for (const f of fangster) {
		if (!(f.vekt_gram > 0)) continue;
		let g = grupper.find((x) => sammeArt(x.art, f.art));
		if (!g) grupper.push((g = { art: f.art, sum: 0, antall: 0 }));
		g.sum += f.vekt_gram;
		g.antall++;
	}
	return grupper
		.map(({ art, sum, antall }) => ({ art, snitt: Math.round(sum / antall), antall }))
		.sort((a, b) => b.antall - a.antall || a.art.localeCompare(b.art, "nb"));
}

// ---------- Visning ----------

const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const rad = (art, tall, under, klasse = "") => `<li${klasse}><span>${esc(stor(art))}</span> <b>${tall}</b><small>${under}</small></li>`;

function egenRad({ art, snitt, antall }) {
	return rad(art, esc(vekt(snitt)), `Dine fangster: ${antall === 1 ? "1 fisk veid" : `snitt av ${antall} veide fisk`}`, ' class="vekt-egen"');
}

function kildeRad(k) {
	const lenke = `<a href="${esc(k.lenke)}" target="_blank" rel="noopener">${esc(k.kilde)}</a>`;
	const merknad = k.merknad ? ` (${esc(k.merknad)})` : "";
	if (k.snitt) return rad(k.art, esc(vekt(k.snitt)), `Prøvefiske med garn i ${k.år}: snitt av ${k.antall} fisk${merknad}. ${lenke}`);
	return rad(k.art, `${k.fra}–${k.til} g`, `Oppgitt størrelse, ikke et målt snitt${merknad}. ${lenke}`);
}

/**
 * «Snittvekt» under artene i infoboksen, eller tom tekst når verken loggen eller kildene har vekt for vannet.
 * @param {string} vannId
 * @param {{ art: string, vekt_gram: number | null }[]} fangster dine fangster i vannet
 */
export function snittvektHtml(vannId, fangster, kilder = SNITTVEKT) {
	const rader = [...snittPerArt(fangster).map(egenRad), ...(kilder[vannId] ?? []).map(kildeRad)];
	return rader.length ? `<h3>Snittvekt</h3><ul>${rader.join("")}</ul>` : "";
}
