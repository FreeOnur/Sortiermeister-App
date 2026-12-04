/**
 * Verbindung zur Bestenliste. Der Browser ruft nur /api/records auf DIESEM Server auf
 * (app/api/records/route.ts). Erst der Server redet mit der RestAPI.
 */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function fetchFromAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(endpoint, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!response.ok) {
    throw new ApiError(response.status, `Server antwortet mit ${response.status}`);
  }
  return response.json() as Promise<T>;
}
