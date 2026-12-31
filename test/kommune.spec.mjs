// Innstillingene for kommunene: lista i public/kommuner.js, den valgte kommunen gjennom
// public/kommune.js (Karmøy i testene) og fila for hver kommune i public/kommuner/. Sjekker at delene
// henger sammen, så en ny kommune ikke kan settes opp med soner uten kjøpesteder, et kart som åpner
// utenfor sitt eget område eller uten datafilene appen laster.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as kommune from "../public/kommune.js";
import * as bokn from "../public/kommuner/bokn.js";
import * as etne from "../public/kommuner/etne.js";
import * as haugesund from "../public/kommuner/haugesund.js";
import * as karmoy from "../public/kommuner/karmoy.js";
import * as sveio from "../public/kommuner/sveio.js";
import * as tysvaer from "../public/kommuner/tysvaer.js";
import * as utsira from "../public/kommuner/utsira.js";
import * as vindafjord from "../public/kommuner/vindafjord.js";
import { KOMMUNER, STANDARD_KOMMUNE, START_OMRÅDE, kommuneMedId, valgtKommuneId } from "../public/kommuner.js";
import { KARMØY_OMRÅDE } from "../public/felles.js";
import { STED } from "../public/varsel.js";
import { GODKJENTE_VANN, KILDER, SALG_PER_SONE, SONER } from "../scripts/hent-vann.mjs";
import { FLISKILDER } from "../worker/fliser.js";

const { KART_OMRÅDE, KART_STARTUTSNITT, KART_SENTRUM, VÆRPUNKT, IMPORT_BOKS, SERVER_TUR_OMRÅDE, SERVER_TIDEVANN_OMRÅDE, SERVER_FLIS_OMRÅDE } = kommune;

/** Om [lengde, bredde] ligger i [[vest, sør], [øst, nord]]. */
const iOmråde = ([lng, lat], [[vest, sør], [øst, nord]]) => lng >= vest && lng <= øst && lat >= sør && lat <= nord;
const somPar = (o) => [[o.vest, o.sør], [o.øst, o.nord]];
/** Om hele `indre` ligger i `ytre`, begge som [[vest, sør], [øst, nord]]. */
const rommer = (ytre, indre) => indre.every((hjørne) => iOmråde(hjørne, ytre));

describe("kommune.js", () => {
	it("har navn, kommunenummer og adresse", () => {
		expect(kommune.APP_NAVN).toBe("Tur og Fisk");
		expect(kommune.KOMMUNE_ID).toBe(STANDARD_KOMMUNE);
		expect(kommune.DATA_MAPPE).toBe("/data/karmoy");
		expect(kommune.KOMMUNENR).toMatch(/^\d{4}$/);
		expect(kommune.APP_ADRESSE).toMatch(/^https:\/\/[^/]+$/);
	});

	it("har kjøpesteder og grunneierlag for akkurat sonene", () => {
		expect(Object.keys(kommune.SALG_PER_SONE)).toEqual(kommune.SONER);
		expect(Object.keys(kommune.GRUNNEIERLAG)).toEqual(kommune.SONER);
		for (const steder of Object.values(kommune.SALG_PER_SONE)) {
			expect(steder.length).toBeGreaterThan(0);
			for (const sted of steder) expect(Object.values(kommune.UTSALG)).toContain(sted);
		}
	});

	it("åpner kartet, 3D og værvarselet innenfor kartområdet", () => {
		const [[sør, vest], [nord, øst]] = KART_STARTUTSNITT;
		expect(rommer(KART_OMRÅDE, [[vest, sør], [øst, nord]])).toBe(true);
		expect(iOmråde(KART_SENTRUM, KART_OMRÅDE)).toBe(true);
		expect(iOmråde([VÆRPUNKT.lng, VÆRPUNKT.lat], KART_OMRÅDE)).toBe(true);
	});

	it("har serverområder som rommer det dataskriptene henter", () => {
		const boks = somPar(IMPORT_BOKS);
		expect(rommer(KART_OMRÅDE, boks)).toBe(true);
		expect(rommer(SERVER_TUR_OMRÅDE, boks)).toBe(true);
		expect(rommer(somPar(SERVER_TIDEVANN_OMRÅDE), boks)).toBe(true);
		expect(rommer(somPar(SERVER_FLIS_OMRÅDE), KART_OMRÅDE)).toBe(true);
	});

	it("leses av appen, importen og serverdelen", () => {
		expect(KARMØY_OMRÅDE).toBe(KART_OMRÅDE);
		expect(STED).toMatchObject({ ...VÆRPUNKT, tidssone: kommune.TIDSSONE });
		expect(SONER).toBe(kommune.SONER);
		expect(SALG_PER_SONE).toBe(kommune.SALG_PER_SONE);
		expect(KILDER.fiskekart).toBe(kommune.KILDER.fiskekart);
		expect(FLISKILDER.turstier.url(14, 8432, 4822)).toContain(`${kommune.STIKART_WMS.adresse}?`);
	});

	it("har alle godkjente vann i en kjent sone og innenfor importboksen", () => {
		for (const v of GODKJENTE_VANN) {
			expect(kommune.SONER, v.navn).toContain(v.sone);
			expect(iOmråde([v.punkt[1], v.punkt[0]], somPar(IMPORT_BOKS)), v.navn).toBe(true);
		}
	});
});

