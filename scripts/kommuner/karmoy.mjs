// Vannene i Karmøy med status fra kommunen, for scripts/hent-vann.mjs. Listene er store og trengs
// bare av importen, så de står her og ikke i public/kommuner/karmoy.js (appen skal ikke laste dem).
// Sonene står i public/kommuner/karmoy.js.

/**
 * De 43 godkjente fiskevannene fra Karmøy kommunes fiskekart.
 *
 * Kilde: «Tur- og fiskekart for Karmøy kommune» (2. opplag, PDF fra
 * karmoy.kommune.no). Nummer, navn og adkomst er fra tabellen «Ferskvannsfiske».
 * Sone er lest av fiskekortgrensene på kartet; arter av fiskesymbolet
 * (rød = aure, grå = gjedde). Punktene er fra Kartverkets stedsnavnregister
 * (SSR), der noen vann har annen skrivemåte enn i fiskekartet; «≈» betyr
 * anslått ved å georeferere fiskekartet mot kjente vann (±50–100 m).
 *
 *   nr           nummeret på fiskekartet
 *   navn         navnet slik det står i fiskekartet
 *   sone         én av SONER
 *   punkt        [lat, lng] inne i/ved vannet – brukes til å finne riktig OSM-vann
 *                (tryggere enn navn, siden flere vann heter det samme)
 *   osm          valgfri OSM-id ('w123' / 'r456') – overstyrer punkt og navn
 *   salg         valgfri: overstyrer SALG_PER_SONE for dette vannet
 *   arter        valgfri: 'ørret, gjedde'
 *   adkomst      valgfri: parkering/adkomst
 *   beskrivelse  valgfri
 *
 * Skriptet varsler om vann det ikke finner, og om OSM-navnet avviker fra navnet her.
 */
