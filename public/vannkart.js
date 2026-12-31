// Vann ifølge Kartverkets topografiske kart (samme kart som appen viser). Brukes til å holde
// lysprikkene i 3D unna vann og til å la veien slutte ved strandkanten i stedet for midt i vannet
// (eieren 2026-12-16). Vi har ikke omriss av vannene, men kartet tegner vann i lyse blåtoner.

/**
 * Kartverkets topografiske kart, hentet via vår egen Worker, som mellomlagrer bildene i Cloudflare
 * (worker/fliser.js). Samme kart som i app.js.
 */
export const KARTVERKET_TOPO_URL = "/fliser/topo/{z}/{x}/{y}.png";
const FLIS_PX = 256;
/**
 * Punktene rundt et sted (piksler) som sjekkes. Ringen på 5 piksler gjør at navn og tall som står
 * skrevet oppå vannet i kartet (f.eks. «Tjøsvoll-vatnet»), også regnes som vann: bokstavene er
 * tynne, så de fleste punktene rundt treffer vannfargen.
 */
const VANN_NABOER = [[0, 0], [-5, -5], [0, -5], [5, -5], [-5, 0], [5, 0], [-5, 5], [0, 5], [5, 5]];
/** Så mange av VANN_NABOER må være vannfarget. */
const VANN_TERSKEL = 4;

// ---------- Ren logikk (testes i test/vannkart.spec.mjs) ----------

/**
 * Om en farge fra Kartverkets topografiske kart er vann. Kartverket tegner sjø og innsjøer i lyse
 * blåtoner (sjø ca. RGB 166,229,255 til 230,255,255, innsjøer ca. 224,254,254); land, myr og hvitt
 * har lite blått i forhold til rødt. Sjekket mot kartruter ved Kopervik, Buadal og Tjøsvoll 2026-12-16.
 * På zoom 16 er innsjøene en grålig blågrønn (ca. 220,242,242), sjekket ved Tjøsvoll og Buadal
 * 2026-12-17; lysene på zoom 16 sto i vannet før den kom med.
 */
export function erVannFarge(r, g, b) {
	if (b >= 245 && g >= 220 && b - r >= 18 && r <= 235) return true;
	return b >= 235 && Math.abs(g - b) <= 3 && b - r >= 15 && r <= 230; // innsjø på zoom 16
}

/**
 * Om en piksel hører til vann i bred forstand: vannfarge, den nesten hvite, blågrønne kanten rundt
 * navn på vann (ca. RGB 225–251, ≥ 250, ≥ 250), selve den blå teksten (ca. 0, 92, 230) og myr eller
 * bekk (lyseblå skravur, ca. 154, 203, 231; der står det ikke hus). Offentlige bygg er også blå
 * (ca. 90, 135, 222), men har mer rødt og regnes ikke med. Sjekket ved Tjøsvollvatnet, Buadal og
 * Kopervik 2026-12-16. På zoom 16 er teksten lysere blå (ca. 55,127,235 til 190,213,248) og kanten
 * rundt går mot innsjøfargen (ca. 233,246,246), sjekket ved Tjøsvollvatnet 2026-12-17.
 */
export function erVannPiksel(r, g, b, medMyr = true) {
	if (erVannFarge(r, g, b)) return true;
	if (g >= 250 && b >= 250 && r >= 225 && r <= 251) return true; // kant rundt navn på vann
	if (r <= 40 && b >= 200) return true; // blå tekst på vann
	if (b >= 230 && b - r >= 50 && b - g >= 33 && r <= 200) return true; // lysere blå tekst på vann (zoom 16), ikke myr
	if (b >= 240 && Math.abs(g - b) <= 1 && b - r >= 5) return true; // kant rundt navn på innsjø (zoom 16)
	return medMyr && Math.abs(r - 154) <= 8 && Math.abs(g - 203) <= 8 && Math.abs(b - 231) <= 8; // myr og bekk
}

/**
 * Om punktet (px, py) i en 256 × 256-kartrute ligger i vann (minst VANN_TERSKEL av naboene).
 * Med `medMyr` (standard, for lysprikkene) regnes myr med; strandkanten for veien bruker bare vann.
 */
export function erIVann(kartData, px, py, medMyr = true) {
	let vann = 0;
	for (const [dx, dy] of VANN_NABOER) {
		const x = Math.max(0, Math.min(FLIS_PX - 1, Math.round(px + dx)));
		const y = Math.max(0, Math.min(FLIS_PX - 1, Math.round(py + dy)));
		const i = (y * FLIS_PX + x) * 4;
		if (erVannPiksel(kartData[i], kartData[i + 1], kartData[i + 2], medMyr)) vann++;
	}
	return vann >= VANN_TERSKEL;
}

