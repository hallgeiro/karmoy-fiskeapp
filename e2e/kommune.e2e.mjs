// Kommunevalget: knappen i tittelen, bytte til Bokn og tilbake, og at Bokn viser fiskekort, forbud
// og fritt fiske slik kommunen har svart, uten det som bare gjelder Karmøy.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";
import { KOMMUNER } from "../public/kommuner.js";

/** Vatnalandsvatnet (fiskekort), Torlandsvatnet (drikkevann) og Boknabergvatnet (fritt fiske) i Bokn. */
const VATNALAND = "s365076";
const TORLAND = "s607080";
/** Aksnesvatnet på Karmøy. */
const AKSNES = "s123643";

let feil;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

/** Venter til Bokns vann er tegnet (Bokn har færre vann enn ventPåVann krever). */
const ventPåBokn = (page) => expect(page.locator(".vann-marker .pin-fritt")).toHaveCount(33, { timeout: 30000 });

/** Velger Bokn i dialogen og venter til Bokns vann er tegnet. */
async function byttTilBokn(page) {
	await page.locator("#kommune-knapp").click();
	await page.locator('[data-velg-kommune="bokn"]').click();
	// Byttet laster siden på nytt, og det tar mer enn fem sekunder på en travel testmaskin
	await expect(page.locator("#kommune-knapp")).toContainText("Bokn", { timeout: 30000 });
	await ventPåBokn(page);
}

test("appen heter Tur og Fisk og starter med Karmøy", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect(page).toHaveTitle("Tur og Fisk");
	await expect(page.locator("#kommune-knapp")).toContainText("Karmøy");
	await expect(page.locator("#regler-title")).toHaveText("Regler & fiskekort på Karmøy");
	// Bare Karmøys innstillinger er lastet, ikke Bokns
	const lastet = await page.evaluate(() => performance.getEntriesByType("resource").map((r) => new URL(r.name).pathname));
	expect(lastet).toContain("/kommuner/karmoy.js");
	expect(lastet.filter((sti) => sti.includes("bokn"))).toEqual([]);
});

test("velgeren viser de åtte kommunene, og de som ikke er klare, kan ikke velges", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.locator("#kommune-knapp").click();
	await expect(page.locator(".kommuneliste li")).toHaveCount(8);
	await expect(page.locator('[data-velg-kommune="karmoy"]')).toHaveAttribute("aria-pressed", "true");
	const ikkeKlare = KOMMUNER.filter((k) => !k.klar);
	await expect(page.locator(".kommuneliste button:disabled")).toHaveCount(ikkeKlare.length);
	if (ikkeKlare.length) await expect(page.locator(".kommuneliste button:disabled").first()).toContainText("Kommer");
	for (const id of ["haugesund", "sveio", "utsira"]) await expect(page.locator(`[data-velg-kommune="${id}"]`)).toBeEnabled();
	await page.locator("#skjema [data-avbryt]").click();
	await expect(page.locator("#skjema")).not.toHaveAttribute("open", "");
});

test("veien fra et sted valgt i Etne virker etter bytte til Bokn", async ({ page }) => {
	test.setTimeout(120000); // 3D lastes også, og det er tregt uten skjermkort
	const ETNE = { lng: 5.934, lat: 59.664 };
	const TORLAND_VEI = [5.445, 59.215];
	await page.addInitScript((s) => {
		localStorage.setItem("kommune", "bokn");
		localStorage.setItem("rute-startsted", JSON.stringify(s));
	}, ETNE);
	const rute = { attributes: { Total_Kilometers: 77.7, Total_TravelTime: 70 }, geometry: { paths: [[[ETNE.lng, ETNE.lat], TORLAND_VEI]] } };
	await page.context().route(
		(url) => url.hostname === "route-api.arcgis.com",
		(r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ routes: { features: [rute] } }) }),
	);
	await page.goto(`/#vann-${TORLAND}`);
	await page.click("[data-vei-fra='sist']");
	await expect(page.locator("#rute-boks")).toContainText("77,7 km");
	// Startstedet ligger utenfor Bokns kartområde, men skal synes i kartet så lenge veien vises
	const start = page.locator('#map path[fill="#ff2bd6"]');
	await expect(start).toBeInViewport();
	await page.waitForTimeout(1000); // kartet skal ikke gli tilbake til Bokn
	await expect(start).toBeInViewport();
	await page.locator("[data-rute-skjul]").click();
	await expect(page.locator("#rute-boks")).toBeHidden();
	await expect(start).toHaveCount(0);
	// 3D godtar det samme startstedet. Lite vindu: bredden betyr ikke noe her, og 3D uten skjermkort er tregt i et stort
	await page.setViewportSize({ width: 390, height: 600 });
	await page.goto(`/3d.html?vann=${TORLAND}&fra=${ETNE.lng}%2C${ETNE.lat}&rute=0`);
	await expect(page.locator("#rute3d")).toContainText("77,7 km", { timeout: 60000 });
	const grenser = await page.evaluate(async () => (await import("/3d-felles.js")).tilstand.kart.getMaxBounds().toArray());
	expect(grenser[1][0]).toBeGreaterThan(ETNE.lng);
});