export const GODKJENTE_VANN = [
	// --- Vest-Karmøy ---
	{ nr: 1, navn: "Litlavatn", sone: "Vest-Karmøy", punkt: [59.16159, 5.21348], arter: "ørret", adkomst: "Ta av ved Løkaberg og følg Mjølhusvegen (off. veg). Etter ca. 1,5 km er du ved Litlavatn." },
	{ nr: 2, navn: "Grødheimsvatn", sone: "Vest-Karmøy", punkt: [59.1637, 5.2182], arter: "ørret", adkomst: "Ta av til venstre fra RV 47 ved Kyrkjeleite og kjør ca. 500 m." },
	{ nr: 7, navn: "Nordre og Søra Rotavatn", sone: "Vest-Karmøy", punkt: [59.18434, 5.23262], arter: "ørret", adkomst: "Ligger ca. 1–1,5 km vest for Røyningsvatn. Ta av ved Løkaberg og kjør innover ca. 2,5 km i nordvestlig retning (priv. veg)." },
	{ nr: 8, navn: "Mjåvatn", sone: "Vest-Karmøy", punkt: [59.19527, 5.24312], arter: "ørret", adkomst: "Ta av ved Sandhåland og følg Mjåvatnevegen (off. veg) rett østover ca. 3,5 km til demning." },
	{ nr: 11, navn: "Indre Holmavatn", sone: "Vest-Karmøy", punkt: [59.20302, 5.24652], arter: "ørret, gjedde", adkomst: "Ca. 500 m øst for Sandvatnet ved Burmavegen (off. veg) tar du av til høyre. Følg vegen ca. 700 m." },
	{ nr: 12, navn: "Ytre Holmavatn", sone: "Vest-Karmøy", punkt: [59.2071, 5.23421], arter: "ørret, gjedde", adkomst: "Fra Ferkingstad følger du Burmavegen ca. 3 km til du kommer til bro. Sandvatn ligger nord for vegen og Ytre Holmavatn sør for vegen." },
	{ nr: 17, navn: "Stiklevatn Nord", sone: "Vest-Karmøy", punkt: [59.22729, 5.26893] /* ≈ georeferert fra fiskekartet */, arter: "ørret", adkomst: "Ca. 2 km vest for sørenden av Stiklevatn (demning) tar du av nordover og følger samme sti som «Karmøymarsjen» i ca. 1,5 km." },
	{ nr: 22, navn: "Tretjødnane", sone: "Vest-Karmøy", punkt: [59.22249, 5.23251] /* SSR «Tretjørnane» */, arter: "ørret", adkomst: "Ta av fra RV 47 øst for Ferkingstad havn og følg veg (priv. veg) østover ca. 500 m. Herfra følger du sti ca. 2 km i østlig retning." },
	{ nr: 23, navn: "Øvre Buadalsvatn", sone: "Vest-Karmøy", punkt: [59.23584, 5.27171], arter: "ørret", adkomst: "Ved Sør-Stokke tar du av mot vest og følger vegen (priv. veg) ca. 500 m. Deretter sti vestover ca. 2 km til S. Sålefjell og dreier SV ca. 1 km." },
	// Ligger på grensen i fiskekartet. Eieren 2026-12-16: hører til Vest-Karmøy grunneierlag.
	{ nr: 24, navn: "Nedre Buadalsvatn", sone: "Vest-Karmøy", punkt: [59.24171, 5.26718], arter: "ørret", adkomst: "Nedre Buadalsvatn ligger ca. 200 m nordvest for Øvre Buadalsvatn." },
	{ nr: 25, navn: "Vaulen", sone: "Vest-Karmøy", punkt: [59.25407, 5.25291], arter: "ørret", adkomst: "Ta av fra RV 47. Følg Grindhaugvegen 500 m øst. Følg Myrdalvegen ca. 1 km sørøstover til den deler seg. Ta av til venstre. Følg stien ca. 2 km." },
	{ nr: 26, navn: "Tistreidvatn", sone: "Vest-Karmøy", punkt: [59.26102, 5.25492] /* SSR «Tistreivatnet» */, arter: "ørret", adkomst: "Fra Veasletta (100 m øst for Veakrysset) følger du sti sørover ca. 1,5 km." },
	{ nr: 27, navn: "Aureidvatn", sone: "Vest-Karmøy", punkt: [59.26474, 5.24305] /* SSR «Aureivatnet» */, arter: "ørret", adkomst: "Fra Veasletta (100 m øst for Veakrysset) følger du sti sørover ca. 1 km." },
	{ nr: 28, navn: "Heiavatn", sone: "Vest-Karmøy", punkt: [59.27207, 5.227], arter: "gjedde", adkomst: "Ca. 1 km fra Veasletta i retning Åkrehamn på venstre side. Priv. veg vest og øst for vatnet." },
	{ nr: 29, navn: "Nedre Brekkevatn", sone: "Vest-Karmøy", punkt: [59.27292, 5.25941], arter: "ørret", adkomst: "Parkering på vest- og østsiden av Nedre Brekkevatn." },

	// --- Øst-Karmøy (Aust-Karmøy fiskekortområde) ---
	{ nr: 3, navn: "Almannamyr", sone: "Øst-Karmøy", punkt: [59.15748, 5.25703] /* SSR «Allmannamyra» */, arter: "ørret", adkomst: "Ta av fra RV 47 ved Pinsemenigheten Salem (bedehus). Parkering ved idrettshallen. Ca. 200 m spasertur." },
	{ nr: 4, navn: "Litlavatn", sone: "Øst-Karmøy", punkt: [59.16445, 5.25848], arter: "ørret", adkomst: "Ta av fra RV 47 ved Pinsemenigheten Salem (bedehus). Parkering ved idrettshallen. Fra Almannamyr er det ca. 1 km." },
	{ nr: 5, navn: "Ilsvatn", sone: "Øst-Karmøy", punkt: [59.17162, 5.24764], arter: "ørret", adkomst: "Ta av fra RV 47 ved Pinsemenigheten Salem (bedehus). Parkering ved idrettshallen. Ca. 2 km gange." },
	{ nr: 6, navn: "Røyningsvatn", sone: "Øst-Karmøy", punkt: [59.18114, 5.24974], arter: "ørret", adkomst: "Ta av fra RV 511 ved Vikevågen. Følg Hilleslandvegen fram til Hilleslandsvatnet. Så Sklevegen 200 m før du tar av til venstre. 2 km gange." },
	{ nr: 9, navn: "Dalsvatn", sone: "Øst-Karmøy", punkt: [59.19523, 5.28634], arter: "ørret", adkomst: "Du kan komme deg til Dalsvatn fra Burmavegen (off. veg). Fra sørenden av Stiklevatn er det ca. 1 km i sørlig retning." },
	{ nr: 10, navn: "Kjigavatn", sone: "Øst-Karmøy", punkt: [59.2, 5.2963], arter: "ørret", adkomst: "Ved Blikshavn tar du av vestover og følger Burmavegen (off. veg) ca. 1 km. Kjigavatn ligger like sør for vegen." },
	{ nr: 13, navn: "Omundtjørna", sone: "Øst-Karmøy", punkt: [59.20943, 5.30744], arter: "ørret", adkomst: "Ved Blikshavn tar du av vestover og følger Burmavegen (off. veg) ca. 600 m. Omundtjørna ligger ca. 700 m i nordlig retning. Du kan følge bekken." },
	{ nr: 14, navn: "Holmavatn", sone: "Øst-Karmøy", punkt: [59.21141, 5.29964], arter: "ørret", adkomst: "Ved Blikshavn tar du av vestover og følger Burmavegen ca. 2 km til sørenden av Stiklevatn (demning). Vannet ligger ca. 500 m i nordøstlig retning." },
	{ nr: 15, navn: "Tømmerviksvatn", sone: "Øst-Karmøy", punkt: [59.2151, 5.3046], arter: "ørret", adkomst: "Ta av ved Tømmervik og følg veien (priv. veg) sørover ca. 500 m. Herfra er det omtrent 500 m i sørvestlig retning dersom du følger bekken." },
	{ nr: 16, navn: "Stiklevatn", sone: "Øst-Karmøy", punkt: [59.21984, 5.27565], arter: "ørret", adkomst: "Ved Blikshavn tar du av vestover og følger Burmavegen ca. 2 km til sørenden av Stiklevatn (demning)." },
	{ nr: 18, navn: "Vestra Mjåvatn", sone: "Øst-Karmøy", punkt: [59.22947, 5.2831], arter: "ørret", adkomst: "Ta av ved Bakken (Bekkarvika) og følg veien (priv. veg) vestover ca. 500 m. Deretter til fots ca. 2 km vestover." },
	{ nr: 19, navn: "Mjåvatn", sone: "Øst-Karmøy", punkt: [59.22552, 5.29646], arter: "ørret", adkomst: "Ta av ved Bakken (Bekkarvika) og følg veien (priv. veg) vestover ca. 500 m. Deretter til fots ca. 1 km vestover." },
	{ nr: 20, navn: "Røyningsvatn", sone: "Øst-Karmøy", punkt: [59.22435, 5.30527], arter: "ørret", adkomst: "Ta av ved Bakken (Bekkarvika) og følg veien (priv. veg) vestover ca. 500 m. Deretter til fots ca. 500 m vestover langs sti." },
	{ nr: 21, navn: "Reiarsvatn", sone: "Øst-Karmøy", punkt: [59.23315, 5.30096], arter: "ørret", adkomst: "Ved Sør-Stokke tar du av mot vest og følger vegen ca. 500 m. Deretter følger du sti sørvestover ca. 1,5 km." },

	// --- Avaldsnes ---
	{ nr: 30, navn: "Slettevatn", sone: "Avaldsnes", punkt: [59.2919, 5.26777] /* SSR «Slettvatnet» */, arter: "ørret", adkomst: "Ta av fra RV 47 på Bygnes og følg Sundvegen (priv. veg) ca. 1 km vestover. Deretter til høyre og følg Gamle Sundvegen ca. 500 m." },
	{ nr: 31, navn: "Stora Fotvatnet", sone: "Avaldsnes", punkt: [59.29499, 5.27676], arter: "ørret", adkomst: "Ta av fra RV 47 på Bygnes og følg Sundvegen (off. veg) ca. 500 m vestover. Ta av til høyre. Parkering på anviste P-plasser." },
	{ nr: 32, navn: "Rossavatnet", sone: "Avaldsnes", punkt: [59.29842, 5.2587], arter: "ørret", adkomst: "Ta av fra RV 47 på Bygnes og følg Sundvegen ca. 3 km vestover. Deretter til høyre og følg Gamle Sundvegen (off. veg) ca. 150 m." },
	{ nr: 33, navn: "Storestemmen", sone: "Avaldsnes", punkt: [59.30077, 5.23963], arter: "ørret", adkomst: "Ta av fra RV 47 på Bygnes og følg Sundvegen ca. 5 km vestover. Deretter til høyre og parker langs kommunal veg." },
	{ nr: 34, navn: "Gåsavatn", sone: "Avaldsnes", punkt: [59.31606, 5.24005], arter: "ørret", adkomst: "Fra sentrum av Kvalavåg følger du Kvalavågvegen ca. 500 m. Så tar du til høyre og følger Sundvegen (off. veg) ca. 1 km." },
	{ nr: 35, navn: "Grodvatnet", sone: "Avaldsnes", punkt: [59.33158, 5.23483], arter: "ørret", adkomst: "Ta av fra RV 47 og følg RV 158 (Helganesvegen) ca. 1,5 km. Ta av til venstre og følg Kvalavågvegen (off. veg) ca. 1,5 km." },

	// --- Fastlandssiden og Fosen ---
	{ nr: 36, navn: "Aksnesvatn", sone: "Fastlandet/Fosen", punkt: [59.3827, 5.35072], arter: "ørret", adkomst: "Ta av fra Spannavegen og følg Aksnesvegen noen få hundre meter. Parkering på anviste P-plasser." },
	{ nr: 37, navn: "Helgelandsvatn", sone: "Fastlandet/Fosen", punkt: [59.374, 5.3312], arter: "ørret", adkomst: "Ta av til høyre fra Norheimvegen og følg Hestmyrvegen noen få hundre meter. Flere parkeringsplasser ved idrettshall." },
	{ nr: 38, navn: "Vormedalsvatnet", sone: "Fastlandet/Fosen", punkt: [59.3581, 5.3339], arter: "ørret", adkomst: "Ta av fra Vormedalsvegen og følg Steinhaugvegen noen få hundre meter til skole-/idrettsanlegg." },
	{ nr: 39, navn: "Tuastadvatnet", sone: "Fastlandet/Fosen", punkt: [59.34444, 5.33944], arter: "ørret", adkomst: "Ta av fra Spannavegen og følg vegen ca. 150 m. Parkering like før grendahuset på høyre side." },
	{ nr: 40, navn: "Litlavatnet", sone: "Fastlandet/Fosen", punkt: [59.33569, 5.33709], arter: "ørret", adkomst: "Følg Snikvegen sørover fra Vormedal i ca. 2 km. Ta av til Gamle Tuastadvegen. Parkering ved Gamle Tuastadveg." },
	{ nr: 41, navn: "Øvre Helgelandsvatn", sone: "Fastlandet/Fosen", punkt: [59.30605, 5.35094] /* SSR «Øvre Helgalandsvatnet» */, arter: "ørret", adkomst: "Fra Fosnavegen kjører du vestover ca. 750 m." },
	{ nr: 42, navn: "Nedre Helgelandsvatn", sone: "Fastlandet/Fosen", punkt: [59.3016, 5.35002] /* SSR «Nedre Helgalandsvatnet» */, arter: "ørret", adkomst: "Fra Fosnavegen kjører du vestover ca. 750 m." },
	{ nr: 43, navn: "Tjolandsvatnet", sone: "Fastlandet/Fosen", punkt: [59.29188, 5.35602], arter: "ørret", adkomst: "Fra Fosnavegen kjører du vestover ca. 750 m." },
];

