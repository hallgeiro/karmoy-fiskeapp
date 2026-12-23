/**
 * Henter områdene der fiskerne tar krabbe og hummer, og fredningsområdene for hummer, fra
 * Fiskeridirektoratets åpne kartdata (NLOD), og skriver public/data/skalldyr.json. Fila er felles for alle
 * kommunene: områdene ligger på tvers av kommunegrensene, og den er liten.
 *
 *   npm run skalldyr:hent
 *
 * Feltene er «Fiskeplasser - passive redskap» der krabbe eller hummer er blant artene. De er tegnet grovt
 * etter intervju med fiskere. Hvilke kommuner et felt ligger i (og dermed minstemålet for krabbe), slås opp
 * hos Kartverket for punkter langs kanten. Fredningsområdene er grensene i forskriften og forenkles derfor
 * nesten ikke. Lokale tips (SKALLDYR_TIPS i scripts/kommuner/<id>.mjs) legges til feltene med `lokalt: true`. Kjør skriptet på nytt før hver hummersesong (1. oktober): det kommer stadig nye områder.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KOMMUNER } from "../public/kommuner.js";

// ---------- Konstanter ----------

const TJENESTE = "https://gis.fiskeridir.no/server/rest/services/FiskeridirWFS_fiskeri/MapServer";
const LAG = { felt: 98, fredet: 60 };
const KOMMUNEINFO = "https://ws.geonorge.no/kommuneinfo/v1/punkt";
/** Området det hentes for. Fredningsområder hos naboene (Kvitsøy, Mortavika) er med, så ingen ledes inn i et av dem. */
const BOKS = [4.5, 59.06, 6.7, 60.0];
/** Største avvik (meter) når linjene forenkles. */
const AVVIK_M = { felt: 40, fredet: 3 };
/** Så mange punkter langs kanten slås opp for å finne kommunene feltet ligger i. */
const OPPSLAG_PER_FELT = 12;
const ARTER = [["Krabbe", /KRABBE TASKE/], ["Hummer", /HUMMER/]];
/** Lesbar skrivemåte for navnene som er skrevet med store bokstaver eller nummerert i registeret. */
const NAVN = {
	"UTSIRA": "Utsira",
	"NAUTØYA": "Nautøya",
	"NORD OG SØR FOR KLEPP LYKT": "Nord og sør for Klepp lykt",
	"VESTRE BOKN SØR (2)": "Vestre Bokn sør",
	"Haugsneset- Stavnes": "Haugsneset–Stavnes",
	"Sparholmene i Kvitsøy kommune": "Sparholmene",
};
const METER_PER_GRAD = 111_320;

// ---------- Geometri ----------

/** Forenkler en ring [[lng, lat], …] med Douglas–Peucker; ingen punkter flyttes, og ringen forblir lukket. */
export function forenkle(ring, avvikM) {
	const kx = Math.cos((ring[0][1] * Math.PI) / 180) * METER_PER_GRAD;
	const p = ring.map(([x, y]) => [x * kx, y * METER_PER_GRAD]);
	const behold = new Set([0, ring.length - 1]);
	const avstand = ([x, y], [ax, ay], [bx, by]) => {
		const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
		const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
		return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
	};
	const stabel = [[0, ring.length - 1]];
	while (stabel.length) {
		const [fra, til] = stabel.pop();
		let størst = avvikM;
		let ved = -1;
		for (let i = fra + 1; i < til; i++) {
			const d = avstand(p[i], p[fra], p[til]);
			if (d > størst) [størst, ved] = [d, i];
		}
		if (ved < 0) continue;
		behold.add(ved);
		stabel.push([fra, ved], [ved, til]);
	}
	return ring.filter((_, i) => behold.has(i));
}

/** Polygonene i en GeoJSON-geometri som [polygon][ring][[lat, lng]], i Leaflets rekkefølge og fem desimaler. */
export function tilRinger(geometri, avvikM) {
	const polygoner = geometri.type === "MultiPolygon" ? geometri.coordinates : [geometri.coordinates];
	return polygoner
		.map((ringer) => ringer.map((r) => forenkle(r, avvikM)).filter((r) => r.length >= 4))
		.filter((ringer) => ringer.length)
		.map((ringer) => ringer.map((r) => r.map(([lng, lat]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5))])));
}

/** Om [lat, lng] ligger i ringen (strålemetoden). */
export function iRing([lat, lng], ring) {
	let inne = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [a, b] = [ring[i], ring[j]];
		if (a[0] > lat !== b[0] > lat && lng < ((b[1] - a[1]) * (lat - a[0])) / (b[0] - a[0]) + a[1]) inne = !inne;
	}
	return inne;
}

/** Om to områder overlapper: et hjørne i det ene ligger i det andre. Holder for å si fra om fredning i et felt. */
export function overlapper(a, b) {
	const treff = (x, y) => x.some(([ytre]) => ytre.some((p) => y.some(([ring]) => iRing(p, ring))));
	return treff(a, b) || treff(b, a);
}

