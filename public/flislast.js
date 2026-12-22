// Kartbilder langs veien til «Fly veien» i 3D, hentet før kameraet kommer dit.
// Kartet (MapLibre) ber om et kartbilde først når det skal vises, så i fart kommer det alltid litt
// for sent: bakken er uklar, eller tom («grå ruter underveis», eieren 2026-12-21). Kameraet trenger
// bare noen få bilder i sekundet, så her regnes det ut hvilke det blir langs hele veien, og de hentes
// i god tid og holdes i minnet til kartet ber om dem. Ingenting lagres på enheten (Esris vilkår).

// ---------- Flisregning ----------
const JORDA_OMKRETS_M = 40075016.686;
const MAKS_BREDDE = 85.0511;
const GRADER = Math.PI / 180;

/** Flisa (heltall x, y) som inneholder punktet på flisnivå `z` (vanlig XYZ-oppdeling). */
export function flisFor(lng, lat, z) {
	const n = 2 ** z;
	const bredde = Math.max(-MAKS_BREDDE, Math.min(MAKS_BREDDE, lat)) * GRADER;
	const x = Math.floor(((lng + 180) / 360) * n);
	const y = Math.floor(((1 - Math.log(Math.tan(bredde) + 1 / Math.cos(bredde)) / Math.PI) / 2) * n);
	return { x: Math.max(0, Math.min(n - 1, x)), y: Math.max(0, Math.min(n - 1, y)) };
}

/**
 * Sonene for en skjerm med forholdet `bredde / høyde`: jo bredere skjerm, jo mer av bakken synes til
 * sidene. Hver sone i `soner` har `side0` og `sideBred` (meter per bredde/høyde); ut kommer `side`.
 */
export function sonerFor(soner, forhold) {
	return soner.map(({ z, fra, til, side0, sideBred }) => ({ z, fra, til, side: side0 + sideBred * forhold }));
}

/**
 * Sonene når kameraet er `nivåer` hele zoomnivåer nærmere: kartet bruker da flisnivåer som er så
 * mange nivåer finere (men aldri finere enn `maksZ`, det fineste kilden har), og ser en tilsvarende
 * mindre del av bakken, så alle avstandene halveres for hvert nivå.
 */
export function sonerNær(soner, nivåer, maksZ) {
	const skala = 2 ** -nivåer;
	return soner.map(({ z, fra, til, side0, sideBred }) => ({ z: Math.min(z + nivåer, maksZ), fra: fra * skala, til: til * skala, side0: side0 * skala, sideBred: sideBred * skala }));
}

/**
 * Flisene kartet trenger langs `punkter` ([lng, lat], jevnt fordelt) når kameraet ser i retning
 * `kurs[i]` (grader) ved punkt i, i den rekkefølgen kameraet kommer til dem. Hver sone er et
 * rektangel i kameraets retning: flisnivå `z` trengs fra `fra` til `til` meter foran punktet
 * (negativt er bak, mot kameraet) og `side` meter til hver side. De fineste nivåene ligger nær
 * kameraet, de grovere mot horisonten. Hver flis kommer én gang, merket med `steg`: nummeret til det
 * første punktet som trenger den; innen samme steg kommer de groveste først. Med `fraSteg` regnes
 * bare flisene fra og med det punktet: da begynner kameraet der («Fortsett»), og flisene for veien
 * bak det skal ikke hentes.
 */
export function fliserLangs(punkter, kurs, soner, fraSteg = 0) {
	const sett = new Set();
	const ut = [];
	const sortert = [...soner].sort((a, b) => a.z - b.z);
	const mPerGradLat = JORDA_OMKRETS_M / 360;
	for (let steg = Math.max(0, fraSteg); steg < punkter.length; steg++) {
		const [lng, lat] = punkter[steg];
		const mPerGradLng = mPerGradLat * Math.cos(lat * GRADER);
		const [sin, cos] = [Math.sin(kurs[steg] * GRADER), Math.cos(kurs[steg] * GRADER)];
		for (const { z, fra, til, side } of sortert) {
			// Prøvepunkter tettere enn en halv flis, så ingen flis i rektangelet hoppes over
			const rute = (JORDA_OMKRETS_M * Math.cos(lat * GRADER)) / 2 ** z / 2;
			for (let f = fra; f < til + rute; f += rute) {
				for (let t = -side; t < side + rute; t += rute) {
					const [ff, tt] = [Math.min(f, til), Math.min(t, side)];
					const øst = ff * sin + tt * cos;
					const nord = ff * cos - tt * sin;
					const { x, y } = flisFor(lng + øst / mPerGradLng, lat + nord / mPerGradLat, z);
					const nøkkel = `${z}/${x}/${y}`;
					if (sett.has(nøkkel)) continue;
					sett.add(nøkkel);
					ut.push({ z, x, y, steg });
				}
			}
		}
	}
	return ut;
}

