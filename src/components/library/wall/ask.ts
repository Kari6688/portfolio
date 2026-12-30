/** Asks the site's own address, and throws the words to show if it says no. */
export async function ask<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init).catch(() => {
    throw new Error("Couldn’t reach the site. Try again.");
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? "That didn’t work. Try again.");
  return body;
}

export const post = <T>(url: string, body: unknown) =>
  ask<T>(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export { MONTHS };

/** "2026-12-20" as December 20, 2026; "2026-12" and "2026" as far as they go. */
export function when(read: string) {
  const [y, m, d] = read.split("-");
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}
