// Personlig fiskedagbok: fangster og erfaringer per vann, med bilder.
// Alt lagres lokalt i nettleseren (SQLite + OPFS) og virker offline.
import { esc, målAv, vekt, visDato } from "/felles.js";
import { query, run } from "/db.js";
import { bildeGruppe, lagreBilde, slettBilde } from "/bilder.js";
import { artSvg } from "/arter.js";
import { ikon } from "/ikoner.js";
import { beregnMerker, målFremdrift, statistikk, årMedData, årsoppsummering } from "/merker.js";
import { arterVedPlassen, underMinstemål } from "/sjofiske.js";
import { FERSKVANNSARTER, LOVLIGE_ARTER, MAKS_DELT_VEKT_GRAM, SJØ_ARTER } from "/lister.js";
import { hentFellesArter, hentToppliste, meldArt, meldAvToppliste, meldToppliste, nyArtHer, oppdaterToppliste, topplisteHtml } from "/deling.js";
import { lastTopper, toppTelling } from "/topper.js";

const $ = (sel, rot = document) => rot.querySelector(sel);

const REDSKAP = ["Sluk", "Spinner", "Wobbler", "Mark", "Mark og dupp", "Flue", "Jig", "Mais/deig"];
const VINDRETNING = ["Nord", "Nordøst", "Øst", "Sørøst", "Sør", "Sørvest", "Vest", "Nordvest", "Vindstille"];

let ctx; // { map, vann: Map<id, vann>, åpneVann, åpneTopp, toast, lagring, påEndring, visSjø }
/** Så mange av de sist besøkte toppene står i Min logg. */
const TOPPER_I_LOGGEN = 8;
let fangstLag = null;

// ---------- Små hjelpere ----------
const lokalNå = () => {
	const d = new Date();
	d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
	return d.toISOString().slice(0, 16);
};
const MÅNEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
const tall = (v) => (v === "" || v == null ? null : Number(String(v).replace(",", ".")));
/** Arten slik serveren kjenner den (LOVLIGE_ARTER i lister.js), ellers null. */
const delbarArt = (art) => LOVLIGE_ARTER.find((a) => a.toLowerCase() === String(art ?? "").trim().toLowerCase()) ?? null;
const datalist = (id, verdier) => `<datalist id="${id}">${verdier.map((v) => `<option value="${esc(v)}">`).join("")}</datalist>`;

// ---------- Fangst i håven (animasjon) ----------
// Når en ny fangst lagres, svømmer artens tegning inn i en håv som løftes opp av vannet
// (eieren 2026-12-18). Bare pynt: ingen tekst, ikke klikkbar, og ingenting for dem som har slått
// av bevegelse. Utformingen står i style.css under «Fangst i håven».

/** Hvor lenge håven vises før elementet fjernes (må være minst like lang som CSS-animasjonen). */
const HÅV_TID = 2800;

/** Spill av håv-animasjonen for arten som nettopp ble lagret. */
function visHåv(art) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	document.querySelector(".haav-anim")?.remove();
	const el = document.createElement("div");
	el.className = "haav-anim";
	el.setAttribute("aria-hidden", "true");
	el.innerHTML = `
		<svg class="haav-vann" viewBox="0 0 200 70"><path d="M0 4 Q12.5 0 25 4 T50 4 T75 4 T100 4 T125 4 T150 4 T175 4 T200 4 V70 H0 Z"/></svg>
		<div class="haav-løft">
			<svg class="haav-bak" viewBox="0 0 200 150">
				<path class="haav-skaft" d="M96 92 L170 8"/>
				<path class="haav-pose" d="M18 92 C22 122 42 144 58 146 C74 144 94 122 98 92 Z"/>
			</svg>
			<span class="haav-fisk">${artSvg(art, 64, { film: "håv" })}</span>
			<svg class="haav-foran" viewBox="0 0 200 150">
				<path class="haav-maske" d="M18 92 C22 122 42 144 58 146 C74 144 94 122 98 92 M30 92 C34 118 46 138 58 146 M44 92 C46 116 52 136 58 146 M58 92 L58 146 M72 92 C70 116 64 136 58 146 M86 92 C82 118 70 138 58 146 M21 106 Q58 112 95 106 M27 120 Q58 126 89 120 M38 134 Q58 139 78 134"/>
				<ellipse class="haav-ring" cx="58" cy="92" rx="40" ry="6"/>
			</svg>
		</div>
		<span class="haav-dråpe" style="--x:44px"></span><span class="haav-dråpe" style="--x:60px"></span><span class="haav-dråpe" style="--x:76px"></span>`;
	document.body.append(el);
	setTimeout(() => el.remove(), HÅV_TID);
}

// ---------- Backup-påminnelse ----------
// meta.sist_endret settes ved hver endring i loggen, meta.sist_backup ved eksport.
// Er det endret etter siste backup, vises et varselikon på «Min logg».
export const settMeta = (nøkkel, verdi) => run("INSERT OR REPLACE INTO meta (nokkel, verdi) VALUES (?, ?)", [nøkkel, verdi]);

export async function backupStatus() {
	const rader = await query("SELECT nokkel, verdi FROM meta WHERE nokkel IN ('sist_endret', 'sist_backup')");
	const m = Object.fromEntries(rader.map((r) => [r.nokkel, r.verdi]));
	return { sistEndret: m.sist_endret ?? null, sistBackup: m.sist_backup ?? null, trengerBackup: !!m.sist_endret && (!m.sist_backup || m.sist_endret > m.sist_backup) };
}

/** Kall etter hver endring av fangster, erfaringer eller egne sonemerkinger. */
export async function merkEndret() {
	await settMeta("sist_endret", new Date().toISOString());
	await oppdaterBackupVarsel();
}

export async function oppdaterBackupVarsel() {
	const { trengerBackup } = await backupStatus();
	const knapp = $("#nav-logg");
	if (!knapp) return;
	knapp.classList.toggle("har-varsel", trengerBackup);
	knapp.setAttribute("aria-label", trengerBackup ? "Min logg – du har endringer uten backup" : "Min logg");
	knapp.title = trengerBackup ? "Endringer uten backup – ta backup i Min logg" : "";
}

const siden = (iso) => {
	const dager = Math.floor((Date.now() - new Date(iso)) / 86_400_000);
	return dager <= 0 ? "i dag" : dager === 1 ? "i går" : `for ${dager} dager siden`;
};

let bedtOmVarigLagring = false;
export async function beOmVarigLagring() {
	// Ber nettleseren om ikke å slette dataene ved lite plass (særlig viktig på mobil)
	if (bedtOmVarigLagring || !navigator.storage?.persist) return;
	bedtOmVarigLagring = true;
	try {
		await navigator.storage.persist();
	} catch {
		/* ikke støttet */
	}
}

// ---------- Oppstart ----------
export function initLogg(c) {
	ctx = c;
	$("#skjema").addEventListener("close", () => {
		skjemaBilder.frigi();
		$("#skjema-innhold").innerHTML = "";
	});
	$("#skjema").addEventListener("click", (e) => e.target === $("#skjema") && $("#skjema").close());

	let vis = false;
	try {
		vis = localStorage.getItem("visFangstpunkt") === "1";
	} catch {
		/* privat modus */
	}
	$("#vis-fangstpunkt").checked = vis;
	$("#vis-fangstpunkt").addEventListener("change", (e) => {
		try {
			localStorage.setItem("visFangstpunkt", e.target.checked ? "1" : "0");
		} catch {
			/* privat modus */
		}
		tegnFangstpunkt();
	});
	tegnFangstpunkt();
}

