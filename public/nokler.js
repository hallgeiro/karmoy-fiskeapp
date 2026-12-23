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
 * Esri routing (veien til vannet i kart og 3D). Egen offentlig nøkkel med bare privilegiet Routing,
 * laget for å ligge i nettsider og låst med referrer til https://turogfisk.no og den gamle adressen
 * https://karmoyfiske.hallgeirolsen.com (andre adresser får «Invalid Token», prøvd 2026-12-23). Eieren
 * laget den på nytt 2026-12-23 da appen byttet adresse. Utløpsdatoen står i portalen og er ikke kjent
 * her; nøkkelen må fornyes før den, se docs/domene.md. Gratis 20 000 ruter i måneden; pay-as-you-go er
 * av (bekreftet av eieren 2026-12-16), så tjenesten stenges når kvoten er brukt opp i stedet for å gi
 * regning. Esri tillater ikke lagring av rutene, så de lagres ikke noe sted.
 */
export const ESRI_RUTE_NØKKEL = "AAPTa63oab1EukYIV6n6Ed4lpng..vjLOGYfeF6mIghp_phZWUIRGcIEsBwarQ1viN5Cg4WJUQ-iBM1sU9uaaW5Ur1GgQKNRXu_oASCV9POiP2vJaux92ckRPlCbsPStmK98PNz7uViCeBLGhWZnYBjuPdm0H6ba_n6XDc_c8p9xbtIkaYlDwJK8vC7-1qCch6BPPAEXJmTMbQuQwusLiMKKj6HjAOJZXODITIwbQ1xaNDLHEq1X3ZUEEq-0Ng2QRs9HeITcE0ZO1_Jc.AT1_20kETzSO";
