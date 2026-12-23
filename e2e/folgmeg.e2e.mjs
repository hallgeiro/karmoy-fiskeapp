// «Følg meg på turen» og «Nødhjelp» med falsk posisjon.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

let feil;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

/** Starten på turforslaget Martasetrå fra Vea, lest fra dataene appen bruker. */
async function turstart(page) {
	const { turer } = await (await page.request.get("/data/karmoy/turforslag.json")).json();
	const [longitude, latitude] = turer.find((t) => t.id === "martasetra-fra-vea").linje[0];
	return { longitude, latitude, accuracy: 8 };
}

test("følg meg: prikken følger deg, boksen sier om du er på turen, og «Stopp» rydder", async ({ page, context }) => {
	await context.grantPermissions(["geolocation"]);
	const start = await turstart(page);
	await context.setGeolocation(start);
	await page.goto("/#forslag-martasetra-fra-vea");
	await ventPåVann(page);
	await page.getByRole("button", { name: "Følg meg på turen" }).click();
	const boks = page.locator("#folg-boks");
	await expect(boks).toContainText("Martasetrå fra Vea");
	await expect(boks).toContainText("Du er på turen.");
	await expect(page.locator("#sheet")).toBeHidden();
	// Turen blir stående i kartet selv om infoboksen er lukket
	await expect(page.locator('.leaflet-overlay-pane path[stroke="#d9620b"]')).toHaveCount(1);
	await context.setGeolocation({ ...start, latitude: start.latitude + 0.02 });
	await expect(boks).toContainText(/Du er [\d,]+ km fra turen/);
	await boks.getByRole("button", { name: "Stopp" }).click();
	await expect(boks).toBeHidden();
	await expect(page.locator('.leaflet-overlay-pane path[stroke="#d9620b"]')).toHaveCount(0);
});

test("følg meg uten tilgang til posisjon stopper med en forklaring", async ({ page }) => {
	await page.goto("/#forslag-martasetra-fra-vea");
	await ventPåVann(page);
	await page.getByRole("button", { name: "Følg meg på turen" }).click();
	await expect(page.locator("#toast")).toContainText("ikke gitt tilgang til posisjon");
	await expect(page.locator("#folg-boks")).toBeHidden();
});

test("nødhjelp viser numrene og posisjonen, også uten nett", async ({ page, context }) => {
	await context.grantPermissions(["geolocation"]);
	await context.setGeolocation({ latitude: 59.282, longitude: 5.307, accuracy: 12 });
	await page.goto("/");
	await ventPåVann(page);
	await context.setOffline(true);
	await page.getByRole("button", { name: /Nødhjelp/ }).click();
	const vindu = page.locator("#nodhjelp");
	for (const nummer of ["110", "112", "113", "120"]) await expect(vindu.locator(`a[href="tel:${nummer}"]`)).toBeVisible();
	await expect(vindu).toContainText("59,28200");
	await expect(vindu).toContainText("5,30700");
	await expect(vindu.getByRole("button", { name: "Send posisjonen" })).toBeVisible();
	await vindu.getByRole("button", { name: "Lukk" }).click();
	await expect(vindu).toBeHidden();
	await context.setOffline(false);
	// Kartbilder som ikke kan hentes uten nett, er ventet; andre feil skal fortsatt felle testen
	feil = feil.filter((f) => !/^Failed to load resource: net::ERR_(INTERNET_DISCONNECTED|FAILED)/.test(f));
});
