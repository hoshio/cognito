const STORAGE_KEY = "cognito_tokens";

export interface Tokens {
  access_token: string;
  id_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  issued_at: number; // epoch seconds
}

export interface IdTokenPayload {
  sub: string;
  email: string;
  email_verified: boolean;
  exp: number;
  iat: number;
  [key: string]: unknown;
}

export function saveTokens(tokens: Omit<Tokens, "issued_at">): void {
  const withTimestamp: Tokens = {
    ...tokens,
    issued_at: Math.floor(Date.now() / 1000),
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(withTimestamp));
}

export function getTokens(): Tokens | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Tokens;
  } catch {
    return null;
  }
}

export function clearTokens(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function getIdTokenPayload(): IdTokenPayload | null {
  const tokens = getTokens();
  if (!tokens) return null;
  try {
    const [, payloadB64] = tokens.id_token.split(".");
    const padded = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(padded);
    return JSON.parse(json) as IdTokenPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(): boolean {
  const tokens = getTokens();
  if (!tokens) return true;
  const expiresAt = tokens.issued_at + tokens.expires_in;
  return Math.floor(Date.now() / 1000) >= expiresAt;
}
