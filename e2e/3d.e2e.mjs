// 3D-visningen: kartet starter, panelet, «Fly rundt» og været.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil } from "./hjelp.mjs";

const BUADAL = "s607048";

let feil;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
});
test.afterEach(() => expect(feil.filter((f) => !f.includes("GL Driver")), "feil i konsollen").toEqual([]));

/** Kameraets zoom i 3D-kartet. */
const zoom3d = (page) => page.evaluate(async () => (await import("/3d-felles.js")).tilstand.kart.getZoom());

// 3D tegnes uten skjermkort (SwiftShader) og er tregt på GitHubs maskiner. En test
// som tar litt over ett minutt på en vanlig maskin der, tok over to på en treg (målt 2026-12-28)
test.setTimeout(180000);

/**
 * Åpner 3D for et vann og venter til kartet er lastet (statuslinja fylles ut når kartet er klart).
 * Å vente til alt er ferdig tegnet («3d-klar») tok over ett minutt på GitHub.
 */
async function åpne3d(page) {
	await page.goto(`/3d.html?vann=${BUADAL}`);
	await expect(page.locator("#vann-status")).toContainText("Godkjent fiskevann", { timeout: 60000 });
}

test("3D viser vannet, panelet og været", async ({ page }) => {
	await åpne3d(page);
	await expect(page.locator("#vann-navn")).toHaveText("Nedre Buadalsvatnet");
	await expect(page.locator("#vann-status")).toContainText("Godkjent fiskevann");
	await expect(page.locator("#sol-tekst")).toContainText(/Sola/);
	// Falskt varsel med regn og 6 m/s
	await expect(page.locator("#vaer3d")).toBeVisible();
	await expect(page.locator("#vaer3d")).toContainText("6 m/s");
	await expect(page.locator(".regn3d")).toBeVisible();
});

test("3D viser din egen sonemerking fra kartet, tydelig merket som din egen", async ({ page }) => {
	const BREKKEVATNET = "s605741";
	await page.goto(`/#vann-${BREKKEVATNET}`);
	await page.click("[data-merk-sone]");
	await page.selectOption("#skjema-innhold select[name=sone]", "Avaldsnes");
	await page.click("#skjema-innhold button[type=submit]");
	await expect(page.locator("#sheet-content .badge-egen")).toBeVisible();
	await page.goto(`/3d.html?vann=${BREKKEVATNET}`);
	await expect(page.locator("#vann-status")).toHaveText("Din egen merking: Avaldsnes – ikke bekreftet av kommunen", { timeout: 60000 });
	await expect(page.locator("#vann-status .status-prikk")).toHaveClass(/egen/);
	await expect(page.locator(".markør3d .fot")).toHaveClass(/egen/);
});

test("«Fly rundt» folder sammen panelet, og Stopp gir det tilbake", async ({ page }) => {
	await åpne3d(page);
	await page.click("#fly-rundt");
	await expect(page.locator(".panel3d")).toHaveClass(/flyr/);
	// Regnet i varselet tegnes med ett lag mens kameraet flyr, to ellers (hakket på iPad, eieren 2026-12-29)
	const regnlag = page.locator(".regn-skrå > i");
	await expect(regnlag.first()).toHaveCSS("display", "block");
	await expect(regnlag.last()).toHaveCSS("display", "none");
	await expect(page.locator("#stopp-flyging")).toBeVisible();
	await page.click("#stopp-flyging");
	await expect(regnlag.last()).toHaveCSS("display", "block");
	await expect(page.locator(".panel3d")).not.toHaveClass(/flyr/);
});

/**
 * Skriver ned farten (grader per sekund) kameraet blir bedt om å snu seg med, for hvert steg i «Fly
 * rundt». Farten måles ikke med klokka: uten skjermkort tar et bilde flere sekunder på GitHub, og
 * da henger det som leses av kartet, langt etter klokka.
 */
