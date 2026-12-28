// Turene i kartet: turlista, Kartverkets ruter, turforslagene, dine egne turer og turene brukerne har
// delt. Tekstene og dataene ligger i turer.js, delingen i deling.js og «Lag egen tur» i egentur.js.
// Flyttet ut av app.js (gjennomgangen 2026-12-21), uten endring i hva som skjer.
import { query, run } from "/db.js";
import { erEier, hentFellesTurer, lagredeFellesTurer, meldTur, slettDeltTur, tell } from "/deling.js";
import { esc, visDato } from "/felles.js";
import { IMPORT_BOKS } from "/kommune.js";
import { gåturTilAdresse } from "/gatur.js";
import { merkEndret } from "/logg.js";
import { gangtidTekst } from "/rute.js";
import { punktnavn, stederITuren } from "/stedsnavn.js";
import { STEDSVÆR_FELT, visStedsvær } from "/stedsvaer.js";
import { åpneGrupper } from "/vannliste.js";
import { TUR_FARGE, TUR_KANT, forslagFakta, kommuneturLengde, kommuneturOppgitt, lastKommuneturer, lastTurer, lastTurforslag, punkterFor, ruteDeler, ruteNr, turInfoHtml, turKildeHtml, turlisteHtml, turNavn, turvalgHtml } from "/turer.js";

const $ = (sel) => document.querySelector(sel);

// ---------- Det som huskes på enheten ----------
/** Id-ene til egne turer du har sendt inn, så knappen ikke tilbys igjen (bare på denne enheten). */
const DELTE_TURER = "delteTurer";
const delteTurer = () => {
	try {
		return JSON.parse(localStorage.getItem(DELTE_TURER)) ?? [];
	} catch {
		return [];
	}
};
/** Egne turer som er delt med alle fra eierens enhet (godkjent med en gang), så de ikke sendes igjen. */
const EIER_DELTE_TURER = "eierDelteTurer";
const eierDelteTurer = () => {
	try {
		return JSON.parse(localStorage.getItem(EIER_DELTE_TURER)) ?? [];
	} catch {
		return [];
	}
};
/** Turer eieren har slettet hos seg, som skal fjernes for alle når det er nett: [{ navn, linje }]. */
const EIER_SLETTEDE_TURER = "eierSlettedeTurer";
const eierSlettedeTurer = () => {
	try {
		return JSON.parse(localStorage.getItem(EIER_SLETTEDE_TURER)) ?? [];
	} catch {
		return [];
	}
};
const TUR_BREDDE = 5;
/** Etiketten på starten av en av kommunens turer (starten er appens valg, se åpneKommunetur). */
const START_NAVN = "Start";
/** Korte turer zoomes ikke lenger inn enn dette (Kartverkets kart blir uskarpt over zoom 17). */
const TUR_MAKS_ZOOM = 16;
/**
 * Zoomsteg når en hel tur skal synes. Leaflet runder ellers ned til et helt zoomnivå, og turen kunne
 * bli bare halvparten så stor som det var plass til («zoomes det veldig langt ut», eieren 2026-12-26).
 */
const HEL_TUR_ZOOMSTEG = 0.1;
/** Infoboksen for en tur er lav på mobil, så turen synes over den (se .sheet-tur i style.css). */
export const SHEET_TUR = "sheet-tur";
/** Hovedknappen for en tur: følger deg i kartet mens du går (folgmeg.js). */
const FØLG_KNAPP = `<button type="button" data-folg-tur>Følg meg på turen</button>`;

/** Kjører `flytt` mens kartet kan stoppe mellom to hele zoomnivåer. Ellers zoomer kartet i hele steg. */
function medFinZoom(map, flytt) {
	const steg = map.options.zoomSnap;
	map.options.zoomSnap = HEL_TUR_ZOOMSTEG;
	try {
		flytt();
	} finally {
		map.options.zoomSnap = steg;
	}
}

/** Flytter kartet så hele `grense` (L.LatLngBounds) fyller plassen innenfor `luft` (Leaflets padding-valg). */
export function visHeleTuren(map, grense, luft) {
	medFinZoom(map, () => map.flyToBounds(grense, { ...luft, maxZoom: TUR_MAKS_ZOOM, duration: 0.6 }));
}