test("bytte til Bokn viser Bokns vann med fiskekort, forbud og fritt fiske", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	await byttTilBokn(page);
	// Valget huskes, og vannet fra Karmøy er borte fra adressen og kartet
	expect(await page.evaluate(() => localStorage.getItem("kommune"))).toBe("bokn");
	expect(new URL(page.url()).hash).toBe("");
	await expect(page.locator(".vann-marker")).toHaveCount(35);
	await expect(page.locator(".vann-marker .pin-fritt")).toHaveCount(33);
	await expect(page.locator(".vann-marker .pin-fiskekort")).toHaveCount(1);
	await expect(page.locator(".vann-marker .pin-forbud")).toHaveCount(1);
	await expect(page.locator("#regler-title")).toHaveText("Regler & fiskekort i Bokn");

	// Fritt fiske, med henvisning til servicetorget
	await page.locator('.vann-marker[title="Boknabergvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-fritt")).toContainText("Fritt fiske");
	await expect(page.locator("#sheet-content .alert-fritt")).toContainText("servicetorget i Bokn kommune");
	await expect(page.locator("#sheet-content [data-merk-sone]")).toHaveCount(0);
	await expect(page.locator("#sheet-content")).not.toContainText("Kommunens fiskekart");

	// Fiskekort: servicetorget, ikke en privatperson
	await page.goto(`/#vann-${VATNALAND}`);
	await page.reload();
	await ventPåBokn(page);
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Fiskekort påbudt · Bokn kommune");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Servicetorget i Bokn kommune");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("52 75 25 00");

	// Forbud i drikkevannet
	await page.goto(`/#vann-${TORLAND}`);
	await page.reload();
	await ventPåBokn(page);
	await expect(page.locator("#sheet-content .alert-danger")).toContainText("drikkevannskilde");
	await expect(page.locator("#sheet-content [data-ny=fangst]")).toHaveCount(0);
});

test("Bokn har egne regler og kilder, og ikke sjøfiskekart og soner fra Karmøy", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "bokn"));
	await page.goto("/");
	await ventPåBokn(page);
	await page.locator("#nav-regler").click();
	const regler = page.locator("#regler-content");
	await expect(regler).toContainText("Fiskekort i Bokn");
	await expect(regler).toContainText("Blå vann er frie å fiske i ifølge kommunen.");
	await expect(regler).not.toContainText("Karmøy");
	// Sjøfiske i Bokn har egne regler med kilde, ikke Karmøys
	await expect(regler).toContainText("Sjøfiske fra land");
	await expect(regler).toContainText("Tungenes og Kårstø");
	await expect(regler).not.toContainText("Vipps");
	await regler.locator("[data-vis-kilder]").click();
	await expect(page.locator("#kilder [data-kilde-fiskekort]")).toContainText("Bokn kommunes svar");
	await expect(page.locator("#kilder")).not.toContainText("Sjøfiskeplassene (navn");
	await expect(page.locator("#kilder")).toContainText("Kommunen har ikke noe sjøfiskekart");
	await page.locator("#kilder .sheet-close").click();
	// Tegnforklaringen: fritt fiske er en egen rad, og «Ukjent fiskerett» vises ikke
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("#legend-list")).toContainText("Fritt fiske");
	await expect(page.locator("#legend-list")).toContainText("Sjøfiske fra land");
	await expect(page.locator("#legend-list")).not.toContainText("Ukjent fiskerett");
	// Forslagene uten kilde for fiske er oransje og har sin egen linje når sjøfiske er på
	await expect(page.locator(".legend-forslag")).toHaveCount(0);
	await page.locator("[data-sjo]").click();
	await expect(page.locator(".sjo-marker")).toHaveCount(4);
	await expect(page.locator(".sjo-marker.sjo-forslag")).toHaveCount(2);
	await expect(page.locator(".legend-forslag")).toContainText("uten kilde for fiske (2)");
	await expect(page.locator(".legend-sjo")).toContainText("(2)");
	await page.locator("[data-sjo]").click();
	// Bare Bokns data er hentet
	const lastet = await page.evaluate(() => performance.getEntriesByType("resource").map((r) => new URL(r.name).pathname));
	expect(lastet).toContain("/kommuner/bokn.js");
	expect(lastet.filter((sti) => sti.startsWith("/data/")).every((sti) => sti.startsWith("/data/bokn/"))).toBe(true);
	expect(lastet).not.toContain("/kommuner/karmoy.js");
});

