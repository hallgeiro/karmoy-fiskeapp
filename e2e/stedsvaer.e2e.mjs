// Været de neste timene og farevarsler på en tur og en sjøfiskeplass.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann, åpneTurgruppe } from "./hjelp.mjs";

const TIME = 3600000;
const kuling = () => ({
	type: "FeatureCollection",
	features: [
		{
			type: "Feature",
			geometry: null,
			when: { interval: [Date.now() - TIME, Date.now() + 5 * TIME].map((ms) => new Date(ms).toISOString()) },
			properties: { status: "Actual", type: "Alert", riskMatrixColor: "Yellow", eventAwarenessName: "Kuling", area: "Obrestad - Karmøy", description: "Sørlig stiv kuling.", instruction: "Vurder å la båten ligge.", web: "https://www.met.no/" },
		},
	],
});

test("sjøplassen viser været og farevarselet øverst", async ({ page }) => {
	const feil = samleFeil(page);
	await falskeTjenester(page);
	await page.context().route("**/api/farevarsel?*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(kuling()) }));
	await page.goto("/#sjo-1");
	await ventPåVann(page);
	const ark = page.locator("#sheet-content");
	await expect(ark.locator(".stedsvaer-timer li")).toHaveCount(4);
	await expect(ark.locator(".stedsvaer-timer .sterk").first()).toHaveText("kast 16");
	await ark.locator(".farevarsel summary").click();
	await expect(ark.locator(".farevarsel")).toContainText("Kuling, gult nivå");
	await expect(ark.locator(".farevarsel")).toContainText("Vurder å la båten ligge.");
	expect(feil, "feil i konsollen").toEqual([]);
});

test("turen viser været midt på turen, og sier fra når farevarslene ikke kan hentes", async ({ page }) => {
	await falskeTjenester(page);
	await page.context().route("**/api/farevarsel?*", (r) => r.abort());
	await page.goto("/#turer");
	await ventPåVann(page);
	await åpneTurgruppe(page, "Turforslag");
	await page.locator("#turliste-content .turliste button").first().click();
	const vær = page.locator("#sheet-content [data-stedsvaer]");
	await expect(vær).toContainText("Varsel for midten av turen");
	await expect(vær).toContainText("Fikk ikke sjekket farevarslene");
	await expect(page.locator("#sheet-content .farevarsel")).toHaveCount(0);
});
