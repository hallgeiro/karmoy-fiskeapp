// Vak og ringer i vannet: felles for kartet (app.js, Leaflet) og 3D (3d-ringer.js, MapLibre).
// Et vak er en fisk som bryter vannflaten: et lite plask, og så ringer som brer seg utover, blir
// svakere og dør ut (eieren 2026-12-18; mer realistiske 2026-12-28). Ringene tegnes som bølger på et
// lerret, piksel for piksel: siden av bølgen som vender mot lyset er lys, den andre er mørk, som
// ringene ser ut i et flyfoto. Hvor vaket kan ligge og hvor stort det får bli, står i vaksted.js.
// Ved sjøfiskeplassene er det solglitter og måker i stedet (sjopynt.js).

// ---------- Konstanter ----------
/** Så mange vak kommer når et vann åpnes, og forsinkelsen (s) for hvert av dem. Kartet flyr dit først (0,6 s). */
export const ÅPNE_VENT = [0.7, 1.4, 2.2];
/** Pause i millisekunder mellom vakene så lenge vannet står åpent (eieren 2026-12-18: ujevne mellomrom). */
const VAK_PAUSE_MIN = 3500;
const VAK_PAUSE_MAKS = 11000;
/** Noen ganger vaker fisken igjen like ved kort tid etter, på vei videre: andelen, og pausen (ms). */
const VAK_IGJEN_ANDEL = 0.35;
const VAK_IGJEN_MIN = 1300;
const VAK_IGJEN_MAKS = 2600;
/** Andelen vak med plask; resten er rolige, der fisken bare suger i seg flua. */
const PLASK_ANDEL = 0.6;
/** Hvor lenge et vak står (s), og hvor lenge plasket i starten varer. */
export const VAK_TID = 4.6;
const PLASK_TID = 0.7;
/** Tid (s) mellom ringene, og hvor lenge en ring bruker på å nå ytterkanten. */
const RING_MELLOM = 0.34;
/** Hver ring er svakere enn den foran. */
const RING_AVTAR = 0.8;
/** Så tett (skjermpiksler) kan ringene ligge før de går i ett; et lite vak får færre ringer. */
const RING_AVSTAND_PX = 5;
const RINGER_MIN = 3;
const RINGER_MAKS = 5;
/** Minste og største side på lerretet i piksler; nærmere enn det forstørres det. */
const LERRET_MIN = 16;
const LERRET_MAKS = 192;
/** Fargen på siden mot lyset og siden i skygge (RGB), og hvor sterkt de legges på (0–255). */
const LYS_FARGE = [240, 249, 255];
const SKYGGE_FARGE = [6, 34, 62];
const LYS_STYRKE = 235;
const SKYGGE_STYRKE = 245;
/** Trinn i tabellen over bølgen fra midten og ut. */
const TRINN = 256;

// ---------- Ren logikk (testes i test/ringer.spec.mjs) ----------

/** Hvor mange ringer et vak med radius `radiusPx` på skjermen har. */
export const antallRinger = (radiusPx) => Math.max(RINGER_MIN, Math.min(RINGER_MAKS, Math.round(radiusPx / RING_AVSTAND_PX)));

/**
 * Bølgen `t` sekunder etter at fisken brøt vannflaten, fra midten (0) til ytterkanten (1) i TRINN
 * trinn: `helling` er hvor bratt vannet står (positiv = ytterside), `topp` er høyden. Ringene brer
 * seg utover litt saktere etter hvert og er borte før de når ytterkanten.
 */
export function bølgeProfil(t, ringer) {
	const helling = new Float32Array(TRINN);
	const topp = new Float32Array(TRINN);
	const ringTid = VAK_TID - RING_MELLOM * (ringer - 1);
	const bredde = 0.27 / (ringer + 0.6);
	for (let k = 0; k < ringer; k++) {
		const u = (t - k * RING_MELLOM) / ringTid;
		if (u <= 0 || u >= 1) continue;
		const radius = u * (1.35 - 0.35 * u);
		const styrke = RING_AVTAR ** k * Math.min(1, u * 14) * (1 - u) ** 0.7;
		for (let i = 0; i < TRINN; i++) {
			const d = (i / (TRINN - 1) - radius) / (bredde * (0.45 + 0.55 * u));
			if (Math.abs(d) > 4) continue;
			const g = Math.exp(-d * d / 2);
			helling[i] += styrke * d * g * 1.65; // 1,65 gjør at det bratteste er 1
			topp[i] += styrke * g;
		}
	}
	return { helling, topp };
}

/**
 * Formen på ett vak på et lerret med side `side`: for hver piksel hvor langt ut den ligger (trinn i
 * bølgeProfil, −1 utenfor) og hvor mye den vender mot lyset fra nordvest. Ringene er litt ujevne, for
 * vannet er aldri helt stille; `tilfeldig` gir hvert vak sin egen form.
 */
export function vakForm(side, tilfeldig = Math.random) {
	const trinn = new Int16Array(side * side);
	const lys = new Float32Array(side * side);
	const [f1, f2] = [tilfeldig() * 2 * Math.PI, tilfeldig() * 2 * Math.PI];
	const midt = side / 2;
	for (let y = 0; y < side; y++) {
		for (let x = 0; x < side; x++) {
			const [dx, dy] = [(x + 0.5 - midt) / midt, (y + 0.5 - midt) / midt];
			const r = Math.hypot(dx, dy);
			const v = Math.atan2(dy, dx);
			// Aldri mindre enn r, så ringene aldri går utenfor radien det er sjekket at er vann
			const ujevn = r * (1.05 + 0.03 * Math.sin(2 * v + f1) + 0.02 * Math.sin(3 * v + f2));
			trinn[y * side + x] = ujevn < 1 ? Math.floor(ujevn * TRINN) : -1;
			lys[y * side + x] = -(dx + dy) / ((r || 1) * Math.SQRT2);
		}
	}
	return { trinn, lys };
}

