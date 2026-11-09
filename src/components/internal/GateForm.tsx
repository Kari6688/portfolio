"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { site } from "@/data/site";
import styles from "./gate.module.css";

/**
 * The password form, wherever it is asked for.
 *
 * It posts to /api/gate and nothing else: the password is compared on the
 * server, and what comes back is an httpOnly cookie the browser holds but
 * cannot read. Nothing in this file knows the password, which is the
 * whole reason the check is not in it.
 *
 * On the way in it sends you to the page. On the page itself — where the
 * form stands in for the content — it reloads, because the server has to
 * render the thing the cookie now allows.
 */
export default function GateForm({ reload = false }: { reload?: boolean }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "wrong" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw || state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/gate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (res.ok) {
        const data = (await res.json()) as { href?: string };
        if (reload) router.refresh();
        else router.push(data.href ?? "/work/internal");
        return;
      }
      setState(res.status === 401 ? "wrong" : "error");
    } catch {
      setState("error");
    }
  };

  const linkedin = site.links.find((l) => l.label === "Linkedin")?.href;

  return (
    <>
      <form className={styles.form} onSubmit={submit}>
        <label className="visually-hidden" htmlFor="gate-pw">
          Password
        </label>
        <input
          id="gate-pw"
          className={styles.input}
          type="password"
          name="password"
          autoComplete="current-password"
          value={pw}
          autoFocus
          onChange={(e) => {
            setPw(e.target.value);
            if (state !== "sending") setState("idle");
          }}
          placeholder="Password"
        />
        <button
          type="submit"
          className={`${styles.go} bit`}
          disabled={state === "sending" || pw.length === 0}
        >
          {state === "sending" ? "Checking" : "Enter"}
        </button>
      </form>

      <p
        className={styles.note}
        role={state === "wrong" || state === "error" ? "status" : undefined}
      >
        {state === "wrong"
          ? "That is not it."
          : state === "error"
            ? "Something went wrong checking that — try again."
            : "No password?"}{" "}
        <a className={styles.link} href={`mailto:${site.email}`}>
          Email me
        </a>
        {linkedin ? (
          <>
            {" or "}
            <a className={styles.link} href={linkedin} target="_blank" rel="noreferrer">
              connect with me on LinkedIn
            </a>
          </>
        ) : null}
        .
      </p>
    </>
  );
}
