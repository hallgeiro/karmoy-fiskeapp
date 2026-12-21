// Nettlesertestene (e2e/): åpner appen i Chromium på mobil og bred skjerm, i lys og mørk modus.
// Kjøres i GitHub-sjekken «Tester» og lokalt med `npm run test:nettleser`.
import { defineConfig } from "@playwright/test";

const PORT = 8788;

export default defineConfig({
	testDir: "e2e",
	testMatch: "*.e2e.mjs",
	timeout: 60000,
	// Testene i en fil er uavhengige av hverandre (ny side og nytt lager for hver), så de kan gå side om side
	fullyParallel: true,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${PORT}`,
		timezoneId: "Europe/Oslo",
		locale: "nb-NO",
		trace: "off",
		screenshot: "only-on-failure",
		// 3D trenger WebGL; uten skjermkort bruker Chromium SwiftShader
		launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
	},
	projects: [
		{ name: "mobil-lys", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, colorScheme: "light" } },
		{ name: "bred-mørk", use: { browserName: "chromium", viewport: { width: 1280, height: 800 }, colorScheme: "dark" } },
	],
	webServer: {
		command: `node scripts/versjon.mjs && node scripts/statisk-server.mjs`,
		url: `http://localhost:${PORT}/versjon.json`,
		env: { PORT: String(PORT) },
		reuseExistingServer: !process.env.CI,
	},
});
