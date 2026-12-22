#!/usr/bin/env node
// Lager søkeregisteret for hver klar kommune: public/data/<id>/sok.json med navn og id på vannene
// (fra seed.sql) og toppene (fra topper.json). Appen henter registrene først når brukeren søker,
// så søket på tvers av kommunene ikke gjør oppstarten tyngre. Trenger ikke nett.
//
//   npm run sok:lag
//
// Kjør den etter vann:hent og topp:hent. test/sok.spec.mjs feiler når registeret ikke stemmer med dataene.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { KOMMUNER } from "../public/kommuner.js";

const ROT = fileURLToPath(new URL("../public/data/", import.meta.url));

/** Første to verdier i hver INSERT i seed.sql: id og navn (navn kan ha '' for apostrof). */
const VANNRAD = /^INSERT INTO ferskvann \([^)]*\) VALUES \('([^']+)', '((?:[^']|'')*)'/gm;

/** Registeret for én kommune: { vann: [[id, navn] …], topper: [[id, navn] …] }, sortert på navn. */
export function søkeregister(seedSql, topper) {
	const etterNavn = (a, b) => a[1].localeCompare(b[1], "nb") || a[0].localeCompare(b[0]);
	const vann = [...seedSql.matchAll(VANNRAD)].map((m) => [m[1], m[2].replaceAll("''", "'")]).sort(etterNavn);
	return { vann, topper: topper.map((t) => [t.id, t.navn]).sort(etterNavn) };
}

/** Leser kommunens data og gir registeret som tekst, slik det skal stå i sok.json. */
export function søkeregisterTekst(id) {
	const seed = readFileSync(`${ROT}${id}/seed.sql`, "utf8");
	const { topper } = JSON.parse(readFileSync(`${ROT}${id}/topper.json`, "utf8"));
	return `${JSON.stringify(søkeregister(seed, topper))}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	for (const k of KOMMUNER.filter((x) => x.klar)) {
		const tekst = søkeregisterTekst(k.id);
		writeFileSync(`${ROT}${k.id}/sok.json`, tekst);
		const { vann, topper } = JSON.parse(tekst);
		console.log(`${k.navn}: ${vann.length} vann og ${topper.length} topper → public/data/${k.id}/sok.json (${tekst.length} tegn)`);
	}
}
