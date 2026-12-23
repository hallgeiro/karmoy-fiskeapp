// «Krabbe og hummer» i fiskepanelet: av som standard, viser felt og fredningsområder, og åpner reglene.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil } from "./hjelp.mjs";

/** Trykker i et punkt i kartet (andel av bredde og høyde), på flaten som ligger der. */
const trykkFlate = (page, klasse) =>
	page.locator(`path.${klasse}`).filter({ visible: true }).first().evaluate((el) => {
		const boks = el.getBoundingClientRect();
		const hendelse = { bubbles: true, clientX: boks.x + boks.width / 2, clientY: boks.y + boks.height / 2 };
		for (const type of ["mousedown", "mouseup", "click"]) el.dispatchEvent(new MouseEvent(type, hendelse));
	});

test("krabbe og hummer slås på i fiskepanelet, med fredningsområder og regler", async ({ page }) => {
	const feil = samleFeil(page);
	await falskeTjenester(page);
	await page.addInitScript(() => localStorage.getItem("kommune") ?? localStorage.setItem("kommune", "utsira"));
	await page.goto("/");
	await expect(page.locator(".vann-marker").first()).toBeAttached({ timeout: 30000 });
	await expect(page.locator("path.skalldyr-flate")).toHaveCount(0);
	await page.locator("#fiske-knapp").click();
	const rad = page.locator("button[data-skalldyr]");
	await expect(rad).toHaveAttribute("aria-pressed", "false");
	await rad.click();
	await expect(rad).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("path.skalldyr-fredet")).not.toHaveCount(0);
	await expect(page.locator("#legend")).toContainText("Ikke spis krabbe eller skjell fra Karmsundet");
	await expect(page.locator("#legend")).not.toContainText("ingen registrerte områder");
	await page.locator("#fiske-knapp").click({ force: true });

	await trykkFlate(page, "skalldyr-fredet");
	const vindu = page.locator(".leaflet-popup .skalldyr-info").last();
	await expect(vindu).toContainText("Ikke sett teiner, ruser eller garn her");
	await trykkFlate(page, "skalldyr-felt");
	await expect(vindu).toContainText("yrkesfiskere tar");
	await expect(vindu).toContainText("Deler av området er fredet for hummer");
	await page.locator(".leaflet-popup [data-skalldyr-regler]").last().evaluate((el) => el.click());
	await expect(page.locator("#regler #skalldyr")).toBeInViewport();

	// Valget huskes, og en kommune uten egne felt sier det
	await page.locator("#regler .sheet-close").click();
	await page.evaluate(() => localStorage.setItem("kommune", "karmoy"));
	await page.reload();
	await expect(page.locator("path.skalldyr-fredet")).not.toHaveCount(0, { timeout: 30000 });
	await page.locator("#fiske-knapp").click();
	await expect(page.locator("#legend")).toContainText("ingen registrerte områder for krabbe eller hummer på Karmøy");
	await expect(page.locator("#legend")).toContainText("et lokalt tips i lilla");
	await expect(page.locator("path.skalldyr-lokalt")).toHaveCount(1);
	await expect(page.locator("path.skalldyr-grense")).toHaveCount(2);
	expect(feil).toEqual([]);
});
