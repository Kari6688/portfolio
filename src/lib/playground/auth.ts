// Shared by src/middleware.ts and the auth API route. Edge-safe: Web Crypto only.
export const AUTH_COOKIE = "playground_auth";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** The gate is on for production builds (Vercel previews included). */
export function gateEnabled(): boolean {
  return process.env.NODE_ENV === "production";
}

/** Cookie value for a password: a hash, so the password itself is never stored. */
export async function tokenFor(password: string): Promise<string> {
  const data = new TextEncoder().encode(`playground-gate:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isValidToken(token: string | undefined): Promise<boolean> {
  const password = process.env.PLAYGROUND_PASSWORD;
  if (!password || !token) return false;
  return token === (await tokenFor(password));
}
