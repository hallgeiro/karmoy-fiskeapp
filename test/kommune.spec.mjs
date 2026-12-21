// Konfigurasjonen for kommunen (public/kommune.js): at delene henger sammen, så en ny kommune ikke
// kan settes opp med soner uten kjøpesteder eller et kart som åpner utenfor sitt eget område.
import { describe, expect, it } from "vitest";
import * as kommune from "../public/kommune.js";
import { KARMØY_OMRÅDE } from "../public/felles.js";
import { STED } from "../public/varsel.js";
import { GODKJENTE_VANN, KILDER, SALG_PER_SONE, SONER } from "../scripts/hent-vann.mjs";
import { FLISKILDER } from "../worker/fliser.js";

const { KART_OMRÅDE, KART_STARTUTSNITT, KART_SENTRUM, VÆRPUNKT, IMPORT_BOKS, SERVER_TUR_OMRÅDE, SERVER_TIDEVANN_OMRÅDE, SERVER_FLIS_OMRÅDE } = kommune;

/** Om [lengde, bredde] ligger i [[vest, sør], [øst, nord]]. */
const iOmråde = ([lng, lat], [[vest, sør], [øst, nord]]) => lng >= vest && lng <= øst && lat >= sør && lat <= nord;
const somPar = (o) => [[o.vest, o.sør], [o.øst, o.nord]];
/** Om hele `indre` ligger i `ytre`, begge som [[vest, sør], [øst, nord]]. */
const rommer = (ytre, indre) => indre.every((hjørne) => iOmråde(hjørne, ytre));

describe("kommune.js", () => {
	it("har navn, kommunenummer og adresse", () => {
		expect(kommune.APP_NAVN).toContain(kommune.KOMMUNE_NAVN);
		expect(kommune.KOMMUNENR).toMatch(/^\d{4}$/);
		expect(kommune.APP_ADRESSE).toMatch(/^https:\/\/[^/]+$/);
	});

	it("har kjøpesteder og grunneierlag for akkurat sonene", () => {
		expect(Object.keys(kommune.SALG_PER_SONE)).toEqual(kommune.SONER);
		expect(Object.keys(kommune.GRUNNEIERLAG)).toEqual(kommune.SONER);
		for (const steder of Object.values(kommune.SALG_PER_SONE)) {
			expect(steder.length).toBeGreaterThan(0);
			for (const sted of steder) expect(Object.values(kommune.UTSALG)).toContain(sted);
		}
	});

	it("åpner kartet, 3D og værvarselet innenfor kartområdet", () => {
		const [[sør, vest], [nord, øst]] = KART_STARTUTSNITT;
		expect(rommer(KART_OMRÅDE, [[vest, sør], [øst, nord]])).toBe(true);
		expect(iOmråde(KART_SENTRUM, KART_OMRÅDE)).toBe(true);
		expect(iOmråde([VÆRPUNKT.lng, VÆRPUNKT.lat], KART_OMRÅDE)).toBe(true);
	});

	it("har serverområder som rommer det dataskriptene henter", () => {
		const boks = somPar(IMPORT_BOKS);
		expect(rommer(KART_OMRÅDE, boks)).toBe(true);
		expect(rommer(SERVER_TUR_OMRÅDE, boks)).toBe(true);
		expect(rommer(somPar(SERVER_TIDEVANN_OMRÅDE), boks)).toBe(true);
		expect(rommer(somPar(SERVER_FLIS_OMRÅDE), KART_OMRÅDE)).toBe(true);
	});

	it("leses av appen, importen og serverdelen", () => {
		expect(KARMØY_OMRÅDE).toBe(KART_OMRÅDE);
		expect(STED).toMatchObject({ ...VÆRPUNKT, tidssone: kommune.TIDSSONE });
		expect(SONER).toBe(kommune.SONER);
		expect(SALG_PER_SONE).toBe(kommune.SALG_PER_SONE);
		expect(KILDER.fiskekart).toBe(kommune.KILDER.fiskekart);
		expect(FLISKILDER.turstier.url(14, 8432, 4822)).toContain(`${kommune.STIKART_WMS.adresse}?`);
	});

	it("har alle godkjente vann i en kjent sone og innenfor importboksen", () => {
		for (const v of GODKJENTE_VANN) {
			expect(kommune.SONER, v.navn).toContain(v.sone);
			expect(iOmråde([v.punkt[1], v.punkt[0]], somPar(IMPORT_BOKS)), v.navn).toBe(true);
		}
	});
});
