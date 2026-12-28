// «Lag egen tur» i kartet: du trykker start, steder å gå innom og mål, og appen regner gangveien
// (flyten i gatur.js, gangveien i gangvei.js). Punktene kan få egne navn, som huskes i egne_steder, og
// turen kan lagres (turkart.js). Flyttet ut av app.js (gjennomgangen 2026-12-21), uten endring i hva
// som skjer.
import { query, run } from "/db.js";
import { esc } from "/felles.js";
import { gåturTekst, gåturTilAdresse, lagGåtur } from "/gatur.js";
import { merkEndret } from "/logg.js";
import { RUTE_FARGE, RUTE_KANT } from "/rute.js";
import { navnVed } from "/stedsnavn.js";
import { stiVed } from "/stilag.js";
import { toppTekst } from "/topper.js";
import { stedEtiketter, visHeleTuren } from "/turkart.js";

const $ = (sel) => document.querySelector(sel);

/**
 * Lager «Lag egen tur» i kartet `map`. Resten av appen gir med det den trenger derfra:
 * - `toast(tekst)` viser en kort melding
 * - `turkart` (turkart.js) har turstiene, de lagrede turene og lagringen
 * - `toppkart` (toppkart.js) har toppene, til «Mente du toppen …?» og «Lag tur hit»
 * - `kjenteSteder()` gir vannene og toppene, til navn på punkter når Kartverket ikke svarer
 * - `lukkAlt()` lukker infoboks og paneler, `skjulVei()` tar bort veien som vises
 * @param {{ map: L.Map, toast: (tekst: string) => void, turkart: object, toppkart: object, kjenteSteder: () => Promise<object[]>, lukkAlt: () => void, skjulVei: () => void }} valg
 */
