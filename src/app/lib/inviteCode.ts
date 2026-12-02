export function parseInviteCode(value: string): string | null {
  const code = value.trim();
  return /^[a-z0-9]{6}$/i.test(code) ? code.toUpperCase() : null;
}

export function invitePath(code: string): string {
  return `/invite#${code}`;
}

export function parseInviteInput(value: string, origin: string): string | null {
  const code = parseInviteCode(value);
  if (code) return code;

  try {
    const url = new URL(value.trim());
    return url.origin === origin && url.pathname === "/invite"
      ? parseInviteCode(url.hash.slice(1))
      : null;
  } catch {
    return null;
  }
}
