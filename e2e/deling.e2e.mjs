// Deling med andre (deling.js): arter og turer andre har meldt og eieren godkjent, og avkrysningen i
// loggskjemaet. Serverdelen (worker/index.js) besvares av testen; den testes selv i test/worker.spec.mjs.
import { expect, test } from "@playwright/test";
import { falskeTjenester, samleFeil, ventPåVann, åpneTurgruppe } from "./hjelp.mjs";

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
	await page.route("**/api/naa", (r) =>
		r.fulfill({
			json: {
				dager: 7,
				fangster: { [AKSNES]: [{ art: "Ørret", antall: 4, sist: "2026-12-20" }, { art: "Abbor", antall: 1, sist: "2026-12-20" }] },
				varsler: { [AKSNES]: [{ id: 1, type: "parkering", antall: 2, sist: new Date().toISOString(), utloper: new Date(Date.now() + 864e5).toISOString() }] },
			},
		}),
	);
	await page.route("**/api/varsel", (r) => {
		meldt.push({ varsel: r.request().postDataJSON() });
		return r.fulfill({ status: 201, json: { ok: true } });
	});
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

test("en fangst kan deles fra loggskjemaet; en ny art går til godkjenning", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	await page.click("#sheet-content [data-ny='fangst']");
	const form = page.locator("#skjema form");
	const del = form.locator(".del-art");
	await form.locator("input[name=art]").fill("Brasme");
	await expect(del).toBeHidden(); // ikke i artslista
	await form.locator("input[name=art]").fill("Ørret");
	await expect(del).toBeVisible();
	await expect(del).not.toContainText("ikke registrert");
	await form.locator("input[name=art]").fill("Abbor");
	await expect(del).toContainText("Abbor er ikke registrert i Aksnesvatnet");
	await expect(form.locator("input[name=del_art]")).not.toBeChecked();
	await form.locator("input[name=del_art]").check();
	await form.locator("button[type=submit]").click();
	await expect(page.locator("#skjema")).not.toBeVisible();
	await expect.poll(() => meldt.length).toBe(1);
	expect(meldt[0]).toEqual({ art: "Abbor", sted: AKSNES, stedsnavn: "Aksnesvatnet", dag: expect.stringMatching(/^\d{4}-\d\d-\d\d$/), ny: true });
});

test("en delt fangst sendes med vekten, og snittet tar med alle fangster uten å telle din to ganger", async ({ page }) => {
	let delt = { sum: 900, antall: 2 };
	await page.route("**/api/arter", (r) => r.fulfill({ json: { steder: {}, vekt: { [AKSNES]: [{ art: "Ørret", ...delt }, { art: "Karpe", sum: 9000, antall: 1 }] } } }));
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	const vekt = page.locator("#sheet-content [data-snittvekt]");
	await expect(vekt).toContainText("snitt av 2 veide fisk");
	await expect(vekt).toContainText("450 g");
	await expect(vekt).not.toContainText("Karpe"); // ny art som ikke er godkjent ennå
	await page.click("#sheet-content [data-ny='fangst']");
	const form = page.locator("#skjema form");
	await form.locator("input[name=art]").fill("Ørret");
	await form.locator("input[name=vekt_gram]").fill("300");
	await expect(form.locator(".del-art")).toContainText("art, sted, dag og vekt");
	await form.locator("input[name=del_art]").check();
	delt = { sum: 1200, antall: 3 };
	await form.locator("button[type=submit]").click();
	await expect.poll(() => meldt.length).toBe(1);
	expect(meldt[0]).toMatchObject({ art: "Ørret", sted: AKSNES, ny: false, vekt_gram: 300 });
	await expect(vekt).toContainText("400 g");
	await expect(vekt).toContainText("snitt av 3 veide fisk, 1 av dem din");
	// Den samme fangsten kan ikke deles en gang til
	await page.locator("#sheet-content [data-rediger=fangst]").first().click();
	await expect(form).toContainText("Du har delt denne fangsten");
	await expect(form.locator(".del-art")).toBeHidden();
});

test("godkjente turer fra brukerne står i turlista under «Meldt av brukere»", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	const tur = page.locator("[data-felles-tur]");
	await expect(tur).toContainText("Rundt Aksnesvatnet");
	await åpneTurgruppe(page, "Meldt av brukere");
	await tur.click();
	await expect(page.locator("#sheet-content h2")).toHaveText("Rundt Aksnesvatnet");
	await expect(page.locator("#sheet-content .badge-meldt")).toContainText("ikke en merket sti fra Kartverket");
});

