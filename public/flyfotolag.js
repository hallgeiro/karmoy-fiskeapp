// Flyfotolaget i kartet (Leaflet) med farget vannflate, som i 3D (vannflate.js; eieren 2026-12-22:
// «ikke bare i 3D, men også på flyfoto»). Leaflet setter vanligvis bare adressen på et bilde; her
// hentes flyfotoet først, vannet farges, og bildet vises fra minnet. Ingenting lagres (Esris vilkår).
import { flismåte } from "./flismaate.js";
import { medVannflate } from "./vannflate.js";

/**
 * Flyfotoet for en flis som adresse til et bilde i minnet (blob), med farget vannflate.
 * Adressen må frigis med URL.revokeObjectURL når bildet er lastet.
 */
async function fargetFlis(adresse, { z, x, y }, kartUrlMal) {
	const svar = await fetch(adresse);
	if (!svar.ok) throw new Error(`Flyfoto ${svar.status}`);
	const bilde = await flismåte.gjør("vannflate", medVannflate, await svar.arrayBuffer(), z, x, y, kartUrlMal);
	return URL.createObjectURL(new Blob([bilde]));
}

/**
 * Et Leaflet-lag med flyfoto der sjø og innsjøer har fått farge.
 * @param {object} L Leaflet
 * @param {string} urlMal flyfotoet med {z}, {x} og {y}
 * @param {string} kartUrlMal Kartverkets topografiske kart med {z}, {x} og {y} (sier hvor vannet er)
 * @param {object} valg valgene til L.tileLayer
 */
export function lagFlyfotoLag(L, urlMal, kartUrlMal, valg) {
	const Lag = L.TileLayer.extend({
		createTile(koordinater, ferdig) {
			const flis = document.createElement("img");
			flis.alt = "";
			flis.setAttribute("role", "presentation");
			const slutt = (feil) => {
				URL.revokeObjectURL(flis.src);
				ferdig(feil, flis);
			};
			const lastet = () => slutt(null);
			flis.onload = lastet;
			flis.onerror = () => slutt(new Error("Flyfotoet kunne ikke vises"));
			fargetFlis(this.getTileUrl(koordinater), koordinater, kartUrlMal).then(
				(adresse) => {
					// Leaflet bytter ut onload når flisa ikke trengs lenger (kartet er flyttet eller zoomet)
					if (flis.onload !== lastet) return URL.revokeObjectURL(adresse);
					flis.src = adresse;
				},
				(feil) => ferdig(feil, flis),
			);
			return flis;
		},
	});
	return new Lag(urlMal, valg);
}