// ---------- Tall per vann (til fanene) ----------
export async function antallFor(vannId) {
	const [r] = await query(
		"SELECT (SELECT COUNT(*) FROM fangster WHERE vann_id = ?1) AS fangster, (SELECT COUNT(*) FROM erfaringer WHERE vann_id = ?1) AS erfaringer",
		[vannId],
	);
	return r;
}

// ---------- Lister i infoarket ----------
function fangstKort(f, { visVann = false } = {}) {
	return `<article class="logg-kort" data-type="fangst" data-id="${f.id}">
		${f.bilde_filnavn ? `<img data-bilde="${esc(f.bilde_filnavn)}" alt="Bilde av fangsten" loading="lazy">` : ""}
		<div class="logg-tekst">
			<strong class="art-tittel">${artSvg(f.art, 40)} ${esc(f.art)}</strong>${målAv(f) ? ` <span class="maal">${esc(målAv(f))}</span>` : ""}
			<small>${esc(visDato(f.dato))}${visVann && f.vann_navn ? ` · <a href="#vann-${esc(f.vann_id)}" data-gaa-til="${esc(f.vann_id)}">${esc(f.vann_navn)}</a>` : ""}${
				f.lat != null ? ` · <span title="Fiskeplass lagret">${ikon("sted", 14)}</span>` : ""
			}</small>
			${f.redskap || f.vaer_vind ? `<small>${esc([f.redskap, f.vaer_vind].filter(Boolean).join(" · "))}</small>` : ""}
			${f.notat ? `<p>${esc(f.notat)}</p>` : ""}
		</div>
		<div class="kort-knapper">
			<button type="button" class="rediger" data-rediger="fangst" data-id="${f.id}" aria-label="Rediger fangst">${ikon("blyant")}</button>
			<button type="button" class="slett" data-slett="fangst" data-id="${f.id}" aria-label="Slett fangst">${ikon("søppel")}</button>
		</div>
	</article>`;
}

function erfaringKort(e, { visVann = false } = {}) {
	return `<article class="logg-kort" data-type="erfaring" data-id="${e.id}">
		${e.bilde_filnavn ? `<img data-bilde="${esc(e.bilde_filnavn)}" alt="Bilde" loading="lazy">` : ""}
		<div class="logg-tekst">
			<strong>${ikon("lyspære")} ${esc(e.tittel)}</strong>
			<small>${esc(visDato(e.dato))}${visVann && e.vann_navn ? ` · <a href="#vann-${esc(e.vann_id)}" data-gaa-til="${esc(e.vann_id)}">${esc(e.vann_navn)}</a>` : ""}</small>
			${e.vindretning_tips ? `<small>${ikon("vind", 14)} Vind: ${esc(e.vindretning_tips)}</small>` : ""}
			${e.tekst ? `<p>${esc(e.tekst)}</p>` : ""}
		</div>
		<div class="kort-knapper">
			<button type="button" class="rediger" data-rediger="erfaring" data-id="${e.id}" aria-label="Rediger erfaring">${ikon("blyant")}</button>
			<button type="button" class="slett" data-slett="erfaring" data-id="${e.id}" aria-label="Slett erfaring">${ikon("søppel")}</button>
		</div>
	</article>`;
}

/** HTML for fanen «Fangster» for ett vann. */
export async function fangsterHtml(v, forbud) {
	const rader = await query("SELECT * FROM fangster WHERE vann_id = ? ORDER BY dato DESC", [v.id]);
	// «+ Logg fangst» står allerede øverst i infoarket
	return `${forbud ? `<p class="muted">Det er fiskeforbud i dette vannet.</p>` : ""}
		${rader.length ? rader.map((f) => fangstKort(f)).join("") : `<p class="tom">Ingen fangster logget her ennå.</p>`}`;
}

/** HTML for fanen «Erfaringer» for ett vann. */
export async function erfaringerHtml(v) {
	const rader = await query("SELECT * FROM erfaringer WHERE vann_id = ? ORDER BY dato DESC, id DESC", [v.id]);
	return `<button type="button" class="knapp-stor sekundær" data-ny="erfaring">+ Ny erfaring</button>
		${rader.length ? rader.map((e) => erfaringKort(e)).join("") : `<p class="tom">Ingen erfaringer her ennå – noter fiskeplasser, vind og adkomst.</p>`}`;
}

/** Felles klikkhåndtering for lister (rediger, slett, gå til vann). Kobles på et container-element én gang. */
export function kobleListe(el) {
	el.addEventListener("click", async (e) => {
		const rediger = e.target.closest("[data-rediger]");
		if (rediger) {
			const fangst = rediger.dataset.rediger === "fangst";
			const [rad] = await query(`SELECT * FROM ${fangst ? "fangster" : "erfaringer"} WHERE id = ?`, [Number(rediger.dataset.id)]);
			if (!rad) return ctx.toast("Fant ikke oppføringen.");
			const vann = ctx.vann.get(rad.vann_id) ?? null;
			return fangst ? åpneFangstSkjema(vann, rad) : åpneErfaringSkjema(vann, rad);
		}
		const slett = e.target.closest("[data-slett]");
		if (slett) {
			const type = slett.dataset.slett;
			const tabell = type === "fangst" ? "fangster" : "erfaringer";
			if (!confirm(type === "fangst" ? "Slette denne fangsten?" : "Slette denne erfaringen?")) return;
			const [rad] = await query(`SELECT bilde_filnavn FROM ${tabell} WHERE id = ?`, [Number(slett.dataset.id)]);
			await run(`DELETE FROM ${tabell} WHERE id = ?`, [Number(slett.dataset.id)]);
			await merkEndret();
			await slettBilde(rad?.bilde_filnavn).catch(() => {});
			ctx.toast(type === "fangst" ? "Fangsten er slettet." : "Erfaringen er slettet.");
			await ctx.påEndring();
			return;
		}
		const målKnapp = e.target.closest("[data-sett-maal]");
		if (målKnapp) return åpneMålSkjema(Number(målKnapp.dataset.settMaal));
		const oppsummering = e.target.closest("[data-aarsoppsummering]");
		if (oppsummering) return åpneÅrsoppsummering(Number(oppsummering.dataset.aarsoppsummering));
		const topp = e.target.closest("[data-gaa-til-topp]");
		if (topp) {
			e.preventDefault();
			return ctx.åpneTopp?.(topp.dataset.gaaTilTopp);
		}
		const gå = e.target.closest("[data-gaa-til]");
		if (gå) {
			e.preventDefault();
			const v = ctx.vann.get(gå.dataset.gaaTil);
			if (v) ctx.åpneVann(v);
			else ctx.toast("Vannet finnes ikke lenger i kartdataene.");
		}
	});
}

// ---------- Skjema (dialog) ----------
const skjemaBilder = bildeGruppe();

