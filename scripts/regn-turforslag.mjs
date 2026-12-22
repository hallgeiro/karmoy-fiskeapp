#!/usr/bin/env node
/**
 * Regner ut turforslagene i turlista og skriver public/data/karmoy/turforslag.json (lista er håndplukket for Karmøy).
 *
 *   npm run dev                      # appen må kjøre (gangveien regnes i nettleseren)
 *   npm run turforslag:regn          # slår opp stedene i Kartverkets stedsnavn og regner turene
 *
 * Turene er kjente turer på Karmøy som eieren har pekt på (DNT Haugesund Turistforening sine turtips,
 * Komoot og eierens egen liste, 2026-12-21). Sporene derfra har ingen åpen lisens og kopieres ikke.
 * I stedet slås stedene i beskrivelsen opp i Kartverkets stedsnavn (SSR, CC BY 4.0), og gangveien
 * mellom dem regnes som en gåtur (gatur.js: Kartverkets kart, merkede turstier og kommunens turkart).
 * Traseen er derfor et forslag fra appen, ikke turens offisielle spor; appen sier det.
 *
 * Bare turer der start og mål står som navn i SSR, er med. Navn som står i sjøen (Dueglåp og Taravika
 * er «Vik i sjø») flyttes til nærmeste land i Kartverkets kart (`påLand`, eieren 2026-12-21). Resten
 * står i plans/turliste.md.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { KOMMUNENR } from "../public/kommune.js";

const SSR_URL = "https://ws.geonorge.no/stedsnavn/v1/navn";
const SSR_STED_URL = "https://ws.geonorge.no/stedsnavn/v1/sted";
/** Lengst avstand mellom to veier for at de regnes som et kryss. */
const KRYSS_MAKS_M = 25;
const APP_URL = process.env.APP_URL ?? "http://localhost:8787/";
const UT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "data", "karmoy", "turforslag.json");
const DESIMALER = 5;
/** Tidsfrist for å regne én tur i nettleseren (lange turer laster mange kartfliser). */
const REGN_TIDSFRIST_MS = 180_000;

