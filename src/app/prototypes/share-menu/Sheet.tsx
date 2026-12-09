"use client";

import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, CloseIcon, MoreIcon, ShareIcon, share, targets, useCopy, useNativeShare } from "./targets";
import styles from "./share.module.css";

/**
 * Preview — show them what they are sending.
 *
 * A dialog that leads with the link card the other person will see, then
 * the link itself with a copy button, then where else it can go. On a
 * phone it is a sheet from the bottom that a flick puts away.
 */
export default function Sheet() {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { copied, copy } = useCopy();
  const native = useNativeShare();
  const trigger = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    setMounted(true);
    const mq = matchMedia("(max-width: 640px)");
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = was;
    };
  }, [open, close]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) close();
  };

  const enter = phone
    ? { initial: { y: "100%" }, animate: { y: 0, transition: { duration: 0.32, ease: [0.32, 0.72, 0, 1] } }, exit: { y: "100%", transition: { duration: 0.22, ease: [0.32, 0.72, 0, 1] } } }
    : { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }, exit: { opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: "easeOut" } } };
  const calm = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };

  return (
    <>
      <button ref={trigger} className={styles.shareBtn} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <ShareIcon />
        Share
      </button>
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className={styles.sheetLayer}>
                <motion.div
                  className={styles.scrim}
                  onClick={close}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="share-sheet-title"
                  className={styles.sheet}
                  {...(still ? calm : enter)}
                  drag={phone && !still ? "y" : false}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0.05, bottom: 0.8 }}
                  onDragEnd={onDragEnd}
                >
                  {phone && <span className={styles.grab} aria-hidden="true" />}
                  <div className={styles.sheetHead}>
                    <h2 id="share-sheet-title">Share this day</h2>
                    <button className={styles.iconBtn} onClick={close} aria-label="Close">
                      <CloseIcon />
                    </button>
                  </div>

                  <div className={styles.preview}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={share.image} alt="" />
                    <div>
                      <p className={styles.previewHost}>{share.host}</p>
                      <p className={styles.previewTitle}>6/31 — {share.title}</p>
                      <p className={styles.previewText}>{share.text}</p>
                    </div>
                  </div>

                  <div className={styles.linkRow}>
                    <input readOnly value={share.url} aria-label="Link" onFocus={(e) => e.currentTarget.select()} />
                    <button ref={first} className={styles.copyBtn} data-copied={copied ? "" : undefined} onClick={() => void copy()}>
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={copied ? "y" : "n"}
                          className={styles.copyLabel}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.15, ease: "easeOut" }}
                        >
                          {copied ? (
                            <>
                              <CheckIcon /> Copied
                            </>
                          ) : (
                            "Copy"
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  </div>

                  <div className={styles.targetGrid}>
                    {targets.map(({ id, label, href, Icon }) => (
                      <a key={id} className={styles.target} href={href} target="_blank" rel="noreferrer">
                        <span className={styles.targetDisc}>
                          <Icon />
                        </span>
                        {label}
                      </a>
                    ))}
                    {native.can && (
                      <button className={styles.target} onClick={() => void native.open()}>
                        <span className={styles.targetDisc}>
                          <MoreIcon />
                        </span>
                        More
                      </button>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
