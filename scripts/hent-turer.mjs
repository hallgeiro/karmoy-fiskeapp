#!/usr/bin/env node
/**
 * Henter de merkede fotrutene i Karmøy kommune (kommunenr. 1149) fra Kartverkets Turrutebasen
 * (WFS «Tur- og friluftsruter», CC BY 4.0) og skriver public/data/<kommune>/turer.json.
 *
 *   npm run tur:hent                              # hent fra Kartverket, skriv turer.json
 *   node scripts/hent-turer.mjs --fra-fil tur.xml  # bruk et lagret WFS-svar (ingen nettverk)
 *
 * Dataene består av stibiter (`deler`: linje og hva stien følger) og ruter (`ruter`: navn,
 * vedlikeholdsansvarlig, gradering og hvilke biter ruta består av). En bit kan høre til flere ruter.
 * Bare biter med midtpunkt innenfor kommunegrensa (Kartverkets kommuneinfo) tas med.
 * Ruter uten navn heter «Ukjent» i Turrutebasen; her får de `navn: null`.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { forenkleLinje, punktIRing } from "./hent-vann.mjs";
import { DATA_MAPPE, IMPORT_BOKS, KOMMUNENR } from "../public/kommune.js";

/** Samme boks som hent-vann.mjs (Karmøy med fastlandsdelen), som lat,lng,lat,lng i EPSG:4258. */
const BOKS = `${IMPORT_BOKS.sør},${IMPORT_BOKS.vest},${IMPORT_BOKS.nord},${IMPORT_BOKS.øst}`;
const WFS_URL = `https://wfs.geonorge.no/skwms1/wfs.turogfriluftsruter?service=WFS&version=2.0.0&request=GetFeature&typeNames=app:Fotrute&bbox=${BOKS},urn:ogc:def:crs:EPSG::4258`;
const GRENSE_URL = `https://ws.geonorge.no/kommuneinfo/v1/kommuner/${KOMMUNENR}/omrade?utkoordsys=4258`;
/** Linjene forenkles med denne toleransen; kartet viser dem ikke skarpere enn et par meter. */
const FORENKLE_M = 2;
/** Navnet Turrutebasen gir ruter uten navn. */
const UKJENT_NAVN = "Ukjent";
const M_PER_GRAD_LAT = 111_320;

const rund = (n) => Math.round(n * 1e5) / 1e5; // ~1 m

/** Første verdi av `<app:felt>` i en XML-bit, eller null når feltet mangler eller er tomt. */
function felt(xml, navn) {
	const m = xml.match(new RegExp(`<app:${navn}>([^<]*)</app:${navn}>`));
	const verdi = m?.[1].trim();
	return verdi ? verdi.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">") : null;
}

/**
 * Leser Fotrute-objektene i et WFS-svar (GML 3.2, EPSG:4258 med bredde før lengde).
 * Gir [{ linje: [[lng, lat], …], følger, ruter: [{ nr, navn, vedlikehold, gradering, type }] }].
 */
export function lesFotruter(gml) {
	return gml
		.split(/<app:Fotrute\s/)
		.slice(1)
		.map((objekt) => {
			const tall = (objekt.match(/<gml:posList[^>]*>([^<]*)</)?.[1] ?? "").trim().split(/\s+/).map(Number);
			const linje = [];
			for (let i = 0; i + 1 < tall.length; i += 2) linje.push([tall[i + 1], tall[i]]);
			const ruter = [...objekt.matchAll(/<app:FotruteInfo>([\s\S]*?)<\/app:FotruteInfo>/g)].map(([, info]) => {
				const navn = felt(info, "rutenavn");
				return {
					nr: felt(info, "rutenummer"),
					navn: navn === UKJENT_NAVN ? null : navn,
					vedlikehold: felt(info, "vedlikeholdsansvarlig"),
					gradering: felt(info, "gradering"),
					type: felt(info, "spesialFotrutetype"),
				};
			});
			return { linje, følger: felt(objekt, "ruteFølger"), ruter };
		})
		.filter((d) => d.linje.length >= 2);
}

/** Om [lng, lat] ligger i en GeoJSON-MultiPolygon (eller Polygon), med hull. */
export function iOmrådet(punkt, geometri) {
	const polygoner = geometri.type === "Polygon" ? [geometri.coordinates] : geometri.coordinates;
	return polygoner.some(([ytre, ...hull]) => punktIRing(punkt, ytre) && !hull.some((h) => punktIRing(punkt, h)));
}

