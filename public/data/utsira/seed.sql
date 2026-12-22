-- versjon: 677dd9a0
-- GENERERT av scripts/hent-vann.mjs – ikke rediger for hånd.
-- Endre konfigurasjonen i skriptet og kjør `npm run vann:hent` på nytt.
--
-- Vann og tjern i Utsira kommune (1151) fra Kartverkets stedsnavnregister (SSR), hentet 2026-12-22.
-- Stedsnavn © Kartverket, CC BY 4.0. Bare punkt, ikke omriss. Appen har ingen kilde for fiskekort eller forbud på Utsira (desember 2026).
-- Arter: fiskefunn fra GBIF.org (CC BY 4.0):
--   Norwegian Species Observation Service
-- 2 vann: 0 fiskekort, 0 forbud (vasspest), 0 forbud (drikkevann), 0 forbud (annet), 1 ukjent grunneier, 1 usikkert.
DROP TABLE IF EXISTS ferskvann;
CREATE TABLE ferskvann (
	id          TEXT PRIMARY KEY,  -- OSM-id: 'w123' (way) eller 'r456' (relation)
	navn        TEXT NOT NULL,
	status      TEXT NOT NULL DEFAULT 'ukjent_grunneier'
	            CHECK (status IN ('fiskekort', 'ukjent_grunneier', 'forbud_vasspest', 'forbud_drikkevann', 'forbud_annet', 'usikkert')),
	sone        TEXT CHECK (sone IS NULL OR sone IN ()),
	lat         REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),    -- markørpunkt inne i vannet
	lng         REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
	areal_m2    REAL,
	geometri    TEXT,  -- GeoJSON Polygon/MultiPolygon (forenklet)
	salg        TEXT,  -- JSON: [{ "type": "vipps"|"butikk", "navn", "nummer"?, "mottaker"?, "info"?, "adresse"?, "telefon"?: [], "lenke"? }]
	advarsel    TEXT,  -- vises øverst i infoboksen for forbudsvann
	arter       TEXT,  -- kommaseparert, f.eks. 'ørret, røye'
	beskrivelse TEXT,
	arter_kilde TEXT,  -- 'fiskekart', 'gbif' eller 'fiskekart,gbif'
	arter_gbif  TEXT,  -- JSON: { "ørret": [eldste år, nyeste år, antall funn], … } fra GBIF
	kartnr      TEXT,  -- nummer i kommunens fiskekart, f.eks. '16' eller '16, 17'
	adkomst     TEXT,  -- parkering/adkomst fra fiskekartet
	CHECK (status <> 'fiskekort' OR sone IS NOT NULL),
	CHECK (status NOT LIKE 'forbud_%' OR advarsel IS NOT NULL)
);
CREATE INDEX idx_ferskvann_status ON ferskvann (status);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s366718', 'Laugarvatnet', 'usikkert', NULL, 59.30365, 4.87833, NULL, NULL, NULL, 'Laugarvatnet er oppstemt drikkevann (Utsira kommune, kommunedelplan for naturmangfold 2025–2033). Ingen kilde sier om det er lov å fiske her. Spør Utsira kommune før du fisker.', NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s876587', 'Måkskitmyra', 'ukjent_grunneier', NULL, 59.31306, 4.89077, NULL, NULL, NULL, NULL, 'ål', 'gbif', '{"ål":[2025,2025,1]}', 'Et oppspadd torvuttak (Utsira kommune, kommunedelplan for naturmangfold 2025–2033).', NULL, NULL);
