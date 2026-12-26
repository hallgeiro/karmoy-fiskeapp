/**
 * Regner et turforslag langs stiene slik de er tegnet i Kartverkets kart (eieren 2026-12-26: «de skal festes til
 * de stiplede stiene i kartet»). gangvei.js i appen må være rask og regner lange etapper på et grovt zoomnivå,
 * der de stiplede stiene nesten ikke synes; turforslagene regnes på forhånd og kan bruke mer tid:
 *
 * 1. Beste vei på zoom 15: sti er billigst, vei litt dyrere og terreng mye dyrere. Vann er stengt.
 * 2. Samme strekning på nytt på zoom 16, i en smal korridor langs linja fra 1, så linja ligger midt på stien.
 *
 * Kjøres i nettleseren gjennom `side.evaluate(stirute, …)`, så funksjonen må være selvstendig.
 */

/**
 * @param {{ punkter: { lng: number, lat: number, vann?: boolean, rett?: boolean }[] }} valg punktene turen går
 * innom, i rekkefølge. `vann`: til vannkanten, ikke midt i vannet. `rett`: rett strek fram til punktet
 * @returns {Promise<{ linje: [number, number][], km: number }>}
 */
export async function stirute({ punkter }) {
	const { erVannPiksel, hentKartPiksler } = await import("/vannkart.js");
	const { forenkle, gangveiMellom } = await import("/gangvei.js");
	const { stikartFlis } = await import("/turer.js");
	const FLIS_PX = 256;
	const JORD_OMKRETS_M = 40075016.686;
	const GROV = { zoom: 15, kommuneTillegg: 1 };
	/** Kommunens turkart ligger noen meter ved siden av stiene i Kartverkets: brukes bare der de mangler. */
	const FIN = { zoom: 16, kommuneTillegg: 5 };
	/** Så langt utenom start og mål kan den grove veien gå (meter). */
	const KANT_M = 900;
	/** Så langt fra den grove linja kan den fine ligge (piksler på zoom 16, ca. 1,2 m). */
	const KORRIDOR_PX = 25;
	/** Avstand til sti og vei regnes ikke lenger ut enn dette (piksler); gir kostnaden i terrenget. */
	const MAKS_AVSTAND_PX = 10;
	/** Tillegg for vei, så turen velger stien når begge går samme vei. */
	const VEI_TILLEGG = 0.6;
	/** Over vann (bro, demning) bare når stien eller veien er så nær (piksler). */
	const OVER_VANN_PX = 2;
	/** Start og mål kan ligge i strandkanten: vannet så nær dem (piksler) er ikke stengt. */
	const ENDE_PX = 12;
	/** Kommunens turkart: mer dekning enn dette er sti. */
	const KOMMUNE_ALFA_MIN = 40;
	const FORENKLE_PX = 1;

	/** Rød stiplet sti. Videre enn erStiPiksel i gangvei.js: prikkene er små og halvt gjennomsiktige i kanten. */
	const erSti = (r, g, b) => r >= 150 && r - g >= 80 && r - b >= 80;
	/** Grå vei, også lys grå turvei og stiplet traktorvei. */
	const erVei = (r, g, b) => Math.abs(r - g) < 12 && Math.abs(g - b) < 12 && r >= 90 && r <= 200;

	const verden = (z) => 2 ** z * FLIS_PX;
	const px = ([lng, lat], z) => {
		const s = Math.sin((lat * Math.PI) / 180);
		return { x: ((lng + 180) / 360) * verden(z), y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * verden(z) };
	};
	const grad = ({ x, y }, z) => [(x / verden(z)) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / verden(z)))) * 180) / Math.PI];
	const mPerPx = (z, lat) => (JORD_OMKRETS_M * Math.cos((lat * Math.PI) / 180)) / verden(z);

	/** Avstanden (piksler) til nærmeste piksel i masken, avkortet til MAKS_AVSTAND_PX (to feiinger). */
	const avstandTil = (maske, b, h) => {
		const d = new Float32Array(b * h).fill(MAKS_AVSTAND_PX);
		for (let p = 0; p < d.length; p++) if (maske[p]) d[p] = 0;
		const fei = (p, naboer) => {
			for (const [q, w] of naboer) if (d[p + q] + w < d[p]) d[p] = d[p + q] + w;
		};
		const ned = [[-1, 1], [-b, 1], [-b - 1, Math.SQRT2], [-b + 1, Math.SQRT2]];
		const opp = ned.map(([q, w]) => [-q, w]);
		for (let y = 1; y < h - 1; y++) for (let x = 1; x < b - 1; x++) fei(y * b + x, ned);
		for (let y = h - 2; y > 0; y--) for (let x = b - 2; x > 0; x--) fei(y * b + x, opp);
		return d;
	};

	/** Den billigste veien mellom to punkter [lng, lat]. Med `langs` (en linje) bare i en smal korridor rundt den. */
	const billigst = async (fra, til, { zoom, kommuneTillegg }, langs = null) => {
		const alle = [fra, til, ...(langs ?? [])].map((p) => px(p, zoom));
		const kant = langs ? KORRIDOR_PX + 2 : KANT_M / mPerPx(zoom, fra[1]);
		const [x0, x1] = [Math.min(...alle.map((p) => p.x)) - kant, Math.max(...alle.map((p) => p.x)) + kant].map((v) => Math.floor(v / FLIS_PX));
		const [y0, y1] = [Math.min(...alle.map((p) => p.y)) - kant, Math.max(...alle.map((p) => p.y)) + kant].map((v) => Math.floor(v / FLIS_PX));
		const b = (x1 - x0 + 1) * FLIS_PX;
		const h = (y1 - y0 + 1) * FLIS_PX;
		const [sti, vei, kommune, vann] = Array.from({ length: 4 }, () => new Uint8Array(b * h));
		const ruter = [];
		for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) ruter.push([tx, ty]);
		await Promise.all(
			ruter.map(async ([tx, ty]) => {
				const [d, k] = await Promise.all([hentKartPiksler(zoom, tx, ty), stikartFlis ? hentKartPiksler(zoom, tx, ty, stikartFlis) : null]);
				if (!d) throw new Error(`Mangler kartrute ${zoom}/${tx}/${ty}`);
				for (let p = 0; p < FLIS_PX * FLIS_PX; p++) {
					const q = ((ty - y0) * FLIS_PX + Math.floor(p / FLIS_PX)) * b + (tx - x0) * FLIS_PX + (p % FLIS_PX);
					const farge = [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]];
					if (erSti(...farge)) sti[q] = 1;
					else if (erVei(...farge)) vei[q] = 1;
					else if (erVannPiksel(...farge, false)) vann[q] = 1;
					if (k && k[p * 4 + 3] > KOMMUNE_ALFA_MIN) kommune[q] = 1;
				}
			}),
		);
		const [dSti, dVei, dKommune] = [sti, vei, kommune].map((m) => avstandTil(m, b, h));
		const lokal = (p) => ({ x: Math.round(p.x - x0 * FLIS_PX), y: Math.round(p.y - y0 * FLIS_PX) });
		const [A, B] = alle.slice(0, 2).map(lokal);

		let åpen = null;
		if (langs) {
			åpen = new Uint8Array(b * h);
			const spor = [A, ...alle.slice(2).map(lokal), B];
			for (let i = 1; i < spor.length; i++) {
				const n = Math.max(1, Math.ceil(Math.hypot(spor[i].x - spor[i - 1].x, spor[i].y - spor[i - 1].y) / 8));
				for (let t = 0; t <= n; t++) {
					const cx = Math.round(spor[i - 1].x + ((spor[i].x - spor[i - 1].x) * t) / n);
					const cy = Math.round(spor[i - 1].y + ((spor[i].y - spor[i - 1].y) * t) / n);
					for (let dy = -KORRIDOR_PX; dy <= KORRIDOR_PX; dy++) {
						for (let dx = -KORRIDOR_PX; dx <= KORRIDOR_PX; dx++) if (dx * dx + dy * dy <= KORRIDOR_PX ** 2) åpen[(cy + dy) * b + cx + dx] = 1;
					}
				}
			}
		}

		// Dijkstra med bøtter (kostnaden avrundes til tideler)
		const kost = new Float64Array(b * h).fill(Infinity);
		const forrige = new Int32Array(b * h).fill(-1);
		const ferdig = new Uint8Array(b * h);
		const bøtter = [];
		const legg = (p, k) => (bøtter[Math.floor(k * 10)] ??= []).push(p);
		const [start, slutt] = [A.y * b + A.x, B.y * b + B.x];
		const naboer = [[-1, 1], [1, 1], [-b, 1], [b, 1], [-b - 1, Math.SQRT2], [-b + 1, Math.SQRT2], [b - 1, Math.SQRT2], [b + 1, Math.SQRT2]];
		const vedEnde = (p) => [A, B].some((e) => Math.hypot((p % b) - e.x, Math.floor(p / b) - e.y) <= ENDE_PX);
		const iKanten = (p) => p < b || p >= b * (h - 1) || p % b === 0 || p % b === b - 1;
		kost[start] = 0;
		legg(start, 0);
		for (let i = 0; i < bøtter.length && !ferdig[slutt]; i++) {
			for (const p of bøtter[i] ?? []) {
				if (ferdig[p]) continue;
				ferdig[p] = 1;
				if (iKanten(p)) continue;
				for (const [dq, w] of naboer) {
					const q = p + dq;
					if (ferdig[q] || (åpen && !åpen[q])) continue;
					const påSti = Math.min(dSti[q], VEI_TILLEGG + dVei[q], kommuneTillegg + dKommune[q]);
					if (vann[q] && Math.min(dSti[q], dVei[q], dKommune[q]) > OVER_VANN_PX && !vedEnde(q)) continue;
					const k = kost[p] + w * (1 + påSti);
					if (k < kost[q]) {
						kost[q] = k;
						forrige[q] = p;
						legg(q, k);
					}
				}
			}
			bøtter[i] = null;
		}
		if (!ferdig[slutt]) return null;
		const ut = [];
		for (let p = slutt; p >= 0; p = forrige[p]) ut.push({ x: (p % b) + x0 * FLIS_PX, y: Math.floor(p / b) + y0 * FLIS_PX });
		return forenkle(ut.reverse(), FORENKLE_PX).map((p) => grad(p, zoom));
	};

	// Et punkt i et vann flyttes til vannkanten, dit appens gangvei fra nabopunktet når vannet
	const faste = [];
	for (const [i, p] of punkter.entries()) {
		const nabo = punkter[i - 1] ?? punkter[i + 1];
		const vei = p.vann ? await gangveiMellom([nabo.lng, nabo.lat], [p.lng, p.lat], { tilVann: true }) : null;
		faste.push(vei ? vei.linje.at(-1) : [p.lng, p.lat]);
	}
	const linje = [faste[0]];
	for (let i = 1; i < faste.length; i++) {
		const [fra, til] = [faste[i - 1], faste[i]];
		if (!punkter[i].rett) {
			const grov = await billigst(fra, til, GROV);
			const fin = grov && (await billigst(fra, til, FIN, grov));
			if (!fin) throw new Error(`Fant ingen vei til punkt ${i + 1}`);
			linje.push(...fin.slice(1, -1));
		}
		linje.push(til);
	}
	// Lengden måles på den forenklede linja; trappetrinnene mellom pikslene ville gjort turen for lang
	let piksler = 0;
	linje.map((p) => px(p, FIN.zoom)).forEach((p, i, alle) => (piksler += i ? Math.hypot(p.x - alle[i - 1].x, p.y - alle[i - 1].y) : 0));
	return { linje, km: (piksler * mPerPx(FIN.zoom, faste[0][1])) / 1000 };
}