/**
 * Vann med fiskeforbud, fra symbolene «Fiske ikke tillatt» og «Vasspest» i
 * kommunens fiskekart. Kartet oppgir ikke årsak for de fleste – de har status
 * forbud_annet. Vet du at et vann er drikkevannskilde, endre til forbud_drikkevann.
 *
 *   navn, punkt, osm   som over
 *   status             'forbud_vasspest', 'forbud_drikkevann' eller 'forbud_annet'
 *   advarsel           valgfri: overstyrer STANDARD_ADVARSEL
 *   arter              valgfri: arter i vannet (grå fisk i fiskekartet = gjedde)
 *   sone               valgfri
 */
export const FORBUDSVANN = [
	// Navn og punkt fra kartet «Disse vannene er det fisking forbudt» på kommunens
	// side om fritidsfiske; samme 15 vann som i fiskekartet (PDF).
	// Vasspest – merket «Vasspest» av kommunen
	{ navn: "Fiskåvatnet", status: "forbud_vasspest", punkt: [59.33485, 5.26422] },
	{ navn: "Hamravatnet", status: "forbud_vasspest", punkt: [59.19772, 5.2627], arter: "gjedde" }, // «Homravatnet» i fiskekartet
	{ navn: "Hilleslandsvatnet", status: "forbud_vasspest", punkt: [59.18386, 5.27464], arter: "gjedde" },
	// Fiskeforbud uten oppgitt årsak
	{ navn: "Lysvatnet", status: "forbud_annet", punkt: [59.31104, 5.36301] },
	{ navn: "Melstokkevatnet", status: "forbud_annet", punkt: [59.25207, 5.29834] },
	{ navn: "Moksheimsvatnet", status: "forbud_annet", punkt: [59.36898, 5.32209] },
	{ navn: "Nordre Visnesvatn", status: "forbud_annet", punkt: [59.35392, 5.23364] },
	{ navn: "Oskreivatnet", status: "forbud_annet", punkt: [59.25427, 5.28101] }, // «Oskereidvatn» i fiskekartet
	{ navn: "Rabbavatnet", status: "forbud_annet", punkt: [59.35868, 5.35815] },
	{ navn: "Sandvatnet", status: "forbud_annet", punkt: [59.21386, 5.24532], arter: "gjedde" },
	{ navn: "Spannavatnet", status: "forbud_annet", punkt: [59.37997, 5.32766] },
	{ navn: "Steinsvatnet", status: "forbud_annet", punkt: [59.304, 5.3588] },
	{ navn: "Søre Brekkevatnet", status: "forbud_annet", punkt: [59.26298, 5.2625] }, // «Øvre Brekkevatn» i fiskekartet
	{ navn: "Tjøsvollvatnet", status: "forbud_annet", punkt: [59.26432, 5.19875], arter: "gjedde" },
	{ navn: "Visnesvatnet", status: "forbud_annet", punkt: [59.34539, 5.23347] },
];

