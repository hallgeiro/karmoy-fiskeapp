// Regnearbeidet med kartbildene: farge på vannet, retting av høydene, nattlys og stiene over flyfotoet.
// Kjøres i flisarbeider.js, utenom tråden som flytter kartet. Brukes bare av målingen (3d-maling.js).
import { lagNattlysFlis } from "/nattlys.js";
import { stiPng } from "/stilag.js";
import { rettTerrengFlis } from "/terreng.js";
import { medVannflate } from "/vannflate.js";

/** Oppgavene etter navn. Alt inn og ut må kunne sendes mellom tråder (tall, tekst, ArrayBuffer). */
export const OPPGAVER = {
	vannflate: medVannflate,
	terreng: rettTerrengFlis,
	nattlys: lagNattlysFlis,
	stiPng,
};
