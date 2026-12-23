// Lakseelvene i «Regler & kort», med snarvei fra fiskemenyen og «Vis i kartet».
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

test("lakseelvene i Vindafjord åpnes fra fiskemenyen og vises i kartet", async ({ page }) => {
	const feil = samleFeil(page);
	await falskeTjenester(page);
	await page.goto("/?kommune=vindafjord");
	await ventPåVann(page);
	await page.click("#fiske-knapp");
	await page.getByRole("button", { name: "Lakseelver og fisketider" }).click();
	const elver = page.locator("#lakseelver .lakseelv");
	await expect(elver).toHaveCount(6);
	await expect(elver.first()).toBeInViewport();
	await elver.first().locator("summary").click();
	await expect(elver.first()).toContainText("1. juli–15. august");
	await elver.first().getByRole("button", { name: "Vis i kartet" }).click();
	await expect(page.locator("#regler")).toBeHidden();
	await expect(page.locator(".leaflet-popup-content")).toContainText("Vikedalselva");
	expect(feil, "feil i konsollen").toEqual([]);
});