test("loggen følger med når kommunen byttes, og tilbake til Karmøy gir Karmøys vann igjen", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	await page.locator("#sheet-content [data-ny=fangst]").click();
	await page.locator("#skjema [name=art]").fill("Ørret");
	await page.locator("#skjema button[type=submit]").click();
	await expect(page.locator("#skjema")).not.toHaveAttribute("open", "");

	await byttTilBokn(page);
	await page.locator("#nav-logg").click();
	await expect(page.locator("#logg-content")).toContainText("Aksnesvatnet");
	await page.locator("#logg .sheet-close").click();

	await page.locator("#kommune-knapp").click();
	await page.locator('[data-velg-kommune="karmoy"]').click();
	await expect(page.locator("#kommune-knapp")).toContainText("Karmøy");
	await ventPåVann(page);
	await expect(page.locator(".vann-marker .pin-fritt")).toHaveCount(0);
	await expect(page.locator(`.vann-marker[title="Aksnesvatnet"]`)).toHaveCount(1);
});

test("uten nett byttes ikke kommunen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.route("**/data/bokn/seed.sql", (r) => r.abort());
	await page.locator("#kommune-knapp").click();
	await page.locator('[data-velg-kommune="bokn"]').click();
	await expect(page.locator("#skjema .skjema-feil")).toHaveText("Du må ha nett for å bytte kommune. Prøv igjen når du har dekning.");
	expect(await page.evaluate(() => localStorage.getItem("kommune"))).toBeNull();
	// Den avbrutte hentingen gir en linje i konsollen; den er ventet her
	feil.length = 0;
});

test("kommunens datafiler lagres til bruk uten nett alt ved første besøk", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
	for (const fil of ["sjofiske", "turer", "topper", "turforslag"]) {
		await expect.poll(() => page.evaluate(async (sti) => !!(await caches.match(sti)), `/data/karmoy/${fil}.json`), fil).toBe(true);
	}
	// Bare den valgte kommunens data er lagret
	expect(await page.evaluate(async () => !!(await caches.match("/data/bokn/topper.json")))).toBe(false);
});

test("«Finn kommunen der jeg er» merker kommunen i lista uten å bytte selv", async ({ page }) => {
	await page.context().grantPermissions(["geolocation"]);
	await page.context().setGeolocation({ latitude: 59.21, longitude: 5.44 });
	await page.route("https://ws.geonorge.no/kommuneinfo/v1/punkt*", (rute) =>
		rute.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin" }, body: JSON.stringify({ kommunenavn: "Bokn", kommunenummer: "1145" }) }),
	);
	await page.goto("/");
	await ventPåVann(page);
	await page.locator("#kommune-knapp").click();
	await page.locator("[data-finn-kommune]").click();
	await expect(page.locator(".kommuneforslag")).toHaveText("Du er i Bokn. Trykk på Bokn i lista for å bytte.");
	await expect(page.locator('[data-velg-kommune="bokn"]')).toHaveClass(/her/);
	await expect(page.locator("#kommune-knapp")).toContainText("Karmøy");
});

// ---------- Vindafjord, Etne og Tysvær ----------

/** Kommunene uten kommunalt fiskekart: vann med fiskekort fra Inatur, resten «kontakt grunneier». */
const INATUR_KOMMUNER = [
	{ id: "vindafjord", navn: "Vindafjord", vann: 211, fiskekort: 9, fritt: 4, kortvann: "s731857", merke: "✓ Fiskekort påbudt", selger: "Vatsvatnet Grunneigarlag", ukjent: "Vatnakvamsvatnet" },
	{ id: "etne", navn: "Etne", vann: 158, fiskekort: 19, fritt: 0, kortvann: "s367700", merke: "✓ Fiskekort påbudt · Stordalsvatnet Fiskelag", selger: "Stordalsvatnet Fiskelag", ukjent: "Rullestadvatnet" },
	{ id: "tysvaer", navn: "Tysvær", vann: 235, fiskekort: 0, fritt: 0, kortvann: null, merke: null, selger: "Vigdar Grunneigarlag", ukjent: "Aksdalsvatnet" },
];

