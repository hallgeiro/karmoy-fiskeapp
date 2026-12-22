#!/usr/bin/env node
/**
 * Henter friluftsområdene Friluftsrådet Vest forvalter i kommunen, fra områdesidene på frivest.no,
 * og skriver public/data/<kommune>/friluft.json.
 *
 *   npm run friluft:hent -- --kommune bokn
 *
 * Bare det som er fakta tas med: navnet, adressen til områdesiden, posisjonen siden selv lenker til
 * («Klikk her for veibeskrivelse») og om teksten nevner fiske. Friluftsrådets tekst og bilder
 * kopieres ikke. Posisjonen er målet for veibeskrivelsen, ofte parkeringen eller veien inn. Områder uten
 * veibeskrivelse (mest holmer du må ha båt til) har ingen posisjon på siden. De plasseres ved
 * stedsnavnet i Kartverkets stedsnavnregister som står i FRILUFT_STEDER i kommunens liste
 * (scripts/kommuner/<id>.mjs) og merkes `omtrentlig` (eieren 2026-12-22: «Vi har ikke tatt med alle
 * friluftsområdene»). Områder uten slik oppføring føres i `utenPosisjon` og vises ikke i kartet.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DATA_MAPPE, FRILUFT_SIDE, IMPORT_BOKS, KOMMUNENR, KOMMUNE_ID } from "../public/kommune.js";

const { FRILUFT_STEDER = [] } = await import(/* @vite-ignore */ `./kommuner/${KOMMUNE_ID}.mjs`);

const NETTSTED = "https://www.frivest.no";
const SSR_URL = "https://ws.geonorge.no/stedsnavn/v1/navn";
/** Pause mellom sidene, så vi ikke spør nettstedet for tett. */
const PAUSE_MS = 300;

/** Navnet på området, fra sidetittelen «Osnes - Friluftsrådet Vest». */
export function navnFraTittel(html) {
	const tittel = html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "";
	return avkod(tittel).replace(/\s+-\s+Friluftsrådet Vest\s*$/i, "").trim();
}

/**
 * Målet for veibeskrivelsen siden lenker til, eller null. Lenka har målet enten rett i adressen
 * (google.com/maps/dir//lat,lng/…) eller, når målet er et stedsnavn, som `!1d<lng>!2d<lat>` i
 * `data=`. Midten av kartutsnittet (`@lat,lng`) brukes ikke: den er ikke målet.
 */
export function posisjonFraSide(html) {
	const lenke = html.match(/href="(https:\/\/www\.google\.[a-z.]+\/maps\/dir\/[^"]*)"/)?.[1];
	if (!lenke) return null;
	const rett = lenke.match(/\/maps\/dir\/\/(-?\d+\.\d+),(-?\d+\.\d+)\//);
	if (rett) return { lat: Number(rett[1]), lng: Number(rett[2]) };
	const data = lenke.match(/!1d(-?\d+\.\d+)!2d(-?\d+\.\d+)/);
	return data ? { lat: Number(data[2]), lng: Number(data[1]) } : null;
}

