// «Nødhjelp»: nødnumrene og posisjonen din i store tall, til å lese opp eller sende (eieren 2026-12-23).
// Alt ligger i appen og virker uten nett (posisjonen kommer fra telefonens GPS). Posisjonen lagres ikke
// og sendes bare når du selv trykker på «Send posisjonen».
import { esc } from "./felles.js";
import { ikon } from "./ikoner.js";

const $ = (sel) => document.querySelector(sel);

/** Nødnumrene: 110, 112 og 113, og Kystradio (120) for nød på sjøen. */
export const NØDNUMRE = [
	{ nummer: "113", navn: "Ambulanse", når: "Skade eller akutt sykdom" },
	{ nummer: "112", navn: "Politi", når: "Noen er savnet eller i fare" },
	{ nummer: "110", navn: "Brann", når: "Brann, ulykke eller drukning" },
	{ nummer: "120", navn: "Kystradio", når: "Nød på sjøen" },
];
const DESIMALER = 5;

/** Posisjonen slik den leses opp: { nord: "59,28200", øst: "5,30700" }. */
export const posisjonTall = ({ lat, lng }) => ({ nord: lat.toFixed(DESIMALER).replace(".", ","), øst: lng.toFixed(DESIMALER).replace(".", ",") });

const klokka = (tid) => new Date(tid).toLocaleTimeString("nb", { hour: "2-digit", minute: "2-digit" });

/** Meldingen som sendes: posisjonen med punktum (så den kan limes inn i et kart), usikkerhet, klokkeslett og lenke. */
export function nødmelding({ lat, lng, nøyaktighet, tid }) {
	const p = `${lat.toFixed(DESIMALER)}, ${lng.toFixed(DESIMALER)}`;
	return `Jeg er her: ${p} (± ${Math.round(nøyaktighet)} m, kl. ${klokka(tid)}). https://www.google.com/maps?q=${p.replace(" ", "")}`;
}

/** Posisjonsdelen av vinduet; `p` er null til posisjonen er funnet, og `feil` er grunnen når den ikke er det. */
export function posisjonHtml(p, feil = "") {
	if (!p) return `<p class="nod-leter">${esc(feil || "Leter etter posisjonen din …")}</p>`;
	const { nord, øst } = posisjonTall(p);
	return `<p class="nod-tall"><span>Nord <b>${nord}</b></span><span>Øst <b>${øst}</b></span></p>
		<p class="muted">Usikkerhet ca. ${Math.round(p.nøyaktighet)} m. Målt kl. ${klokka(p.tid)}. Tallene er grader med desimaler.</p>
		<button type="button" class="nod-send" data-nod-send>${ikon("del")} Send posisjonen</button>`;
}

/** Kobler alle knapper med `data-nodhjelp` til vinduet. */
export function kobleNødhjelp({ toast }) {
	const vindu = $("#nodhjelp");
	let vaktId = null;
	let siste = null;

	const vis = (feil) => ($("#nod-posisjon").innerHTML = posisjonHtml(siste, feil));

	function åpne() {
		siste = null;
		$("#nod-numre").innerHTML = NØDNUMRE.map((n) => `<li><a href="tel:${n.nummer}"><b>${n.nummer}</b><span>${n.navn}<small>${n.når}</small></span></a></li>`).join("");
		vis("geolocation" in navigator ? "" : "Nettleseren støtter ikke posisjon.");
		vindu.showModal();
		// Posisjonen blir ofte mer nøyaktig etter noen sekunder, så den følges mens vinduet er åpent
		vaktId = navigator.geolocation?.watchPosition(
			({ coords, timestamp }) => {
				siste = { lat: coords.latitude, lng: coords.longitude, nøyaktighet: coords.accuracy, tid: timestamp };
				vis();
			},
			(err) => vis(err.code === err.PERMISSION_DENIED ? "Du har ikke gitt appen tilgang til posisjon. Beskriv stedet med ord." : "Fant ikke posisjonen din ennå. Gå ut i åpent terreng hvis du kan."),
			{ enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
		);
	}

	/** Åpner telefonens delemeny; uten den kopieres teksten. */
	async function send() {
		if (!siste) return;
		const tekst = nødmelding(siste);
		if (navigator.share) return navigator.share({ text: tekst }).catch(() => {});
		try {
			await navigator.clipboard.writeText(tekst);
			// Toasten ligger bak vinduet, så svaret står på knappen
			$("[data-nod-send]").textContent = "Kopiert – lim inn i en melding";
		} catch {
			toast("Fikk ikke kopiert posisjonen. Les den opp i stedet.");
		}
	}

	vindu.addEventListener("close", () => {
		if (vaktId !== null) navigator.geolocation?.clearWatch(vaktId);
		vaktId = null;
	});
	document.addEventListener("click", (e) => {
		if (e.target.closest("[data-nodhjelp]")) return åpne();
		if (e.target.closest("[data-nod-send]")) return send();
		if (e.target === vindu || e.target.closest("[data-nod-lukk]")) vindu.close();
	});
}