for (const k of INATUR_KOMMUNER) {
	test(`${k.navn} viser fiskekort bare der kilden er lest, og resten som kontakt grunneier`, async ({ page }) => {
		await page.addInitScript((id) => localStorage.setItem("kommune", id), k.id);
		await page.goto(k.kortvann ? `/#vann-${k.kortvann}` : "/");
		await expect(page.locator(".vann-marker")).toHaveCount(k.vann, { timeout: 30000 });
		await expect(page.locator("#kommune-knapp")).toContainText(k.navn);
		await expect(page.locator(".vann-marker .pin-fiskekort")).toHaveCount(k.fiskekort);
		await expect(page.locator(".vann-marker .pin-fritt")).toHaveCount(k.fritt);
		await expect(page.locator(".vann-marker .pin-forbud")).toHaveCount(0);

		// Vannet med fiskekort viser til Inatur, uten telefon til en privatperson
		if (k.kortvann) {
			await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText(k.merke);
			await expect(page.locator("#sheet-content .salg-liste")).toContainText(k.selger);
			await expect(page.locator("#sheet-content .salg-liste a").first()).toHaveAttribute("href", /^https:\/\/www\.inatur\.no\/fiske\//);
		}

		// Et vann uten lest kilde: kontakt grunneier, ikke fritt fiske og ingen soneknapp
		await page.locator(`.vann-marker[title="${k.ukjent}"]`).first().dispatchEvent("click");
		await expect(page.locator("#sheet-content .alert-ukjent")).toContainText("kontakt grunneier");
		await expect(page.locator("#sheet-content .alert-fritt")).toHaveCount(0);
		await expect(page.locator("#sheet-content [data-merk-sone]")).toHaveCount(0);

		// «Regler & kort» og kildene er kommunens egne
		await expect(page.locator("#regler-title")).toHaveText(`Regler & fiskekort i ${k.navn}`);
		const regler = page.locator("#regler-content");
		await expect(regler).toContainText(`Fiskekort i ${k.navn}`);
		await expect(regler).toContainText(k.selger);
		await expect(page.locator("#kilder [data-kilde-fiskekort]")).toContainText("Inatur");
	});
}

test("Vindafjord viser fritt fiske og fiskekort hos grunneier slik kommunens side sier, uten navn på selgeren", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "vindafjord"));
	await page.goto("/");
	await expect(page.locator(".vann-marker")).toHaveCount(211, { timeout: 30000 });
	await page.locator('.vann-marker[title="Gjerdesdalsvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-fritt")).toContainText("Kommunen oppgir fritt fiske");
	await page.locator('.vann-marker[title="Fjellgardsvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Fiskekort påbudt");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Grunneierne ved Fjellgardsvatnet");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Dagskort 50 kr, årskort 200 kr");
	await expect(page.locator("#sheet-content .salg-liste a")).toHaveAttribute("href", /vindafjord\.kommune\.no/);
	await expect(page.locator("#sheet-content .salg-liste .tel")).toHaveCount(0);
	// Fritt fiske bare fra én eiendom: oransje, med det kommunen skriver
	await page.locator('.vann-marker[title="Stokkadalsvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-usikkert")).toContainText("fra én grunneiers eiendom");
	// Tegnforklaringen og «Regler & kort» forklarer de blå vannene
	await expect(page.locator("#regler-content")).toContainText("Blå vann er frie å fiske i ifølge kommunen.");
	// På mobil ligger infoboksen over fiskeknappen (tredje i knapperaden fra v1.0.675): lukk den først
	await page.click("#sheet [data-lukk]");
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("#legend-list")).toContainText("Fritt fiske");
	await expect(page.locator("#legend-list")).toContainText("Ukjent fiskerett");
	// Vannlista er gruppert etter fiskerett i en kommune uten landsdeler, med lukkede nedtrekk
	await page.click("[data-vannliste]");
	await expect(page.locator("#vannliste-title")).toHaveText("Vann i Vindafjord");
	await expect(page.locator("#vannliste-content summary > span:last-child")).toContainText(["Fiskekort", "Fritt fiske", "Usikkert"]);
	await expect(page.locator("#vannliste-content details[open]")).toHaveCount(0);
	await page.locator("#vannliste-content details", { hasText: "Fiskekort" }).locator("summary").click();
	await expect(page.locator('#vannliste-content [data-vann] strong:text-is("Fjellgardsvatnet")')).toBeVisible();
});

