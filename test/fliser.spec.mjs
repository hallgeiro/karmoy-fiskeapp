import { describe, expect, it } from "vitest";
import { FLISKILDER, iOmrådet, lesFlisSti, svarFlis } from "../worker/fliser.js";

/** Flis over Kopervik på zoom 14 (x 8432, y 4822). */
const KOPERVIK = { z: 14, x: 8432, y: 4822 };
const ADRESSE = "https://karmoyfiske.hallgeirolsen.com";

/** Enkel hurtigbuffer i minnet, med samme match/put som Cloudflares caches.default. */
function lagCache() {
	const lager = new Map();
	return {
		lager,
		match: async (req) => lager.get(req.url)?.clone(),
		put: async (req, res) => void lager.set(req.url, res),
	};
}

const bildesvar = () => new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });

describe("lesFlisSti", () => {
	it("leser kilde og z/x/y", () => {
		const f = lesFlisSti("/fliser/topo/14/8432/4822.png");
		expect(f).toMatchObject({ z: 14, x: 8432, y: 4822, kilde: FLISKILDER.topo });
	});
	it("avviser ukjente kilder, for høy zoom og fliser utenfor rutenettet", () => {
		expect(lesFlisSti("/fliser/esri/14/8432/4822.png")).toBeNull();
		expect(lesFlisSti("/fliser/constructor/1/0/0.png")).toBeNull();
		expect(lesFlisSti("/fliser/nattlys/9/0/0.png")).toBeNull();
		expect(lesFlisSti("/fliser/topo/2/4/0.png")).toBeNull();
		expect(lesFlisSti("/fliser/topo/14/8432/4822.jpg")).toBeNull();
	});
});

describe("kildeadressene", () => {
	it("bruker riktig rekkefølge på x og y for hver kilde", () => {
		const { z, x, y } = KOPERVIK;
		expect(FLISKILDER.topo.url(z, x, y)).toBe("https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/14/4822/8432.png");
		expect(FLISKILDER.terreng.url(z, x, y)).toBe("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/8432/4822.png");
		expect(FLISKILDER.nattlys.url(8, 133, 74)).toContain("/GoogleMapsCompatible_Level8/8/74/133.png");
	});
	it("regner WMS-bboxen for kommunens stikart fra flisa", () => {
		const bbox = new URL(FLISKILDER.turstier.url(1, 0, 0)).searchParams.get("BBOX").split(",").map(Number);
		expect(bbox[0]).toBeCloseTo(-20037508.34, 1);
		expect(bbox[1]).toBeCloseTo(0, 1);
		expect(bbox[2]).toBeCloseTo(0, 1);
		expect(bbox[3]).toBeCloseTo(20037508.34, 1);
	});
});

describe("iOmrådet", () => {
	it("tar med Karmøy og lave zoomnivå, men ikke Oslo på høy zoom", () => {
		expect(iOmrådet(KOPERVIK.z, KOPERVIK.x, KOPERVIK.y)).toBe(true);
		expect(iOmrådet(5, 0, 0)).toBe(true);
		expect(iOmrådet(14, 8681, 4766)).toBe(false); // Oslo
	});
});

describe("svarFlis", () => {
	const sti = `/fliser/topo/${KOPERVIK.z}/${KOPERVIK.x}/${KOPERVIK.y}.png`;

	it("henter fra kilden første gang og fra bufferen etterpå", async () => {
		const cache = lagCache();
		const hentet = [];
		const hent = async (url) => (hentet.push(url), bildesvar());
		const ventPå = [];
		const første = await svarFlis(new Request(`${ADRESSE}${sti}?x=1`), { cache, hent, ventPå: (p) => ventPå.push(p) });
		await Promise.all(ventPå);
		expect(første.status).toBe(200);
		expect(første.headers.get("Cache-Control")).toBe(`public, max-age=${FLISKILDER.topo.levetid}, immutable`);
		expect([...cache.lager.keys()]).toEqual([`${ADRESSE}${sti}`]);

		const andre = await svarFlis(new Request(`${ADRESSE}${sti}`), { cache, hent });
		expect(andre.status).toBe(200);
		expect(hentet).toHaveLength(1);
	});

	it("lagrer ikke feil eller svar som ikke er bilder", async () => {
		const cache = lagCache();
		const html = async () => new Response("<html>", { headers: { "Content-Type": "text/html" } });
		expect((await svarFlis(new Request(`${ADRESSE}${sti}`), { cache, hent: html })).status).toBe(502);
		const nede = async () => {
			throw new Error("nede");
		};
		expect((await svarFlis(new Request(`${ADRESSE}${sti}`), { cache, hent: nede })).status).toBe(502);
		expect(cache.lager.size).toBe(0);
	});

	it("sender fliser utenfor Karmøy videre til kilden uten å lagre dem", async () => {
		const cache = lagCache();
		const svar = await svarFlis(new Request(`${ADRESSE}/fliser/topo/14/8681/4766.png`), { cache, hent: async () => bildesvar() });
		expect(svar.status).toBe(302);
		expect(svar.headers.get("Location")).toBe(FLISKILDER.topo.url(14, 8681, 4766));
		expect(cache.lager.size).toBe(0);
	});

	it("svarer 404 på ukjente adresser", async () => {
		expect((await svarFlis(new Request(`${ADRESSE}/fliser/esri/1/0/0.png`))).status).toBe(404);
	});
});