/** Lengden av en linje [[lng, lat], …] i km. */
export function lengdeKm(linje) {
	let m = 0;
	for (let i = 1; i < linje.length; i++) {
		const [a, b] = [linje[i - 1], linje[i]];
		const mx = M_PER_GRAD_LAT * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
		m += Math.hypot((b[0] - a[0]) * mx, (b[1] - a[1]) * M_PER_GRAD_LAT);
	}
	return m / 1000;
}

/**
 * Setter sammen turdataene: bitene innenfor kommunen (forenklet og rundet), og én rute per navn
 * (Turrutebasen har flere rutenummer med samme navn, f.eks. Gamle kjerkeveg) eller per rutenummer
 * når navnet mangler, med lengden av bitene sine. Ruter sorteres etter navn; uten navn sist.
 */
export function lagTurdata(deler, grense, { hentet, kilde }) {
	const med = deler.filter((d) => iOmrådet(d.linje[Math.floor(d.linje.length / 2)], grense));
	const ruter = new Map();
	const utDeler = med.map((d, i) => {
		for (const r of d.ruter) {
			const nøkkel = r.navn ?? r.nr;
			if (!nøkkel) continue;
			const rute = ruter.get(nøkkel) ?? { navn: r.navn, vedlikehold: r.vedlikehold, gradering: r.gradering, type: r.type, deler: [], km: 0 };
			if (rute.deler.includes(i)) continue;
			rute.deler.push(i);
			rute.km += lengdeKm(d.linje);
			// Ulike opplysninger for samme navn: behold den første som finnes
			rute.vedlikehold ??= r.vedlikehold;
			rute.gradering ??= r.gradering;
			ruter.set(nøkkel, rute);
		}
		const lat = d.linje[0][1];
		const linje = forenkleLinje(d.linje, FORENKLE_M, M_PER_GRAD_LAT * Math.cos((lat * Math.PI) / 180), M_PER_GRAD_LAT).map(([x, y]) => [rund(x), rund(y)]);
		return { linje, følger: d.følger };
	});
	const sortert = [...ruter.values()]
		.map((r) => ({ ...r, km: Math.round(r.km * 10) / 10 }))
		.sort((a, b) => (a.navn === null) - (b.navn === null) || (a.navn ?? "").localeCompare(b.navn ?? "", "nb"));
	return { hentet, kilde, ruter: sortert, deler: utDeler };
}

async function hentTekst(url) {
	const svar = await fetch(url);
	if (!svar.ok) throw new Error(`HTTP ${svar.status} fra ${new URL(url).host}`);
	return svar.text();
}

async function main() {
	const args = process.argv.slice(2);
	const fraFil = args.includes("--fra-fil") ? args[args.indexOf("--fra-fil") + 1] : null;
	const gml = fraFil ? await fs.readFile(fraFil, "utf8") : await hentTekst(WFS_URL);
	const grense = JSON.parse(await hentTekst(GRENSE_URL)).omrade;
	const deler = lesFotruter(gml);
	const data = lagTurdata(deler, grense, {
		hentet: new Date().toISOString().slice(0, 10),
		kilde: "Kartverket, Turrutebasen (Tur- og friluftsruter), CC BY 4.0",
	});
	const ut = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", DATA_MAPPE, "turer.json");
	await fs.mkdir(path.dirname(ut), { recursive: true });
	await fs.writeFile(ut, `${JSON.stringify(data)}\n`);
	const navngitte = data.ruter.filter((r) => r.navn);
	const km = data.deler.reduce((sum, d) => sum + lengdeKm(d.linje), 0);
	console.error(`Skrev ${data.deler.length} stibiter (${km.toFixed(1)} km) og ${data.ruter.length} ruter til ${path.relative(process.cwd(), ut)}`);
	console.error(`  med navn: ${navngitte.map((r) => `${r.navn} (${r.km} km)`).join(", ")}`);
	console.error(`  utenfor kommunen: ${deler.length - data.deler.length} biter`);
}

const erHovedprogram = typeof process !== "undefined" && process.argv?.[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (erHovedprogram) {
	main().catch((e) => {
		console.error(`Feil: ${e.message}`);
		process.exit(1);
	});
}
