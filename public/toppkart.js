// Toppene i kartet og topptellingen: markørene, infoboksen for en topp, «Jeg har vært her» og felles
// toppliste. Dataene og tekstene ligger i topper.js. Flyttet ut av app.js (gjennomgangen 2026-12-21),
// uten endring i hva som skjer.
import { query, run } from "/db.js";
import { oppdaterToppliste, topplisteMeg } from "/deling.js";
import { esc } from "/felles.js";
import { merkEndret, visMinLogg } from "/logg.js";
import { TOPP_MIN_ZOOM, besøkteTopper, lagreVisTopper, lastTopper, toppInfoHtml, toppTekst, visTopperValgt } from "/topper.js";

const $ = (sel, rot = document) => rot.querySelector(sel);

/** Minste zoom kartet flyr til når en topp åpnes. */
const TOPP_ZOOM = 14;

/**
 * Lager toppene i kartet `map`. Resten av appen gir med det toppene trenger derfra:
 * - `toast(tekst)` viser en kort melding
 * - `klargjørInfoboks()` lukker vann, tur og paneler før en topp åpnes
 * - `påTrykk(topp)` gir true når trykket på en topp ble brukt til noe annet (et punkt i «Lag egen tur»)
 * - `påValgEndret()` tegner tegnforklaringen og turlistas valg på nytt
 * - `turerTil(topp)` gir turene appen har til toppen ([{ id, navn }], se turerTilTopper i toppliste.js)
 * - `åpneTur(id)` åpner en av dem (turforslag eller kommunens tur)
 * @param {{ map: L.Map, toast: (tekst: string) => void, klargjørInfoboks: () => void, påTrykk: (topp: object) => boolean, påValgEndret: () => void, turerTil: (topp: object) => Promise<object[]>, åpneTur: (id: string) => void }} valg
 */