async function loggRotasjon(page) {
	await page.evaluate(async () => {
		const { kart } = (await import("/3d-felles.js")).tilstand;
		const easeTo = kart.easeTo.bind(kart);
		window.rotasjon = [];
		kart.easeTo = (valg, ...resten) => {
			if (valg.bearing !== undefined) window.rotasjon.push(((valg.bearing - kart.getBearing()) / valg.duration) * 1000);
			return easeTo(valg, ...resten);
		};
	});
}
/** Farten i det siste steget kameraet er bedt om, eller null før det første. */
const sisteRotasjon = (page) => page.evaluate(() => window.rotasjon.at(-1) ?? null);

test("fartsvalget slår inn med en gang mens «Fly rundt» går", async ({ page }) => {
	// Grader per sekund: en runde tar 180 sekunder på «Sakte» og 45 på «Rask» (FART i 3d-felles.js)
	const SAKTE = 2;
	const RASK = 8;
	await åpne3d(page);
	await loggRotasjon(page);
	await page.click("#fly-rundt");
	const fart = page.locator(".flyr-rad [data-fart-syklus]");
	await expect(fart).toHaveText("Sakte");
	// Kameraet flytter seg først på plass over vannet, og begynner så å gå rundt
	await expect.poll(() => sisteRotasjon(page), { timeout: 30000 }).toBeCloseTo(SAKTE, 5);
	const stegFør = await page.evaluate(() => window.rotasjon.length);
	await fart.click();
	await fart.click();
	await expect(fart).toHaveText("Rask");
	// Hvert trykk begynner et nytt steg med den nye farten. Før gikk kameraet videre i gammel fart til
	// steget var ferdig, opptil 15 sekunder på «Sakte».
	expect(await page.evaluate(() => window.rotasjon.length)).toBeGreaterThanOrEqual(stegFør + 2);
	expect(await sisteRotasjon(page)).toBeCloseTo(RASK, 5);
	await fart.click();
	await expect(fart).toHaveText("Sakte");
	expect(await sisteRotasjon(page)).toBeCloseTo(SAKTE, 5);
	await page.click("#stopp-flyging");
	expect(await page.evaluate(async () => (await import("/3d-felles.js")).tilstand.kart.isMoving())).toBe(false);
});

test("«Høyt / Nært» flytter kameraet mens «Fly rundt» går", async ({ page }) => {
	// Kameraets zoom i «Fly rundt»: 14,6 som når vannet åpnes, og ett nivå nærmere på «Nært»
	const HØYT = 14.6;
	const NÆRT = 15.6;
	// Lite vindu: størrelsen betyr ikke noe her, og 3D uten skjermkort er tregt i et stort
	await page.setViewportSize({ width: 390, height: 500 });
	await åpne3d(page);
	await loggRotasjon(page);
	await page.click("#fly-rundt");
	const avstand = page.locator(".flyr-rad [data-avstand-syklus]");
	await expect(avstand).toHaveText("Høyt");
	// Kameraet går rundt før første trykk
	await expect.poll(() => sisteRotasjon(page), { timeout: 30000 }).not.toBeNull();
	await avstand.click();
	await expect(avstand).toHaveText("Nært");
	await expect.poll(() => zoom3d(page), { timeout: 30000 }).toBeCloseTo(NÆRT, 1);
	// Kameraet går videre rundt etter byttet
	await expect(page.locator("#fly-rundt")).toHaveAttribute("aria-pressed", "true");
	await avstand.click();
	await expect(avstand).toHaveText("Høyt");
	await expect.poll(() => zoom3d(page), { timeout: 30000 }).toBeCloseTo(HØYT, 1);
	// Et trykk før kameraet er på plass gjelder også, og «Nært» huskes til neste runde
	await page.click("#stopp-flyging");
	await page.click("#fly-rundt");
	await avstand.click();
	await expect(avstand).toHaveText("Nært");
	await expect.poll(() => zoom3d(page), { timeout: 30000 }).toBeCloseTo(NÆRT, 1);
	await page.reload();
	await expect(page.locator("#vann-status")).toContainText("Godkjent fiskevann", { timeout: 60000 });
	await page.click("#fly-rundt");
	await expect(avstand).toHaveText("Nært");
	await expect.poll(() => zoom3d(page), { timeout: 30000 }).toBeCloseTo(NÆRT, 1);
});

