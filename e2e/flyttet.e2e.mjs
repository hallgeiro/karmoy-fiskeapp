// Den gamle adressen sender rett til turogfisk.no, og kommunevalget som følger med i adressen, tas
// imot. Testserveren svarer for den gamle adressen, så appen tror den er åpnet der.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil } from "./hjelp.mjs";

const GAMMEL = "https://karmoyfiske.hallgeirolsen.com";
const VATNALAND = "s365076";

test("den gamle adressen sender videre til turogfisk.no med vannet og kommunen", async ({ page, baseURL }) => {
	await falskeTjenester(page);
	await page.context().route(
		(url) => url.origin === GAMMEL && !url.pathname.startsWith("/fliser/") && !url.pathname.startsWith("/api/"),
		async (rute) => {
			const url = new URL(rute.request().url());
			rute.fulfill({ response: await rute.fetch({ url: `${baseURL}${url.pathname}${url.search}` }) });
		},
	);
	// Den nye adressen svares det for her, så testen ikke trenger nett: bare adressen sjekkes
	await page.context().route("https://turogfisk.no/**", (rute) => rute.fulfill({ status: 200, contentType: "text/html", body: "<title>ny adresse</title>" }));
	await page.context().addInitScript(() => {
		if (location.hostname === "karmoyfiske.hallgeirolsen.com") localStorage.setItem("kommune", "bokn");
	});
	await page.goto(`${GAMMEL}/#vann-${VATNALAND}`);
	await expect(page).toHaveURL(`https://turogfisk.no/?kommune=bokn#vann-${VATNALAND}`);
});

test("kommunen i adressen tas imot, lagres og fjernes fra adressen, og vannet åpnes", async ({ page }) => {
	await falskeTjenester(page);
	const feil = samleFeil(page);
	await page.goto(`/?kommune=bokn#vann-${VATNALAND}`);
	await expect(page.locator("#kommune-knapp")).toContainText("Bokn");
	await expect(page.locator("#sheet-content")).toContainText("Vatnalandsvatnet", { timeout: 30000 });
	await expect(page).toHaveURL(new RegExp(`/#vann-${VATNALAND}$`));
	expect(await page.evaluate(() => localStorage.getItem("kommune"))).toBe("bokn");
	expect(feil, "feil i konsollen").toEqual([]);
});