/** Nedtrekksliste med vann. Et vann som ikke lenger finnes i kartdataene, beholdes som valg ved redigering. */
function vannValg(valgtId, rad = null) {
	const liste = [...ctx.vann.values()].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
	const merke = (v) => (v.status.startsWith("forbud") ? " (forbud)" : v.status === "fiskekort" ? " (fiskekort)" : "");
	const foreldreløs = rad?.vann_id && !ctx.vann.has(rad.vann_id);
	const valg = (v) => `<option value="${esc(v.id)}"${v.id === valgtId ? " selected" : ""}>${esc(v.navn + (v.sjø ? "" : merke(v)))}</option>`;
	// Sjøfiskeplassene (tillegg) i egen gruppe etter ferskvannene, bare når sjøfiske er slått på i
	// kartet (eieren 2026-12-18) – eller når fangsten allerede hører til en sjøplass
	const medSjø = ctx.visSjø?.() || ctx.vann.get(valgtId)?.sjø || ctx.vann.get(rad?.vann_id)?.sjø;
	const sjø = medSjø ? liste.filter((v) => v.sjø) : [];
	return `<select name="vann_id">
		<option value="">Annet / ikke på kartet</option>
		${foreldreløs ? `<option value="${esc(rad.vann_id)}" selected>${esc(rad.vann_navn ?? "Ukjent vann")} (ikke på kartet lenger)</option>` : ""}
		${sjø.length ? `<optgroup label="Ferskvann">${liste.filter((v) => !v.sjø).map(valg).join("")}</optgroup><optgroup label="Sjøfiske fra land">${sjø.map(valg).join("")}</optgroup>` : liste.filter((v) => !v.sjø).map(valg).join("")}
	</select>`;
}

/** Vannet som er valgt i skjemaet. Beholder vann som ikke lenger er på kartet når det ikke byttes. */
function vannFraSkjema(form, rad) {
	const valgt = form.vann_id.value;
	const v = ctx.vann.get(valgt);
	if (v) return { id: v.id, navn: v.navn };
	if (valgt && rad?.vann_id === valgt) return { id: rad.vann_id, navn: rad.vann_navn };
	return { id: null, navn: null };
}

function bildeFelt(rad = null) {
	const gammel = rad?.bilde_filnavn;
	// Ingen capture-attributt: på mobil kan man da velge kamera eller bildegalleri
	return `${
		gammel
			? `<div class="felt">Nåværende bilde
				<img class="naavaerende" data-bilde="${esc(gammel)}" alt="Nåværende bilde">
				<label class="bryter"><input type="checkbox" name="fjern_bilde"> Fjern bildet</label>
			</div>`
			: ""
	}
	<label class="felt">${gammel ? "Bytt bilde" : "Bilde"}
		<input type="file" name="bilde" accept="image/*">
		<img class="forhaand" alt="" hidden>
		${ctx.lagring === "minne" ? `<small class="advarsel">Nettleseren lagrer ikke data her (privat vindu?) – bildet blir ikke tatt vare på.</small>` : ""}
	</label>`;
}

function kobleBildeForhåndsvisning(form) {
	const inp = $('input[name="bilde"]', form);
	const img = $(".forhaand", form);
	const gammel = $(".naavaerende", form);
	const fjern = $('input[name="fjern_bilde"]', form);
	const oppdaterGammel = () => gammel && (gammel.hidden = !!inp.files[0] || !!fjern?.checked);
	let url;
	inp.addEventListener("change", () => {
		if (url) URL.revokeObjectURL(url);
		const f = inp.files[0];
		img.hidden = !f;
		if (f) img.src = url = URL.createObjectURL(f);
		oppdaterGammel();
	});
	fjern?.addEventListener("change", oppdaterGammel);
	$("#skjema").addEventListener("close", () => url && URL.revokeObjectURL(url), { once: true });
}

/**
 * Bildet som skal lagres: nytt bilde, ingen bilde (ved «Fjern bildet») eller det gamle.
 * `slett` er det gamle bildet som kan slettes etter at raden er lagret.
 */
async function bildeVedLagring(form, rad, prefiks) {
	const gammel = rad?.bilde_filnavn ?? null;
	const fil = form.bilde.files[0];
	if (fil) return { bilde: await lagreBilde(fil, prefiks), nytt: true, slett: gammel };
	if (form.fjern_bilde?.checked) return { bilde: null, nytt: false, slett: gammel };
	return { bilde: gammel, nytt: false, slett: null };
}

function åpneDialog(html) {
	$("#skjema-innhold").innerHTML = html;
	$("#skjema").showModal();
	skjemaBilder.fyll($("#skjema-innhold"));
	const form = $("#skjema form");
	$("[data-avbryt]", form).addEventListener("click", () => $("#skjema").close());
	return form;
}

