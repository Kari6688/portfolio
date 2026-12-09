"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** The thing being shared: day 6 of the wall. */
export const share = {
  title: "A search bar that reads ahead",
  text: "A prompt bar that reads along as you type: a word that points at a file or a skill lights up, and the thing itself comes up on the bar's edge.",
  url: "https://karidesign.studio/31/6",
  host: "karidesign.studio",
  image: "/img/search/tile.webp",
};

export type Target = {
  id: string;
  label: string;
  href: string;
  Icon: () => React.JSX.Element;
};

const enc = encodeURIComponent;
const line = `${share.title}, day 6 of 31 interactions in December`;

const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const LinkIcon = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    <path {...s} d="M8.5 11.5a3 3 0 0 0 4.24 0l2.5-2.5a3 3 0 0 0-4.24-4.24l-.75.75" />
    <path {...s} d="M11.5 8.5a3 3 0 0 0-4.24 0l-2.5 2.5a3 3 0 0 0 4.24 4.24l.75-.75" />
  </svg>
);

export const CheckIcon = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    <path {...s} strokeWidth={1.8} d="m5 10.5 3.2 3L15 6.5" />
  </svg>
);

export const ShareIcon = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path {...s} d="M10 12.5V3.5M6.5 7 10 3.5 13.5 7" />
    <path {...s} d="M6 10H5a1.5 1.5 0 0 0-1.5 1.5v4A1.5 1.5 0 0 0 5 17h10a1.5 1.5 0 0 0 1.5-1.5v-4A1.5 1.5 0 0 0 15 10h-1" />
  </svg>
);

export const CloseIcon = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path {...s} d="m5.5 5.5 9 9m0-9-9 9" />
  </svg>
);

export const MoreIcon = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    <circle cx="5" cy="10" r="1.4" fill="currentColor" />
    <circle cx="10" cy="10" r="1.4" fill="currentColor" />
    <circle cx="15" cy="10" r="1.4" fill="currentColor" />
  </svg>
);

export const targets: Target[] = [
  {
    id: "x",
    label: "X",
    href: `https://x.com/intent/post?text=${enc(line)}&url=${enc(share.url)}`,
    Icon: () => (
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <path fill="currentColor" d="M11.7 8.8 17.3 2.5h-1.4L11.1 8 7.3 2.5H2.8l5.9 8.5-5.9 6.5h1.4l5.1-5.8 4.1 5.8h4.5l-6.2-8.7Zm-1.8 2-.6-.8-4.7-6.6h2l3.8 5.4.6.8 5 7h-2l-4.1-5.8Z" />
      </svg>
    ),
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(share.url)}`,
    Icon: () => (
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <path fill="currentColor" d="M4.2 7.3h2.7V16H4.2V7.3Zm1.4-4.3a1.6 1.6 0 1 1 0 3.1 1.6 1.6 0 0 1 0-3.1ZM8.6 7.3h2.6v1.2c.4-.7 1.3-1.4 2.6-1.4 2.8 0 3.3 1.8 3.3 4.2V16h-2.7v-4.2c0-1 0-2.3-1.4-2.3s-1.6 1.1-1.6 2.2V16H8.6V7.3Z" />
      </svg>
    ),
  },
  {
    id: "bluesky",
    label: "Bluesky",
    href: `https://bsky.app/intent/compose?text=${enc(`${line} ${share.url}`)}`,
    Icon: () => (
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <path fill="currentColor" d="M5.6 3.9C7.4 5.3 9.4 8 10 9.5c.6-1.5 2.6-4.2 4.4-5.6 1.3-1 3.5-1.8 3.5.7 0 .5-.3 4.2-.5 4.8-.6 2.1-2.8 2.7-4.8 2.3 3.5.6 4.4 2.6 2.4 4.5-3.6 3.8-5.2-1-5-1.8-.2.8-1.4 5.6-5 1.8-2-1.9-1.1-3.9 2.4-4.5-2 .4-4.2-.2-4.8-2.3-.2-.6-.5-4.3-.5-4.8 0-2.5 2.2-1.7 3.5-.7Z" />
      </svg>
    ),
  },
  {
    id: "email",
    label: "Email",
    href: `mailto:?subject=${enc(share.title)}&body=${enc(`${share.text}\n\n${share.url}`)}`,
    Icon: () => (
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <rect {...s} x="2.75" y="4.5" width="14.5" height="11" rx="2" />
        <path {...s} d="m3.5 6 6.5 5 6.5-5" />
      </svg>
    ),
  },
];

/**
 * Copy the link, and say so for a moment. Calling it again while it
 * says so starts the moment over rather than stacking timers.
 */
export function useCopy(ms = 1600) {
  const [copied, setCopied] = useState(false);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(share.url);
    } catch {
      /* No clipboard: select-and-copy by hand is still there in the field. */
      return false;
    }
    setCopied(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setCopied(false), ms);
    return true;
  }, [ms]);
  return { copied, copy };
}

/** The system share sheet, on the devices that have one worth using. */
export function useNativeShare() {
  const [can, setCan] = useState(false);
  useEffect(() => {
    setCan(typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches);
  }, []);
  const open = useCallback(async () => {
    try {
      await navigator.share({ title: share.title, text: share.text, url: share.url });
    } catch {
      /* Dismissed. */
    }
  }, []);
  return { can, open };
}

/** Close on Escape and on a press outside `ref`. */
export function useDismiss(open: boolean, close: () => void, refs: React.RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onDown = (e: PointerEvent) => {
      if (refs.some((r) => r.current?.contains(e.target as Node))) return;
      close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close, refs]);
}
