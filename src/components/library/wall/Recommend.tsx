"use client";

import { useState, type FormEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import { ArrowUp, Plus } from "lucide-react";
import { post } from "./ask";
import styles from "./wall.module.css";

/** Anyone can send her a book. Only she sees what was sent. */
export default function Recommend() {
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState("");
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [error, setError] = useState("");

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || state === "busy") return;
    setState("busy");
    setError("");
    try {
      await post("/api/library/recommend", { title, from });
      setState("sent");
      setTitle("");
    } catch (err) {
      setError((err as Error).message);
      setState("");
    }
  };

  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (open) {
          setState("");
          setError("");
        }
      }}
    >
      <Popover.Trigger className={styles.plus} aria-label="Recommend a book">
        <Plus aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className={styles.float} side="bottom" align="end" sideOffset={10} collisionPadding={16}>
          <Popover.Popup className={styles.suggest}>
            {state === "sent" ? (
              <div role="status">
                <Popover.Title className={styles.suggestTitle}>Thank you!</Popover.Title>
                <p className={styles.quiet}>It’s on its way to me.</p>
                <button type="button" className={styles.textButton} onClick={() => setState("")}>
                  Send another
                </button>
              </div>
            ) : (
              <form onSubmit={send}>
                <Popover.Title className={styles.suggestTitle}>What should I read next?</Popover.Title>
                <p className={styles.quiet}>Only I see what you send.</p>
                <input
                  className={styles.input}
                  value={title}
                  maxLength={200}
                  required
                  aria-label="Book title"
                  placeholder="Book title"
                  autoComplete="off"
                  onChange={(e) => setTitle(e.target.value)}
                />
                <div className={styles.suggestRow}>
                  <input
                    className={styles.input}
                    value={from}
                    maxLength={80}
                    aria-label="Your name, optional"
                    placeholder="Your name (optional)"
                    autoComplete="name"
                    onChange={(e) => setFrom(e.target.value)}
                  />
                  <button
                    type="submit"
                    className={styles.send}
                    aria-label="Send"
                    disabled={!title.trim() || state === "busy"}
                  >
                    <ArrowUp aria-hidden="true" />
                  </button>
                </div>
                {error ? <p className={styles.error} role="alert">{error}</p> : null}
              </form>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
