#!/usr/bin/env node
// Enkel nettserver for public/ til nettlesertestene (e2e/). Gjør det samme som Cloudflare for appen:
// hodene fra public/_headers (COOP/COEP, som SQLite trenger for OPFS, og sikkerhetsreglene for
// godkjenningssiden), sider uten «.html» (/godkjenn) og 404.html med status 404 for det som ikke finnes.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const PORT = Number(process.env.PORT ?? 8788);
const TYPER = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json",
	".webmanifest": "application/manifest+json",
	".wasm": "application/wasm",
	".sql": "application/sql; charset=utf-8",
	".svg": "image/svg+xml",
	".png": "image/png",
};

/**
 * Reglene i public/_headers: en linje med en sti, så innrykkede linjer «Navn: verdi». Bare det fila
 * bruker er støttet: «/*» (alle) og hele stier. Samme fil som Cloudflare leser, så testene ser de
 * samme hodene som den publiserte siden.
 * @returns {{ sti: string, hoder: Record<string, string> }[]}
 */
function lesHoderegler() {
	const regler = [];
	for (const linje of readFileSync(join(ROT, "_headers"), "utf8").split("\n")) {
		if (!linje.trim() || linje.trim().startsWith("#")) continue;
		if (!/^\s/.test(linje)) regler.push({ sti: linje.trim(), hoder: {} });
		else {
			const skille = linje.indexOf(":");
			regler.at(-1).hoder[linje.slice(0, skille).trim()] = linje.slice(skille + 1).trim();
		}
	}
	return regler;
}
const HODEREGLER = lesHoderegler();
const hoderFor = (sti) => Object.assign({ "Cache-Control": "no-cache" }, ...HODEREGLER.filter((r) => r.sti === "/*" || r.sti === sti).map((r) => r.hoder));

async function fil(sti) {
	const full = normalize(join(ROT, decodeURIComponent(sti)));
	if (!full.startsWith(ROT)) return null;
	try {
		if ((await stat(full)).isFile()) return full;
	} catch {
		/* finnes ikke */
	}
	return null;
}

createServer(async (req, res) => {
	const { pathname } = new URL(req.url, "http://localhost");
	// Serverdelen (worker/index.js) er ikke med her. Testene svarer selv på de /api/-kallene de
	// trenger; resten får et tomt svar, som appen behandler som «ingen felles data nå».
	if (pathname.startsWith("/api/")) {
		res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
		return res.end();
	}
	const funnet = (await fil(pathname === "/" ? "/index.html" : pathname)) ?? (await fil(`${pathname}.html`));
	const full = funnet ?? (await fil("/404.html"));
	res.writeHead(funnet ? 200 : 404, { ...hoderFor(pathname), "Content-Type": TYPER[extname(full)] ?? "application/octet-stream" });
	res.end(await readFile(full));
}).listen(PORT, () => console.log(`Serverer public/ på http://localhost:${PORT}`));
