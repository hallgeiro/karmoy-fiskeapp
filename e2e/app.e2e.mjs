// Kartet, infoboksen, Fisketider, Min logg og oppstart uten nett.
import { expect, test } from "@playwright/test";
import { falskeTjenester, lagPng, lagStiKart, samleFeil, STI_AVSTAND, ventPåVann, åpneTurgruppe } from "./hjelp.mjs";

/** Aksnesvatnet: godkjent fiskevann med ørret og gjedde. Grodvatnet har ål (fredet). */
const AKSNES = "s123643";
const GROD = "s730565";
/** Nedre Buadalsvatnet: eieren fant at ruta kom fra feil side (vest er enklere). */
const BUADAL = "s607048";

let feil;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

test("kartet viser vannene og versjonen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator("#versjon")).toContainText(/v1\.0\.\d+/);
});

test("flyfotoet får blått vann der Kartverkets kart har vann, og står urørt over land", async ({ page }) => {
	// Flyfotoet er nesten svart (som sjøen hos Esri); kartet er bare vann vest for Karmøy (flis x < 8430 på nivå 14) og land ellers
	const hoder = { "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin" };
	const bilde = (png) => (rute) => rute.fulfill({ status: 200, contentType: "image/png", headers: hoder, body: png });
	const vann = lagPng(256, [209, 245, 255, 255]);
	const land = lagPng(256, [241, 241, 224, 255]);
	await page.context().route((url) => url.hostname.endsWith("arcgis.com"), bilde(lagPng(256, [2, 12, 10, 255])));
	await page.context().route(
		(url) => url.pathname.startsWith("/fliser/topo/"),
		(rute) => {
			const [z, x] = new URL(rute.request().url()).pathname.split("/").slice(3).map((d) => Number.parseInt(d, 10));
			return bilde(x / 2 ** z < 8430 / 2 ** 14 ? vann : land)(rute);
		},
	);
	await page.addInitScript(() => localStorage.setItem("kartlag", "Flyfoto"));
	await page.goto("/");
	await ventPåVann(page);
	await expect.poll(() => page.locator("img.leaflet-tile-loaded").count()).toBeGreaterThan(3);
	await expect(page.locator("img.leaflet-tile:not(.leaflet-tile-loaded)")).toHaveCount(0);
	// Midtpikselen i hver flis som er lastet: blå i vest, fortsatt svart i øst
	const farger = await page.evaluate(() =>
		[...document.querySelectorAll("img.leaflet-tile-loaded")].map((flis) => {
			const lerret = new OffscreenCanvas(1, 1).getContext("2d");
			lerret.drawImage(flis, 128, 128, 1, 1, 0, 0, 1, 1);
			const { left: venstre, right: høyre } = flis.getBoundingClientRect();
			return { venstre, høyre, farge: [...lerret.getImageData(0, 0, 1, 1).data] };
		}),
	);
	const blå = farger.filter(({ farge: [r, , b] }) => b > r + 40);
	const svart = farger.filter(({ farge: [r, g, b] }) => r + g + b < 60);
	expect(blå.length).toBeGreaterThan(0);
	expect(svart.length).toBeGreaterThan(0);
	expect(blå.length + svart.length).toBe(farger.length);
	expect(Math.max(...blå.map((f) => f.høyre))).toBeLessThanOrEqual(Math.min(...svart.map((f) => f.venstre)) + 1);
});

test("«Vis veien hit» gir rutevalg til ulike sider i en fast boks", async ({ page }) => {
	// Startsted Kopervik; Esri svarer med tre ruter: to fra nord (samme vei) og én fra vest
	await page.addInitScript(() => localStorage.setItem("rute-startsted", JSON.stringify({ lng: 5.307, lat: 59.282 })));
	const rute = (slutt, min) => ({ attributes: { Total_Kilometers: 5, Total_TravelTime: min }, geometry: { paths: [[[5.307, 59.282], slutt]] } });
	await page.context().route(
		(url) => url.hostname === "route-api.arcgis.com",
		(r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ routes: { features: [rute([5.2622, 59.2682], 7.4), rute([5.2622, 59.2682], 7.4), rute([5.2337, 59.2423], 19)] } }) }),
	);
	await page.goto(`/#vann-${BUADAL}`);
	// Appens egen vei er hovedvalget; Google er bare en liten lenke for bilkjøring (eieren 2026-12-21)
	await expect(page.locator("#sheet-content .actions")).not.toContainText("Veibeskrivelse");
	await expect(page.locator("#sheet-content .kjor-lenke a")).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=[\d.]+,[\d.]+&travelmode=driving$/);
	// Statusen står rett under stedsnavnet (eieren 2026-12-22), så veivalget, og «Gode tider» under fiskene i Info-fanen (eieren 2026-12-21)
	await expect(page.locator("#sheet-content .ark-tittel + .status-topp .badge")).toBeVisible();
	await expect(page.locator("#sheet-content .ark-tittel + .status-topp + .vei-valg")).toBeVisible();
	// Knappene står på én linje, og 3D-knappen står ved navnet (eieren 2026-12-21)
	const topper = await page.locator("#sheet-content .vei-valg .vei-knapper button").evaluateAll((k) => k.map((e) => Math.round(e.getBoundingClientRect().top)));
	expect(new Set(topper).size).toBe(1);
	await expect(page.locator("#sheet-content .ark-tittel a[data-se-3d]")).toHaveAttribute("href", new RegExp(`^/3d\\.html\\?vann=${BUADAL}`));
	await expect(page.locator("#sheet-content .arter-blokk + .ft-kort")).toBeVisible();
	await page.click("[data-vei-fra='sist']");
	const boks = page.locator("#rute-boks");
	await expect(boks).toBeVisible();
	await expect(boks).toContainText("Fra vest");
	await expect(boks).toContainText("å gå");
	await boks.getByRole("button", { name: "Annen rute (1 av 2)" }).click();
	await expect(boks).toContainText("Fra nord");
	// 3D får med seg startstedet og rutevalget som vises (eieren 2026-12-18)
	const lenke = new URL(await boks.getByRole("link", { name: "Fly veien i 3D" }).getAttribute("href"), "http://x");
	expect(Object.fromEntries(lenke.searchParams)).toEqual({ vann: BUADAL, fra: "5.307,59.282", rute: "1", fly: "1" });
	await boks.getByRole("button", { name: "Skjul veien" }).click();
	await expect(boks).toBeHidden();
});

