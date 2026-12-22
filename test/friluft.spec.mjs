// Friluftsområdene: det hent-friluft.mjs leser av en områdeside, og at datafilene holder seg til
// det kilden sier (posisjon i kommunen, lenke til områdesiden, ingen tekst kopiert).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navnFraTittel, nevnerFiske, områdelenker, posisjonFraSide, velgStedsnavn } from "../scripts/hent-friluft.mjs";
import { KOMMUNER } from "../public/kommuner.js";

const side = (lenke, tekst = "Fin strand.") => `<title>Osnes - Friluftsr&aring;det Vest</title>
	<a href="/lokalt/etne/osnes">meny med fiske</a>
	<div class="module-article article1  "><p>${tekst}</p><p>Klikk <a href="${lenke}">her</a> for veibeskrivelse</p></div>`;

describe("hent-friluft", () => {
	it("leser navnet fra sidetittelen", () => {
		expect(navnFraTittel(side(""))).toBe("Osnes");
	});
	it("leser målet rett fra adressen", () => {
		expect(posisjonFraSide(side("https://www.google.com/maps/dir//59.649985,5.900684/@59.6500074,5.9011748,19z/data=!4m2!4m1!3e0"))).toEqual({ lat: 59.649985, lng: 5.900684 });
	});
	it("leser målet fra data= når målet er et stedsnavn, ikke midten av utsnittet", () => {
		const lenke = "https://www.google.com/maps/dir//Arsvegen,+5561+Bokn/@59.1694861,5.441297,88m/data=!3m1!1e3!4m9!4m8!1m0!1m5!1m1!1s0x1:0x2!2m2!1d5.4411824!2d59.1695318!3e0";
		expect(posisjonFraSide(side(lenke))).toEqual({ lat: 59.1695318, lng: 5.4411824 });
	});
	it("gir null uten veibeskrivelse", () => {
		expect(posisjonFraSide(side("https://example.com/"))).toBeNull();
	});
	it("ser etter fiske i artikkelen, ikke i menyen", () => {
		expect(nevnerFiske(side("", "Gode forhold for stangfiske."))).toBe(true);
		expect(nevnerFiske(side(""))).toBe(false);
	});
	it("velger stedsnavnet med riktig type og feiler når det ikke er nøyaktig ett", () => {
		const punkt = (nord, øst) => ({ representasjonspunkt: { nord, øst } });
		const treff = [
			{ skrivemåte: "Romsa", navneobjekttype: "Øy i sjø", ...punkt(59.676691, 5.738502) },
			{ skrivemåte: "Romsa", navneobjekttype: "Gard", ...punkt(59.67767, 5.74229) },
		];
		expect(velgStedsnavn(treff, { stedsnavn: "Romsa", type: "Øy i sjø" })).toEqual({ lat: 59.67669, lng: 5.7385 });
		expect(() => velgStedsnavn(treff, { stedsnavn: "Romsa", type: "Vik i sjø" })).toThrow("0 treff");
		expect(() => velgStedsnavn([...treff, treff[1]], { stedsnavn: "Romsa", type: "Gard" })).toThrow("2 treff");
	});
	it("finner områdesidene under kommunens side én gang hver", () => {
		const html = '<a href="/lokalt/etne/osnes">a</a><a href="/lokalt/etne/osnes">b</a><a href="/lokalt/etne">c</a><a href="/lokalt/sveio/holsvika">d</a>';
		expect(områdelenker(html, "/lokalt/etne")).toEqual(["/lokalt/etne/osnes"]);
	});
});

describe("friluft.json", async () => {
	for (const { id } of KOMMUNER.filter((k) => k.klar)) {
		const fil = await import(`../public/kommuner/${id}.js`);
		if (!fil.FRILUFT_SIDE) continue;
		it(`${id}: områdene ligger i kommunen og lenker til Friluftsrådet Vest`, () => {
			const data = JSON.parse(readFileSync(`public/data/${id}/friluft.json`, "utf8"));
			expect(data.kilde).toBe(fil.FRILUFT_SIDE);
			expect(data.områder.length).toBeGreaterThan(0);
			const boks = fil.IMPORT_BOKS;
			for (const o of data.områder) {
				expect(Object.keys(o).filter((n) => !["nevnerFiske", "omtrentlig", "øy", "merknad"].includes(n)), o.navn).toEqual(["id", "navn", "lat", "lng", "lenke"]);
				// Øy og merknad hører bare til områder som er plassert ved et stedsnavn
				if (!o.omtrentlig) expect(o.øy ?? o.merknad, o.navn).toBeUndefined();
				expect(o.lenke.startsWith(`${fil.FRILUFT_SIDE}/`), o.navn).toBe(true);
				expect(o.lat > boks.sør && o.lat < boks.nord && o.lng > boks.vest && o.lng < boks.øst, o.navn).toBe(true);
			}
			expect(data.utenPosisjon, "alle områdene har et sted").toEqual([]);
			expect(new Set(data.områder.map((o) => o.id)).size).toBe(data.områder.length);
		});
	}
});
