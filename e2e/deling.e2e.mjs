// Deling med andre (deling.js): arter og turer andre har meldt og eieren godkjent, og avkrysningen i
// loggskjemaet. Serverdelen (worker/index.js) besvares av testen; den testes selv i test/worker.spec.mjs.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann } from "./hjelp.mjs";

/** Aksnesvatnet: ørret og gjedde fra kommunen og GBIF. */
const AKSNES = "s123643";
const FELLES_TUR = { id: 7, navn: "Rundt Aksnesvatnet", km: 2.1, dato: "2026-12-20", punkter: [{ lng: 5.35, lat: 59.382, navn: "Start" }, { lng: 5.355, lat: 59.385, navn: "Nord" }], linje: [[5.35, 59.382], [5.355, 59.385]] };

let feil;
let meldt;
test.beforeEach(async ({ page }) => {
	await falskeTjenester(page);
	feil = samleFeil(page);
	meldt = [];
	await page.route("**/api/arter", (r) => r.fulfill({ json: { steder: { [AKSNES]: [{ art: "Laks", antall: 3, sist: "2026-12-19" }], "sjo-27": [{ art: "Sei", antall: 1, sist: "2026-12-20" }] } } }));
	await page.route("**/api/turer", (r) => r.fulfill({ json: { turer: [FELLES_TUR] } }));
	await page.route("**/api/art", (r) => {
		meldt.push(r.request().postDataJSON());
		return r.fulfill({ status: 201, json: { ok: true, status: "venter" } });
	});
});
test.afterEach(() => expect(feil, "feil i konsollen").toEqual([]));

test("godkjente arter fra brukerne vises med eget merke etter kildenes arter", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	// Artene hentes ved oppstart og lagres; infoboksen bruker kopien
	await expect.poll(() => page.evaluate(() => localStorage.getItem("fellesArter"))).toContain("Laks");
	await page.goto(`/#vann-${AKSNES}`);
	await page.reload();
	const arter = page.locator(".arter li");
	await expect(arter).toHaveCount(3);
	await expect(arter.last()).toContainText("Laks");
	await expect(arter.last().locator(".art-meldt")).toHaveText("Meldt av brukere (3)");
	await expect(page.locator(".arter-kilde")).toContainText("ikke kommunens eller GBIFs data");
});

test("en ny art for stedet kan deles fra loggskjemaet; kjente arter tilbys ikke", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	await page.click("#sheet-content [data-ny='fangst']");
	const form = page.locator("#skjema form");
	const del = form.locator(".del-art");
	await form.locator("input[name=art]").fill("Ørret");
	await expect(del).toBeHidden();
	await form.locator("input[name=art]").fill("Abbor");
	await expect(del).toBeVisible();
	await expect(del).toContainText("abbor er ikke registrert i Aksnesvatnet");
	await expect(form.locator("input[name=del_art]")).not.toBeChecked();
	await form.locator("input[name=del_art]").check();
	await form.locator("button[type=submit]").click();
	await expect(page.locator("#skjema")).not.toBeVisible();
	await expect.poll(() => meldt.length).toBe(1);
	expect(meldt[0]).toEqual({ art: "Abbor", sted: AKSNES, stedsnavn: "Aksnesvatnet", dag: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) });
});

test("godkjente turer fra brukerne står i turlista under «Meldt av brukere»", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	const tur = page.locator("[data-felles-tur]");
	await expect(tur).toContainText("Rundt Aksnesvatnet");
	await tur.click();
	await expect(page.locator("#sheet-content h2")).toHaveText("Rundt Aksnesvatnet");
	await expect(page.locator("#sheet-content .badge-meldt")).toContainText("ikke en merket sti fra Kartverket");
});