test("delte turer står i turlista også uten nett, fra kopien på enheten", async ({ page }) => {
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await expect(page.locator("[data-felles-tur]")).toContainText("Rundt Aksnesvatnet");
	// Serveren er borte neste gang appen åpnes
	await page.route("**/api/turer", (r) => r.abort());
	await page.reload();
	await ventPåVann(page);
	await page.click("#turer-knapp");
	const tur = page.locator("[data-felles-tur]");
	await expect(tur).toContainText("Rundt Aksnesvatnet");
	await åpneTurgruppe(page, "Meldt av brukere");
	await tur.click();
	await expect(page.locator("#sheet-content h2")).toHaveText("Rundt Aksnesvatnet");
	// Nettleseren skriver det avbrutte kallet i konsollen; det er ventet her, alt annet er feil
	expect(feil.filter((f) => !f.startsWith("Failed to load resource"))).toEqual([]);
	feil.length = 0;
});

test("infoboksen viser varsler og fangstrapport, og forhold kan meldes", async ({ page }) => {
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	const blokk = page.locator("[data-felles-naa]");
	await expect(blokk.locator(".varsel-forhold")).toContainText("Full parkering");
	await expect(blokk.locator(".varsel-forhold")).toContainText("meldt av 2 brukere");
	// Abbor er ikke kjent i vannet og ikke godkjent, så den står ikke i rapporten
	await expect(blokk.locator(".fangstrapport")).toContainText("ørret (4)");
	await expect(blokk.locator(".fangstrapport")).not.toContainText("abbor");
	await blokk.locator("summary").click();
	await blokk.locator("[data-meld-forhold=is]").click();
	await expect.poll(() => meldt.length).toBe(1);
	expect(meldt[0].varsel).toEqual({ sted: AKSNES, stedsnavn: "Aksnesvatnet", type: "is" });
});

test("godkjente rettinger vises merket, og feil kan meldes fra infoboksen", async ({ page }) => {
	await page.route("**/api/rettinger", (r) => r.fulfill({ json: { steder: { [AKSNES]: [{ id: 1, felt: "adkomst", tekst: "Bommen er stengt om vinteren.", dato: "2026-12-20" }] } } }));
	await page.route("**/api/retting", (r) => {
		meldt.push({ retting: r.request().postDataJSON() });
		return r.fulfill({ status: 201, json: { ok: true, status: "venter" } });
	});
	await page.goto("/");
	await ventPåVann(page);
	await expect.poll(() => page.evaluate(() => localStorage.getItem("fellesRettinger"))).toContain("Bommen");
	await page.goto(`/#vann-${AKSNES}`);
	await page.reload();
	const blokk = page.locator("[data-rettinger]");
	await expect(blokk.locator(".rettinger-boks")).toContainText("Parkering og adkomst: Bommen er stengt om vinteren.");
	await expect(blokk.locator(".rettinger-boks")).toContainText("ikke kommunens opplysninger");
	await blokk.locator("summary").click();
	await blokk.locator("[name=retting_felt]").selectOption("arter");
	await blokk.locator("[name=retting_tekst]").fill("Det er også gjedde her.");
	await blokk.locator("[data-send-retting]").click();
	await expect.poll(() => meldt.length).toBe(1);
	expect(meldt[0].retting).toEqual({ sted: AKSNES, stedsnavn: "Aksnesvatnet", felt: "arter", tekst: "Det er også gjedde her." });
});

test("bruk telles uten personopplysninger, og ikke når nettleseren ber om å slippe sporing", async ({ page, context }) => {
	const tellinger = [];
	await context.route("**/api/telling", (r) => {
		tellinger.push(JSON.parse(r.request().postData()));
		return r.fulfill({ status: 201, json: { ok: true } });
	});
	await page.goto(`/#vann-${AKSNES}`);
	await ventPåVann(page);
	await expect.poll(() => tellinger.map((t) => t.hva)).toEqual(expect.arrayContaining(["start", "vann"]));
	expect(tellinger.find((t) => t.hva === "vann").id).toBe(AKSNES);
	expect(Object.keys(tellinger[0]).sort()).toEqual(["hva", "id"]);

	const side = await context.newPage();
	await side.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", { value: true }));
	const før = tellinger.length;
	await side.goto(`/#vann-${AKSNES}`);
	await ventPåVann(side);
	await side.waitForTimeout(500);
	expect(tellinger.length).toBe(før);
});

