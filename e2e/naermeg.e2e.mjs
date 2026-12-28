// «Nærmest meg» i listene og «Del» i infoboksen.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

let feil;
test.beforeEach(async ({ page, context }) => {
	await falskeTjenester(page);
	await context.grantPermissions(["geolocation"]);
	await context.setGeolocation({ latitude: 59.282, longitude: 5.307 });
	feil = samleFeil(page);
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

test("nærmest meg sorterer vannlista etter avstand, og gruppene kommer tilbake", async ({ page }) => {
	await page.goto("/#vannliste");
	await ventPåVann(page);
	const vann = page.locator("#vannliste");
	const grupper = await vann.locator(".vannliste-gruppe").count();
	expect(grupper).toBeGreaterThan(1);
	await vann.getByRole("button", { name: "Nærmest meg" }).click();
	await expect(vann.locator(".vannliste-gruppe")).toHaveCount(1);
	await expect(vann.locator("[data-vann] small").first()).toHaveText(/^\d+ m unna · /);
	await vann.getByRole("button", { name: "Nærmest meg" }).click();
	await expect(vann.locator(".vannliste-gruppe")).toHaveCount(grupper);
});

test("turlista åpnes med turene som starter nærmest deg først, og kan søkes i og deles inn etter lengde", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	const liste = page.locator("#turliste");
	const rader = liste.locator("#turliste-content li");
	const nærmest = liste.getByRole("button", { name: "Nærmest meg" });
	await expect(nærmest).toHaveAttribute("aria-pressed", "true");
	await expect(rader).toHaveCount(10);
	await expect(rader.first()).toContainText("Karmøymarsjen");
	await expect(rader.first().locator(".tur-avstand")).toHaveText("1,1 kmunna");
	const km = (await liste.locator(".tur-avstand").allInnerTexts()).map((t) => Number.parseFloat(t.replace(",", ".")));
	expect(km).toEqual([...km].sort((a, b) => a - b));
	await liste.getByRole("button", { name: /Vis alle \d+ turene/ }).click();
	await expect(rader).toHaveCount(19);
	// En tur åpnet langt nede: «Lukk» kommer tilbake til samme sted
	await rader.last().locator("button").click();
	await expect(liste).toBeHidden();
	await page.locator("#sheet .sheet-close").click();
	await expect(liste).toBeVisible();
	await expect(rader.last()).toBeInViewport();
	// Lengde og søk
	await liste.getByRole("button", { name: "Over 6 km" }).click();
	await expect(rader).toHaveCount(1);
	await liste.getByRole("button", { name: "Over 6 km" }).click();
	await liste.getByLabel("Søk etter tur").fill("fotvat");
	await expect(rader).toHaveCount(2);
	// Slått av: turene står etter slag, også neste gang lista åpnes
	await liste.getByLabel("Søk etter tur").fill("");
	await nærmest.click();
	await expect(liste.locator("#turliste-content summary").first()).toContainText("Turforslag");
	await liste.getByRole("button", { name: "Lukk" }).click();
	await page.click("#turer-knapp");
	await expect(nærmest).toHaveAttribute("aria-pressed", "false");
	await expect(liste.locator("#turliste-content summary")).toHaveCount(2);
});

test("del: lenken har med kommunen, og åpner stedet hos en som har valgt en annen kommune", async ({ page }) => {
	await page.addInitScript(() => {
		navigator.share = async (d) => void (window.__delt = d);
	});
	await page.goto("/#vann-s123643");
	await ventPåVann(page);
	await page.getByRole("button", { name: "Del med andre" }).click();
	const delt = await page.evaluate(() => window.__delt);
	expect(delt).toMatchObject({ text: "Aksnesvatnet", url: "https://turogfisk.no/?kommune=karmoy#vann-s123643" });
	await page.evaluate(() => localStorage.setItem("kommune", "bokn"));
	await page.goto("about:blank");
	const lenke = new URL(delt.url);
	await page.goto(`${lenke.pathname}${lenke.search}${lenke.hash}`);
	await ventPåVann(page);
	await expect(page.locator("#sheet-content h2")).toHaveText("Aksnesvatnet");
	await expect(page.locator("#kommune-knapp")).toContainText("Karmøy");
});
