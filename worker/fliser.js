/**
 * Mellomlagring av kartbilder (eieren 2026-12-21: «kartbildene er statiske»). Appen ber om
 * /fliser/<kilde>/<z>/<x>/<y>.png, og Workeren henter bildet fra kilden første gang og lagrer det i
 * Cloudflares hurtigbuffer. Neste forespørsel (fra hvem som helst i samme datasenter) kommer derfra,
 * og telefonen får lov til å beholde bildet like lenge (Cache-Control).
 *
 * Hvorfor: NASA og kommunens stikart ber nettleseren om aldri å lagre bildene (no-store,
 * must-revalidate), høydedataene ligger i USA, og kommunens stikart tegnes på nytt for hver
 * forespørsel (målt ca. 0,7 s per bilde 2026-12-21). Kartverket lar bildene lagres i 4 døgn.
 *
 * Bare kilder med åpen lisens (se kildetabellen i DESIGN.md). Esris flyfoto går ikke via
 * Workeren: vi har ikke funnet at Esris vilkår tillater at vi lagrer bildene deres.
 *
 * Bare Karmøy med omegn lagres; bilder utenfor sendes videre til kilden (302), så Workeren ikke blir
 * en åpen mellomstasjon for hele verden.
 */

import { SERVER_FLIS_OMRÅDE } from "../public/kommuner.js";
// Bare Karmøy har et stikart som kartbildetjeneste; kilden «turstier» er derfor Karmøys
import { STIKART_WMS } from "../public/kommuner/karmoy.js";

// ---------- Kilder ----------

const DØGN_S = 24 * 3600;
const WEB_MERCATOR_HALV = 20037508.342789244;
const FLIS_PX = 256;

/** Bbox i Web Mercator (meter) for flis z/x/y, til WMS. */
function mercatorBbox(z, x, y) {
	const størrelse = (2 * WEB_MERCATOR_HALV) / 2 ** z;
	const vest = -WEB_MERCATOR_HALV + x * størrelse;
	const nord = WEB_MERCATOR_HALV - y * størrelse;
	return `${vest},${nord - størrelse},${vest + størrelse},${nord}`;
}

/**
 * Kildene. `url` gir kildens adresse for flis z/x/y, `maksZoom` er det høyeste nivået kilden har,
 * og `levetid` (sekunder) er hvor lenge bildet lagres i Cloudflare og på telefonen.
 */
