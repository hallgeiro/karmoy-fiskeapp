// Backup, gjenoppretting og «Flytt til ny telefon» i Min logg: knappene og dialogen. Selve backupen
// lages i backup.js, og krypteringen og sendingen ligger i overforing.js. Flyttet ut av app.js
// (gjennomgangen 2026-12-21), uten endring i hva som skjer.
import { eksporterBackup, importerBackup, lagBackup } from "/backup.js";
import { esc } from "/felles.js";
import { hentOverføring, lesKode, sendOverføring, slettOverføring } from "/overforing.js";

const $ = (sel, rot = document) => rot.querySelector(sel);

/**
 * Kobler knappene «Eksporter backup», «Gjenopprett fra backup» og «Flytt til ny telefon». `toast` viser
 * en kort melding, og `påEndring` tegner kartet og loggen på nytt når loggen er gjenopprettet.
 * @param {{ toast: (tekst: string, ms?: number) => void, påEndring: () => Promise<void> }} valg
 */
export function kobleFlytting({ toast, påEndring }) {
	/** Dialogen «Flytt til ny telefon»: send loggen herfra med en kode, eller hent den hit med koden. */
	function åpneOverføring() {
		$("#skjema-innhold").innerHTML = `<div class="skjema overforing">
			<h2>Flytt til ny telefon</h2>
			<p class="muted">Loggen og bildene krypteres på denne telefonen før de sendes, med en kode som bare vises her. Serveren kan ikke lese dem. Kopien slettes når den nye telefonen har hentet den, og uansett etter 24 timer.</p>
			<h3>På den gamle telefonen</h3>
			<div data-overforing-send>
				<button type="button" class="knapp-stor" data-send-overforing>Lag kode og send loggen</button>
			</div>
			<h3>På den nye telefonen</h3>
			<label class="felt">Koden fra den gamle telefonen
				<input name="kode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" maxlength="20">
			</label>
			<button type="button" class="knapp-stor sekundær" data-hent-overforing>Hent loggen hit</button>
			<p class="skjema-feil" role="alert" hidden></p>
			<div class="skjema-knapper"><button type="button" data-avbryt class="sekundær">Lukk</button></div>
		</div>`;
		$("#skjema").showModal();
		const boks = $("#skjema .overforing");
		const visFeil = (tekst) => {
			$(".skjema-feil", boks).textContent = tekst;
			$(".skjema-feil", boks).hidden = !tekst;
		};
		$("[data-avbryt]", boks).addEventListener("click", () => $("#skjema").close());

		$("[data-send-overforing]", boks).addEventListener("click", async (e) => {
			const knapp = e.currentTarget;
			knapp.disabled = true;
			knapp.textContent = "Krypterer og sender …";
			visFeil("");
			try {
				const { blob, innhold } = await lagBackup();
				const { kode, utløper } = await sendOverføring(blob);
				const til = new Date(utløper).toLocaleString("nb", { weekday: "long", hour: "2-digit", minute: "2-digit" });
				$("[data-overforing-send]", boks).innerHTML = `<p>Skriv denne koden på den nye telefonen:</p>
					<p class="overforing-kode" data-kode>${esc(kode)}</p>
					<p class="muted">Sendt: ${esc(innhold)}. Koden virker til ${esc(til)} og vises ikke igjen når du lukker dette vinduet. Loggen blir liggende på denne telefonen også.</p>`;
			} catch (err) {
				visFeil(err.message);
				knapp.disabled = false;
				knapp.textContent = "Lag kode og send loggen";
			}
		});

		$("[data-hent-overforing]", boks).addEventListener("click", async (e) => {
			const knapp = e.currentTarget;
			const kode = lesKode($("[name=kode]", boks).value);
			if (!kode) return visFeil("Koden har tolv tegn, f.eks. K7QM-2XRA-9HTP.");
			knapp.disabled = true;
			knapp.textContent = "Henter …";
			visFeil("");
			try {
				const zip = await hentOverføring(kode);
				// importerBackup spør før noe erstattes; kopien slettes først når loggen er på plass
				if (await importerBackup(zip, { toast, påEndring })) {
					await slettOverføring(kode);
					$("#skjema").close();
				}
			} catch (err) {
				visFeil(err.message);
			}
			knapp.disabled = false;
			knapp.textContent = "Hent loggen hit";
		});
	}

	document.addEventListener("click", (e) => e.target.closest("[data-overforing]") && åpneOverføring());

	document.addEventListener("change", (e) => {
		if (!e.target.matches("[data-importer]") || !e.target.files[0]) return;
		importerBackup(e.target.files[0], { toast, påEndring }).catch((err) => toast(`Gjenoppretting feilet: ${err.message}`, 8000));
		e.target.value = "";
	});

	document.addEventListener("click", (e) => {
		const knapp = e.target.closest("[data-eksporter]");
		if (!knapp) return;
		knapp.disabled = true;
		eksporterBackup({ toast })
			.catch((err) => toast(`Backup feilet: ${err.message}`, 8000))
			.finally(() => (knapp.disabled = false));
	});
}
