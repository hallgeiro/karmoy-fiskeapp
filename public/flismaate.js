// Hvor utregningen av hvert kartbilde gjøres (fargen på vannet, høydene, nattlyset og stiene). Vanligvis
// rett i siden. Bare målingen i 3D (3d-maling.js) bytter det ut, for å sammenligne måter på samme enhet.

/** `gjør(navn, direkte, ...args)` gir svaret fra oppgaven; `direkte` er funksjonen som regner det ut her. */
export const flismåte = { gjør: (navn, direkte, ...args) => direkte(...args) };
