import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Vokter regelen «ny fil i appen → offline-lista» (CLAUDE.md): alt forsiden laster, skal stå i
// SHELL_FILES i public/sw.js, ellers mangler fila første gang appen åpnes uten nett.

const ROT = new URL("../public", import.meta.url).pathname;
const les = (sti) => readFileSync(ROT + sti, "utf8");

/** SHELL_FILES slik den står i sw.js (sw.js er ikke en modul, så lista leses ut av teksten). */
function shellFiler() {
	const liste = les("/sw.js").match(/const SHELL_FILES = \[([\s\S]*?)\n\];/)[1];
	return [...liste.matchAll(/^\t"([^"]+)",?$/gm)].map((m) => m[1]);
}

/** Filene en HTML-side laster selv: skript, stilark, ikoner og manifest (ikke lenker til andre sider). */
function fraHtml(html) {
	return [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="(\/[^"#?]+)"/g)].map((m) => m[1]);
}

/** Filene en JavaScript-fil laster: import (også dynamisk), workere og data under /data/. */
function fraJs(js) {
	const funn = [
		...js.matchAll(/\bfrom\s+"(\/[^"]+)"/g),
		...js.matchAll(/\bimport\s*\(?\s*"(\/[^"]+)"/g),
		...js.matchAll(/new Worker\(\s*"(\/[^"]+)"/g),
		...js.matchAll(/"(\/data\/[\w.-]+\.json)"/g),
	];
	return funn.map((m) => m[1]);
}

/** Alt forsiden laster, direkte og gjennom filene den laster. */
function altForsidenLaster() {
	const sett = new Set(["/index.html"]);
	const kø = ["/index.html"];
	while (kø.length) {
		const sti = kø.pop();
		const nye = sti.endsWith(".html") ? fraHtml(les(sti)) : sti.endsWith(".js") || sti.endsWith(".mjs") ? fraJs(les(sti)) : [];
		for (const n of nye) {
			if (sett.has(n)) continue;
			sett.add(n);
			kø.push(n);
		}
	}
	return [...sett].sort();
}

describe("offline-lista (SHELL_FILES i sw.js)", () => {
	const shell = shellFiler();
	const utenSpørring = new Set(shell.map((s) => s.split("?")[0]));

	it("leser lista ut av sw.js", () => {
		expect(shell.length).toBeGreaterThan(40);
		expect(shell).toContain("/app.js");
	});

	it("har med alt forsiden laster", () => {
		const mangler = altForsidenLaster().filter((sti) => !utenSpørring.has(sti));
		expect(mangler, "Disse filene lastes av appen, men står ikke i SHELL_FILES i public/sw.js").toEqual([]);
	});

	it("nevner bare filer som finnes", () => {
		const borte = [...utenSpørring].filter((sti) => sti !== "/" && !existsSync(ROT + sti));
		expect(borte, "Disse står i SHELL_FILES, men finnes ikke under public/. Installasjonen av appen feiler da helt.").toEqual([]);
	});

	it("har ingen fil to ganger", () => {
		expect(shell.filter((s, i) => shell.indexOf(s) !== i)).toEqual([]);
	});
});

describe("offline-lista og kommunene", () => {
	it("har med innstillingene for alle kommunene som kan velges", async () => {
		const { KOMMUNER } = await import("../public/kommuner.js");
		const shell = shellFiler();
		for (const k of KOMMUNER.filter((x) => x.klar)) expect(shell, k.navn).toContain(`/kommuner/${k.id}.js`);
	});
});
