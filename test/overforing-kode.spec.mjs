import { describe, expect, it } from "vitest";
import { dekrypter, idFor, krypter, lesKode, nyKode } from "../public/overforing.js";

describe("koden til overføringen", () => {
	it("har tolv tegn i tre grupper, uten tegn som er lette å forveksle", () => {
		for (let i = 0; i < 50; i++) expect(nyKode()).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
		expect(nyKode()).not.toBe(nyKode());
	});
	it("leses selv om den skrives med små bokstaver, mellomrom eller uten bindestreker", () => {
		expect(lesKode(" k7qm 2xra-9htp ")).toBe("K7QM-2XRA-9HTP");
		expect(lesKode("K7QM2XRA9HTP")).toBe("K7QM-2XRA-9HTP");
		for (const feil of ["", "K7QM-2XRA", "K7QM-2XRA-9HT0", "K7QM-2XRA-9HTPP", null]) expect(lesKode(feil)).toBeNull();
	});
	it("adressen er 32 heksadesimale tegn og røper ikke koden", async () => {
		const id = await idFor("K7QM-2XRA-9HTP");
		expect(id).toMatch(/^[a-f0-9]{32}$/);
		expect(await idFor("K7QM-2XRA-9HTP")).toBe(id);
		expect(await idFor("K7QM-2XRA-9HTQ")).not.toBe(id);
	});
});

describe("kryptering", () => {
	const klartekst = new TextEncoder().encode("Min hemmelige fiskeplass ved Fotvatnet");
	it("låses opp med riktig kode og ikke med feil kode", async () => {
		const kryptert = await krypter("K7QM-2XRA-9HTP", klartekst);
		expect(new TextDecoder().decode(kryptert)).not.toContain("Fotvatnet");
		expect(new Uint8Array(await dekrypter("K7QM-2XRA-9HTP", kryptert))).toEqual(klartekst);
		await expect(dekrypter("K7QM-2XRA-9HTQ", kryptert)).rejects.toThrow();
	});
	it("oppdager at innholdet er endret", async () => {
		const kryptert = await krypter("K7QM-2XRA-9HTP", klartekst);
		kryptert[kryptert.length - 1] ^= 1;
		await expect(dekrypter("K7QM-2XRA-9HTP", kryptert)).rejects.toThrow();
	});
});
