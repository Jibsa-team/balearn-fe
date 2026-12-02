export function isAccessTokenFresh(token: string, now = Date.now()): boolean {
  try {
    const payload = token.split(".")[1];
    if (!payload) return false;
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    // The server still validates the token. Only use its timestamp to schedule renewal.
    return typeof exp === "number" && Number.isFinite(exp) && exp * 1000 > now + 10_000;
  } catch {
    return false;
  }
}
