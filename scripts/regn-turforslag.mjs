#!/usr/bin/env node
/**
 * Regner ut turforslagene i turlista og skriver public/data/turforslag.json.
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
 * Bare turer der start og mål står som navn på land i SSR, er med (Dueglåp og Taravika er navn i
 * sjøen, og gangveien finner ikke land så langt unna). Kyststien Åkrasanden–Stavasanden ble prøvd,
 * men gangveien gikk gjennom boligfeltet og ikke langs sjøen, så den er tatt ut. Resten står i
 * plans/turliste.md.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const KOMMUNENR = "1149";
const SSR_URL = "https://ws.geonorge.no/stedsnavn/v1/navn";
const APP_URL = process.env.APP_URL ?? "http://localhost:8787/";
const UT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "data", "turforslag.json");
const DESIMALER = 5;
/** Tidsfrist for å regne én tur i nettleseren (lange turer laster mange kartfliser). */
const REGN_TIDSFRIST_MS = 180_000;

const KILDER = {
	dnt: { navn: "DNT Haugesund Turistforening, turtips på Karmøy", lenke: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/turtips-karmoy/" },
	komoot: { navn: "Komoot, vandring rundt Karmøy", lenke: "https://www.komoot.com/guide/664210/vandring-rundt-karmy" },
	eieren: { navn: "Eierens liste over kjente turer (2026-12-21)", lenke: null },
};

/**
 * Turene. `steder` er stedsnavn i SSR i rekkefølge, med navneobjekttype når navnet finnes flere
 * steder; `vann: true` betyr at turen går til vannkanten (som i gåturen). `oppgitt` er lengden
 * kilden oppgir, `tur_retur` at den gjelder fram og tilbake.
 */
const TURER = [
	{
		id: "martasetra-fra-vea",
		navn: "Martasetrå fra Vea",
		kilde: "dnt",
		beskrivelse: "Fra Vea på grusvei til gapahuken Veabu ved Aureivatnet, så sti forbi Tistreidemningen til Martasetrå ved Søre Brekkevatnet.",
		oppgitt: { km: 6.1, tur_retur: false },
		steder: [{ navn: "Vea", type: "Gard" }, { navn: "Aureivatnet", vann: true }, { navn: "Søre Brekkevatnet", vann: true }, { navn: "Martasetrå" }],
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
		id: "sore-salefjell-fra-sorstokke",
		navn: "Søre Sålefjell fra Sørstokke",
		kilde: "eieren",
		beskrivelse: "Populær topp, 132 moh.",
		oppgitt: { km: 6.3, tur_retur: true },
		steder: [{ navn: "Sørstokke", type: "Gard" }, { navn: "Søre Sålefjell" }],
	},
];

const rund = (n) => Math.round(n * 10 ** DESIMALER) / 10 ** DESIMALER;

/** Slår opp et sted i SSR (bare Karmøy). Med flere treff: riktig type, ellers nærmest `nær`. */
async function finnSted({ navn, type, nær }) {
	const søk = new URLSearchParams({ sok: navn, knr: KOMMUNENR, utkoordsys: "4326", treffPerSide: "20" });
	const svar = await fetch(`${SSR_URL}?${søk}`);
	if (!svar.ok) throw new Error(`SSR svarte ${svar.status} for «${navn}»`);
	const treff = (await svar.json()).navn.filter((n) => n.skrivemåte === navn && (!type || n.navneobjekttype === type));
	if (!treff.length) throw new Error(`Fant ikke «${navn}»${type ? ` (${type})` : ""} i Kartverkets stedsnavn`);
	const avstand = (n) => (nær ? (n.representasjonspunkt.nord - nær[0]) ** 2 + (n.representasjonspunkt.øst - nær[1]) ** 2 : 0);
	const best = treff.sort((a, b) => avstand(a) - avstand(b))[0];
	return { navn, lng: rund(best.representasjonspunkt.øst), lat: rund(best.representasjonspunkt.nord) };
}

async function main() {
	const nettleser = await chromium.launch();
	const side = await nettleser.newPage();
	await side.goto(APP_URL);
	const turer = [];
	for (const tur of TURER) {
		const punkter = [];
		for (const s of tur.steder) punkter.push({ ...(await finnSted(s)), ...(s.vann ? { vann: true } : {}) });
		const svar = await side.evaluate(
			async ({ punkter, frist }) => {
				const { lagGåtur } = await import("/gatur.js");
				const { lastTurer } = await import("/turer.js");
				const g = lagGåtur({ tegn: () => {}, stier: async () => (await lastTurer())?.deler.map((d) => d.linje) ?? null });
				g.start();
				const tidsfrist = new Promise((_, avvis) => setTimeout(() => avvis(new Error("tidsfrist")), frist));
				for (const p of punkter) await Promise.race([g.leggTil(p), tidsfrist]);
				return { linje: g.linje, km: g.km, mangler: g.etapper.filter((e) => !e).length };
			},
			{ punkter, frist: REGN_TIDSFRIST_MS },
		);
		if (svar.mangler) throw new Error(`${tur.navn}: fant ingen gangvei for ${svar.mangler} etappe(r)`);
		const { steder, ...resten } = tur;
		turer.push({ ...resten, kilde: KILDER[tur.kilde], punkter, km: Math.round(svar.km * 10) / 10, linje: svar.linje.map(([lng, lat]) => [rund(lng), rund(lat)]) });
		console.log(`${tur.navn}: ${svar.km.toFixed(1)} km (oppgitt ${tur.oppgitt ? `${tur.oppgitt.km} km${tur.oppgitt.tur_retur ? " t/r" : ""}` : "ikke"})`);
	}
	await nettleser.close();
	const data = { regnet: new Date().toISOString().slice(0, 10), kilde: "Steder: Kartverket, stedsnavn (SSR), CC BY 4.0. Gangvei regnet av appen fra Kartverkets kart og turstier.", turer };
	await fs.writeFile(UT, `${JSON.stringify(data)}\n`);
	console.log(`Skrev ${turer.length} turforslag til ${path.relative(process.cwd(), UT)}`);
}

await main();
