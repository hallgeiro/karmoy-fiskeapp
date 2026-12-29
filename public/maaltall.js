// Tallene fra målingen av hakking i 3D (3d-maling.js), uten noe fra siden, så de kan testes.

/** Et bilde som bruker lenger enn dette, ser en som et hakk (tre bilder på en skjerm med 60 i sekundet). */
const HAKK_MS = 50;

/**
 * Tallene for en flytur. `bilder` er { ms, fliser }: tiden siden forrige bilde og hvor mange kartbilder
 * som ble ferdige imens. `hakkMedFlis` og `alleMedFlis` er prosent: er den første mye høyere enn den
 * andre, kommer hakkene sammen med nye kartbilder.
 */
export function bildeTall(bilder) {
	if (!bilder.length) return null;
	const ms = bilder.map((b) => b.ms).sort((a, b) => a - b);
	const andel = (p) => Math.round(ms[Math.min(ms.length - 1, Math.floor(ms.length * p))]);
	const sum = ms.reduce((a, b) => a + b, 0);
	const medFlis = (liste) => (liste.length ? Math.round((100 * liste.filter((b) => b.fliser).length) / liste.length) : 0);
	const hakk = bilder.filter((b) => b.ms > HAKK_MS);
	return {
		perSek: Math.round((1000 * ms.length) / sum),
		p50: andel(0.5),
		p95: andel(0.95),
		lengst: Math.round(ms.at(-1)),
		hakkPerMin: Math.round((60000 * hakk.length) / sum),
		hakkMedFlis: medFlis(hakk),
		alleMedFlis: medFlis(bilder),
	};
}

/** En flytur, laget på måten `navn`, som én linje i teksten brukeren kopierer. */
export function turTekst(navn, tur) {
	if (tur.avbrutt) return `${navn}: siden lastet på nytt underveis`;
	const t = tur.tall;
	return `${navn}: ${t.perSek} bilder/s, midt ${t.p50} ms, 95 % ${t.p95} ms, lengst ${t.lengst} ms, ${t.hakkPerMin} hakk/min (${t.hakkMedFlis} % med nye kartbilder, ellers ${t.alleMedFlis} %), ${tur.fliser} kartbilder, ${tur.mps} m/s`;
}