test("turer: ingen i kartet før du velger en i turlista, så bare den", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	const turstreker = page.locator('.leaflet-overlay-pane path[stroke="#d9620b"]');
	await expect(turstreker).toHaveCount(0);
	await page.click("#turer-knapp");
	await expect(page.locator("#turliste")).toBeVisible();
	// Uten posisjon står turene etter slag, i lukkede nedtrekk
	await expect(page.locator("#turliste-status")).toContainText("Fant ikke posisjonen din");
	await expect(page.locator("#turliste-content [data-tur-rute]")).toHaveCount(12);
	await expect(page.locator("#turliste-content [data-tur-rute]").first()).toBeHidden();
	await åpneTurgruppe(page, "Merkede turer");
	// Per Evan stien deler stier med to andre ruter; lista åpner likevel akkurat den
	await page.locator("#turliste-content [data-tur-rute]", { hasText: "Per Evan stien" }).click();
	await expect(page.locator("#turliste")).toBeHidden();
	await expect(page.locator("#sheet-content h2")).toHaveText("Per Evan stien");
	await expect(page.locator("#sheet-content .tur-fakta")).toHaveText("4 km · Grønn – enkel · Natursti");
	await expect(page.locator("#sheet-content .tur-andre")).toContainText("Gamle kjerkeveg");
	await expect(page.locator("#sheet-content a[href='/3d.html?tur=236&rute=6&fly=1']")).toHaveText("Fly turen i 3D");
	expect(page.url()).toContain("#tur-236-6");
	// Bare den valgte ruta tegnes (24 biter)
	await expect(turstreker).toHaveCount(24);
	await page.locator("#sheet-content .tur-andre button", { hasText: "Gamle kjerkeveg" }).click();
	await expect(page.locator("#sheet-content h2")).toHaveText("Gamle kjerkeveg");
	// Lukk går tilbake til turlista, ikke helt ut
	await page.click("#sheet .sheet-close");
	await expect(turstreker).toHaveCount(0);
	await expect(page.locator("#sheet")).toBeHidden();
	await expect(page.locator("#turliste")).toBeVisible();
	// Turforslag: regnet ut av appen, med kilden
	await expect(page.locator("#turliste-content [data-forslag]")).toHaveCount(7);
	await åpneTurgruppe(page, "Turforslag");
	await page.click("#turliste-content [data-forslag='martasetra-fra-vea']");
	await expect(page.locator("#sheet-content h2")).toHaveText("Martasetrå fra Vea");
	await expect(page.locator("#sheet-content .tur-fakta")).toContainText("Ca. 3,2 km én vei");
	await expect(page.locator("#sheet-content a[href='/3d.html?forslag=martasetra-fra-vea&fly=1']")).toHaveText("Fly turen i 3D");
	await expect(turstreker).toHaveCount(1);
	expect(page.url()).toContain("#forslag-martasetra-fra-vea");
	// Fra 3D («tilbake») åpnes turen direkte
	await page.goto("/#tur-0");
	await page.reload();
	// Appen starter på nytt: vent på vannene som i de andre testene. Uten det feilet testen to ganger
	// på GitHub (2026-12-21), der oppstarten etter en ny lasting tok over fem sekunder.
	await ventPåVann(page);
	await expect(page.locator("#sheet-content h2")).toHaveText("Fotvatnet rundt");
	await expect(page.locator("#sheet-content .tur-vedlikehold")).toContainText("Friluftsrådet vest");
	await expect(page.locator("#sheet-content a[href='/3d.html?tur=0']")).toBeVisible();
});

test("turer: en lang tur fyller plassen i kartet og synes i sin helhet", async ({ page }) => {
	await page.goto("/#forslag-karmoymarsjen");
	await expect(page.locator("#sheet-content h2")).toHaveText("Karmøymarsjen");
	const smal = page.viewportSize().width < 720;
	/** Turens andel av høyden den har plass til: over infoboksen på mobil, over menyen på bred skjerm. */
	const andel = () => page.evaluate((mobil) => {
		const tur = document.querySelector('.leaflet-overlay-pane path[stroke="#d9620b"]').getBoundingClientRect();
		const bunn = mobil ? document.querySelector("#sheet").offsetTop : document.querySelector("#map").getBoundingClientRect().bottom;
		return tur.top >= 0 && tur.bottom <= bunn ? tur.height / bunn : 0;
	}, smal);
	// Med hele zoomnivåer var andelen under 0,5 (eieren 2026-12-26: «zoomes det veldig langt ut»)
	await expect.poll(andel, { timeout: 15000 }).toBeGreaterThan(0.65);
});

test("topper: tillegg, infoboks med høyde og «Jeg har vært her» i topptellingen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator(".topp-marker")).toHaveCount(0);
	await page.click("#turer-knapp");
	await page.click("[data-topp]");
	await expect(page.locator("[data-topp]")).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("#toast")).toContainText("Zoom inn for å se toppene");
	// Fra 3D («tilbake») eller Min logg åpnes toppen direkte
	await page.goto("/#topp-t547660");
	await page.reload();
	await expect(page.locator("#sheet-content h2")).toHaveText("Dyrafjellet");
	await expect(page.locator("#sheet-content")).toContainText("ca. 171 moh.");
	expect(await page.locator(".topp-marker").count()).toBeGreaterThan(100);
	await expect(page.locator("#sheet-content a[href='/3d.html?topp=t547660&fly=1']")).toHaveText("Fly rundt i 3D");
	await page.click("#sheet-content [data-toppbesok]");
	await page.click("#skjema button[type=submit]");
	await expect(page.locator("#toast")).toContainText(/Dyrafjellet er med i topptellingen din: 1 av \d+ topper/);
	await expect(page.locator("#sheet-content .topp-besok li")).toHaveCount(1);
	await expect(page.locator(".topp-marker.besokt")).toHaveCount(1);
	await page.click("#nav-logg");
	await expect(page.locator("#logg-content")).toContainText(/1 av \d+ topper/);
	await expect(page.locator("#logg-content [data-gaa-til-topp='t547660']")).toHaveText("Dyrafjellet");
});

test("lag egen tur: et vann og et trykk i kartet gir gangvei, lengde og «Fly turen i 3D»", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await page.click("[data-ny-tur]");
	await expect(page.locator("#gatur-boks")).toContainText("Trykk i kartet der du starter");
	await page.locator('.leaflet-marker-icon[title="Aksnesvatnet"]').first().dispatchEvent("click");
	await expect(page.locator(".gatur-punkt")).toHaveCount(1);
	// Infoboksen åpnes ikke av trykk på vann under en gåtur
	await expect(page.locator("#sheet")).toBeHidden();
	await page.mouse.click(200, 300);
	await expect(page.locator("#gatur-boks")).toContainText(/Ca\. [\d,]+ km/, { timeout: 30000 });
	await expect(page.locator("#gatur-boks")).toContainText("Aksnesvatnet → Punkt 2");
	await expect(page.locator("#gatur-boks a[data-se-3d]")).toHaveAttribute("href", new RegExp(`^/3d\\.html\\?gatur=${AKSNES}~[\\d.]+%2C[\\d.]+&fly=1$`));
	// Lagre som egen tur: den havner i turlista og vises alene i kartet
	await page.click("[data-gatur-lagre]");
	await expect(page.locator("#gatur-navn")).toHaveValue("Aksnesvatnet – Punkt 2");
	await page.fill("#gatur-navn", "Min testtur");
	await page.click("[data-gatur-lagre-skjema] button[type=submit]");
	await expect(page.locator("#gatur-boks")).toBeHidden();
	await expect(page.locator("#sheet-content h2")).toHaveText("Min testtur");
	await expect(page.locator("#sheet-content .tur-fakta")).toContainText(/Ca\. [\d,]+ km/);
	await page.click("#turer-knapp");
	await expect(page.locator("#turliste-content [data-egen-tur]")).toHaveText(/Min testtur/);
	await åpneTurgruppe(page, "Mine turer");
	await page.click("#turliste-content [data-egen-tur]");
	await page.click("[data-slett-egen-tur]");
	await expect(page.locator("[data-slett-egen-tur]")).toHaveText("Trykk igjen for å slette");
	await page.click("[data-slett-egen-tur]");
	await page.click("#turer-knapp");
	await expect(page.locator("#turliste-content [data-tur-rute]")).toHaveCount(12);
	await expect(page.locator("#turliste-content [data-egen-tur]")).toHaveCount(0);
});

