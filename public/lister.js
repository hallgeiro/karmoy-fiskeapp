// Lister som både appen, godkjenningssiden og serveren (worker/index.js) bruker. De står bare her,
// så en ny art, en ny varseltype eller et nytt rettingsfelt ikke kan bli lagt til ett sted og glemt
// et annet. Fila har ingen import og ingenting fra nettleseren, så Workeren kan lese den.

// ---------- Arter ----------

/** Artene loggskjemaet foreslår for ferskvann. */
export const FERSKVANNSARTER = ["Ørret", "Røye", "Gjedde", "Abbor", "Sjøørret", "Laks", "Ål", "Karpe"];

/**
 * Forslag til art når du logger fangst på en sjøplass: de 10 vanligste, etter hvor ofte kommunens
 * tekst om plassene nevner dem (telt 2026-12-18: lyr 34, sei 18, leppefisk 18, flyndre 14, sjøørret
 * 11, torsk 4, makrell 4, laks 2, steinbit 2, horngjel 1). Eieren: «begrense det til de 10
 * vanligste» og «Kveite er ikke vanlig på Karmøy» (nevnt 3 ganger, men tatt ut). Feltet tar
 * fortsatt fritekst.
 */
export const SJØ_ARTER = ["Lyr", "Sei", "Leppefisk", "Flyndre", "Sjøørret", "Torsk", "Makrell", "Laks", "Steinbit", "Horngjel"];

/** Artene som kan deles med serveren: alle fra de to listene over, hver art én gang. */
export const LOVLIGE_ARTER = [...new Set([...FERSKVANNSARTER, ...SJØ_ARTER])];

/** Tyngste fisk som kan deles med vekt. Den norske rekorden for laks er under 40 kg; tyngre er en skrivefeil. */
export const MAKS_DELT_VEKT_GRAM = 50_000;

// ---------- Varsler om forhold ----------

/**
 * Faste varsler uten fritekst (eieren 2026-12-21). `dager` er hvor lenge serveren lar varselet stå
 * før det går ut; `ikon` vises i appen.
 */
export const VARSELTYPER = {
	is: { navn: "Is på vannet", ikon: "is", dager: 7 },
	vannstand: { navn: "Høy vannstand", ikon: "bølge", dager: 3 },
	sti: { navn: "Stengt eller vanskelig sti", ikon: "sperring", dager: 3 },
	parkering: { navn: "Full parkering", ikon: "parkering", dager: 1 },
	hinder: { navn: "Annet hinder på veien", ikon: "varsel", dager: 3 },
};

// ---------- Rettinger av vann og plasser ----------

/** Hva en retting kan gjelde: nøkkelen lagres på serveren, teksten vises i appen og hos eieren. */
export const RETTINGSFELT = {
	navn: "Navn",
	arter: "Arter",
	adkomst: "Parkering og adkomst",
	sone: "Fiskekortsone eller fiskerett",
	annet: "Annet",
};