/** Kartrute (x, y) og piksel (px, py) for et punkt [lng, lat] på zoom z (Web Mercator). */
export function rutePiksel(lng, lat, z) {
	const n = 2 ** z;
	const fx = ((lng + 180) / 360) * n;
	const φ = (lat * Math.PI) / 180;
	const fy = ((1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2) * n;
	const x = Math.floor(fx);
	const y = Math.floor(fy);
	return { x, y, px: (fx - x) * FLIS_PX, py: (fy - y) * FLIS_PX };
}

/** Nabopikslene (avstand 3) som tettingen av masken ser på. */
const MASKE_NABOER = [[-3, -3], [0, -3], [3, -3], [-3, 0], [3, 0], [-3, 3], [0, 3], [3, 3]];
/** Så mange av MASKE_NABOER må være vann for at en piksel som ikke selv er vannfarget, regnes som vann. */
const MASKE_TETT = 5;
/** Færre vann-naboer enn dette, og en vannfarget piksel er en tynn strek (bekk), ikke vann. */
const MASKE_TYNN = 3;

/**
 * Maske for vannet i en kartrute: RGBA der vann er hvitt og ugjennomsiktig og resten gjennomsiktig.
 * Nattlyset visker ut alt lys under masken. Myr er ikke med (det ga striper i lyset, for myr er
 * skravert i kartet). Piksler som er omgitt av vann, f.eks. de myke kantene på bokstavene i navnet
 * på vannet, tettes, så navnet ikke skinner gjennom. Tynne blå streker (bekker) tas ut, ellers ble de
 * mørke streker gjennom lyset.
 */
export function vannMaske(kartData) {
	const vann = new Uint8Array(FLIS_PX * FLIS_PX);
	for (let p = 0; p < vann.length; p++) vann[p] = erVannPiksel(kartData[p * 4], kartData[p * 4 + 1], kartData[p * 4 + 2], false) ? 1 : 0;
	const maske = new Uint8ClampedArray(kartData.length);
	for (let y = 0; y < FLIS_PX; y++) {
		for (let x = 0; x < FLIS_PX; x++) {
			const p = y * FLIS_PX + x;
			const naboer = omgittAvVann(vann, x, y);
			if (naboer < (vann[p] ? MASKE_TYNN : MASKE_TETT)) continue;
			maske.fill(255, p * 4, p * 4 + 4);
		}
	}
	return maske;
}

/** Hvor mange av MASKE_NABOER rundt (x, y) som er vann; utenfor ruta teller ikke. */
function omgittAvVann(vann, x, y) {
	let n = 0;
	for (const [dx, dy] of MASKE_NABOER) {
		const nx = x + dx;
		const ny = y + dy;
		if (nx >= 0 && ny >= 0 && nx < FLIS_PX && ny < FLIS_PX) n += vann[ny * FLIS_PX + nx];
	}
	return n;
}

// ---------- Nettleser ----------

/** Så mange kartruter hentes samtidig; mange på én gang ga feil fra Kartverket under flyging. */
const MAKS_SAMTIDIGE = 6;
/** Ventetid før ett nytt forsøk når en kartrute ikke kunne hentes. */
const NYTT_FORSØK_MS = 400;
/** En kartrute som ikke er kommet innen dette, regnes som tapt, så den ikke holder plassen i køen. */
const TIDSFRIST_MS = 15000;

let aktive = 0;
const kø = [];
/** Kjører `oppgave` når det er ledig plass blant MAKS_SAMTIDIGE henteforespørsler. */
async function iKø(oppgave) {
	if (aktive >= MAKS_SAMTIDIGE) await new Promise((klar) => kø.push(klar));
	aktive++;
	try {
		return await oppgave();
	} finally {
		aktive--;
		kø.shift()?.();
	}
}

async function hentPiksler(url) {
	const svar = await fetch(url, { signal: AbortSignal.timeout(TIDSFRIST_MS) });
	if (!svar.ok) throw new Error(`Kartverket: HTTP ${svar.status}`);
	const bilde = await createImageBitmap(await svar.blob());
	const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
	const ctx = lerret.getContext("2d", { willReadFrequently: true });
	ctx.drawImage(bilde, 0, 0, FLIS_PX, FLIS_PX);
	return ctx.getImageData(0, 0, FLIS_PX, FLIS_PX).data;
}

/**
 * Kartruter som pikseldata, delt mellom lysprikkene og veien. null hvis ruta ikke kan hentes etter
 * ett nytt forsøk. En feil huskes ikke, så neste gang ruta trengs, hentes den på nytt.
 */
const kartRuter = new Map();
/**
 * Så mange kartruter huskes (ca. 260 kB hver). Før ble alle husket: om natta lager «Fly veien» en
 * nattlys-flis for hvert kartbilde, og etter 20 km lå 573 kartruter (ca. 150 MB) i minnet.
 */
const HUSK_KARTRUTER = 150;
export function hentKartPiksler(z, x, y, urlMal = KARTVERKET_TOPO_URL) {
	// `urlMal` er en mal med {z}/{x}/{y}, eller en funksjon (z, x, y) → adresse (WMS med bbox)
	const nøkkel = `${typeof urlMal === "string" ? urlMal : urlMal.name}|${z}/${x}/${y}`;
	if (!kartRuter.has(nøkkel)) {
		const url = typeof urlMal === "string" ? urlMal.replace("{z}", z).replace("{x}", x).replace("{y}", y) : urlMal(z, x, y);
		const løfte = iKø(async () => {
			try {
				return await hentPiksler(url);
			} catch {
				await new Promise((klar) => setTimeout(klar, NYTT_FORSØK_MS));
				return hentPiksler(url).catch(() => null);
			}
		});
		løfte.then((data) => data || kartRuter.delete(nøkkel));
		kartRuter.set(nøkkel, løfte);
		if (kartRuter.size > HUSK_KARTRUTER) kartRuter.delete(kartRuter.keys().next().value);
		return løfte;
	}
	// Sist brukt bakerst, så den ikke glemmes først
	const løfte = kartRuter.get(nøkkel);
	kartRuter.delete(nøkkel);
	kartRuter.set(nøkkel, løfte);
	return løfte;
}

/** Om punktet [lng, lat] er åpent vann (uten myr) på zoom z; null hvis kartet ikke kan hentes. */
export async function erVannVed([lng, lat], z) {
	const { x, y, px, py } = rutePiksel(lng, lat, z);
	const data = await hentKartPiksler(z, x, y);
	return data ? erIVann(data, px, py, false) : null;
}
