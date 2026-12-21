// Hindrer at hele siden zoomes med to fingre på iPhone (Safari bryr seg ikke om «user-scalable=no»).
// Kartet zoomer selv med berøringshendelsene sine, så bare sidezoomen stoppes. Se .kartside i style.css.

/** Stopper Safaris knipezoom av siden (gesturestart/gesturechange finnes bare i Safari). */
export function hindreSidezoom() {
	for (const hendelse of ["gesturestart", "gesturechange"]) document.addEventListener(hendelse, (e) => e.preventDefault(), { passive: false });
}
