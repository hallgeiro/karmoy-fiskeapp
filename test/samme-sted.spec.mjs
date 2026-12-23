// Doble oppføringer: hvert vann og hver topp står én gang, brukerens data følger med til oppføringen
// som er beholdt, og sjøfiskeplassene peker på friluftsområdet de ligger i.
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "../public/kommuner.js";
import { SAMME_STED, riktigId, utenDoble, utenDobleSoner } from "../public/samme-sted.js";
import { ENDRINGER } from "../public/skjema.js";
import { søk } from "../public/sok.js";
import { turerTilTopper } from "../public/toppliste.js";

const les = (id, fil) => {
	const url = new URL(`../public/data/${id}/${fil}`, import.meta.url);
	return existsSync(url) ? JSON.parse(readFileSync(url, "utf8")) : null;
};
const KLARE = KOMMUNER.filter((k) => k.klar).map((k) => k.id);

describe("SAMME_STED", () => {
	it("peker på en oppføring som finnes, og den doble er ute av dataene", () => {
		const ider = new Set(KLARE.flatMap((id) => [...les(id, "sok.json").vann, ...les(id, "sok.json").topper].map(([x]) => x)));
		for (const [ut, beholdt] of Object.entries(SAMME_STED)) {
			expect(ider.has(beholdt), beholdt).toBe(true);
			expect(ider.has(ut), ut).toBe(false);
		}
	});

	it("tar ut den doble bare når den andre er med", () => {
		expect(utenDoble([{ id: "s909318" }, { id: "s791983" }, { id: "s1" }]).map((s) => s.id)).toEqual(["s791983", "s1"]);
		expect(utenDoble([{ id: "s909318" }])).toHaveLength(1);
		expect(riktigId("s1")).toBe("s1");
	});

	it("gir ett vann én sonemerking ved gjenoppretting", () => {
		expect(utenDobleSoner([{ vann_id: "s909318", sone: "A" }, { vann_id: "s791983", sone: "B" }])).toEqual([{ vann_id: "s791983", sone: "B" }]);
		expect(utenDobleSoner([{ vann_id: "s909318", sone: "A" }])).toEqual([{ vann_id: "s791983", sone: "A" }]);
	});

	it("endring 2 flytter fangster, erfaringer, soner og toppbesøk", () => {
		const db = new DatabaseSync(":memory:");
		db.exec(ENDRINGER[0]);
		for (const [ut, beholdt] of Object.entries(SAMME_STED)) {
			if (ut.startsWith("t")) db.exec(`INSERT INTO toppbesok (topp_id, dato) VALUES ('${ut}', '2026-12-20')`);
			else
				db.exec(`INSERT INTO fangster (vann_id, dato, art) VALUES ('${ut}', '2026-12-20T10:00', 'Ørret');
					INSERT INTO erfaringer (vann_id, dato, tittel) VALUES ('${ut}', '2026-12-20', 'x');
					INSERT INTO egne_soner (vann_id, sone) VALUES ('${ut}', 'Avaldsnes');`);
			if (ut === "s909318") db.exec(`INSERT INTO egne_soner (vann_id, sone) VALUES ('${beholdt}', 'Vest-Karmøy')`);
		}
		db.exec(ENDRINGER[1]);
		const ider = (sql) => db.prepare(sql).all().map((r) => r.id).sort();
		const beholdte = (type) => Object.entries(SAMME_STED).filter(([ut]) => ut.startsWith(type)).map(([, b]) => b).sort();
		expect(ider("SELECT vann_id AS id FROM fangster")).toEqual(beholdte("s"));
		expect(ider("SELECT vann_id AS id FROM erfaringer")).toEqual(beholdte("s"));
		expect(ider("SELECT topp_id AS id FROM toppbesok")).toEqual(beholdte("t"));
		expect(db.prepare("SELECT sone FROM egne_soner WHERE vann_id = 's791983'").get().sone).toBe("Vest-Karmøy");
	});
});

describe("ingen doble i dataene", () => {
	it.each(KLARE)("%s: to topper med samme navn ligger minst 200 m fra hverandre", (id) => {
		const { topper } = les(id, "topper.json");
		const nære = topper.flatMap((a, i) => topper.slice(i + 1).filter((b) => a.navn === b.navn && Math.hypot((a.lat - b.lat) * 111_320, (a.lng - b.lng) * 56_500) < 200).map(() => a.navn));
		expect(nære, "Se på kartet: er det samme topp, legges paret i public/samme-sted.js").toEqual([]);
	});

	it.each(KLARE)("%s: en sjøfiskeplass med samme navn som et friluftsområde er koblet til det", (id) => {
		const områder = les(id, "friluft.json")?.områder ?? [];
		for (const p of les(id, "sjofiske.json")?.plasser ?? []) {
			if (p.friluft) expect(områder.map((o) => o.id), p.navn).toContain(p.friluft);
			const like = områder.find((o) => o.navn === p.navn);
			if (like) expect(p.friluft, p.navn).toBe(like.id);
		}
	});
});

describe("ett treff per sted", () => {
	const sveio = { id: "sveio", navn: "Sveio" };
	const haugesund = { id: "haugesund", navn: "Haugesund" };
	const registre = [haugesund, sveio].map((kommune) => ({ kommune, vann: [["s730778", "Vigdarvatnet"]], topper: [] }));

	it("et vann på kommunegrensa gir ett treff, i den valgte kommunen", () => {
		const treff = søk("vigdar", registre, "sveio");
		expect(treff).toHaveLength(1);
		expect(treff[0].kommune).toBe(sveio);
		expect(treff[0].kommuner).toEqual([haugesund, sveio]);
		expect(søk("vigdar", registre, "karmoy")[0].kommune).toBe(haugesund);
	});

	it("en tur kommunen fører under to bygder, gir én knapp ved toppen", () => {
		const { topper } = les("vindafjord", "topper.json");
		const turer = turerTilTopper(topper, null, les("vindafjord", "kommuneturer.json"));
		expect(turer.get("t792333").map((t) => t.navn)).toEqual(["Steinslandsnuten"]);
	});
});
