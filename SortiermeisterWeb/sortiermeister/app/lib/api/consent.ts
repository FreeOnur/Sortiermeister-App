import { fetchFromAPI } from "./client";

/** Foto-Entscheidung speichern (vor dem Spielstart). */
export async function sendPhotoConsent(name: string, given: boolean): Promise<void> {
  await fetchFromAPI<{ saved: boolean }>("/api/consent", {
    method: "POST",
    body: JSON.stringify({ name, given }),
  });
}
