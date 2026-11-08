import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The gate on the internal-tools page.
 *
 * The card on the homepage used to ask for a password and check nothing,
 * which was honest about its own limits but no use to anyone being sent
 * the work. This checks, and it checks on the server: the password never
 * reaches the browser, and what the browser gets back is a cookie it
 * cannot forge rather than a flag it can set in the console.
 *
 * The cookie is an HMAC over a fixed string, keyed on a secret. Because
 * the secret is derived from the password when none is set, changing the
 * password invalidates every cookie already handed out — which is the
 * behaviour you want from the only way in.
 */
export const GATE_COOKIE = "internal-pass";

/** A fortnight: long enough that one share does not need re-asking. */
export const GATE_MAX_AGE = 60 * 60 * 24 * 14;

function password() {
  return process.env.INTERNAL_PASSWORD ?? "kariportfolio";
}

function secret() {
  return process.env.GATE_SECRET ?? `karima-portfolio-gate:${password()}`;
}

/** What a browser that has answered correctly is given to hold. */
export function gateToken() {
  return createHmac("sha256", secret()).update("internal-tools").digest("hex");
}

/* Both sides are hashed to a fixed width first, so the comparison cannot
   be timed and a length mismatch cannot throw. */
function sameString(a: string, b: string) {
  const ha = createHmac("sha256", secret()).update(a).digest();
  const hb = createHmac("sha256", secret()).update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function passwordMatches(input: unknown) {
  return typeof input === "string" && sameString(input, password());
}

export function tokenValid(value: string | undefined) {
  return typeof value === "string" && sameString(value, gateToken());
}
