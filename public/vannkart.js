// Vann ifølge Kartverkets topografiske kart (samme kart som appen viser). Brukes til å holde
// lysprikkene i 3D unna vann og til å la veien slutte ved strandkanten i stedet for midt i vannet
// (eieren 2026-12-16). Vi har ikke omriss av vannene, men kartet tegner vann i lyse blåtoner.

/** Kartverkets topografiske kart; {z}/{y}/{x}, samme som i app.js. */
export const KARTVERKET_TOPO_URL = "https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png";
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
 */
export function erVannFarge(r, g, b) {
	return b >= 245 && g >= 220 && b - r >= 18 && r <= 235;
}

/**
 * Om en piksel hører til vann i bred forstand: vannfarge, den nesten hvite, blågrønne kanten rundt
 * navn på vann (ca. RGB 225–251, ≥ 250, ≥ 250), selve den blå teksten (ca. 0, 92, 230) og myr eller
 * bekk (lyseblå skravur, ca. 154, 203, 231; der står det ikke hus). Offentlige bygg er også blå
 * (ca. 90, 135, 222), men har mer rødt og regnes ikke med. Sjekket ved Tjøsvollvatnet, Buadal og
 * Kopervik 2026-12-16.
 */
export function erVannPiksel(r, g, b, medMyr = true) {
	if (erVannFarge(r, g, b)) return true;
	if (g >= 250 && b >= 250 && r >= 225 && r <= 251) return true; // kant rundt navn på vann
	if (r <= 40 && b >= 200) return true; // blå tekst på vann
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

// ---------- Nettleser ----------

/** Kartruter som pikseldata, delt mellom lysprikkene og veien. null hvis ruta ikke kan hentes. */
const kartRuter = new Map();
export function hentKartPiksler(z, x, y, urlMal = KARTVERKET_TOPO_URL) {
	const nøkkel = `${z}/${x}/${y}`;
	if (!kartRuter.has(nøkkel)) {
		kartRuter.set(
			nøkkel,
			(async () => {
				try {
					const url = urlMal.replace("{z}", z).replace("{x}", x).replace("{y}", y);
					const svar = await fetch(url);
					if (!svar.ok) return null;
					const bilde = await createImageBitmap(await svar.blob());
					const lerret = new OffscreenCanvas(FLIS_PX, FLIS_PX);
					const ctx = lerret.getContext("2d", { willReadFrequently: true });
					ctx.drawImage(bilde, 0, 0, FLIS_PX, FLIS_PX);
					return ctx.getImageData(0, 0, FLIS_PX, FLIS_PX).data;
				} catch {
					return null;
				}
			})(),
		);
	}
	return kartRuter.get(nøkkel);
}

/** Om punktet [lng, lat] er åpent vann (uten myr) på zoom z; null hvis kartet ikke kan hentes. */
export async function erVannVed([lng, lat], z) {
	const { x, y, px, py } = rutePiksel(lng, lat, z);
	const data = await hentKartPiksler(z, x, y);
	return data ? erIVann(data, px, py, false) : null;
}
