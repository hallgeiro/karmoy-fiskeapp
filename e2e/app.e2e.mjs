// Kartet, infoboksen, Fisketider, Min logg og oppstart uten nett.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

/** Aksnesvatnet: godkjent fiskevann med ørret og gjedde. Grodvatnet har ål (fredet). */
const AKSNES = "s123643";
const GROD = "s730565";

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

test("Fisketider viser tabellen, været og årstiden", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#nav-fisketider");
	await expect(page.locator(".ft-tabell tbody tr")).toHaveCount(3);
	// Med varsel står vinden og skydekket fra varselet i tabellen (uten varsel står det «–»)
	await expect(page.locator(".ft-tabell tbody tr").first()).toContainText("Vind 6 m/s fra SV");
	await expect(page.locator(".ft-v-beste")).toContainText(/★ \d\d:\d\d–\d\d:\d\d grålysning/);
	await expect(page.locator("#fisketider")).toContainText("Årstiden");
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
	await context.setOffline(true);
	await page.reload();
	await ventPåVann(page);
	await expect(page.locator(".toast, [role=status]").filter({ hasText: "frakoblet" }).first()).toBeVisible();
	// Uten nett feiler hentingen av versjon.json i konsollen; det er ventet
	feil = feil.filter((f) => !f.includes("ERR_INTERNET_DISCONNECTED"));
});