export function lagEgenTur({ map, toast, turkart, toppkart, kjenteSteder, lukkAlt, skjulVei }) {
	let gåturLag = null;
	const gåtur = lagGåtur({
		tegn: tegnGåtur,
		// Kartverkets merkede turstier foretrekkes, også når tillegget «Turstier» er av
		stier: () => turkart.stier(),
	});

	/** Et trykk så nær en stiplet sti i kartet (på skjermen) flyttes inn på stien (eieren 2026-12-25). */
	const STI_NÆR_PX = 28;
	/** Lenger enn dette flyttes punktet aldri, heller ikke når kartet er zoomet ut. */
	const STI_NÆR_MAKS_M = 200;

	/** Nærmeste sti til trykket, eller null. Zoom inn for å sette et punkt ved siden av stien. */
	function stiVedTrykk(punkt) {
		const p = map.latLngToContainerPoint([punkt.lat, punkt.lng]);
		const kant = map.containerPointToLatLng([p.x + STI_NÆR_PX, p.y]);
		return stiVed(punkt, Math.min(STI_NÆR_MAKS_M, map.distance([punkt.lat, punkt.lng], kant)));
	}

	/** Et trykk nærmere en topp enn dette får spørsmålet «Mente du toppen …?» (eieren 2026-12-21). */
	const TOPP_NÆR_M = 250;
	/** Forslaget om å gå til en topp like ved siste punkt: { punkt, topp }, eller null. */
	let toppForslag = null;
	/** Den lagrede turen som forlenges eller endres: { id, navn }, eller null for en ny tur. */
	let endrerTur = null;

	/** Nærmeste topp innen TOPP_NÆR_M fra punktet, eller null. Toppene lastes ved behov. */
	async function toppNær({ lng, lat }) {
		const topper = await toppkart.alle();
		const mPerLng = 111_320 * Math.cos((lat * Math.PI) / 180);
		const avstand = (t) => Math.hypot((t.lng - lng) * mPerLng, (t.lat - lat) * 111_320);
		const nær = topper.filter((t) => avstand(t) <= TOPP_NÆR_M).sort((a, b) => avstand(a) - avstand(b))[0];
		return nær ?? null;
	}

	/** Et trykk i kartet under en gåtur: neste punkt. Gir true når trykket ble brukt. */
	function gåturTrykk({ lng, lat }) {
		if (!gåtur.aktiv) return false;
		// Et sted du har gitt navn før: turen går til stedet og får navnet ditt
		const eget = egetStedVedTrykk({ lng, lat });
		if (eget) {
			leggTilGåtur(punktFraEgetSted(eget));
			return true;
		}
		const punkt = { lng, lat, navn: `Punkt ${gåtur.punkter.length + 1}` };
		leggTilGåtur(punkt, stiVedTrykk(punkt));
		// Punktet får navn etter nærmeste stedsnavn, f.eks. «sør for Strigvatnet»
		navnVed(punkt, kjenteSteder).then((treff) => {
			// Har du gitt punktet et eget navn i mellomtiden, står det
			if (!treff || !gåtur.punkter.includes(punkt) || punkt.egetNavn) return;
			Object.assign(punkt, { navn: treff.navn, sted: treff.sted ?? undefined });
			tegnGåtur();
		});
		// Ligger en topp like ved, spør appen om det var den du mente
		toppNær(punkt).then((topp) => {
			if (!topp || gåtur.punkter.at(-1) !== punkt) return;
			toppForslag = { punkt, topp };
			tegnGåtur();
		});
		return true;
	}

	// Egne steder: navn du har gitt punkter
	/** Et trykk nærmere et sted du har gitt navn enn dette, går til stedet. */
	const EGET_STED_NÆR_M = 40;
	const STEDSNAVN_MAKS = 40;
	/** Radene i egne_steder: { id, navn, lng, lat }. */
	let egneSteder = [];
	/** Punktet (nummer i turen) som får navn nå, eller null. */
	let navngir = null;

	async function lastEgneSteder() {
		egneSteder = await query("SELECT id, navn, lng, lat FROM egne_steder ORDER BY id").catch(() => []);
	}

	const meterMellom = (a, b) => Math.hypot((a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 111_320);

	/** Nærmeste av stedene dine innen EGET_STED_NÆR_M fra punktet, eller null. */
	function egetStedNær(punkt) {
		const nær = egneSteder.filter((s) => meterMellom(s, punkt) <= EGET_STED_NÆR_M).sort((a, b) => meterMellom(a, punkt) - meterMellom(b, punkt))[0];
		return nær ?? null;
	}

	/** Et trykk nærmere et av stedene dine enn dette på skjermen, går til stedet (uansett zoom). */
	const EGET_STED_NÆR_PX = 24;

	/** Stedet et trykk i kartet treffer: innen EGET_STED_NÆR_PX på skjermen eller EGET_STED_NÆR_M i terrenget. */
	function egetStedVedTrykk(punkt) {
		const trykk = map.latLngToContainerPoint([punkt.lat, punkt.lng]);
		const px = (s) => trykk.distanceTo(map.latLngToContainerPoint([s.lat, s.lng]));
		const nær = egneSteder.filter((s) => px(s) <= EGET_STED_NÆR_PX).sort((a, b) => px(a) - px(b))[0];
		return nær ?? egetStedNær(punkt);
	}

	const punktFraEgetSted = (s) => ({ lng: s.lng, lat: s.lat, navn: s.navn, egetNavn: true });

	/**
	 * Gir punkt nr. `i` i turen navnet `navn` og husker stedet (egne_steder), så nye turer som starter
	 * ved eller går innom det, får samme navn. Ligger et av stedene dine her fra før, får det nytt navn.
	 */
	async function navngiPunkt(i, navn) {
		const punkt = gåtur.punkter[i];
		if (!punkt || !navn) return;
		const fra = egetStedNær(punkt);
		if (fra) await run("UPDATE egne_steder SET navn = ? WHERE id = ?", [navn, fra.id]);
		else await run("INSERT INTO egne_steder (navn, lng, lat) VALUES (?, ?, ?)", [navn, punkt.lng, punkt.lat]);
		await merkEndret();
		await lastEgneSteder();
		Object.assign(punkt, { navn, egetNavn: true, sted: undefined });
		navngir = null;
		tegnGåtur();
	}

	/** Glemmer stedet ved punkt nr. `i`; punktet i turen beholder navnet til det endres. */
	async function glemEgetSted(i) {
		const fra = gåtur.punkter[i] && egetStedNær(gåtur.punkter[i]);
		if (!fra) return;
		await run("DELETE FROM egne_steder WHERE id = ?", [fra.id]);
		await merkEndret();
		await lastEgneSteder();
		navngir = null;
		tegnGåtur();
		toast(`«${fra.navn}» er ikke lenger blant stedene dine.`);
	}

	/** Skjemaet for navnet på punkt nr. `i` (HTML), vist i boksen for turen. */
	function navngiSkjemaHtml(i) {
		const p = gåtur.punkter[i];
		const lagret = egetStedNær(p);
		return `<form class="gatur-lagre" data-gatur-navn-skjema="${i}">
			<label for="punkt-navn"><strong>Navn på punkt ${i + 1}</strong></label>
			<input id="punkt-navn" name="navn" required maxlength="${STEDSNAVN_MAKS}" value="${esc(p.egetNavn ? p.navn : "")}" placeholder="F.eks. Parkeringsplassen" />
			<p class="rute-detalj">Stedet huskes på denne enheten og er med i backup. Nye turer som starter her eller går innom, får navnet.</p>
			<div class="vei-knapper"><button type="submit">Lagre navnet</button>${lagret ? `<button type="button" data-gatur-glem-sted="${i}">Glem stedet</button>` : ""}<button type="button" data-gatur-lagre-avbryt>Avbryt</button></div>
		</form>`;
	}

	/** Stedene dine som merker i kartet mens du lager en tur; et trykk legger stedet til i turen. */
	function egneStedMerker() {
		if (!gåtur.aktiv) return [];
		return egneSteder.map((s) =>
			L.marker([s.lat, s.lng], { icon: L.divIcon({ className: "sted-etikett eget-sted", html: `<span>${esc(s.navn)}</span>`, iconSize: [0, 0] }), keyboard: false, zIndexOffset: 2950 }).on("click", (e) => {
				L.DomEvent.stopPropagation(e);
				if (gåtur.aktiv) leggTilGåtur(punktFraEgetSted(s));
			}),
		);
	}

	/** Målet for turen når den er startet fra en topp («Lag tur hit»): { lng, lat, navn }, eller null. */
	let turMålVenter = null;

	/** Starter «Lag egen tur» med toppen som mål; du velger selv hvor turen starter (eieren 2026-12-21). */
	async function lagTurTilTopp(id) {
		const t = (await toppkart.alle()).find((x) => x.id === id);
		if (!t) return;
		startNy();
		turMålVenter = { lng: t.lng, lat: t.lat, navn: t.navn, topp: true };
		tegnGåtur();
	}
	document.addEventListener("click", (e) => {
		const knapp = e.target.closest("[data-tur-til-topp]");
		if (knapp) lagTurTilTopp(knapp.dataset.turTilTopp);
	});

	/** Bytter siste punkt med toppen som ble foreslått, så turen går helt opp. */
	async function gåTilToppen() {
		if (!toppForslag || gåtur.punkter.at(-1) !== toppForslag.punkt) return;
		const { topp } = toppForslag;
		toppForslag = null;
		gåtur.angre();
		await leggTilGåtur({ lng: topp.lng, lat: topp.lat, navn: topp.navn, topp: true });
	}

	/** Åpner en lagret tur i «Lag egen tur», så den kan forlenges eller endres og lagres på nytt. */
	async function endreEgenTur(id) {
		const t = turkart.egen(id);
		if (!t) return;
		startNy();
		endrerTur = { id: t.id, navn: t.navn };
		for (const p of t.punkter) await leggTilGåtur({ ...p });
	}

	/** Legger til et punkt og viser hele turen når gangveien er regnet ut. */
	async function leggTilGåtur(punkt, flytt = null) {
		await gåtur.leggTil(punkt, flytt);
		// «Lag tur hit» fra en topp: første punkt er starten, så går turen til toppen
		if (turMålVenter && gåtur.punkter.length === 1) {
			const mål = turMålVenter;
			turMålVenter = null;
			return leggTilGåtur({ ...mål });
		}
		if (gåtur.punkter.length < 2 || gåtur.regner) return;
		const bred = matchMedia("(min-width: 720px)").matches;
		const boks = $("#gatur-boks").offsetHeight;
		visHeleTuren(
			map,
			L.latLngBounds(gåtur.linje.map(([lng, lat]) => [lat, lng])),
			// Turboksen ligger nederst; la turen synes over den
			{ paddingTopLeft: bred ? [60, 80] : [30, 80], paddingBottomRight: bred ? [80, boks + 100] : [70, boks + 100] },
		);
	}

	/** Tegner punktene og gangveien, og teksten og knappene i turboksen. */
	function tegnGåtur() {
		gåturLag?.remove();
		gåturLag = null;
		const finnes = gåtur.aktiv || gåtur.punkter.length > 0;
		const boks = $("#gatur-boks");
		if (toppForslag && gåtur.punkter.at(-1) !== toppForslag.punkt) toppForslag = null;
		if (!finnes) {
			turMålVenter = null;
			endrerTur = null;
			boks.hidden = true;
			return;
		}
		const tilLatLng = ([lng, lat]) => [lat, lng];
		const deler = [];
		gåtur.punkter.forEach((p, i) => {
			const e = i > 0 ? gåtur.etapper[i - 1] : undefined;
			if (e) {
				const linje = e.linje.map(tilLatLng);
				deler.push(L.polyline(linje, { color: RUTE_KANT, weight: 8, opacity: 0.9, interactive: false }));
				deler.push(L.polyline(linje, { color: RUTE_FARGE, weight: 4, interactive: false }));
			} else if (e === null) {
				// Ingen gangvei funnet: rett strek, stiplet, så det synes at den ikke er en vei
				const forrige = gåtur.punkter[i - 1];
				deler.push(L.polyline([[forrige.lat, forrige.lng], [p.lat, p.lng]], { color: RUTE_FARGE, weight: 3, dashArray: "2 10", interactive: false }));
			}
			deler.push(L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "gatur-punkt", html: `<span>${i + 1}</span>`, iconSize: [26, 26] }), interactive: false, keyboard: false, zIndexOffset: 3000 }));
		});
		gåturLag = L.layerGroup([...deler, ...stedEtiketter(gåtur.punkter.filter((p) => !(gåtur.aktiv && p.egetNavn && egetStedNær(p)))), ...egneStedMerker()]).addTo(map);

		const n = gåtur.punkter.length;
		// Hvert punkt er en knapp: trykk for å gi stedet et eget navn (ikke vann og sjøplasser)
		const navn = gåtur.punkter.map((p, i) => (p.id || p.topp ? esc(p.navn) : `<button type="button" class="punkt-navn" data-gatur-navngi="${i}" title="Gi stedet et eget navn">${esc(p.navn)}</button>`)).join(" → ");
		if (navngir !== null && !gåtur.punkter[navngir]) navngir = null;
		if (navngir !== null) {
			// Gangveien kan bli ferdig regnet ut mens du skriver: da skal ikke skjemaet tegnes på nytt og tømmes
			if (!boks.querySelector(`[data-gatur-navn-skjema="${navngir}"]`)) boks.innerHTML = navngiSkjemaHtml(navngir);
			boks.hidden = false;
			return;
		}
		const hjelp = !n
			? turMålVenter
				? `Trykk i kartet der du starter, eller på et av stedene dine. Turen går til ${turMålVenter.navn}.`
				: "Trykk i kartet der du starter, eller på et vann eller en sjøplass. Trykk nær en stiplet sti, så legges punktet på stien."
			: n === 1
				? "Trykk der du vil gå. Flere trykk legger til steder å gå innom."
				: gåtur.regner
					? "Regner ut gangveien …"
					: gåturTekst(gåtur) ?? "Fant ingen gangvei.";
		const uten = gåtur.etapper.some((e) => e === null) ? `<p class="rute-detalj">Fant ingen gangvei for en del av turen (stiplet). Vann og sjø kan være i veien; prøv et punkt til.</p>` : "";
		const kanLagres = n > 1 && !gåtur.regner && gåtur.etapper.some(Boolean);
		const knapper = [
			n ? `<button type="button" data-gatur-angre>Angre</button>` : "",
			n > 1 && !gåtur.regner ? `<a href="/3d.html?gatur=${encodeURIComponent(gåturTilAdresse(gåtur.punkter))}&fly=1" data-se-3d>Fly turen i 3D</a>` : "",
			kanLagres ? `<button type="button" data-gatur-lagre>Lagre som tur</button>` : "",
			gåtur.aktiv ? `<button type="button" data-gatur-ferdig>Ferdig</button>` : `<button type="button" data-gatur-fortsett>Legg til</button>`,
			`<button type="button" data-gatur-avslutt>Fjern turen</button>`,
		].join("");
		const tilTopp = toppForslag
			? `<p class="rute-detalj topp-forslag">Mente du toppen <strong>${esc(toppTekst(toppForslag.topp))}</strong>? <button type="button" class="topp-knapp" data-gatur-til-topp>Gå til toppen</button></p>`
			: "";
		boks.innerHTML = `<p class="rute-tittel"><strong>${endrerTur ? esc(endrerTur.navn) : turMålVenter ? `Tur til ${esc(turMålVenter.navn)}` : "Egen tur"}</strong>${n ? ` · ${navn}` : ""}</p>
			<p class="rute-detalj">${esc(hjelp)}</p>${tilTopp}${uten}
			${n ? `<p class="rute-detalj">Trykk på et punkt over for å gi stedet ditt eget navn.</p>` : ""}
			${n > 1 ? `<p class="rute-detalj">Etter Kartverkets kart: stier og merkede turstier foretrekkes, vann og sjø går den utenom. Et forslag, ikke en merket rute; stigning er ikke med.</p>` : ""}
			<div class="vei-knapper">${knapper}</div>`;
		boks.hidden = false;
	}

	document.addEventListener("click", (e) => {
		if (!e.target.closest("#gatur-boks")) return;
		if (e.target.closest("[data-gatur-angre]")) gåtur.angre();
		if (e.target.closest("[data-gatur-ferdig]")) gåtur.ferdig();
		if (e.target.closest("[data-gatur-fortsett]")) {
			gåtur.aktiv = true;
			tegnGåtur();
		}
		if (e.target.closest("[data-gatur-til-topp]")) gåTilToppen();
		if (e.target.closest("[data-gatur-avslutt]")) gåtur.avslutt();
		if (e.target.closest("[data-gatur-lagre]")) visLagreGåtur();
		const navngi = e.target.closest("[data-gatur-navngi]");
		if (navngi) {
			navngir = Number(navngi.dataset.gaturNavngi);
			tegnGåtur();
			$("#punkt-navn")?.focus();
		}
		const glem = e.target.closest("[data-gatur-glem-sted]");
		if (glem) glemEgetSted(Number(glem.dataset.gaturGlemSted));
		if (e.target.closest("[data-gatur-lagre-avbryt]")) {
			navngir = null;
			tegnGåtur();
		}
	});

	const TURNAVN_MAKS = 80;
	/** Skjemaet for å lagre gåturen med et navn (forslag: første og siste punkt). */
	function visLagreGåtur() {
		const første = gåtur.punkter[0].navn;
		const siste = gåtur.punkter.at(-1).navn;
		$("#gatur-boks").innerHTML = `<form class="gatur-lagre" data-gatur-lagre-skjema>
			<label for="gatur-navn"><strong>Navn på turen</strong></label>
			<input id="gatur-navn" name="navn" required maxlength="${TURNAVN_MAKS}" value="${esc(endrerTur?.navn ?? `${første} – ${siste}`)}" />
			<p class="rute-detalj">Turen lagres bare på denne enheten og er med i backup. Du finner den i Turer.</p>
			<div class="vei-knapper"><button type="submit">Lagre</button><button type="button" data-gatur-lagre-avbryt>Avbryt</button></div>
		</form>`;
		$("#gatur-navn").select();
	}
	document.addEventListener("submit", (e) => {
		const skjema = e.target.closest("[data-gatur-navn-skjema]");
		if (!skjema) return;
		e.preventDefault();
		navngiPunkt(Number(skjema.dataset.gaturNavnSkjema), skjema.navn.value.trim());
	});
	document.addEventListener("submit", (e) => {
		if (!e.target.closest("[data-gatur-lagre-skjema]")) return;
		e.preventDefault();
		const navn = e.target.navn.value.trim();
		if (navn) lagreGåtur(navn);
	});

	/** Starter «Lag egen tur»: lukker det som er åpent og veien som vises. */
	function startNy() {
		lukkAlt();
		skjulVei();
		gåtur.start();
	}

	/** Lagrer gåturen som en egen tur med navnet `navn`, og åpner den (turkart.js). */
	async function lagreGåtur(navn) {
		const punkter = gåtur.punkter.map(({ lng, lat, navn, id, vann, sted, egetNavn, topp }) => ({ lng, lat, navn, id, vann, sted, egetNavn, topp }));
		// En tur som ble åpnet med «Forleng eller endre turen», lagres over den gamle
		await turkart.lagre({ navn, punkter, linje: gåtur.linje, km: gåtur.km }, endrerTur?.id ?? null, () => gåtur.avslutt());
	}

	return {
		/** Om en tur lages nå (da er et trykk på et vann, en sjøplass eller en topp et punkt i turen). */
		get aktiv() {
			return gåtur.aktiv;
		},
		leggTil: leggTilGåtur,
		trykk: gåturTrykk,
		startNy,
		endre: endreEgenTur,
		lastSteder: lastEgneSteder,
	};
}