/** Artene (krabbe og hummer) i et felt med sesongen fiskerne har oppgitt: [{ art, fra, til }]. */
export function arterIFelt(egenskaper) {
	const funnet = [];
	for (let i = 1; i <= 8; i++) {
		const art = ARTER.find(([, mønster]) => mønster.test(egenskaper[`fiskeart_${i}`] ?? ""))?.[0];
		if (art) funnet.push({ art, fra: egenskaper[`fra_${i}`]?.trim() || null, til: egenskaper[`til_${i}`]?.trim() || null });
	}
	return funnet;
}

/** Et lokalt tips på samme form som feltene fra Fiskeridirektoratet. */
export function lokaltFelt(tips, kommunenr) {
	return { id: tips.id, navn: tips.navn, lokalt: true, tekst: tips.tekst, arter: tips.arter.map((art) => ({ art, fra: null, til: null })), kommuner: [kommunenr], opphav: null, registrert: tips.dato, oppdatert: null, områder: [[tips.omriss]] };
}

// ---------- Henting ----------

async function hentJson(url) {
	const svar = await fetch(url);
	if (!svar.ok) throw new Error(`${svar.status} fra ${url}`);
	return svar.json();
}

async function hentLag(lag, hvor, boks) {
	const spørring = new URLSearchParams({ where: hvor, geometry: boks.join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", outFields: "*", f: "geojson" });
	const data = await hentJson(`${TJENESTE}/${lag}/query?${spørring}`);
	if (data.error || data.exceededTransferLimit) throw new Error(`Lag ${lag}: ${JSON.stringify(data.error ?? "for mange treff")}`);
	return data.features;
}

/** Kommunenumrene feltet ligger i, fra punkter langs kanten. Punkter uten kommune (utenfor grunnlinja) hoppes over. */
async function kommunerFor(ringer) {
	const punkter = ringer.flatMap((p) => p[0]);
	const steg = Math.max(1, Math.floor(punkter.length / OPPSLAG_PER_FELT));
	const utvalg = punkter.filter((_, i) => i % steg === 0);
	const nummer = await Promise.all(
		utvalg.map(async ([lat, lng]) => {
			const svar = await fetch(`${KOMMUNEINFO}?nord=${lat}&ost=${lng}&koordsys=4258`);
			if (svar.ok) return (await svar.json()).kommunenummer;
			if (svar.status !== 404) throw new Error(`${svar.status} fra kommuneinfo`);
			return null;
		}),
	);
	return [...new Set(nummer.filter(Boolean))].sort();
}

const dato = (ms) => (ms > 0 ? new Date(ms).toISOString().slice(0, 10) : null);
const navn = (tekst) => NAVN[tekst.trim()] ?? tekst.trim();

async function kjør() {
	const våre = new Set();
	const felt = [];
	for (const { id } of KOMMUNER.filter((k) => k.klar)) {
		const { KOMMUNENR } = await import(`../public/kommuner/${id}.js`);
		våre.add(KOMMUNENR);
		const { SKALLDYR_TIPS = [] } = await import(`./kommuner/${id}.mjs`);
		felt.push(...SKALLDYR_TIPS.map((t) => lokaltFelt(t, KOMMUNENR)));
	}
	for (const { properties: e, geometry } of await hentLag(LAG.felt, "status='A' AND (alle_arter LIKE '%KRABBE%' OR alle_arter LIKE '%HUMMER%')", BOKS)) {
		const områder = tilRinger(geometry, AVVIK_M.felt);
		const kommuner = await kommunerFor(områder);
		if (!kommuner.some((k) => våre.has(k))) continue;
		felt.push({ id: `felt-${e.objectid}`, navn: navn(e.stedsnavn), arter: arterIFelt(e), kommuner, opphav: e.opphav?.trim() || null, registrert: dato(e.dato_registrert), oppdatert: dato(e.dato_oppdatert), områder });
	}
	const fredet = (await hentLag(LAG.fredet, "1=1", BOKS)).map(({ properties: e, geometry }) => ({
		id: `fredet-${e.id}`, navn: navn(e.navn), regel: e.info.trim(), forskrift: e.forskrift, områder: tilRinger(geometry, AVVIK_M.fredet),
	}));
	for (const f of felt) {
		const navnene = fredet.filter((o) => overlapper(f.områder, o.områder)).map((o) => o.navn);
		if (navnene.length) f.fredet = navnene.sort((a, b) => a.localeCompare(b, "nb"));
	}
	const sortert = (liste) => liste.sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
	const linjer = (liste) => sortert(liste).map((x) => `\t\t${JSON.stringify(x)}`).join(",\n");
	const ut = `{\n\t"kilde": "Fiskeridirektoratet (NLOD)",\n\t"hentet": "${new Date().toISOString().slice(0, 10)}",\n\t"felt": [\n${linjer(felt)}\n\t],\n\t"fredet": [\n${linjer(fredet)}\n\t]\n}\n`;
	const fil = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public/data/skalldyr.json");
	await fs.writeFile(fil, ut);
	console.log(`${felt.length} felt og ${fredet.length} fredningsområder → ${path.relative(process.cwd(), fil)} (${Math.round(ut.length / 1024)} kB)`);
	for (const f of felt) console.log(` ${f.navn} [${f.kommuner}] ${f.arter.map((a) => `${a.art} ${a.fra}–${a.til}`).join(", ")}`);
	for (const f of fredet) console.log(` fredet: ${f.navn}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await kjør();
