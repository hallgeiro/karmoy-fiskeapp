// Årstiden for fisket: hva norske kilder sier om de ulike artene gjennom året (eieren 2026-12-17:
// «når på året er det best å fiske … ta med noe av det»). Bare det kildene sier; for arter og
// måneder kildene ikke sier noe om, vises ingenting. Kildene er Store norske leksikon (SNL), Norges
// Jeger- og Fiskerforbund (NJFF) og Lovdata, lest 2026-12-17.
//
// Vår regnes som mars–mai, sommer juni–august, høst september–november og vinter desember–februar
// (vanlig inndeling i Norge). Kildene sier «om våren etter isløsning» uten måned; på Karmøy er det
// sjelden is, så vi bruker vårmånedene.
import { esc } from "./felles.js";

const KILDE = {
	snlØrret: { navn: "SNL: ørret", url: "https://snl.no/%C3%B8rret" },
	njffØrret: { navn: "NJFF: ørret", url: "https://www.njff.no/fiske/fiske-i-ferskvann/orret" },
	snlGjedde: { navn: "SNL: gjedde", url: "https://snl.no/gjedde" },
	njffGjedde: { navn: "NJFF: gjedde", url: "https://www.njff.no/fiske/fiske-i-ferskvann/gjedde" },
	snlAbbor: { navn: "SNL: abbor", url: "https://snl.no/abbor" },
	njffAbbor: { navn: "NJFF: abbor", url: "https://www.njff.no/fiske/fiske-i-ferskvann/abbor" },
	njffSuter: { navn: "NJFF: suter", url: "https://www.njff.no/fiske/fiske-i-ferskvann/suter" },
	snlKarpe: { navn: "SNL: karpe", url: "https://snl.no/karpe_-_fisk" },
	njffKarpe: { navn: "NJFF: karpe", url: "https://www.njff.no/fiske/fiske-i-ferskvann/karpe" },
	lovdataInnlandsfisk: { navn: "Lovdata: innlandsfiskeforskriften § 2", url: "https://lovdata.no/dokument/SF/forskrift/2009-06-26-851" },
};

const VÅR = [3, 4, 5];
const SOMMER = [6, 7, 8];
const HØST = [9, 10, 11];
const VINTER = [12, 1, 2];

/**
 * Per art: tekster for måneder (1–12), hver med kilde. Den første regelen som gjelder måneden, brukes.
 * `alltid` gjelder hele året (f.eks. at ål er fredet).
 */
const ARTER = {
	ørret: {
		gyting: { tekst: "Gyter om høsten, oftest september–oktober.", kilde: KILDE.snlØrret },
		regler: [
			{ måneder: [9, 10], tekst: "Gytetid. Lokale fiskeregler kan ha fredningstid i gytetiden – sjekk reglene for vannet.", kilde: KILDE.snlØrret },
			{ måneder: SOMMER, tekst: "Er overflaten over 18–20 °C, står ørreten gjerne dypere, men tar turer opp etter mat.", kilde: KILDE.njffØrret },
			{ måneder: [...VÅR, 11, ...VINTER], tekst: "Bitevillig det meste av året, og trives best i 8–15 °C vann.", kilde: KILDE.njffØrret },
		],
	},
	gjedde: {
		gyting: { tekst: "Gyter om våren på grunt vann, helst der det er vannplanter.", kilde: KILDE.snlGjedde },
		regler: [
			{ måneder: VÅR, tekst: "Om våren går gjedda grunnere mot gyteområdene.", kilde: KILDE.njffGjedde },
			{ måneder: SOMMER, tekst: "Om sommeren står den dypere; flue er best vår og høst, når gjedda går grunnere.", kilde: KILDE.njffGjedde },
			{ måneder: [...HØST, ...VINTER], tekst: "Høst og vinter er de to beste årstidene for meitefiske.", kilde: KILDE.njffGjedde },
		],
	},
	abbor: {
		gyting: { tekst: "Gyter tidlig om våren, like etter isgang.", kilde: KILDE.snlAbbor },
		regler: [
			{ måneder: VÅR, tekst: "Gytetid tidlig om våren.", kilde: KILDE.snlAbbor },
			{ måneder: [...SOMMER, ...HØST, ...VINTER], tekst: "Godværsfisk: biter best når sola skinner og lufttrykket er stabilt. Mark fungerer året rundt.", kilde: KILDE.njffAbbor },
		],
	},
	suter: {
		gyting: { tekst: "Gyter på forsommeren, i juni og juli.", kilde: KILDE.njffSuter },
		regler: [
			{ måneder: SOMMER, tekst: "Sommermånedene er en fin tid å fiske suter.", kilde: KILDE.njffSuter },
			{ måneder: [...VÅR, ...HØST], tekst: "Er trolig bare næringsaktiv fra vår til høst.", kilde: KILDE.njffSuter },
		],
	},
	karpe: {
		gyting: { tekst: "Gyter sent om våren eller tidlig sommer (juni).", kilde: KILDE.njffKarpe },
		regler: [{ måneder: VINTER, tekst: "Om vinteren ligger karpen nedgravd i bunnen i en dvalelignende tilstand.", kilde: KILDE.snlKarpe }],
	},
	ål: {
		alltid: { tekst: "Fredet: det er ikke lov å fiske etter ål (forbudt siden 1. juli 2009).", kilde: KILDE.lovdataInnlandsfisk, forbud: true },
	},
};

/** Månedsnavn til overskrifter. */
export const MÅNEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];

// ---------- Ren logikk (testes i test/sesong.spec.mjs) ----------

/**
 * Hva kildene sier om arten i måneden (1–12): { tekst, kilde: { navn, url }, forbud? }, eller null
 * når kildene ikke sier noe. Artsnavnet kan ha stor forbokstav.
 */
export function sesongFor(art, måned) {
	const a = ARTER[String(art ?? "").toLowerCase()];
	if (!a) return null;
	if (a.alltid) return a.alltid;
	return a.regler.find((r) => r.måneder.includes(måned)) ?? null;
}

/** Gytetiden for arten med kilde, eller null. */
export function gytingFor(art) {
	return ARTER[String(art ?? "").toLowerCase()]?.gyting ?? null;
}

/** Arter som har noe om årstiden, i fast rekkefølge (ørret først). */
export const SESONGARTER = Object.keys(ARTER);

// ---------- Visning ----------

/**
 * Liste for artene i måneden med kildelenker, til infoboksen og Fisketider. Arter kildene ikke sier
 * noe om, hoppes over; tom streng hvis ingen gjenstår. `medGyting` tar med gytetiden for hver art.
 */
export function sesongListeHtml(arter, måned, { medGyting = false } = {}) {
	const lenke = (k) => `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.navn)}</a>`;
	const rader = arter
		.map((art) => ({ art, s: sesongFor(art, måned), g: medGyting ? gytingFor(art) : null }))
		.filter((r) => r.s || r.g)
		.map(({ art, s, g }) => {
			const deler = [s && `${esc(s.tekst)} <small class="sesong-kilde">(${lenke(s.kilde)})</small>`, g && g.tekst !== s?.tekst && `${esc(g.tekst)} <small class="sesong-kilde">(${lenke(g.kilde)})</small>`].filter(Boolean);
			return `<li${s?.forbud ? ' class="sesong-forbud"' : ""}><b>${esc(art[0].toUpperCase() + art.slice(1))}:</b> ${deler.join(" ")}</li>`;
		});
	return rader.length ? `<ul class="sesong-liste">${rader.join("")}</ul>` : "";
}
