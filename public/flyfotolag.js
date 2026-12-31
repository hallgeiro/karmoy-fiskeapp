// Flyfotolaget i kartet (Leaflet) med farget vannflate, som i 3D (vannflate.js; eieren 2026-12-22:
// «ikke bare i 3D, men også på flyfoto»). Leaflet setter vanligvis bare adressen på et bilde; her
// hentes flyfotoet først, vannet farges, og bildet vises fra minnet. Ingenting lagres (Esris vilkår).
import { flismåte } from "./flismaate.js";
import { medVannflate } from "./vannflate.js";

/** Et flyfoto som ikke er kommet innen dette, regnes som tapt og hentes på nytt. */
const TIDSFRIST_MS = 15000;
/** Ventetid før det ene nye forsøket når et flyfoto ikke kunne hentes. */
const NYTT_FORSØK_MS = 800;

/** Flyfotoet fra kilden. `avbrutt` er signalet som sier at flisa ikke trengs lenger. */
async function hentFoto(adresse, avbrutt) {
	const frist = new AbortController();
	const stopp = () => frist.abort();
	avbrutt.addEventListener("abort", stopp);
	const klokke = setTimeout(stopp, TIDSFRIST_MS);
	try {
		const svar = await fetch(adresse, { signal: frist.signal });
		if (!svar.ok) throw new Error(`Flyfoto ${svar.status}`);
		return await svar.arrayBuffer();
	} finally {
		clearTimeout(klokke);
		avbrutt.removeEventListener("abort", stopp);
	}
}

/**
 * Flyfotoet for en flis som adresse til et bilde i minnet (blob), med farget vannflate.
 * Adressen må frigis med URL.revokeObjectURL når bildet er lastet.
 */
async function fargetFlis(adresse, { z, x, y }, kartUrlMal, avbrutt) {
	const foto = await hentFoto(adresse, avbrutt).catch(async () => {
		await new Promise((klar) => setTimeout(klar, NYTT_FORSØK_MS));
		avbrutt.throwIfAborted();
		return hentFoto(adresse, avbrutt);
	});
	const bilde = await flismåte.gjør("vannflate", medVannflate, foto, z, x, y, kartUrlMal);
	avbrutt.throwIfAborted();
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
	/** Det som stopper hentingen av hver flis: bildet → AbortController. */
	const avbrytere = new WeakMap();
	const Lag = L.TileLayer.extend({
		createTile(koordinater, ferdig) {
			const flis = document.createElement("img");
			flis.alt = "";
			flis.setAttribute("role", "presentation");
			const avbryter = new AbortController();
			const avbrutt = avbryter.signal;
			avbrytere.set(flis, avbryter);
			// En flis som er tatt bort, skal ikke melde seg: ruta kan ha fått en ny flis som fortsatt lastes
			const slutt = (feil) => avbrutt.aborted || ferdig(feil, flis);
			fargetFlis(this.getTileUrl(koordinater), koordinater, kartUrlMal, avbrutt).then((adresse) => {
				const lastet = (feil) => {
					URL.revokeObjectURL(adresse);
					slutt(feil);
				};
				flis.onload = () => lastet(null);
				flis.onerror = () => lastet(new Error("Flyfotoet kunne ikke vises"));
				flis.src = adresse;
			}, slutt);
			return flis;
		},
		_removeTile(nøkkel) {
			avbrytere.get(this._tiles[nøkkel]?.el)?.abort();
			return L.TileLayer.prototype._removeTile.call(this, nøkkel);
		},
		// Leaflet kaller denne når zoomnivået byttes. Den innebygde kjenner uferdige fliser på at bildet
		// lastes, men her har bildet ingen adresse før flyfotoet er hentet. Da ble flisa stående uten å bli
		// ferdig, og kom kartet tilbake til nivået, viste ruta et uskarpt bilde fra et lavere nivå for godt.
		// Bruker Leaflets indre felter; sjekk dette når Leaflet (1.9.4 i vendor/) oppdateres.
		_abortLoading() {
			for (const [nøkkel, flis] of Object.entries(this._tiles)) {
				if (flis.coords.z !== this._tileZoom && !flis.loaded) this._removeTile(nøkkel);
			}
		},
	});
	return new Lag(urlMal, valg);
}
