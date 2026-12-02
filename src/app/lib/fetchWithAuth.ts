import useAuthStore from "@/store/useAuthStore";
import type { LoginToken } from "@/types/login/login";
import { isAccessTokenFresh } from "./isAccessTokenFresh";

export class AuthSessionExpiredError extends Error {
  constructor() {
    super("Login is required");
    this.name = "AuthSessionExpiredError";
  }
}

let pendingRefresh: Promise<string> | undefined;

async function requestAccessToken(): Promise<string> {
  const previousToken = useAuthStore.getState().accessToken;
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/reissue`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  const data: { result?: LoginToken; responseCode?: string } | null =
    await response.json().catch(() => null);

  const current = useAuthStore.getState();
  if (current.accessToken !== previousToken) {
    if (current.accessToken) return current.accessToken;
    throw new AuthSessionExpiredError();
  }

  if (response.status === 401 || (response.status === 400 && data?.responseCode === "TOKEN_400")) {
    current.clearSession();
    throw new AuthSessionExpiredError();
  }

  const token = data?.result;
  if (!response.ok || !token?.accessToken || !Number.isFinite(token.expirationTime)) {
    throw new Error("Failed to renew the access token");
  }
  current.setAccessToken(token.accessToken, token.expirationTime);
  return token.accessToken;
}

function refreshAccessToken(): Promise<string> {
  pendingRefresh ??= requestAccessToken().finally(() => {
    pendingRefresh = undefined;
  });
  return pendingRefresh;
}

export async function getAccessToken(): Promise<string> {
  const { accessToken } = useAuthStore.getState();
  return isAccessTokenFresh(accessToken) ? accessToken : refreshAccessToken();
}

export const fetchWithAuth = async (
  url: string,
  options: RequestInit = {},
  { redirectOnSessionExpired = true } = {},
) => {
  const request = (token: string) => {
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return fetch(url, { ...options, headers, credentials: "include" });
  };

  try {
    const token = await getAccessToken();
    const response = await request(token);
    if (response.status !== 401) return response;

    const current = useAuthStore.getState().accessToken;
    if (!current) throw new AuthSessionExpiredError();
    const retryToken = current === token ? await refreshAccessToken() : await getAccessToken();
    return request(retryToken);
  } catch (error) {
    if (redirectOnSessionExpired && error instanceof AuthSessionExpiredError && typeof window !== "undefined" &&
        window.location.pathname !== "/" && !options.signal?.aborted) {
      window.location.replace(new URL("/", window.location.origin));
    }
    throw error;
  }
};