// ---------- Turforslag ----------
// Kjente turer på Karmøy som eieren har pekt på (DNT Haugesund Turistforening sine turtips, Komoot og
// eierens egen liste, 2026-12-21). Bare turer der start og mål står som navn i Kartverkets stedsnavn,
// er med; resten står i plans/turliste.md.

/** Kildene til turforslagene (scripts/regn-turforslag.mjs): navnet og lenka appen viser. */
export const TURFORSLAG_KILDER = {
	dnt: { navn: "DNT Haugesund Turistforening, turtips på Karmøy", lenke: "https://www.dnt.no/dnt-der-du-er/haugesund-turistforening/lokale-turtips/turtips-karmoy/" },
	komoot: { navn: "Komoot, vandring rundt Karmøy", lenke: "https://www.komoot.com/guide/664210/vandring-rundt-karmy" },
	eieren: { navn: "Eierens liste over kjente turer (2026-12-21)", lenke: null },
	utnoSkudenes: { navn: "UT.no, «Burmavegen – Røyningsbu – Skudeneshavn» (søndre halvdel)", lenke: "https://ut.no/turforslag/115458/burmavegen-ryningsbu-skudeneshavn" },
};

/**
 * Turene starter ved hovedveien, ikke midt i en gard (eieren 2026-12-21): punktet på Vestre Karmøyveg der
 * Austre Veaveg (Vea) og Taravikvegen (Langåker) tar av.
 */
