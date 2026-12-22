// Tips om fiskeplasser (plasstips.js): godkjente tips vises som egne merker blant sjøplassene, og
// brukeren kan sende et tips ved å trykke i kartet. Serverdelen besvares av testen; den testes selv i
// test/worker.spec.mjs.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

const GODKJENT = [
	{ id: 7, kommune: "karmoy", navn: "Svaberget ved Sandve", tekst: "Dypt rett utenfor. Sei og lyr om kvelden.", lat: 59.18, lng: 5.2, dato: "2026-12-22" },
	{ id: 8, kommune: "bokn", navn: "Et sted i Bokn", tekst: "Makrell.", lat: 59.2, lng: 5.45, dato: "2026-12-22" },
];

let feil;
let sendt;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
	sendt = [];
	await page.route("**/api/plasstips", (r) => {
		if (r.request().method() === "GET") return r.fulfill({ json: { tips: GODKJENT } });
		sendt.push(r.request().postDataJSON());
		return r.fulfill({ status: 201, json: { ok: true, id: 9, status: "venter" } });
	});
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

test("godkjente tips vises som egne merker i kommunen de gjelder, med advarsel i infoboksen", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#fiske-knapp");
	await page.click("[data-sjo]");
	await expect(page.locator(".sjo-marker")).toHaveCount(97);
	await expect(page.locator(".sjo-marker.sjo-tips")).toHaveCount(1);
	await expect(page.locator(".legend-sjo")).toContainText("(96)");
	await expect(page.locator(".legend-tips")).toContainText("Tips fra brukere");
	await expect(page.locator(".legend-tips")).toContainText("(1)");
	// Tipset åpnes som en sjøplass, med flo og fjære, og kan åpnes direkte fra adressen
	await page.goto("/#tips-7");
	await page.reload();
	await expect(page.locator("#sheet-content h2")).toHaveText("Svaberget ved Sandve");
	await expect(page.locator("#sheet-content .badge-tips")).toHaveText("✎ Tips fra en bruker");
	await expect(page.locator("#sheet-content")).toContainText("Ikke kontrollert mot en kilde");
	await expect(page.locator("#sheet-content .sjo-annet")).toHaveText("Dypt rett utenfor. Sei og lyr om kvelden.");
	await expect(page.locator("#sheet-content [data-sjo-arter]")).toContainText("Fra tipset om plassen.");
	await expect(page.locator("#sheet-content .tidevann li").first()).toBeVisible();
});

test("et tips sendes med navnet, teksten og punktet i kartet, og ingenting annet", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#fiske-knapp");
	await page.click("[data-sjo]");
	await page.click("[data-tips-plass]");
	await expect(page.locator("#legend")).toBeHidden();
	await expect(page.locator("#tips-boks")).toContainText("trykk i kartet der plassen er");
	// Avbryt tar bort meldingen, og et trykk i kartet er da et vanlig trykk
	await page.click("[data-tips-avbryt]");
	await expect(page.locator("#tips-boks")).toBeHidden();
	await page.click("#fiske-knapp");
	await page.click("[data-tips-plass]");
	const kart = await page.locator("#map").boundingBox();
	// Helt til venstre i kartet er det hav vest for Karmøy, uten vann eller merker som tar trykket
	await page.mouse.click(kart.x + 24, kart.y + kart.height / 2);
	await expect(page.locator("#skjema form")).toBeVisible();
	await expect(page.locator("#tips-boks")).toBeHidden();
	// Uten navn og tekst sendes ingenting
	await page.click("#skjema [type=submit]");
	await expect(page.locator("#skjema .skjema-feil")).toHaveText("Skriv hva stedet heter.");
	expect(sendt).toEqual([]);
	await page.fill("#skjema [name=navn]", "Kaien på Ferkingstad");
	await page.fill("#skjema [name=tekst]", "Lyr og sei fra kaien. Parkering ved havna.");
	await page.click("#skjema [type=submit]");
	await expect(page.locator("#toast")).toContainText("Tipset vises når appens eier har godkjent det");
	await expect(page.locator("#skjema")).toBeHidden();
	expect(sendt).toHaveLength(1);
	expect(Object.keys(sendt[0]).sort()).toEqual(["kommune", "lat", "lng", "navn", "tekst"]);
	expect(sendt[0]).toMatchObject({ kommune: "karmoy", navn: "Kaien på Ferkingstad", tekst: "Lyr og sei fra kaien. Parkering ved havna." });
	expect(sendt[0].lat).toBeGreaterThan(58.9);
	expect(sendt[0].lng).toBeGreaterThan(4.5);
	// Merket som viste punktet, er borte igjen (tipset vises først når det er godkjent)
	await expect(page.locator(".sjo-marker.sjo-tips")).toHaveCount(1);
});
