import { fetchWithAuth } from "./fetchWithAuth";

export async function scheduleRequest<T>(path: string, message: string, options?: RequestInit): Promise<T> {
  const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/api/${path}`, options);
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.responseCode !== "SUCCESS") {
    throw new Error(payload?.message || message);
  }
  return payload.result as T;
}

export function scheduleJson(method: "POST" | "PUT", data: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}
