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
	await expect(page.locator("#kommune-knapp")).toContainText("Bokn");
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
	// Antallet leses fra lista, så testen ikke må endres for hver kommune som blir klar
	const ikkeKlare = KOMMUNER.filter((k) => !k.klar).length;
	await expect(page.locator(".kommuneliste button:disabled")).toHaveCount(ikkeKlare);
	if (ikkeKlare) await expect(page.locator(".kommuneliste button:disabled").first()).toContainText("Kommer");
	await page.locator("#skjema [data-avbryt]").click();
	await expect(page.locator("#skjema")).not.toHaveAttribute("open", "");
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

test("Bokn har egne regler og kilder, og ikke sjøfiske og soner fra Karmøy", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("kommune", "bokn"));
	await page.goto("/");
	await ventPåBokn(page);
	await page.locator("#nav-regler").click();
	const regler = page.locator("#regler-content");
	await expect(regler).toContainText("Fiskekort i Bokn");
	await expect(regler).toContainText("Blå vann er frie å fiske i ifølge kommunen.");
	await expect(regler).not.toContainText("Karmøy");
	await expect(regler).not.toContainText("Sjøfiske fra land");
	await expect(regler).not.toContainText("Vipps");
	await regler.locator("[data-vis-kilder]").click();
	await expect(page.locator("#kilder [data-kilde-fiskekort]")).toContainText("Bokn kommunes svar");
	await expect(page.locator("#kilder")).not.toContainText("Sjøfiskeplassene");
	await page.locator("#kilder .sheet-close").click();
	// Tegnforklaringen: fritt fiske er en egen rad, og «Sjøfiske fra land» og «Ukjent fiskerett» vises ikke
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("#legend-list")).toContainText("Fritt fiske");
	await expect(page.locator("#legend-list")).not.toContainText("Sjøfiske fra land");
	await expect(page.locator("#legend-list")).not.toContainText("Ukjent fiskerett");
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
	{ id: "vindafjord", navn: "Vindafjord", vann: 213, fiskekort: 9, fritt: 4, kortvann: "s731857", merke: "✓ Fiskekort påbudt", selger: "Vatsvatnet Grunneigarlag", ukjent: "Stokkadalsvatnet" },
	{ id: "etne", navn: "Etne", vann: 158, fiskekort: 1, fritt: 0, kortvann: "s367700", merke: "✓ Fiskekort påbudt · Stordalsvatnet Fiskelag", selger: "Stordalsvatnet Fiskelag", ukjent: "Løkjelsvatnet" },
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
	await expect(page.locator(".vann-marker")).toHaveCount(213, { timeout: 30000 });
	await page.locator('.vann-marker[title="Gjerdesdalsvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .alert-fritt")).toContainText("Kommunen oppgir fritt fiske");
	await page.locator('.vann-marker[title="Fjellgardsvatnet"]').dispatchEvent("click");
	await expect(page.locator("#sheet-content .badge-fiskekort")).toHaveText("✓ Fiskekort påbudt");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Grunneierne ved Fjellgardsvatnet");
	await expect(page.locator("#sheet-content .salg-liste")).toContainText("Dagskort 50 kr, årskort 200 kr");
	await expect(page.locator("#sheet-content .salg-liste a")).toHaveAttribute("href", /vindafjord\.kommune\.no/);
	await expect(page.locator("#sheet-content .salg-liste .tel")).toHaveCount(0);
	// Tegnforklaringen og «Regler & kort» forklarer de blå vannene
	await expect(page.locator("#regler-content")).toContainText("Blå vann er frie å fiske i ifølge kommunen.");
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("#legend-list")).toContainText("Fritt fiske");
	await expect(page.locator("#legend-list")).toContainText("Ukjent fiskerett");
});
