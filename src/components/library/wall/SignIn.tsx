"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ask, post } from "./ask";
import styles from "./wall.module.css";

/** The way in to her side of the library. Once in, it is all on /library. */
export default function SignIn({ signedIn, ready }: { signedIn: boolean; ready: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const go = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await post("/api/objects/session", { passcode: code });
      router.push("/library");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const out = () =>
    ask("/api/objects/session", { method: "DELETE" })
      .then(() => router.refresh())
      .catch((e: Error) => setError(e.message));

  return (
    <main className={styles.signin}>
      <h1>My library</h1>
      {!ready ? (
        <p className={styles.quiet}>
          Nothing can be saved yet. The Vercel project needs an Upstash Redis store and an OBJECTS_PASSCODE.
        </p>
      ) : null}
      {signedIn ? (
        <div className={styles.mine}>
          <Link href="/library" className={styles.button} data-main>Open the library</Link>
          <button type="button" className={styles.button} onClick={out}>Sign out</button>
        </div>
      ) : (
        <form onSubmit={go}>
          <input
            className={styles.input}
            type="password"
            autoComplete="current-password"
            aria-label="Passcode"
            placeholder="Passcode"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className={styles.button} data-main disabled={!code || busy}>Open</button>
        </form>
      )}
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
    </main>
  );
}
