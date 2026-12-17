import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Only Karima adds things. She signs in once per device with a passcode
 * (OBJECTS_PASSCODE in the Vercel project); the browser then keeps a
 * cookie that is a keyed hash of it, so changing the passcode signs
 * every device out.
 */

export const COOKIE = "objects_key";
const YEAR = 60 * 60 * 24 * 365;

const passcode = () => process.env.OBJECTS_PASSCODE?.trim() || null;
export const authReady = () => passcode() !== null;

const token = (code: string) =>
  createHmac("sha256", code).update("objects-admin-v1").digest("hex");

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPasscode(tried: string): string | null {
  const code = passcode();
  if (!code || !same(tried.trim(), code)) return null;
  return token(code);
}

export async function isAdmin(): Promise<boolean> {
  const code = passcode();
  if (!code) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  return !!v && same(v, token(code));
}

export const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: YEAR,
};
