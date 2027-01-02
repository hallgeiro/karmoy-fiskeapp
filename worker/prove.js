/**
 * «Ting å prøve» på eierens side (godkjenn.html, eieren 2027-01-02, samme liste som i Filmtip og Samler).
 * Nyheter eieren ikke har bekreftet, med «Virker» og «Feil». Lista står fast her; bare svarene lagres
 * (tabellen prove_svar, endring 4 i skjema.js). Ny ting: legg en linje ØVERST med en ny, fast id.
 * Endre ikke id-en på en ting som står her, ellers mister den svaret sitt.
 */
export const TING_Å_PRØVE = [
	{ id: "v823", dato: "2026-12-31", tittel: "Fangstregler ved fiskene på sjøfiskeplassene", prove: "Åpne en sjøfiskeplass med torsk eller lyr på telefonen. Minstemålet skal stå under fisken, og resten av reglene under fiskene. Ved sei og makrell skal det ikke stå noe." },
	{ id: "v818", dato: "2026-12-31", tittel: "Uskarpe ruter i flyfotokartet", prove: "Slå på flyfoto på Macen. Zoom raskt inn, ut og inn igjen på samme sted. Ingen ruter skal bli stående uskarpe." },
	{ id: "v813", dato: "2026-12-31", tittel: "Snittvekt i vannene", prove: "Åpne et vann der du har logget en veid fisk. Snittvekten skal stå i infoboksen. Del en ny, veid fangst og se at den kommer med." },
	{ id: "v805", dato: "2026-12-29", tittel: "Jevnere kart og 3D på iPad", prove: "Åpne Karmøymarsjen i 3D på iPad og fly turen. Den skal gå jevnt, uten hakk, også når det regner i appen." },
	{ id: "v794", dato: "2026-12-28", tittel: "Turene nærmest deg øverst i turlista", prove: "Åpne turlista på telefonen og si ja til posisjon. Turene med start nærmest deg skal stå øverst. Følg med på hvor lenge du venter på GPS." },
	{ id: "v787", dato: "2026-12-28", tittel: "Mer realistiske måker", prove: "Se på måkene i kartet på telefonen. Vingeslagene skal være myke, og størrelsen skal følge zoomen." },
	{ id: "v783", dato: "2026-12-28", tittel: "Vakene holder seg i vannet", prove: "Zoom inn på små vann i flyfoto og i 3D. Ringene skal ikke gå inn på land." },
	{ id: "v779", dato: "2026-12-28", tittel: "Tegnefilmene av fiskene", prove: "Trykk på noen fisker i et vann på iPhone. Fisken skal svømme rundt, ikke snurre, og filmen skal kunne ses igjen med et trykk." },
	{ id: "v776", dato: "2026-12-28", tittel: "Sjøfiskene like høyt som ved vannene", prove: "Åpne en sjøfiskeplass på telefonen. Fiskene skal stå omtrent like høyt som i et ferskvann, og filmen skal starte når fisken er synlig." },
	{ id: "v763", dato: "2026-12-28", tittel: "Tilbake fra en tur til turlista", prove: "Åpne en tur, gå til 3D og trykk tilbake. Du skal komme til turlista. Ingen turer skal hete «Punkt → Punkt»." },
	{ id: "v757", dato: "2026-12-26", tittel: "Hele turen fyller skjermen", prove: "Åpne Karmøymarsjen på telefonen. Hele turen skal vises uten at kartet zoomer unødig langt ut." },
	{ id: "v745", dato: "2026-12-26", tittel: "Stier oppå flyfotoet", prove: "Slå på flyfoto og laget med stier. De stiplede stiene skal vises, også i 3D." },
	{ id: "v744", dato: "2026-12-26", tittel: "Veien til vannet følger stiene", prove: "Velg et vann som ligger et stykke fra veien, og trykk «Vis veien hit». Gåstykket skal følge stiene." },
	{ id: "v742", dato: "2026-12-24", tittel: "Sjøfiskeplasser langs turen i 3D", prove: "Fly turen mellom Åkrehamn og Stavasanden i 3D. Sjøfiskeplassene langs turen skal dukke opp." },
];

const MAKS_MERKNAD = 1000;

/** Lista med svarene, i samme rekkefølge som over. */
export async function hentTing(db) {
	const { results } = await db.prepare("SELECT id, svar, merknad FROM prove_svar").all();
	const svar = new Map(results.map((r) => [r.id, r]));
	return TING_Å_PRØVE.map((t) => ({ ...t, svar: svar.get(t.id)?.svar ?? null, merknad: svar.get(t.id)?.merknad ?? "" }));
}

/**
 * Lagrer svaret på én ting. `svar` er 'virker', 'feil' (med merknad) eller null, som tar svaret bort.
 * @returns {Promise<string | null>} feilmelding, eller null når det er lagret
 */
export async function lagreSvar(db, k, nå) {
	if (!TING_Å_PRØVE.some((t) => t.id === k?.id)) return "Ukjent ting.";
	if (k.svar === null) {
		await db.prepare("DELETE FROM prove_svar WHERE id = ?").bind(k.id).run();
		return null;
	}
	if (k.svar !== "virker" && k.svar !== "feil") return "Svaret må være «virker» eller «feil».";
	const merknad = k.svar === "feil" ? String(k.merknad ?? "").trim().slice(0, MAKS_MERKNAD) : "";
	await db
		.prepare("INSERT INTO prove_svar (id, svar, merknad, svart) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET svar = excluded.svar, merknad = excluded.merknad, svart = excluded.svart")
		.bind(k.id, k.svar, merknad, nå.toISOString())
		.run();
	return null;
}
