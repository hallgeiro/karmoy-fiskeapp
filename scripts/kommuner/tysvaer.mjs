// Vannene i Tysvær med status fra en kilde appen har lest, for scripts/hent-vann.mjs (se feltene i
// karmoy.mjs).
//
// Kilden er Vigdar Grunneigarlags tilbud «Fiske i Vigdarvassdraget» på Inatur
// (https://www.inatur.no/fiske/50ec7eb5e4b092f33faf50be, lest 2026-12-22): Vigdarvatnet ligger i
// Sveio og delvis i Haugesund og Tysvær. Arter: ørret og røye. Fisk over 500 g skal settes tilbake.
// Siden sier at vassdraget har 30 vann, men ikke hvilke. Kartverket (SSR) fører Vigdarvatnet under
// Sveio og Haugesund, ikke Tysvær, så det er ikke lagt inn som et vann her; fiskekortet står i
// «Regler & kort» (public/kommuner/tysvaer.js).
//
// Ikke tatt med: to uoffisielle kilder (en blogg og en padleguide) som sier at det fiskes fritt i
// Storavatnet fra kommunal grunn. Det er ikke funnet noen offisiell kilde for fiskekort i Tysvær.

export const STATUS_KILDE = "Tysvær har ikke fiskekart, og det er ikke funnet noen offisiell kilde for fiskekort; alle vann står som ukjent grunneier.";

export const GODKJENTE_VANN = [];

export const FORBUDSVANN = [];

export const BESKRIVELSER = {};
