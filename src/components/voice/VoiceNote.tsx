"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import BackLink from "@/components/shell/BackLink";
import styles from "./voice.module.css";
import { FRAME, PHRASE, SR, alternatives, clipId, frames, join, peaks, samplePhrase, sayWord, type Clip } from "./synth";
import { align, audio, canRecord, grain, listen, openMic, pitchOf, play, stopPlaying, trim, type Heard, type Mic } from "./audio";

/**
 * A voice note you edit like text.
 *
 * Hold to talk, and the voice is drawn as it arrives: a ribbon that
 * thickens when it is louder and lifts when it is higher, thinning to a
 * hairline in the pauses, with the words surfacing above it grey and
 * settling into ink once the recogniser is sure of them. Let go and the
 * ribbon folds into a transcript, each word carrying its own slice of
 * waveform underneath.
 *
 * From then on the words are the timeline. Tap one to listen from it;
 * drag across some to select them, and re-say them, swap them or delete
 * them, the way you would a sentence. The strip above is the whole note
 * as one waveform, and dragging along it scrubs, the sound coming in
 * grains under the finger.
 *
 * Where there is no microphone, or it is refused, a sample voice speaks
 * instead (./synth.ts), and a swap is re-spoken in that voice.
 */

type Phase = "record" | "edit";
type Source = "mic" | "sample";
/** A word above the ribbon: where it sits in frames, and how far it has faded in. */
type Label = { text: string; final: boolean; x: number; w: number; a: number; born: number };

const HOLD = 350; /* ms: a press longer than this is a hold, and letting go ends the take. */

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function fit(cv: HTMLCanvasElement) {
  const r = cv.getBoundingClientRect();
  const d = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(1, Math.round(r.width * d));
  const H = Math.max(1, Math.round(r.height * d));
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  const g = cv.getContext("2d")!;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, r.width, r.height);
  return [g, r.width, r.height] as const;
}

/** A waveform as rounded bars from precomputed peaks. */
function bars(g: CanvasRenderingContext2D, pk: Float32Array, x: number, y: number, w: number, h: number, col: string) {
  const n = pk.length;
  const step = w / n;
  g.fillStyle = col;
  for (let k = 0; k < n; k++) {
    const bh = Math.max(1.5, Math.min(1, pk[k] * 1.2) * h);
    g.beginPath();
    g.roundRect(x + k * step, y + (h - bh) / 2, Math.max(1, step - 1.25), bh, 1);
    g.fill();
  }
}

const INK = "#111111";
const BLUE = "#2600ff";
const MUTE = "#c9c6c2";

