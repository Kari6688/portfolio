"use client";

import { useRef, useState } from "react";
import { internal } from "@/data/work";
import { site } from "@/data/site";
import styles from "./home.module.css";

/**
 * The gated card: a folder of internal tools, standing on a painting.
 *
 * Two folder states, both drawn in Figma and exported whole. At rest the
 * two files sit squared up behind the folder; under the pointer they fan
 * out and lift. Swapping one image for the other would cut — so both are
 * in the card at once, stacked, and the hover crossfades between them
 * while the whole group rises. The art does the fanning; the CSS only
 * decides which of the two is showing and how fast.
 *
 * There is no page behind it. The work is a client's and still under
 * wraps, so the card opens a password prompt instead of a link — and
 * says so before the click, with the lock on the folder itself.
 */
export default function InternalTools({ delay = 0 }: { delay?: number }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [wrong, setWrong] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  /*
    No password is checked here, and none can be. Anything this file
    could compare against ships to the browser with it, so a gate built
    in the client is a sign on a door rather than a lock. What it does is
    take the request and say it has been seen; the way in is to ask her.
  */
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setWrong(true);
  };

  const close = () => {
    setOpen(false);
    setWrong(false);
    setPw("");
  };

  return (
    <>
      <button
        type="button"
        className={`${styles.card} ${styles.vault} ${styles.enter}`}
        style={{ ["--d" as string]: `${delay}ms` }}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${internal.client} ${internal.title} — password required`}
      >
        <span className={styles.cardInner}>
          <span className={styles.cardBody}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.vaultGround}
              src="/img/home/painting.webp"
              alt=""
              aria-hidden="true"
            />

            <span className={styles.vaultArt}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={`${styles.vaultFolder} ${styles.vaultShut}`}
                src="/img/home/folder.svg"
                alt={internal.alt}
                loading="lazy"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={`${styles.vaultFolder} ${styles.vaultOpen}`}
                src="/img/home/folder-open.svg"
                alt=""
                aria-hidden="true"
                loading="lazy"
              />
            </span>
          </span>

          <span className={`${styles.handle} ${styles.handleTL}`} />
          <span className={`${styles.handle} ${styles.handleTR}`} />
          <span className={`${styles.handle} ${styles.handleBL}`} />
          <span className={`${styles.handle} ${styles.handleBR}`} />
        </span>
      </button>

      {open ? (
        <div
          className={styles.gate}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gate-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className={styles.gatePanel}>
            <button
              type="button"
              className={`${styles.gateClose} bit`}
              onClick={close}
              aria-label="Close"
            >
              Close
            </button>

            <p id="gate-title" className={styles.gateTitle}>
              This project needs a password
            </p>

            <form className={styles.gateForm} onSubmit={submit}>
              <label className="visually-hidden" htmlFor="gate-pw">
                Password
              </label>
              <input
                id="gate-pw"
                ref={inputRef}
                className={styles.gateInput}
                type="password"
                value={pw}
                autoFocus
                onChange={(e) => {
                  setPw(e.target.value);
                  setWrong(false);
                }}
                placeholder="Password"
              />
              <button type="submit" className={`${styles.gateGo} bit`}>
                Enter
              </button>
            </form>

            {/* Said plainly rather than as a failure: there is no
                password this page could accept, so the honest answer to
                a wrong one is the same as the answer to any other. */}
            <p className={styles.gateNote} role={wrong ? "status" : undefined}>
              {wrong
                ? "That is not it — the work is a client's, so the way in is to ask."
                : "No password?"}{" "}
              <a
                className={styles.gateLink}
                href={`mailto:${site.email}`}
              >
                Email me
              </a>
              {" or "}
              <a
                className={styles.gateLink}
                href={site.links.find((l) => l.label === "Linkedin")?.href}
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn
              </a>
              .
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