test("lag egen tur: et trykk like ved en topp gir «Gå til toppen», og en lagret tur kan forlenges", async ({ page }) => {
	await page.goto("/#topp-t668011");
	await expect(page.locator(".topp-marker.selected")).toBeVisible();
	// Kartet flytter seg til toppen; vent til merket står stille
	await page.waitForTimeout(2500);
	const merke = await page.locator(".topp-marker.selected").boundingBox();
	// Toppen har en tur («Tur hit»), så infoboksen er høy og ligger over turknappen på mobil: lukk den først
	await expect(page.locator("#sheet-content .topp-turer")).toContainText("Søre Sålefjell fra Sørstokke");
	await page.click("#sheet [data-lukk]");
	await page.click("#turer-knapp");
	await page.click("[data-ny-tur]");
	await page.mouse.click(merke.x - 120, merke.y + 200);
	await expect(page.locator(".gatur-punkt")).toHaveCount(1);
	// Like til venstre for toppmerket, ikke på det
	await page.mouse.click(merke.x - 14, merke.y + 8);
	await expect(page.locator("#gatur-boks .topp-forslag")).toContainText("Mente du toppen Søre Sålefjell, ca. 132 moh.?", { timeout: 30000 });
	await page.click("[data-gatur-til-topp]");
	// Testen har ingen stedsnavn fra Kartverket, så starten får navn etter nærmeste vann i appen
	await expect(page.locator("#gatur-boks")).toContainText("nordvest for Vestra Mjåvatnet → Søre Sålefjell", { timeout: 30000 });
	await expect(page.locator("#gatur-boks")).toContainText(/Ca\. [\d,]+ km/, { timeout: 30000 });
	await expect(page.locator("#gatur-boks .topp-forslag")).toHaveCount(0);
	await page.click("[data-gatur-lagre]");
	await page.fill("#gatur-navn", "Toppturen");
	await page.click("[data-gatur-lagre-skjema] button[type=submit]");
	await expect(page.locator("#sheet-content h2")).toHaveText("Toppturen");
	const kort = await page.locator("#sheet-content .tur-fakta").innerText();
	// Forleng: turen åpnes igjen med punktene sine, får ett punkt til og lagres over den gamle
	await page.click("[data-endre-egen-tur]");
	await expect(page.locator("#gatur-boks")).toContainText("Toppturen");
	await expect(page.locator(".gatur-punkt")).toHaveCount(2);
	await expect(page.locator("#gatur-boks")).toContainText(/Ca\. [\d,]+ km/, { timeout: 30000 });
	await page.mouse.click(merke.x + 60, merke.y + 150);
	await expect(page.locator(".gatur-punkt")).toHaveCount(3);
	await expect(page.locator("[data-gatur-lagre]")).toBeVisible({ timeout: 30000 });
	await page.click("[data-gatur-lagre]");
	await expect(page.locator("#gatur-navn")).toHaveValue("Toppturen");
	await page.click("[data-gatur-lagre-skjema] button[type=submit]");
	await expect(page.locator("#toast")).toContainText("Endringene i turen er lagret.");
	await expect(page.locator("#sheet-content h2")).toHaveText("Toppturen");
	expect(await page.locator("#sheet-content .tur-fakta").innerText()).not.toBe(kort);
	await page.click("#turer-knapp");
	await expect(page.locator("#turliste-content [data-egen-tur]")).toHaveCount(1);
});

test("lag egen tur: punktene får navn etter nærmeste stedsnavn, og navnene følger med til 3D", async ({ page }) => {
	// Falskt svar fra Kartverkets stedsnavn: «Vaulen» ligger 300 m nord for hvert punkt
	await page.context().route(
		(url) => url.hostname === "ws.geonorge.no",
		(r) => {
			const q = new URL(r.request().url()).searchParams;
			const sted = { meterFraPunkt: 300, navneobjekttype: "Vann", stedstatus: "aktiv", representasjonspunkt: { nord: Number(q.get("nord")) + 0.0027, øst: Number(q.get("ost")) }, stedsnavn: [{ skrivemåte: "Vaulen", skrivemåtestatus: "godkjent og prioritert" }] };
			r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ navn: [sted] }) });
		},
	);
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await page.click("[data-ny-tur]");
	await page.mouse.click(200, 300);
	await page.mouse.click(260, 340);
	await expect(page.locator("#gatur-boks")).toContainText("sør for Vaulen → sør for Vaulen", { timeout: 30000 });
	// Stedet navnene kommer fra, står som etikett i kartet (én gang)
	await expect(page.locator(".sted-etikett")).toHaveText("Vaulen");
	await expect(page.locator("#gatur-boks")).toContainText(/Ca\. [\d,]+ km/, { timeout: 30000 });
	await expect(page.locator("#gatur-boks a[data-se-3d]")).toHaveAttribute("href", /%2Cs%25C3%25B8r%2520for%2520Vaulen~/);
	await page.click("[data-gatur-lagre]");
	await page.fill("#gatur-navn", "Vaulen rundt");
	await page.click("[data-gatur-lagre-skjema] button[type=submit]");
	await expect(page.locator("#sheet-content a[data-se-3d]").first()).toHaveAttribute("href", /&navn=Vaulen%20rundt&fly=1$/);
	await expect(page.locator(".sted-etikett")).toHaveText("Vaulen");
});

test("lag egen tur: et punkt kan få eget navn, og en ny tur fra samme sted får navnet", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await page.click("[data-ny-tur]");
	// Midt i kartet, så punktene ligger på Karmøy. Det andre punktet kan treffe et vann, så navnet på det sjekkes ikke
	const midt = page.viewportSize().width / 2;
	await page.mouse.click(midt + 5, 300);
	await page.mouse.click(midt + 65, 340);
	await expect(page.locator(".gatur-punkt")).toHaveCount(2);
	await page.click("[data-gatur-navngi='0']");
	await expect(page.locator("#gatur-boks")).toContainText("Navn på punkt 1");
	await page.fill("#punkt-navn", "Parkeringsplassen");
	// Gangveien blir ferdig regnet ut mens navnet står i feltet: det du har skrevet, skal stå
	await expect(page.locator('.leaflet-overlay-pane path[stroke="#ff2bd6"]')).not.toHaveCount(0, { timeout: 30000 });
	await expect(page.locator("#punkt-navn")).toHaveValue("Parkeringsplassen");
	await page.click("[data-gatur-navn-skjema] button[type=submit]");
	await expect(page.locator("#gatur-boks .rute-tittel")).toContainText(/Parkeringsplassen → [^→]+$/);
	await expect(page.locator(".eget-sted")).toHaveText("Parkeringsplassen");
	// Navnet følger med til 3D
	await expect(page.locator("#gatur-boks a[data-se-3d]")).toHaveAttribute("href", /%2CParkeringsplassen~/, { timeout: 30000 });
	// Et trykk like ved stedet (ikke på merket) går til stedet og får navnet
	await page.waitForTimeout(1200);
	const merke = await page.locator(".gatur-punkt").first().boundingBox();
	await page.mouse.click(merke.x + merke.width / 2, merke.y + merke.height / 2 + 18);
	await expect(page.locator("#gatur-boks .rute-tittel")).toContainText(/Parkeringsplassen → [^→]+ → Parkeringsplassen/);
	// Stedet huskes til neste tur
	await page.click("[data-gatur-avslutt]");
	await page.click("#turer-knapp");
	await page.click("[data-ny-tur]");
	await expect(page.locator(".eget-sted")).toHaveText("Parkeringsplassen");
	await page.click("[data-gatur-avslutt]");
	await expect(page.locator(".eget-sted")).toHaveCount(0);
});

