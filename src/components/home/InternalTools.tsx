"use client";

import { useEffect, useRef, useState } from "react";
import GateForm from "@/components/internal/GateForm";
import { internal } from "@/data/work";
import { internalTools } from "@/data/internal-tools";
import styles from "./home.module.css";

/* The folder, from the Figma art: a back panel with the tab, and a front
   panel 52 units lower, both on the same 573×567 box. The files live in
   the pocket between them. */
const BACK =
  "M29 200c0-23.196 18.804-42 42-42h119.007a42 42 0 0 1 32.27 15.118l7.716 9.264a42 42 0 0 0 32.271 15.118H510c23.196 0 42 18.804 42 42V473c0 23.196-18.804 42-42 42H71c-23.196 0-42-18.804-42-42z";
const FRONT =
  "M29 252c0-23.196 18.804-42 42-42h119.007a42 42 0 0 1 32.27 15.118l7.716 9.264a42 42 0 0 0 32.271 15.118H510c23.196 0 42 18.804 42 42V525c0 23.196-18.804 42-42 42H71c-23.196 0-42-18.804-42-42z";

/**
 * The gated card: a folder of internal tools, standing on a painting.
 *
 * The folder used to be two exported images crossfading into each other,
 * which could only ever be a cut between two drawings — the files did not
 * move, they were replaced by a picture of them somewhere else. So the
 * folder is drawn here instead: two panels from the Figma art with the
 * files as real elements in the pocket between them. Under the pointer
 * each one rises out and turns a little further than the one behind it,
 * on an overshooting curve and a short stagger, so the set fans rather
 * than slides. The files carry their own names as text, which also means
 * the card says what is in it to a search engine and a screen reader.
 *
 * There is no page behind it without a password. The work is a client's,
 * so the card opens the ask — and says so before the click, with the lock
 * on the folder itself.
 */
export default function InternalTools({ delay = 0 }: { delay?: number }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  /* Escape closes it, and focus goes back to the card that opened it —
     otherwise the tab order restarts at the top of the page. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    openerRef.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        ref={openerRef}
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
              <svg
                className={styles.folderPanel}
                viewBox="0 0 573 567"
                aria-hidden="true"
                focusable="false"
              >
                <path fill="#846EFF" d={BACK} />
              </svg>

              <span className={styles.files}>
                {internalTools.map((tool, i) => (
                  <span
                    key={tool.slug}
                    className={styles.file}
                    style={{ ["--i" as string]: String(i) }}
                  >
                    <span className={styles.fileName}>{tool.name}</span>
                  </span>
                ))}
              </span>

              <svg
                className={`${styles.folderPanel} ${styles.folderFront}`}
                viewBox="0 0 573 567"
                aria-hidden="true"
                focusable="false"
              >
                <path fill="#2600FF" d={FRONT} />
              </svg>

              <span className={styles.folderLabel} aria-hidden="true">
                {internal.client}
                <br />
                {internal.title}
              </span>

              <svg
                className={styles.folderLock}
                viewBox="0 0 18 22"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M4.4 9V6.1a4.6 4.6 0 0 1 9.2 0V9"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <rect
                  x="1.1"
                  y="9"
                  width="15.8"
                  height="11.9"
                  rx="2.4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  fill="none"
                />
                <circle cx="9" cy="14.9" r="1.5" fill="currentColor" />
              </svg>
            </span>
          </span>
        </span>
      </button>

      {open ? (
        <div
          className={styles.gate}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gate-title"
          ref={panelRef}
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

            <GateForm />
          </div>
        </div>
      ) : null}
    </>
  );
}
