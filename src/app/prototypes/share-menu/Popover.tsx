"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, LinkIcon, MoreIcon, ShareIcon, targets, useCopy, useDismiss, useNativeShare } from "./targets";
import styles from "./share.module.css";

/**
 * Popover — a quiet list under the button.
 *
 * The share menu everyone already knows: a short list anchored to the
 * button, growing out of its corner. Copy is first because it is what
 * most people want, and it answers in place without closing the menu.
 */
export default function Popover() {
  const [open, setOpen] = useState(false);
  const { copied, copy } = useCopy();
  const native = useNativeShare();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();

  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);
  useDismiss(open, close, [trigger, menu]);

  /* First item takes focus on open, so arrows work straight away. */
  useEffect(() => {
    if (open) menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  }, [open]);

  const onKey = (e: React.KeyboardEvent) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else if (e.key === "Home") items[0]?.focus();
    else if (e.key === "End") items[items.length - 1]?.focus();
    else if (e.key === "Tab") setOpen(false);
    else return;
    e.preventDefault();
  };

  return (
    <div className={styles.popWrap}>
      <button
        ref={trigger}
        className={styles.shareBtn}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <ShareIcon />
        Share
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menu}
            role="menu"
            aria-label="Share"
            className={styles.popMenu}
            onKeyDown={onKey}
            initial={still ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] } }}
            exit={{ opacity: 0, scale: still ? 1 : 0.98, transition: { duration: 0.1, ease: "easeOut" } }}
          >
            <button role="menuitem" className={styles.popItem} onClick={() => void copy()}>
              <span className={styles.popIcon}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={copied ? "y" : "n"}
                    className={styles.swap}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.14, ease: "easeOut" }}
                  >
                    {copied ? <CheckIcon /> : <LinkIcon />}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span>{copied ? "Copied" : "Copy link"}</span>
              <span className={styles.popHint}>{copied ? "" : "karidesign.studio/31/6"}</span>
            </button>
            <div className={styles.popRule} role="separator" />
            {targets.map(({ id, label, href, Icon }) => (
              <a key={id} role="menuitem" className={styles.popItem} href={href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
                <span className={styles.popIcon}>
                  <Icon />
                </span>
                <span>{label}</span>
              </a>
            ))}
            {native.can && (
              <button role="menuitem" className={styles.popItem} onClick={() => void native.open()}>
                <span className={styles.popIcon}>
                  <MoreIcon />
                </span>
                <span>More…</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