// ---------- Minne ----------
/**
 * Et lite minne for fliser: `hent(z, x, y)` gir løftet for flisa og henter den med `last(z, x, y)`
 * bare første gang. Kartet og forhåndshentingen spør det samme minnet, så en flis som er hentet på
 * forhånd, er klar med en gang kartet ber om den. De eldste glemmes når det er flere enn `maks`,
 * og en flis som feilet, hentes på nytt neste gang.
 */
export function lagFlisminne(last, maks) {
	const fliser = new Map();
	return {
		hent(z, x, y) {
			const nøkkel = `${z}/${x}/${y}`;
			let flis = fliser.get(nøkkel);
			if (flis) {
				// Sist brukt bakerst, så den ikke glemmes først
				fliser.delete(nøkkel);
				fliser.set(nøkkel, flis);
				return flis;
			}
			flis = Promise.resolve().then(() => last(z, x, y));
			flis.catch(() => fliser.delete(nøkkel));
			fliser.set(nøkkel, flis);
			if (fliser.size > maks) fliser.delete(fliser.keys().next().value);
			return flis;
		},
	};
}

// ---------- Henting ----------
/**
 * Henter flisene fra `fliserLangs` i rekkefølge med `hent(flis)` (gir et løfte), høyst `samtidige`
 * om gangen, og aldri lenger fram enn steget satt med `fram(steg, ved)`. Da brukes ikke nett på
 * stykker kameraet kanskje aldri kommer til. Høyst `maksForan` fliser hentes foran steget kameraet
 * er ved, så minnet (lagFlisminne) rekker å holde på dem til kartet ber om dem: på bred skjerm og i
 * høy fart ble de ellers glemt før kameraet kom fram og hentet på nytt. Feil hoppes over; kartet
 * henter flisa selv og melder fra.
 */
export function lagFlisKø(fliser, hent, samtidige, maksForan = Infinity) {
	let neste = 0;
	let grense = -1;
	/** Så mange av flisene (fra starten av lista) hører til steg kameraet alt har kommet til. */
	let passert = 0;
	let stoppet = false;
	/** Flisene som hentes nå, så `klarTil` vet hvor langt alt er ferdig. */
	const igang = new Set();
	const pump = () => {
		while (!stoppet && igang.size < samtidige && neste < fliser.length && fliser[neste].steg <= grense && neste - passert < maksForan) {
			const flis = fliser[neste++];
			igang.add(flis);
			Promise.resolve()
				.then(() => hent(flis))
				.catch(() => {})
				.finally(() => {
					igang.delete(flis);
					pump();
				});
		}
	};
	return {
		/** Tillater henting av flisene fram til og med `steg`; kameraet er kommet til steget `ved`. */
		fram(steg, ved = -Infinity) {
			grense = Math.max(grense, steg);
			while (passert < fliser.length && fliser[passert].steg <= ved) passert++;
			pump();
		},
		/** Flisene for alle steg til og med dette er ferdig hentet (eller har feilet). */
		klarTil() {
			let første = neste < fliser.length ? fliser[neste].steg : Infinity;
			for (const flis of igang) første = Math.min(første, flis.steg);
			return første - 1;
		},
		stopp() {
			stoppet = true;
		},
	};
}

/**
 * Farten (0–1 av full fart) når kartbildene er hentet `buffer` steg foran kameraet og `ønsket` steg
 * er nok for full fart. Går nettet tregt, sakker kameraet i stedet for å fly over tomme ruter, men
 * aldri saktere enn `minst`, så turen ikke stopper helt.
 */
export function fartFor(buffer, ønsket, minst) {
	return Math.max(minst, Math.min(1, buffer / ønsket));
}
