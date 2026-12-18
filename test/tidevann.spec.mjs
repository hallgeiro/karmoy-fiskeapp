import { describe, expect, it } from "vitest";
import { lesTidevann, tiderForDag, tidevannHtml } from "../public/tidevann.js";

// Svar fra Kartverket for Mortholmen 18.12.2026 (forkortet)
const XML = `<tide><locationdata>
<location name="Stavanger" code="SVG" latitude="59.254000" longitude="5.174000" delay="0" factor="1.09" obsname="Stavanger" obscode="SVG" descr="Tidevann justert med 0 minutter og høydefaktor på 1,09 fra Stavanger"/>
<data type="prediction" unit="cm">
<waterlevel value="88.7" time="2026-12-18T04:24:00+01:00" flag="high"/>
<waterlevel value="70.8" time="2026-12-18T09:57:00+01:00" flag="low"/>
<waterlevel value="94.3" time="2026-12-18T16:36:00+01:00" flag="high"/>
<waterlevel value="65.9" time="2026-12-18T22:50:00+01:00" flag="low"/>
<waterlevel value="88.3" time="2026-12-19T05:26:00+01:00" flag="high"/>
<waterlevel value="71.2" time="2026-12-19T11:06:00+01:00" flag="low"/>
</data></locationdata></tide>`;

describe("tidevann", () => {
	const data = lesTidevann(XML);

	it("leser flo og fjære med tid og høyde", () => {
		expect(data.tider).toHaveLength(6);
		expect(data.tider[0]).toEqual({ tid: Date.parse("2026-12-18T04:24:00+01:00"), cm: 88.7, flo: true });
		expect(data.tider[1].flo).toBe(false);
		expect(data.stasjon).toContain("Stavanger");
		expect(lesTidevann("<tide></tide>").tider).toEqual([]);
	});

	it("viser bare i dag, og i morgen når det velges", () => {
		const nå = Date.parse("2026-12-18T12:00:00+01:00");
		expect(tiderForDag(data.tider, nå).map((t) => t.cm)).toEqual([88.7, 70.8, 94.3, 65.9]);
		expect(tiderForDag(data.tider, nå, 1).map((t) => t.cm)).toEqual([88.3, 71.2]);
		const iDag = tidevannHtml(data, nå);
		expect(iDag).toContain("Flo</strong> kl. 16:36");
		expect(iDag).not.toContain("11:06");
		// Passert i dag vises svakere
		expect(iDag).toContain('<li class="forbi"><strong>Flo</strong> kl. 04:24');
		expect(iDag).toContain('data-tidevann-dag="0" aria-pressed="true"');
		const iMorgen = tidevannHtml(data, nå, 1);
		expect(iMorgen).toContain("Fjære</strong> kl. 11:06");
		expect(iMorgen).not.toContain("16:36");
		expect(iMorgen).toContain('data-tidevann-dag="1" aria-pressed="true"');
		expect(iDag).toContain("Om lag 28 cm");
	});

	it("sier fra når data mangler", () => {
		expect(tidevannHtml(null)).toContain("hentes fra Kartverket");
	});
});
