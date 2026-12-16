#!/usr/bin/env node
// Kopierer MapLibre GL JS (ESM) fra node_modules til public/vendor/maplibre (appen har ikke byggesteg).
// Hovedfila finner workeren relativt til sin egen adresse (import.meta.url), så filene må ligge sammen.
// Kjør etter oppgradering av maplibre-gl: npm run vendor:maplibre
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// maplibre-gl-shared.mjs er tom i 6.x og trengs ikke.
const FILER = ["maplibre-gl.mjs", "maplibre-gl-worker.mjs", "maplibre-gl.css"];

const rot = join(dirname(fileURLToPath(import.meta.url)), "..");
const fra = join(rot, "node_modules/maplibre-gl");
const til = join(rot, "public/vendor/maplibre");
await mkdir(til, { recursive: true });
for (const f of FILER) await copyFile(join(fra, "dist", f), join(til, f));
await copyFile(join(fra, "LICENSE.txt"), join(til, "LICENSE.txt"));
const { version } = JSON.parse(await readFile(join(fra, "package.json"), "utf8"));
await writeFile(join(til, "VERSION"), `maplibre-gl ${version} (BSD-3-Clause, https://github.com/maplibre/maplibre-gl-js)\n`);
console.log(`Kopierte MapLibre GL JS ${version} til public/vendor/maplibre`);
