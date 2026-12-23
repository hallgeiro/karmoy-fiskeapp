// «Følg meg på turen»: prikken din flytter seg i kartet mens du går, og appen sier fra når du kommer
// bort fra turen (eieren 2026-12-23). Posisjonen brukes bare i telefonen: den lagres ikke og sendes
// ikke. Nettleseren gir bare posisjon mens appen er åpen, så skjermen holdes på der det går.
import { esc } from "./felles.js";
import { avstandM } from "./rute.js";
import { TUR_FARGE, TUR_KANT } from "./turer.js";

const $ = (sel) => document.querySelector(sel);

// ---------- Grenser ----------
/** Så langt fra linja regnes du som på turen; stien i kartet og i terrenget ligger sjelden helt likt. */
export const PÅ_TUREN_M = 60;
/** Legges til usikkerheten i posisjonen når den er større enn PÅ_TUREN_M. */
const EKSTRA_M = 30;
/** Dårligere posisjon enn dette sier ikke noe om du er på turen. */
export const UNØYAKTIG_M = 100;
/** Du må ha vært borte fra turen så lenge, og i så mange målinger, før appen sier fra: GPS-en kan hoppe. */
export const BORTE_MS = 15_000;
const BORTE_MÅLINGER = 3;
/** Zoomen når følgingen starter, så stien rundt deg kan leses. */
const FØLG_ZOOM = 16;
/** Er turen lenger unna enn dette, viser kartet både deg og turen i stedet for bare deg. */
const LANGT_UNNA_M = 500;
const VARSEL_MS = 8000;

// ---------- Beregninger ----------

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

/**
 * Husker om du er på turen fra måling til måling. `mål` gir tilstanden for en ny måling:
 * «på», «borte» eller «usikker», og `varsle: true` én gang når du har vært på turen og så har vært
 * borte fra den en stund (BORTE_MS). Kommer du tilbake, kan den varsle på nytt.
 */
export function lagTurvakt() {
	let harVærtPå = false;
	let borteSiden = null;
	let borteAntall = 0;
	let varslet = false;
	return {
		mål({ meter, nøyaktighet, tid }) {
			if (nøyaktighet > UNØYAKTIG_M) return { tilstand: "usikker", varsle: false };
			if (meter <= Math.max(PÅ_TUREN_M, nøyaktighet + EKSTRA_M)) {
				harVærtPå = true;
				borteSiden = null;
				borteAntall = 0;
				varslet = false;
				return { tilstand: "på", varsle: false };
			}
			borteSiden ??= tid;
			borteAntall++;
			const varsle = harVærtPå && !varslet && borteAntall >= BORTE_MÅLINGER && tid - borteSiden >= BORTE_MS;
			if (varsle) varslet = true;
			return { tilstand: "borte", varsle };
		},
	};
}