export default function VoiceNote({ embedded = false, still = false }: { embedded?: boolean; still?: boolean }) {
  const [phase, setPhase] = useState<Phase>("record");
  const [words, setWords] = useState<Clip[]>([]);
  const [source, setSource] = useState<Source>("mic");
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [hist, setHist] = useState<Clip[][]>([]);
  const [taking, setTaking] = useState<"" | "note" | "resay">("");
  const [playing, setPlaying] = useState(false);
  const [folding, setFolding] = useState(false);
  const [notice, setNotice] = useState("");
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const [typed, setTyped] = useState("");
  const [hasMic, setHasMic] = useState(true);

  const ribbonRef = useRef<HTMLCanvasElement>(null);
  const holdRef = useRef<HTMLButtonElement>(null);
  const stripRef = useRef<HTMLCanvasElement>(null);
  const txRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);

  /* The take in progress, drawn sixty times a second, so kept out of React. */
  const R = useRef({ rms: [] as number[], f0: [] as number[], labels: [] as Label[], top: 0.02, base: 0, lift: 0 });
  const mic = useRef<Mic | null>(null);
  const take = useRef<{
    kind: "mic" | "sample";
    pressedAt: number;
    held: boolean;
    rec: ReturnType<typeof listen>;
    raf: number;
    t0: number;
  } | null>(null);
  const sample = useRef<{ words: Clip[]; data: Float32Array; st: number[]; rms: Float32Array; f0: Float32Array } | null>(null);
  const pos = useRef<number | null>(null);
  const playRaf = useRef(0);
  const peakCache = useRef(new Map<string, Float32Array>());
  const calm = useRef(false);
  const pressing = useRef(false);
  const pending = useRef<{ from: number; to: number } | null>(null);

  const note = useMemo(() => join(words), [words]);
  const notePeaks = useRef<{ n: number; pk: Float32Array; data: Float32Array } | null>(null);

  useEffect(() => {
    calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setHasMic(canRecord());
    if (still) {
      setWords(samplePhrase());
      setPhase("edit");
      setSel([14, 15]);
    }
    return () => {
      stopPlaying();
      mic.current?.close();
      take.current?.rec?.abort();
    };
  }, [still]);

  /* ---- the ribbon ---------------------------------------------------- */

  const drawRibbon = useCallback(() => {
    const cv = ribbonRef.current;
    if (!cv) return;
    const [g, w, h] = fit(cv);
    const T = R.current;
    const mid = h * 0.62;
    const ppf = Math.max(1.1, Math.min(2.4, w / 330));
    const n = T.rms.length;
    const scroll = Math.max(0, n * ppf - (w - 56));
    const xOf = (k: number) => 28 + k * ppf - scroll;
    const live = taking === "note";

    g.fillStyle = "rgba(17,17,17,0.12)";
    g.fillRect(20, mid, w - 40, 1);

    if (n > 1) {
      const up: number[] = [];
      const dn: number[] = [];
      const xs: number[] = [];
      let lift = 0;
      const thick = h * 0.11;
      for (let k = 0; k < n; k++) {
        const x = xOf(k);
        let r = 0;
        for (let q = -3; q <= 3; q++) r += T.rms[Math.max(0, Math.min(n - 1, k + q))];
        r /= 7;
        const f = T.f0[k];
        const to = f && T.base ? Math.max(-1, Math.min(1, (f - T.base) / (T.base * 0.35))) * h * 0.06 : 0;
        lift += (to - lift) * 0.08;
        if (x < -8) continue;
        const th = 0.6 + Math.min(1, r / T.top) * thick;
        xs.push(x);
        up.push(mid - lift - th);
        dn.push(mid - lift + th);
      }
      if (xs.length > 1) {
        g.beginPath();
        g.moveTo(xs[0], up[0]);
        for (let i = 1; i < xs.length; i++) g.lineTo(xs[i], up[i]);
        for (let i = xs.length - 1; i >= 0; i--) g.lineTo(xs[i], dn[i]);
        g.closePath();
        g.fillStyle = INK;
        g.fill();
      }
      if (live && xs.length) {
        const k = n - 1;
        const x = xs[xs.length - 1];
        const y = (up[up.length - 1] + dn[dn.length - 1]) / 2;
        const lv = Math.min(1, T.rms[k] / T.top);
        g.fillStyle = BLUE;
        g.globalAlpha = 0.16;
        g.beginPath();
        g.arc(x, y, 9 + lv * thick * 1.2, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();
      }
    }

    const size = Math.max(15, Math.min(24, w / 22));
    g.font = `${size}px ${getComputedStyle(cv).fontFamily}`;
    g.textBaseline = "alphabetic";
    const now = performance.now();
    for (const L of T.labels) {
      const x = xOf(L.x);
      if (x + L.w < 0) continue;
      L.a = Math.min(1, (now - L.born) / 260);
      g.globalAlpha = L.a * (L.final ? 1 : 0.45);
      g.fillStyle = L.final ? INK : "#7d7873";
      g.fillText(L.text, x, mid - h * 0.2 + (1 - L.a) * 6);
    }
    g.globalAlpha = 1;
  }, [taking]);

  /** Put the words heard so far above the ribbon, each where it was heard. */
  const placeLabels = useCallback((heard: Heard[], xFor: (i: number) => number) => {
    const T = R.current;
    const cv = ribbonRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    const w = cv.getBoundingClientRect().width;
    const ppf = Math.max(1.1, Math.min(2.4, w / 330));
    const size = Math.max(15, Math.min(24, w / 22));
    g.font = `${size}px ${getComputedStyle(cv).fontFamily}`;
    heard.forEach((h, i) => {
      const L = T.labels[i];
      const tw = g.measureText(h.text).width;
      if (L) {
        L.final = h.final;
        if (L.text !== h.text) {
          L.text = h.text;
          L.w = tw;
        }
        return;
      }
      const prev = T.labels[i - 1];
      const after = prev ? prev.x + (prev.w + size * 0.4) / ppf : 0;
      T.labels.push({ text: h.text, final: h.final, x: Math.max(after, xFor(i)), w: tw, a: 0, born: performance.now() });
    });
    T.labels.length = Math.min(T.labels.length, heard.length);
  }, []);

  const resetRibbon = () => {
    R.current = { rms: [], f0: [], labels: [], top: 0.02, base: 0, lift: 0 };
  };

  /* ---- taking a note ------------------------------------------------- */

  const loadSample = () => {
    if (!sample.current) {
      const ws = samplePhrase();
      const { data, st } = join(ws);
      const rms = frames(data);
      const f0 = new Float32Array(rms.length);
      for (let k = 0; k < rms.length; k++) {
        if (rms[k] > 0.02) f0[k] = pitchOf(data.subarray(k * FRAME, k * FRAME + 1600), SR);
      }
      sample.current = { words: ws, data, st, rms, f0 };
    }
    return sample.current;
  };

  const finishTake = useCallback(async () => {
    const t = take.current;
    if (!t) return;
    cancelAnimationFrame(t.raf);
    take.current = null;
    let clips: Clip[] = [];
    let src: Source = "mic";
    if (t.kind === "sample") {
      src = "sample";
      stopPlaying();
      const S = sample.current!;
      const at = (audio().currentTime - t.t0) * SR;
      clips = S.words.filter((w, i) => S.st[i] + w.s.length <= at + 0.04 * SR).map((w) => ({ ...w }));
    } else if (mic.current) {
      const data = mic.current.stop();
      const said = (await t.rec?.finish()) ?? [];
      clips = align(data, frames(data), said);
    }
    setTaking("");
    if (!clips.length) {
      setNotice(t.kind === "sample" ? "Hold a little longer." : "I didn't hear anything. Hold the button and talk.");
      resetRibbon();
      drawRibbon();
      return;
    }
    setNotice("");
    pos.current = null;
    setFolding(true);
    setTimeout(
      () => {
        setWords(clips);
        setSource(src);
        setHist([]);
        setSel(null);
        setFresh(new Set(clips.map((c) => c.id)));
        setPhase("edit");
        setFolding(false);
      },
      calm.current ? 0 : 480,
    );
  }, [drawRibbon]);

  const startSample = useCallback(
    (pressedAt: number, held: boolean) => {
      const S = loadSample();
      resetRibbon();
      const T = R.current;
      /* Full thickness at the loudest few percent of it. */
      T.top = Array.from(S.rms).sort((a, b) => a - b)[Math.floor(S.rms.length * 0.97)] * 1.1;
      T.base = 180;
      setTaking("note");
      const t0 = play(S.data, 0, null, () => void finishTake());
      const shown = new Set<number>();
      const heard: Heard[] = [];
      const tick = () => {
        const tk = take.current;
        if (!tk) return;
        const at = audio().currentTime - t0;
        const to = Math.min(S.rms.length, Math.floor(at * 100));
        while (T.rms.length < to) {
          T.rms.push(S.rms[T.rms.length]);
          T.f0.push(S.f0[T.f0.length]);
        }
        let changed = false;
        S.words.forEach((w, i) => {
          const end = (S.st[i] + w.s.length) / SR;
          if (!shown.has(i) && end <= at - 0.12) {
            shown.add(i);
            heard.push({ text: w.text, final: false });
            changed = true;
          }
        });
        heard.forEach((h, i) => {
          const end = (S.st[i] + S.words[i].s.length) / SR;
          if (!h.final && at - end > 0.55) {
            h.final = true;
            changed = true;
          }
        });
        /* Each word sits over where it was said. */
        if (changed) placeLabels(heard, (i) => S.st[i] / FRAME);
        drawRibbon();
        tk.raf = requestAnimationFrame(tick);
      };
      take.current = { kind: "sample", pressedAt, held, rec: null, raf: 0, t0 };
      tick();
    },
    [drawRibbon, finishTake, placeLabels],
  );

  const startMic = useCallback(
    (pressedAt: number, held: boolean) => {
      const m = mic.current!;
      resetRibbon();
      const T = R.current;
      setTaking("note");
      let f0n = 0;
      m.start((rms, f0) => {
        T.rms.push(rms);
        T.f0.push(f0);
        T.top = Math.max(T.top * 0.9995, rms * 1.1);
        if (f0) {
          f0n++;
          T.base = T.base ? T.base + (f0 - T.base) / Math.min(f0n, 60) : f0;
        }
      });
      /* The recogniser is about half a second behind the voice. */
      const rec = listen((heard) => placeLabels(heard, () => T.rms.length - 45));
      const tick = () => {
        const tk = take.current;
        if (!tk) return;
        drawRibbon();
        tk.raf = requestAnimationFrame(tick);
      };
      take.current = { kind: "mic", pressedAt, held, rec, raf: 0, t0: 0 };
      tick();
    },
    [drawRibbon, placeLabels],
  );

  /** A permission prompt can swallow the release: if the finger is already up, carry on as a tap. */
  const letGo = () => {
    const tk = take.current as { held: boolean } | null;
    if (tk && !pressing.current) tk.held = false;
  };

  const pressHold = useCallback(async () => {
    if (take.current) {
      /* Recording after a tap: this press is the stop. */
      if (!take.current.held) void finishTake();
      return;
    }
    stopPlaying();
    setNotice("");
    const pressedAt = performance.now();
    pressing.current = true;
    if (!hasMic || source === "sample") {
      startSample(pressedAt, true);
      return;
    }
    if (!mic.current) {
      try {
        setNotice("Asking for the microphone…");
        mic.current = await openMic();
        setNotice("");
      } catch {
        setHasMic(false);
        setSource("sample");
        setNotice("No microphone, so a sample voice speaks instead.");
        startSample(pressedAt, pressing.current);
        letGo();
        return;
      }
    }
    startMic(pressedAt, pressing.current);
    letGo();
  }, [finishTake, hasMic, source, startMic, startSample]);

  const releaseHold = useCallback(() => {
    pressing.current = false;
    const t = take.current;
    if (!t || taking === "resay") return;
    if (performance.now() - t.pressedAt > HOLD && t.held) void finishTake();
    else t.held = false;
  }, [finishTake, taking]);

  const trySample = () => {
    if (take.current) return;
    setNotice("");
    setSource("sample");
    startSample(performance.now(), false);
  };

  /* ---- editing ------------------------------------------------------- */

  const drawNote = useCallback(
    (at: number | null) => {
      const tx = txRef.current;
      if (!tx) return;
      const sp = tx.querySelectorAll<HTMLElement>("[data-i]");
      sp.forEach((el) => {
        const i = Number(el.dataset.i);
        const w = words[i];
        const cv = el.querySelector("canvas");
        if (!w || !cv) return;
        const [g, cw, ch] = fit(cv);
        const n = Math.max(3, Math.floor(cw / 3.2));
        const key = `${w.id}:${n}`;
        let pk = peakCache.current.get(key);
        if (!pk) {
          pk = peaks(w.s, n);
          peakCache.current.set(key, pk);
        }
        const a = note.st[i];
        const b = a + w.s.length;
        const inSel = !!sel && i >= sel[0] && i <= sel[1];
        bars(g, pk, 0, 0, cw, ch, inSel ? BLUE : MUTE);
        const now = at != null && at >= a && at < b + w.gap;
        el.toggleAttribute("data-now", now);
        if (at != null && at >= a) {
          g.save();
          g.beginPath();
          g.rect(0, 0, Math.min(1, (at - a) / (b - a)) * cw, ch);
          g.clip();
          bars(g, pk, 0, 0, cw, ch, BLUE);
          g.restore();
        }
      });

      const cv = stripRef.current;
      if (cv) {
        const [g, sw, sh] = fit(cv);
        const n = Math.max(10, Math.floor(sw / 3.5));
        if (!notePeaks.current || notePeaks.current.n !== n || notePeaks.current.data !== note.data) {
          notePeaks.current = { n, pk: peaks(note.data, n), data: note.data };
        }
        const L = note.data.length || 1;
        if (sel) {
          const x0 = (note.st[sel[0]] / L) * sw;
          const x1 = ((note.st[sel[1]] + words[sel[1]].s.length) / L) * sw;
          g.fillStyle = "rgba(38,0,255,0.09)";
          g.beginPath();
          g.roundRect(x0 - 2, 0, x1 - x0 + 4, sh, 4);
          g.fill();
        }
        bars(g, notePeaks.current.pk, 0, 4, sw, sh - 8, "#bdb9b4");
        const p = at ?? 0;
        if (at != null) {
          g.save();
          g.beginPath();
          g.rect(0, 0, (p / L) * sw, sh);
          g.clip();
          bars(g, notePeaks.current.pk, 0, 4, sw, sh - 8, BLUE);
          g.restore();
          g.fillStyle = BLUE;
          g.fillRect((p / L) * sw - 1, 0, 2, sh);
        }
      }
      if (timeRef.current) {
        timeRef.current.textContent = at != null ? `${fmt(at / SR)} / ${fmt(note.data.length / SR)}` : fmt(note.data.length / SR);
      }
    },
    [note, sel, words],
  );

  const stopNote = useCallback(() => {
    stopPlaying();
    cancelAnimationFrame(playRaf.current);
    setPlaying(false);
  }, []);

  const hear = useCallback(
    (from: number, to: number | null = null) => {
      cancelAnimationFrame(playRaf.current);
      const data = note.data;
      const t0 = play(data, from, to, () => {
        cancelAnimationFrame(playRaf.current);
        setPlaying(false);
        pos.current = null;
        drawNote(null);
      });
      setPlaying(true);
      const tick = () => {
        const at = (audio().currentTime - t0) * SR;
        pos.current = at;
        drawNote(at);
        playRaf.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [drawNote, note],
  );

  useEffect(() => {
    if (phase !== "edit") return;
    const draw = () => drawNote(pos.current);
    draw();
    const ro = new ResizeObserver(draw);
    if (txRef.current) ro.observe(txRef.current);
    document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [phase, drawNote]);

  useEffect(() => {
    if (phase !== "record") return;
    const ro = new ResizeObserver(() => drawRibbon());
    if (ribbonRef.current) ro.observe(ribbonRef.current);
    return () => ro.disconnect();
  }, [phase, drawRibbon]);

  /** Replace the selection with these clips, and play it back in context. */
  const put = useCallback(
    (clips: Clip[]) => {
      if (!sel) return;
      stopNote();
      const [a, b] = sel;
      const next = [...words.slice(0, a), ...clips, ...words.slice(b + 1)];
      setHist((h) => [...h.slice(-30), words]);
      pos.current = null;
      setWords(next);
      setSel(null);
      setTyped("");
      setFresh(new Set(clips.map((c) => c.id)));
      if (!next.length) return;
      const J = join(next);
      const end = Math.min(next.length - 1, a + clips.length);
      pending.current = { from: J.st[Math.max(0, a - 2)], to: J.st[end] + next[end].s.length };
    },
    [sel, stopNote, words],
  );

  /* After an edit, play it back with a little either side, once the
     note it belongs to is the one on screen. */
  useEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const t = setTimeout(() => hear(p.from, p.to), 220);
    return () => clearTimeout(t);
  }, [hear]);

  const swap = (texts: string[]) => {
    if (!sel) return;
    const tail = words[sel[1]].text.match(/[.,!?]$/)?.[0] ?? "";
    put(
      texts.map((t, k) => {
        const tt = k === texts.length - 1 && tail && !/[.,!?]$/.test(t) ? t + tail : t;
        return sayWord(tt, sel[0] + k, PHRASE.length, hist.length * 7 + k);
      }),
    );
  };

  const resay = useCallback(async () => {
    if (!sel) return;
    if (take.current) {
      const t = take.current;
      take.current = null;
      cancelAnimationFrame(t.raf);
      const data = mic.current!.stop();
      const said = (await t.rec?.finish()) ?? [];
      setTaking("");
      holdRef.current?.style.removeProperty("--lv");
      const r = frames(data);
      const cut = trim(data, r);
      if (!cut) {
        setNotice("I didn't catch that. Try again.");
        return;
      }
      setNotice("");
      let clips = said.length ? align(cut, frames(cut), said) : [];
      if (!clips.length) {
        const old = words.slice(sel[0], sel[1] + 1).map((w) => w.text).join(" ");
        clips = [{ id: clipId(), text: old, s: cut, gap: 0 }];
      }
      clips[clips.length - 1].gap = Math.round(0.12 * SR);
      put(clips);
      return;
    }
    stopNote();
    if (!mic.current) {
      try {
        mic.current = await openMic();
      } catch {
        setHasMic(false);
        setNotice("The microphone isn't available.");
        return;
      }
    }
    setTaking("resay");
    let top = 0.02;
    mic.current.start((rms) => {
      top = Math.max(top * 0.999, rms);
      holdRef.current?.style.setProperty("--lv", String(Math.min(1, rms / top)));
    });
    const rec = listen(() => {});
    take.current = { kind: "mic", pressedAt: performance.now(), held: false, rec, raf: 0, t0: 0 };
  }, [put, sel, stopNote, words]);

  const undo = () => {
    const h = hist[hist.length - 1];
    if (!h) return;
    stopNote();
    setHist(hist.slice(0, -1));
    setWords(h);
    setSel(null);
    pos.current = null;
  };

  const newNote = () => {
    stopNote();
    pos.current = null;
    resetRibbon();
    setWords([]);
    setSel(null);
    setHist([]);
    setNotice("");
    setSource(hasMic ? "mic" : "sample");
    setPhase("record");
  };

  /* ---- pointing at words -------------------------------------------- */

  const drag = useRef<{ anchor: number; moved: boolean; timer: number } | null>(null);
  const wordAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-i]");
    return el && txRef.current?.contains(el) ? Number(el.dataset.i) : null;
  };

  const onDown = (e: React.PointerEvent) => {
    if (still || taking) return;
    const i = wordAt(e.clientX, e.clientY);
    if (i == null) {
      setSel(null);
      return;
    }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const d = { anchor: i, moved: false, timer: 0 };
    if (e.pointerType === "touch") {
      d.timer = window.setTimeout(() => {
        if (drag.current === d && !d.moved) {
          d.moved = true;
          setSel([i, i]);
          navigator.vibrate?.(8);
        }
      }, 420);
    }
    drag.current = d;
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const i = wordAt(e.clientX, e.clientY);
    if (i == null) return;
    if (i !== d.anchor || d.moved) {
      d.moved = true;
      setSel([Math.min(d.anchor, i), Math.max(d.anchor, i)]);
    }
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    clearTimeout(d.timer);
    if (!d.moved) {
      setSel(null);
      hear(note.st[d.anchor]);
    }
  };

  const onWordKey = (e: KeyboardEvent<HTMLSpanElement>, i: number) => {
    if (e.key === "Enter") hear(note.st[i]);
    else if (e.key === " ") {
      e.preventDefault();
      setSel(e.shiftKey && sel ? [Math.min(sel[0], i), Math.max(sel[1], i)] : [i, i]);
    } else if (e.key === "Escape") setSel(null);
    else if ((e.key === "Backspace" || e.key === "Delete") && sel) put([]);
  };

  /* ---- scrubbing the strip ------------------------------------------ */

  const scrub = useRef<{ x: number; moved: boolean; last: number } | null>(null);
  const stripAt = (e: React.PointerEvent) => {
    const r = stripRef.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * note.data.length;
  };
  const onStripDown = (e: React.PointerEvent) => {
    if (still || taking) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    stopNote();
    const at = stripAt(e);
    scrub.current = { x: e.clientX, moved: false, last: 0 };
    pos.current = at;
    drawNote(at);
  };
  const onStripMove = (e: React.PointerEvent) => {
    const s = scrub.current;
    if (!s) return;
    if (Math.abs(e.clientX - s.x) > 4) s.moved = true;
    if (!s.moved) return;
    const at = stripAt(e);
    pos.current = at;
    drawNote(at);
    const now = performance.now();
    if (now - s.last > 45) {
      s.last = now;
      grain(note.data, at / SR);
    }
  };
  const onStripUp = () => {
    const s = scrub.current;
    scrub.current = null;
    if (s && !s.moved && pos.current != null) hear(pos.current);
  };
  const onStripKey = (e: KeyboardEvent) => {
    const step = (e.shiftKey ? 1 : 0.2) * SR;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      stopNote();
      const at = Math.max(0, Math.min(note.data.length, (pos.current ?? 0) + (e.key === "ArrowLeft" ? -step : step)));
      pos.current = at;
      drawNote(at);
      grain(note.data, at / SR);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (playing) stopNote();
      else hear(pos.current ?? 0);
    }
  };

  const togglePlay = () => {
    if (playing) {
      stopNote();
      return;
    }
    const from = sel ? note.st[sel[0]] : pos.current != null && pos.current < note.data.length - SR * 0.1 ? pos.current : 0;
    hear(from, sel ? note.st[sel[1]] + words[sel[1]].s.length : null);
  };

  /* ---- what to show ------------------------------------------------- */

  const one = sel && sel[0] === sel[1] ? words[sel[0]].text : null;
  const alts = source === "sample" && one ? alternatives(one) : [];
  const resaying = taking === "resay";

  return (
    <div className={styles.stage} data-embedded={embedded || undefined} data-still={still || undefined}>
      {!embedded && !still && <BackLink className={styles.back} />}

      <div className={styles.column}>
        {phase === "record" ? (
          <div className={styles.record} data-folding={folding || undefined}>
            <div className={styles.ribbonBox}>
              <canvas ref={ribbonRef} className={styles.ribbon} aria-hidden="true" />
              {!taking && !R.current.rms.length && (
                <p className={styles.empty}>
                  {hasMic ? "Hold to talk. Your voice draws itself here, then turns into words you can edit." : "Hold to hear a voice note arrive, then edit it like text."}
                </p>
              )}
            </div>
            <div className={styles.recRow}>
              <button
                ref={holdRef}
                type="button"
                className={styles.hold}
                data-on={taking === "note" || undefined}
                aria-pressed={taking === "note"}
                onPointerDown={(e) => {
                  e.preventDefault();
                  void pressHold();
                }}
                onPointerUp={releaseHold}
                onPointerCancel={releaseHold}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                    e.preventDefault();
                    void pressHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") releaseHold();
                }}
              >
                <span className={styles.holdDot} aria-hidden="true" />
                {taking === "note" ? "Let go to keep it" : "Hold to talk"}
              </button>
              {!taking && hasMic && (
                <button type="button" className={styles.quiet} onClick={trySample}>
                  Or hear a sample
                </button>
              )}
            </div>
            <p className={styles.notice} aria-live="polite">
              {notice || (taking === "note" ? (source === "sample" || !hasMic ? "A sample voice is talking." : "Listening. A tap instead of a hold records until you tap again.") : "")}
            </p>
          </div>
        ) : (
          <div className={styles.note}>
            <div className={styles.head}>
              <button type="button" className={styles.play} onClick={togglePlay} disabled={still || !words.length} aria-label={playing ? "Pause" : sel ? "Play the selection" : "Play"}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  {playing ? <path d="M3 1.5h3.5v13H3zM9.5 1.5H13v13H9.5z" /> : <path d="M3.5 1.5v13l11-6.5z" />}
                </svg>
              </button>
              <canvas
                ref={stripRef}
                className={styles.strip}
                tabIndex={still ? undefined : 0}
                role={still ? undefined : "slider"}
                aria-label="The whole note. Drag to scrub; arrow keys step."
                aria-valuemin={0}
                aria-valuemax={Math.round(note.data.length / SR)}
                aria-valuenow={Math.round((pos.current ?? 0) / SR)}
                onPointerDown={onStripDown}
                onPointerMove={onStripMove}
                onPointerUp={onStripUp}
                onPointerCancel={onStripUp}
                onKeyDown={onStripKey}
              />
              <span ref={timeRef} className={styles.time} />
            </div>

            <div
              ref={txRef}
              className={styles.tx}
              role="group"
              aria-label="Transcript. Tap a word to listen from it; drag across words to select them."
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onDoubleClick={(e) => {
                const i = wordAt(e.clientX, e.clientY);
                if (i != null && !still) setSel([i, i]);
              }}
            >
              {words.map((w, i) => (
                <span
                  key={w.id}
                  data-i={i}
                  className={styles.word}
                  data-sel={(sel && i >= sel[0] && i <= sel[1]) || undefined}
                  data-fresh={fresh.has(w.id) || undefined}
                  data-blank={!w.text || undefined}
                  data-pulse={(resaying && sel && i >= sel[0] && i <= sel[1]) || undefined}
                  style={{ "--d": `${Math.min(i, 24) * 28}ms`, "--len": `${Math.max(2.2, (w.s.length / SR) * 9)}em` } as CSSProperties}
                  tabIndex={still ? undefined : 0}
                  role="button"
                  aria-pressed={!!sel && i >= sel[0] && i <= sel[1]}
                  aria-label={w.text || `Word ${i + 1}`}
                  onKeyDown={(e) => onWordKey(e, i)}
                >
                  {w.text || " "}
                  <canvas aria-hidden="true" />
                </span>
              ))}
              {!words.length && <p className={styles.emptyNote}>Nothing left. Undo, or record a new note.</p>}
            </div>

            {!still && (
              <div className={styles.tools}>
                {!sel ? (
                  <>
                    <span className={styles.hint}>
                      {!words.length ? "" : words.some((w) => !w.text) ? "This browser can't transcribe, so the words were found by the pauses. Tap one to hear it." : "Tap a word to hear it. Drag across words to select."}
                    </span>
                    <span className={styles.toolGap} />
                    {hist.length > 0 && (
                      <button type="button" className={styles.chip} onClick={undo}>
                        Undo
                      </button>
                    )}
                    <button type="button" className={styles.chip} onClick={newNote}>
                      New note
                    </button>
                  </>
                ) : (
                  <>
                    {source === "mic" && hasMic && (
                      <button
                        ref={holdRef}
                        type="button"
                        className={`${styles.chip} ${styles.resay}`}
                        data-on={resaying || undefined}
                        onClick={() => void resay()}
                      >
                        <span className={styles.holdDot} aria-hidden="true" />
                        {resaying ? "Done" : "Re-say"}
                      </button>
                    )}
                    {!resaying && (
                      <>
                        <button type="button" className={styles.chip} onClick={() => hear(note.st[sel[0]], note.st[sel[1]] + words[sel[1]].s.length)}>
                          Hear
                        </button>
                        {alts.map((a) => (
                          <button key={a} type="button" className={`${styles.chip} ${styles.alt}`} onClick={() => swap([a])}>
                            {a.replace(/[.,]$/, "")}
                          </button>
                        ))}
                        <button type="button" className={styles.chip} onClick={() => put([])}>
                          Delete
                        </button>
                        {hist.length > 0 && (
                          <button type="button" className={styles.chip} onClick={undo}>
                            Undo
                          </button>
                        )}
                        {source === "sample" && (
                          <form
                            className={styles.say}
                            onSubmit={(e) => {
                              e.preventDefault();
                              const v = typed.trim().slice(0, 60);
                              if (v) swap(v.split(/\s+/));
                            }}
                          >
                            <input
                              value={typed}
                              onChange={(e) => setTyped(e.target.value)}
                              placeholder="Say instead…"
                              aria-label="Say instead"
                              autoComplete="off"
                              enterKeyHint="done"
                            />
                            <button type="submit" className={`${styles.chip} ${styles.ink}`} disabled={!typed.trim()}>
                              Swap
                            </button>
                          </form>
                        )}
                      </>
                    )}
                    {resaying && <span className={styles.hint}>Say it again, then tap Done.</span>}
                  </>
                )}
              </div>
            )}
            {!still && notice && (
              <p className={styles.notice} aria-live="polite">
                {notice}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