test("Etne viser fiskekort i Midtre Etnefjell etter kartet på Inatur, og vannene nær grensa som usikre", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "etne"));
	await page.goto("/");
	await expect(page.locator(".vann-marker")).toHaveCount(158, { timeout: 30000 });
	await expect(page.locator(".vann-marker .pin-usikkert")).toHaveCount(11);
	await page.locator('.vann-marker[title="Løkjelsvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Fiskekort påbudt · Midtre Etnefjell");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Midtre Etnefjell Jakt- og fiskelag");
	await expect(page.locator("#sheet-content .salg-liste a").first()).toHaveAttribute("href", "https://www.inatur.no/fiske/69d6541af4867921172097e0");
	await page.locator('.vann-marker[title="Flåtevatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-usikkert")).toContainText("ved grensa for fiskekortet i Midtre Etnefjell");
	await expect(page.locator("#regler-content")).toContainText("Midtre Etnefjell Jakt- og fiskelag");
});

/** Åpner appen med en kommune valgt fra før og venter til vannene er tegnet. */
async function åpneKommune(page, id, antallVann, sti = "/") {
	await page.addInitScript((k) => localStorage.setItem("kommune", k), id);
	await page.goto(sti);
	await expect(page.locator(".vann-marker")).toHaveCount(antallVann, { timeout: 30000 });
}

