// Vannene på Utsira, for scripts/hent-vann.mjs (se feltene i karmoy.mjs).
//
// Appen har ingen kilde for fiskekort eller forbud i ferskvann på Utsira (søkt 2026-12-22), så listene
// er tomme og vannene fra Kartverkets stedsnavnregister får statusen «kontakt grunneier».
//
// Kommunedelplanen for naturmangfold 2025–2033 (utsira.kommune.no, lest 2026-12-22), avsnitt 5.5:
// «Åpent ferskvann er svært begrenset», og de viktigste vannsystemene er «Laugarvatn (oppstemt
// drikkevann), Måkskittmyr og Grønhildermyr (oppspadde torvuttak) samt Veito (åpen grøft)». Planen
// sier ikke noe om fiske, så Laugarvatnet har ikke fått fiskeforbud. Eieren 2026-12-22: marker det som
// drikkevann med oransje farge (statusen «usikkert»).

export const STATUS_KILDE = "Appen har ingen kilde for fiskekort eller forbud på Utsira (desember 2026).";

export const GODKJENTE_VANN = [];

export const FORBUDSVANN = [];

const PLANEN = "Utsira kommune, kommunedelplan for naturmangfold 2025–2033";

export const USIKRE_VANN = [
	{
		navn: "Laugarvatnet",
		punkt: [59.30365, 4.87833],
		merknad: `Laugarvatnet er oppstemt drikkevann (${PLANEN}). Ingen kilde sier om det er lov å fiske her. Spør Utsira kommune før du fisker.`,
	},
];

export const BESKRIVELSER = {
	Måkskitmyra: `Et oppspadd torvuttak (${PLANEN}).`,
};