/** Tegn bølgen inn i `ut` (RGBA) med formen fra vakForm. */
export function tegnBølge(ut, { trinn, lys }, { helling, topp }) {
	for (let p = 0; p < trinn.length; p++) {
		const i = trinn[p];
		const verdi = i < 0 ? 0 : helling[i] * lys[p] * 0.85 + topp[i] * 0.22;
		const farge = verdi > 0 ? LYS_FARGE : SKYGGE_FARGE;
		ut[p * 4] = farge[0];
		ut[p * 4 + 1] = farge[1];
		ut[p * 4 + 2] = farge[2];
		ut[p * 4 + 3] = verdi > 0 ? verdi * LYS_STYRKE : -verdi * SKYGGE_STYRKE;
	}
}

// ---------- Hjelpere ----------
/** Pausen før neste vak, og om det er den samme fisken som vaker igjen like ved. */
export function nesteVak() {
	const igjen = Math.random() < VAK_IGJEN_ANDEL;
	const [min, maks] = igjen ? [VAK_IGJEN_MIN, VAK_IGJEN_MAKS] : [VAK_PAUSE_MIN, VAK_PAUSE_MAKS];
	return { igjen, pause: min + Math.random() * (maks - min) };
}

/** Ringene er av for dem som har slått av bevegelse. */
export const ringerAv = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Tegningen ----------

/** Dråpene i plasket: retning, hvor langt de når (andel av radien) og størrelse. */
const lagDråper = () =>
	Array.from({ length: 5 + Math.floor(Math.random() * 4) }, () => ({ vinkel: Math.random() * 2 * Math.PI, langt: 0.14 + Math.random() * 0.24, stor: 0.6 + Math.random() * 0.6 }));

/** Plasket i starten: hvitt skum der fisken brøt flaten, og dråper som spretter ut og lander. */
function tegnPlask(ctx, side, t, dråper) {
	const u = t / PLASK_TID;
	if (u >= 1) return;
	const midt = side / 2;
	const klatt = (x, y, r, styrke) => {
		ctx.fillStyle = `rgba(250, 253, 255, ${styrke})`;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, 2 * Math.PI);
		ctx.fill();
	};
	const ut = 1 - (1 - u) ** 2;
	for (const { vinkel, langt, stor } of dråper) {
		const [cos, sin] = [Math.cos(vinkel), Math.sin(vinkel)];
		klatt(midt + cos * midt * 0.07, midt + sin * midt * 0.07, midt * (0.05 + 0.06 * ut) * stor, 0.75 * (1 - u));
		klatt(midt + cos * midt * langt * ut, midt + sin * midt * langt * ut, Math.max(0.6, midt * 0.032 * stor), 0.95 * (1 - u * u));
	}
}

/** Gjør lerretet klart for ett vak med radius `radius` skjermpiksler; gir funksjonen som tegner det ved tid t (s). */
function klargjørLerret(el, radius) {
	const side = Math.max(LERRET_MIN, Math.min(LERRET_MAKS, Math.ceil(2 * radius * (window.devicePixelRatio || 1))));
	el.width = side;
	el.height = side;
	const ctx = el.getContext("2d");
	const bilde = ctx.createImageData(side, side);
	const form = vakForm(side);
	const ringer = antallRinger(radius);
	const dråper = Math.random() < PLASK_ANDEL ? lagDråper() : [];
	return (t) => {
		tegnBølge(bilde.data, form, bølgeProfil(t, ringer));
		ctx.putImageData(bilde, 0, 0);
		tegnPlask(ctx, side, t, dråper);
	};
}

/**
 * Et vak som et lerret (`el`), klart til å legges i kartet, og `start(radiusPx, ferdig)` som spiller
 * det av etter `vent` sekunder. `radiusPx()` gir radien i skjermpiksler akkurat nå, så vaket ligger
 * fast i vannet når kartet zoomes. `ferdig` kalles når ringene er borte. Tas lerretet ut av siden,
 * stopper tegningen.
 */
export function lagVak(vent = 0) {
	const el = document.createElement("canvas");
	el.className = "vak";
	el.setAttribute("aria-hidden", "true");
	const start = (radiusPx, ferdig) => {
		let førsteBilde = null;
		let tegnVak = null;
		const tegn = (nå) => {
			if (!el.isConnected) return;
			førsteBilde ??= nå;
			const t = (nå - førsteBilde) / 1000 - vent;
			if (t >= VAK_TID) return ferdig();
			requestAnimationFrame(tegn);
			if (t < 0) return;
			const radius = radiusPx();
			el.style.width = `${(2 * radius).toFixed(1)}px`;
			el.style.height = el.style.width;
			// Lerretet lages først når vaket starter, for før det kan kartet være på vei inn mot vannet
			tegnVak ??= klargjørLerret(el, radius);
			tegnVak(t);
		};
		requestAnimationFrame(tegn);
	};
	return { el, start };
}
