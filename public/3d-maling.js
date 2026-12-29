// Måling av hvor jevnt «Fly turen» går på enheten den kjøres på (/3d.html?forslag=karmoymarsjen&maling=1).
// Laget fordi 3D hakket mer på eierens iPad etter en endring som så bedre ut i målingene ellers
// (2026-12-29, plans/jevn-bevegelse.md). Flyr det samme stykket flere ganger og bytter om det
// regner i 3D og hvor kartbildene regnes ut. Tallene vises på skjermen og sendes ikke noe sted; brukeren kan kopiere dem.
import { $, tilstand } from "/3d-felles.js";
import { settFastNedbør } from "/3d-himmel.js";
import { flisarbeid } from "/flisarbeid.js";
import { flismåte } from "/flismaate.js";
import { bildeTall, turTekst } from "/maaltall.js";

// ---------- Konstanter ----------
const TUR = "karmoymarsjen";
/** Så lenge (ms) måles hver flytur, regnet fra kameraet begynner å gå. */
const MÅL_MS = 30000;
/** Starter ikke flyturen innen dette, vises en melding i stedet for å vente for alltid. */
const START_FRIST_MS = 90000;
const SPØR_MS = 200;
const LAGRE_NØKKEL = "3d-maling";
/** Så mye regn (mm i timen) vises i turene med regn: fullt regnbilde (REGN_FULL_MM i 3d-himmel.js). */
const REGN_MM = 3;
const iSiden = (navn, direkte, ...args) => direkte(...args);
/** Det som sammenlignes: med og uten regn over kartet, og kartbildene regnet ut i egen tråd som i v1.0.799. */
const MÅTER = {
	tørt: { navn: "Uten regn", regn: 0, gjør: iSiden },
	regn: { navn: "Med regn", regn: REGN_MM, gjør: iSiden },
	tråd: { navn: "Uten regn, egen tråd (v1.0.799)", regn: 0, gjør: (navn, direkte, ...args) => flisarbeid(navn, ...args) },
};
/**
 * Den første turen teller ikke: den fyller lageret med kartbilder, så de neste har like vilkår. Resten går
 * fram og tilbake, så en enhet som blir varm og treg underveis, ikke gir den siste måten skylda.
 */
const TURER = ["tørt", "tørt", "regn", "tråd", "regn", "tørt"];

// ---------- Gangen i målingen ----------
// sessionStorage: siden lastes på nytt for hver flytur, så hver måte begynner med tomt minne
const les = () => JSON.parse(sessionStorage.getItem(LAGRE_NØKKEL) ?? "null");
const lagre = (m) => sessionStorage.setItem(LAGRE_NØKKEL, JSON.stringify(m));
const åpne = (fly) => location.replace(`/3d.html?forslag=${TUR}&maling=1${fly ? "&fly=1" : ""}`);
const vent = (ms) => new Promise((løs) => setTimeout(løs, ms));

function visKort(html) {
	const kort = document.querySelector(".maling3d") ?? document.body.appendChild(Object.assign(document.createElement("section"), { className: "maling3d" }));
	kort.innerHTML = html;
	return kort;
}

function visKnapp(tekst, html) {
	visKort(`${html}<button type="button" class="liten-knapp tekst">${tekst}</button>`).querySelector("button").addEventListener("click", () => {
		lagre({ turer: [], igang: false });
		åpne(true);
	});
}

function visResultat(m) {
	const enhet = `Skjerm ${innerWidth} × ${innerHeight}, tetthet ${devicePixelRatio}, ${navigator.userAgent}`;
	const tekst = [...m.turer.slice(1).map((tur) => turTekst(MÅTER[tur.måte].navn, tur)), enhet].join("\n");
	const kort = visKort('<strong>Målingen er ferdig</strong><pre></pre><button type="button" class="liten-knapp tekst">Kopier tallene</button>');
	kort.querySelector("pre").textContent = tekst;
	kort.querySelector("button").addEventListener("click", async (e) => {
		try {
			await navigator.clipboard.writeText(tekst);
			e.target.textContent = "Kopiert";
		} catch {
			getSelection().selectAllChildren(kort.querySelector("pre"));
			e.target.textContent = "Merket: velg Kopier";
		}
	});
}

