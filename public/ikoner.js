// Strekikoner for knapper og overskrifter: samme strek som ikonene i bunnmenyen og kartknappene, og
// like på alle telefoner (emoji tegnes ulikt fra telefon til telefon). Merkene i Min logg,
// årsoppsummeringen og varslene om forhold bruker fortsatt emoji som små illustrasjoner.

/** Innholdet i hvert ikon, tegnet i en rute på 24 × 24 med strek i tekstens farge. */
const TEGNING = {
	sted: `<path d="M12 21s-6.5-6.6-6.5-11.3a6.5 6.5 0 0 1 13 0C18.5 14.4 12 21 12 21z"/><circle cx="12" cy="9.7" r="2.3"/>`,
	fisk: `<path d="M3 12c3-5 9-6 13-3l4-3v12l-4-3c-4 3-10 2-13-3z"/><circle cx="8" cy="11" r="0.8" fill="currentColor"/>`,
	barn: `<circle cx="12" cy="7" r="3.2"/><path d="M5.5 20.5c.6-4 3.2-6.3 6.5-6.3s5.9 2.3 6.5 6.3"/>`,
	kort: `<path d="M3.5 8a1.5 1.5 0 0 1 1.5-1.500h14a1.5 1.5 0 0 1 1.5 1.500v2a2 2 0 0 0 0 4v2a1.5 1.5 0 0 1-1.5 1.500H5a1.5 1.5 0 0 1-1.5-1.500v-2a2 2 0 0 0 0-4z"/><path d="M14.5 7v2.500M14.5 12v0.01M14.5 14.500V17"/>`,
	mål: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>`,
	blyant: `<path d="M4 20l1-4.500L16.5 4a2 2 0 0 1 2.8 0l0.7 0.700a2 2 0 0 1 0 2.800L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>`,
	søppel: `<path d="M4.5 7h15M9.5 7V4.500h5V7M6.5 7l0.8 12.500h9.400L17.5 7M10 10.500v6M14 10.500v6"/>`,
	hent: `<path d="M12 16V4.500M7.5 9L12 4.5 16.5 9M4.5 15.500v4h15v-4"/>`,
	telefon: `<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.500h2"/>`,
	lås: `<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>`,
	liste: `<path d="M9 6.500h10.500M9 12h10.500M9 17.500h10.5"/><path d="M4.5 6.500h0.01M4.5 12h0.01M4.5 17.500h0.01" stroke-width="3"/>`,
	bølge: `<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>`,
	tre: `<path d="M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5"/>`,
	hus: `<path d="M4 11l8-7 8 7M6.5 9.500V20h11V9.500M10 20v-5.500h4V20"/>`,
	del: `<circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="M8.7 10.800l6.6-3.600M8.7 13.200l6.6 3.6"/>`,
	varsel: `<path d="M12 4l9 15.500H3z"/><path d="M12 10v4.500M12 17v0.01"/>`,
	kalender: `<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.500v4M15.5 3.500v4"/>`,
	stang: `<path d="M4 20L18 4M18 4c2.5 2 2.5 6 0 9v3.500a2 2 0 0 1-4 0"/>`,
};

/**
 * Et strekikon som SVG, til å sette inn foran tekst i en knapp eller overskrift. Ikonet er pynt:
 * teksten ved siden av sier det samme, så det skjules for skjermlesere.
 * @param {keyof typeof TEGNING} navn hvilket ikon
 * @param {number} [størrelse] sidekant i piksler
 */
export function ikon(navn, størrelse = 18) {
	return `<svg class="ikon" viewBox="0 0 24 24" width="${størrelse}" height="${størrelse}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TEGNING[navn]}</svg>`;
}