test("nettleserens tilbakeknapp fra 3D åpner turen igjen, og punkter uten navn står ikke som «Punkt»", async ({ page }) => {
	await page.route("**/api/turer", (r) => r.fulfill({ json: { turer: [{ ...FELLES_TUR, punkter: FELLES_TUR.punkter.map((p, i) => ({ ...p, navn: `Punkt ${i + 1}` })) }] } }));
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await åpneTurgruppe(page, "Meldt av brukere");
	await page.locator("[data-felles-tur]").click();
	await expect(page.locator("#sheet-content h2")).toHaveText("Rundt Aksnesvatnet");
	await expect(page.locator("#sheet-content")).not.toContainText("Punkt 1");
	expect(new URL(page.url()).hash).toBe("#fellestur-7");
	await page.goto("/godkjenn.html");
	await page.goBack();
	await expect(page.locator("#sheet-content h2")).toHaveText("Rundt Aksnesvatnet", { timeout: 30000 });
	// Lukkes turen, kommer turlista
	await page.locator("#sheet [data-lukk]").click();
	await expect(page.locator("#turliste")).toBeVisible();
});

test("på eierens enhet deles egne turer med alle uten godkjenning", async ({ page }) => {
	const sendt = [];
	await page.route("**/api/tur", (r) => {
		sendt.push({ nøkkel: r.request().headers().authorization, tur: r.request().postDataJSON() });
		return r.fulfill({ status: 201, json: { ok: true, id: 9, status: "godkjent" } });
	});
	await page.goto("/");
	await ventPåVann(page);
	await page.evaluate(async (t) => {
		const { run } = await import("/db.js");
		await run("INSERT INTO egne_turer (navn, punkter, linje, km) VALUES (?, ?, ?, ?)", [t.navn, JSON.stringify(t.punkter), JSON.stringify(t.linje), t.km]);
	}, { ...FELLES_TUR, navn: "Min runde" });
	expect(sendt).toEqual([]); // ikke eier ennå
	await page.evaluate(() => localStorage.setItem("godkjennNokkel", "hemmelig"));
	await page.reload();
	await ventPåVann(page);
	await expect.poll(() => sendt.length).toBe(1);
	expect(sendt[0].nøkkel).toBe("Bearer hemmelig");
	expect(sendt[0].tur.navn).toBe("Min runde");
	// Delt én gang: neste oppstart sender ikke turen igjen
	await page.reload();
	await ventPåVann(page);
	await page.click("#turer-knapp");
	await åpneTurgruppe(page, "Mine turer");
	await page.locator("[data-egen-tur]", { hasText: "Min runde" }).click();
	await expect(page.locator("#sheet-content")).toContainText("Turen er delt med alle");
	expect(sendt.length).toBe(1);

	// Sletting hos eieren fjerner også den delte kopien
	const slettet = [];
	await page.route("**/api/admin/slett-tur", (r) => {
		slettet.push({ nøkkel: r.request().headers().authorization, tur: r.request().postDataJSON() });
		return r.fulfill({ json: { ok: true, slettet: 1 } });
	});
	const slett = page.locator("[data-slett-egen-tur]");
	await slett.click();
	await slett.click();
	await expect(page.locator("#toast")).toContainText("også for andre");
	expect(slettet).toEqual([{ nøkkel: "Bearer hemmelig", tur: { navn: "Min runde", linje: FELLES_TUR.linje } }]);
	expect(await page.evaluate(() => localStorage.getItem("eierSlettedeTurer"))).toBe("[]");
});

