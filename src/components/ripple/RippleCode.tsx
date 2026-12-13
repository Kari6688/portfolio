"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { highlight } from "sugar-high";
import { SNIPPET_FORMATS, generateSnippet, type SnippetFormat } from "./snippet";
import type { FieldParams } from "./types";
import styles from "./ripple.module.css";

/**
 * The field as copy-paste code, over the field itself: HTML or React,
 * copy top right, back at the bottom. Escape goes back to the field
 * rather than shutting the day.
 */
export default function RippleCode({ params, onClose }: { params: FieldParams; onClose: () => void }) {
  const [format, setFormat] = useState<SnippetFormat>("HTML");
  const [copied, setCopied] = useState(false);
  const code = useMemo(() => generateSnippet(params, format), [params, format]);
  // sugar-high escapes the source; the input is our own generated code.
  const html = useMemo(() => highlight(code), [code]);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    first.current?.focus();
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the code stays selectable.
    }
  }

  return (
    <div
      className={styles.code}
      role="dialog"
      aria-label="The code"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className={styles.codeHead}>
        <div role="tablist" aria-label="Format" className={styles.tabs}>
          {SNIPPET_FORMATS.map((f, i) => (
            <button
              key={f}
              ref={i === 0 ? first : undefined}
              type="button"
              role="tab"
              aria-selected={f === format}
              className={styles.tab}
              onClick={() => setFormat(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <button type="button" className={styles.copy} onClick={copy} aria-label={copied ? "Copied" : "Copy code"}>
          {copied ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect width="14" height="14" x="8" y="8" rx="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
          )}
        </button>
      </div>
      <pre className={styles.pre}>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
      <div className={styles.codeFoot}>
        <p className={styles.codeNote}>{format === "HTML" ? "One file. Open it in a browser." : "One component. No dependencies."}</p>
        <button type="button" className={styles.codeButton} onClick={onClose}>
          Back to the field
        </button>
      </div>
    </div>
  );
}