const FILER = { karmoy, bokn, haugesund, sveio, utsira, vindafjord, etne, tysvaer };
const ROT = new URL("../public", import.meta.url).pathname;
const FELT = [
	"KOMMUNE_ID", "KOMMUNE_NAVN", "I_KOMMUNEN", "KOMMUNENR", "KART_OMRÅDE", "KART_STARTUTSNITT", "KART_SENTRUM", "IMPORT_BOKS", "LANDSDELER", "SONER", "SONE_VISNINGSNAVN",
	"SONEMERKING", "STANDARD_STATUS", "UTSALG", "SALG_PER_SONE", "GRUNNEIERLAG", "KILDER", "STIKART_WMS", "SJØFISKE", "FRILUFT_SIDE", "LAKSEELVER", "KOMMUNETURER", "TURLENKER", "KILDE_FISKEKORT", "SNITTVEKT", "TEKST",
];

describe("lista over kommunene (kommuner.js)", () => {
	it("har de åtte kommunene på Haugalandet med id og kommunenummer", () => {
		expect(KOMMUNER.map((k) => k.navn)).toEqual(["Karmøy", "Bokn", "Haugesund", "Tysvær", "Sveio", "Vindafjord", "Etne", "Utsira"]);
		for (const k of KOMMUNER) {
			expect(k.id, k.navn).toMatch(/^[a-z]+$/);
			expect(k.nr, k.navn).toMatch(/^\d{4}$/);
		}
		expect(new Set(KOMMUNER.map((k) => k.id)).size).toBe(KOMMUNER.length);
	});

	it("velger Karmøy når ingenting er valgt, og aldri en kommune som ikke er klar", () => {
		expect(valgtKommuneId()).toBe("karmoy");
		expect(kommuneMedId("bokn")?.navn).toBe("Bokn");
		expect(kommuneMedId("haugesund")?.navn).toBe("Haugesund");
		// Kommunene som ennå står som «kommer» (ingen når alle åtte er klare)
		for (const k of KOMMUNER.filter((x) => !x.klar)) expect(kommuneMedId(k.id), k.navn).toBeNull();
		expect(kommuneMedId("finnes-ikke")).toBeNull();
	});

	it("har en fil med innstillinger for akkurat de kommunene som kan velges", () => {
		expect(KOMMUNER.filter((k) => k.klar).map((k) => k.id).sort()).toEqual(Object.keys(FILER).sort());
	});
});