/** «+ Logg fangst», eller «Rediger fangst» når rad er gitt. vann kan være null (fra Min logg). */
export function åpneFangstSkjema(vann, rad = null) {
	const redigerer = !!rad;
	const verdi = (k) => esc(rad?.[k] ?? "");
	const erDelt = redigerer && rad.delt_vekt_gram != null;
	const form = åpneDialog(`<form class="skjema" novalidate>
		<h2>${redigerer ? "Rediger fangst" : "Logg fangst"}</h2>
		<label class="felt">Vann ${vannValg(vann?.id, rad)}</label>
		<label class="felt">Tidspunkt <input type="datetime-local" name="dato" value="${redigerer ? verdi("dato") : lokalNå()}" required></label>
		<label class="felt">Art <input name="art" list="arter" required autocomplete="off" placeholder="f.eks. Ørret" value="${verdi("art")}"></label>
		${datalist("arter", FERSKVANNSARTER)}${datalist("arter-sjo", SJØ_ARTER)}
		<label class="bryter del-art" hidden><input type="checkbox" name="del_art"> <span></span></label>
		${erDelt ? '<p class="muted">Du har delt denne fangsten. Endringer her sendes ikke til andre.</p>' : ""}
		<div class="to-felt">
			<label class="felt">Vekt (gram) <input type="number" name="vekt_gram" inputmode="numeric" min="1" step="1" placeholder="450" value="${verdi("vekt_gram")}"></label>
			<label class="felt">Lengde (cm) <input type="number" name="lengde_cm" inputmode="decimal" min="1" step="0.5" placeholder="32" value="${verdi("lengde_cm")}"></label>
		</div>
		<p class="minstemaal" role="status" hidden></p>
		<label class="felt">Redskap <input name="redskap" list="redskap" autocomplete="off" placeholder="f.eks. Sluk" value="${verdi("redskap")}"></label>
		${datalist("redskap", REDSKAP)}
		<label class="felt">Vær og vind <input name="vaer_vind" placeholder="f.eks. Overskyet, svak vind fra sørvest" value="${verdi("vaer_vind")}"></label>
		<div class="felt">Fiskeplass
			<div class="gps">
				<button type="button" data-gps>${ikon("sted")} ${redigerer && rad.lat != null ? "Bruk min posisjon i stedet" : "Bruk min posisjon"}</button>
				<span class="gps-status muted">Valgfritt – merker nøyaktig hvor du tok fisken.</span>
			</div>
			<input type="hidden" name="lat" value="${verdi("lat")}"><input type="hidden" name="lng" value="${verdi("lng")}">
		</div>
		${bildeFelt(rad)}
		<label class="felt">Notat <textarea name="notat" rows="3" placeholder="Agn, dybde, hvor i vannet …">${verdi("notat")}</textarea></label>
		<p class="skjema-feil" role="alert" hidden></p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">${redigerer ? "Lagre endringer" : "Lagre fangst"}</button></div>
	</form>`);
	kobleBildeForhåndsvisning(form);

	// Sjøplass: forslag til sjøfisk, og varsel når fisken er fredet eller under minstemålet (Fiskeridirektoratet)
	const minstemål = $(".minstemaal", form);
	const oppdaterSjø = () => {
		const sjø = !!ctx.vann.get(form.vann_id.value)?.sjø;
		form.art.setAttribute("list", sjø ? "arter-sjo" : "arter");
		form.art.placeholder = sjø ? "f.eks. Torsk" : "f.eks. Ørret";
		const tekst = sjø ? underMinstemål(form.art.value, Number(form.lengde_cm.value), form.dato.value || undefined) : "";
		minstemål.textContent = tekst;
		minstemål.hidden = !tekst;
	};
	for (const felt of [form.vann_id, form.art, form.lengde_cm, form.dato]) felt.addEventListener("input", oppdaterSjø);
	form.vann_id.addEventListener("change", oppdaterSjø);
	oppdaterSjø();

	// Del fangsten med andre (eieren 2026-12-21), av som standard: art, sted og dag til fangstrapporten, og
	// i et vann også vekten, til snittet av alle fangster der (eieren 2026-12-31).
	// En art som er ny for stedet, går i tillegg til eierens godkjenning.
	const delArt = $(".del-art", form);
	let nyHer = false;
	const oppdaterDeling = () => {
		const art = delbarArt(form.art.value);
		const v = ctx.vann.get(form.vann_id.value);
		delArt.hidden = !(art && v) || erDelt;
		if (delArt.hidden) return (form.del_art.checked = false);
		const kjente = v.sjø ? arterVedPlassen(v) : v.arter ?? [];
		nyHer = nyArtHer(art, v.id, kjente);
		$("span", delArt).textContent = `${
			v.sjø
				? "Del fangsten med andre: bare art, sted og dag sendes, og den vises i «Fått her siste 7 dager»."
				: "Del fangsten med andre: bare art, sted, dag og vekt sendes. Den vises i «Fått her siste 7 dager», og vekten regnes med i snittvekten for vannet."
		}${
			nyHer ? ` ${art} er ikke registrert ${v.sjø ? "på" : "i"} ${v.navn} fra før; appens eier godkjenner arten før den vises.` : ""
		}`;
	};
	for (const felt of [form.vann_id, form.art]) felt.addEventListener("input", oppdaterDeling);
	form.vann_id.addEventListener("change", oppdaterDeling);
	oppdaterDeling();

	const status = $(".gps-status", form);
	/** Vis lagret posisjon med «Fjern»-knapp. nøyaktighet (meter) kjennes bare for en ny GPS-måling. */
	const visPosisjon = (lat, lng, nøyaktighet) => {
		const pos = `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
		status.innerHTML = `Lagret: ${pos}${nøyaktighet != null ? ` (±${Math.round(nøyaktighet)} m)` : ""} <button type="button" data-fjern-gps class="lenkeknapp">Fjern</button>`;
		$("[data-fjern-gps]", form).addEventListener("click", () => {
			form.lat.value = form.lng.value = "";
			status.textContent = "Ingen posisjon lagres.";
		});
	};
	if (redigerer && rad.lat != null && rad.lng != null) visPosisjon(rad.lat, rad.lng, null);

	$("[data-gps]", form).addEventListener("click", () => {
		if (!("geolocation" in navigator)) return (status.textContent = "Nettleseren støtter ikke posisjon.");
		status.textContent = "Henter posisjon …";
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				form.lat.value = pos.coords.latitude.toFixed(6);
				form.lng.value = pos.coords.longitude.toFixed(6);
				visPosisjon(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
			},
			(err) => (status.textContent = err.code === err.PERMISSION_DENIED ? "Du har ikke gitt tilgang til posisjon." : "Fant ikke posisjonen din."),
			{ enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
		);
	});

	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const feil = $(".skjema-feil", form);
		const art = form.art.value.trim();
		if (!art || !form.dato.value) {
			feil.textContent = "Fyll inn art og tidspunkt.";
			feil.hidden = false;
			return;
		}
		const knapp = $('button[type="submit"]', form);
		const knappTekst = knapp.textContent;
		knapp.disabled = true;
		knapp.textContent = "Lagrer …";
		let bildeInfo = null;
		try {
			bildeInfo = await bildeVedLagring(form, rad, "fangst");
			const v = vannFraSkjema(form, rad);
			const vektGram = tall(form.vekt_gram.value) ? Math.round(tall(form.vekt_gram.value)) : null;
			const deles = form.del_art.checked && !delArt.hidden && v.id;
			const deltVekt = !ctx.vann.get(v.id)?.sjø && vektGram <= MAKS_DELT_VEKT_GRAM ? vektGram : null;
			// Flyttes en delt fangst til et annet vann eller en annen art, er den ikke delt der
			const sammeSted = redigerer && rad.vann_id === v.id && rad.art === art;
			const verdier = [
				v.id,
				v.navn,
				form.dato.value,
				art,
				vektGram,
				tall(form.lengde_cm.value) || null,
				form.redskap.value.trim() || null,
				form.vaer_vind.value.trim() || null,
				tall(form.lat.value),
				tall(form.lng.value),
				bildeInfo.bilde,
				form.notat.value.trim() || null,
				deles ? deltVekt ?? 0 : sammeSted ? rad.delt_vekt_gram ?? null : null,
			];
			if (redigerer) {
				await run(
					`UPDATE fangster SET vann_id = ?, vann_navn = ?, dato = ?, art = ?, vekt_gram = ?, lengde_cm = ?, redskap = ?, vaer_vind = ?,
					 lat = ?, lng = ?, bilde_filnavn = ?, notat = ?, delt_vekt_gram = ? WHERE id = ?`,
					[...verdier, rad.id],
				);
			} else {
				await run(
					`INSERT INTO fangster (vann_id, vann_navn, dato, art, vekt_gram, lengde_cm, redskap, vaer_vind, lat, lng, bilde_filnavn, notat, delt_vekt_gram)
					 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
					verdier,
				);
				beOmVarigLagring();
				visHåv(art);
			}
			await merkEndret();
			await slettBilde(bildeInfo.slett).catch(() => {});
			$("#skjema").close();
			ctx.toast(`${redigerer ? "Fangsten er oppdatert." : `Fangst lagret: ${art}${v.navn ? ` i ${v.navn}` : ""}.`}${deles ? (nyHer ? " Arten sendes til godkjenning." : " Fangsten er delt.") : ""}`);
			if (deles)
				meldArt({ art: delbarArt(art), sted: v.id, stedsnavn: v.navn, dag: form.dato.value.slice(0, 10), ny: nyHer, vekt_gram: deltVekt })
					.then(() => hentFellesArter(true))
					.then(() => ctx.påDelt());
			await ctx.påEndring({ fane: "fangster" });
		} catch (err) {
			if (bildeInfo?.nytt) await slettBilde(bildeInfo.bilde).catch(() => {}); // ikke la et bilde bli liggende uten rad
			feil.textContent = `Klarte ikke lagre: ${err.message}`;
			feil.hidden = false;
			knapp.disabled = false;
			knapp.textContent = knappTekst;
		}
	});
}