test("felles toppliste: bli med med kallenavn, tallet følger topptellingen, og meld deg av", async ({ page }) => {
	const sendt = [];
	let liste = [{ navn: "Fjellgeita", antall: 12 }];
	await page.route("**/api/toppliste", (r) => {
		if (r.request().method() === "GET") return r.fulfill({ json: { liste } });
		const kropp = r.request().postDataJSON();
		sendt.push(kropp);
		if (kropp.fjern) liste = liste.filter((x) => x.navn !== "Turgåer");
		else liste = [...liste.filter((x) => x.navn !== kropp.navn), { navn: kropp.navn, antall: kropp.antall }];
		return r.fulfill({ status: 201, json: { ok: true, status: kropp.fjern ? "fjernet" : "godkjent" } });
	});
	await page.goto("/");
	await ventPåVann(page);
	await page.click("#nav-logg");
	const boks = page.locator("#logg-content [data-toppliste]");
	await expect(boks.locator("li")).toHaveText(["Fjellgeita 12 topper"]);
	await boks.locator("summary").click();
	await expect(boks).toContainText("ikke hvilke topper, når eller hvor du er");
	await boks.locator("[name=kallenavn]").fill("Turgåer");
	await boks.locator("[data-toppliste-med]").click();
	await expect(page.locator("#toast")).toContainText("Du er med på topplisten");
	expect(sendt).toHaveLength(1);
	expect(Object.keys(sendt[0]).sort()).toEqual(["antall", "kode", "navn"]);
	expect(sendt[0]).toMatchObject({ navn: "Turgåer", antall: 0 });
	expect(sendt[0].kode).toMatch(/^[a-f0-9]{32}$/);

	// Et nytt toppbesøk sender det nye tallet med samme kode
	await page.goto("/#topp-t547660");
	await page.reload();
	await page.click("#sheet-content [data-toppbesok]");
	await page.click("#skjema button[type=submit]");
	await expect.poll(() => sendt.length).toBe(2);
	expect(sendt[1]).toEqual({ kode: sendt[0].kode, navn: "Turgåer", antall: 1 });
	await page.click("#nav-logg");
	await expect(page.locator("#logg-content [data-toppliste] li.meg")).toHaveText("Turgåer (deg) 1 topp");

	const av = page.locator("#logg-content [data-toppliste-av]");
	await av.click();
	await av.click();
	await expect(page.locator("#toast")).toContainText("meldt av");
	expect(sendt[2]).toEqual({ kode: sendt[0].kode, fjern: true });
	await expect(page.locator("#logg-content [data-toppliste] summary")).toHaveText("Bli med på topplisten …");
	expect(await page.evaluate(() => localStorage.getItem("topplisteMeg"))).toBeNull();
});

test("eierens knapp på kartet viser tallet på det som venter, og andre ser den ikke", async ({ page }) => {
	const spurt = [];
	let svar = { status: 200, json: { antall: 3, maks: 300 } };
	await page.route("**/api/admin/venter-antall", (r) => {
		spurt.push(r.request().headers().authorization);
		return r.fulfill(svar);
	});
	await page.goto("/");
	await ventPåVann(page);
	await expect(page.locator("#godkjenn-knapp")).toBeHidden();
	expect(spurt).toEqual([]);

	await page.evaluate(() => localStorage.setItem("godkjennNokkel", "hemmelig"));
	await page.reload();
	await ventPåVann(page);
	await expect(page.locator("#godkjenn-tall")).toHaveText("3");
	await expect(page.locator("#godkjenn-knapp")).toHaveAttribute("aria-label", "Godkjenning: 3 venter");
	await expect(page.locator("#godkjenn-knapp")).toHaveAttribute("href", "/godkjenn.html");
	expect(spurt).toEqual(["Bearer hemmelig"]);

	// En nøkkel serveren avviser, prøves ikke igjen: hvert forsøk med feil nøkkel telles der
	svar = { status: 401, json: { feil: "Feil nøkkel." } };
	await page.evaluate(() => localStorage.setItem("godkjennNokkel", "feil"));
	await page.reload();
	await ventPåVann(page);
	await expect.poll(() => spurt.length).toBe(2);
	await expect(page.locator("#godkjenn-knapp")).toBeHidden();
	await page.reload();
	await ventPåVann(page);
	await expect(page.locator("#godkjenn-knapp")).toBeHidden();
	expect(spurt).toEqual(["Bearer hemmelig", "Bearer feil"]);
	// Nettleseren skriver 401-svaret i konsollen; det er ventet her
	expect(feil.filter((f) => !f.startsWith("Failed to load resource"))).toEqual([]);
	feil.length = 0;
});

test("vær og flo hentes fra appens egen server", async ({ page }) => {
	const spurt = [];
	page.on("request", (r) => /\/api\/(vaer|tidevann|farevarsel)|open-meteo|vannstand\.kartverket/.test(r.url()) && spurt.push(new URL(r.url())));
	await page.goto("/#sjo-27");
	await ventPåVann(page);
	await expect(page.locator("#sheet-content .tidevann li").first()).toBeVisible();
	await page.click("#nav-fisketider");
	await expect(page.locator(".ft-tabell tbody tr").first()).toContainText("Vind 6 m/s fra SV");
	expect(spurt.map((u) => u.pathname).sort()).toEqual(["/api/farevarsel", "/api/tidevann", "/api/vaer", "/api/vaer"]);
	// Ett varsel for selve plassen og ett for kommunen (Fisketider)
	expect(spurt.filter((u) => u.pathname === "/api/vaer").map((u) => u.searchParams.has("lat")).sort()).toEqual([false, true]);
	expect(spurt.find((u) => u.pathname === "/api/tidevann").searchParams.get("lat")).toMatch(/^59\.\d+$/);
});