test("Haugesund viser Haugesundskortet, forbudene og private vann som «kontakt grunneier»", async ({ page }) => {
	await åpneKommune(page, "haugesund", 50, "/#vann-s244637");
	await expect(page.locator("#kommune-knapp")).toContainText("Haugesund");
	await expect(page.locator(".vann-marker .pin-fiskekort")).toHaveCount(5);
	await expect(page.locator(".vann-marker .pin-forbud")).toHaveCount(7);
	await expect(page.locator(".vann-marker .pin-fritt")).toHaveCount(0);
	// Eivindsvatnet: gratis felleskort fra jeger- og fiskerforeningen
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Gratis fiskekort · Haugesundskortet");
	await expect(page.locator("#sheet-content .grunneierlag")).toContainText("Haugesund og Omegn Jeger- og Fiskerforening");
	await expect(page.locator("#sheet-content .salg-liste a")).toHaveAttribute("href", /inatur\.no/);

	// Vigdarvatnet har en annen kortordning i samme kommune
	await page.locator('.vann-marker[title="Vigdarvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Fiskekort påbudt · Vigdarvassdraget");
	await expect(page.locator("#sheet-content .grunneierlag")).toContainText("Vigdar Grunneigarlag");

	// Toskatjørn: godkjent med kortet (eieren 2026-12-22), og appen sier hva kommunen skriver
	await page.locator('.vann-marker[title="Toskatjørn"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Gratis fiskekort · Haugesundskortet");
	await expect(page.locator("#sheet-content")).toContainText("Kommunen skriver at Toskatjørn er et privat vann");

	// Privat vann: kontakt grunneier, med kildens ord
	await page.locator('.vann-marker[title="Sandvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-ukjent")).toContainText("kontakt grunneier");
	await expect(page.locator("#sheet-content")).toContainText("Privat vann med grunneiernes egne ordninger");
	await expect(page.locator("#sheet-content [data-merk-sone]")).toHaveCount(0);

	// Kvalavassdraget er ikke åpnet for fiske
	await page.locator('.vann-marker[title="Arkavatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-danger")).toContainText("ikke åpnet for fiske");
	await expect(page.locator("#sheet-content [data-ny=fangst]")).toHaveCount(0);
});

test("Sveio viser fiskeplassene i Vigdarvassdraget med priser fra Inatur", async ({ page }) => {
	await åpneKommune(page, "sveio", 199);
	await expect(page.locator(".vann-marker .pin-fiskekort")).toHaveCount(16);
	await expect(page.locator(".vann-marker .pin-fritt")).toHaveCount(0);
	await page.locator('.vann-marker[title="Åsevatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Fiskekort påbudt · Vigdarvassdraget");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Dagskort 50 kr");
	await page.locator("#sheet .sheet-close").click();
	await page.locator("#nav-regler").click();
	await expect(page.locator("#regler-content")).toContainText("Fiskekort i Sveio");
	await expect(page.locator("#regler-content")).toContainText("Fisk over 500 g skal settes tilbake");
	await expect(page.locator("#regler-content")).not.toContainText("Karmøy");
});

test("Utsira viser drikkevannet som usikkert (oransje), og turene på øya", async ({ page }) => {
	await åpneKommune(page, "utsira", 2);
	await expect(page.locator(".vann-marker .pin-ukjent")).toHaveCount(1);
	await expect(page.locator(".vann-marker .pin-usikkert")).toHaveCount(1);
	await expect(page.locator("#legend")).toContainText("Usikkert");
	await page.locator('.vann-marker[title="Laugarvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-usikkert")).toContainText("Usikkert – sjekk før du fisker");
	await expect(page.locator("#sheet-content .alert-usikkert")).toContainText("oppstemt drikkevann");
	await page.locator("#sheet .sheet-close").click();
	await page.locator("#nav-regler").click();
	await expect(page.locator("#regler-content")).toContainText("Ferskvannsfiske på Utsira");
	await expect(page.locator("#regler-content")).toContainText("Nordvikvågen");
	await expect(page.locator("#regler-content")).not.toContainText("Grønne vann på kartet krever fiskekort");
	await page.locator("#regler .sheet-close").click();
	await page.locator("#turer-knapp").click();
	await expect(page.locator("#turliste")).toContainText("Vikingløypa");
});

test("søket finner et vann i en annen kommune, bytter dit og åpner vannet", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	// Registrene hentes ikke før brukeren søker
	const hentet = () => page.evaluate(() => performance.getEntriesByType("resource").filter((r) => r.name.endsWith("/sok.json")).length);
	expect(await hentet()).toBe(0);
	await page.locator("#kommune-knapp").click();
	await page.locator("#kommunesøk").fill("vatnaland");
	const treff = page.locator(".søketreff button");
	await expect(treff).toHaveCount(1);
	await expect(treff).toContainText("Vatnalandsvatnet");
	await expect(treff).toContainText("Vann · Bokn");
	// Ett register per klar kommune
	expect(await hentet()).toBe(KOMMUNER.filter((k) => k.klar).length);
	await treff.click();
	await expect(page.locator("#kommune-knapp")).toContainText("Bokn");
	await ventPåBokn(page);
	await expect(page.locator("#sheet-content")).toContainText("Vatnalandsvatnet");
});

test("søket åpner et vann i kommunen som alt er valgt", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.locator("#kommune-knapp").click();
	await page.locator("#kommunesøk").fill("aksnesv");
	await page.locator(".søketreff button", { hasText: "Aksnesvatnet" }).first().click();
	await ventPåVann(page);
	await expect(page).toHaveURL(new RegExp(`#vann-${AKSNES}$`));
	await expect(page.locator("#kommune-knapp")).toContainText("Karmøy");
});

test("Bokn viser friluftsområdene fra Friluftsrådet Vest, og de kan slås av", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	// Karmøy har sjøfiskeplasser og ingen friluftsområder i kartet
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("[data-friluft]")).toHaveCount(0);
	await page.locator("#fiske-knapp").click();
	await byttTilBokn(page);
	await expect(page.locator(".friluft-marker")).toHaveCount(4);
	await page.locator('.friluft-marker[title="Ognahabn"]').click({ force: true });
	const vindu = page.locator(".leaflet-popup .friluft-info");
	await expect(vindu).toContainText("Offentlig friluftsområde");
	await expect(vindu).toContainText("Kilden sier ikke om det er en fiskeplass her.");
	await expect(vindu.locator("a")).toHaveAttribute("href", "https://www.frivest.no/lokalt/bokn-kommune/ognahabn");
	// Nordre Vågholmen har ingen veibeskrivelse: står ved stedsnavnet, stiplet og merket omtrentlig
	const holme = page.locator('.friluft-marker[title="Nordre Vågholmen"]');
	await expect(holme.locator(".pin-omtrentlig")).toHaveCount(1);
	await holme.click({ force: true });
	// Det forrige vinduet kan fortsatt tones ut
	await expect(vindu.last()).toContainText("Omtrentlig sted");
	await expect(vindu.last()).toContainText("Regn med at du trenger båt");
	await page.locator(".leaflet-popup-close-button").last().click();
	await page.locator("#fiske-knapp").click();
	const rad = page.locator("[data-friluft]");
	await expect(rad).toContainText("Friluftsområder");
	await expect(rad).toContainText("(4)");
	await expect(rad).toHaveAttribute("aria-pressed", "true");
	await rad.click();
	await expect(page.locator(".friluft-marker")).toHaveCount(0);
	await expect(page.locator("[data-friluft]")).toHaveAttribute("aria-pressed", "false");
	await page.locator("[data-friluft]").click();
	await expect(page.locator(".friluft-marker")).toHaveCount(4);
});

test("Vindafjord viser sjøfiskeplassene med kilde og fredningssone, og Utsira de fire fra kommunen", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "vindafjord"));
	await page.goto("/");
	await expect(page.locator(".vann-marker:not(.sjo-marker)")).toHaveCount(211, { timeout: 30000 });
	await expect(page.locator(".sjo-marker")).toHaveCount(0);
	await page.locator("#fiske-knapp").click();
	await page.locator("[data-sjo]").click();
	await expect(page.locator(".sjo-marker")).toHaveCount(18);
	await expect(page.locator(".sjo-forslag")).toHaveCount(0);
	// Otertong: kommunens plass, arter fra kilden og fredningssonen ved Svendsbøelva
	await expect(page.locator("#legend-list")).toContainText("Plasser der en kilde nevner fiske (18)");
	await page.goto("/#sjo-401");
	await page.reload();
	const ark = page.locator("#sheet-content");
	await expect(ark.locator("h2")).toHaveText("Otertong");
	await expect(ark.locator(".badge-sjo")).toContainText("Vindafjord kommune");
	await expect(ark.locator(".badge-sjo")).not.toContainText("nr.");
	await expect(ark.locator(".sjo-sone")).toContainText("Svendsbøelva");
	await expect(ark.locator("[data-sjo-arter]")).toContainText("Sjøørret");
	await expect(ark.locator(".sjo-regler")).toContainText("Vikedalselva");
	await expect(ark.locator(".sjo-regler")).not.toContainText("Karmøy kommune");
	await expect(ark.locator(".actions a", { hasText: "Kilden" })).toHaveAttribute("href", /vindafjord\.kommune\.no/);
	// Utsira: de fire plassene kommunen beskriver
	await page.addInitScript(() => localStorage.setItem("kommune", "utsira"));
	await page.goto("/#sjo-701");
	await page.reload();
	await expect(ark.locator("h2")).toHaveText("Moloen i Nordvikvågen");
	await expect(ark.locator(".badge-sjo")).toContainText("Utsira kommune");
	await expect(ark.locator("[data-sjo-arter]")).toContainText("Makrell");
	await expect(ark.locator(".sjo-regler")).not.toContainText("Tungenes");
	await page.locator("#sheet .sheet-close").click();
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("#legend-list")).toContainText("Plasser der en kilde nevner fiske (4)");
	await expect(page.locator(".sjo-marker")).toHaveCount(4);
});

