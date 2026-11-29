"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { site } from "@/data/site";
import Corner from "@/components/shell/Corner";
import Star from "@/components/shell/Star";
import styles from "./cmdk.module.css";

type Item = {
  id: string;
  label: string;
  /** Printed shortcut, and the key that runs it while the menu is open. */
  hint: string;
  key?: string;
  group: "Pages" | "Actions" | "Coming soon";
  run?: () => void | Promise<void>;
  soon?: boolean;
};

type Ctx = { open: () => void; close: () => void; toggle: () => void };

const CommandMenuContext = createContext<Ctx | null>(null);

export function useCommandMenu() {
  const ctx = useContext(CommandMenuContext);
  if (!ctx) throw new Error("useCommandMenu must be used inside CommandMenuProvider");
  return ctx;
}

const GROUPS = ["Pages", "Actions", "Coming soon"] as const;

export function CommandMenuProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => setMounted(true), []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1400);
  }, []);

  const doClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setQuery("");
      setCursor(0);
      restoreFocusRef.current?.focus?.();
    }, 170);
  }, []);

  const doOpen = useCallback(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement;
    setClosing(false);
    setOpen(true);
  }, []);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      doClose();
      router.push(href);
    };
    return [
      { id: "work", label: "Work", hint: "[W]", key: "w", group: "Pages", run: go("/") },
      { id: "kitchen", label: "Kitchen", hint: "[K]", key: "k", group: "Pages", run: go("/kitchen") },
      { id: "about", label: "About", hint: "[A]", key: "a", group: "Pages", run: go("/about") },
      { id: "brand", label: "Brand", hint: "[B]", key: "b", group: "Pages", run: go("/brand") },
      { id: "library", label: "Library", hint: "[L]", key: "l", group: "Pages", run: go("/library") },
      {
        id: "advent",
        label: "25 interactions",
        hint: "[2]",
        key: "2",
        group: "Pages",
        run: go("/25"),
      },
      {
        id: "resume",
        label: "Download resume",
        hint: "[R]",
        key: "r",
        group: "Actions",
        run: () => {
          window.open("/resume.pdf", "_blank", "noopener");
          doClose();
        },
      },
      {
        id: "email",
        label: "Copy email",
        hint: "[E]",
        key: "e",
        group: "Actions",
        run: async () => {
          try {
            await navigator.clipboard.writeText(site.email);
            flash("Email copied");
          } catch {
            flash(site.email);
          }
        },
      },
      { id: "karillm", label: "Ask KariLLM", hint: "[/K]", group: "Coming soon", soon: true },
      { id: "annotate", label: "Annotation mode", hint: "[/A]", group: "Coming soon", soon: true },
      { id: "recruiter", label: "Recruiter mode", hint: "[/R]", group: "Coming soon", soon: true },
    ];
  }, [doClose, flash, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q),
    );
  }, [items, query]);

  const runnable = useMemo(() => filtered.filter((i) => !i.soon), [filtered]);

  useEffect(() => setCursor(0), [query]);

  /* --------------------------------------------------- global shortcut */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (open) doClose();
        else doOpen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, doOpen, doClose]);

  /* ------------------------------------------------- in-menu shortcuts */
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        doClose();
        return;
      }
      if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
        e.preventDefault();
        setCursor((c) => (runnable.length ? (c + 1) % runnable.length : 0));
        return;
      }
      if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
        e.preventDefault();
        setCursor((c) => (runnable.length ? (c - 1 + runnable.length) % runnable.length : 0));
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        void runnable[cursor]?.run?.();
        return;
      }
      // Bare letter shortcuts only apply when not filtering.
      if (!query && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) {
        const hit = items.find((i) => i.key === e.key.toLowerCase() && i.run);
        if (hit) {
          e.preventDefault();
          void hit.run?.();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, cursor, runnable, items, query, doClose]);

  /* -------------------------------------------------------- body lock */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const ctx = useMemo<Ctx>(
    () => ({
      open: doOpen,
      close: doClose,
      toggle: () => (open ? doClose() : doOpen()),
    }),
    [doOpen, doClose, open],
  );

  return (
    <CommandMenuContext.Provider value={ctx}>
      {children}

      {mounted && open ? (
        <div
          className={`${styles.backdrop} ${closing ? styles.backdropOut : ""}`}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) doClose();
          }}
        >
          <div
            className={`${styles.panel} ${closing ? styles.panelOut : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
          >
            <div className={styles.header}>
              <Star size={7} />
              {toast ? (
                <p className={`${styles.toast} bit bit-14`}>{toast}</p>
              ) : (
                <input
                  ref={inputRef}
                  className={styles.input}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={site.name}
                  aria-label="Search commands"
                  autoComplete="off"
                  spellCheck={false}
                />
              )}
            </div>

            <div className={styles.scroll}>
              {GROUPS.map((group) => {
                const rows = filtered.filter((i) => i.group === group);
                if (!rows.length) return null;
                return (
                  <section className={styles.group} key={group}>
                    <div className={`${styles.groupHead} bit bit-14`}>
                      {group}
                      <span className={styles.rule} />
                    </div>
                    {rows.map((item) => {
                      const idx = runnable.indexOf(item);
                      const active = idx >= 0 && idx === cursor;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={item.soon}
                          className={`${styles.item} bit bit-14 ${
                            item.soon ? styles.itemSoon : ""
                          } ${active ? styles.itemActive : ""}`}
                          onPointerEnter={() => idx >= 0 && setCursor(idx)}
                          onClick={() => void item.run?.()}
                        >
                          <Corner className={styles.itemElbow} />
                          <span className={styles.itemLabel}>{item.label}</span>
                          <span className={styles.itemKey}>{item.hint}</span>
                        </button>
                      );
                    })}
                  </section>
                );
              })}

              {!filtered.length ? (
                <p className={`${styles.empty} bit bit-14`}>Nothing matches “{query}”</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </CommandMenuContext.Provider>
  );
}
