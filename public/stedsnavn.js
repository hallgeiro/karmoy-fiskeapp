// Navn på et punkt i kartet: nærmeste stedsnavn fra Kartverkets stedsnavnregister (SSR), f.eks.
// «Vaulen» eller «sør for Strigvatnet». Brukes av «Lag egen tur» (app.js) og gåturen i 3D, så
// punktene ikke bare heter «Punkt 1» (eieren 2026-12-21). Uten nett eller uten navn i nærheten
// brukes vannene og toppene appen har selv (navnVed). Finnes det ikke noe navn der heller, beholder
// punktet nummeret sitt, men nummeret vises ikke i beskrivelsen av turen (stederITuren).

const PUNKT_URL = "https://ws.geonorge.no/stedsnavn/v1/punkt";
/** Hvor langt fra punktet det letes etter navn. */
const SØK_RADIUS_M = 500;
/** Nærmere enn dette er punktet «på» stedet, og navnet brukes alene. */
const PÅ_STEDET_M = 75;
const TIDSFRIST_MS = 6000;
/** Veinavn har punktet sitt et tilfeldig sted langs veien, så retningen dit sier ingenting. */
const UTEN_RETNING = new Set(["Adressenavn"]);
const RETNINGER = ["nord", "nordøst", "øst", "sørøst", "sør", "sørvest", "vest", "nordvest"];
const M_PER_GRAD = 111_320;

/** Punktnavn som bare er et nummer («Punkt 3») eller navnet 3D gir punkter uten navn («Punkt»). */
export const erNummerNavn = (navn) => /^Punkt( \d+)?$/.test(navn ?? "");

/** Retningen foran et stedsnavn («sørvest for Steinsfjell»). */
const RETNING_FORAN = new RegExp(`^(${RETNINGER.join("|")}) for `);

/**
 * Stedene en tur går forbi som tekst: «Åkrehamn → Steinsfjell → Strigvatnet». Punkter uten navn hoppes
 * over, for «Punkt → Punkt» sier ingenting (eieren 2026-12-28). Retningen («sør for») tas bort, så
 * teksten er kort nok for mobil, og samme sted etter hverandre står én gang.
 * Gir "" når det ikke er minst to steder å vise.
 */
export function stederITuren(navnene) {
	const steder = navnene.filter((n) => n && !erNummerNavn(n)).map((n) => n.replace(RETNING_FORAN, "")).filter((n, i, alle) => n !== alle[i - 1]);
	return steder.length > 1 ? steder.join(" → ") : "";
}

/** Himmelretningen fra `fra` til `til` ({ lng, lat }) som ord, i åtte deler. */
function retningOrd(fra, til) {
	const øst = (til.lng - fra.lng) * M_PER_GRAD * Math.cos((fra.lat * Math.PI) / 180);
	const nord = (til.lat - fra.lat) * M_PER_GRAD;
	const grader = (Math.atan2(øst, nord) * 180) / Math.PI;
	return RETNINGER[Math.round(((grader + 360) % 360) / 45) % RETNINGER.length];
}

/**
 * Navnet på punktet ut fra treffene i SSR-svaret (`svar.navn`): nærmeste sted, alene når punktet
 * ligger på stedet, ellers med retningen fra stedet («sør for Strigvatnet»). Gir
 * { navn, sted: { navn, lng, lat } } der `sted` er stedet navnet kommer fra (vises i kartet), eller
 * null uten treff.
 */
export function navnFraTreff(punkt, svar) {
	const treff = (svar?.navn ?? [])
		.filter((t) => t.stedstatus !== "historisk" && t.stedsnavn?.length && !UTEN_RETNING.has(t.navneobjekttype))
		.sort((a, b) => a.meterFraPunkt - b.meterFraPunkt)[0];
	if (!treff) return null;
	const navn = (treff.stedsnavn.find((n) => n.skrivemåtestatus === "godkjent og prioritert") ?? treff.stedsnavn[0]).skrivemåte;
	const sted = treff.representasjonspunkt;
	if (!sted) return { navn, sted: null };
	return navnVedSted(punkt, { navn, lng: sted.øst, lat: sted.nord }, treff.meterFraPunkt);
}

/** Navnet på punktet ut fra stedet `her` ({ navn, lng, lat }) som ligger `meter` unna. */
function navnVedSted(punkt, her, meter) {
	return { navn: meter <= PÅ_STEDET_M ? her.navn : `${retningOrd(her, punkt)} for ${her.navn}`, sted: her };
}

/** Som navnFraTreff, men ut fra `steder` ({ navn, lng, lat }) som appen har selv. Null når ingen er nærmere enn SØK_RADIUS_M. */
export function navnFraSteder(punkt, steder) {
	const mPerLng = M_PER_GRAD * Math.cos((punkt.lat * Math.PI) / 180);
	let nærmest = null;
	let meter = SØK_RADIUS_M;
	for (const s of steder) {
		const avstand = Math.hypot((s.lng - punkt.lng) * mPerLng, (s.lat - punkt.lat) * M_PER_GRAD);
		if (!s.navn || avstand > meter) continue;
		nærmest = s;
		meter = avstand;
	}
	return nærmest && navnVedSted(punkt, { navn: nærmest.navn, lng: nærmest.lng, lat: nærmest.lat }, meter);
}

/**
 * Slår opp nærmeste stedsnavn for punktet { lng, lat } hos Kartverket (se navnFraTreff). Gir null
 * uten nett, ved feil eller når det ikke er noe navn innen SØK_RADIUS_M. `hent` kan byttes ut i testene.
 */
export async function stedVed(punkt, hent = fetch) {
	const q = new URLSearchParams({ nord: punkt.lat.toFixed(5), ost: punkt.lng.toFixed(5), koordsys: "4258", radius: String(SØK_RADIUS_M), treffPerSide: "20", side: "1" });
	try {
		const svar = await hent(`${PUNKT_URL}?${q}`, { signal: AbortSignal.timeout(TIDSFRIST_MS) });
		if (!svar.ok) return null;
		return navnFraTreff(punkt, await svar.json());
	} catch {
		return null;
	}
}

/**
 * Navnet på punktet fra Kartverket, og ellers fra stedene appen har selv, så turen får stedsnavn også
 * når Kartverkets tjeneste er nede. `steder()` gir vannene og toppene ({ navn, lng, lat }).
 */
export async function navnVed(punkt, steder, hent = fetch) {
	return (await stedVed(punkt, hent)) ?? navnFraSteder(punkt, await steder());
}

/** Navnene på punktene i en lagret tur; de som bare har et nummer, slås opp (navnVed) og beholder nummeret uten treff. */
export function punktnavn(punkter, steder, hent = fetch) {
	return Promise.all(punkter.map(async (p) => (erNummerNavn(p.navn) ? ((await navnVed(p, steder, hent))?.navn ?? p.navn) : p.navn)));
}