test("topp: «Lag tur hit» lar deg velge start, og turen går til toppen", async ({ page }) => {
	await page.goto("/#topp-t668011");
	await expect(page.locator("#sheet-content h2")).toHaveText("Søre Sålefjell");
	await page.waitForTimeout(2500);
	const merke = await page.locator(".topp-marker.selected").boundingBox();
	await page.click("[data-tur-til-topp]");
	await expect(page.locator("#sheet")).toBeHidden();
	await expect(page.locator("#gatur-boks")).toContainText("Tur til Søre Sålefjell");
	await expect(page.locator("#gatur-boks")).toContainText("Turen går til Søre Sålefjell.");
	await page.mouse.click(merke.x - 120, merke.y + 200);
	// «Punkt 1» står bare til navnet er slått opp; vent på det som blir stående
	await expect(page.locator("#gatur-boks .rute-tittel")).toContainText("nordvest for Vestra Mjåvatnet → Søre Sålefjell", { timeout: 30000 });
	await expect(page.locator("#gatur-boks")).toContainText(/Ca\. [\d,]+ km/, { timeout: 30000 });
	await expect(page.locator(".gatur-punkt")).toHaveCount(2);
});

test("lag egen tur: angre og fjern turen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await page.click("[data-ny-tur]");
	await page.mouse.click(200, 300);
	await page.mouse.click(260, 340);
	await expect(page.locator(".gatur-punkt")).toHaveCount(2);
	await page.click("[data-gatur-angre]");
	await expect(page.locator(".gatur-punkt")).toHaveCount(1);
	await page.click("[data-gatur-avslutt]");
	await expect(page.locator("#gatur-boks")).toBeHidden();
});

test("sjøfiske fra land er et tillegg som slås på i tegnforklaringen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator(".sjo-marker")).toHaveCount(0);
	await page.click("#fiske-knapp");
	await page.click("[data-sjo]");
	await expect(page.locator(".sjo-marker")).toHaveCount(96);
	await expect(page.locator("[data-sjo]")).toHaveAttribute("aria-pressed", "true");
	// Valget huskes, og en sjøplass kan åpnes direkte
	await page.goto("/#sjo-27");
	await page.reload();
	await expect(page.locator(".sjo-marker")).toHaveCount(96);
	await expect(page.locator("#sheet-content h2")).toHaveText("Hemnesmoloen");
	await expect(page.locator(".badge-sjo")).toContainText("nr. 27");
	await expect(page.locator(".sjo-regler")).toContainText("Torsk 40 cm");
	// Flo og fjære fra Kartverket (falskt svar i testen)
	await expect(page.locator("#sheet-content .tidevann li").first()).toBeVisible();
	await page.click("#sheet-content [data-tidevann-dag='1']");
	await expect(page.locator("#sheet-content [data-tidevann-dag='1']")).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("#sheet-content .tidevann li").first()).toBeVisible();
	await expect(page.locator("#sheet-content .sjo-tidevann")).toContainText("Om lag 28 cm");
});

test("ferskvannsfiske og sjøfiske er hvert sitt valg under fiskeikonet, og artene følger valget", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator("#nav-legend")).toHaveCount(0);
	await page.click("#fiske-knapp");
	await expect(page.locator("[data-fersk]")).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("[data-filter='fiskekort']")).toBeVisible();
	await page.click("#art-meny summary");
	await expect(page.locator("#art-liste [data-art='ørret']")).toBeVisible();
	// Bare sjøfiske: vannene, statusradene og ferskvannsartene skjules
	await page.click("[data-sjo]");
	await page.click("[data-fersk]");
	await expect(page.locator(".vann-marker:not(.sjo-marker)")).toHaveCount(0);
	await expect(page.locator(".sjo-marker")).toHaveCount(96);
	await expect(page.locator("[data-filter]")).toHaveCount(0);
	await expect(page.locator("#art-liste [data-art='ørret']")).toHaveCount(0);
	await expect(page.locator("#art-liste [data-art='Lyr']")).toBeVisible();
	await expect(page.locator("#art-meny-tittel")).toHaveText("Arter sjø");
	// Valget huskes, og bare ferskvann gir bare ferskvannsartene
	await page.reload();
	await expect(page.locator(".sjo-marker")).toHaveCount(96);
	await expect(page.locator(".vann-marker:not(.sjo-marker)")).toHaveCount(0);
	await page.click("#fiske-knapp");
	await page.click("[data-fersk]");
	await page.click("[data-sjo]");
	await ventPåVann(page);
	await expect(page.locator(".sjo-marker")).toHaveCount(0);
	await page.click("#art-meny summary");
	await expect(page.locator("#art-liste [data-art='ørret']")).toBeVisible();
	await expect(page.locator("#art-liste [data-art='Lyr']")).toHaveCount(0);
});