test("Vindafjord har kommunens turer i turlista, én nedtrekk per bygd, og turen åpnes i kartet", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "vindafjord"));
	await page.goto("/");
	await expect(page.locator(".vann-marker:not(.sjo-marker)")).toHaveCount(211, { timeout: 30000 });
	await page.locator("#turer-knapp").click();
	const liste = page.locator("#turliste-content");
	await expect(liste.locator("h3", { hasText: "Turer fra Vindafjord kommune" })).toBeVisible();
	// Ni bygder, og Kartverkets merkede turer
	await expect(liste.locator("details.tur-gruppe")).toHaveCount(10);
	await expect(liste.locator("details.tur-gruppe summary").first()).toContainText("Ølen");
	// Lukket til du åpner bygda
	const tur = liste.locator("[data-forslag='vindafjord-olen-rundtur-roafjellet']");
	await expect(tur).toBeHidden();
	await liste.locator("details.tur-gruppe summary", { hasText: "Ølen" }).first().click();
	await expect(tur).toBeVisible();
	await tur.click();
	await expect(page.locator("#turliste")).toBeHidden();
	const ark = page.locator("#sheet-content");
	await expect(ark.locator("h2")).toHaveText("Rundtur Roafjellet");
	await expect(ark.locator(".tur-fakta")).toContainText("rundtur");
	await expect(ark).toContainText("Kommunen oppgir 7 km");
	await expect(ark.locator(".actions a", { hasText: "Kommunens beskrivelse" })).toHaveAttribute("href", /vindafjord\.kommune\.no\/.*\/olen\/$/);
	await expect(ark.locator(".tur-mer")).toContainText("omtrentlige");
	await expect(page.locator(".sted-etikett", { hasText: "Start" })).toHaveCount(1);
	await expect(page).toHaveURL(/#forslag-vindafjord-olen-rundtur-roafjellet$/);
	// Adressen åpner turen igjen, og 3D-lenken peker på samme tur
	await page.reload();
	await expect(ark.locator("h2")).toHaveText("Rundtur Roafjellet");
	await expect(ark.locator("a[data-se-3d]").first()).toHaveAttribute("href", /forslag=vindafjord-olen-rundtur-roafjellet/);
});