test("3D åpner en sjøfiskeplass med nabolapper for andre sjøplasser", async ({ page }) => {
	await page.goto("/3d.html?vann=sjo-27");
	await expect(page.locator("#vann-status")).toContainText("Sjøfiskeplass nr. 27", { timeout: 60000 });
	await expect(page.locator("#vann-navn")).toHaveText("Hemnesmoloen");
	await expect(page.locator("#tilbake")).toHaveAttribute("href", "/#sjo-27");
	await expect(page.locator(".nabo3d").first()).toBeVisible();
});

test("3D viser rutevalget som er valgt i kartet og flyr veien", async ({ page }) => {
	// Samme falske Esri-svar som i kartet: fra vest (raskest) og fra nord
	const rute = (slutt, min) => ({ attributes: { Total_Kilometers: 5, Total_TravelTime: min }, geometry: { paths: [[[5.307, 59.282], slutt]] } });
	await page.context().route(
		(url) => url.hostname === "route-api.arcgis.com",
		(r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ routes: { features: [rute([5.2622, 59.2682], 7.4), rute([5.2337, 59.2423], 19)] } }) }),
	);
	await page.goto(`/3d.html?vann=${BUADAL}&fra=5.307%2C59.282&rute=1&fly=1`);
	await expect(page.locator("#rute3d")).toContainText("Fra nord", { timeout: 60000 });
	await expect(page.locator("#annen-rute")).toHaveText("Annen rute (2/2)");
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true");
	// En lang vei flys fra høyden til brukeren velger noe annet
	await expect(page.locator(".flyr-rad [data-avstand-syklus]")).toHaveText("Høyt");
});

test("en kort tur flys nær terrenget, og «Høyt / Nært» bytter og huskes", async ({ page }) => {
	// Kameraets zoom i «Fly veien»: 15,2 fra høyden og ett nivå nærmere når det flyr nært
	const ZOOM_NÆRT = 16.2;
	// Turforslaget er 1,4 km, under grensen for korte turer (KORT_TUR_M)
	await page.goto("/3d.html?forslag=dalsvatnet-fra-burmavegen&fly=1");
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true", { timeout: 60000 });
	const avstand = page.locator(".flyr-rad [data-avstand-syklus]");
	await expect(avstand).toHaveText("Nært");
	await expect(avstand).toHaveAttribute("aria-label", "Kamera: nær terrenget. Trykk for å bytte.");
	await expect.poll(() => zoom3d(page), { timeout: 60000 }).toBeCloseTo(ZOOM_NÆRT, 1);
	expect(await page.evaluate(() => localStorage.getItem("3d-avstand"))).toBeNull();
	await avstand.click();
	await expect(avstand).toHaveText("Høyt");
	expect(await page.evaluate(() => localStorage.getItem("3d-avstand"))).toBe("høyt");
	// Valget gjelder også neste gang, selv om turen er kort
	await page.reload();
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true", { timeout: 60000 });
	await expect(page.locator(".flyr-rad [data-avstand-syklus]")).toHaveText("Høyt");
});