export function lagToppkart({ map, toast, klargjørInfoboks, påTrykk, påValgEndret, turerTil, åpneTur }) {
	let visTopper = visTopperValgt();
	let topper = [];
	let toppLag = null;
	/** Besøkene dine (tabellen toppbesok), per topp. */
	let toppbesøk = new Map();
	let åpenTopp = null;

	/** Alle toppene; hentes første gang de trengs. Tom liste uten nett første gang. */
	async function alle() {
		if (!topper.length) topper = (await lastTopper())?.topper ?? [];
		return topper;
	}

	async function lastBesøk() {
		const rader = await query("SELECT * FROM toppbesok ORDER BY dato DESC, id DESC").catch(() => []);
		toppbesøk = new Map();
		for (const r of rader) toppbesøk.set(r.topp_id, [...(toppbesøk.get(r.topp_id) ?? []), r]);
	}

	const toppIkon = (t) =>
		L.divIcon({ className: `topp-marker${toppbesøk.has(t.id) ? " besokt" : ""}${åpenTopp?.id === t.id ? " selected" : ""}`, html: "<span></span>", iconSize: [18, 16], iconAnchor: [9, 12] });

	/** Toppene i kartet når tillegget er på; de du har vært på, er gull. */
	async function tegn() {
		toppLag?.remove();
		toppLag = null;
		if (!visTopper) return;
		await alle();
		if (!topper.length) return toast("Toppene hentes fra nettet. Prøv igjen når du har dekning.");
		toppLag = L.layerGroup(
			topper.map((t) =>
				L.marker([t.lat, t.lng], { icon: toppIkon(t), title: toppTekst(t), keyboard: true, zIndexOffset: -800 }).on("click", (e) => {
					L.DomEvent.stopPropagation(e);
					if (påTrykk(t)) return;
					åpne(t);
				}),
			),
		);
		etterZoom();
	}

	/** Toppene vises først når du zoomer inn (eller når en topp er åpen). */
	function etterZoom() {
		if (!toppLag) return;
		const vis = map.getZoom() >= TOPP_MIN_ZOOM || åpenTopp !== null;
		if (vis && !map.hasLayer(toppLag)) toppLag.addTo(map);
		if (!vis && map.hasLayer(toppLag)) toppLag.remove();
	}

	/** Slår tillegget på og husker valget (uten å tegne). */
	function slåPå() {
		visTopper = true;
		lagreVisTopper(true);
	}

	async function veksle() {
		visTopper = !visTopper;
		lagreVisTopper(visTopper);
		await tegn();
		påValgEndret();
		if (visTopper && map.getZoom() < TOPP_MIN_ZOOM) toast("Zoom inn for å se toppene.");
	}

	/** Åpner toppen med id-en (fra Min logg eller adressen); slår på tillegget om det er av. */
	async function åpneId(id) {
		const t = (await alle()).find((x) => x.id === id);
		if (!t) return toast("Fant ikke toppen. Den kan ha fått nytt navn hos Kartverket.");
		if (!visTopper) {
			slåPå();
			påValgEndret();
		}
		åpne(t);
	}

	/** Infoboksen for en topp: høyden, besøkene dine, «Jeg har vært her» og 3D. */
	function åpne(t) {
		klargjørInfoboks();
		åpenTopp = t;
		tegn();
		const norgeskart = `https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=15&lat=${t.lat}&lon=${t.lng}`;
		$("#sheet-content").innerHTML = `
			<h2><span class="prikk-topp${toppbesøk.has(t.id) ? " besokt" : ""}" aria-hidden="true"></span>${esc(t.navn)}</h2>
			<div class="topp-turer" hidden></div>
			${toppInfoHtml(t, toppbesøk.get(t.id) ?? [])}
			<div class="actions">
				<button type="button" data-toppbesok>✓ Jeg har vært her</button>
				<a href="/3d.html?topp=${esc(t.id)}&amp;fly=1" data-se-3d>Fly rundt i 3D</a>
				<a href="/3d.html?topp=${esc(t.id)}" class="secondary" data-se-3d>Se i 3D</a>
				<button type="button" class="secondary" data-tur-til-topp="${esc(t.id)}">Lag tur hit</button>
				<a href="${norgeskart}" target="_blank" rel="noopener" class="secondary">Norgeskart</a>
				<button type="button" class="secondary" data-vis-kilder aria-controls="kilder">© Kilder</button>
			</div>`;
		const sheet = $("#sheet");
		sheet.hidden = false;
		sheet.scrollTop = 0;
		const zoom = Math.max(map.getZoom(), TOPP_ZOOM);
		const bred = matchMedia("(min-width: 720px)").matches;
		const offset = bred ? L.point(-200, 0) : L.point(0, sheet.offsetHeight / 2);
		map.flyTo(map.unproject(map.project([t.lat, t.lng], zoom).add(offset), zoom), zoom, { duration: 0.6 });
		history.replaceState(null, "", `#topp-${t.id}`);
		visTurerTil(t);
	}

	/** Turene appen har til toppen, øverst i infoboksen; knappene åpner turen. */
	async function visTurerTil(t) {
		const turer = await turerTil(t).catch(() => []);
		const felt = $("#sheet-content .topp-turer");
		if (!turer.length || åpenTopp !== t || !felt) return;
		felt.innerHTML = `<h3>Tur hit</h3><div class="actions">${turer.map((tur) => `<button type="button" class="secondary" data-tur-til-toppen="${esc(tur.id)}">${esc(tur.navn)}</button>`).join("")}</div>`;
		felt.hidden = false;
	}

	/** Lukker toppen uten å røre resten av infoboksen (kalles når noe annet åpnes eller boksen lukkes). */
	function avvelg() {
		if (!åpenTopp) return;
		åpenTopp = null;
		tegn();
	}

	/** Skjemaet «Jeg har vært her»: dato (i dag) og et valgfritt notat. */
	function åpneBesøkSkjema(t) {
		const iDag = new Date().toLocaleDateString("sv");
		$("#skjema-innhold").innerHTML = `<form class="skjema" novalidate>
			<h2>Jeg har vært på ${esc(t.navn)}</h2>
			<label class="felt">Dato
				<input type="date" name="dato" value="${iDag}" max="${iDag}" required>
			</label>
			<label class="felt">Notat (valgfritt)
				<input name="notat" maxlength="200" placeholder="f.eks. Med hunden, fin utsikt">
			</label>
			<p class="skjema-feil" role="alert" hidden></p>
			<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">Lagre</button></div>
		</form>`;
		$("#skjema").showModal();
		const form = $("#skjema form");
		$("[data-avbryt]", form).addEventListener("click", () => $("#skjema").close());
		form.addEventListener("submit", async (e) => {
			e.preventDefault();
			if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dato.value)) {
				$(".skjema-feil", form).textContent = "Velg en dato.";
				$(".skjema-feil", form).hidden = false;
				return;
			}
			const første = !toppbesøk.has(t.id);
			await run("INSERT INTO toppbesok (topp_id, topp_navn, dato, notat) VALUES (?, ?, ?, ?)", [t.id, t.navn, form.dato.value, form.notat.value.trim() || null]);
			await merkEndret();
			$("#skjema").close();
			await besøkEndret(t);
			const antall = new Set([...toppbesøk.keys()].filter((id) => topper.some((x) => x.id === id))).size;
			toast(første ? `${t.navn} er med i topptellingen din: ${antall} av ${topper.length} topper.` : `Nytt besøk på ${t.navn} er lagret.`);
		});
	}

	/**
	 * Er du med på felles toppliste (deling.js), sendes antall topper du har vært på når det er endret.
	 * Bare tallet; ikke hvilke topper. Kjøres ved oppstart og når du merker eller fjerner et besøk.
	 */
	async function synkToppliste() {
		if (!topplisteMeg()) return;
		const kjente = topper.length ? topper : ((await lastTopper())?.topper ?? []);
		if (!kjente.length) return;
		const besøkte = await besøkteTopper(query).catch(() => null);
		if (besøkte) await oppdaterToppliste(kjente.filter((t) => besøkte.has(t.id)).length);
	}

	async function besøkEndret(t) {
		await lastBesøk();
		synkToppliste();
		if (åpenTopp?.id === t.id) åpne(t);
		else tegn();
		if (!$("#logg").hidden) await visMinLogg();
	}

	document.addEventListener("click", async (e) => {
		if (e.target.closest("#sheet-content [data-toppbesok]") && åpenTopp) return åpneBesøkSkjema(åpenTopp);
		const tur = e.target.closest("#sheet-content [data-tur-til-toppen]");
		if (tur) return åpneTur(tur.dataset.turTilToppen);
		const slett = e.target.closest("#sheet-content [data-slett-toppbesok]");
		if (slett && åpenTopp) {
			if (!confirm(`Fjerne besøket på ${åpenTopp.navn}?`)) return;
			await run("DELETE FROM toppbesok WHERE id = ?", [Number(slett.dataset.slettToppbesok)]);
			await merkEndret();
			await besøkEndret(åpenTopp);
			toast("Besøket er fjernet.");
		}
	});
	map.on("zoomend", etterZoom);

	return {
		/** Om tillegget «Topper» er slått på. */
		get vises() {
			return visTopper;
		},
		/** Id-ene til toppene du har vært på. */
		get besøkte() {
			return new Set(toppbesøk.keys());
		},
		/** Antall topper som er hentet (0 før de er hentet første gang). */
		get antall() {
			return topper.length;
		},
		alle,
		lastBesøk,
		tegn,
		slåPå,
		veksle,
		åpneId,
		avvelg,
		synkToppliste,
	};
}