/** «+ Ny erfaring», eller «Rediger erfaring» når rad er gitt. */
export function åpneErfaringSkjema(vann, rad = null) {
	const redigerer = !!rad;
	const verdi = (k) => esc(rad?.[k] ?? "");
	const form = åpneDialog(`<form class="skjema" novalidate>
		<h2>${redigerer ? "Rediger erfaring" : "Ny erfaring"}</h2>
		<label class="felt">Vann ${vannValg(vann?.id, rad)}</label>
		<label class="felt">Dato <input type="date" name="dato" value="${redigerer ? verdi("dato") : lokalNå().slice(0, 10)}" required></label>
		<label class="felt">Tittel <input name="tittel" required placeholder="f.eks. Best fra odden på østsiden" value="${verdi("tittel")}"></label>
		<label class="felt">Beste vindretning <input name="vindretning_tips" list="vindretning" autocomplete="off" placeholder="f.eks. Sørvest" value="${verdi("vindretning_tips")}"></label>
		${datalist("vindretning", VINDRETNING)}
		<label class="felt">Tips <textarea name="tekst" rows="5" placeholder="Fiskeplasser, adkomst, parkering, dybde, agn …">${verdi("tekst")}</textarea></label>
		${bildeFelt(rad)}
		<p class="skjema-feil" role="alert" hidden></p>
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">${redigerer ? "Lagre endringer" : "Lagre erfaring"}</button></div>
	</form>`);
	kobleBildeForhåndsvisning(form);

	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const feil = $(".skjema-feil", form);
		const tittel = form.tittel.value.trim();
		if (!tittel || !form.dato.value) {
			feil.textContent = "Fyll inn tittel og dato.";
			feil.hidden = false;
			return;
		}
		const knapp = $('button[type="submit"]', form);
		const knappTekst = knapp.textContent;
		knapp.disabled = true;
		knapp.textContent = "Lagrer …";
		let bildeInfo = null;
		try {
			bildeInfo = await bildeVedLagring(form, rad, "erfaring");
			const v = vannFraSkjema(form, rad);
			const verdier = [v.id, v.navn, form.dato.value, tittel, form.tekst.value.trim() || null, form.vindretning_tips.value.trim() || null, bildeInfo.bilde];
			if (redigerer) {
				await run(
					`UPDATE erfaringer SET vann_id = ?, vann_navn = ?, dato = ?, tittel = ?, tekst = ?, vindretning_tips = ?, bilde_filnavn = ? WHERE id = ?`,
					[...verdier, rad.id],
				);
			} else {
				await run(`INSERT INTO erfaringer (vann_id, vann_navn, dato, tittel, tekst, vindretning_tips, bilde_filnavn) VALUES (?, ?, ?, ?, ?, ?, ?)`, verdier);
				beOmVarigLagring();
			}
			await merkEndret();
			await slettBilde(bildeInfo.slett).catch(() => {});
			$("#skjema").close();
			ctx.toast(redigerer ? "Erfaringen er oppdatert." : "Erfaringen er lagret.");
			await ctx.påEndring({ fane: "erfaringer" });
		} catch (err) {
			if (bildeInfo?.nytt) await slettBilde(bildeInfo.bilde).catch(() => {});
			feil.textContent = `Klarte ikke lagre: ${err.message}`;
			feil.hidden = false;
			knapp.disabled = false;
			knapp.textContent = knappTekst;
		}
	});
}

// ---------- Fangstpunkter på kartet ----------
export async function tegnFangstpunkt() {
	if (fangstLag) {
		fangstLag.remove();
		fangstLag = null;
	}
	if (!$("#vis-fangstpunkt").checked) return;
	const rader = await query("SELECT id, art, dato, vekt_gram, lengde_cm, vann_navn, lat, lng FROM fangster WHERE lat IS NOT NULL AND lng IS NOT NULL");
	fangstLag = L.layerGroup(
		rader.map((f) =>
			L.marker([f.lat, f.lng], {
				icon: L.divIcon({ className: "fangst-pin", html: ikon("fisk", 16), iconSize: [22, 22], iconAnchor: [11, 11] }),
				keyboard: false,
				zIndexOffset: 3000,
			}).bindTooltip(`${esc(f.art)}${målAv(f) ? ` · ${esc(målAv(f))}` : ""}<br>${esc(visDato(f.dato))}${f.vann_navn ? ` · ${esc(f.vann_navn)}` : ""}`, {
				direction: "top",
				offset: [0, -10],
			}),
		),
	).addTo(ctx.map);
	if (!rader.length) ctx.toast("Ingen fangster med lagret posisjon ennå. Bruk «Bruk min posisjon» når du logger.");
}

// ---------- Min logg ----------
const loggBilder = bildeGruppe();

// ---------- Sesongmål ----------
// Lagres i meta-tabellen som «maal:ÅR» = {"turer": n, "fisk": n}, og tas med i backupen.
async function hentMål(år) {
	const [rad] = await query("SELECT verdi FROM meta WHERE nokkel = ?", [`maal:${år}`]);
	try {
		return rad ? JSON.parse(rad.verdi) : null;
	} catch {
		return null;
	}
}

async function åpneMålSkjema(år) {
	const mål = await hentMål(år);
	const form = åpneDialog(`<form class="skjema" novalidate>
		<h2>Mål for ${år}</h2>
		<p class="muted">Sett ett eller begge målene. La feltet stå tomt hvis du ikke vil ha mål for det. En fisketur er en dag du har logget fangst eller erfaring.</p>
		<label class="felt">Antall fisketurer <input type="number" name="turer" min="1" max="366" inputmode="numeric" value="${esc(mål?.turer ?? "")}" placeholder="f.eks. 20"></label>
		<label class="felt">Antall fisk <input type="number" name="fisk" min="1" max="9999" inputmode="numeric" value="${esc(mål?.fisk ?? "")}" placeholder="f.eks. 30"></label>
		<p class="skjema-feil" role="alert" hidden></p>
		${mål ? `<button type="button" class="lenke-knapp" data-fjern-maal>Fjern målene</button>` : ""}
		<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Avbryt</button><button type="submit">Lagre mål</button></div>
	</form>`);
	const ferdig = async (tekst) => {
		await merkEndret();
		$("#skjema").close();
		ctx.toast(tekst);
		await visMinLogg();
	};
	$("[data-fjern-maal]", form)?.addEventListener("click", async () => {
		await run("DELETE FROM meta WHERE nokkel = ?", [`maal:${år}`]);
		await ferdig("Målene er fjernet.");
	});
	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const heltall = (v) => (v === "" ? null : Math.round(Number(v)));
		const turer = heltall(form.turer.value);
		const fisk = heltall(form.fisk.value);
		const feil = $(".skjema-feil", form);
		if ([turer, fisk].some((n) => n !== null && !(n >= 1)) || (turer === null && fisk === null)) {
			feil.textContent = "Skriv inn minst ett mål (et tall fra 1 og oppover).";
			feil.hidden = false;
			return;
		}
		await settMeta(`maal:${år}`, JSON.stringify({ turer, fisk }));
		await ferdig("Målet er lagret.");
	});
}

