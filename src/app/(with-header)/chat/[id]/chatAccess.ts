type Request = (url: string, options?: RequestInit) => Promise<Response>;

export type ChatDraft = { text: string; unconfirmed: string[] };

export function restoreDraft(current: ChatDraft, sent: string): ChatDraft {
  return current.text
    ? { ...current, unconfirmed: [...current.unconfirmed, sent] }
    : { ...current, text: sent };
}

export async function checkMembership(request: Request, team: string) {
  const response = await request(`${process.env.NEXT_PUBLIC_API_URL}/api/team/${team}/me`, {
    cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (response.status === 403 || response.status === 404) return false;
  if (!response.ok) throw new Error("Membership check unavailable");
  return true;
}

export async function sendMessage(request: Request, team: string, message: string) {
  const response = await request(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${team}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
    signal: AbortSignal.timeout(12000),
  });
  if (response.status === 403) return "revoked";
  if (!response.ok) throw new Error("Chat send failed");
  const { result } = await response.json();
  if (!result?.id || String(result.teamId) !== team) throw new Error("Missing chat confirmation");
  return "confirmed";
}