const VEA_HOVEDVEI = { navn: "Vestre Karmøyveg", type: "Adressenavn", kryss: "Austre Veaveg", vis: "Vestre Karmøyveg ved Vea" };
const LANGÅKER_HOVEDVEI = { navn: "Vestre Karmøyveg", type: "Adressenavn", kryss: "Taravikvegen", vis: "Vestre Karmøyveg ved Langåker" };

/**
 * Turene. `steder` er stedsnavn i SSR i rekkefølge, med navneobjekttype når navnet finnes flere
 * steder; `vann: true` betyr at turen går til vannkanten (som i gåturen). `oppgitt` er lengden
 * kilden oppgir, `tur_retur` at den gjelder fram og tilbake. `kryss` gjør et adressenavn (en vei) om til
 * punktet der veien møter en annen vei, `vis` er navnet appen viser for punktet. `via` er et punkt
 * [lng, lat] turen skal innom uten å vises som sted; `rett` gjør etappen fram til punktet til en rett
 * strek (der eieren har vist traseen og kartet ikke har sti). `punkt` [lng, lat] er et navngitt sted som ikke
 * står i SSR, lest av Kartverkets kart. `beholdLinje: true`
 * lar linja i turforslag.json stå (den regnes ikke på nytt).
 */
export const TURFORSLAG = [
	{
		id: "martasetra-fra-vea",
		navn: "Martasetrå fra Vea",
		kilde: "dnt",
		beskrivelse: "Fra hovedveien (Vestre Karmøyveg) ved Vea på grusvei og sti sørover mellom Aureivatnet og Søre Brekkevatnet til Martasetrå. DNT oppgir 6,1 km regnet fra Vea.",
		// DNTs 6,1 km er regnet fra garden Vea; turen starter nå ved hovedveien, så lengden regnes på nytt (eieren 2026-12-21)
		oppgitt: null,
		// Rett sør på stien uten avstikkere ned til vannkantene (eierens grønne strek, 2026-12-21)
		steder: [VEA_HOVEDVEI, { navn: "Martasetrå" }],
	},
	{
		id: "dalsvatnet-fra-burmavegen",
		navn: "Dalsvatnet fra Burmavegen",
		kilde: "dnt",
		beskrivelse: "Stien sør for Stiklevatnet, forbi et lite vann og over gjerdet med gjerdeklyver, fram til Dalsvatnet.",
		oppgitt: { km: 1.1, tur_retur: false },
		steder: [{ navn: "Burmavegen", type: "Adressenavn" }, { navn: "Dalsvatnet", vann: true }],
	},
	{
		id: "dueglap-fra-langaker",
		navn: "Dueglåp fra Langåker",
		kilde: "eieren",
		beskrivelse: "Turmål med jettegryter og huler, gått som rundtur fra hovedveien (Vestre Karmøyveg) ved Langåker om Taravika.",
		oppgitt: null,
		// Kartet har ingen sti langs sjøen mellom Taravika og Dueglåp, så linja fra 2026-12-21 beholdes i stedet for en omvei på vei
		beholdLinje: true,
		// Langåker er en gard, ikke et startpunkt: turen starter der Taravikvegen går fra hovedveien (eieren 2026-12-21)
		steder: [LANGÅKER_HOVEDVEI, { navn: "Taravika", nær: [59.2167, 5.181], påLand: true }, { navn: "Dueglåp", påLand: true }, LANGÅKER_HOVEDVEI],
	},
	{
		id: "sore-salefjell-fra-sorstokke",
		navn: "Søre Sålefjell fra Sørstokke",
		kilde: "eieren",
		beskrivelse: "Populær topp, 132 moh.",
		oppgitt: { km: 6.3, tur_retur: true },
		steder: [{ navn: "Sørstokke", type: "Gard" }, { navn: "Søre Sålefjell" }],
	},
	{
		id: "syreneset-fra-syre",
		navn: "Syreneset fort fra Syre",
		kilde: "eieren",
		beskrivelse: "Fra fylkesveien ved Syre langs Kråkebergvegen og på sti vestover til Syreneset fort. Fortet står ikke som eget navn i Kartverkets stedsnavn, så målet er neset.",
		oppgitt: null,
		// Start der Kråkebergvegen tar av fra Røyrvikvegen (fv. 4844); fortet selv finnes ikke i SSR (eieren 2026-12-21)
		steder: [
			{ navn: "Røyrvikvegen", type: "Adressenavn", kryss: "Kråkebergvegen", vis: "Røyrvikvegen ved Syre" },
			// Kråkebergvegen til Syre og stien vestover derfra, ikke over jordene
			{ via: [5.21081, 59.15083] },
			{ navn: "Syreneset", påLand: true },
		],
	},
	{
		id: "akrasanden-stavasanden",
		navn: "Kyststi Åkrasanden–Stavasanden",
		kilde: "eieren",
		beskrivelse: "Strandvandring med frisk sjøluft langs vestkysten. Siste stykke går rett over sanddynene ned til Stavasanden.",
		oppgitt: null,
		// Eieren tegnet traseen (2026-12-21): fra Boden på stien rett sør til Stavavegen, og fra hjørnet ved
		// Stavavegen rett over dynene, ikke ned til veien og opp igjen. Punktene er lest av eierens skisser over flyfoto.
		steder: [
			{ navn: "Åkrasanden", type: "Strand" },
			// Den stiplede stien langs stranda, ikke Vestre Karmøyveg
			{ via: [5.19453, 59.25113] },
			{ via: [5.19547, 59.25016] },
			{ via: [5.19657, 59.24861] },
			{ via: [5.19618, 59.2468] },
			{ via: [5.19382, 59.2453] },
			{ via: [5.1915, 59.244] },
			{ via: [5.19225, 59.24262] },
			// Fra Boden rett sør på stien langs jordene til Stavavegen, ikke om Søre Liknesveg (eierens grønne strek)
			{ via: [5.18849, 59.23702] },
			{ via: [5.18858, 59.23351] },
			{ via: [5.18538, 59.232] },
			{ via: [5.18407, 59.23198], rett: true },
			{ navn: "Stavasanden", type: "Strand", rett: true },
		],
	},
	{
		id: "karmoymarsjen",
		navn: "Karmøymarsjen",
		kilde: "utnoSkudenes",
		beskrivelse:
			"Turmarsjen til Skudenes Fjellag på langs av Sør-Karmøy, merket med rød K. Fra Karmøyhallen gjennom lysløypa ved Liarlund, vest for Melstokkevatnet og over Søre Sålefjell. Til høyre på Burmavegen, så grusveien sørover mellom Holmavatna og sti forbi Mjåvatnet til Røyningsbu og vest for Ilsvatnet til idrettsanlegget i Skudeneshavn. Appen har ikke funnet et offisielt løypekart: følg merkingen der den avviker fra linja.",
		// Haugesunds Avis 2017: «20 kilometer lange Karmøymarsjen»
		oppgitt: { km: 20, tur_retur: false },
		// Rekkefølgen er satt sammen av UT.no (114604 nord, 115458 sør: «K-er», vest for Ilsvatnet) og Haugesunds Avis
		// (2015: K-stien, merket på begge sider av Melstokkevatnet). Marsjen går på vestsiden (eieren 2026-12-26);
		// UT.no beskriver østsiden. `via` ligger på de stiplede stiene og veiene i Kartverkets kart,
		// så linja følger dem (eieren 2026-12-26: «festes til de stiplede stiene i kartet»).
		steder: [
			{ navn: "Karmøyhallen", punkt: [5.28755, 59.28007] },
			{ via: [5.28957, 59.27094] },
			{ via: [5.28493, 59.26309] },
			{ via: [5.29289, 59.26092] },
			{ via: [5.2953, 59.25476] },
			{ via: [5.29197, 59.25434] },
			{ via: [5.28928, 59.25309] },
			{ via: [5.28947, 59.2515] },
			{ via: [5.28795, 59.24963] },
			{ via: [5.28792, 59.24804] },
			{ via: [5.28874, 59.24673] },
			{ via: [5.29283, 59.24667] },
			{ via: [5.29652, 59.24526] },
			{ via: [5.29148, 59.24234] },
			{ navn: "Søre Sålefjell" },
			{ via: [5.27602, 59.23523] },
			{ via: [5.27435, 59.23238] },
			{ via: [5.26407, 59.22974] },
			{ via: [5.26388, 59.22133] },
			{ via: [5.26826, 59.21756] },
			{ via: [5.26176, 59.21245] },
			{ navn: "Burmavegen", punkt: [5.26107, 59.21038] },
			{ via: [5.25077, 59.21271] },
			{ via: [5.24594, 59.20885] },
			{ via: [5.23963, 59.20284] },
			{ via: [5.24217, 59.20184] },
			{ via: [5.23963, 59.195] },
			{ via: [5.23805, 59.19179] },
			{ via: [5.24285, 59.18597] },
			{ via: [5.24897, 59.18341] },
			{ navn: "Røyningsbu", type: "Turisthytte" },
			{ via: [5.24103, 59.18219] },
			{ via: [5.24141, 59.17794] },
			{ via: [5.24678, 59.16883] },
			{ via: [5.24648, 59.1625] },
			{ via: [5.25114, 59.15962] },
			{ via: [5.25498, 59.15738] },
			{ navn: "Skudehallen", punkt: [5.25314, 59.15469] },
		],
	},
];