// ---------- Stedsnavn ved punktene ----------

/**
 * Stedsnavnene punktene i en egen tur er oppkalt etter («sør for Strigvatnet»), som etiketter der
 * stedene ligger. Kartet viser ikke alle navnene selv (eieren 2026-12-21). Hvert navn vises én gang.
 */
export function stedEtiketter(punkter) {
	// Et punkt med navnet ditt får etiketten på selve punktet
	const steder = new Map(punkter.filter((p) => p.sted || p.egetNavn).map((p) => (p.egetNavn ? [p.navn, p] : [p.sted.navn, p.sted])));
	return [...steder.values()].map((s) =>
		L.marker([s.lat, s.lng], { icon: L.divIcon({ className: s.egetNavn ? "sted-etikett ved-punkt" : "sted-etikett", html: `<span>${esc(s.navn)}</span>`, iconSize: [0, 0] }), interactive: false, keyboard: false, zIndexOffset: 2900 }),
	);
}

// ---------- Turene i kartet ----------

/**
 * Lager turene i kartet `map`. Kartet viser ingen turer før du velger en i turlista (eieren
 * 2026-12-21); da tegnes bare den. Resten av appen gir med det turene trenger derfra:
 * - `toast(tekst)` viser en kort melding
 * - `tømInfoboks()` lukker vann, topp og paneler før en tur åpnes
 * - `lukkAlt()` lukker alt, og `åpneTurliste()` åpner turlista
 * - `nyTur()` starter «Lag egen tur», og `endreTur(id)` åpner en lagret tur der
 * - `lastEgneSteder()` leser stedene du har gitt navn på nytt
 * - `kjenteSteder()` gir vannene og toppene, til navn på punkter når Kartverket ikke svarer
 * @param {{ map: L.Map, toast: (tekst: string) => void, tømInfoboks: () => void, lukkAlt: () => void, åpneTurliste: () => void, nyTur: () => void, endreTur: (id: number) => void, lastEgneSteder: () => Promise<void>, kjenteSteder: () => Promise<object[]> }} valg
 */