test("vær og flo hentes rett fra kilden når appens egen server ikke svarer", async ({ page }) => {
	const spurt = [];
	page.on("request", (r) => /open-meteo|vannstand\.kartverket/.test(r.url()) && spurt.push(new URL(r.url()).hostname));
	await page.route("**/api/vaer*", (r) => r.abort());
	await page.route("**/api/tidevann*", (r) => r.abort());
	await page.goto("/#sjo-27");
	await ventPåVann(page);
	await expect(page.locator("#sheet-content .tidevann li").first()).toBeVisible();
	await page.click("#nav-fisketider");
	await expect(page.locator(".ft-tabell tbody tr").first()).toContainText("Vind 6 m/s fra SV");
	expect(spurt.sort()).toEqual(["api.open-meteo.com", "api.open-meteo.com", "vannstand.kartverket.no"]);
	// Nettleseren skriver de avbrutte kallene i konsollen; det er ventet her, alt annet er feil
	expect(feil.filter((f) => !f.startsWith("Failed to load resource"))).toEqual([]);
	feil.length = 0;
});

test("flytt til ny telefon: loggen sendes kryptert med en kode og hentes med samme kode", async ({ page }) => {
	const lager = new Map();
	const slettet = [];
	await page.route("**/api/overforing/*", (r) => {
		const id = new URL(r.request().url()).pathname.split("/").pop();
		const metode = r.request().method();
		if (metode === "PUT") {
			lager.set(id, r.request().postDataBuffer());
			return r.fulfill({ status: 201, json: { ok: true, utloper: new Date(Date.now() + 864e5).toISOString() } });
		}
		if (metode === "DELETE") {
			slettet.push(id);
			return r.fulfill({ json: { ok: true } });
		}
		return lager.has(id) ? r.fulfill({ contentType: "application/octet-stream", body: lager.get(id) }) : r.fulfill({ status: 404, json: { feil: "Fant ingen overføring med den koden." } });
	});
	await page.goto("/");
	await ventPåVann(page);
	await page.evaluate(async () => {
		const { run } = await import("/db.js");
		await run("INSERT INTO fangster (vann_id, vann_navn, dato, art) VALUES ('s123643', 'Aksnesvatnet', '2026-12-20', 'Ørret')");
	});
	await page.click("#nav-logg");
	await page.click("[data-overforing]");
	await page.click("[data-send-overforing]");
	const kode = await page.locator("[data-kode]").innerText();
	expect(kode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
	await expect(page.locator(".overforing")).toContainText("Sendt: 1 fangster");
	// Serveren får en adresse som ikke er koden, og innhold som ikke kan leses
	const [[id, bytes]] = [...lager];
	expect(id).toMatch(/^[a-f0-9]{32}$/);
	expect(id).not.toContain(kode.replaceAll("-", "").toLowerCase());
	expect(bytes.toString("latin1")).not.toContain("fiskedagbok.json");
	expect(bytes.toString("latin1")).not.toContain("Aksnesvatnet");

	// «Ny telefon»: fangsten er borte, feil kode avvises, riktig kode henter den tilbake
	await page.evaluate(async () => {
		const { run } = await import("/db.js");
		await run("DELETE FROM fangster");
	});
	await page.fill(".overforing [name=kode]", "AAAA-BBBB-CCCC");
	await page.click("[data-hent-overforing]");
	await expect(page.locator(".overforing .skjema-feil")).toContainText("Fant ingen overføring");
	page.once("dialog", (d) => d.accept());
	await page.fill(".overforing [name=kode]", kode.toLowerCase().replaceAll("-", " "));
	await page.click("[data-hent-overforing]");
	await expect(page.locator("#toast")).toContainText("Gjenopprettet 1 fangster");
	await expect.poll(() => slettet).toEqual([id]); // kopien slettes rett etter gjenopprettingen
	expect(await page.evaluate(async () => (await (await import("/db.js")).query("SELECT art FROM fangster"))[0].art)).toBe("Ørret");
	// 404 for feil kode står i konsollen; det er ventet her
	expect(feil.filter((f) => !f.startsWith("Failed to load resource"))).toEqual([]);
	feil.length = 0;
});

test("«Ting å prøve»: «Feil» ber om en merknad, og svaret sendes", async ({ page }) => {
	const ting = [{ id: "v1", dato: "2026-12-31", tittel: "Nye <b>regler</b>", prove: "Åpne en plass.", svar: null, merknad: "" }];
	const sendt = [];
	await page.route("**/api/admin/venter", (r) => r.fulfill({ json: { arter: [], turer: [], rettinger: [], kallenavn: [], varsler: [], rapporter: [], vurderte: [] } }));
	await page.route("**/api/admin/statistikk", (r) => r.fulfill({ json: { dager: 30, perDag: [], mest: [], feil: [] } }));
	await page.route("**/api/admin/prove", (r) => {
		if (r.request().method() === "POST") {
			const k = r.request().postDataJSON();
			sendt.push(k);
			Object.assign(ting[0], { svar: k.svar, merknad: k.merknad ?? "" });
			return r.fulfill({ json: { ok: true } });
		}
		return r.fulfill({ json: { ting } });
	});
	await page.goto("/godkjenn.html");
	await page.fill("#innlogging [name=nokkel]", "hemmelig");
	await page.click("#innlogging button");
	await expect(page.locator("#prove h3")).toContainText("Nye <b>regler</b>");
	await expect(page.locator("#prove-antall")).toHaveText("(1)");
	await page.click("#prove [data-prove=feil]");
	await page.fill("#prove textarea", "Mangler torsk");
	await page.click("#prove [data-prove=send]");
	await expect(page.locator("#prove")).toContainText("Du skrev: Mangler torsk");
	expect(sendt).toEqual([{ id: "v1", svar: "feil", merknad: "Mangler torsk" }]);
	await page.click("#prove [data-prove=angre]");
	await page.click("#prove [data-prove=virker]");
	await expect(page.locator("#prove details summary")).toHaveText("Bekreftet (1)");
	await expect(page.locator("#prove-antall")).toHaveText("");
});

test("godkjenningssiden virker med strenge sikkerhetsregler, og sier fra om feil nøkkel og for mange forsøk", async ({ page }) => {
	let svar = { status: 401, json: { feil: "Feil nøkkel." } };
	await page.route("**/api/admin/venter", (r) => r.fulfill(svar));
	await page.route("**/api/admin/statistikk", (r) => r.fulfill({ json: { dager: 30, perDag: [{ dag: "2026-12-21", hva: "start", antall: 3 }], mest: [], feil: [{ fil: "turkart", antall: 2, sist: "2026-12-21" }] } }));
	const side = await page.goto("/godkjenn.html");
	const hoder = side.headers();
	expect(hoder["content-security-policy"]).toContain("script-src 'self'");
	expect(hoder["content-security-policy"]).toContain("frame-ancestors 'none'");
	expect(hoder["x-content-type-options"]).toBe("nosniff");
	expect(hoder["referrer-policy"]).toBe("no-referrer");

	await page.fill("#innlogging [name=nokkel]", "gjetning");
	await page.click("#innlogging button");
	await expect(page.locator("#status")).toHaveText("Feil nøkkel.");
	svar = { status: 429, json: { feil: "For mange forsøk med feil nøkkel herfra i dag. Prøv igjen i morgen." } };
	await page.fill("#innlogging [name=nokkel]", "gjetning 2");
	await page.click("#innlogging button");
	await expect(page.locator("#status")).toContainText("For mange forsøk");

	// Riktig nøkkel: innholdet, kartet over en tur (Leaflet) og statistikken tegnes uten brudd på reglene
	svar = { json: { arter: [], turer: [{ ...FELLES_TUR, mottatt: "2026-12-21T10:00:00Z" }], rettinger: [], kallenavn: [], varsler: [], rapporter: [], vurderte: [] } };
	await page.fill("#innlogging [name=nokkel]", "hemmelig");
	await page.click("#innlogging button");
	await expect(page.locator("#turer .kort h3")).toContainText("Rundt Aksnesvatnet");
	await expect(page.locator("#turer .leaflet-container")).toBeVisible();
	await expect(page.locator("#statistikk")).toContainText("turkart.js");
	// 401 og 429 over står i konsollen som nettfeil; brudd på sikkerhetsreglene skal ikke gjøre det
	expect(feil.filter((f) => /Content Security Policy|Refused to/i.test(f))).toEqual([]);
	feil.length = 0;
});