test("vannlista åpnes fra fiskepanelet, søker på navn og art, og «Lukk» går tilbake til lista", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#fiske-knapp");
	await page.click("[data-vannliste]");
	await expect(page.locator("#vannliste-title")).toHaveText("Vann på Karmøy");
	// Karmøy er delt i vest, øst, nord og fastlandet, og nedtrekkene står lukket (eieren 2026-12-22)
	await expect(page.locator("#vannliste-content summary > span:last-child")).toContainText(["Vest", "Øst", "Nord", "Fastlandet"]);
	await expect(page.locator("#vannliste-content details[open]")).toHaveCount(0);
	await expect(page.locator("#vannliste-content [data-vann]")).toHaveCount(134);
	const fastlandet = page.locator("#vannliste-content details", { hasText: "Fastlandet" });
	await expect(fastlandet.locator("summary")).toContainText("8 med fiskekort");
	// Søk åpner gruppene med treff og teller dem
	await page.fill("#vannliste-søk", "aksnes");
	await expect(fastlandet).toHaveAttribute("open", "");
	await expect(fastlandet.locator("summary")).toContainText("1 vann");
	await expect(fastlandet.locator("summary [data-skjul-ved-søk]")).toBeHidden();
	await expect(page.locator(`#vannliste-content [data-vann="${AKSNES}"]`)).toBeVisible();
	await expect(page.locator("#vannliste-content details:visible")).toHaveCount(1);
	await page.fill("#vannliste-søk", "gjedde");
	await expect(page.locator(`#vannliste-content [data-vann="${AKSNES}"]`)).toBeVisible();
	await page.fill("#vannliste-søk", "finnes ikke");
	await expect(page.locator(".vannliste-tom")).toBeVisible();
	await page.fill("#vannliste-søk", "");
	await expect(page.locator("#vannliste-content details[open]")).toHaveCount(0);
	// Velg et vann: infoboksen åpnes, og «Lukk» går tilbake til lista med gruppa fortsatt åpen
	await fastlandet.locator("summary").click();
	await page.click(`#vannliste-content [data-vann="${AKSNES}"]`);
	await expect(page.locator("#sheet-content h2")).toHaveText("Aksnesvatnet");
	await expect(page.locator("#vannliste")).toBeHidden();
	await expect(page).toHaveURL(new RegExp(`#vann-${AKSNES}$`));
	await page.click("#sheet [data-lukk]");
	await expect(page.locator("#vannliste")).toBeVisible();
	await expect(fastlandet).toHaveAttribute("open", "");
	// Lukket helt ut: et vann som åpnes fra kartet etterpå, går ikke tilbake til lista
	await page.click("#vannliste [data-lukk]");
	await page.locator(`.vann-marker[title="Aksnesvatnet"]`).dispatchEvent("click");
	await page.click("#sheet [data-lukk]");
	await expect(page.locator("#vannliste")).toBeHidden();
});

test("sjøplassene er med i loggskjemaet bare når sjøfiske er slått på", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#nav-logg");
	await page.click("#logg [data-ny='fangst']");
	await expect(page.locator("#skjema select[name=vann_id] optgroup")).toHaveCount(0);
	await expect(page.locator("#skjema select[name=vann_id] option[value='sjo-27']")).toHaveCount(0);
	await page.click("#skjema [data-avbryt]");
	// På mobil ligger loggen over fiskeknappen (tredje i knapperaden fra v1.0.675): lukk den først
	await page.click("#logg [data-lukk]");
	await page.click("#fiske-knapp");
	await page.click("[data-sjo]");
	await page.click("#nav-logg");
	await page.click("#logg [data-ny='fangst']");
	await expect(page.locator("#skjema select[name=vann_id] option[value='sjo-27']")).toHaveCount(1);
});

test("fangst kan logges på en sjøplass, med varsel under minstemålet", async ({ page }) => {
	await page.goto("/#sjo-27");
	await page.reload();
	await expect(page.locator("#sheet-content h2")).toHaveText("Hemnesmoloen");
	// Fiskene vises med figurer også når «Sjøfiske fra land» er av (eieren 2026-12-21)
	await expect(page.locator("#sheet-content [data-sjo-arter] .arter li svg")).toHaveCount(3);
	await page.click("#sheet-content [data-ny='fangst']");
	const form = page.locator("#skjema form");
	await expect(form.locator("select[name=vann_id]")).toHaveValue("sjo-27");
	await expect(form.locator("input[name=art]")).toHaveAttribute("list", "arter-sjo");
	await form.locator("input[name=art]").fill("Torsk");
	await form.locator("input[name=lengde_cm]").fill("35");
	await expect(form.locator(".minstemaal")).toContainText("Under minstemålet for torsk (40 cm)");
	// Minstemålet for lyr gjelder fra dagen fisken ble tatt, 1. januar 2027 (Fiskeridirektoratet)
	await form.locator("input[name=art]").fill("Lyr");
	await form.locator("input[name=dato]").fill("2026-12-31T12:00");
	await expect(form.locator(".minstemaal")).toBeHidden();
	await form.locator("input[name=dato]").fill("2027-01-01T12:00");
	await expect(form.locator(".minstemaal")).toContainText("Under minstemålet for lyr (45 cm)");
	await form.locator("button[type=submit]").click();
	await expect(page.locator("#skjema")).not.toBeVisible();
	await expect(page.locator("#sheet-content [data-antall='fangster']")).toHaveText("(1)");
});

test("infoboksen viser status, arter, årstiden og gode tider", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	await expect(page.locator(".ft-kort")).toContainText(/Gode tider (i dag|i morgen)/);
	await expect(page.locator(".badge-fiskekort")).toContainText("Godkjent fiskevann");
	await expect(page.locator(".arter li")).toHaveCount(2);
	await expect(page.locator(".sesong")).toContainText(/Gjedde/);
	await expect(page.locator("[data-se-3d]")).toBeVisible();
});

test("ål vises som fredet", async ({ page }) => {
	await page.goto(`/#vann-${GROD}`);
	await expect(page.locator(".sesong-forbud")).toContainText("ikke lov å fiske etter ål");
});

test("Fisketider viser svaret først, og tabellen og været bak «Vis detaljer»", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#nav-fisketider");
	// Én stor linje med det beste vinduet som ikke er over (i dag eller i morgen, etter klokka)
	await expect(page.locator(".ft-svar-tittel")).toContainText(/^Best (i dag|resten av dagen|i morgen)/);
	await expect(page.locator(".ft-svar-tid")).toHaveText(/^\d\d:\d\d til \d\d:\d\d$/);
	await expect(page.locator("#fisketider")).toContainText("Årstiden");
	// Tidslinja, døgnfiguren og tabellen er lukket til du ber om dem
	await expect(page.locator(".ft-tabell")).toBeHidden();
	await page.click(".ft-detaljer > summary");
	await expect(page.locator(".ft-tabell tbody tr")).toHaveCount(3);
	await expect(page.locator(".ft-tabell")).toBeVisible();
	await expect(page.locator(".ft-svg")).toBeVisible();
	// Med varsel står vinden og skydekket fra varselet i tabellen (uten varsel står det «–»)
	await expect(page.locator(".ft-tabell tbody tr").first()).toContainText("Vind 6 m/s fra SV");
	// Hvilket vindu som er best, skifter med månen fra dag til dag
	await expect(page.locator(".ft-v-beste")).toContainText(/★ \d\d:\d\d–\d\d:\d\d (grålysning|skumring|månen)/);
	// En annen dag i tabellen bytter døgnfiguren, og detaljene står åpne etterpå
	await page.locator(".ft-tabell .ft-dag").nth(1).click();
	await expect(page.locator(".ft-tabell tbody tr").nth(1)).toHaveClass(/valgt/);
	await expect(page.locator(".ft-detaljer")).toHaveAttribute("open", "");
});

test("Fisketider: den nederste linja står over bunnmenyen når panelet er rullet helt ned", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#nav-fisketider");
	await expect(page.locator(".ft-svar")).toBeVisible();
	const kilde = page.locator("#fisketider .kilde");
	await kilde.scrollIntoViewIfNeeded();
	await page.locator("#fisketider").evaluate((panel) => (panel.scrollTop = panel.scrollHeight));
	const linje = await kilde.boundingBox();
	const meny = await page.locator(".bottom-nav").boundingBox();
	expect(linje.y + linje.height).toBeLessThanOrEqual(meny.y);
});