test("3D: «Fortsett» etter stopp underveis i «Fly veien»", async ({ page }) => {
	const rute = { attributes: { Total_Kilometers: 5, Total_TravelTime: 7.4 }, geometry: { paths: [[[5.307, 59.282], [5.2622, 59.2682]]] } };
	await page.context().route(
		(url) => url.hostname === "route-api.arcgis.com",
		(r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ routes: { features: [rute] } }) }),
	);
	await page.goto(`/3d.html?vann=${BUADAL}&fra=5.307%2C59.282&rute=0&fly=1`);
	// Flyturen er i gang (først venter den på kartbildene). Testen venter ikke på at kameraet flytter
	// seg: uten skjermkort på GitHub kunne det ta over et minutt, og «Fortsett» virker uansett.
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true", { timeout: 60000 });
	await expect(page.locator(".panel3d")).toHaveClass(/flyr/);
	await expect(page.locator("#fortsett-fly")).toBeHidden();
	await page.locator("#stopp-flyging").click();
	await expect(page.locator(".panel3d")).not.toHaveClass(/flyr/);
	await expect(page.locator("#fortsett-fly")).toBeVisible();
	await page.locator("#fortsett-fly").click();
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator(".panel3d")).toHaveClass(/flyr/);
});

test("3D viser en tur fra turlista med navn og hele ruta", async ({ page }) => {
	await page.goto("/3d.html?tur=0");
	await expect(page.locator("#vann-status")).toContainText("Merket tur", { timeout: 60000 });
	await expect(page.locator("#vann-navn")).toHaveText("Fotvatnet rundt");
	await expect(page.locator("#tilbake")).toHaveAttribute("href", "/#turer");
	await expect(page.locator(".turmerke3d")).toContainText("Fotvatnet rundt");
	// Vannet turen går rundt, har navnelapp
	await expect(page.locator(".nabo3d", { hasText: "Fotvatnet" }).first()).toBeAttached();
	// En rute som deler stibiten med andre, valgt i lista
	await page.goto("/3d.html?tur=236&rute=6");
	await expect(page.locator("#vann-navn")).toHaveText("Per Evan stien", { timeout: 60000 });
	await expect(page.locator("#tilbake")).toHaveAttribute("href", "/#turer");
});

test("3D viser en topp fra kartet med navn og høyde", async ({ page }) => {
	await page.goto("/3d.html?topp=t547660");
	await expect(page.locator("#vann-navn")).toHaveText("Dyrafjellet", { timeout: 60000 });
	await expect(page.locator("#vann-status")).toContainText("ca. 171 moh.");
	await expect(page.locator(".toppmerke3d")).toBeVisible();
	await expect(page.locator("#tilbake")).toHaveAttribute("href", "/#topp-t547660");
	// Navnene på vannene og toppene rundt, som rundt et vann (eieren 2026-12-23)
	await expect(page.locator(".nabo3d").first()).toBeAttached({ timeout: 30000 });
	await expect(page.locator(".nabo3d", { hasText: "Dyrafjellet" })).toHaveCount(0);
});

test("3D viser bare ett merke for toppen som er åpen, også når den har to navn", async ({ page }) => {
	// Rossafjellet og Nora Rossafjellet ligger 12 meter fra hverandre i dataene
	await page.goto("/3d.html?topp=t731586");
	await expect(page.locator(".toppmerke3d")).toContainText("Rossafjellet", { timeout: 60000 });
	await expect(page.locator(".nabo3d", { hasText: "Søra Rossafjellet" })).toBeAttached({ timeout: 30000 });
	await expect(page.locator(".nabo3d", { hasText: "Nora Rossafjellet" })).toHaveCount(0);
	// Prikkene under merket er borte, naboens er der fortsatt
	const skjulte = await page.evaluate(async () => (await import("/3d-felles.js")).tilstand.kart.getFilter("topp")[1][2][1]);
	expect(skjulte.sort()).toEqual(["t731586", "t970387"]);
});

/** Trykker i kartet der [lng, lat] står når kameraet har stoppet, som med en finger. */
async function trykkIKartet(page, lngLat) {
	await expect.poll(() => page.evaluate(async () => (await import("/3d-felles.js")).tilstand.kart.isMoving()), { timeout: 60000 }).toBe(false);
	await page.evaluate(async (p) => {
		const { kart } = (await import("/3d-felles.js")).tilstand;
		kart.jumpTo({ center: p, zoom: 14.6, pitch: 0 });
		await new Promise((ferdig) => kart.once("idle", ferdig));
	}, lngLat);
	const punkt = await page.evaluate(async (p) => {
		const { kart } = (await import("/3d-felles.js")).tilstand;
		const { x, y } = kart.project(p);
		const ramme = kart.getCanvas().getBoundingClientRect();
		return { x: ramme.left + x, y: ramme.top + y };
	}, lngLat);
	await page.mouse.click(punkt.x, punkt.y);
}

