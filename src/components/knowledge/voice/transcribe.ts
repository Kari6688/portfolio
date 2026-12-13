"use client";

import { canTranscribe } from "@/components/voice/audio";

/**
 * The browser's own speech recogniser, kept going for as long as the
 * recording is.
 *
 * It gives up on its own after a silence, so while it is meant to be
 * listening it is started again whenever it ends. What it is sure of is
 * kept; what it is still guessing is shown, and kept too if it never
 * firms up before the end. Where there is none (Firefox), or it is not
 * allowed, the transcript is simply typed.
 */

type Result = { isFinal: boolean; 0: { transcript: string } };
type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

export { canTranscribe };

export const tidy = (t: string) => {
  const s = t.replace(/\s+/g, " ").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : "";
};

const glue = (a: string, b: string) => (a && b ? `${a} ${b.trim()}` : a || b.trim());

export type Hearing = {
  /** Stop, and wait a moment for the last words to firm up. */
  finish(): Promise<string>;
  abort(): void;
};

/** Starts listening; `onWords` gets everything heard so far, sure and guessed. */
export function hear(onWords: (sure: string, guess: string) => void, onRefused?: () => void): Hearing | null {
  if (!canTranscribe()) return null;
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const R = (W.SpeechRecognition ?? W.webkitSpeechRecognition)!;

  let sure = "";
  let guess = "";
  let wanted = true;
  let r: Rec | null = null;
  let ended: (() => void) | null = null;
  let restarts = 0;

  const make = () => {
    const rec = new R();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    /* A session's results start again from nothing, so what earlier
       sessions were sure of is held apart and this one is added to it. */
    const before = sure;
    rec.onresult = (e) => {
      let s = "";
      let g = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) s = glue(s, res[0].transcript);
        else g = glue(g, res[0].transcript);
      }
      sure = glue(before, s);
      guess = g;
      onWords(sure, guess);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "language-not-supported") {
        wanted = false;
        onRefused?.();
      }
    };
    rec.onend = () => {
      if (rec !== r) return;
      if (wanted && restarts < 60) {
        restarts++;
        /* Something it was still guessing at when it stopped is as good as it gets. */
        if (guess) {
          sure = glue(sure, guess);
          guess = "";
        }
        try {
          make();
          return;
        } catch {
          /* fall through */
        }
      }
      r = null;
      ended?.();
    };
    r = rec;
    rec.start();
  };

  try {
    make();
  } catch {
    return null;
  }

  return {
    finish() {
      wanted = false;
      return new Promise((res) => {
        const give = () => res(tidy(glue(sure, guess)));
        if (!r) return give();
        const t = window.setTimeout(give, 1500);
        ended = () => {
          window.clearTimeout(t);
          give();
        };
        try {
          r.stop();
        } catch {
          give();
        }
      });
    },
    abort() {
      wanted = false;
      try {
        r?.abort();
      } catch {
        /* already */
      }
      r = null;
    },
  };
}
