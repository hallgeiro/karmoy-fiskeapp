// Avstand fra der du er til vann, topper og turer: «Nærmest meg» i listene (eieren 2026-12-23) og
// «Følg meg på turen» (folgmeg.js). Alt regnes i telefonen; posisjonen lagres ikke og sendes ikke.
import { avstandM } from "./rute.js";

/**
 * Punktet på turen som er nærmest `p` ({ lng, lat }), og avstanden i meter; null uten linjer. Hvert
 * stykke av linja regnes flatt, som er nøyaktig nok over noen kilometer.
 * @param {number[][][]} linjer én eller flere linjer med [lng, lat]
 */
export function nærmestPåTur(linjer, p) {
	const lengdeSkala = Math.cos((p.lat * Math.PI) / 180);
	let best = null;
	for (const linje of linjer) {
		for (let i = 0; i < linje.length; i++) {
			const [aLng, aLat] = linje[i];
			const [bLng, bLat] = linje[i + 1] ?? linje[i];
			const dx = (bLng - aLng) * lengdeSkala;
			const dy = bLat - aLat;
			const lengde2 = dx * dx + dy * dy;
			const andel = lengde2 ? Math.min(1, Math.max(0, ((p.lng - aLng) * lengdeSkala * dx + (p.lat - aLat) * dy) / lengde2)) : 0;
			const punkt = { lng: aLng + (bLng - aLng) * andel, lat: aLat + dy * andel };
			const meter = avstandM(p, punkt);
			if (!best || meter < best.meter) best = { ...punkt, meter };
		}
	}
	return best;
}

/** «80 m» eller «1,2 km». */
export const visAvstand = (m) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString("nb", { maximumFractionDigits: 1 })} km`);

/** Stedene ({ lng, lat, … }) sortert med de nærmeste til `fra` først, hvert med `avstand` («1,2 km unna»). */
export function nærmesteFørst(steder, fra) {
	return steder
		.map((s) => ({ s, meter: avstandM(fra, s) }))
		.sort((a, b) => a.meter - b.meter)
		.map(({ s, meter }) => ({ ...s, avstand: `${visAvstand(meter)} unna` }));
}