/** Om artikkelteksten på siden nevner fiske (menyer og bunntekst er ikke med). */
export function nevnerFiske(html) {
	const artikkel = html.match(/<div class="module-article[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? "";
	return /fisk/i.test(avkod(artikkel.replace(/<[^>]+>/g, " ")));
}

/** Adressene til områdesidene under kommunens side (`/lokalt/<kommune>/<område>`), uten gjentak. */
export function områdelenker(html, kommunesti) {
	const mønster = new RegExp(`href="(${kommunesti}/[a-z0-9-]+)"`, "g");
	return [...new Set([...html.matchAll(mønster)].map((m) => m[1]))].sort();
}

/** De HTML-tegnene sidene bruker i titler og tekst. */
function avkod(tekst) {
	const TEGN = { aring: "å", Aring: "Å", oslash: "ø", Oslash: "Ø", aelig: "æ", AElig: "Æ", amp: "&", nbsp: " " };
	return tekst.replace(/&([a-zA-Z]+);/g, (alt, navn) => TEGN[navn] ?? alt);
}

/**
 * Punktet for stedsnavnet `sted` ({ stedsnavn, type }) i kommunen hos Kartverket. Feiler når navnet
 * ikke finnes eller finnes flere ganger med samme type: da må oppføringen i FRILUFT_STEDER rettes.
 */
async function stedsnavnPunkt({ stedsnavn, type }) {
	const adresse = `${SSR_URL}?${new URLSearchParams({ sok: stedsnavn, knr: KOMMUNENR, treffPerSide: "50", utkoordsys: "4258" })}`;
	const svar = await fetch(adresse);
	if (!svar.ok) throw new Error(`${adresse} ga ${svar.status}`);
	return velgStedsnavn((await svar.json()).navn, { stedsnavn, type });
}

/** Det ene treffet i SSR-svaret med nøyaktig dette navnet og denne typen, som { lat, lng }. */
export function velgStedsnavn(treff, { stedsnavn, type }) {
	const like = treff.filter((n) => n.skrivemåte === stedsnavn && n.navneobjekttype === type);
	if (like.length !== 1) throw new Error(`«${stedsnavn}» (${type}) ga ${like.length} treff hos Kartverket, ventet ett.`);
	const { nord, øst } = like[0].representasjonspunkt;
	return { lat: Number(nord.toFixed(5)), lng: Number(øst.toFixed(5)) };
}

async function hentSide(adresse) {
	const svar = await fetch(adresse);
	if (!svar.ok) throw new Error(`${adresse} ga ${svar.status}`);
	return svar.text();
}

function innenfor({ lat, lng }, boks) {
	return lat >= boks.sør && lat <= boks.nord && lng >= boks.vest && lng <= boks.øst;
}

async function main() {
	if (!FRILUFT_SIDE) throw new Error("Kommunen har ingen FRILUFT_SIDE i public/kommuner/<id>.js.");
	const kommunesti = new URL(FRILUFT_SIDE).pathname;
	const lenker = områdelenker(await hentSide(FRILUFT_SIDE), kommunesti);
	const områder = [];
	const utenPosisjon = [];
	for (const sti of lenker) {
		const html = await hentSide(NETTSTED + sti);
		const navn = navnFraTittel(html);
		const slug = sti.split("/").pop();
		const sted = FRILUFT_STEDER.find((s) => s.side === slug);
		const fraSiden = posisjonFraSide(html);
		const posisjon = fraSiden ?? (sted ? await stedsnavnPunkt(sted) : null);
		// Plassert ved et stedsnavn: appen viser merket som omtrentlig og sier hvilket navn det står ved
		const ekstra = fraSiden || !sted ? {} : { omtrentlig: sted.stedsnavn, ...(sted.øy ? { øy: true } : {}), ...(sted.merknad ? { merknad: sted.merknad } : {}) };
		if (!posisjon) utenPosisjon.push(navn);
		else if (!innenfor(posisjon, IMPORT_BOKS)) console.warn(`  ${navn}: posisjonen ligger utenfor kommunens boks og er utelatt`);
		else områder.push({ id: `fr-${slug}`, navn, ...posisjon, lenke: NETTSTED + sti, ...(nevnerFiske(html) ? { nevnerFiske: true } : {}), ...ekstra });
		await new Promise((ferdig) => setTimeout(ferdig, PAUSE_MS));
	}
	const data = { hentet: new Date().toISOString().slice(0, 10), kilde: FRILUFT_SIDE, stedsnavnKilde: "Kartverkets stedsnavnregister (SSR), CC BY 4.0", områder, utenPosisjon };
	const fil = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", DATA_MAPPE, "friluft.json");
	await fs.writeFile(fil, JSON.stringify(data, null, "\t") + "\n");
	console.log(`${områder.length} områder med posisjon, ${utenPosisjon.length} uten (${utenPosisjon.join(", ") || "ingen"}) → ${path.relative(process.cwd(), fil)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