describe.each(Object.entries(FILER))("innstillingene for %s", (id, fil) => {
	const oppføring = KOMMUNER.find((k) => k.id === id);

	it("har alle feltene appen leser, og samme id, navn og nummer som i lista", () => {
		for (const felt of FELT) expect(fil[felt], felt).not.toBeUndefined();
		expect(fil.KOMMUNE_ID).toBe(id);
		expect(fil.KOMMUNE_NAVN).toBe(oppføring.navn);
		expect(fil.KOMMUNENR).toBe(oppføring.nr);
		expect(fil.I_KOMMUNEN).toContain(oppføring.navn);
	});

	it("åpner kartet og henter været innenfor kartområdet, og serveren godtar området", () => {
		const [[sør, vest], [nord, øst]] = fil.KART_STARTUTSNITT;
		expect(rommer(fil.KART_OMRÅDE, [[vest, sør], [øst, nord]])).toBe(true);
		expect(iOmråde(fil.KART_SENTRUM, fil.KART_OMRÅDE)).toBe(true);
		expect(iOmråde([oppføring.værpunkt.lng, oppføring.værpunkt.lat], somPar(fil.IMPORT_BOKS))).toBe(true);
		expect(rommer(fil.KART_OMRÅDE, somPar(fil.IMPORT_BOKS))).toBe(true);
		expect(rommer(SERVER_TUR_OMRÅDE, somPar(fil.IMPORT_BOKS))).toBe(true);
		expect(rommer(somPar(SERVER_TIDEVANN_OMRÅDE), somPar(fil.IMPORT_BOKS))).toBe(true);
		expect(rommer(somPar(SERVER_FLIS_OMRÅDE), fil.KART_OMRÅDE)).toBe(true);
		// Et startsted valgt i denne kommunen skal virke etter bytte til en annen
		expect(rommer(START_OMRÅDE, fil.KART_OMRÅDE)).toBe(true);
	});

	it("har kjøpesteder og grunneierlag for akkurat sonene", () => {
		expect(Object.keys(fil.SALG_PER_SONE)).toEqual(fil.SONER);
		expect(Object.keys(fil.GRUNNEIERLAG)).toEqual(fil.SONER);
		for (const steder of Object.values(fil.SALG_PER_SONE)) for (const sted of steder) expect(Object.values(fil.UTSALG)).toContain(sted);
	});

	it("har lakseelver innenfor kartet, med gyldige tider og uten private kontakter", () => {
		for (const elv of fil.LAKSEELVER) {
			expect(iOmråde([elv.lng, elv.lat], fil.KART_OMRÅDE), elv.navn).toBe(true);
			for (const [fra, til] of [...Object.values(elv.åpen ?? {}), ...(elv.egenTid ? [elv.egenTid] : [])]) {
				expect(fra).toMatch(/^\d\d-\d\d$/);
				expect(til > fra, elv.navn).toBe(true);
			}
			if (elv.kort) expect(elv.kort.lenke).toMatch(/^https:\/\//);
			expect(JSON.stringify(elv)).not.toMatch(/\d{8}|\d{3} \d{2} \d{3}/);
		}
	});

	it("har tekstene som hører til måten kommunen viser fiskekort på", () => {
		expect(["ukjent_grunneier", "fritt"]).toContain(fil.STANDARD_STATUS);
		if (fil.STANDARD_STATUS === "fritt") {
			expect(fil.TEKST.frittTittel).toBeTruthy();
			expect(fil.TEKST.frittTekst).toBeTruthy();
		}
		// Uten ekte soner må kommunen ha sin egen tekst i «Regler & kort»
		if (!fil.SONEMERKING) expect(fil.TEKST.reglerFiskekort?.avsnitt.length).toBeGreaterThan(0);
		else expect(fil.TEKST.merkSoneEksempel).toBeTruthy();
		for (const lenke of [...fil.TURLENKER, ...fil.KILDE_FISKEKORT.lenker]) expect(lenke.lenke, lenke.navn).toMatch(/^https:\/\//);
	});

	it("har datafilene appen laster, og vannene har bare statuser og soner kommunen bruker", () => {
		const mappe = `${ROT}/data/${id}`;
		for (const navn of ["seed.sql", "turer.json", "topper.json", "turforslag.json", ...(fil.SJØFISKE ? ["sjofiske.json"] : []), ...(fil.FRILUFT_SIDE ? ["friluft.json"] : []), ...(fil.KOMMUNETURER ? ["kommuneturer.json"] : [])]) expect(existsSync(`${mappe}/${navn}`), navn).toBe(true);
		const seed = readFileSync(`${mappe}/seed.sql`, "utf8");
		expect(seed).toContain(`kommune (${fil.KOMMUNENR})`);
		const rader = [...seed.matchAll(/VALUES \('[^']+', '(?:[^']|'')*', '([a-z_]+)', (NULL|'[^']*')/g)];
		// Utsira har bare to vann med navn i Kartverkets stedsnavnregister
		expect(rader.length).toBeGreaterThan(id === "utsira" ? 1 : 10);
		for (const [, status, sone] of rader) {
			// Fritt fiske: i hele kommunen (STANDARD_STATUS) eller i enkeltvann, og da med en tekst som sier hvor det kommer fra
			if (status === "fritt") expect(fil.TEKST.frittTekst, "frittTekst").toBeTruthy();
			if (status === "ukjent_grunneier") expect(fil.STANDARD_STATUS).toBe("ukjent_grunneier");
			if (sone !== "NULL") expect(fil.SONER).toContain(sone.slice(1, -1));
		}
	});
});

describe("Bokn", () => {
	const seed = readFileSync(`${ROT}/data/bokn/seed.sql`, "utf8");
	const linje = (navn) => seed.split("\n").find((l) => l.includes(`'${navn}'`));

	it("viser fiskekort i Vatnalandsvatnet, forbud i Torlandsvatnet og fritt fiske i resten", () => {
		expect(linje("Vatnalandsvatnet")).toContain("'fiskekort', 'Bokn'");
		expect(linje("Torlandsvatnet")).toContain("'forbud_drikkevann'");
		expect(linje("Boknabergvatnet")).toContain("'fritt'");
		expect(seed.match(/'fritt', NULL/g).length).toBe(33);
		expect(seed).not.toContain("'ukjent_grunneier', NULL");
	});

	it("viser til servicetorget og ikke til en privatperson", () => {
		expect(linje("Vatnalandsvatnet")).toContain("Servicetorget i Bokn kommune");
		// Bare kommunens sentralbord står som telefon i dataene og innstillingene
		const tekst = seed + readFileSync(`${ROT}/kommuner/bokn.js`, "utf8");
		expect([...new Set(tekst.match(/\b\d{2} \d{2} \d{2} \d{2}\b|\b\d{3} \d{2} \d{3}\b/g))]).toEqual(["52 75 25 00"]);
	});

	it("tar ut dubletten «Vatlandsvatnet»", () => {
		expect(seed).not.toContain("'Vatlandsvatnet'");
	});
});

describe("Vindafjord, Etne og Tysvær", () => {
	const seed = (id) => readFileSync(`${ROT}/data/${id}/seed.sql`, "utf8");
	/** Radene med vann (uten skjemaet øverst i fila). */
	const rader = (id) => seed(id).split("\n").filter((l) => l.startsWith("INSERT INTO ferskvann"));
	const linje = (id, navn) => rader(id).find((l) => l.includes(`, '${navn}', `));
	const antall = (id, status) => rader(id).filter((l) => l.includes(`, '${status}', `)).length;

	it("viser Vindafjords vann slik kommunens side og Inatur sier", () => {
		for (const navn of ["Vatsvatnet", "Landavatnet", "Røyrtjørna"]) expect(linje("vindafjord", navn), navn).toContain("'fiskekort', 'Vatsvassdraget'");
		expect(linje("vindafjord", "Fjellgardsvatnet")).toContain("'fiskekort', 'Fjellgardsvatnet'");
		expect(linje("vindafjord", "Auklandsvatnet")).toContain("'fiskekort', 'Øklandsvatnet'");
		for (const navn of ["Bjordalsvatnet", "Langåsdalsvatnet"]) expect(linje("vindafjord", navn), navn).toContain("'fiskekort', 'Bjordalsvassdraget'");
		expect(linje("vindafjord", "Grautvatnet")).toContain("'fiskekort', 'Grautvatnet'");
		for (const navn of ["Ølmedalsvatnet", "Børkjelandsvatnet", "Gjerdesdalsvatnet", "Malasetvatnet"]) expect(linje("vindafjord", navn), navn).toContain("'fritt', NULL");
		// Fritt fiske bare fra én eiendom: usikkert (oransje), ikke fritt for hele vannet
		expect(linje("vindafjord", "Stokkadalsvatnet")).toContain("'usikkert'");
		expect(linje("vindafjord", "Stokkadalsvatnet")).toContain("fra én grunneiers eiendom");
		expect(antall("vindafjord", "fiskekort")).toBe(9);
		expect(antall("vindafjord", "fritt")).toBe(4);
		// Bare ett av de tre Holmavatnet hører til Bjordalsvassdraget
		expect(rader("vindafjord").filter((l) => l.includes(", 'Holmavatnet', 'fiskekort'")).length).toBe(1);
		expect(rader("vindafjord").filter((l) => l.includes(", 'Holmavatnet', 'ukjent_grunneier'")).length).toBe(2);
	});

	it("viser fiskekort i Stordalsvatnet og Midtre Etnefjell i Etne og ingen i Tysvær, og ikke fritt fiske uten kilde", () => {
		expect(linje("etne", "Stordalsvatnet")).toContain("'fiskekort', 'Stordalsvatnet'");
		// Midtre Etnefjell: vannene godt innenfor grensa i Inaturs kart har fiskekort, de nær grensa er usikre
		for (const navn of ["Løkjelsvatnet", "Grindheimsvatnet", "Kjeringvatnet"]) expect(linje("etne", navn), navn).toContain("'fiskekort', 'Midtre Etnefjell'");
		expect(linje("etne", "Løkjelsvatnet")).toContain("inatur.no/fiske/69d6541af4867921172097e0");
		for (const navn of ["Flåtevatnet", "Basurdevatnet"]) expect(linje("etne", navn), navn).toContain("'usikkert'");
		expect(linje("etne", "Flåtevatnet")).toContain("ved grensa for fiskekortet i Midtre Etnefjell");
		expect(antall("etne", "fiskekort")).toBe(19);
		expect(antall("etne", "usikkert")).toBe(11);
		expect(antall("tysvaer", "fiskekort")).toBe(0);
		for (const id of ["etne", "tysvaer"]) expect(antall(id, "fritt"), id).toBe(0);
		for (const id of ["vindafjord", "etne", "tysvaer"]) expect(rader(id).join("\n"), id).not.toContain("'forbud_");
	});

	it("viser til Inatur, kommunen og butikker, ikke til privatpersoner", () => {
		expect(linje("vindafjord", "Vatsvatnet")).toContain("inatur.no/fiske/60eea59c18ed4d00033b5d57");
		expect(linje("vindafjord", "Fjellgardsvatnet")).toContain("vindafjord.kommune.no");
		expect(linje("etne", "Stordalsvatnet")).toContain("inatur.no/fiske/537c6751e4b026d425952cad");
		// Bare de to butikkene i Etne står med telefon. Kildene oppgir mobilnumre til privatpersoner; ingen av dem er med
		const TELEFONER = { vindafjord: [], etne: ["53 75 60 51", "53 75 62 10"], tysvaer: [] };
		for (const id of ["vindafjord", "etne", "tysvaer"]) {
			const tekst = seed(id).replace(/-?\d+\.\d+/g, "") + readFileSync(`${ROT}/kommuner/${id}.js`, "utf8");
			expect([...new Set(tekst.match(/\b\d{2} \d{2} \d{2} \d{2}\b|\b\d{3} \d{2} \d{3}\b|\b[49]\d{7}\b/g) ?? [])].sort(), id).toEqual(TELEFONER[id]);
			expect(tekst, id).not.toMatch(/[\w.]+@[\w.]+\.\w+/);
		}
	});
});

describe("Haugesund", () => {
	const seed = readFileSync(`${ROT}/data/haugesund/seed.sql`, "utf8");
	const linje = (navn, ved = "") => seed.split("\n").find((l) => l.includes(`'${navn}'`) && l.includes(ved));

	it("har de fire vannene i Haugesundskortet, og Vigdarvatnet, med fiskekort", () => {
		for (const navn of ["Eivindsvatnet", "Løkavatnet", "Toskatjørn"]) expect(linje(navn), navn).toContain("'fiskekort', 'Haugesundskortet'");
		// Gåsavatnet sør for Eivindsvatnet er med i kortet; Gåsavatnet ved Førland er det ikke
		expect(linje("Gåsavatnet", "59.41046")).toContain("'fiskekort', 'Haugesundskortet'");
		expect(linje("Gåsavatnet", "59.46359")).toContain("'ukjent_grunneier'");
		expect(linje("Vigdarvatnet")).toContain("'fiskekort', 'Vigdarvassdraget'");
		expect(seed.match(/, 'fiskekort', '/g).length).toBe(5);
	});

	it("har forbud i drikkevannene, i Tornesvatnet og i Kvalavassdraget", () => {
		for (const navn of ["Stakkastadvatnet", "Krokavatnet"]) expect(linje(navn), navn).toContain("'forbud_drikkevann'");
		expect(linje("Tornesvatnet")).toContain("'forbud_vasspest'");
		for (const navn of ["Arkavatnet", "Røyrvatnet", "Skeisvatnet", "Urdadalsvatnet"]) expect(linje(navn), navn).toContain("'forbud_annet'");
	});

	it("sier at kommunen kaller Toskatjørn privat, selv om det er godkjent med kortet (eieren 2026-12-22)", () => {
		expect(linje("Toskatjørn")).toContain("Kommunen skriver at Toskatjørn er et privat vann");
	});

	it("viser private vann og vann uten kilde som «kontakt grunneier», aldri som fritt fiske", () => {
		for (const navn of ["Sandvatnet", "Kallandsvatnet", "Langatjørna", "Holmalivatnet", "Førlandsvatnet"]) expect(linje(navn), navn).toContain("'ukjent_grunneier'");
		expect(linje("Sandvatnet")).toContain("Privat vann");
		expect(seed).not.toContain("'fritt'");
	});
});

describe("Sveio", () => {
	const seed = readFileSync(`${ROT}/data/sveio/seed.sql`, "utf8");

	it("har de 16 fiskeplassene i Vigdarvassdraget med fiskekort, og resten som «kontakt grunneier»", () => {
		const kort = seed.split("\n").filter((l) => l.includes("'fiskekort', 'Vigdarvassdraget'"));
		expect(kort.length).toBe(16);
		for (const navn of ["Vigdarvatnet", "Stutatrævatnet", "Gulhaugavatnet", "Åsevatnet"]) expect(kort.some((l) => l.includes(`'${navn}'`)), navn).toBe(true);
		expect(seed).not.toContain("'fritt'");
		expect(seed).not.toMatch(/VALUES \('[^']+', '[^']*', 'forbud_/);
	});
});

describe("Utsira", () => {
	const seed = readFileSync(`${ROT}/data/utsira/seed.sql`, "utf8");

	it("viser drikkevannet Laugarvatnet som usikkert (oransje), ikke som forbud eller fritt fiske", () => {
		const linje = seed.split("\n").find((l) => l.includes("'Laugarvatnet'"));
		expect(linje).toContain("'usikkert'");
		expect(linje).toContain("oppstemt drikkevann");
		expect(seed).not.toMatch(/VALUES \('[^']+', '[^']*', '(forbud_|fritt)/);
	});
});

describe("usikre vann", () => {
	it("finnes bare i kommunene som har USIKRE_VANN i vannlista, og har alltid en forklaring", async () => {
		for (const k of KOMMUNER.filter((x) => x.klar)) {
			const seed = readFileSync(`${ROT}/data/${k.id}/seed.sql`, "utf8");
			const liste = await import(`../scripts/kommuner/${k.id}.mjs`);
			const usikre = seed.split("\n").filter((l) => /VALUES \('[^']+', '[^']*', 'usikkert'/.test(l));
			expect(usikre.length, k.navn).toBe((liste.USIKRE_VANN ?? []).length);
			for (const u of liste.USIKRE_VANN ?? []) expect(u.merknad.length, u.navn).toBeGreaterThan(20);
		}
	});
});

describe("Haugesund, Sveio og Utsira", () => {
	it("viser ikke navn eller telefonnummer til privatpersoner", () => {
		for (const id of ["haugesund", "sveio", "utsira"]) {
			const tekst = readFileSync(`${ROT}/data/${id}/seed.sql`, "utf8") + readFileSync(`${ROT}/kommuner/${id}.js`, "utf8");
			expect(tekst.match(/\b\d{2} \d{2} \d{2} \d{2}\b|\b\d{3} \d{2} \d{3}\b|\b\d{8}\b/g), id).toBeNull();
			expect(tekst, id).not.toMatch(/gmail|Thorkildsen/);
		}
	});
});
