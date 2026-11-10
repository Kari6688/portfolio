"use client";

import { useEffect, useRef, useState } from "react";
import GateForm from "@/components/internal/GateForm";
import { internal } from "@/data/work";
import { internalTools } from "@/data/internal-tools";
import styles from "./home.module.css";

/**
 * The gated card: a folder of internal tools, standing on a painting.
 *
 * The folder used to be two exported drawings crossfading into each
 * other, which could only ever be a cut between two pictures — the files
 * did not move, they were replaced by a drawing of them somewhere else.
 * It is layered now, on the art's own 573×567 stage: the folder's two
 * panels are Karima's exported pieces, and the files between them are
 * drawn here so their names are live text off the same data as the page
 * behind the password — the exported files have the old names baked
 * into them as outlines. Under the pointer each file rises out of the
 * pocket and turns a little further than the one behind it, on an
 * overshooting curve and a short stagger, so the set fans rather than
 * slides.
 *
 * There is no page behind it without a password. The work is a client's,
 * so the card opens the ask — and says so before the click, with the
 * lock on the folder itself.
 */
export default function InternalTools({ delay = 0 }: { delay?: number }) {
  const [open, setOpen] = useState(false);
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

  const names = internalTools.map((t) => t.name).join(", ");

  return (
    <>
      <button
        type="button"
        ref={openerRef}
        className={`${styles.card} ${styles.vault} ${styles.enter}`}
        style={{ ["--d" as string]: `${delay}ms` }}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${internal.client} ${internal.title} — ${names} — password required`}
      >
        <span className={styles.cardInner}>
          <span className={styles.cardBody}>
            {/* eslint-disable @next/next/no-img-element */}
            <img
              className={styles.vaultGround}
              src="/img/home/painting.webp"
              alt=""
              aria-hidden="true"
            />

            {/* The one thing the folder does not say about itself. It
                waits for the pointer like the tags on the other cards,
                in the same chip. */}
            <span className={styles.tagRow} aria-hidden="true">
              <span className={`${styles.tag} bit`}>Built with AI</span>
            </span>

            {/* Bottom to top: the pocket's back, the two files in it,
                then the front panel over them. The panels are Karima's
                exported pieces; the files are drawn here so their names
                are live text off the same data as the page. */}
            <span className={styles.vaultArt} aria-hidden="true">
              <img className={styles.folderBack} src="/img/home/folder-back.svg" alt="" />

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

              <img className={styles.folderFront} src="/img/home/folder-front.svg" alt="" />
            </span>
            {/* eslint-enable @next/next/no-img-element */}
          </span>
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

            <GateForm />
          </div>
        </div>
      ) : null}
    </>
  );
}
