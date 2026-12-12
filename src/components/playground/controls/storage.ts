// localStorage, always wrapped: private mode, quota and disabled storage all throw.

export function readJSON(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable: the values still work for this visit.
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

/** Every key is namespaced per prototype: `playground:<slug>:<name>`. */
export function storageKey(slug: string, name: string): string {
  return `playground:${slug}:${name}`;
}
