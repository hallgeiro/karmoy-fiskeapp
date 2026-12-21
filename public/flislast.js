// Henter kartbilder langs en vei på forhånd, så «Fly veien» i 3D ikke flyr over tomme ruter.
// Kartet (MapLibre) ber først om en flis når den kommer inn i bildet. I fart rekker den ofte ikke å
// komme før kameraet er forbi (eieren 2026-12-21: «grå ruter underveis»). Her hentes de samme
// adressene litt foran kameraet, så nettleseren har dem i hurtigbufferen når kartet ber om dem.
// Ingenting lagres av appen selv: flisene ligger bare i nettleserens vanlige hurtigbuffer.

// ---------- Flisregning ----------
const JORDA_OMKRETS_M = 40075016.686;
const MAKS_BREDDE = 85.0511;

/** Flisa (heltall x, y) som inneholder punktet på flisnivå `z` (vanlig XYZ-oppdeling). */
export function flisFor(lng, lat, z) {
	const n = 2 ** z;
	const bredde = Math.max(-MAKS_BREDDE, Math.min(MAKS_BREDDE, lat)) * (Math.PI / 180);
	const x = Math.floor(((lng + 180) / 360) * n);
	const y = Math.floor(((1 - Math.log(Math.tan(bredde) + 1 / Math.cos(bredde)) / Math.PI) / 2) * n);
	return { x: Math.max(0, Math.min(n - 1, x)), y: Math.max(0, Math.min(n - 1, y)) };
}

/**
 * Flisene kartet trenger langs `punkter` ([lng, lat], jevnt fordelt) når kameraet ser i retning
 * `kurs[i]` (grader) ved punkt i, i den rekkefølgen kameraet kommer til dem. Hver sone er et
 * rektangel i kameraets retning: flisnivå `z` trengs fra `bak` meter bak punktet til `fram` meter
 * foran, og `side` meter til hver side (de fineste nivåene nær kameraet, grovere mot horisonten).
 * Hver flis kommer én gang, merket med `steg`: nummeret til det første punktet som trenger den.
 */
export function fliserLangs(punkter, kurs, soner) {
	const sett = new Set();
	const ut = [];
	const sortert = [...soner].sort((a, b) => a.z - b.z);
	const mPerGradLat = JORDA_OMKRETS_M / 360;
	punkter.forEach(([lng, lat], steg) => {
		const mPerGradLng = mPerGradLat * Math.cos(lat * (Math.PI / 180));
		const vinkel = kurs[steg] * (Math.PI / 180);
		const [sin, cos] = [Math.sin(vinkel), Math.cos(vinkel)];
		for (const { z, bak, fram, side } of sortert) {
			// Prøvepunkter tettere enn en halv flis, så ingen flis i rektangelet hoppes over
			const rute = (JORDA_OMKRETS_M * Math.cos(lat * (Math.PI / 180))) / 2 ** z / 2;
			for (let f = -bak; f <= fram + rute; f += rute) {
				for (let t = -side; t <= side + rute; t += rute) {
					const [ff, tt] = [Math.min(f, fram), Math.min(t, side)];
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
	});
	return ut;
}

// ---------- Henting ----------
/**
 * Henter flisene fra `fliserLangs` i rekkefølge med `hent(flis)` (gir et løfte), høyst `samtidige`
 * om gangen, og aldri lenger fram enn steget satt med `fram(steg)`. Da brukes ikke nett på stykker
 * kameraet kanskje aldri kommer til. Feil hoppes over; kartet henter flisa selv og melder fra.
 */
export function lagFlisKø(fliser, hent, samtidige) {
	let neste = 0;
	let grense = -1;
	let igang = 0;
	let stoppet = false;
	const pump = () => {
		while (!stoppet && igang < samtidige && neste < fliser.length && fliser[neste].steg <= grense) {
			igang++;
			const flis = fliser[neste++];
			Promise.resolve()
				.then(() => hent(flis))
				.catch(() => {})
				.finally(() => {
					igang--;
					pump();
				});
		}
	};
	return {
		/** Tillater henting av flisene fram til og med `steg`. */
		fram(steg) {
			grense = Math.max(grense, steg);
			pump();
		},
		stopp() {
			stoppet = true;
		},
	};
}
