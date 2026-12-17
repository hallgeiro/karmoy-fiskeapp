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

/** Åpner 3D for et vann og venter til kartet har tegnet ferdig første gang. */
async function åpne3d(page) {
	await page.goto(`/3d.html?vann=${BUADAL}`);
	await page.waitForFunction(() => performance.getEntriesByName("3d-klar").length > 0, null, { timeout: 45000 });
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

test("«Fly rundt» folder sammen panelet, og Stopp gir det tilbake", async ({ page }) => {
	await åpne3d(page);
	await page.click("#fly-rundt");
	await expect(page.locator(".panel3d")).toHaveClass(/flyr/);
	await expect(page.locator("#stopp-flyging")).toBeVisible();
	await page.click("#stopp-flyging");
	await expect(page.locator(".panel3d")).not.toHaveClass(/flyr/);
});
