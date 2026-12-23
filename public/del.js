// «Del» i infoboksen: sender en lenke til vannet, sjøplassen, toppen eller turen som er åpen (eieren
// 2026-12-23). Lenken har med kommunen, så den som får den, kommer til riktig sted uansett hvilken
// kommune de har valgt (?kommune=… leses av db-start.js). Ingenting sendes til appens server.
import { APP_ADRESSE, APP_NAVN, KOMMUNE_PARAMETER } from "./kommuner.js";

/**
 * Lenken som deles. `anker` er det som står i adressen (#vann-s123, #tur-3, #forslag-…, #topp-…). Egne
 * turer og turer fra brukere har ingen adresse i kartet, så de deles med `lenke3d`: der står punktene
 * selv i lenken, og turen åpnes i 3D. Gir null når det ikke er noe å dele.
 */
export function delLenke({ kommune, anker, lenke3d }) {
	if (!anker && !lenke3d) return null;
	const url = new URL(anker ? `/${anker}` : lenke3d, APP_ADRESSE);
	url.searchParams.set(KOMMUNE_PARAMETER, kommune);
	return url.href;
}

/** Åpner telefonens delemeny med navnet og lenken; uten den kopieres lenken. */
export async function delSted({ navn, lenke, toast }) {
	if (navigator.share) return navigator.share({ title: `${navn} – ${APP_NAVN}`, text: navn, url: lenke }).catch(() => {});
	try {
		await navigator.clipboard.writeText(lenke);
		toast(`Lenken til ${navn} er kopiert. Lim den inn i en melding.`);
	} catch {
		toast(lenke, 8000);
	}
}
