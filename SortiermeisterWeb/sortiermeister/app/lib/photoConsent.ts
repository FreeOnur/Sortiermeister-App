/**
 * Text der Foto-Zustimmung. HIER anpassen, wofür die Fotos verwendet werden.
 * Wenn sich der Text ändert, VERSION auf das heutige Datum setzen: Jede gespeicherte
 * Entscheidung merkt sich die Version, damit klar ist, welchem Text zugestimmt wurde.
 */
export const PHOTO_CONSENT_VERSION = "2026-12-05T18:00";

/**
 * Verantwortlich im Sinne der DSGVO (steht auf /datenschutz). BITTE ANPASSEN:
 * Name der Schule bzw. der verantwortlichen Person, Adresse, E-Mail.
 */
export const PRIVACY_CONTROLLER = {
  name: "Projektteam Sortiermeister",
  address: "(Schule / Adresse hier eintragen)",
  email: "(E-Mail hier eintragen)",
};

/** Wer die Fotos verwendet und wo man widerrufen kann. */
export const PHOTO_CONSENT_CONTACT = "das Sortiermeister-Projektteam (Onur)";

/** Wofür die Fotos verwendet werden dürfen. */
export const PHOTO_CONSENT_PURPOSES = [
  "in Präsentationen und in der Dokumentation des Projekts Sortiermeister",
  "auf Plakaten und Aushängen in der Schule",
  "auf der Website und den Social-Media-Kanälen des Projekts",
];
