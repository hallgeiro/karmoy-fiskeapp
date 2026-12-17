#!/usr/bin/env node
// Enkel nettserver for public/ til nettlesertestene (e2e/). Gjør det samme som Cloudflare for appen:
// COOP/COEP fra public/_headers (SQLite trenger dem for OPFS) og index.html for ukjente sider.
import { createServer } from "node:http";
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
const HODER = { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-cache" };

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
	const full = (await fil(pathname === "/" ? "/index.html" : pathname)) ?? (await fil("/index.html"));
	res.writeHead(200, { ...HODER, "Content-Type": TYPER[extname(full)] ?? "application/octet-stream" });
	res.end(await readFile(full));
}).listen(PORT, () => console.log(`Serverer public/ på http://localhost:${PORT}`));