test("3D: trykk på en topp fra et vann går til toppen, og et trykk på et vann går tilbake", async ({ page }) => {
	const DYRAFJELLET = [5.35488, 59.40894];
	await page.addInitScript(() => localStorage.setItem("vis-topper", "1"));
	await åpne3d(page);
	await page.click("#fly-rundt");
	await page.click("#stopp-flyging");
	await trykkIKartet(page, DYRAFJELLET);
	await expect(page.locator("#vann-navn")).toHaveText("Dyrafjellet", { timeout: 30000 });
	await expect(page.locator("#vann-status")).toContainText("ca. 171 moh.");
	await expect(page.locator(".toppmerke3d")).toBeAttached();
	await expect(page.locator(".markør3d")).toHaveCount(1);
	await expect(page.locator("#tilbake")).toHaveAttribute("href", "/#topp-t547660");
	await expect(page).toHaveURL(/\?topp=t547660$/);
	// Navnelappene går også til toppene og vannene rundt
	const toppLapp = page.locator(".nabo3d[aria-label^='Gå til toppen']").first();
	const navn = await toppLapp.textContent();
	await toppLapp.dispatchEvent("click");
	await expect(page.locator("#vann-navn")).toHaveText(navn);
	await page.locator(".nabo3d:not([aria-label^='Gå til toppen'])").first().dispatchEvent("click");
	await expect(page).toHaveURL(/\?vann=/);
	await expect(page.locator(".toppmerke3d")).toHaveCount(0);
	await expect(page.locator(".markør3d")).toHaveCount(1);
});

test("3D: fra en tur til en topp, og tilbake med et trykk på turen", async ({ page }) => {
	await page.goto("/3d.html?tur=0");
	await expect(page.locator("#vann-navn")).toHaveText("Fotvatnet rundt", { timeout: 60000 });
	const midt = await page.evaluate(async () => (await import("/3d-felles.js")).tilstand.markør.getLngLat().toArray());
	const lapp = page.locator(".nabo3d:not(.turpunkt3d)").first();
	await lapp.dispatchEvent("click");
	await expect(page.locator("#vann-navn")).not.toHaveText("Fotvatnet rundt");
	await trykkIKartet(page, midt);
	await expect(page.locator("#vann-navn")).toHaveText("Fotvatnet rundt", { timeout: 30000 });
	await expect(page.locator(".turmerke3d")).toBeAttached();
	await expect(page.locator("#fly-turen")).toBeVisible();
});

test("3D viser en gåtur fra kartet med punktene øverst", async ({ page }) => {
	await page.goto(`/3d.html?gatur=${BUADAL}~5.30000,59.28000`);
	await expect(page.locator("#vann-navn")).toHaveText("Gåtur", { timeout: 60000 });
	// Punkter uten navn står aldri som «Punkt» (eieren 2026-12-28)
	await expect(page.locator("#vann-status")).not.toContainText("Punkt");
	await expect(page.locator("#rute3d")).toContainText(/Ca\. [\d,]+ km/, { timeout: 30000 });
});