// ---------- Årsoppsummering ----------
async function åpneÅrsoppsummering(år) {
	const [fangster, erfaringer] = await Promise.all([query("SELECT * FROM fangster"), query("SELECT * FROM erfaringer")]);
	const årene = årMedData(fangster, erfaringer);
	const o = årsoppsummering({ fangster, erfaringer, vann: ctx.vann, år });
	const mål = await hentMål(år);
	const fremdrift = målFremdrift(mål, { turer: o.turer, fisk: o.fisk });
	const målTekst = [fremdrift.turer && `${fremdrift.turer.verdi} av ${fremdrift.turer.mål} fisketurer`, fremdrift.fisk && `${fremdrift.fisk.verdi} av ${fremdrift.fisk.mål} fisk`]
		.filter(Boolean)
		.join(" og ");
	const målNådd = (fremdrift.turer?.nådd ?? true) && (fremdrift.fisk?.nådd ?? true);
	const kort = (navn, tall, tekst) => `<div class="opps-kort"><span aria-hidden="true">${ikon(navn, 26)}</span><b>${tall}</b><small>${tekst}</small></div>`;

	$("#skjema-innhold").innerHTML = `<div class="skjema årsoppsummering">
		<h2>Året ditt på vannet ${år}</h2>
		${årene.length > 1 ? `<div class="år-valg" role="group" aria-label="Velg år">${årene.map((å) => `<button type="button" data-aar="${å}" aria-pressed="${å === år}">${å}</button>`).join("")}</div>` : ""}
		${
			o.turer
				? `<div class="opps-rutenett">
				${kort("støvel", o.turer, o.turer === 1 ? "fisketur" : "fisketurer")}
				${kort("fisk", o.fisk, "fisk")}
				${kort("vekt", o.totalVekt ? esc(vekt(o.totalVekt)) : "–", "totalt")}
				${kort("kart", o.vann, o.nyeVann ? `vann, ${o.nyeVann} nye` : "vann")}
			</div>
			${mål && målTekst ? `<p class="opps-mål${målNådd ? " nådd" : ""}">${ikon("mål")} Mål: ${målTekst}.${målNådd ? " Du nådde målet!" : ""}</p>` : ""}
			<ul class="opps-liste">
				${o.største ? `<li>${ikon("pokal")} Største fisk: <b>${esc(o.største.art)}</b> ${esc(målAv(o.største) || "")}${o.største.vann_navn ? ` i ${esc(o.største.vann_navn)}` : ""}, ${esc(visDato(o.største.dato))}</li>` : ""}
				${o.arter.length ? `<li>${ikon("lupe")} Arter: ${o.arter.map((a) => `${esc(a.art)} (${a.n})`).join(", ")}</li>` : ""}
				${o.besteMåned ? `<li>${ikon("kalender")} Beste måned: <b>${MÅNEDER[o.besteMåned.måned]}</b> med ${o.besteMåned.turer} ${o.besteMåned.turer === 1 ? "tur" : "turer"}</li>` : ""}
				${o.mestBesøkt ? `<li>${ikon("sted")} Favorittvann: <b>${esc(o.mestBesøkt.navn)}</b> (${o.mestBesøkt.turer} ${o.mestBesøkt.turer === 1 ? "tur" : "turer"})</li>` : ""}
				${o.lengsteUkerekke > 1 ? `<li>${ikon("flamme")} Lengste rekke: ${o.lengsteUkerekke} uker på rad</li>` : ""}
				<li>${ikon("kalender")} Første tur ${esc(visDato(o.førsteTur))}, siste tur ${esc(visDato(o.sisteTur))}</li>
			</ul>
			${o.merker.length ? `<h3>Merker tatt i ${år}</h3><ul class="merker">${o.merker.map((m) => `<li class="merke oppnådd"><span class="merke-ikon">${ikon(m.ikon, 30)}</span><strong>${esc(m.navn)}</strong><small>${esc(visDato(m.dato))}</small></li>`).join("")}</ul>` : ""}`
				: `<p class="tom">Ingen fisketurer logget i ${år}.</p>`
		}
		<div class="skjema-knapper"><button type="button" data-avbryt>Lukk</button></div>
	</div>`;
	const rot = $("#skjema-innhold");
	$("[data-avbryt]", rot).addEventListener("click", () => $("#skjema").close());
	rot.querySelectorAll("[data-aar]").forEach((b) => b.addEventListener("click", () => åpneÅrsoppsummering(Number(b.dataset.aar))));
	if (!$("#skjema").open) $("#skjema").showModal();
}

// ---------- Nye merker og nådde mål (animasjon) ----------
// Et merke eller sesongmål som er nytt siden sist «Min logg» ble vist, spretter inn med et glimt
// (eieren 2026-12-18). Hva som allerede er feiret, huskes i nettleseren (localStorage): det er
// bare pynt, ikke brukerdata, og tas derfor ikke med i backup. Første gang huskes alt som er
// oppnådd uten å feires, så ingen får en regn av gamle merker etter oppdateringen.

const FEIRET_NØKKEL = "feirede-merker";

/**
 * Hvilke av `oppnådd` (id-er for merker, nådde mål og rekorder) som ikke er feiret før, og hva som
 * var feiret før denne gangen. Lagrer samtidig alle som feiret. Gir tomme sett når lagringen ikke
 * virker.
 */
function nyeÅFeire(oppnådd) {
	try {
		const lagret = localStorage.getItem(FEIRET_NØKKEL);
		const før = new Set(lagret ? JSON.parse(lagret) : oppnådd);
		const nye = new Set(oppnådd.filter((id) => !før.has(id)));
		localStorage.setItem(FEIRET_NØKKEL, JSON.stringify([...new Set([...før, ...oppnådd])]));
		return { nye, før };
	} catch {
		return { nye: new Set(), før: new Set() };
	}
}

/** Krone og bølge rundt fisken som slo rekorden (utformingen i style.css under «Ny rekord»). */
const REKORD_PYNT = `<svg class="rekord-krone" viewBox="0 0 24 16" aria-hidden="true"><path d="M2 14 L3.5 4 L8.5 9 L12 2 L15.5 9 L20.5 4 L22 14 Z"/><circle cx="3.5" cy="3.5" r="1.6"/><circle cx="12" cy="1.8" r="1.6"/><circle cx="20.5" cy="3.5" r="1.6"/></svg>
	<svg class="rekord-bølge" viewBox="0 0 80 10" aria-hidden="true"><path d="M0 5 Q5 1 10 5 T20 5 T30 5 T40 5 T50 5 T60 5 T70 5 T80 5"/></svg>`;

/** Id for rekorden (største fisk) i en art: arten og fangstens rad-id. */
const rekordId = (f) => `rekord:${f.art.trim().toLowerCase()}:${f.id}`;

/**
 * En rekord feires bare når den slår en rekord som var feiret før i samme art, og fangsten er
 * nyere (høyere rad-id). Den første fisken av en art er ikke en rekord, og sletter man rekordfisken,
 * feires ikke den som overtar.
 */
function erNyRekord(f, { nye, før }) {
	const id = rekordId(f);
	if (!nye.has(id)) return false;
	const prefiks = id.slice(0, id.lastIndexOf(":") + 1);
	return [...før].some((x) => x.startsWith(prefiks) && Number(x.slice(prefiks.length)) < f.id);
}

/** Topptellingen i Min logg: antall av alle, fremdrift og de sist besøkte toppene. */
function topptellingHtml({ besøkt, totalt, liste }) {
	const siste = liste.slice(0, TOPPER_I_LOGGEN);
	return `<h3>Topper du har vært på</h3>
		<p class="vann-samling"><b>${besøkt}</b> av ${totalt} topper <span class="muted">· gull trekant på kartet når «Topper» er på</span></p>
		<div class="fremdrift fremdrift-topp" aria-hidden="true"><span style="width:${Math.round((besøkt / Math.max(1, totalt)) * 100)}%"></span></div>
		${
			siste.length
				? `<ol class="beste-vann topp-liste">${siste
						.map((x) => `<li>${x.topp ? `<a href="#topp-${esc(x.id)}" data-gaa-til-topp="${esc(x.id)}">${esc(x.navn)}</a>` : esc(x.navn ?? "Ukjent topp")} <span class="muted">${esc(visDato(x.sist))}${x.ganger > 1 ? ` · ${x.ganger} ganger` : ""}</span></li>`)
						.join("")}</ol>`
				: `<p class="muted">Slå på «Topper og topptelling» under turikonet oppe til høyre i kartet, trykk på en topp og velg «Jeg har vært her».</p>`
		}`;
}

/** Tegner «Felles toppliste» i Min logg på nytt (etter henting, påmelding eller avmelding). */
function tegnToppliste() {
	const el = $("#logg-content [data-toppliste]");
	if (el && !el.querySelector("details[open]")) el.outerHTML = topplisteHtml(Number(el.dataset.toppliste));
}