test("infoboksen viser snittvekt fra kilden og av dine veide fangster", async ({ page }) => {
	/** Stiklevatnet: prøvefisket i 1990 (SNITTVEKT i kommuner/karmoy.js). */
	const STIKLE = "s366102";
	await page.goto(`/#vann-${STIKLE}`);
	await ventPåVann(page);
	const vekt = page.locator("#sheet-content [data-snittvekt]");
	await expect(vekt).toContainText("198 g");
	await expect(vekt).not.toContainText("Dine fangster");
	await page.evaluate(async (id) => {
		const { run } = await import("/db.js");
		for (const gram of [300, 500, null]) await run("INSERT INTO fangster (vann_id, vann_navn, dato, art, vekt_gram) VALUES (?, 'Stiklevatnet', '2026-06-12T18:30', 'Ørret', ?)", [id, gram]);
	}, STIKLE);
	await page.reload();
	await ventPåVann(page);
	await expect(vekt).toContainText("400 g");
	await expect(vekt).toContainText("snitt av 2 veide fisk");
	// Et vann uten vekt i noen kilde og uten fangster har ingen tom overskrift
	await page.goto(`/?ny#vann-${AKSNES}`);
	await ventPåVann(page);
	await expect(page.locator("#sheet-content h2")).toContainText("Aksnesvatnet");
	await expect(vekt).toBeHidden();
});

test("Min logg teller en fangst som ligger i databasen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.evaluate(async () => {
		const { run } = await import("/db.js");
		await run("INSERT INTO fangster (vann_id, vann_navn, dato, art, vekt_gram) VALUES ('s123643', 'Aksnesvatnet', '2026-06-12T18:30', 'Ørret', 450)");
	});
	await page.click("#nav-logg");
	await expect(page.locator("#logg .stat").first()).toContainText("1");
});

test("appen starter uten nett fra lagret kopi", async ({ page, context }) => {
	await page.goto("/");
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await ventPåVann(page);
	await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
	// Kommunens datafiler lagres når appen henter dem ved oppstart, ikke ved installasjonen
	for (const fil of ["sjofiske", "turer", "topper", "turforslag"]) {
		await expect.poll(() => page.evaluate(async (sti) => !!(await caches.match(sti)), `/data/karmoy/${fil}.json`), fil).toBe(true);
	}
	await context.setOffline(true);
	await page.reload();
	await ventPåVann(page);
	await expect(page.locator(".toast, [role=status]").filter({ hasText: "frakoblet" }).first()).toBeVisible();
	// Uten nett feiler hentingen av versjon.json i konsollen; det er ventet
	feil = feil.filter((f) => !f.includes("ERR_INTERNET_DISCONNECTED"));
});

test("en feil ingen kode tar seg av, gir en melding og telles med bare filnavnet", async ({ page }) => {
	const tellinger = [];
	await page.route("**/api/telling", (rute) => {
		tellinger.push(JSON.parse(rute.request().postData()));
		return rute.fulfill({ status: 202, contentType: "application/json", body: "{}" });
	});
	await page.goto("/");
	await ventPåVann(page);
	await page.evaluate(() => {
		setTimeout(() => {
			throw new TypeError("prøvefeil med hemmelig innhold");
		}, 0);
	});
	await expect(page.locator("#toast")).toContainText("Noe gikk galt");
	// Et løfte som feiler uten at noen tar seg av det, telles også; en nettfeil gjør ikke det
	await page.evaluate(() => {
		Promise.reject(new TypeError("Failed to fetch"));
		Promise.reject(new Error("prøve 2"));
	});
	await expect.poll(() => tellinger.filter((t) => t.hva === "feil").length).toBe(2);
	await page.waitForTimeout(300);
	const meldt = tellinger.filter((t) => t.hva === "feil");
	expect(meldt).toHaveLength(2);
	for (const t of meldt) expect(t.id).toMatch(/^[a-z0-9-]{0,40}$/);
	expect(JSON.stringify(meldt)).not.toContain("hemmelig");
	// Feilene over er laget med vilje; bare de skal stå i konsollen
	expect(feil.every((f) => /prøve|Failed to fetch/.test(f)), feil.join("\n")).toBe(true);
	feil.length = 0;
});

test("en adresse som ikke finnes, gir «Fant ikke siden» med status 404, ikke forsiden", async ({ page }) => {
	const svar = await page.goto("/finnes-ikke");
	expect(svar.status()).toBe(404);
	await expect(page.locator("h1")).toHaveText("Fant ikke siden");
	// En fil som mangler, skal ikke komme som forsiden med status 200
	expect((await page.request.get("/data/finnes-ikke.json")).status()).toBe(404);
	await page.click("a[href='/']");
	await ventPåVann(page);
	// Nettleseren melder selv 404-ene i konsollen
	expect(feil.every((f) => f.includes("404")), feil.join("\n")).toBe(true);
	feil.length = 0;
});

test("merkene er små når hele Karmøy vises, og får full størrelse når du zoomer inn", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator("#map")).toHaveAttribute("data-merker", "liten");
	const bredde = () => page.locator(".vann-marker .pin-fiskekort").first().evaluate((el) => el.getBoundingClientRect().width);
	const liten = await bredde();
	// Ett trykk om gangen: Leaflet tar ikke imot et nytt mens kartet zoomer
	await expect
		.poll(async () => {
			await page.evaluate(() => document.querySelector(".leaflet-control-zoom-in").click());
			return page.locator("#map").getAttribute("data-merker");
		})
		.toBe("full");
	await expect.poll(bredde).toBeGreaterThan(liten * 1.5);
});

/** Avstanden mellom to vannmerker i kartet; dobles for hvert zoomnivå. */
const merkeavstand = (page) =>
	page.evaluate(() => {
		const [a, b] = [...document.querySelectorAll(".vann-marker")].slice(0, 2).map((el) => el.getBoundingClientRect());
		return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
	});

/** Hvor stort kartbildene som vises, er tegnet: 1 er slik Kartverket laget dem, og da er skriften skarp. */
const kartskala = (page) =>
	page.evaluate(() => {
		const bilder = [...document.querySelectorAll("#map .leaflet-tile-pane img.leaflet-tile-loaded")];
		return Math.max(...bilder.map((el) => el.getBoundingClientRect().width)) / 256;
	});

/** Kniper med to fingre fra `fra` til `til` piksler fra midten. */
async function knip(page, fra, til) {
	const cdp = await page.context().newCDPSession(page);
	const fingre = (type, a) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: a ? [{ x: 195, y: 400 - a, id: 1 }, { x: 195, y: 400 + a, id: 2 }] : [] });
	await fingre("touchStart", fra);
	for (let i = 1; i <= 15; i++) await fingre("touchMove", fra + ((til - fra) * i) / 15);
	await page.waitForTimeout(100);
	await fingre("touchEnd", 0);
}
const nivåerFra = async (page, før) => Math.log2((await merkeavstand(page)) / før);

