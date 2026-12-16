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
