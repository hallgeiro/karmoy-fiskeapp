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

test("nærmest meg sorterer vannlista og turlista etter avstand, og gruppene kommer tilbake", async ({ page }) => {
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
	await vann.getByRole("button", { name: "Lukk" }).click();
	await page.click("#turer-knapp");
	await page.locator("#turliste").getByRole("button", { name: "Nærmest meg" }).click();
	await expect(page.locator("#turliste-content h3")).toHaveText(["Nærmest deg"]);
	await expect(page.locator("#turliste-content .turliste small").first()).toContainText("unna · ");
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