/** «80 m» eller «1,2 km». */
export const visAvstand = (m) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString("nb", { maximumFractionDigits: 1 })} km`);

// ---------- Følgingen ----------

/** Kort dobbeltpip: iPhone kan ikke vibrere fra en nettside. */
function pip(lyd) {
	if (!lyd) return;
	for (const start of [0, 0.3]) {
		const tone = lyd.createOscillator();
		const styrke = lyd.createGain();
		tone.frequency.value = 880;
		styrke.gain.value = 0.25;
		tone.connect(styrke).connect(lyd.destination);
		tone.start(lyd.currentTime + start);
		tone.stop(lyd.currentTime + start + 0.18);
	}
}

/**
 * Kobler «Følg meg på turen» til kartet.
 * @param {{ map: L.Map, toast: (tekst: string, ms?: number) => void, førStart: () => void }} valg
 *   `førStart` lukker infoboksen og fjerner prikken fra «Min posisjon»
 */
export function lagFølgMeg({ map, toast, førStart }) {
	/** Turen som følges: { navn, linjer, lag, vakt, vaktId, prikk, ring, pil, lyd, sentrer, siste }, eller null. */
	let tur = null;
	let skjermlås = null;

	/** Holder skjermen på mens du følges; telefonen slipper låsen når appen legges bort. */
	async function holdSkjermenPå() {
		if (!tur || document.visibilityState !== "visible" || (skjermlås && !skjermlås.released)) return;
		const lås = await navigator.wakeLock?.request("screen").catch(() => null);
		if (!tur) return lås?.release();
		skjermlås = lås ?? null;
	}
	document.addEventListener("visibilitychange", holdSkjermenPå);

	function visBoks(status, klasse = "") {
		$("#folg-boks").className = `rute-boks folg-boks ${klasse}`;
		$("#folg-boks [data-folg-status]").textContent = status;
	}

	/** Flytter kartet til deg, og til turen også når den er langt unna. */
	function sentrer(første = false) {
		if (!tur?.siste) return;
		const { ll, nær } = tur.siste;
		tur.sentrer = true;
		$("#folg-boks [data-folg-midt]").hidden = true;
		if (første && nær.meter > LANGT_UNNA_M) map.fitBounds(L.latLngBounds([ll, [nær.lat, nær.lng]]), { padding: [70, 70], maxZoom: FØLG_ZOOM });
		else if (første) map.setView(ll, Math.max(map.getZoom(), FØLG_ZOOM));
		else map.panTo(ll);
	}

	function nyPosisjon(pos) {
		if (!tur) return;
		const { latitude: lat, longitude: lng, accuracy } = pos.coords;
		const ll = [lat, lng];
		const første = !tur.siste;
		const nær = nærmestPåTur(tur.linjer, { lng, lat });
		tur.siste = { ll, nær };
		const { tilstand, varsle } = tur.vakt.mål({ meter: nær.meter, nøyaktighet: accuracy, tid: pos.timestamp });
		tur.ring.setLatLng(ll).setRadius(accuracy).addTo(tur.lag);
		tur.prikk.setLatLng(ll).addTo(tur.lag);
		if (tilstand === "borte") tur.pil.setLatLngs([ll, [nær.lat, nær.lng]]).addTo(tur.lag);
		else tur.pil.remove();
		if (tilstand === "usikker") visBoks(`Posisjonen er unøyaktig nå (± ${visAvstand(accuracy)}).`);
		else if (tilstand === "på") visBoks("Du er på turen.", "folg-på");
		else visBoks(`Du er ${visAvstand(nær.meter)} fra turen. Den stiplede linja viser veien rett dit, ikke en sti.`, "folg-borte");
		if (første || tur.sentrer) sentrer(første);
		if (!varsle) return;
		navigator.vibrate?.([300, 150, 300]);
		pip(tur.lyd);
		toast(`Du er på vei bort fra turen (${visAvstand(nær.meter)}).`, VARSEL_MS);
	}

	function feil(err) {
		if (!tur) return;
		if (err.code !== err.PERMISSION_DENIED) return visBoks("Leter etter posisjonen din …");
		stopp();
		toast("Du har ikke gitt tilgang til posisjon.");
	}

	/** Starter følgingen av en tur: `linjer` er [lng, lat]-linjene som er tegnet. */
	function start({ navn, linjer }) {
		if (!linjer?.length) return;
		if (!("geolocation" in navigator)) return toast("Nettleseren støtter ikke posisjon.");
		stopp();
		førStart();
		const ll = linjer.map((l) => l.map(([lng, lat]) => [lat, lng]));
		const lag = L.layerGroup([
			...ll.map((l) => L.polyline(l, { color: TUR_KANT, weight: 9, opacity: 0.9, interactive: false })),
			...ll.map((l) => L.polyline(l, { color: TUR_FARGE, weight: 5, interactive: false })),
		]).addTo(map);
		const LydKlasse = window.AudioContext;
		tur = {
			navn,
			linjer,
			lag,
			vakt: lagTurvakt(),
			ring: L.circle([0, 0], { radius: 1, stroke: false, fillColor: "#1a73e8", fillOpacity: 0.15, interactive: false }),
			prikk: L.circleMarker([0, 0], { radius: 9, color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1, interactive: false }),
			pil: L.polyline([], { color: "#b3261e", weight: 4, dashArray: "2 10", lineCap: "round", interactive: false }),
			// Må lages mens knappen trykkes, ellers får siden ikke spille lyd
			lyd: LydKlasse ? new LydKlasse() : null,
			sentrer: true,
			siste: null,
		};
		$("#folg-boks").innerHTML = `<p class="folg-navn"><strong>${esc(navn)}</strong></p>
			<p data-folg-status role="status"></p>
			<p class="rute-detalj">Virker bare med appen åpen og skjermen på.</p>
			<div class="vei-knapper">
				<button type="button" data-folg-stopp>Stopp</button>
				<button type="button" data-folg-midt hidden>Midtstill</button>
				<button type="button" class="nod-knapp" data-nodhjelp>Nødhjelp</button>
			</div>`;
		visBoks("Leter etter posisjonen din …");
		$("#folg-boks").hidden = false;
		tur.vaktId = navigator.geolocation.watchPosition(nyPosisjon, feil, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30_000 });
		holdSkjermenPå();
	}

	function stopp() {
		if (!tur) return;
		navigator.geolocation.clearWatch(tur.vaktId);
		tur.lag.remove();
		tur.lyd?.close();
		tur = null;
		skjermlås?.release();
		skjermlås = null;
		$("#folg-boks").hidden = true;
	}

	// Flytter du kartet selv, står det i ro til du trykker «Midtstill»
	map.on("dragstart", () => {
		if (!tur?.siste) return;
		tur.sentrer = false;
		$("#folg-boks [data-folg-midt]").hidden = false;
	});
	document.addEventListener("click", (e) => {
		if (e.target.closest("[data-folg-stopp]")) stopp();
		if (e.target.closest("[data-folg-midt]")) sentrer();
	});

	return {
		start,
		stopp,
		sentrer: () => sentrer(),
		get aktiv() {
			return tur !== null;
		},
	};
}