test("topplista har toppene med tur øverst, åpner toppen med «Tur hit», og «Lukk» går tilbake til lista", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "vindafjord"));
	await page.goto("/");
	await expect(page.locator(".vann-marker")).toHaveCount(211, { timeout: 30000 });
	await page.click("#turer-knapp");
	await page.click("[data-toppliste]");
	await expect(page.locator("#toppliste-title")).toHaveText("Topper i Vindafjord");
	// Uten landsdeler: toppene med tur først, så etter høyde, i lukkede nedtrekk
	await expect(page.locator("#toppliste-content summary").first()).toContainText("Topper med tur");
	await expect(page.locator("#toppliste-content summary").nth(1)).toContainText("Over 600 moh.");
	await expect(page.locator("#toppliste-content details[open]")).toHaveCount(0);
	// Søk åpner gruppene med treff
	await page.fill("#toppliste-søk", "lysenuten");
	const medTur = page.locator("#toppliste-content [data-gruppe=tur]");
	await expect(medTur).toHaveAttribute("open", "");
	await expect(medTur.locator("li:visible")).toHaveCount(1);
	await expect(medTur.locator("li:visible small")).toContainText("tur: Lysenuten frå Eikeland i Vikedalsdalen");
	await medTur.locator("li:visible button").click();
	await expect(page.locator("#sheet-content h2")).toHaveText("Lysenuten");
	await expect(page.locator("#toppliste")).toBeHidden();
	await expect(page.locator("#sheet-content .topp-turer")).toContainText("Tur hit");
	// «Lukk» går tilbake til lista med søket på plass
	await page.click("#sheet [data-lukk]");
	await expect(page.locator("#toppliste")).toBeVisible();
	await expect(page.locator("#toppliste-søk")).toHaveValue("lysenuten");
	// Turen åpnes fra toppens infoboks
	await medTur.locator("li:visible button").click();
	await page.click("#sheet-content [data-tur-til-toppen]");
	await expect(page.locator("#sheet-content h2")).toHaveText("Lysenuten frå Eikeland i Vikedalsdalen");
});

test("topplista på Karmøy er delt i vest, øst, nord og fastlandet", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await page.click("[data-toppliste]");
	await expect(page.locator("#toppliste-content summary > span")).toContainText(["Topper med tur", "Vest", "Øst", "Nord", "Fastlandet"]);
	await page.locator("#toppliste-content details", { hasText: "Topper med tur" }).locator("summary").click();
	await expect(page.locator("#toppliste-content [data-gruppe=tur] li")).toContainText(["Søre Sålefjell"]);
});

test("et friluftsområde som også er sjøfiskeplass, får ett merke når sjøfiske er på", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.locator("#kommune-knapp").click();
	await page.locator('[data-velg-kommune="sveio"]').click();
	await expect(page.locator("#kommune-knapp")).toContainText("Sveio");
	await expect(page.locator(".friluft-marker")).toHaveCount(4, { timeout: 30000 });
	await page.locator("#fiske-knapp").click();
	await page.locator("[data-sjo]").click();
	await expect(page.locator(".sjo-marker")).toHaveCount(6);
	await expect(page.locator(".friluft-marker")).toHaveCount(0);
	await expect(page.locator('.leaflet-marker-icon[title^="Holsvika"]')).toHaveCount(1);
	// Selsåsvika har turbloggen som kilde, og lenker også til friluftsområdet
	await page.goto("/#sjo-301");
	await page.reload();
	await expect(page.locator('#sheet-content a:text-is("Friluftsområdet")')).toHaveAttribute("href", "https://www.frivest.no/lokalt/sveio/selsasvika");
	await page.locator("#sheet .sheet-close").click();
	// Uten sjøfiske er områdene tilbake
	await page.locator("#fiske-knapp").click();
	await page.locator("[data-sjo]").click();
	await expect(page.locator(".friluft-marker")).toHaveCount(4);
});
