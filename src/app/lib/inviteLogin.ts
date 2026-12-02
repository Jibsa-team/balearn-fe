import { invitePath, parseInviteCode } from "./inviteCode";

const inviteKey = "balearn-invite-after-login";
const maxAge = 15 * 60 * 1000;

export function rememberInviteLogin(code?: string) {
  if (code) {
    sessionStorage.setItem(inviteKey, JSON.stringify({ code, startedAt: Date.now() }));
  } else {
    sessionStorage.removeItem(inviteKey);
  }
}

export function inviteLoginDestination(consume = false): string | null {
  try {
    const value = sessionStorage.getItem(inviteKey);
    if (consume) sessionStorage.removeItem(inviteKey);
    if (!value) return null;
    const { code, startedAt } = JSON.parse(value);
    if (typeof code !== "string" || typeof startedAt !== "number" ||
        Date.now() - startedAt > maxAge) return null;
    const normalized = parseInviteCode(code);
    return normalized ? invitePath(normalized) : null;
  } catch {
    return null;
  }
}