test("3D viser en egen tur med turens navn og stedsnavn på punktene", async ({ page }) => {
	// Falskt svar fra Kartverkets stedsnavn: «Vaulen» ligger 300 m nord for hvert punkt
	await page.context().route(
		(url) => url.hostname === "ws.geonorge.no",
		(r) => {
			const q = new URL(r.request().url()).searchParams;
			const sted = { meterFraPunkt: 300, navneobjekttype: "Vann", stedstatus: "aktiv", representasjonspunkt: { nord: Number(q.get("nord")) + 0.0027, øst: Number(q.get("ost")) }, stedsnavn: [{ skrivemåte: "Vaulen", skrivemåtestatus: "godkjent og prioritert" }] };
			r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ navn: [sted] }) });
		},
	);
	await page.goto(`/3d.html?gatur=5.26000,59.27000,Parkeringen~5.30000,59.28000&navn=${encodeURIComponent("Min tur")}`);
	await expect(page.locator("#vann-navn")).toHaveText("Min tur", { timeout: 60000 });
	await expect(page.locator("#vann-status")).toContainText("Parkeringen → Vaulen");
});

test("en egen tur uten stedsnavn viser ikke «Punkt», og tilbake går til alle turene", async ({ page }) => {
	// Kartverkets stedsnavn var nede 2026-12-28 (503)
	await page.context().route((url) => url.hostname === "ws.geonorge.no", (r) => r.fulfill({ status: 503, body: "" }));
	await page.goto(`/3d.html?gatur=5.219164,59.2513~5.226166,59.250722~5.253895,59.245945~5.286588,59.241263&navn=${encodeURIComponent("Til Sålefjell")}`);
	await expect(page.locator("#vann-navn")).toHaveText("Til Sålefjell", { timeout: 60000 });
	await expect(page.locator("#vann-status")).toHaveText("Steinsfjell → Strigvatnet → Søre Sålefjell");
	await expect(page.locator("#vann-status")).not.toContainText("Punkt");
	await page.click("#tilbake");
	await expect(page.locator("#turliste")).toBeVisible({ timeout: 30000 });
	await expect(page.locator("#turliste-content")).toContainText("Kyststi Åkrasanden–Stavasanden");
	// Nettleseren skriver selv at Kartverket svarte 503; andre feil skal fortsatt stoppe testen
	feil = feil.filter((f) => !f.includes("status of 503"));
});

test("3D viser et turforslag med traseen fra turlista, ikke en ny utregning", async ({ page }) => {
	await page.goto("/3d.html?forslag=akrasanden-stavasanden");
	await expect(page.locator("#vann-navn")).toHaveText("Kyststi Åkrasanden–Stavasanden", { timeout: 60000 });
	await expect(page.locator("#vann-status")).toContainText("Åkrasanden → Stavasanden");
	await expect(page.locator("#rute3d")).toContainText("Ca. 3,2 km én vei");
	await expect(page.locator("#tilbake")).toHaveAttribute("href", "/#turer");
	// Turens navn står i kartet, og punktene og stedene langs turen har navn (eieren 2026-12-23)
	await expect(page.locator(".turmerke3d")).toContainText("Kyststi Åkrasanden–Stavasanden");
	await expect(page.locator(".turpunkt3d", { hasText: "Åkrasanden" })).toBeVisible();
	await expect(page.locator(".turpunkt3d", { hasText: "Stavasanden" })).toBeVisible();
	// Sjøfiskeplassene langs turen har navn også når 3D ikke er åpnet for en sjøplass (eieren 2026-12-24)
	// Navnene vises først når kameraet er fremme (NABO_MIN_ZOOM), og innflygingen er treg uten skjermkort
	await expect(page.locator(".nabo3d", { hasText: "Farlandshammaren" })).toBeVisible({ timeout: 30000 });
	expect(await page.evaluate(async () => (await (await import("/3d-felles.js")).tilstand.kart.getSource("sjo").getData()).features.map((f) => f.properties.navn))).toContain("Farlandshammaren");
	// «Fly turen» står framme, ikke under «Veien»
	await page.click("#fly-turen");
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true");
	// Underveis kommer plassene kameraet nærmer seg, også de som ikke sto der før flyturen
	await expect(page.locator(".nabo3d", { hasText: "Mortholmen, Ytre" })).toBeVisible({ timeout: 60000 });
	// Navnene følger kameraet langs turen, og de faste punktene blir stående
	await expect(page.locator(".turpunkt3d", { hasText: "Åkrasanden" })).toBeAttached();
});

