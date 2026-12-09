"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { CheckIcon, CloseIcon, LinkIcon, MoreIcon, ShareIcon, targets, useCopy, useDismiss, useNativeShare } from "./targets";
import styles from "./share.module.css";

/**
 * Fan — no menu at all.
 *
 * The button opens out sideways into the places it can go, a row of
 * round buttons that come out from behind it, nearest first. Nothing
 * covers the page. Copy says "Copied" in a word above itself.
 */
export default function Fan() {
  const [open, setOpen] = useState(false);
  const { copied, copy } = useCopy();
  const native = useNativeShare();
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const still = useReducedMotion();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, [wrap]);

  /* Right to left: the one next to the button is out first. */
  type Item = { id: string; label: string; Icon: () => React.JSX.Element; href?: string; onClick?: () => void };
  const row: Item[] = [
    { id: "copy", label: copied ? "Copied" : "Copy link", onClick: () => void copy(), Icon: copied ? CheckIcon : LinkIcon },
    ...targets.map((t) => ({ id: t.id, label: t.label, href: t.href, Icon: t.Icon })),
    ...(native.can ? [{ id: "more", label: "More", onClick: () => void native.open(), Icon: MoreIcon }] : []),
  ];
  const n = row.length;

  return (
    <div ref={wrap} className={styles.fan} role="group" aria-label="Share">
      <AnimatePresence>
        {open &&
          row.map((r, i) => {
            const fromButton = n - i; /* distance from the trigger */
            const body = (
              <>
                <r.Icon />
                {r.id === "copy" && (
                  <AnimatePresence>
                    {copied && (
                      <motion.span
                        className={styles.fanSaid}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                      >
                        Copied
                      </motion.span>
                    )}
                  </AnimatePresence>
                )}
              </>
            );
            const anim = {
              initial: still ? { opacity: 0 } : { opacity: 0, scale: 0.5, x: 10 * fromButton },
              animate: { opacity: 1, scale: 1, x: 0, transition: { type: "spring" as const, visualDuration: 0.28, bounce: 0.15, delay: still ? 0 : (fromButton - 1) * 0.025 } },
              exit: { opacity: 0, scale: still ? 1 : 0.6, x: still ? 0 : 6 * fromButton, transition: { duration: 0.12, ease: "easeOut" as const } },
            };
            return r.href ? (
              <motion.a key={r.id} {...anim} className={styles.fanItem} href={r.href} target="_blank" rel="noreferrer" aria-label={r.label} data-label={r.label}>
                {body}
              </motion.a>
            ) : (
              <motion.button key={r.id} {...anim} className={styles.fanItem} onClick={r.onClick} aria-label={r.label} data-label={r.label}>
                {body}
              </motion.button>
            );
          })}
      </AnimatePresence>
      <button
        ref={trigger}
        className={`${styles.shareBtn} ${open ? styles.fanOpen : ""}`}
        aria-expanded={open}
        aria-label={open ? "Close share" : "Share"}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.fanGlyph}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={open ? "x" : "s"}
              className={styles.swap}
              initial={{ opacity: 0, rotate: still ? 0 : -45, scale: 0.8 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: still ? 0 : 45, scale: 0.8 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {open ? <CloseIcon /> : <ShareIcon />}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className={styles.fanWord}>Share</span>
      </button>
    </div>
  );
}
