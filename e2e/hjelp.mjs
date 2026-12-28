// Felles for nettlesertestene: falske svar fra eksterne tjenester og innsamling av feil.
// Alt utenfor appen (kart, flyfoto, høyder, NASA, værvarsel) besvares av testen selv, så testene
// ikke feiler fordi en tjeneste er nede eller treg, og ikke belaster tjenestene.
import { deflateSync } from "node:zlib";
import { crc32 } from "node:zlib";

/** PNG med én farge (RGBA), laget her så testene ikke trenger bildefiler. */
export function lagPng(størrelse, farge) {
	return lagPngAv(størrelse, () => farge);
}

/** Kartrute på land med en rød, stiplet sti hver STI_AVSTAND. pikselrad (rad 16, 48 …), som i Kartverkets kart. */
export const STI_AVSTAND = 32;
export function lagStiKart() {
	return lagPngAv(256, (x, y) => (y % STI_AVSTAND === STI_AVSTAND / 2 && x % 8 < 5 ? [195, 30, 40, 255] : [241, 241, 224, 255]));
}

/** PNG der `farge(x, y)` gir fargen (RGBA) på hver piksel. */
function lagPngAv(størrelse, farge) {
	const bit = (type, data) => {
		const lengde = Buffer.alloc(4);
		lengde.writeUInt32BE(data.length);
		const innhold = Buffer.concat([Buffer.from(type), data]);
		const sum = Buffer.alloc(4);
		sum.writeUInt32BE(crc32(innhold));
		return Buffer.concat([lengde, innhold, sum]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(størrelse, 0);
	ihdr.writeUInt32BE(størrelse, 4);
	ihdr.set([8, 6, 0, 0, 0], 8); // 8 bit, RGBA
	const rader = Array.from({ length: størrelse }, (_, y) => Buffer.from([0, ...Array.from({ length: størrelse }, (_, x) => farge(x, y)).flat()]));
	const data = deflateSync(Buffer.concat(rader));
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bit("IHDR", ihdr), bit("IDAT", data), bit("IEND", Buffer.alloc(0))]);
}

/** Kartflis (land), flyfoto, høyde 0 m i Terrarium-format (128,0,0) og mørk NASA-flis. */
const PNG = {
	kart: lagPng(256, [241, 241, 224, 255]),
	flyfoto: lagPng(256, [70, 90, 60, 255]),
	høyde: lagPng(256, [128, 0, 0, 255]),
	nasa: lagPng(256, [0, 0, 0, 0]),
};

/** Værvarsel på Open-Meteos form: i går, i dag og to dager til, med litt regn og vind fra sørvest. */
export function falskVarsel() {
	const nå = new Date();
	const start = Date.UTC(nå.getUTCFullYear(), nå.getUTCMonth(), nå.getUTCDate() - 1) / 1000;
	const time = Array.from({ length: 96 }, (_, i) => start + i * 3600);
	const fyll = (v) => time.map(() => v);
	return { timezone: "Europe/Oslo", hourly: { time, surface_pressure: time.map((_, i) => 1010 - i * 0.1), temperature_2m: fyll(7), wind_speed_10m: fyll(6), wind_gusts_10m: fyll(16), wind_direction_10m: fyll(225), cloud_cover: fyll(90), precipitation: fyll(1.5) } };
}

/** Tidevann på Kartverkets form: flo og fjære hver sjette time fra nå, rundt 30 cm forskjell. */
function falskTidevann() {
	const nå = Date.now();
	// Fra elleve timer siden, som kilden (døgnet før er med): da er det tider i dag også sent på kvelden
	const nivå = Array.from({ length: 10 }, (_, i) => {
		const tid = new Date(nå + (i * 6 - 11) * 3600 * 1000).toISOString().slice(0, 19) + "+00:00";
		return `<waterlevel value="${i % 2 ? 66 : 94}" time="${tid}" flag="${i % 2 ? "low" : "high"}"/>`;
	});
	return `<tide><locationdata><location name="Stavanger" descr="Fra Stavanger"/><data type="prediction" unit="cm">${nivå.join("")}</data></locationdata></tide>`;
}

/** Kartbildene som Workeren mellomlagrer (worker/fliser.js); testserveren har ikke Workeren. */
const FLIS_PNG = { topo: PNG.kart, terreng: PNG.høyde, nattlys: PNG.nasa, turstier: PNG.nasa };

/** Vær og tidevann via Workeren (worker/vaer.js); testserveren har ikke Workeren. */
const EGNE_VÆRSTIER = ["/api/vaer", "/api/tidevann", "/api/farevarsel"];

/** Svar på alt som ikke er appen selv. Med COEP må svarene tillate bruk fra en annen opprinnelse. */
export async function falskeTjenester(side) {
	const hoder = { "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin" };
	await side.context().route(
		(url) => url.hostname !== "localhost" || url.pathname.startsWith("/fliser/") || EGNE_VÆRSTIER.includes(url.pathname),
		(rute) => {
			const { hostname, pathname } = new URL(rute.request().url());
			const png = (body) => rute.fulfill({ status: 200, contentType: "image/png", headers: hoder, body });
			if (pathname.startsWith("/fliser/")) return png(FLIS_PNG[pathname.split("/")[2]] ?? PNG.kart);
			if (hostname.endsWith("arcgis.com") || hostname.endsWith("arcgisonline.com")) return png(PNG.flyfoto);
			if (pathname === "/api/vaer") return rute.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(falskVarsel()) });
			if (pathname === "/api/farevarsel") return rute.fulfill({ status: 200, contentType: "application/json", body: '{"type":"FeatureCollection","features":[]}' });
			if (pathname === "/api/tidevann") return rute.fulfill({ status: 200, contentType: "text/xml", body: falskTidevann() });
			if (hostname === "vannstand.kartverket.no") return rute.fulfill({ status: 200, contentType: "text/xml", headers: hoder, body: falskTidevann() });
			if (hostname === "api.open-meteo.com") return rute.fulfill({ status: 200, contentType: "application/json", headers: hoder, body: JSON.stringify(falskVarsel()) });
			return rute.fulfill({ status: 204, headers: hoder });
		},
	);
}

/** Samler JavaScript-feil og feil i konsollen, så testene kan kreve at det ikke er noen. */
export function samleFeil(side) {
	const feil = [];
	side.on("pageerror", (e) => feil.push(e.message));
	side.on("console", (m) => {
		if (m.type() === "error") feil.push(m.text());
	});
	return feil;
}

/** Venter til vannene er tegnet i kartet. */
export async function ventPåVann(side) {
	await side.waitForFunction(() => document.querySelectorAll(".leaflet-interactive").length > 50, null, { timeout: 30000 });
}

/** Åpner nedtrekket `navn` i turlista når det er lukket (uten posisjon står turene etter slag). */
export async function åpneTurgruppe(side, navn) {
	const gruppe = side.locator("#turliste-content details").filter({ has: side.locator("summary", { hasText: navn }) });
	await gruppe.waitFor();
	if ((await gruppe.getAttribute("open")) === null) await gruppe.locator("summary").click();
}