document.addEventListener("click", async (e) => {
	const med = e.target.closest("[data-toppliste-med]");
	const av = e.target.closest("[data-toppliste-av]");
	if (!med && !av) return;
	const seksjon = (med ?? av).closest("[data-toppliste]");
	const antall = Number(seksjon.dataset.toppliste);
	let svar;
	if (med) {
		const navn = seksjon.querySelector("[name=kallenavn]").value.trim();
		if (navn.length < 2) return ctx.toast("Skriv et kallenavn på minst to tegn.");
		med.disabled = true;
		svar = await meldToppliste({ navn, antall });
		med.disabled = false;
	} else {
		// To trykk, så du ikke melder deg av ved et uhell
		if (!av.dataset.bekreft) {
			av.dataset.bekreft = "1";
			av.textContent = "Trykk igjen for å melde deg av";
			return;
		}
		svar = await meldAvToppliste();
	}
	ctx.toast(svar.melding);
	if (!svar.ok) return;
	await hentToppliste();
	seksjon.outerHTML = topplisteHtml(antall);
});

export async function visMinLogg() {
	const el = $("#logg-content");
	const [fangster, erfaringer, toppbesøk, toppData] = await Promise.all([
		query("SELECT * FROM fangster ORDER BY dato DESC"),
		query("SELECT * FROM erfaringer ORDER BY dato DESC, id DESC"),
		query("SELECT topp_id, topp_navn, dato FROM toppbesok").catch(() => []),
		lastTopper(),
	]);
	const topptelling = toppData ? toppTelling(toppData.topper, toppbesøk) : null;

	// Største fisk per art: vekt først, ellers lengde
	const største = new Map();
	for (const f of fangster) {
		const n = f.art.trim().toLowerCase();
		const b = største.get(n);
		const større = !b || (f.vekt_gram ?? 0) > (b.vekt_gram ?? 0) || ((f.vekt_gram ?? 0) === (b.vekt_gram ?? 0) && (f.lengde_cm ?? 0) > (b.lengde_cm ?? 0));
		if (større) største.set(n, f);
	}
	const perVann = new Map();
	for (const f of fangster) if (f.vann_navn) perVann.set(f.vann_id, { navn: f.vann_navn, id: f.vann_id, n: (perVann.get(f.vann_id)?.n ?? 0) + 1 });
	const besteVann = [...perVann.values()].sort((a, b) => b.n - a.n).slice(0, 3);
	const totalVekt = fangster.reduce((s, f) => s + (f.vekt_gram ?? 0), 0);
	const år = new Date().getFullYear();
	const stat = statistikk({ fangster, erfaringer, vann: ctx.vann, år });
	const merker = beregnMerker({ fangster, erfaringer, vann: ctx.vann });
	const antallMerker = merker.filter((m) => m.oppnådd).length;
	const flestTurer = Math.max(1, ...stat.turerPerMåned);
	const mål = await hentMål(år);
	const fremdrift = målFremdrift(mål, { turer: stat.turerIÅr, fisk: stat.fiskIÅr });
	const målId = (navn) => `mål-${år}-${navn}`;
	const feiret = nyeÅFeire([
		...merker.filter((m) => m.oppnådd).map((m) => m.id),
		...[["Fisketurer", fremdrift.turer], ["Fisk", fremdrift.fisk]].filter(([, d]) => d?.nådd).map(([navn]) => målId(navn)),
		...[...største.values()].map(rekordId),
	]);
	const { nye } = feiret;
	let nyNr = 0;
	/** Klasse og rekkefølge (for forsinkelsen) for et merke eller mål som skal feires nå. */
	const feiring = (id) => (nye.has(id) ? { klasse: " nytt", stil: ` style="--nytt-nr:${nyNr++}"` } : { klasse: "", stil: "" });
	const målLinje = (navn, d) => {
		if (!d) return "";
		const f = feiring(målId(navn));
		return `<div class="mål-linje${d.nådd ? " nådd" : ""}${f.klasse}"${f.stil}><span>${navn}: <b>${d.verdi}</b> av ${d.mål}${d.nådd ? " ✓ Nådd!" : ""}</span><div class="fremdrift" aria-hidden="true"><span style="width:${d.prosent}%"></span></div></div>`;
	};
	const årene = årMedData(fangster, erfaringer);
	// I desember og januar vises oppsummeringen tydelig; i januar for året som nettopp er slutt
	const måned = new Date().getMonth();
	const oppsummeringsÅr = måned === 0 && årene.includes(år - 1) ? år - 1 : årene.includes(år) ? år : årene[0];

	const tidslinje = [...fangster.map((f) => ({ t: f.dato, html: fangstKort(f, { visVann: true }) })), ...erfaringer.map((e) => ({ t: e.dato, html: erfaringKort(e, { visVann: true }) }))]
		.sort((a, b) => (a.t < b.t ? 1 : -1))
		.map((x) => x.html)
		.join("");

	// Tom logg: en vennlig oppfordring i stedet for fire nuller og en tom graf
	const tom = !fangster.length && !erfaringer.length;

	loggBilder.frigi();
	el.innerHTML = `
		<div class="logg-knapper">
			<button type="button" class="knapp-stor" data-ny="fangst">+ Logg fangst</button>
			<button type="button" class="knapp-stor sekundær" data-ny="erfaring">+ Ny erfaring</button>
		</div>
		${
			tom
				? `<div class="logg-tom">${ikon("fisk", 34)}<strong>Ingen fangster ennå</strong>
			<p>Logg din første fangst, så kommer tallene, grafen over turene og merkene dine her.</p></div>`
				: ""
		}
		<div class="stat-rad"${tom ? " hidden" : ""}>
			<div class="stat"><b>${fangster.length}</b><span>fisk</span></div>
			<div class="stat"><b>${totalVekt ? esc(vekt(totalVekt)) : "–"}</b><span>totalt</span></div>
			<div class="stat"><b>${perVann.size}</b><span>vann</span></div>
			<div class="stat"><b>${stat.turer}</b><span>fisketurer</span></div>
		</div>
		<h3${tom ? " hidden" : ""}>${år}</h3>
		<p class="år-tall"${tom ? " hidden" : ""}><b>${stat.turerIÅr}</b> ${stat.turerIÅr === 1 ? "fisketur" : "fisketurer"} · <b>${stat.fiskIÅr}</b> fisk${stat.lengsteUkerekke > 1 ? ` · lengste rekke <b>${stat.lengsteUkerekke}</b> uker på rad` : ""}</p>
		<div class="måned-graf"${tom ? " hidden" : ""} role="img" aria-label="Fisketurer per måned i ${år}: ${stat.turerPerMåned.map((n, i) => `${MÅNEDER[i]} ${n}`).join(", ")}">
			${stat.turerPerMåned
				.map((n, i) => `<div class="måned"><span class="søyle" style="height:${Math.round((n / flestTurer) * 100)}%">${n || ""}</span><small>${MÅNEDER[i].slice(0, 1)}</small></div>`)
				.join("")}
		</div>
		<div class="sesongmål">
			${
				fremdrift.turer || fremdrift.fisk
					? `${målLinje("Fisketurer", fremdrift.turer)}${målLinje("Fisk", fremdrift.fisk)}<button type="button" class="lenke-knapp" data-sett-maal="${år}">Endre mål</button>`
					: `<button type="button" class="knapp-stor sekundær" data-sett-maal="${år}">${ikon("mål")} Sett mål for ${år}</button>`
			}
		</div>
		${
			oppsummeringsÅr
				? `<button type="button" class="knapp-stor${måned === 11 || måned === 0 ? "" : " sekundær"} årsknapp" data-aarsoppsummering="${oppsummeringsÅr}">${ikon("kalender")} Årsoppsummering ${oppsummeringsÅr}</button>`
				: ""
		}
		<h3>Vann du har fisket i</h3>
		<p class="vann-samling"><b>${stat.fiskedeVann}</b> av ${stat.antallVann} vann <span class="muted">· vises med lilla ring på kartet</span></p>
		<div class="fremdrift" aria-hidden="true"><span style="width:${Math.round((stat.fiskedeVann / Math.max(1, stat.antallVann)) * 100)}%"></span></div>
		${topptelling ? topptellingHtml(topptelling) + topplisteHtml(topptelling.besøkt) : ""}
		<h3>Merker <span class="muted">${antallMerker} av ${merker.length}</span></h3>
		<ul class="merker">${merker
			.map((m) => [m, feiring(m.id)])
			.map(
				([m, f]) => `<li class="merke${m.oppnådd ? " oppnådd" : ""}${f.klasse}"${f.stil} title="${esc(m.tekst)}">
					<span class="merke-ikon">${ikon(m.ikon, 30)}</span>
					<strong>${esc(m.navn)}</strong>
					<small>${m.oppnådd ? esc(visDato(m.dato)) : `${esc(m.tekst)} · ${m.verdi}/${m.mål}`}</small>
				</li>`,
			)
			.join("")}</ul>
		<p class="muted">En fisketur er en dag du har logget fangst eller erfaring. Alt regnes ut på telefonen din og deles ikke med noen.</p>
		${
			største.size
				? `<h3>Største fisk per art</h3><ul class="rekorder">${[...største.values()]
						.sort((a, b) => (b.vekt_gram ?? 0) - (a.vekt_gram ?? 0))
						.map((f) =>
							erNyRekord(f, feiret)
								? `<li class="rekord ny-rekord"><span class="rekord-fisk">${artSvg(f.art, 64)}${REKORD_PYNT}</span><div><strong>${esc(f.art)}</strong> ${esc(målAv(f) || "–")} <span class="rekord-merke">Ny rekord!</span><small>${esc(visDato(f.dato))}${f.vann_navn ? ` · ${esc(f.vann_navn)}` : ""}</small></div></li>`
								: `<li class="rekord">${artSvg(f.art, 64)}<div><strong>${esc(f.art)}</strong> ${esc(målAv(f) || "–")}<small>${esc(visDato(f.dato))}${f.vann_navn ? ` · ${esc(f.vann_navn)}` : ""}</small></div></li>`)
						.join("")}</ul>`
				: ""
		}
		${
			besteVann.length
				? `<h3>Beste vann</h3><ol class="beste-vann">${besteVann
						.map((v) => `<li><a href="#vann-${esc(v.id)}" data-gaa-til="${esc(v.id)}">${esc(v.navn)}</a> <span class="muted">${v.n} fisk</span></li>`)
						.join("")}</ol>`
				: ""
		}
		<h3>Tidslinje</h3>
		<div class="tidslinje">${tidslinje || `<p class="tom">Loggen er tom. Trykk «+ Logg fangst» når du får fisk!</p>`}</div>
		<section class="innstillinger">
			<h3>Backup</h3>
			<div class="backup-status"></div>
			<p class="muted">Loggen og bildene ligger bare i denne nettleseren på denne enheten. Ta backup jevnlig – sletter du nettleserdata, forsvinner de.</p>
			<div class="logg-knapper">
				<button type="button" class="knapp-stor sekundær" data-eksporter>${ikon("lagre")} Eksporter backup (.zip)</button>
				<label class="knapp-stor sekundær filknapp">${ikon("hent")} Gjenopprett fra backup<input type="file" accept=".zip,application/zip" data-importer hidden></label>
				<button type="button" class="knapp-stor sekundær" data-overforing>${ikon("telefon")} Flytt til ny telefon</button>
			</div>
			<p class="muted lagring-info"></p>
			<h3>Varig lagring</h3>
			<div class="varig-lagring"></div>
		</section>`;
	loggBilder.fyll(el);
	visLagringsinfo($(".lagring-info", el));
	visBackupStatus($(".backup-status", el));
	visVarigLagring($(".varig-lagring", el));
	// Topplisten kommer fra nettet: send tallet ditt om det er endret, og tegn lista når den er hentet
	if (topptelling) oppdaterToppliste(topptelling.besøkt).then(hentToppliste).then((ny) => ny && tegnToppliste());
}