test("kartet zoomer jevnt med hjulet og lander på et helt nivå, så skriften er skarp", async ({ page, isMobile }) => {
	test.skip(isMobile, "hjulet finnes ikke på mobil");
	await page.goto("/");
	await ventPåVann(page);
	const før = await merkeavstand(page);
	await page.mouse.move(640, 400);
	// Halvannet nivå inn: videre til to. Så litt ut: tilbake til to
	await page.mouse.wheel(0, -180);
	await expect.poll(() => nivåerFra(page, før)).toBeCloseTo(2, 1);
	await expect.poll(() => kartskala(page)).toBeCloseTo(1, 2);
	await page.mouse.wheel(0, 24);
	await page.waitForTimeout(1200);
	expect(await nivåerFra(page, før)).toBeCloseTo(2, 1);
	expect(await kartskala(page)).toBeCloseTo(1, 2);
	await page.locator(".leaflet-control-zoom-in").click();
	await expect.poll(() => nivåerFra(page, før)).toBeCloseTo(3, 1);
});

test("kartet lander på et helt nivå etter to fingre, også når du tar i det underveis", async ({ page, isMobile }) => {
	test.skip(!isMobile, "to fingre finnes bare på mobil");
	await page.goto("/");
	await ventPåVann(page);
	const før = await merkeavstand(page);
	// 140 / 50 er 1,49 nivåer: videre inn til to
	await knip(page, 50, 140);
	await expect.poll(() => nivåerFra(page, før)).toBeCloseTo(2, 1);
	await expect.poll(() => kartskala(page)).toBeCloseTo(1, 2);
	// Et trykk midt i landingen skal ikke la kartet bli stående mellom to nivåer
	await knip(page, 140, 100);
	await page.touchscreen.tap(195, 600);
	await page.waitForTimeout(1200);
	const nivå = await nivåerFra(page, før);
	expect(nivå).toBeCloseTo(Math.round(nivå), 1);
	expect(await kartskala(page)).toBeCloseTo(1, 2);
});

test("flyfotoet blir stående der to fingre slipper det, og lander når du bytter til kart", async ({ page, isMobile }) => {
	test.skip(!isMobile, "to fingre finnes bare på mobil");
	await page.addInitScript(() => localStorage.setItem("kartlag", "Flyfoto"));
	await page.goto("/");
	await ventPåVann(page);
	const før = await merkeavstand(page);
	await knip(page, 50, 140);
	await page.waitForTimeout(800);
	expect(await nivåerFra(page, før)).toBeCloseTo(Math.log2(140 / 50), 1);
	await page.click("#kartlag");
	await expect.poll(() => kartskala(page)).toBeCloseTo(1, 2);
	expect(await nivåerFra(page, før)).toBeCloseTo(1, 1);
});

test("flyfotoene blir ferdige når du zoomer fram og tilbake mens de lastes", async ({ page, isMobile }) => {
	test.skip(isMobile, "hjulet finnes bare på bred skjerm");
	await page.addInitScript(() => localStorage.setItem("kartlag", "Flyfoto"));
	await page.goto("/");
	await ventPåVann(page);
	const uferdige = page.locator("#map .leaflet-tile-pane img:not(.leaflet-tile-loaded)");
	await expect(uferdige).toHaveCount(0);
	// Nettet er tregere enn fingrene: neste nivå rekker ikke å komme før kartet er zoomet ut igjen
	await page.context().route(/World_Imagery/, async (rute) => {
		await new Promise((klar) => setTimeout(klar, 800));
		await rute.fallback();
	});
	await page.mouse.move(640, 400);
	for (const hjul of [-120, 120, -120]) {
		await page.mouse.wheel(0, hjul);
		await page.waitForTimeout(300);
	}
	expect(await uferdige.count(), "bildene er på vei").toBeGreaterThan(0);
	await expect(uferdige).toHaveCount(0);
});

test("et flyfoto som feiler, hentes én gang til", async ({ page }) => {
	const forsøk = new Map();
	await page.context().route(/World_Imagery/, (rute) => {
		const url = rute.request().url();
		forsøk.set(url, (forsøk.get(url) ?? 0) + 1);
		return forsøk.get(url) === 1 ? rute.abort() : rute.fallback();
	});
	await page.addInitScript(() => localStorage.setItem("kartlag", "Flyfoto"));
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator("#map .leaflet-tile-pane img.leaflet-tile-loaded").first()).toBeVisible();
	await expect(page.locator("#map .leaflet-tile-pane img:not(.leaflet-tile-loaded)")).toHaveCount(0);
	// Nettleseren skriver selv en linje i konsollen for hvert brudd
	feil = feil.filter((f) => !f.includes("ERR_FAILED"));
});

test("flyfotoene farges i en egen worker, så kartet ikke stopper imens", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kartlag", "Flyfoto"));
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator("#map img.leaflet-tile-loaded").first()).toBeVisible();
	expect(page.workers().map((w) => new URL(w.url()).pathname)).toContain("/flisarbeider.js");
});

test("«Henter vannene …» vises mens appen starter og forsvinner når vannene er tegnet", async ({ page }) => {
	// Holder vanndataene tilbake, så oppstarten varer lenge nok til at meldingen kan ses
	let slipp;
	const vent = new Promise((løs) => (slipp = løs));
	await page.route("**/data/karmoy/seed.sql", async (r) => {
		await vent;
		await r.continue();
	});
	await page.goto("/");
	await expect(page.locator("#laster")).toBeVisible();
	await expect(page.locator("#laster")).toHaveText("Henter vannene …");
	slipp();
	await ventPåVann(page);
	await expect(page.locator("#laster")).toHaveCount(0);
});

test("pluss og minus i kartet vises med mus, ikke på berøringsskjerm", async ({ page, hasTouch }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator(".leaflet-control-zoom")).toBeVisible({ visible: !hasTouch });
});

test("artene i infoboksen spiller hver sin tegnefilm, og står stille med redusert bevegelse", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	const fisk = page.locator("#sheet-content .arter-blokk svg.art-svg[data-film]");
	await expect(fisk).toHaveCount(2);
	await expect(page.locator("#sheet-content .arter-blokk svg.art-svg[data-spiller]")).toHaveCount(2);
	// Kroppen bølger: leddene bak hodet flytter seg fra bilde til bilde
	const hale = fisk.first().locator(".art-ledd").last();
	const første = await hale.getAttribute("transform");
	await expect.poll(() => hale.getAttribute("transform")).not.toBe(første);
	// Et trykk (eller Enter) spiller filmen igjen: miljøet rundt fisken lages på nytt
	const boks = page.getByRole("button", { name: /^Se filmen med .+ igjen$/ }).first();
	const miljø = boks.locator(".art-miljø");
	for (const spill of [() => boks.click(), () => boks.press("Enter")]) {
		await miljø.evaluate((el) => el.classList.add("gammel"));
		await spill();
		await expect(boks.locator(".art-miljø.gammel")).toHaveCount(0);
		await expect(miljø).toHaveCount(1);
	}
	// Med redusert bevegelse er fisken en vanlig, stillestående tegning
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto(`/#vann-${GROD}`);
	await page.reload();
	await ventPåVann(page); // appen starter på nytt; en treg testmaskin bruker mer enn fem sekunder
	await expect(page.locator("#sheet-content .arter-blokk svg.art-svg[data-film]").first()).toBeVisible();
	await expect(page.locator("#sheet-content svg.art-svg[data-spiller]")).toHaveCount(0);
	await expect(page.locator("#sheet-content .art-boks[role=button]")).toHaveCount(0);
});

