// Innstillingene for den valgte kommunen. Appen og dataskriptene importerer herfra som før, og får
// verdiene fra public/kommuner/<id>.js for kommunen som er valgt (valgtKommuneId i kommuner.js). Bare
// den ene fila lastes, så appen ikke blir tyngre av at det finnes flere kommuner. Bytter brukeren
// kommune, lastes siden på nytt (public/kommunevalg.js).
//
// Serverdelen (worker/) leser ikke denne fila: den er felles for alle kommunene og bruker kommuner.js.

import { KOMMUNER, valgtKommuneId } from "./kommuner.js";

const id = valgtKommuneId();
// Kommentaren ber testverktøyet (Vite) la importen stå som den er; nettleseren ser bort fra den
const valgt = await import(/* @vite-ignore */ `./kommuner/${id}.js`);

export { APP_ADRESSE, APP_NAVN, SERVER_FLIS_OMRÅDE, SERVER_TIDEVANN_OMRÅDE, SERVER_TUR_OMRÅDE, TIDSSONE } from "./kommuner.js";

export const {
	KOMMUNE_ID, KOMMUNE_NAVN, I_KOMMUNEN, KOMMUNENR, KART_OMRÅDE, KART_STARTUTSNITT, KART_SENTRUM, IMPORT_BOKS, LANDSDELER, SONER, SONE_VISNINGSNAVN,
	SONEMERKING, STANDARD_STATUS, UTSALG, SALG_PER_SONE, GRUNNEIERLAG, KILDER, STIKART_WMS, SJØFISKE, FRILUFT_SIDE, KOMMUNETURER, LAKSEELVER, TURLENKER, KILDE_FISKEKORT, SNITTVEKT, TEKST,
} = valgt;

/** Ett punkt midt i kommunen som værvarselet hentes for (Fisketider og været i 3D). */
export const VÆRPUNKT = KOMMUNER.find((k) => k.id === id).værpunkt;
/** Mappa med kommunens datafiler: seed.sql, sjofiske.json, friluft.json, turer.json, topper.json, turforslag.json og kommuneturer.json. */
export const DATA_MAPPE = `/data/${id}`;