// ---------- Krabbe og hummer: lokale tips ----------

/**
 * Områder fra lokalkjente, i tillegg til Fiskeridirektoratets (scripts/hent-skalldyr.mjs). Vises i lilla og merket
 * «Lokalt tips». Omrisset er [[lat, lng], …], tegnet av appen for hånd langs kysten og grovt.
 *
 * Eieren 2026-12-23: krabbefisket er trygt i Karmsundet fra Kopervik og sørover, og veldig bra sør til
 * Skudeneshavn. Mattilsynet fraråder krabbe nord for linja Nordstokke–Krokaneset, om lag 2 km sør for
 * Kopervik, så området starter først sør for den. Flytt det ikke nordover uten at Mattilsynet har endret rådet.
 */
export const SKALLDYR_TIPS = [
	{
		id: "tips-karmsundet-sor",
		navn: "Karmsundet sør, ned til Skudeneshavn",
		arter: ["Krabbe"],
		tekst: "Bra krabbefiske langs land, og veldig bra sørover mot Skudeneshavn.",
		dato: "2026-12-23",
		omriss: [
			[59.2648, 5.3263], [59.2546, 5.3263], [59.2441, 5.3256], [59.2318, 5.3236], [59.2195, 5.3232], [59.2072, 5.3188],
			[59.1984, 5.316], [59.1879, 5.3126], [59.1773, 5.3126], [59.165, 5.3105], [59.1601, 5.3033], [59.1518, 5.2975],
			[59.1413, 5.2978], [59.14, 5.2885], [59.1418, 5.2755], [59.1425, 5.2662], [59.1377, 5.2652], [59.1351, 5.2755],
			[59.1346, 5.3006], [59.1413, 5.3098], [59.1501, 5.3112], [59.1615, 5.3229], [59.1756, 5.3253], [59.1861, 5.3263],
			[59.1967, 5.3297], [59.2063, 5.3332], [59.2187, 5.3376], [59.2318, 5.339], [59.2441, 5.3397], [59.2546, 5.3404],
			[59.2648, 5.3404], [59.2648, 5.3263],
		],
	},
];