export const FLISKILDER = {
	/** Kartverkets topografiske kart (CC BY 4.0). Oppdateres av og til, derfor 30 døgn. */
	topo: {
		url: (z, x, y) => `https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/${z}/${y}/${x}.png`,
		maksZoom: 18,
		levetid: 30 * DØGN_S,
	},
	/** Høydedata (Terrain Tiles på AWS, åpne data). Endres ikke. */
	terreng: {
		url: (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
		maksZoom: 15,
		levetid: 365 * DØGN_S,
	},
	/** NASA Black Marble / VIIRS nattlys (fritt tilgjengelig). Et ferdig sammenstilt bilde. */
	nattlys: {
		url: (z, x, y) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Night_Lights/default/GoogleMapsCompatible_Level8/${z}/${y}/${x}.png`,
		maksZoom: 8,
		levetid: 365 * DØGN_S,
	},
	/**
	 * Kommunens turkart (Norkart GISLINE WMS), som gåturen leser stiene fra. Adressen og laget står i
	 * public/kommuner/karmoy.js (STIKART_WMS); uten stikart finnes ikke kilden.
	 */
	...(STIKART_WMS && {
		turstier: {
			url: (z, x, y) =>
				`${STIKART_WMS.adresse}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${STIKART_WMS.lag}&STYLES=&SRS=EPSG:3857&BBOX=${mercatorBbox(z, x, y)}&WIDTH=${FLIS_PX}&HEIGHT=${FLIS_PX}&FORMAT=image/png&TRANSPARENT=true`,
			maksZoom: 18,
			levetid: 30 * DØGN_S,
		},
	}),
};

/** Haugalandet med god margin (public/kommuner.js), større enn kartets grenser i appen. */
const LAGRES_OMRÅDE = SERVER_FLIS_OMRÅDE;
/** Bilder på så lave zoomnivå lagres alltid (få bilder, hele landet). */
const ALLTID_LAGRET_ZOOM = 8;
const FLIS_STI = /^\/fliser\/([a-z]+)\/(\d{1,2})\/(\d{1,7})\/(\d{1,7})\.png$/;

// ---------- Ren logikk (testes i test/fliser.spec.mjs) ----------

/** Lengde og bredde (grader) for hjørnet øverst til venstre i flis z/x/y. */
function hjørne(z, x, y) {
	const n = 2 ** z;
	const lng = (x / n) * 360 - 180;
	const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
	return { lng, lat };
}

/** Om flis z/x/y overlapper LAGRES_OMRÅDE. */
export function iOmrådet(z, x, y) {
	if (z <= ALLTID_LAGRET_ZOOM) return true;
	const nv = hjørne(z, x, y);
	const sø = hjørne(z, x + 1, y + 1);
	return nv.lng < LAGRES_OMRÅDE.øst && sø.lng > LAGRES_OMRÅDE.vest && sø.lat < LAGRES_OMRÅDE.nord && nv.lat > LAGRES_OMRÅDE.sør;
}

/**
 * Leser en adresse som /fliser/topo/14/8432/4822.png. Gir { kilde, z, x, y } eller null hvis
 * adressen ikke er en gyldig flis fra en kjent kilde.
 */
export function lesFlisSti(sti) {
	const m = FLIS_STI.exec(sti);
	if (!m) return null;
	const [navn, z, x, y] = [m[1], Number(m[2]), Number(m[3]), Number(m[4])];
	const kilde = FLISKILDER[navn];
	if (!Object.hasOwn(FLISKILDER, navn) || z > kilde.maksZoom) return null;
	if (x >= 2 ** z || y >= 2 ** z) return null;
	return { kilde, z, x, y };
}

// ---------- Forespørselen ----------

const ikkeFunnet = () => new Response("Finnes ikke.", { status: 404, headers: { "Cache-Control": "no-store" } });

/**
 * Svarer på /fliser/*. `cache` er Cloudflares hurtigbuffer (caches.default); den kan byttes ut i testene,
 * og `ventPå` er ctx.waitUntil, så lagringen ikke forsinker svaret.
 * @param {Request} request
 * @param {{ cache?: Cache, ventPå?: (p: Promise<unknown>) => void, hent?: typeof fetch }} [valg]
 */
export async function svarFlis(request, { cache, ventPå = () => {}, hent = fetch } = {}) {
	const url = new URL(request.url);
	const flis = lesFlisSti(url.pathname);
	if (!flis) return ikkeFunnet();
	const { kilde, z, x, y } = flis;
	const kildeUrl = kilde.url(z, x, y);
	if (!iOmrådet(z, x, y)) return Response.redirect(kildeUrl, 302);

	// Nøkkelen er adressen uten «?…», så ingen kan fylle bufferen med varianter av samme bilde
	const nøkkel = new Request(`${url.origin}${url.pathname}`);
	const lagret = await cache?.match(nøkkel);
	if (lagret) return lagret;

	let svar;
	try {
		svar = await hent(kildeUrl);
	} catch {
		return new Response("Kilden svarer ikke.", { status: 502, headers: { "Cache-Control": "no-store" } });
	}
	const type = svar.headers.get("Content-Type") ?? "";
	if (!svar.ok || !type.startsWith("image/")) {
		return new Response("Kilden ga ikke et bilde.", { status: 502, headers: { "Cache-Control": "no-store" } });
	}
	const bilde = new Response(svar.body, {
		status: 200,
		headers: {
			"Content-Type": type,
			"Cache-Control": `public, max-age=${kilde.levetid}, immutable`,
			"Cross-Origin-Resource-Policy": "same-origin",
		},
	});
	if (cache) ventPå(cache.put(nøkkel, bilde.clone()));
	return bilde;
}