const KILDER = {
	dnt: { navn: "DNT Haugesund Turistforening, turtips på Karmøy", lenke: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/turtips-karmoy/" },
	komoot: { navn: "Komoot, vandring rundt Karmøy", lenke: "https://www.komoot.com/guide/664210/vandring-rundt-karmy" },
	eieren: { navn: "Eierens liste over kjente turer (2026-12-21)", lenke: null },
};

/**
 * Turene starter ved hovedveien, ikke midt i en gard (eieren 2026-12-21): punktet på Vestre Karmøyveg der
 * Austre Veaveg (Vea) og Taravikvegen (Langåker) tar av.
 */
const VEA_HOVEDVEI = { navn: "Vestre Karmøyveg", type: "Adressenavn", kryss: "Austre Veaveg", vis: "Vestre Karmøyveg ved Vea" };
const LANGÅKER_HOVEDVEI = { navn: "Vestre Karmøyveg", type: "Adressenavn", kryss: "Taravikvegen", vis: "Vestre Karmøyveg ved Langåker" };

/**
 * Turene. `steder` er stedsnavn i SSR i rekkefølge, med navneobjekttype når navnet finnes flere
 * steder; `vann: true` betyr at turen går til vannkanten (som i gåturen). `oppgitt` er lengden
 * kilden oppgir, `tur_retur` at den gjelder fram og tilbake. `kryss` gjør et adressenavn (en vei) om til
 * punktet der veien møter en annen vei, `vis` er navnet appen viser for punktet. `via` er et punkt
 * [lng, lat] turen skal innom uten å vises som sted; `rett` gjør etappen fram til punktet til en rett
 * strek (der eieren har vist traseen og kartet ikke har sti).
 */
const TURER = [
	{
		id: "martasetra-fra-vea",
		navn: "Martasetrå fra Vea",
		kilde: "dnt",
		beskrivelse: "Fra hovedveien (Vestre Karmøyveg) ved Vea på grusvei og sti sørover mellom Aureivatnet og Søre Brekkevatnet til Martasetrå. DNT oppgir 6,1 km regnet fra Vea.",
		// DNTs 6,1 km er regnet fra garden Vea; turen starter nå ved hovedveien, så lengden regnes på nytt (eieren 2026-12-21)
		oppgitt: null,
		// Rett sør på stien uten avstikkere ned til vannkantene (eierens grønne strek, 2026-12-21)
		steder: [VEA_HOVEDVEI, { navn: "Martasetrå" }],
	},
	{
		id: "dalsvatnet-fra-burmavegen",
		navn: "Dalsvatnet fra Burmavegen",
		kilde: "dnt",
		beskrivelse: "Stien sør for Stiklevatnet, forbi et lite vann og over gjerdet med gjerdeklyver, fram til Dalsvatnet.",
		oppgitt: { km: 1.1, tur_retur: false },
		steder: [{ navn: "Burmavegen", type: "Adressenavn" }, { navn: "Dalsvatnet", vann: true }],
	},
	{
		id: "dueglap-fra-langaker",
		navn: "Dueglåp fra Langåker",
		kilde: "eieren",
		beskrivelse: "Turmål med jettegryter og huler, gått som rundtur fra hovedveien (Vestre Karmøyveg) ved Langåker om Taravika.",
		oppgitt: null,
		// Langåker er en gard, ikke et startpunkt: turen starter der Taravikvegen går fra hovedveien (eieren 2026-12-21)
		steder: [LANGÅKER_HOVEDVEI, { navn: "Taravika", nær: [59.2167, 5.181], påLand: true }, { navn: "Dueglåp", påLand: true }, LANGÅKER_HOVEDVEI],
	},
	{
		id: "sore-salefjell-fra-sorstokke",
		navn: "Søre Sålefjell fra Sørstokke",
		kilde: "eieren",
		beskrivelse: "Populær topp, 132 moh.",
		oppgitt: { km: 6.3, tur_retur: true },
		steder: [{ navn: "Sørstokke", type: "Gard" }, { navn: "Søre Sålefjell" }],
	},
	{
		id: "syreneset-fra-syre",
		navn: "Syreneset fort fra Syre",
		kilde: "eieren",
		beskrivelse: "Fra fylkesveien ved Syre langs Kråkebergvegen og på sti vestover til Syreneset fort. Fortet står ikke som eget navn i Kartverkets stedsnavn, så målet er neset.",
		oppgitt: null,
		// Start der Kråkebergvegen tar av fra Røyrvikvegen (fv. 4844); fortet selv finnes ikke i SSR (eieren 2026-12-21)
		steder: [
			{ navn: "Røyrvikvegen", type: "Adressenavn", kryss: "Kråkebergvegen", vis: "Røyrvikvegen ved Syre" },
			// Kråkebergvegen til Syre og stien vestover derfra, ikke over jordene
			{ via: [5.21081, 59.15083] },
			{ navn: "Syreneset", påLand: true },
		],
	},
	{
		id: "akrasanden-stavasanden",
		navn: "Kyststi Åkrasanden–Stavasanden",
		kilde: "eieren",
		beskrivelse: "Strandvandring med frisk sjøluft langs vestkysten. Siste stykke går rett over sanddynene ned til Stavasanden.",
		oppgitt: null,
		// Eieren tegnet traseen (2026-12-21): fra Boden på stien rett sør til Stavavegen, og fra hjørnet ved
		// Stavavegen rett over dynene, ikke ned til veien og opp igjen. Punktene er lest av eierens skisser over flyfoto.
		steder: [
			{ navn: "Åkrasanden", type: "Strand" },
			// Fra Boden rett sør på stien langs jordene til Stavavegen, ikke om Søre Liknesveg (eierens grønne strek)
			{ via: [5.18849, 59.23702] },
			{ via: [5.18858, 59.23351] },
			{ via: [5.18538, 59.232] },
			{ via: [5.18407, 59.23198], rett: true },
			{ navn: "Stavasanden", type: "Strand", rett: true },
		],
	},
];

/** Leter etter land så langt (meter) fra et navn i sjøen, i ringer med så mange meters mellomrom. */
const LAND_SØK_M = 600;
const LAND_STEG_M = 2;
/** Strandkanten finnes så nøyaktig (meter) langs linja fra sjøpunktet til land. */
const KANT_NØYAKTIG_M = 0.5;
/** Zoom for vannsjekken i Kartverkets kart (ca. 0,6 m per piksel på 59° N). */
const LAND_ZOOM = 17;

const rund = (n) => Math.round(n * 10 ** DESIMALER) / 10 ** DESIMALER;

/** Slår opp et sted i SSR (bare Karmøy). Med flere treff: riktig type, ellers nærmest `nær`. */
async function finnSted({ navn, type, nær, kryss, vis }) {
	if (kryss) return finnKryss(navn, kryss, vis ?? navn);
	const søk = new URLSearchParams({ sok: navn, knr: KOMMUNENR, utkoordsys: "4326", treffPerSide: "20" });
	const svar = await fetch(`${SSR_URL}?${søk}`);
	if (!svar.ok) throw new Error(`SSR svarte ${svar.status} for «${navn}»`);
	const treff = (await svar.json()).navn.filter((n) => n.skrivemåte === navn && (!type || n.navneobjekttype === type));
	if (!treff.length) throw new Error(`Fant ikke «${navn}»${type ? ` (${type})` : ""} i Kartverkets stedsnavn`);
	const avstand = (n) => (nær ? (n.representasjonspunkt.nord - nær[0]) ** 2 + (n.representasjonspunkt.øst - nær[1]) ** 2 : 0);
	const best = treff.sort((a, b) => avstand(a) - avstand(b))[0];
	return { navn, lng: rund(best.representasjonspunkt.øst), lat: rund(best.representasjonspunkt.nord) };
}

/** Veilinjene til et adressenavn i SSR (sted-oppslaget har geometrien som GeoJSON). */
async function veilinjer(navn) {
	const søk = new URLSearchParams({ sok: navn, knr: KOMMUNENR, utkoordsys: "4326" });
	const svar = await fetch(`${SSR_STED_URL}?${søk}`);
	if (!svar.ok) throw new Error(`SSR svarte ${svar.status} for «${navn}»`);
	const vei = (await svar.json()).navn.find((n) => n.navneobjekttype === "Adressenavn" && n.stedsnavn.some((s) => s.skrivemåte === navn));
	const g = vei?.geojson?.geometry;
	if (!g) throw new Error(`Fant ikke veien «${navn}» i Kartverkets stedsnavn`);
	return g.type === "MultiLineString" ? g.coordinates : [g.coordinates];
}

/**
 * Punktet på veien `hovedvei` nærmest veien `sidevei`, altså der sideveien tar av. Avstander regnes i
 * en flat projeksjon (godt nok innenfor en kommune).
 */
async function finnKryss(hovedvei, sidevei, vis) {
	const [hoved, side] = await Promise.all([veilinjer(hovedvei), veilinjer(sidevei)]);
	const k = Math.cos((side[0][0][1] * Math.PI) / 180);
	const nærmestPå = ([qx, qy]) => {
		let best = { d: Infinity, p: null };
		for (const l of hoved) {
			for (let i = 1; i < l.length; i++) {
				const [ax, ay] = l[i - 1];
				const [bx, by] = l[i];
				const dx = (bx - ax) * k;
				const dy = by - ay;
				const t = Math.max(0, Math.min(1, (((qx - ax) * k) * dx + (qy - ay) * dy) / (dx * dx + dy * dy || 1)));
				const p = [ax + t * (bx - ax), ay + t * (by - ay)];
				const d = Math.hypot((p[0] - qx) * k, p[1] - qy);
				if (d < best.d) best = { d, p };
			}
		}
		return best;
	};
	const best = side.flat().map(nærmestPå).sort((a, b) => a.d - b.d)[0];
	if (best.d * 111_320 > KRYSS_MAKS_M) throw new Error(`«${sidevei}» møter ikke «${hovedvei}» (${Math.round(best.d * 111_320)} m unna)`);
	return { navn: vis, lng: rund(best.p[0]), lat: rund(best.p[1]) };
}

/**
 * Nærmeste punkt på land i Kartverkets kart for et navn som står i sjøen, helt i strandkanten (eieren
 * 2026-12-21): leter i ringer rundt punktet (erVannVed i vannkart.js) til et punkt ikke er vann, og
 * halverer så avstanden langs den retningen til grensen mellom sjø og land er funnet.
 */
async function nærmesteLand(side, { navn, lng, lat }) {
	const land = await side.evaluate(
		async ({ lng, lat, maks, steg, z, nøyaktig }) => {
			const { erVannVed } = await import("/vannkart.js");
			const mPerLat = 111_320;
			const mPerLng = mPerLat * Math.cos((lat * Math.PI) / 180);
			const punkt = (r, v) => [lng + (r * Math.cos(v)) / mPerLng, lat + (r * Math.sin(v)) / mPerLat];
			const erLand = async (p) => (await erVannVed(p, z)) === false;
			if (await erLand([lng, lat])) return [lng, lat];
			for (let r = steg; r <= maks; r += steg) {
				const n = Math.max(8, Math.round((2 * Math.PI * r) / steg));
				for (let k = 0; k < n; k++) {
					const v = (2 * Math.PI * k) / n;
					if (!(await erLand(punkt(r, v)))) continue;
					// Grensen ligger mellom r - steg (sjø) og r (land) i denne retningen
					let [sjø, land] = [r - steg, r];
					while (land - sjø > nøyaktig) {
						const midt = (sjø + land) / 2;
						if (await erLand(punkt(midt, v))) land = midt;
						else sjø = midt;
					}
					return punkt(land, v);
				}
			}
			return null;
		},
		{ lng, lat, maks: LAND_SØK_M, steg: LAND_STEG_M, z: LAND_ZOOM, nøyaktig: KANT_NØYAKTIG_M },
	);
	if (!land) throw new Error(`Fant ikke land innen ${LAND_SØK_M} m fra «${navn}»`);
	console.log(`  ${navn}: flyttet til strandkanten, ${Math.round(Math.hypot((land[0] - lng) * 111_320 * Math.cos((lat * Math.PI) / 180), (land[1] - lat) * 111_320))} m`);
	return { lng: rund(land[0]), lat: rund(land[1]) };
}

async function main() {
	const nettleser = await chromium.launch();
	const side = await nettleser.newPage();
	await side.goto(APP_URL);
	const turer = [];
	for (const tur of TURER) {
		const punkter = [];
		for (const s of tur.steder) {
			const sted = s.via ? { navn: null, lng: s.via[0], lat: s.via[1] } : await finnSted(s);
			if (s.påLand) Object.assign(sted, await nærmesteLand(side, sted));
			punkter.push({ ...sted, ...(s.vann ? { vann: true } : {}), ...(s.rett ? { rett: true } : {}) });
		}
		const svar = await side.evaluate(
			async ({ punkter, frist }) => {
				const { lagGåtur } = await import("/gatur.js");
				const { lastTurer } = await import("/turer.js");
				const { gangveiMellom } = await import("/gangvei.js");
				const meter = ([a, b], [c, d]) => Math.hypot((c - a) * 111_320 * Math.cos((b * Math.PI) / 180), (d - b) * 111_320);
				// `rett`: en rett strek dit, ikke gangvei i kartet
				const beregn = (fra, til, valg) => {
					const p = punkter.find((q) => q.lng === til[0] && q.lat === til[1]);
					if (p?.rett) return { linje: [fra, til], km: meter(fra, til) / 1000 };
					return gangveiMellom(fra, til, valg);
				};
				const g = lagGåtur({ tegn: () => {}, beregn, stier: async () => (await lastTurer())?.deler.map((d) => d.linje) ?? null });
				g.start();
				const tidsfrist = new Promise((_, avvis) => setTimeout(() => avvis(new Error("tidsfrist")), frist));
				for (const p of punkter) await Promise.race([g.leggTil(p), tidsfrist]);
				return { linje: g.linje, km: g.km, mangler: g.etapper.filter((e) => !e).length };
			},
			{ punkter, frist: REGN_TIDSFRIST_MS },
		);
		if (svar.mangler) throw new Error(`${tur.navn}: fant ingen gangvei for ${svar.mangler} etappe(r)`);
		const { steder, ...resten } = tur;
		const navngitte = punkter.filter((p) => p.navn).map(({ rett, ...p }) => p);
		turer.push({ ...resten, kilde: KILDER[tur.kilde], punkter: navngitte, km: Math.round(svar.km * 10) / 10, linje: svar.linje.map(([lng, lat]) => [rund(lng), rund(lat)]) });
		console.log(`${tur.navn}: ${svar.km.toFixed(1)} km (oppgitt ${tur.oppgitt ? `${tur.oppgitt.km} km${tur.oppgitt.tur_retur ? " t/r" : ""}` : "ikke"})`);
	}
	await nettleser.close();
	const data = { regnet: new Date().toISOString().slice(0, 10), kilde: "Steder: Kartverket, stedsnavn (SSR), CC BY 4.0. Gangvei regnet av appen fra Kartverkets kart og turstier.", turer };
	await fs.writeFile(UT, `${JSON.stringify(data)}\n`);
	console.log(`Skrev ${turer.length} turforslag til ${path.relative(process.cwd(), UT)}`);
}

await main();
