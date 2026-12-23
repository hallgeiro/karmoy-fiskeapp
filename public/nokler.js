// Offentlige nøkler som appen og 3D-visningen deler.

/**
 * Esri World Imagery (flyfoto). Offentlig nøkkel fra eierens ArcGIS Location Platform-konto,
 * laget for å ligge i nettsider: den gir bare tilgang til kartbilder. Den utløper 15.12.2027
 * og må fornyes, se docs/sesjonsnotat.md. Esris vilkår tillater ikke lagring for bruk uten
 * nett, så service workeren lagrer ikke disse flisene.
 */
export const ESRI_NØKKEL = "AAPTaTYhMDjSTLv3m5E5I72FbXw..VHjtf9Y7UUu1EP8DMXVqNdV-SR9mGZ9FVEQIoAHr46vFRgHpogWpT7R1CLroG1sOSYgdf8gN9NlybGJvIYCAMNlw80ZJfaseoRNAbct1JGX4U28jHpBmgC-fVU6QPXubG4WvFagKUiNwIWxz3dGCoIETQ6B3-9LcoXla6pf_1IBBz8Tqo5g6dChYcyGpUp4kITlR_x6t22Rfff_G1mOCweCUizuf-CpEF69gjEQzuLMwm_Mh0MxmkI48AT1_6Orjce9r";

/** Flisadresse for Esri World Imagery (merk rekkefølgen {z}/{y}/{x}). */
export const ESRI_FLYFOTO_URL = `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${ESRI_NØKKEL}`;

/**
 * Esri routing (veien til vannet i kart og 3D). Egen offentlig nøkkel med bare privilegiet Routing
 * og referrer https://karmoyfiske.hallgeirolsen.com (den nye adressen https://turogfisk.no må legges til av eieren, se
 * docs/domene.md: til det er gjort, svarer Esri «Invalid Token» derfra), laget av eieren 2026-12-16, slik at flyfoto-
 * nøkkelen står urørt. Utløper 15.12.2027 (samme dag som flyfoto-nøkkelen) og må fornyes, se
 * docs/sesjonsnotat.md. Gratis 20 000 ruter i måneden; pay-as-you-go er av (bekreftet av eieren
 * 2026-12-16), så tjenesten stenges når kvoten er brukt opp i stedet for å gi regning. Esri
 * tillater ikke lagring av rutene, så de lagres ikke noe sted.
 */
export const ESRI_RUTE_NØKKEL = "AAPTaZZSwFM2sIBIqWBxsoWYbuQ..UHL2PSOE1IyKbsRxHPckAHdwQfQLOF5_mpUWMibONnwPP9DmQa_FvlHsXZjGsw36bM0tmTGInqC5J3khpEik2BhZSny4yIAUKKajqfhlyDOAkAHZlWIFZWdHs3M-0BHf7yK2Ye8i8w-KT8e9hRicz7VfkVEgmRPIh1QaLMgyduBiA5sIrWinapmwcLD_nmdc_Ewpd5SU2Nm1hiYO1kAFiBK03Z8sKcIY5x7olF6JCM1cEViRYYY.AT1_20kETzSO";
