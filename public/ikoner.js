// Strekikoner for knapper og overskrifter: samme strek som ikonene i bunnmenyen og kartknappene, og
// like på alle telefoner (emoji tegnes ulikt fra telefon til telefon). Merkene i Min logg,
// årsoppsummeringen, varslene om forhold og været i 3D bruker de samme ikonene (eieren 2026-12-23).

/** Innholdet i hvert ikon, tegnet i en rute på 24 × 24 med strek i tekstens farge. */
const TEGNING = {
	sted: `<path d="M12 21s-6.5-6.6-6.5-11.3a6.5 6.5 0 0 1 13 0C18.5 14.4 12 21 12 21z"/><circle cx="12" cy="9.7" r="2.3"/>`,
	fisk: `<path d="M3 12c3-5 9-6 13-3l4-3v12l-4-3c-4 3-10 2-13-3z"/><circle cx="8" cy="11" r="0.8" fill="currentColor"/>`,
	barn: `<circle cx="12" cy="7" r="3.2"/><path d="M5.5 20.5c.6-4 3.2-6.3 6.5-6.3s5.9 2.3 6.5 6.3"/>`,
	kort: `<path d="M3.5 8a1.5 1.5 0 0 1 1.5-1.5h14a1.5 1.5 0 0 1 1.5 1.5v2a2 2 0 0 0 0 4v2a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-2a2 2 0 0 0 0-4z"/><path d="M14.5 7v2.5M14.5 12v0.01M14.5 14.5V17"/>`,
	mål: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>`,
	blyant: `<path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l0.7 0.700a2 2 0 0 1 0 2.800L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>`,
	søppel: `<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l0.8 12.5h9.400L17.5 7M10 10.5v6M14 10.5v6"/>`,
	hent: `<path d="M12 16V4.5M7.5 9L12 4.5 16.5 9M4.5 15.5v4h15v-4"/>`,
	telefon: `<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>`,
	lås: `<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>`,
	liste: `<path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5"/><path d="M4.5 6.5h0.01M4.5 12h0.01M4.5 17.5h0.01" stroke-width="3"/>`,
	krabbe: `<ellipse cx="12" cy="14" rx="5.5" ry="4"/><path d="M8 11 5 8.5M16 11l3-2.5M7 16l-3 2M17 16l3 2M8.5 17.5 7 20M15.5 17.5 17 20M5 8.5C3 7 3 4.5 5 3.5c0 1.5 1 2 2.5 2C7.5 7 6.5 8.5 5 8.5zM19 8.5c2-1.5 2-4 0-5 0 1.5-1 2-2.5 2 0 1.5 1 3 2.5 3z"/>`,
	bølge: `<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>`,
	tre: `<path d="M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5"/>`,
	hus: `<path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5M10 20v-5.5h4V20"/>`,
	del: `<circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="M8.7 10.800l6.6-3.600M8.7 13.200l6.6 3.6"/>`,
	varsel: `<path d="M12 4l9 15.5H3z"/><path d="M12 10v4.5M12 17v0.01"/>`,
	kalender: `<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>`,
	pokal: `<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5v1a3.5 3.5 0 0 0 3.5 3.5M16 6h3.5v1a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20h7M9.5 17h5v3h-5z"/>`,
	støvel: `<path d="M8 3.5h6v8l5 2.5a2.5 2.5 0 0 1 1.5 2.3V19H5v-4.5l3-2zM5 19v1.5h15.5V19M14 7h-2.5M14 10h-2.5"/>`,
	lupe: `<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>`,
	vekt: `<path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a2.7 2.7 0 0 0 5 0zM19 7l-2.5 6a2.7 2.7 0 0 0 5 0z"/>`,
	kompass: `<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>`,
	kart: `<path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13"/>`,
	blad: `<path d="M5 19c0-9 5-14 14.5-14.5C19 14 14 19 5 19zM5 19l8-8"/>`,
	flamme: `<path d="M12 21a6 6 0 0 1-6-6c0-3 2-4.5 3-7 .5 2 1.5 3 2.5 3.5C11 8 12 5 14.5 3c0 3.5 3.5 6 3.5 10a6 6 0 0 1-6 8z"/>`,
	soloppgang: `<path d="M3 18.5h18M6.5 18.5a5.5 5.5 0 0 1 11 0M12 6.5v3M5.2 10.700l1.8 1.800M18.8 10.700l-1.8 1.800M12 3.5l-2 2M12 3.5l2 2"/>`,
	måne: `<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>`,
	sol: `<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.600l1.8 1.800M16.6 16.600l1.8 1.800M5.6 18.400l1.8-1.800M16.6 7.400l1.8-1.8"/>`,
	sky: `<path d="M7.5 18.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.5 1.5 3.3 3.3 0 0 1 0 6.5z"/>`,
	delvisSky: `<path d="M8.5 19a3.5 3.5 0 0 1-.4-7 4.7 4.7 0 0 1 9 1.3 2.9 2.9 0 0 1 0 5.700z"/><path d="M9 7.5a3.5 3.5 0 0 1 6.3-0.5M12 2.5V4M6.5 4.5l1 1M17.5 4.5l-1 1"/>`,
	regn: `<path d="M7.5 15a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.5 1.5 3.3 3.3 0 0 1 0 6.5z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>`,
	is: `<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2"/>`,
	sperring: `<path d="M3 8.5h18v6H3zM6 14.5V20M18 14.5V20M7.5 8.5l-3 6M13.5 8.5l-3 6M19.5 8.5l-3 6"/>`,
	parkering: `<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9.5 17V7.5h3.300a2.9 2.9 0 0 1 0 5.800H9.5"/>`,
	lyspære: `<path d="M9 17.5h6M10 20.5h4M8.5 14.5a6 6 0 1 1 7 0c-.6.5-1 1.2-1 2v1h-5v-1c0-.8-.4-1.5-1-2z"/>`,
	vind: `<path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15.5a2.5 2.5 0 1 1-2.5 2.5M3 17h8"/>`,
	lagre: `<path d="M12 4.5V16M7.5 11.5L12 16l4.5-4.5M4.5 15.5v4h15v-4"/>`,
	forbud: `<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>`,
	stang: `<path d="M4 20L18 4M18 4c2.5 2 2.5 6 0 9v3.5a2 2 0 0 1-4 0"/>`,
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
