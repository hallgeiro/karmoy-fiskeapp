// Hvor utregningen av hvert kartbilde gjøres (fargen på vannet, høydene, nattlyset og stiene): i en egen
// worker (flisarbeid.js), så kartet kan flytte seg jevnt imens. Målingen i 3D (3d-maling.js) bytter det ut,
// for å sammenligne måter på samme enhet.
import { flisarbeid } from "./flisarbeid.js";

/** I workeren selv (uten dokument) regnes det rett ut; ellers ville den startet en ny worker. */
const iWorkeren = typeof document === "undefined";

/** `gjør(navn, direkte, ...args)` gir svaret fra oppgaven; `direkte` er funksjonen som regner det ut her. */
export const flismåte = { gjør: (navn, direkte, ...args) => (iWorkeren ? direkte(...args) : flisarbeid(navn, ...args)) };
