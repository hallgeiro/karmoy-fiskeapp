-- versjon: 6c376949
-- GENERERT av scripts/hent-vann.mjs – ikke rediger for hånd.
-- Endre konfigurasjonen i skriptet og kjør `npm run vann:hent` på nytt.
--
-- Vann og tjern i Bokn kommune (1145) fra Kartverkets stedsnavnregister (SSR), hentet 2026-12-22.
-- Stedsnavn © Kartverket, CC BY 4.0. Bare punkt, ikke omriss. Bokn har ikke fiskekart; status fra kommunens svar til appens eier (desember 2026).
-- Arter: fiskefunn fra GBIF.org (CC BY 4.0):
--   NINA Vanndata fisk
--   Vannmiljø - artsforekomster
-- 35 vann: 1 fiskekort, 0 forbud (vasspest), 1 forbud (drikkevann), 0 forbud (annet), 0 ukjent grunneier, 33 fritt fiske.
DROP TABLE IF EXISTS ferskvann;
CREATE TABLE ferskvann (
	id          TEXT PRIMARY KEY,  -- OSM-id: 'w123' (way) eller 'r456' (relation)
	navn        TEXT NOT NULL,
	status      TEXT NOT NULL DEFAULT 'ukjent_grunneier'
	            CHECK (status IN ('fiskekort', 'ukjent_grunneier', 'forbud_vasspest', 'forbud_drikkevann', 'forbud_annet', 'fritt')),
	sone        TEXT CHECK (sone IS NULL OR sone IN ('Bokn')),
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
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s297090', 'Arsvatnet', 'fritt', NULL, 59.17393, 5.44957, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Et av favorittvannene, nær vei (Bokn kommune, desember 2026).', NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s608091', 'Boknabergvatnet', 'fritt', NULL, 59.21662, 5.4446, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,3]}', 'Et av favorittvannene, nær vei (Bokn kommune, desember 2026).', NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s303885', 'Breiviktjørna', 'fritt', NULL, 59.22744, 5.38587, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s669046', 'Gregersvatnet', 'fritt', NULL, 59.19532, 5.40173, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,3]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s365092', 'Grønnestadvatnet', 'fritt', NULL, 59.20018, 5.40323, NULL, NULL, NULL, NULL, 'ørret, trepigget stingsild, ål', 'gbif', '{"ørret":[1970,1993,5],"trepigget stingsild":[1970,1970,1],"ål":[1970,1970,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s851109', 'Gunnarstadvatnet', 'fritt', NULL, 59.21562, 5.40482, NULL, NULL, NULL, NULL, 'regnbueørret, ørret, røye, trepigget stingsild, ål', 'gbif', '{"regnbueørret":[2008,2008,1],"ørret":[1969,1993,4],"røye":[1969,1993,4],"trepigget stingsild":[1969,1969,1],"ål":[1969,1969,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s183084', 'Hagavatnet', 'fritt', NULL, 59.20793, 5.40794, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,3]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s911008', 'Halvardsvatnet', 'fritt', NULL, 59.2318, 5.40374, NULL, NULL, NULL, NULL, 'ørret, ål, trepigget stingsild', 'gbif', '{"ørret":[1969,1993,4],"ål":[1969,1969,1],"trepigget stingsild":[1969,1969,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s365085', 'Hognalandsvatnet', 'fritt', NULL, 59.18598, 5.42622, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,3]}', 'Et av favorittvannene, nær vei (Bokn kommune, desember 2026).', NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s207909', 'Humrabrunnen', 'fritt', NULL, 59.215, 5.50917, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s909981', 'Håmannsvatnet', 'fritt', NULL, 59.20662, 5.39538, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s788887', 'Kongshabntjørna', 'fritt', NULL, 59.24122, 5.41294, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s606898', 'Krovatnet', 'fritt', NULL, 59.24785, 5.45881, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s539324', 'Mellevatnet', 'fritt', NULL, 59.18291, 5.39536, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s54490', 'Middagsvatnet', 'fritt', NULL, 59.20518, 5.3887, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s721456', 'Noravatnet', 'fritt', NULL, 59.18563, 5.38477, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s60897', 'Nordra Boknahovstjørna', 'fritt', NULL, 59.24264, 5.3898, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s59992', 'Nordra Hålandstjørna', 'fritt', NULL, 59.21022, 5.43816, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s424969', 'Nordra Kobbervatnet', 'fritt', NULL, 59.22148, 5.39138, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s911006', 'Sandvatnet', 'fritt', NULL, 59.22772, 5.39511, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s876653', 'Stemmen', 'fritt', NULL, 59.26083, 5.47165, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s486064', 'Stemmevatnet', 'fritt', NULL, 59.20361, 5.40396, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,3]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s363877', 'Stolltjørna', 'fritt', NULL, 59.2345, 5.41808, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s721472', 'Sunnalandsvatnet', 'fritt', NULL, 59.1881, 5.41226, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s539313', 'Sævartjørna', 'fritt', NULL, 59.17909, 5.38438, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s849890', 'Søra Boknahovstjørna', 'fritt', NULL, 59.24082, 5.39379, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s848984', 'Søra Hålandstjørna', 'fritt', NULL, 59.20829, 5.44118, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s357347', 'Søra Jøsenvatnet', 'fritt', NULL, 59.18266, 5.38388, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s787971', 'Søra Kobbervatnet', 'fritt', NULL, 59.21895, 5.39208, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s181934', 'Tjødnå', 'fritt', NULL, 59.21385, 5.37905, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s660066', 'Tollakstjørna', 'fritt', NULL, 59.17771, 5.44335, NULL, NULL, NULL, NULL, 'ørret', 'gbif', '{"ørret":[1993,1993,1]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s607080', 'Torlandsvatnet', 'forbud_drikkevann', NULL, 59.2088, 5.42918, NULL, NULL, NULL, 'Torlandsvatnet er drikkevannskilde, og fisking er forbudt (Bokn kommune, desember 2026).', 'ørret', 'gbif', '{"ørret":[1993,1993,3]}', NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s427105', 'Ulvåna', 'fritt', NULL, 59.21187, 5.41317, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s148701', 'Varanesvatnet', 'fritt', NULL, 59.2509, 5.45759, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO ferskvann (id, navn, status, sone, lat, lng, areal_m2, geometri, salg, advarsel, arter, arter_kilde, arter_gbif, beskrivelse, kartnr, adkomst) VALUES ('s365076', 'Vatnalandsvatnet', 'fiskekort', 'Bokn', 59.19499, 5.43702, NULL, NULL, '[{"type":"kontakt","navn":"Servicetorget i Bokn kommune","adresse":"Boknatunvegen 37, 5561 Bokn","telefon":["52 75 25 00"],"lenke":"https://www.bokn.kommune.no/tenester/organisasjon/servicetorg/kontakt-oss/"}]', NULL, 'ørret, trepigget stingsild, ål', 'gbif', '{"ørret":[1970,1993,3],"trepigget stingsild":[1970,1970,1],"ål":[1970,1970,1]}', 'Et av favorittvannene, nær vei (Bokn kommune, desember 2026).', NULL, NULL);
