// Godkjenningssiden (godkjenn.html): eieren ser arter og turer brukerne har meldt inn, og godkjenner
// eller avviser dem (eieren 2026-12-21). Nøkkelen er hemmeligheten ADMIN_NOKKEL i Cloudflare; den
// lagres bare i denne nettleseren etter innlogging.
import { esc, vekt, visDato } from "/felles.js";
import { KOMMUNER, STANDARD_KOMMUNE } from "/kommuner.js";
import { MAKS_TIPSNAVN, MAKS_TIPSTEKST } from "/plasstips.js";
import { RETTINGSFELT } from "/lister.js";
import { KARTVERKET_TOPO_URL } from "/vannkart.js";
import { turNavn } from "/turer.js";

const NØKKEL_LAGER = "godkjennNokkel";
const $ = (sel) => document.querySelector(sel);

let nøkkel = localStorage.getItem(NØKKEL_LAGER) ?? "";
const kart = [];

async function api(sti, valg = {}) {
	const res = await fetch(`/api/admin${sti}`, {
		...valg,
		headers: { "Content-Type": "application/json", Authorization: `Bearer ${nøkkel}` },
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok) throw Object.assign(new Error(data.feil ?? `Feil ${res.status}`), { status: res.status });
	return data;
}

function visStatus(tekst) {
	$("#status").textContent = tekst;
}

function visInnlogging(tekst = "") {
	$("#innlogging").hidden = false;
	$("#innhold").hidden = true;
	visStatus(tekst);
	visStatus(tekst);
}

const knapper = (data) => `<div class="knapper">
	<button type="button" data-vurder="godkjent" ${data}>Godkjenn</button>
	<button type="button" class="sekundær" data-vurder="avvist" ${data}>Avvis</button></div>`;

function artKort(a) {
	const dager = a.forst === a.sist ? visDato(a.sist) : `${visDato(a.forst)} – ${visDato(a.sist)}`;
	return `<div class="kort"><h3>${esc(a.art)} i ${esc(a.stedsnavn)}</h3>
		<p class="muted">${a.antall} ${a.antall === 1 ? "melding" : "meldinger"}, fanget ${esc(dager)}.
		<a href="/#${a.sted.startsWith("sjo-") ? esc(a.sted) : `vann-${esc(a.sted)}`}" target="_blank" rel="noopener">Se stedet</a></p>
		${knapper(`data-type="art" data-sted="${esc(a.sted)}" data-art="${esc(a.art)}"`)}</div>`;
}

function rettingKort(r) {
	return `<div class="kort"><h3>${esc(RETTINGSFELT[r.felt] ?? r.felt)} – ${esc(r.stedsnavn)}</h3>
		<p>${esc(r.tekst)}</p>
		<p class="muted">Meldt ${esc(visDato(r.mottatt.slice(0, 10)))}.
		<a href="/#${r.sted.startsWith("sjo-") ? esc(r.sted) : `vann-${esc(r.sted)}`}" target="_blank" rel="noopener">Se stedet</a></p>
		${knapper(`data-type="retting" data-id="${r.id}"`)}</div>`;
}

function turKort(t, i) {
	return `<div class="kort"><h3>${esc(t.navn)}</h3>
		<p class="muted">${t.km.toLocaleString("nb", { maximumFractionDigits: 1 })} km, ${t.punkter.length} punkter: ${esc(t.punkter.map((p) => p.navn).join(" – "))}. Meldt ${esc(visDato(t.dato))}.</p>
		<div class="turkart" data-turkart="${i}"></div>
		${knapper(`data-type="tur" data-id="${t.id}"`)}</div>`;
}

/** Et tips om en fiskeplass: navnet og teksten kan rettes før godkjenning, og kartet viser punktet. */
function tipsKort(t, i) {
	const kommune = KOMMUNER.find((k) => k.id === t.kommune)?.navn ?? t.kommune;
	return `<div class="kort" data-tipskort><h3>${esc(t.navn)}</h3>
		<p class="muted">${esc(kommune)}. Meldt ${esc(visDato(t.dato))}.</p>
		<label class="felt">Navn <input name="navn" maxlength="${MAKS_TIPSNAVN}" value="${esc(t.navn)}"></label>
		<label class="felt">Tekst <textarea name="tekst" rows="4" maxlength="${MAKS_TIPSTEKST}">${esc(t.tekst)}</textarea></label>
		<div class="turkart" data-tipskart="${i}"></div>
		${knapper(`data-type="plasstips" data-id="${t.id}"`)}</div>`;
}

/** Zoomnivået i kartet for et tips: nært nok til å se om punktet ligger ved sjøen. */
const TIPSKART_ZOOM = 15;

function tegnTipskart(el, t) {
	const m = L.map(el, { attributionControl: true, scrollWheelZoom: false }).setView([t.lat, t.lng], TIPSKART_ZOOM);
	L.tileLayer(KARTVERKET_TOPO_URL, { maxZoom: 18, crossOrigin: true, attribution: "© Kartverket" }).addTo(m);
	L.circleMarker([t.lat, t.lng], { radius: 7, color: "#7c3aed", fillColor: "#fff", fillOpacity: 1, weight: 3 }).addTo(m);
	kart.push(m);
}

function tegnTurkart(el, t) {
	const m = L.map(el, { attributionControl: true, scrollWheelZoom: false });
	L.tileLayer(KARTVERKET_TOPO_URL, { maxZoom: 18, crossOrigin: true, attribution: "© Kartverket" }).addTo(m);
	const linje = L.polyline(t.linje.map(([lng, lat]) => [lat, lng]), { color: "#d9620b", weight: 4 }).addTo(m);
	for (const p of t.punkter) L.circleMarker([p.lat, p.lng], { radius: 5, color: "#d9620b", fillColor: "#fff", fillOpacity: 1 }).bindTooltip(esc(p.navn)).addTo(m);
	m.fitBounds(linje.getBounds(), { padding: [16, 16] });
	kart.push(m);
}

async function last() {
	visStatus("Henter …");
	let data;
	try {
		data = await api("/venter");
	} catch (e) {
		if (e.status === 401) {
			localStorage.removeItem(NØKKEL_LAGER);
			return visInnlogging(nøkkel ? e.message : "");
		}
		return visStatus(`Klarte ikke hente: ${e.message}`);
	}
	localStorage.setItem(NØKKEL_LAGER, nøkkel);
	$("#innlogging").hidden = true;
	$("#innhold").hidden = false;
	visStatus("");
	for (const m of kart.splice(0)) m.remove();
	$("#arter").innerHTML = data.arter.length ? data.arter.map(artKort).join("") : `<p class="muted">Ingen arter venter.</p>`;
	$("#rettinger").innerHTML = data.rettinger.length ? data.rettinger.map(rettingKort).join("") : `<p class="muted">Ingen rettinger venter.</p>`;
	$("#kallenavn").innerHTML = data.kallenavn?.length
		? data.kallenavn.map((k) => `<div class="kort"><h3>${esc(k.navn)}</h3><p class="muted">${k.antall} ${k.antall === 1 ? "topp" : "topper"}, meldt ${esc(visDato(k.oppdatert.slice(0, 10)))}.</p>${knapper(`data-type="kallenavn" data-id="${k.id}"`)}</div>`).join("")
		: `<p class="muted">Ingen kallenavn venter.</p>`;
	const tips = data.plasstips ?? [];
	$("#plasstips").innerHTML = tips.length ? tips.map(tipsKort).join("") : `<p class="muted">Ingen tips venter.</p>`;
	tips.forEach((t, i) => tegnTipskart($(`[data-tipskart="${i}"]`), t));
	$("#turer").innerHTML = data.turer.length ? data.turer.map(turKort).join("") : `<p class="muted">Ingen turer venter.</p>`;
	data.turer.forEach((t, i) => tegnTurkart($(`[data-turkart="${i}"]`), t));
	lastTing();
	lastStatistikk();
	const slett = (type, id, tekst) => `<button type="button" class="lenkeknapp" data-slett data-type="${type}" data-id="${id}">${tekst}</button>`;
	$("#varsler").innerHTML = data.varsler.length
		? data.varsler.map((v) => `<li><strong>${esc(v.navn)}</strong> – ${esc(v.stedsnavn)} <small class="muted">${v.antall} ${v.antall === 1 ? "melding" : "meldinger"}, sist ${esc(visDato(v.sist.slice(0, 10)))}</small> ${slett("varsel", v.id, "Skjul")}</li>`).join("")
		: `<li class="muted">Ingen varsler nå.</li>`;
	$("#rapporter").innerHTML = data.rapporter.length
		? data.rapporter.map((r) => `<li>${esc(r.art)} – ${esc(r.stedsnavn)} <small class="muted">${esc(visDato(r.dag))}${r.vekt_gram ? `, ${esc(vekt(r.vekt_gram))}` : ""}</small> ${slett("melding", r.id, "Slett")}</li>`).join("")
		: `<li class="muted">Ingen ennå.</li>`;
	$("#vurderte").innerHTML = data.vurderte.length
		? data.vurderte
				.map((v) => `<li><span class="${v.status}">${v.status === "godkjent" ? "Godkjent" : "Avvist"}</span> ${{ tur: "tur", art: "art", retting: "retting", kallenavn: "kallenavn", plasstips: "tips om fiskeplass" }[v.type] ?? esc(v.type)}: ${esc(v.navn)}
				<small class="muted">${esc(visDato(v.vurdert?.slice(0, 10)))}</small>
				<button type="button" class="lenkeknapp" data-angre data-type="${v.type}" data-nokkel="${esc(v.id)}">${v.status === "godkjent" ? "Skjul igjen" : "Angre"}</button></li>`)
				.join("")
		: `<li class="muted">Ingenting ennå.</li>`;
}

const TELLENAVN = { start: "Appen åpnet", vann: "Vann", sjo: "Sjøplasser", tur: "Turer", "3d": "3D", feil: "Feil" };

/** Feil i appen per fil (public/feilfanger.js): hvor de kom fra, hvor mange og sist. */
function feilHtml(feil) {
	if (!feil?.length) return `<h3>Feil i appen</h3><p class="muted">Ingen feil meldt.</p>`;
	return `<h3>Feil i appen</h3><ol>${feil.map((f) => `<li>${f.fil ? `${esc(f.fil)}.js` : "Ukjent fil"} <small class="muted">${f.antall}, sist ${esc(visDato(f.sist))}</small></li>`).join("")}</ol>`;
}

/** Tabell per dag (nyeste øverst) og lista over det som brukes mest. */
function statistikkHtml(st) {
	if (!st.perDag.length) return `<p class="muted">Ingen tellinger ennå.</p>`;
	const dager = [...new Set(st.perDag.map((r) => r.dag))].sort().reverse();
	const verdi = (dag, hva) => st.perDag.find((r) => r.dag === dag && r.hva === hva)?.antall ?? 0;
	const typer = Object.keys(TELLENAVN);
	return `<table class="statistikk-tabell"><thead><tr><th>Dag</th>${typer.map((t) => `<th>${TELLENAVN[t]}</th>`).join("")}</tr></thead>
		<tbody>${dager.map((d) => `<tr><td>${esc(visDato(d))}</td>${typer.map((t) => `<td>${verdi(d, t)}</td>`).join("")}</tr>`).join("")}</tbody></table>
		<h3>Mest åpnet</h3><ol>${st.mest.map((m) => `<li>${esc(m.navn)} <small class="muted">${esc(TELLENAVN[m.hva] ?? m.hva)}, ${m.antall}</small></li>`).join("")}</ol>
		${feilHtml(st.feil)}`;
}

/**
 * Navn på vann, sjøplasser og turer i statistikken, lest fra appens egne datafiler (bare her på
 * eierens side). Id-en vises når navnet ikke finnes.
 */
async function navnFor(mest) {
	const hent = (url) => fetch(url).then((r) => (r.ok ? r : Promise.reject())).catch(() => null);
	// Vannene i alle kommunene som kan velges; sjøplasser og turer finnes med id bare for standardkommunen
	const seedFiler = Promise.all(KOMMUNER.filter((k) => k.klar).map((k) => hent(`/data/${k.id}/seed.sql`).then((r) => r?.text())));
	const [seed, sjø, turer, felles] = await Promise.all([
		seedFiler.then((filer) => filer.filter(Boolean).join("\n")),
		hent(`/data/${STANDARD_KOMMUNE}/sjofiske.json`).then((r) => r?.json()),
		hent(`/data/${STANDARD_KOMMUNE}/turer.json`).then((r) => r?.json()),
		hent("/api/turer").then((r) => r?.json()),
	]);
	const vann = new Map([...(seed ?? "").matchAll(/VALUES \('([^']+)', '((?:[^']|'')*)'/g)].map(([, id, navn]) => [id, navn.replaceAll("''", "'")]));
	const plasser = new Map((sjø?.plasser ?? []).map((p) => [p.id, p.navn]));
	const delte = new Map((felles?.turer ?? []).map((t) => [`f${t.id}`, `${t.navn} (meldt av bruker)`]));
	const tur = (id) => {
		if (delte.has(id)) return delte.get(id);
		const [i, nr] = id.split("-").map(Number);
		return turer && Number.isInteger(i) ? turNavn(turer, i, nr) : null;
	};
	return mest.map((m) => ({ ...m, navn: (m.hva === "vann" ? vann.get(m.id) : m.hva === "sjo" ? plasser.get(m.id) : tur(m.id)) ?? m.navn }));
}

async function lastStatistikk() {
	try {
		const st = await api("/statistikk");
		st.mest = await navnFor(st.mest);
		$("#statistikk").innerHTML = statistikkHtml(st);
	} catch (e) {
		$("#statistikk").textContent = `Klarte ikke hente statistikken: ${e.message}`;
	}
}

// ---------- Ting å prøve (worker/prove.js) ----------

function tingKort(t) {
	const svart = t.svar === "virker" ? `<span class="godkjent">Virker</span>` : t.svar === "feil" ? `<span class="avvist">Feil</span>` : "";
	return `<div class="kort" data-ting="${esc(t.id)}"><h3>${esc(t.tittel)} ${svart}</h3>
		<p>${esc(t.prove)}</p>
		<p class="muted">Kom ${esc(visDato(t.dato))}.</p>
		${t.merknad ? `<p>Du skrev: ${esc(t.merknad)}</p>` : ""}
		<div class="knapper">${t.svar ? `<button type="button" class="lenkeknapp" data-prove="angre">Angre</button>` : `<button type="button" data-prove="virker">Virker</button>
			<button type="button" class="sekundær" data-prove="feil">Feil</button>`}</div></div>`;
}

async function lastTing() {
	try {
		const { ting } = await api("/prove");
		const åpne = ting.filter((t) => t.svar !== "virker");
		const ferdige = ting.filter((t) => t.svar === "virker");
		$("#prove-antall").textContent = åpne.length ? `(${åpne.length})` : "";
		$("#prove").innerHTML =
			(åpne.length ? åpne.map(tingKort).join("") : `<p class="muted">Alt er prøvd.</p>`) +
			(ferdige.length ? `<details><summary>Bekreftet (${ferdige.length})</summary>${ferdige.map(tingKort).join("")}</details>` : "");
	} catch (e) {
		$("#prove").textContent = `Klarte ikke hente lista: ${e.message}`;
	}
}

/** «Feil» spør først hva som er galt; svaret lagres når merknaden sendes. */
async function svarTing(knapp) {
	const kort = knapp.closest("[data-ting]");
	const valg = knapp.dataset.prove;
	if (valg === "feil") {
		kort.querySelector(".knapper").innerHTML = `<label class="felt" style="flex: 1 1 100%">Hva er feil? <textarea name="merknad" rows="3" maxlength="1000"></textarea></label>
			<button type="button" data-prove="send">Lagre</button><button type="button" class="sekundær" data-prove="avbryt">Avbryt</button>`;
		return kort.querySelector("textarea").focus();
	}
	if (valg === "avbryt") return lastTing();
	knapp.disabled = true;
	const svar = valg === "angre" ? null : valg === "send" ? "feil" : "virker";
	try {
		await api("/prove", { method: "POST", body: JSON.stringify({ id: kort.dataset.ting, svar, merknad: kort.querySelector("textarea")?.value }) });
	} catch (e) {
		// Merknaden blir stående, så den kan sendes på nytt
		knapp.disabled = false;
		return visStatus(`Klarte ikke lagre: ${e.message}`);
	}
	visStatus("");
	await lastTing();
}

async function vurder(kropp) {
	try {
		await api("/vurder", { method: "POST", body: JSON.stringify(kropp) });
	} catch (e) {
		return visStatus(`Klarte ikke lagre: ${e.message}`);
	}
	await last();
}

document.addEventListener("click", (e) => {
	const prøvd = e.target.closest("[data-prove]");
	if (prøvd) return svarTing(prøvd);
	const b = e.target.closest("[data-vurder]");
	if (b) {
		b.disabled = true;
		const { type, sted, art, id } = b.dataset;
		const tipskort = b.closest("[data-tipskort]");
		// Navnet og teksten slik eieren har rettet dem, følger med når et tips godkjennes
		if (tipskort && b.dataset.vurder === "godkjent")
			return vurder({ type, id: Number(id), status: "godkjent", navn: tipskort.querySelector("[name=navn]").value, tekst: tipskort.querySelector("[name=tekst]").value });
		return vurder(type === "art" ? { type, sted, art, status: b.dataset.vurder } : { type, id: Number(id), status: b.dataset.vurder });
	}
	const slett = e.target.closest("[data-slett]");
	if (slett) {
		slett.disabled = true;
		return vurder({ type: slett.dataset.type, id: Number(slett.dataset.id), status: "slett" });
	}
	const angre = e.target.closest("[data-angre]");
	if (angre) {
		const { type, nokkel } = angre.dataset;
		// «Skjul igjen» og «Angre» sender saken tilbake til «venter»
		if (type !== "art") return vurder({ type, id: Number(nokkel), status: "venter" });
		const [sted, art] = nokkel.split("|");
		return vurder({ type, sted, art, status: "venter" });
	}
});

$("#innlogging").addEventListener("submit", (e) => {
	e.preventDefault();
	nøkkel = e.target.nokkel.value.trim();
	last();
});

$("#logg-ut").addEventListener("click", () => {
	localStorage.removeItem(NØKKEL_LAGER);
	nøkkel = "";
	visInnlogging("Logget ut.");
});

if (nøkkel) last();
else visInnlogging();