export function lagTurkart({ map, toast, tømInfoboks, lukkAlt, åpneTurliste, nyTur, endreTur, lastEgneSteder, kjenteSteder }) {
	let turData = null;
	let turforslag = null;
	let kommuneturer = null;
	let turLag = null;
	/** Linjene ([lng, lat]) til turen som er tegnet, til «Følg meg på turen». */
	let tegnedeLinjer = [];
	/** Den åpne turen: { del, nr } for en rute fra Kartverket, { egen: id } for din egen, { forslag: id }, eller null. */
	let valgtTur = null;
	/** Radene i egne_turer, med `punkter` og `linje` lest fra JSON. */
	let egneTurer = [];
	/** Godkjente turer fra brukerne (deling.js); uten nett er det kopien fra forrige gang. */
	let fellesTurer = [];
	let fellesTurerLest = false;

	/**
	 * Tegner linjene ([lng, lat]) til den valgte turen; uten linjer er kartet fritt for turer. Med
	 * `punkter` (en egen tur) vises også stedsnavnene punktene er oppkalt etter.
	 */
	function tegnTur(linjer, punkter = []) {
		turLag?.remove();
		turLag = null;
		tegnedeLinjer = linjer ?? [];
		if (!linjer?.length) return;
		const ll = linjer.map((l) => l.map(([lng, lat]) => [lat, lng]));
		// Alle kantene først, så fargen: ellers dekker kanten til neste bit enden av forrige (stiplet)
		turLag = L.layerGroup([
			...ll.map((l) => L.polyline(l, { color: TUR_KANT, weight: TUR_BREDDE + 4, opacity: 0.9, interactive: false })),
			...ll.map((l) => L.polyline(l, { color: TUR_FARGE, weight: TUR_BREDDE, interactive: false })),
			...stedEtiketter(punkter),
		]).addTo(map);
	}

	/** Tar bort turen fra kartet når den ikke lenger er åpen. */
	function avvelgTur() {
		$("#sheet").classList.remove(SHEET_TUR);
		if (valgtTur === null) return;
		valgtTur = null;
		tegnTur(null);
	}

	async function lastEgneTurer() {
		const rader = await query("SELECT * FROM egne_turer ORDER BY navn COLLATE NOCASE").catch(() => []);
		egneTurer = rader.map((r) => ({ ...r, punkter: JSON.parse(r.punkter), linje: JSON.parse(r.linje) }));
		await lastEgneSteder();
	}

	/** Posisjonen lista er sortert etter («Nærmest meg»), eller null når turene står etter slag. */
	let nær = null;
	/** Valget over lista (id fra TURVALG i turer.js), eller null når alle lengder vises. */
	let valg = null;
	/** Sann når brukeren har trykket «Vis alle» i lista etter avstand. */
	let visAlle = false;
	function tegnListe() {
		const turer = [turData, egneTurer, turforslag, andresTurer(), kommuneturer];
		// Den siste egne turen kan være slettet mens «Mine» var valgt
		if (valg === "mine" && !egneTurer.length) valg = null;
		const knapper = turvalgHtml(...turer, valg);
		$("#turliste-lengde").innerHTML = knapper;
		$("#turliste-filter").hidden = !knapper;
		// Søk og valg gjelder ikke når feltene er skjult: da kunne ikke brukeren fjerne dem
		const filter = knapper ? { søk: $("#turliste-søk").value, valg } : {};
		$("#turliste-content").innerHTML = turlisteHtml(...turer, { ...filter, nær, visAlle, åpne: åpneGrupper($("#turliste-content")) });
	}
	$("#turliste-søk").addEventListener("input", tegnListe);

	/**
	 * Fyller turlista: dine egne turer, turforslagene, kommunens turer, brukernes turer og Kartverkets
	 * navngitte ruter. `fra` ({ lng, lat }) sorterer etter avstand, null grupperer; uten `fra` er det som sist.
	 */
	async function visTurliste(fra = nær) {
		nær = fra;
		turData ??= await lastTurer();
		turforslag ??= await lastTurforslag();
		kommuneturer ??= await lastKommuneturer();
		await lastEgneTurer();
		// Første gang vises kopien på enheten med en gang, så lista er hel også uten nett
		if (!fellesTurerLest) fellesTurer = await lagredeFellesTurer();
		fellesTurerLest = true;
		tegnListe();
		// Turene fra brukerne kommer fra nettet; lista tegnes på nytt når de er hentet
		const nye = await hentFellesTurer();
		if (JSON.stringify(nye) === JSON.stringify(fellesTurer)) return;
		fellesTurer = nye;
		tegnListe();
	}

	/**
	 * Delte turer som starter i den valgte kommunen (serveren har turene for alle kommunene), uten dem
	 * du har på enheten selv (samme navn og linje), så de ikke står to ganger.
	 */
	function andresTurer() {
		const egne = new Set(egneTurer.map((t) => `${t.navn}|${t.linje.length}`));
		const iKommunen = ([lng, lat]) => lng >= IMPORT_BOKS.vest && lng <= IMPORT_BOKS.øst && lat >= IMPORT_BOKS.sør && lat <= IMPORT_BOKS.nord;
		return fellesTurer.filter((t) => iKommunen(t.linje[0]) && !egne.has(`${t.navn}|${t.linje.length}`));
	}

	/**
	 * På eierens enhet deles alle egne turer med alle (eieren 2026-12-21: «turer som jeg lager … tas med
	 * for alle»). Kjøres ved oppstart og når en tur lagres; turer som er delt, sendes ikke igjen.
	 */
	async function delEiersTurer() {
		if (!erEier() || !navigator.onLine) return;
		// Slettede først, så en rettet tur med samme navn ikke blir stående to ganger
		for (const t of eierSlettedeTurer()) {
			if (!(await slettDeltTur(t))) return;
			localStorage.setItem(EIER_SLETTEDE_TURER, JSON.stringify(eierSlettedeTurer().filter((x) => JSON.stringify(x) !== JSON.stringify(t))));
		}
		await lastEgneTurer();
		const delte = new Set(eierDelteTurer());
		for (const t of egneTurer.filter((x) => !delte.has(x.id))) {
			const svar = await meldTur(t);
			if (svar.status !== "godkjent") return;
			delte.add(t.id);
			localStorage.setItem(EIER_DELTE_TURER, JSON.stringify([...delte]));
		}
	}

	/**
	 * Flytter kartets yttergrense sørover så en tur nær sørkanten av kommunen kan stå over infoboksen
	 * på mobil. Ellers skyver grensa kartet tilbake, og sørenden blir liggende bak boksen.
	 */
	function utvidSørover(grense, { paddingTopLeft, paddingBottomRight }) {
		const ytre = map.options.maxBounds;
		if (!ytre) return;
		const luft = L.point(paddingTopLeft).add(paddingBottomRight);
		// Helt zoomnivå (rundet ned) gir litt mer plass enn turen trenger, aldri mindre
		const zoom = Math.min(map.getBoundsZoom(grense, false, luft), TUR_MAKS_ZOOM);
		// Hele kartets høyde under turen er nok uansett hvor i utsnittet den havner
		const sør = map.unproject(map.project(grense.getSouthWest(), zoom).add([0, map.getSize().y]), zoom);
		map.setMaxBounds(L.latLngBounds(ytre).extend([sør.lat, grense.getWest()]));
	}

	/** Viser infoboksen for en tur (lav på mobil) og flytter kartet så hele turen synes over eller ved siden av den. */
	function visTurArk(html, punkter) {
		$("#sheet-content").innerHTML = html;
		// Været gjelder midt på turen; varselet er uansett for et område på om lag en kilometer
		const [lng, lat] = punkter[Math.floor(punkter.length / 2)];
		visStedsvær($("#sheet-content"), { lat, lng }, "midten av turen");
		const sheet = $("#sheet");
		sheet.classList.add(SHEET_TUR);
		sheet.hidden = false;
		sheet.scrollTop = 0;
		const bred = matchMedia("(min-width: 720px)").matches;
		// Kartet bak infoboksen og menyen nederst (menyen ligger også over kartet). offsetTop, for
		// infoboksen glir opp med transform når den åpnes.
		const under = $("#map").getBoundingClientRect().bottom - sheet.offsetTop;
		const grense = L.latLngBounds(punkter.map(([lng, lat]) => [lat, lng]));
		// Infoboksen ligger til venstre på bred skjerm og nederst på mobil
		const luft = bred ? { paddingTopLeft: [460, 60], paddingBottomRight: [60, 60] } : { paddingTopLeft: [30, 70], paddingBottomRight: [30, under + 20] };
		if (!bred) utvidSørover(grense, luft);
		visHeleTuren(map, grense, luft);
	}

	/** Åpner ruta som stibit nr. `i` hører til (ruta `nr` når den er valgt i lista) fra Kartverket. */
	function åpneTur(i, nr = -1) {
		const n = ruteNr(turData, i, nr);
		tømInfoboks();
		valgtTur = { del: i, nr: n };
		tell("tur", `${i}-${n}`);
		tegnTur(ruteDeler(turData, i, n).map((d) => turData.deler[d].linje));
		const punkter = punkterFor(turData, i, n);
		const midt = punkter[Math.floor(punkter.length / 2)];
		const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${midt[1]}&lon=${midt[0]}`;
		// Ruta står i adressen når stibiten også hører til en annen rute
		const egenRute = n >= 0 && n !== ruteNr(turData, i);
		const til3d = `/3d.html?tur=${i}${egenRute ? `&amp;rute=${n}` : ""}`;
		visTurArk(
			`<h2><span class="prikk-tur"></span>${esc(turNavn(turData, i, n))}</h2>
			${turInfoHtml(turData, i, n)}
			<div class="actions">
				${FØLG_KNAPP}
				<a href="${til3d}&amp;fly=1" class="secondary" data-se-3d>Fly turen i 3D</a>
				<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
				<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
			</div>
			${STEDSVÆR_FELT}
			${turKildeHtml(turData, norgeskart)}`,
			punkter,
		);
		history.replaceState(null, "", `#tur-${i}${egenRute ? `-${n}` : ""}`);
	}

	/**
	 * Fyller inn stedene turen går innom (data-tur-steder) når infoboksen er tegnet. Punkter som ble lagret
	 * uten navn («Punkt 2»), slås opp; finnes det ikke navn, står det ingenting (stederITuren).
	 */
	async function visSteder(punkter) {
		const felt = $("#sheet-content [data-tur-steder]");
		const vis = (navn) => {
			const steder = stederITuren(navn);
			felt.textContent = steder && `${steder}.`;
		};
		vis(punkter.map((p) => p.navn));
		vis(await punktnavn(punkter, kjenteSteder));
	}

	/** Åpner en egen tur (egne_turer): navnet, lengden og 3D. */
	function åpneEgenTur(id) {
		const t = egneTurer.find((x) => x.id === id);
		if (!t) return;
		tømInfoboks();
		valgtTur = { egen: id };
		tegnTur([t.linje], t.punkter);
		const til3d = `/3d.html?gatur=${encodeURIComponent(gåturTilAdresse(t.punkter))}&amp;navn=${encodeURIComponent(t.navn)}`;
		const km = t.km.toLocaleString("nb", { maximumFractionDigits: 1 });
		visTurArk(
			`<h2><span class="prikk-tur prikk-egen"></span>${esc(t.navn)}</h2>
			<p class="tur-fakta">Ca. ${km} km · ${gangtidTekst(t.km)}</p>
			<p class="muted">Din egen tur${erEier() ? "" : ", lagret bare på denne enheten"}. <span data-tur-steder></span></p>
			<div class="actions">
				${FØLG_KNAPP}
				<a href="${til3d}&amp;fly=1" class="secondary" data-se-3d>Fly turen i 3D</a>
				<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
				<button type="button" class="secondary" data-endre-egen-tur="${t.id}">Forleng eller endre turen</button>
				<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
			</div>
			${STEDSVÆR_FELT}
			${
				erEier()
					? `<p class="muted">${eierDelteTurer().includes(t.id) ? "Turen er delt med alle og står i turlista hos andre under «Meldt av brukere»." : "Turen deles med alle når du har nett."} Du er appens eier, så den trenger ikke godkjenning. Sletter du turen, forsvinner den for andre også.</p>`
					: delteTurer().includes(t.id)
					? `<p class="muted">Du har sendt turen til godkjenning. Den vises under «Meldt av brukere» i turlista når appens eier har godkjent den.</p>`
					: `<p class="muted del-tur-tekst">Er turen fin for andre? Du kan dele den med alle. Navnet, punktene og linja sendes; ikke start turen hjemme hos deg. Appens eier godkjenner før den vises. <button type="button" class="lenke-knapp" data-del-egen-tur="${t.id}">Del turen med alle</button></p>`
			}
			<p class="muted">Gangveien er regnet ut fra Kartverkets kart; et forslag, ikke en merket rute. <button type="button" class="lenke-knapp" data-slett-egen-tur="${t.id}">Slett turen</button></p>`,
			t.linje,
		);
		visSteder(t.punkter);
		history.replaceState(null, "", `#egentur-${id}`);
	}

	/** Åpner et turforslag: kjent tur der appen har regnet gangveien gjennom stedene (turforslag.json). */
	function åpneForslag(id) {
		const t = turforslag?.turer.find((x) => x.id === id);
		if (!t) return åpneKommunetur(id);
		tømInfoboks();
		valgtTur = { forslag: id };
		tegnTur([t.linje], t.punkter);
		// 3D viser traseen som står i forslaget, ikke en ny utregning fra start og mål
		const til3d = `/3d.html?forslag=${encodeURIComponent(t.id)}`;
		const kilde = t.kilde.lenke ? `<a href="${esc(t.kilde.lenke)}" target="_blank" rel="noopener">${esc(t.kilde.navn)}</a>` : esc(t.kilde.navn);
		visTurArk(
			`<h2><span class="prikk-tur prikk-forslag"></span>${esc(t.navn)}</h2>
			<p class="tur-fakta">${forslagFakta(t)} · ${gangtidTekst(t.km)}</p>
			<p>${esc(t.beskrivelse)}</p>
			<div class="actions">
				${FØLG_KNAPP}
				<a href="${til3d}&amp;fly=1" class="secondary" data-se-3d>Fly turen i 3D</a>
				<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
				<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
			</div>
			${STEDSVÆR_FELT}
			<details class="tur-mer">
				<summary>Om traseen og kilden</summary>
				<p class="muted">Turen er fra ${kilde}. Sporet derfra brukes ikke. Appen har funnet ${t.punkter.map((p) => esc(p.navn)).join(" → ")} i Kartverkets kart og stedsnavn og lagt turen langs stiene og veiene i kartet mellom dem. Der kartet ikke har sti, går linja over terrenget. Traseen kan avvike fra den kjente turen. Høydeforskjeller er ikke med.</p>
			</details>`,
			t.linje,
		);
		history.replaceState(null, "", `#forslag-${id}`);
	}

	/**
	 * Åpner en av kommunens turer (kommuneturer.json): traseen er lest ut av kommunens turkart, og
	 * starten er P-merket der. Adressen er den samme som for turforslag (#forslag-<id>).
	 */
	function åpneKommunetur(id) {
		const t = kommuneturer?.turer.find((x) => x.id === id);
		if (!t) return;
		const gruppe = kommuneturer.grupper.find((g) => g.id === t.gruppe);
		const [startLng, startLat] = t.linje[0];
		const [målLng, målLat] = t.linje.at(-1);
		// En rundtur ender der den starter; da står bare starten i kartet
		const merker = [{ navn: START_NAVN, egetNavn: true, lng: startLng, lat: startLat }, ...(t.rundtur ? [] : [{ navn: t.mål, egetNavn: true, lng: målLng, lat: målLat }])];
		tømInfoboks();
		valgtTur = { forslag: id };
		tegnTur([t.linje], merker);
		const til3d = `/3d.html?forslag=${encodeURIComponent(t.id)}`;
		const kilde = esc(kommuneturer.kilde.navn);
		visTurArk(
			`<h2><span class="prikk-tur prikk-kommune"></span>${esc(t.navn)}</h2>
			<p class="tur-fakta">${kommuneturLengde(t)} · ${gangtidTekst(t.km)}</p>
			<p>${kommuneturOppgitt(t)}</p>
			<div class="actions">
				${FØLG_KNAPP}
				<a href="${esc(gruppe.lenke)}" class="secondary" target="_blank" rel="noopener">Kommunens beskrivelse</a>
				<a href="${til3d}&amp;fly=1" class="secondary" data-se-3d>Fly turen i 3D</a>
				<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
				<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
			</div>
			${STEDSVÆR_FELT}
			<details class="tur-mer">
				<summary>Om traseen og kilden</summary>
				<p class="muted">Turen er fra ${kilde}s side «Turar og kart» (${esc(gruppe.navn)}), der du finner tilkomst, parkering og beskrivelse. Appen har lest stien ut av <a href="${esc(kommuneturer.kilde.kart)}" target="_blank" rel="noopener">kommunens turkart</a> (hentet ${visDato(kommuneturer.hentet)}) og valgt starten selv: P-merket i turkartet som gir en tur så lang som kommunen oppgir. Starten og traseen er derfor omtrentlige og kan avvike fra kommunens tur. Gangtiden er appens anslag uten høydeforskjeller.</p>
			</details>`,
			t.linje,
		);
		history.replaceState(null, "", `#forslag-${id}`);
	}

	/** Åpner en tur som brukerne har meldt inn og eieren godkjent (deling.js). */
	function åpneFellesTur(id) {
		const t = fellesTurer.find((x) => x.id === id);
		if (!t) return;
		tømInfoboks();
		valgtTur = { felles: id };
		tell("tur", `f${id}`);
		tegnTur([t.linje], t.punkter);
		const til3d = `/3d.html?gatur=${encodeURIComponent(gåturTilAdresse(t.punkter))}&amp;navn=${encodeURIComponent(t.navn)}`;
		const km = t.km.toLocaleString("nb", { maximumFractionDigits: 1 });
		visTurArk(
			`<h2><span class="prikk-tur prikk-felles"></span>${esc(t.navn)}</h2>
			<p class="tur-fakta">Ca. ${km} km · ${gangtidTekst(t.km)}</p>
			<div class="badge badge-meldt">Meldt av en bruker – ikke en merket sti fra Kartverket</div>
			<p class="muted" data-tur-steder></p>
			<div class="actions">
				${FØLG_KNAPP}
				<a href="${til3d}&amp;fly=1" class="secondary" data-se-3d>Fly turen i 3D</a>
				<a href="${til3d}" class="secondary" data-se-3d>Se i 3D</a>
				<button type="button" class="secondary" data-vis-turliste>Alle turer</button>
			</div>
			${STEDSVÆR_FELT}
			<p class="muted">Laget i appen av en bruker og godkjent av appens eier ${esc(visDato(t.dato))}. Gangveien er regnet ut fra Kartverkets kart; sjekk terrenget selv.</p>`,
			t.linje,
		);
		visSteder(t.punkter);
		history.replaceState(null, "", `#fellestur-${id}`);
	}

	/** Sender en egen tur til godkjenning (to trykk: først forklaring, så sending). */
	async function delEgenTur(knapp) {
		const t = egneTurer.find((x) => x.id === Number(knapp.dataset.delEgenTur));
		if (!t) return;
		if (!knapp.dataset.bekreft) {
			knapp.dataset.bekreft = "1";
			knapp.textContent = "Trykk igjen for å sende";
			return;
		}
		knapp.disabled = true;
		knapp.textContent = "Sender …";
		const svar = await meldTur(t);
		toast(svar.melding);
		if (!svar.ok) {
			knapp.disabled = false;
			delete knapp.dataset.bekreft;
			knapp.textContent = "Del turen med alle";
			return;
		}
		localStorage.setItem(DELTE_TURER, JSON.stringify([...delteTurer(), t.id]));
		knapp.closest("p").textContent = "Du har sendt turen til godkjenning. Den vises under «Meldt av brukere» i turlista når appens eier har godkjent den.";
	}

	/**
	 * Lagrer en gåtur som en egen tur og åpner den. `endret` er id-en når turen ble åpnet med «Forleng
	 * eller endre turen» (da lagres den over den gamle), ellers null. `etterSkriving` kjøres når turen
	 * ligger i databasen (gåturen fjernes fra kartet).
	 * @param {{ navn: string, punkter: object[], linje: number[][], km: number }} tur
	 */
	async function lagre({ navn, punkter, linje, km }, endret, etterSkriving) {
		const verdier = [navn, JSON.stringify(punkter), JSON.stringify(linje), km];
		if (endret !== null) await run("UPDATE egne_turer SET navn = ?, punkter = ?, linje = ?, km = ? WHERE id = ?", [...verdier, endret]);
		else await run("INSERT INTO egne_turer (navn, punkter, linje, km) VALUES (?, ?, ?, ?)", verdier);
		await merkEndret();
		etterSkriving();
		await lastEgneTurer();
		toast(endret !== null ? "Endringene i turen er lagret." : "Turen er lagret i Turer.");
		await delEiersTurer();
		const ny = egneTurer.find((t) => t.id === endret) ?? egneTurer.reduce((a, b) => (b.id > a.id ? b : a));
		åpneEgenTur(ny.id);
	}

	/** Åpner ruta fra adressen (#tur-3 eller #tur-3-1); henter turene først. */
	async function åpneTurFraAdresse(i, nr) {
		turData ??= await lastTurer();
		if (turData?.deler[i]) åpneTur(i, nr);
	}

	/** Åpner turforslaget eller kommunens tur fra adressen (#forslag-…); henter begge listene først. */
	async function åpneForslagFraAdresse(id) {
		turforslag ??= await lastTurforslag();
		kommuneturer ??= await lastKommuneturer();
		åpneForslag(id);
	}

	/** Åpner din egen tur fra adressen (#egentur-…), f.eks. når nettleserens tilbakeknapp går hit fra 3D. */
	async function åpneEgenTurFraAdresse(id) {
		await lastEgneTurer();
		åpneEgenTur(id);
	}

	/** Åpner turen fra en bruker fra adressen (#fellestur-…): kopien på enheten, eller fra nettet når den mangler der. */
	async function åpneFellesTurFraAdresse(id) {
		fellesTurer = await lagredeFellesTurer();
		if (!fellesTurer.some((t) => t.id === id)) fellesTurer = await hentFellesTurer();
		åpneFellesTur(id);
	}

	/** Kartverkets merkede turstier som linjer, til gangveien i «Lag egen tur»; null uten turdata. */
	async function stier() {
		return (turData ??= await lastTurer())?.deler.map((d) => d.linje) ?? null;
	}

	document.addEventListener("click", async (e) => {
		if (e.target.closest("[data-vis-turliste]")) return åpneTurliste();
		if (e.target.closest("[data-vis-alle-turer]")) {
			visAlle = true;
			return tegnListe();
		}
		const lengde = e.target.closest("[data-turvalg]");
		if (lengde) {
			valg = lengde.dataset.turvalg === valg ? null : lengde.dataset.turvalg;
			return tegnListe();
		}
		const rute = e.target.closest("[data-tur-rute]");
		if (rute) return åpneTur(Number(rute.dataset.turDel ?? valgtTur?.del), Number(rute.dataset.turRute));
		const egen = e.target.closest("[data-egen-tur]");
		if (egen) return åpneEgenTur(Number(egen.dataset.egenTur));
		const forslag = e.target.closest("[data-forslag]");
		if (forslag) return åpneForslag(forslag.dataset.forslag);
		const felles = e.target.closest("[data-felles-tur]");
		if (felles) return åpneFellesTur(Number(felles.dataset.fellesTur));
		const del = e.target.closest("[data-del-egen-tur]");
		if (del) return delEgenTur(del);
		if (e.target.closest("[data-ny-tur]")) {
			return nyTur();
		}
		const endre = e.target.closest("[data-endre-egen-tur]");
		if (endre) return endreTur(Number(endre.dataset.endreEgenTur));
		const slett = e.target.closest("[data-slett-egen-tur]");
		if (!slett) return;
		// To trykk, så turen ikke slettes ved et uhell
		if (!slett.dataset.bekreft) {
			slett.dataset.bekreft = "1";
			slett.textContent = "Trykk igjen for å slette";
			return;
		}
		const id = Number(slett.dataset.slettEgenTur);
		const tur = egneTurer.find((x) => x.id === id);
		await run("DELETE FROM egne_turer WHERE id = ?", [id]);
		await merkEndret();
		lukkAlt();
		// På eierens enhet er turen delt med alle: fjern den der også (med en gang, eller når nettet er tilbake)
		const delt = erEier() && tur && eierDelteTurer().includes(id);
		if (delt) {
			localStorage.setItem(EIER_SLETTEDE_TURER, JSON.stringify([...eierSlettedeTurer(), { navn: tur.navn, linje: tur.linje }]));
			localStorage.setItem(EIER_DELTE_TURER, JSON.stringify(eierDelteTurer().filter((x) => x !== id)));
			await delEiersTurer();
		}
		toast(!delt ? "Turen er slettet." : eierSlettedeTurer().length ? "Turen er slettet. Den fjernes for andre når du har nett." : "Turen er slettet, også for andre.");
	});

	return {
		avvelg: avvelgTur,
		visListe: visTurliste,
		åpneTurFraAdresse,
		åpneForslagFraAdresse,
		åpneEgenTurFraAdresse,
		åpneFellesTurFraAdresse,
		delEiersTurer,
		lagre,
		stier,
		/** Turen som er åpen, med navnet fra infoboksen og linjene som er tegnet. */
		åpen: () => ({ navn: $("#sheet-content h2")?.textContent ?? "", linjer: tegnedeLinjer }),
		/** Den lagrede turen med id-en (slik den sist ble lest), eller undefined. */
		egen: (id) => egneTurer.find((t) => t.id === id),
	};
}