test("3D: «Fra meg» når en tur vises gir veien til turen og så hele turen", async ({ page }) => {
	const rute = { attributes: { Total_Kilometers: 5, Total_TravelTime: 7.4 }, geometry: { paths: [[[5.307, 59.282], [5.1905, 59.2495]]] } };
	await page.context().route(
		(url) => url.hostname === "route-api.arcgis.com",
		(r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ routes: { features: [rute] } }) }),
	);
	await page.context().grantPermissions(["geolocation"]);
	await page.context().setGeolocation({ longitude: 5.307, latitude: 59.282 });
	await page.goto("/3d.html?forslag=akrasanden-stavasanden");
	await expect(page.locator("#rute3d")).toContainText("Ca. 3,2 km én vei", { timeout: 60000 });
	await page.click("#vei-knapp");
	await page.click("[data-vei-fra='posisjon']");
	await expect(page.locator("#rute3d")).toContainText("Kjøring ca. 7 min (5,0 km)", { timeout: 60000 });
	await expect(page.locator("#rute3d")).toContainText("Så turen: Ca. 3,2 km én vei");
	await expect(page.locator("#fly-turen")).toBeHidden();
	// «Skjul» tar bort veien; turen står igjen
	await page.click("#skjul-veien");
	await expect(page.locator("#rute3d")).not.toContainText("Kjøring");
	await expect(page.locator("#rute3d")).toContainText("Ca. 3,2 km én vei");
	await expect(page.locator("#fly-turen")).toBeVisible();
});

// ---------- Andre kommuner ----------

/** Velger kommunen før siden lastes, slik kommunevalget lagrer den. */
const velgKommune = (page, id) => page.addInitScript((k) => localStorage.setItem("kommune", k), id);

test("3D i en liten kommune (Utsira) åpner nærmere enn oversikten for Karmøy, med kommunens vann", async ({ page }) => {
	await velgKommune(page, "utsira");
	await page.goto("/3d.html");
	await expect(page.locator("#melding3d")).toHaveText("Trykk på et vann for å se det nærmere.", { timeout: 60000 });
	expect(await zoom3d(page)).toBeGreaterThan(11);
	const LAUGARVATNET = "s366718";
	await page.goto(`/3d.html?vann=${LAUGARVATNET}`);
	await expect(page.locator("#vann-navn")).toHaveText("Laugarvatnet", { timeout: 60000 });
	await expect(page.locator("#vann-status")).toContainText("Usikkert");
});

test("3D zoomer ikke helt inn på en kort stibit (Etne), og viser fjellvann der", async ({ page }) => {
	await velgKommune(page, "etne");
	// Stibit 0 i Etne er noen titalls meter lang
	await page.goto("/3d.html?tur=0");
	await expect(page.locator("#vann-status")).toContainText("Merket tur", { timeout: 60000 });
	await expect.poll(() => page.evaluate(async () => (await import("/3d-felles.js")).tilstand.kart.isMoving()), { timeout: 30000 }).toBe(false);
	expect(await zoom3d(page)).toBeLessThanOrEqual(16);
	const SAUANUTVATNET = "s792406";
	await page.goto(`/3d.html?vann=${SAUANUTVATNET}`);
	await expect(page.locator("#vann-navn")).toHaveText("Sauanutvatnet", { timeout: 60000 });
});

test("målingen av hakking (?maling=1) venter på «Start målingen» og flyr så turen", async ({ page }) => {
	await page.goto("/3d.html?forslag=karmoymarsjen&maling=1");
	await page.locator(".maling3d").getByRole("button", { name: "Start målingen" }).click({ timeout: 60000 });
	await expect(page.locator(".maling3d")).toContainText("Måler: tur 1 av 6", { timeout: 60000 });
	await expect(page.locator("#fly-veien")).toHaveAttribute("aria-pressed", "true", { timeout: 60000 });
});