/** Måler flyturen som er i gang i MÅL_MS. Gir null når den stoppes før det. */
function målFlytur(antallFliser) {
	const flyr = () => $("#fly-veien").getAttribute("aria-pressed") === "true";
	return new Promise((ferdig) => {
		const bilder = [];
		const fra = tilstand.kart.getCenter();
		const start = performance.now();
		const fliserFør = antallFliser();
		let forrige = null;
		let sett = fliserFør;
		const bilde = (nå) => {
			if (!flyr()) return ferdig(null);
			if (forrige !== null) bilder.push({ ms: nå - forrige, fliser: antallFliser() - sett });
			sett = antallFliser();
			forrige = nå;
			if (performance.now() - start < MÅL_MS) return requestAnimationFrame(bilde);
			ferdig({ tall: bildeTall(bilder), fliser: sett - fliserFør, mps: Math.round((1000 * tilstand.kart.getCenter().distanceTo(fra)) / MÅL_MS) });
		};
		requestAnimationFrame(bilde);
	});
}

/** Venter til kameraet er i gang med turen (kartbildene ved starten er lastet). */
async function ventPåStart() {
	const frist = performance.now() + START_FRIST_MS;
	while (performance.now() < frist) {
		const iGang = tilstand.stilKlar && $("#fly-veien").getAttribute("aria-pressed") === "true" && $("#flyr-tekst").textContent.startsWith("Stopp");
		// Før turen flytter kartet seg til startpunktet av seg selv (isMoving); selve turen flytter det bilde for bilde
		if (iGang && !tilstand.kart.isMoving()) return true;
		await vent(SPØR_MS);
	}
	return false;
}

/** Kalles av 3d.js før kartet lages, når adressen har ?maling. */
export async function startMåling() {
	const m = les();
	const flyr = new URLSearchParams(location.search).get("fly") === "1";
	if (!m || !flyr) {
		return visKnapp("Start målingen", "<strong>Måling av 3D</strong><p>Flyr starten av Karmøymarsjen seks ganger og måler hvor jevnt det går. Det tar omtrent fem minutter. La iPad-en ligge med siden framme og ikke ta på kartet.</p>");
	}
	// Merket sto igjen fra forrige lasting: siden krasjet eller ble lastet på nytt midt i turen
	if (m.igang) {
		m.turer.push({ måte: TURER[m.turer.length], avbrutt: true });
		m.igang = false;
		lagre(m);
	}
	const nr = m.turer.length;
	if (nr >= TURER.length) return visResultat(m);
	const måte = TURER[nr];
	let fliser = 0;
	flismåte.gjør = async (...args) => {
		const svar = await MÅTER[måte].gjør(...args);
		fliser++;
		return svar;
	};
	// Samme fart og høyde for alle, uten å endre valgene brukeren har lagret
	tilstand.fart = "sakte";
	tilstand.avstandValgt = "høyt";
	settFastNedbør(MÅTER[måte].regn);
	lagre({ ...m, igang: true });
	visKort(`<strong>Måler: tur ${nr + 1} av ${TURER.length}</strong>`);
	const lås = await navigator.wakeLock?.request("screen").catch(() => null);
	const tur = (await ventPåStart()) && (await målFlytur(() => fliser));
	lås?.release();
	if (!tur) {
		lagre({ ...m, igang: false });
		return visKnapp("Begynn på nytt", "<strong>Målingen stoppet</strong><p>Flyturen startet ikke eller ble stoppet. Sjekk at Karmøy er valgt i appen og at du har nett, og la siden stå framme.</p>");
	}
	lagre({ turer: [...m.turer, { måte, ...tur }], igang: false });
	åpne(true);
}
