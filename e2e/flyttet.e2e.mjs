// Meldingen «Appen har flyttet til turogfisk.no» på den gamle adressen. Testserveren svarer for den
// gamle adressen, så appen tror den er åpnet der.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

const GAMMEL = "https://karmoyfiske.hallgeirolsen.com";

test("den gamle adressen viser at appen har flyttet, med oppskrift for loggen; «Skjul» tar den bort", async ({ page, baseURL }) => {
	await falskeTjenester(page);
	const feil = samleFeil(page);
	await page.context().route(
		(url) => url.origin === GAMMEL && !url.pathname.startsWith("/fliser/") && !url.pathname.startsWith("/api/"),
		async (rute) => {
			const url = new URL(rute.request().url());
			rute.fulfill({ response: await rute.fetch({ url: `${baseURL}${url.pathname}${url.search}` }) });
		},
	);
	await page.goto(`${GAMMEL}/`);
	await ventPåVann(page);
	const melding = page.locator(".flyttet");
	await expect(melding).toContainText("Appen har flyttet til turogfisk.no");
	await melding.locator("[data-flyttet-slik]").click();
	const oppskrift = page.locator(".flyttet-oppskrift");
	await expect(oppskrift).toContainText("Eksporter backup (.zip)");
	await expect(oppskrift).toContainText("Gjenopprett fra backup");
	await expect(oppskrift.locator('a[href="https://turogfisk.no"]')).toBeVisible();
	await oppskrift.locator("[data-avbryt]").click();
	await melding.locator("[data-flyttet-skjul]").click();
	await expect(melding).toHaveCount(0);
	await page.reload();
	await ventPåVann(page);
	await expect(page.locator(".flyttet")).toHaveCount(0);
	expect(feil, "feil i konsollen").toEqual([]);
});

test("appen på sin vanlige adresse viser ikke meldingen", async ({ page }) => {
	await falskeTjenester(page);
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator(".flyttet")).toHaveCount(0);
});