async function visBackupStatus(el) {
	const { sistBackup, trengerBackup, sistEndret } = await backupStatus();
	if (!sistEndret && !sistBackup) return (el.innerHTML = "");
	el.innerHTML = trengerBackup
		? `<p class="backup-varsel" role="status"><span class="varsel-ikon" aria-hidden="true">!</span>
			Du har endringer som ikke er tatt backup av.${sistBackup ? ` Siste backup: ${esc(siden(sistBackup))}.` : " Du har ikke tatt backup ennå."}</p>`
		: `<p class="backup-ok">✓ Backup er oppdatert (${esc(siden(sistBackup))}).</p>`;
}

/** Knapp som ber nettleseren om varig lagring, og viser svaret. */
async function visVarigLagring(el) {
	if (!navigator.storage?.persist || ctx.lagring === "minne") {
		el.innerHTML = `<p class="muted">Denne nettleseren støtter ikke varig lagring${ctx.lagring === "minne" ? " (privat vindu?)" : ""}. Ta backup jevnlig.</p>`;
		return;
	}
	const på = await navigator.storage.persisted().catch(() => false);
	if (på) {
		el.innerHTML = `<p class="backup-ok">✓ Varig lagring er på – nettleseren sletter ikke loggen når det blir lite plass.</p>`;
		return;
	}
	el.innerHTML = `<p class="muted">Uten varig lagring kan nettleseren slette loggen og bildene hvis telefonen får lite plass.</p>
		<button type="button" class="knapp-stor sekundær" data-varig-lagring>${ikon("lås")} Slå på varig lagring</button>
		<p class="varig-svar muted" role="status"></p>`;
	$("[data-varig-lagring]", el).addEventListener("click", async () => {
		const ok = await navigator.storage.persist().catch(() => false);
		if (ok) {
			ctx.toast("Varig lagring er slått på.");
			return visVarigLagring(el);
		}
		$(".varig-svar", el).innerHTML =
			"Nettleseren sa nei. Den avgjør selv – ofte sier den ja når appen er lagt til på hjemskjermen " +
			"(iPhone: Del → «Legg til på Hjem-skjerm»; Android: meny → «Installer app»). Prøv igjen etterpå, og ta backup i mellomtiden.";
	});
}

async function visLagringsinfo(el) {
	const deler = [];
	deler.push(ctx.lagring === "minne" ? "⚠ Data lagres ikke i denne nettleseren (privat vindu?)." : "Lagret lokalt i nettleseren (OPFS).");
	try {
		const { usage, quota } = await navigator.storage.estimate();
		deler.push(`Bruker ${(usage / 1e6).toLocaleString("nb", { maximumFractionDigits: 1 })} MB av ${(quota / 1e9).toLocaleString("nb", { maximumFractionDigits: 1 })} GB.`);
	} catch {
		/* ikke støttet */
	}
	el.textContent = deler.join(" ");
}