test("fiskene på en sjøplass står like høyt som ved et vann, og filmen venter til fisken er på skjermen", async ({ page }) => {
	const listeTopp = async () => {
		const liste = page.locator("#sheet-content .arter").first();
		await expect(liste).toBeVisible();
		return liste.evaluate((el) => el.getBoundingClientRect().top - document.querySelector("#sheet-content").getBoundingClientRect().top);
	};
	await page.goto(`/#vann-${AKSNES}`);
	const vedVannet = await listeTopp();
	await page.goto("/#sjo-48");
	await page.reload();
	await ventPåVann(page);
	const vedSjøen = await listeTopp();
	// Merket under navnet kan gå over én linje mer enn ved vannet
	expect(Math.abs(vedSjøen - vedVannet)).toBeLessThan(40);
	// En fisk som ikke er på skjermen, står i første stilling til brukeren blar ned til den
	await page.evaluate(() => {
		const boks = document.querySelector("#sheet-content .art-boks").cloneNode(true);
		const svg = boks.querySelector("svg");
		delete svg.dataset.spiller;
		svg.id = "lang-ned";
		const luft = document.createElement("div");
		luft.style.height = "3000px";
		document.querySelector("#sheet-content").append(luft, boks);
	});
	const ledd = page.locator("#lang-ned .art-ledd").last();
	await expect(page.locator("#lang-ned")).toHaveAttribute("data-spiller", "");
	const start = await ledd.getAttribute("transform");
	await page.waitForTimeout(500);
	expect(await ledd.getAttribute("transform")).toBe(start);
	await page.locator("#lang-ned").evaluate((el) => el.scrollIntoView({ block: "center" }));
	await expect.poll(() => ledd.getAttribute("transform")).not.toBe(start);
});

test("fiskepanelet er et ark med lukkekryss, tom logg ber om første fangst, og sonene i reglene åpnes én og én", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	// Fiskepanelet: samme ark som de andre panelene, og de to bryterne nederst er appens egen avkrysning
	await page.click("#fiske-knapp");
	await expect(page.locator("#legend.sheet")).toBeVisible();
	await page.locator("#vis-fangstpunkt").check();
	await expect(page.locator("#vis-fangstpunkt")).toBeChecked();
	await page.locator("#vis-fangstpunkt").uncheck();
	await page.click("#legend .sheet-close");
	await expect(page.locator("#legend")).toBeHidden();
	// Tom logg: oppfordring i stedet for nuller og tom graf
	await page.click("#nav-logg");
	await expect(page.locator("#logg .logg-tom")).toContainText("Ingen fangster ennå");
	await expect(page.locator("#logg .stat-rad")).toBeHidden();
	await expect(page.locator("#logg .måned-graf")).toBeHidden();
	// Regler & kort: de fire sonene på Karmøy står lukket, og kjøpestedene kommer fram når en åpnes
	await page.click("#nav-regler");
	const soner = page.locator("#regler .sone-gruppe");
	await expect(soner).toHaveCount(4);
	await expect(soner.first().locator(".salg-liste")).toBeHidden();
	await soner.first().locator("summary").click();
	await expect(soner.first().locator(".salg-liste")).toContainText("Vipps");
	// Det som kan trykkes i bunnmenyen og i lista, er minst 44 px høyt
	const høyde = await page.locator("#nav-regler").evaluate((e) => e.getBoundingClientRect().height);
	expect(høyde).toBeGreaterThanOrEqual(44);
});

test("stiene fra kartet ligger over flyfotoet, og punktene i en egen tur flyttes inn på stien", async ({ page }) => {
	// Kartruter med stiplede stier så tett at det alltid er en like ved der du trykker
	await page.context().route(
		(url) => url.pathname.startsWith("/fliser/topo/"),
		(rute) => rute.fulfill({ status: 200, contentType: "image/png", body: lagStiKart() }),
	);
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator(".stilag")).toHaveCount(0);
	await page.click("#kartlag");
	// Kartet åpner med hele kommunen, og der tegner Kartverket ingen stier (STILAG_MIN_ZOOM)
	await expect(page.locator(".stilag canvas")).toHaveCount(0);
	// Kartet zoomer inn når et vann åpnes
	await page.locator('.leaflet-marker-icon[title="Aksnesvatnet"]').first().dispatchEvent("click");
	await expect(page.locator("#sheet")).toBeVisible();
	await page.waitForTimeout(1500);
	await page.click("#sheet [data-lukk]");
	await expect(page.locator(".stilag canvas").first()).toBeVisible();
	await page.click("#turer-knapp");
	await page.click("[data-stilag]");
	await expect(page.locator("[data-stilag]")).toHaveAttribute("aria-pressed", "false");
	await expect(page.locator(".stilag")).toHaveCount(0);
	await page.click("[data-stilag]");
	await expect(page.locator(".stilag canvas").first()).toBeVisible();
	await page.click("[data-ny-tur]");
	await page.mouse.click(200, 300);
	await page.mouse.click(200, 380);
	await expect(page.locator(".gatur-punkt")).toHaveCount(2);
	await expect(page.locator("#gatur-boks a[data-se-3d]")).toBeVisible({ timeout: 30000 });
	const adresse = await page.locator("#gatur-boks a[data-se-3d]").getAttribute("href");
	const punkter = decodeURIComponent(new URL(adresse, "http://localhost").searchParams.get("gatur")).split("~").map((p) => p.split(",").map(Number));
	expect(punkter).toHaveLength(2);
	// På stien: midt i en av pikselradene med sti i kartruta på nivå 15
	const rad = (lat) => {
		const φ = (lat * Math.PI) / 180;
		return (((1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2) * 2 ** 15 * 256) % STI_AVSTAND;
	};
	for (const [, lat] of punkter) expect(Math.abs(rad(lat) - STI_AVSTAND / 2 - 0.5)).toBeLessThan(1);
});

test("vakene kommer i vannet når det åpnes, og aldri når kartet viser land", async ({ page }) => {
	const hoder = { "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin" };
	const vann = lagPng(256, [209, 245, 255, 255]);
	let erVann = true;
	await page.context().route(
		(url) => url.pathname.startsWith("/fliser/topo/"),
		(rute) => (erVann ? rute.fulfill({ status: 200, contentType: "image/png", headers: hoder, body: vann }) : rute.fallback()),
	);
	await page.goto(`/#vann-${AKSNES}`);
	await expect(page.locator("canvas.vak")).toHaveCount(3, { timeout: 15000 });
	// Vakene tegnes og blir borte igjen av seg selv
	await expect.poll(() => page.locator("canvas.vak").first().evaluate((el) => el.offsetWidth), { timeout: 10000 }).toBeGreaterThan(8);
	erVann = false;
	await page.reload();
	await ventPåVann(page); // oppstarten kan ta over fem sekunder på en travel maskin
	await expect(page.locator("#sheet")).toBeVisible();
	await page.waitForTimeout(2500);
	await expect(page.locator("canvas.vak")).toHaveCount(0);
});
