"use client";

import { useDialKit } from "dialkit";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion, type Transition } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import { BY_ID, KIND_LABEL, PROMPTS, findHits, foresee, plan, type Kind, type Mode, type Preview, type Suggestion } from "./catalogue";
import styles from "./search.module.css";

/**
 * Search that answers back.
 *
 * In an agent's prompt bar you type what you want, and only after you
 * send it do you find out which of your skills, files and connectors
 * it knew to use. Here the bar reads along. A word that points at
 * something lights up in the line as soon as it is finished, and the
 * thing it points at rises out of that word to sit above the bar. Tab
 * (or a tap) adds it, and the card flies down into the bar as an
 * attachment. Esc puts it away.
 *
 * Three ways of showing it, picked on the page or on the dials:
 *   Stack   cards pile up above the bar like notifications, newest in
 *           front; hover or tap the pile to fan it out.
 *   Tether  one card at a time, hung over the word that called it and
 *           sliding along the line to the next one.
 *   Shelf   a row of small pills on the bar's own top edge, in the
 *           order the words come.
 *
 * It also reads ahead. From what the calendar, inbox and files say,
 * the bar guesses the rest of the sentence (grey, after the caret; →
 * takes it) and brings up what that guess needs before it is typed.
 * And it offers the one thing nobody named that the ask usually
 * needs: a call with a client wants a few slides.
 *
 * Built to the apple-design skill in .claude/skills: springs with no
 * bounce by default, cards that enter and leave along the same path
 * (out of the word, back into it), a light translucent material for
 * what floats, and feedback on key-down with no debounce.
 */

type Variation = "stack" | "tether" | "shelf";
const VARIATIONS: Variation[] = ["stack", "tether", "shelf"];

/* How the bar says what it has found while you are still typing.
   Tiles is Karima's pick (2026-12-06); the rest stay on the switch.
     Dots   a ring per find, filled once its card is up
     Tiles  the finds' own icons, overlapped like an avatar stack
     Words  "2 skills · 1 asset", in each kind's colour
     Badge  a count on a pill beside Send, nothing on the left
     None   only the words in the line say it */
type FoundStyle = "dots" | "tiles" | "words" | "badge" | "none";
const FOUND_STYLES: FoundStyle[] = ["dots", "tiles", "words", "badge", "none"];
const cap = (w: string) => w[0].toUpperCase() + w.slice(1);

/* Bright for fills, tiles and dots; INK is the same hue darkened for
   text, so a keyword or a kind label clears 4.5:1 on white and on its
   own highlight (at the default 0.16 fill). */
const TINT: Record<Kind, string> = {
  skill: "#0a84ff",
  asset: "#ff9f0a",
  connector: "#30b350",
  template: "#bf5af2",
  make: "#5e5ce6",
};
const INK: Record<Kind, string> = {
  skill: "#0066cc",
  asset: "#a85400",
  connector: "#1a7330",
  template: "#8e3fc4",
  make: "#4a48c9",
};

type Pose = { opacity: number; x?: number; y?: number; scale?: number; filter?: string };
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/* why and guess are set on a card the bar guessed rather than found:
   ahead (in the grey rest of the line) or extra (never said at all) */
type Live = Suggestion & { tentative: boolean; word: string; last: number; why?: string; guess?: "ahead" | "extra" };
type Anchor = { x: number; y: number };
type Sent = { id: number; text: string; chips: string[]; mode: Mode };
const MODES: Mode[] = ["tools", "make"];
const MODE_LABEL: Record<Mode, string> = { tools: "Tools", make: "Make" };

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

/* embedded: inside the advent wall's panel (day 6), which brings its
   own close button and size, so no back link and no full-window page */
export default function SuggestSearch({ embedded = false }: { embedded?: boolean } = {}) {
  const d = useDialKit("Search that answers back", {
    variation: { type: "select", options: VARIATIONS, default: "shelf" },
    /* Tools or Make; the page's own switch is hidden with the intro */
    mode: { type: "select", options: MODES, default: "tools" },
    /* the title, the line under it and the switches. Off: only the
       three sample asks and the bar (Karima, 2026-12-06) */
    intro: false,
    /* show a keyword while it is still being typed, from 3 letters */
    eager: true,
    /* how strongly a keyword is filled in the line, 0 to 1 */
    highlight: [0.16, 0, 0.5, 0.01],
    /* ms the typing has to rest before cards come up; until then the
       tally counts them. 0 shows them as each word lands */
    settle: [700, 0, 2000, 10],
    /* how the bar shows what it has found (also on the page) */
    found: { type: "select", options: FOUND_STYLES, default: "tiles" },
    /* how long a card takes to come in, s, and the gap between cards
       that come up together, ms */
    reveal: [0.45, 0.1, 1.2, 0.01],
    stagger: [60, 0, 200, 5],
    /* how a card moves once it is up (fanning, sliding); no bounce */
    spring: { type: "spring", visualDuration: 0.45, bounce: 0 },
    /* blur a card comes in through, px: a material arriving, not a fade */
    blur: [4, 0, 24, 1],
    /* cards visible in the pile before the rest tuck behind */
    pile: [3, 1, 6, 1],
    /* read ahead: finish the sentence, and offer what it didn't say */
    foresight: true,
    /* ms after the cards before the guesses come: a beat to think, so
       the bar doesn't seem to blurt */
    think: [700, 0, 2000, 10],
    /* the page types prompts to itself until you touch it. Off: the
       sample asks wait to be picked (Karima, 2026-12-06) */
    demo: false,
    /* ms per letter when it types */
    typing: [55, 15, 160, 1],
  });

  const reduce = useReducedMotion();
  const [variation, setVariation] = useState<Variation>(d.variation as Variation);
  useEffect(() => setVariation(d.variation as Variation), [d.variation]);
  const [foundStyle, setFoundStyle] = useState<FoundStyle>(d.found as FoundStyle);
  useEffect(() => setFoundStyle(d.found as FoundStyle), [d.found]);

  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [fanned, setFanned] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  /* Tools: spot what the project has to hand. Make: spot what the ask
     wants created. */
  const [mode, setModeRaw] = useState<Mode>("tools");
  const [autoplay, setAutoplay] = useState<{ prompt: number; loop: boolean } | null>(null);

  const field = useRef<HTMLTextAreaElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const [anchors, setAnchors] = useState<Record<string, Anchor>>({});
  const [stageW, setStageW] = useState(0);

  /* ------------------------------------------------------------ the read */
  const hits = useMemo(() => findHits(text, caret, d.eager, mode), [text, caret, d.eager, mode]);

  /* One entry per suggestion, in the order its first word appears.
     `last` is where its latest word ends, so the one being written
     about now can be told from the rest. */
  const live = useMemo(() => {
    const m = new Map<string, Live>();
    for (const h of hits) {
      const word = text.slice(h.start, h.end);
      const prev = m.get(h.id);
      if (prev) {
        prev.tentative = prev.tentative && h.tentative;
        prev.last = Math.max(prev.last, h.end);
        if (!h.tentative) prev.word = word;
      } else m.set(h.id, { ...BY_ID[h.id], tentative: h.tentative, word, last: h.end });
    }
    return [...m.values()];
  }, [hits, text]);

  const offered = live.filter((s) => !accepted.includes(s.id) && !dismissed.includes(s.id));

  /* Cards wait for a pause. While words are landing only the line and
     the tally change; once the typing rests for `settle` ms everything
     found so far comes up together, staggered. Anything found after
     that waits for the next pause. */
  const [revealed, setRevealed] = useState<string[]>([]);
  const [batch, setBatch] = useState<string[]>([]);
  const found = offered.filter((s) => !s.tentative);

  /* What the bar guesses on top of what it found. It waits for the
     cards, then a beat more, then offers a few ways the line could end.
     The one picked shows in grey and its things come up as cards. */
  const sight = useMemo(
    () => (d.foresight ? foresee(text, caret, mode, [...live.map((s) => s.id), ...accepted]) : { endings: [], extra: null }),
    [d.foresight, text, caret, mode, live, accepted],
  );
  const [restText, setRestText] = useState<string | null>(null);
  const [thinkText, setThinkText] = useState<string | null>(null);
  const pondered = thinkText === text;
  const thinking = restText === text && !pondered && (sight.endings.length > 0 || !!sight.extra);
  const [choice, setChoice] = useState<{ text: string; i: number }>({ text: "", i: 0 });
  const endings = useMemo(() => (pondered ? sight.endings : []), [pondered, sight.endings]);
  const pickI = choice.text === text && choice.i < endings.length ? choice.i : 0;
  const ending = endings[pickI];
  const guesses = pondered ? [...(ending?.guesses ?? []), ...(sight.extra && !ending?.guesses.some((g) => g.id === sight.extra!.id) ? [sight.extra] : [])] : [];
  const guessed: Live[] = guesses
    .filter((g) => !dismissed.includes(g.id))
    .map((g) => ({ ...BY_ID[g.id], tentative: false, word: "", last: -1, why: g.why, guess: g.from }));
  const candidates = [...found, ...guessed];
  const foundKey = candidates.map((s) => s.id).join();
  const revealNow = useCallback(() => {
    const fresh = (foundKey ? foundKey.split(",") : []).filter((id) => !revealed.includes(id));
    if (!fresh.length) return;
    setBatch(fresh);
    setRevealed((r) => [...r, ...fresh]);
  }, [foundKey, revealed]);
  /* a word that is deleted takes its card with it, and if it is typed
     again it waits for the next pause like any other */
  useEffect(() => {
    const ids = foundKey ? foundKey.split(",") : [];
    setRevealed((r) => (r.every((id) => ids.includes(id)) ? r : r.filter((id) => ids.includes(id))));
  }, [foundKey]);
  useEffect(() => {
    const t = setTimeout(() => {
      revealNow();
      setRestText(text);
    }, d.settle);
    const u = setTimeout(() => setThinkText(text), d.settle + (reduce ? 0 : d.think));
    return () => {
      clearTimeout(t);
      clearTimeout(u);
    };
  }, [text, revealNow, d.settle, d.think, reduce]);
  /* once it has thought, a guess's cards come straight up, including
     when another ending is picked */
  useEffect(() => {
    if (pondered) revealNow();
  }, [pondered, revealNow]);
  const shown = candidates.filter((s) => revealed.includes(s.id));
  /* the tally counts only what was found in the words, not guesses */
  const waiting = found.filter((s) => !revealed.includes(s.id)).length;
  /* the grey rest of the line waits for the same pause as the cards */
  const ghost = ending?.ghost ?? "";
  /* the pills drop the words every ending starts with ("into …"), so
     only the part that differs is read */
  const shortEndings = useMemo(() => {
    const words = endings.map((e) => e.ghost.trim().split(/\s+/));
    let k = 0;
    while (words.length > 1 && words.every((w) => w.length > k + 1 && w[k] === words[0][k])) k++;
    return words.map((w) => w.slice(k).join(" "));
  }, [endings]);

  /* What Tab adds: the one you moved to, or the one nearest behind the
     caret, or failing that the newest. */
  const nearest = useMemo(() => {
    const before = shown.filter((s) => s.last <= caret).sort((a, b) => b.last - a.last);
    return before[0] ?? [...shown].sort((a, b) => b.last - a.last)[0] ?? null;
  }, [shown, caret]);
  /* the pile's front card is the oldest, so it is the one Tab takes */
  const active = shown.find((s) => s.id === pick) ?? (variation === "stack" ? shown[0] ?? null : nearest);

  /* A word that leaves the text frees its suggestion to come back. */
  useEffect(() => {
    const ids = new Set(live.map((s) => s.id));
    setDismissed((x) => (x.some((id) => !ids.has(id)) ? x.filter((id) => ids.has(id)) : x));
  }, [live]);

  /* ----------------------------------------------- where each word sits */
  useLayoutEffect(() => {
    const st = stage.current;
    const mi = mirror.current;
    if (!st || !mi) return;
    const base = st.getBoundingClientRect();
    const next: Record<string, Anchor> = {};
    mi.querySelectorAll<HTMLElement>("mark[data-id]").forEach((el) => {
      const r = el.getBoundingClientRect();
      /* the latest occurrence wins: it is the one being written about */
      next[el.dataset.id!] = { x: r.left + r.width / 2 - base.left, y: r.top - base.top };
    });
    setStageW(base.width);
    setAnchors((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [hits, accepted, sent, ghost]);

  useEffect(() => {
    const onResize = () => setStageW(stage.current?.getBoundingClientRect().width ?? 0);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* --------------------------------------------------------- the actions */
  /* → (or a tap on the hint) takes the rest of the line as typed */
  const takeGhost = useCallback(
    (i?: number) => {
      const g = endings[i ?? pickI]?.ghost;
      if (!g) return;
      const next = text + g;
      setText(next);
      setCaret(next.length);
      requestAnimationFrame(() => field.current?.setSelectionRange(next.length, next.length));
    },
    [text, endings, pickI],
  );
  const accept = useCallback(
    (id: string) => {
      setAccepted((a) => (a.includes(id) ? a : [...a, id]));
      setPick(null);
      /* adding a guess from the grey line takes the line too */
      if (ending?.guesses.some((g) => g.id === id)) takeGhost();
    },
    [ending, takeGhost],
  );
  const dismiss = useCallback((id: string) => {
    setDismissed((x) => [...x, id]);
    setPick(null);
  }, []);
  const send = useCallback(() => {
    if (!text.trim()) return;
    /* nothing attached by hand: the agent uses what it found */
    const chips = accepted.length ? accepted : found.map((s) => s.id);
    setSent({ id: Date.now(), text, chips, mode });
    setText("");
    setCaret(0);
    setAccepted([]);
    setDismissed([]);
    setRevealed([]);
    setPick(null);
  }, [text, accepted, found, mode]);
  const sendRef = useRef(send);
  sendRef.current = send;
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const takeGhostRef = useRef(takeGhost);
  takeGhostRef.current = takeGhost;
  const endingsRef = useRef(endings.length);
  endingsRef.current = endings.length;

  /* ------------------------------------------------------------ the demo */
  const touched = useRef(false);
  useEffect(() => {
    if (d.demo && !touched.current) setAutoplay({ prompt: 0, loop: true });
    if (!d.demo) setAutoplay((a) => (a?.loop ? null : a));
  }, [d.demo]);

  useEffect(() => {
    if (!autoplay) return;
    const prompts = PROMPTS[mode];
    const target = prompts[autoplay.prompt % prompts.length].typed;
    let i = 0;
    let t: ReturnType<typeof setTimeout>;
    setText("");
    setCaret(0);
    setAccepted([]);
    setDismissed([]);
    setRevealed([]);
    setSent(null);
    const tick = () => {
      i++;
      const s = target.slice(0, i);
      setText(s);
      setCaret(s.length);
      if (i < target.length) {
        /* a person slows down after a space, and sometimes mid-word */
        const pause = target[i - 1] === " " ? 2.2 : Math.random() < 0.08 ? 3 : 1;
        t = setTimeout(tick, d.typing * pause * (0.7 + Math.random() * 0.6));
      } else {
        /* stop where a person would, let the bar guess the rest, take
           it with →; then (in the loop) attach what came up, send, and
           watch the run before the next ask */
        /* look at the other ending, come back to the first, take it */
        const take = () => {
          takeGhostRef.current();
          if (!autoplay.loop) {
            t = setTimeout(() => setAutoplay(null), 0);
            return;
          }
          t = setTimeout(() => {
            const ids = shownRef.current.map((x) => x.id);
            ids.forEach((id, k) => setTimeout(() => setAccepted((a) => (a.includes(id) ? a : [...a, id])), k * 350));
            t = setTimeout(() => {
              sendRef.current();
              t = setTimeout(() => setAutoplay({ prompt: (autoplay.prompt + 1) % prompts.length, loop: true }), 8000);
            }, ids.length * 350 + 700);
          }, 1900);
        };
        t = setTimeout(() => {
          if (endingsRef.current < 2) return take();
          setChoice({ text: target, i: 1 });
          t = setTimeout(() => {
            setChoice({ text: target, i: 0 });
            t = setTimeout(take, 1100);
          }, 1500);
        }, d.settle + d.think + 1600);
      }
    };
    t = setTimeout(tick, 700);
    return () => clearTimeout(t);
    // d.typing read live through the closure is fine for a demo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, mode]);

  /* switching mode starts the bar over */
  const setMode = (m: Mode) => {
    if (m === mode) return;
    setModeRaw(m);
    setText("");
    setCaret(0);
    setAccepted([]);
    setDismissed([]);
    setRevealed([]);
    setSent(null);
    if (autoplay?.loop) setAutoplay({ prompt: 0, loop: true });
    else if (autoplay) setAutoplay(null);
  };

  /* the dial picks the mode now the page's switch is hidden */
  useEffect(() => {
    setMode(d.mode as Mode);
    // setMode is rebuilt each render; only the dial should drive this
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.mode]);

  const takeOver = () => {
    touched.current = true;
    if (autoplay) setAutoplay(null);
  };

  /* ---------------------------------------------------------- the keys */
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    takeOver();
    const atEnd = (field.current?.selectionStart ?? 0) === text.length && (field.current?.selectionEnd ?? 0) === text.length;
    if (ghost && atEnd && (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey && !active))) {
      e.preventDefault();
      takeGhost();
    } else if (endings.length > 1 && atEnd && !e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setChoice({ text, i: (pickI + step + endings.length) % endings.length });
    } else if (e.key === "Tab" && !e.shiftKey && !active && waiting > 0) {
      /* nothing up yet: Tab brings them up instead of waiting */
      e.preventDefault();
      revealNow();
    } else if (e.key === "Tab" && !e.shiftKey && active) {
      e.preventDefault();
      accept(active.id);
    } else if (e.key === "Escape" && active) {
      e.preventDefault();
      dismiss(active.id);
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && shown.length > 1 && active) {
      e.preventDefault();
      const i = shown.findIndex((s) => s.id === active.id);
      const step = e.key === "ArrowUp" ? -1 : 1;
      setPick(shown[(i + step + shown.length) % shown.length].id);
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };
  const syncCaret = () => setCaret(field.current?.selectionEnd ?? 0);

  /* ------------------------------------------------------------ motion */
  const spring = (reduce ? { duration: 0.18 } : d.spring) as Transition;
  const blur = reduce ? 0 : d.blur;

  /* A card settles in from a few px below, leaning a little toward the
     word that called it: enough to say where it came from, not a
     flight across the screen. */
  const fromWord = (id: string, restX = stageW / 2): Pose => {
    const a = anchors[id];
    const dx = a ? (a.x - restX) * 0.15 : 0;
    return reduce ? { opacity: 0 } : { opacity: 0, x: dx, y: 8, scale: 0.97, filter: `blur(${blur}px)` };
  };
  /* Entrances ease out (strong curve) and stagger inside one reveal;
     movement after that is the spring. Leaving is quick and quiet. */
  const enter = (id: string): Transition => {
    const i = Math.max(0, batch.indexOf(id));
    const fade = { duration: reduce ? 0.2 : d.reveal, ease: EASE_OUT, delay: (i * d.stagger) / 1000 };
    return { ...spring, opacity: fade, filter: fade, scale: fade };
  };
  const leave: Pose & { transition: Transition } = { opacity: 0, y: reduce ? 0 : 4, scale: 1, filter: "blur(0px)", transition: { duration: 0.15, ease: EASE_OUT } };

  /* --------------------------------------------------------- rendering */
  const mirrorText = useMemo(() => {
    const out: ReactNode[] = [];
    let at = 0;
    const seen: Record<string, number> = {};
    for (const h of hits) {
      if (h.start < at) continue;
      if (h.start > at) out.push(text.slice(at, h.start));
      const s = BY_ID[h.id];
      const n = (seen[h.id] = (seen[h.id] ?? 0) + 1);
      const off = dismissed.includes(h.id);
      out.push(
        <mark
          key={`${h.id}-${n}`}
          data-id={h.id}
          className={`${styles.mark} ${h.tentative ? styles.tentative : ""} ${off ? styles.off : ""} ${accepted.includes(h.id) ? styles.taken : ""}`}
          style={{ "--tint": TINT[s.kind], "--ink-tint": INK[s.kind], "--fill": hexA(TINT[s.kind], d.highlight) } as CSSProperties}
        >
          {text.slice(h.start, h.end)}
        </mark>,
      );
      at = h.end;
    }
    out.push(text.slice(at));
    return out;
  }, [hits, text, dismissed, accepted, d.highlight]);

  const showCaret = !!autoplay;

  return (
    <main className={`${styles.page} ${embedded ? styles.embedded : ""}`}>
      {!embedded && <BackLink className={styles.back} />}

      {/* the page is only the samples and the bar unless the intro is
          on; the h1 stays for screen readers either way */}
      {!d.intro && <h1 className={styles.srOnly}>What if search answered while you typed?</h1>}
      {!d.intro && <div aria-hidden="true" />}
      {d.intro && (
      <header className={styles.head}>
        <p className={styles.eyebrow}>Interaction study</p>
        <h1 className={styles.title}>What if search answered while you typed?</h1>
        <p className={styles.lede}>
          {mode === "tools"
            ? "Write what you want. Words that point at a skill, a file or a connector light up. Pause, and they come up above the bar, with a guess at the rest of the sentence from your calendar and inbox."
            : "Say what you need made. Each thing you name lights up, and the bar guesses what you'll need next. Send, and watch the agent make them in the order they need."}{" "}
          <span className={styles.keys}>
            <kbd>Tab</kbd> adds it, <kbd>→</kbd> takes the guess, <kbd>Esc</kbd> puts it away, <kbd>⌥</kbd>
            <kbd>↑</kbd> moves between them.
          </span>
        </p>

        <div className={styles.controls}>
          <Segment label="Spot" options={MODES} value={mode} onChange={setMode} id="seg-mode" format={(m) => MODE_LABEL[m]} />
          <Segment label="Cards" options={VARIATIONS} value={variation} onChange={setVariation} id="seg-cards" />
          <Segment label="Found" options={FOUND_STYLES} value={foundStyle} onChange={setFoundStyle} id="seg-found" />
        </div>
      </header>
      )}

      <section className={`${styles.thread} ${d.intro ? "" : styles.threadLow}`} aria-live="polite">
        <AnimatePresence mode="popLayout">
          {sent && (
            <motion.div
              key={sent.id}
              className={styles.bubble}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={spring}
            >
              <p>{sent.text}</p>
            </motion.div>
          )}
        </AnimatePresence>
        {sent && sent.chips.length > 0 && <Run key={sent.id} ids={sent.chips} mode={sent.mode} reduce={!!reduce} />}
        {!sent && (
          /* samples dim while something is written, and step out of the
              way entirely once cards are up (a fanned pile reaches them) */
          <div className={`${styles.tries} ${shown.length && variation !== "shelf" ? styles.gone : text ? (autoplay ? styles.quietPhone : styles.quiet) : ""}`}>
            {PROMPTS[mode].map((p) => (
              <button
                key={p.full}
                className={styles.try}
                /* a sample goes straight into the bar, stopped where a
                   person would stop, so the guesses take it from there */
                onClick={() => {
                  takeOver();
                  setText(p.typed);
                  setCaret(p.typed.length);
                  setAccepted([]);
                  setDismissed([]);
                  setSent(null);
                  setPick(null);
                  requestAnimationFrame(() => {
                    field.current?.focus();
                    field.current?.setSelectionRange(p.typed.length, p.typed.length);
                  });
                }}
              >
                {p.full}
              </button>
            ))}
          </div>
        )}
      </section>

      <LayoutGroup>
        <div className={styles.stage} ref={stage}>
          {/* read out when cards come up, not on every keystroke */}
          <p className={styles.srOnly} aria-live="polite">
            {shown.length ? `${shown.length} suggestion${shown.length > 1 ? "s" : ""}: ${shown.map((x) => x.title).join(", ")}. Tab adds, Escape hides.` : ""}
          </p>

          {/* ------------------------------------------ what floats above */}
          <div className={styles.above}>
            {variation === "stack" && (
              <Stack
                items={shown}
                enter={enter}
                leave={leave}
                active={active?.id ?? null}
                pile={d.pile}
                fanned={fanned}
                setFanned={setFanned}
                fromWord={fromWord}
                onAccept={accept}
                onDismiss={dismiss}
                reduce={!!reduce}
              />
            )}
            {variation === "tether" && (
              <Tether item={active} others={shown} enter={enter} leave={leave} anchors={anchors} stageW={stageW} spring={spring} fromWord={fromWord} onAccept={accept} onDismiss={dismiss} onPick={setPick} />
            )}
          </div>

          {/* --------------------------------------------------- the bar */}
          <div className={styles.composer} onPointerDown={takeOver}>
            {variation === "shelf" && (
              <Shelf items={shown} active={active?.id ?? null} spring={spring} fromWord={fromWord} enter={enter} leave={leave} onAccept={accept} />
            )}

            <AnimatePresence initial={false}>
              {accepted.length > 0 && (
                <motion.div
                  key="chips"
                  className={styles.chips}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={spring}
                >
                  <div className={styles.chipsInner}>
                    {accepted.map((id) => (
                      <motion.span key={id} layoutId={`s-${id}`} transition={spring} className={styles.chip} style={{ "--tint": TINT[BY_ID[id].kind] } as CSSProperties}>
                        <Glyph s={BY_ID[id]} small />
                        <span>{BY_ID[id].title}</span>
                        <button aria-label={`Remove ${BY_ID[id].title}`} className={styles.chipX} onClick={() => setAccepted((a) => a.filter((x) => x !== id))}>
                          ×
                        </button>
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className={styles.field}>
              <div ref={mirror} className={styles.mirror} aria-hidden="true">
                {mirrorText}
                {showCaret && <span className={styles.fakeCaret} />}
                {ghost && <Ghost key={ghost} text={text} ghost={ghost} mode={mode} />}
                {"​"}
              </div>
              <textarea
                ref={field}
                className={styles.input}
                rows={1}
                value={text}
                placeholder={mode === "tools" ? "Ask for anything… try “a chart of the Q3 sales”" : "What do you need made? Try “a deck and a chart”"}
                aria-label="Prompt"
                spellCheck={false}
                onChange={(e) => {
                  takeOver();
                  setText(e.target.value);
                  setCaret(e.target.selectionEnd);
                  setPick(null);
                }}
                onSelect={syncCaret}
                onKeyUp={syncCaret}
                onFocus={takeOver}
                onKeyDown={onKeyDown}
              />
            </div>

            {/* the ways the line could end; hover or ↑ ↓ to look, tap
                or → to take one */}
            <AnimatePresence initial={false}>
              {endings.length > 1 && (
                <motion.div
                  key="endings"
                  className={styles.endings}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
                  transition={{ duration: reduce ? 0.2 : 0.5, ease: EASE_OUT }}
                >
                  <div className={styles.endingsInner} role="listbox" aria-label="Ways to finish">
                    <span className={styles.endingsLabel}>Could be</span>
                    {endings.map((e, i) => (
                      <motion.button
                        key={e.ghost}
                        type="button"
                        role="option"
                        aria-selected={i === pickI}
                        tabIndex={-1}
                        className={styles.ending}
                        initial={{ opacity: 0, y: reduce ? 0 : 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: reduce ? 0.2 : 0.4, ease: EASE_OUT, delay: reduce ? 0 : 0.15 + i * 0.12 }}
                        /* move, not enter: a pill that appears under a resting
                           pointer shouldn't pick itself */
                        onPointerMove={(ev) => ev.pointerType === "mouse" && i !== pickI && setChoice({ text, i })}
                        onClick={() => takeGhost(i)}
                      >
                        {shortEndings[i]}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className={styles.bar}>
              {/* The tally only stands in for cards that aren't up yet.
                  Once they come up it steps aside, so the same things
                  are never shown twice, above and below. */}
              <AnimatePresence mode="popLayout" initial={false}>
                {foundStyle !== "badge" && foundStyle !== "none" && waiting > 0 ? (
                  <motion.button
                    key="tally"
                    className={styles.tally}
                    onClick={revealNow}
                    tabIndex={-1}
                    aria-label={`${found.length} found, show them`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                  >
                    <Found style={foundStyle} found={found} revealed={revealed} />
                  </motion.button>
                ) : (
                  <motion.span
                    key={ghost ? "ghost" : thinking ? "thinking" : "status"}
                    className={styles.status}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.2, ease: EASE_OUT, delay: 0.1 }}
                  >
                    {ghost ? (
                      <span className={styles.statusHint}>
                        <kbd>→</kbd> takes it{endings.length > 1 && <> · <kbd>↓</kbd> next</>} · {ending.why}
                      </span>
                    ) : thinking ? (
                      <span className={styles.thinking}>Thinking ahead…</span>
                    ) : accepted.length ? `${accepted.length} attached` : shown.length ? <span className={styles.statusHint}><kbd>Tab</kbd> adds · <kbd>Esc</kbd> hides</span> : "Suggests as you type"}
                  </motion.span>
                )}
              </AnimatePresence>
              <span className={styles.barEnd}>
                <AnimatePresence initial={false}>
                  {foundStyle === "badge" && waiting > 0 && (
                    <motion.button
                      key="badge"
                      className={`${styles.badge} ${waiting ? styles.badgeWaiting : ""}`}
                      onClick={revealNow}
                      tabIndex={-1}
                      aria-label={`${found.length} found, show them`}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
                      transition={{ duration: 0.25, ease: EASE_OUT }}
                    >
                      <span aria-hidden="true">✦</span>
                      {/* the number rolls instead of the pill moving */}
                      <span className={styles.badgeNum}>
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={found.length}
                            initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                            transition={{ duration: 0.2, ease: EASE_OUT }}
                          >
                            {found.length}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              <button className={styles.send} disabled={!text.trim()} onClick={send} aria-label="Send">
                <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                  <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              </span>
            </div>
          </div>
        </div>
      </LayoutGroup>
    </main>
  );
}

/* ================================================================ parts */

/**
 * What happens after sending. The agent does not make everything at
 * once: it orders the steps by what each one needs. A chart has to
 * exist before the deck that uses it; things that need nothing from
 * each other start together. Each row says what it is waiting on,
 * what it is doing, and what it made.
 */
function Run({ ids, mode, reduce }: { ids: string[]; mode: Mode; reduce: boolean }) {
  const steps = useMemo(() => plan(ids), [ids]);
  const [done, setDone] = useState<string[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const running = steps.filter((st) => !done.includes(st.id) && st.after.every((a) => done.includes(a))).map((st) => st.id);
  const runningKey = running.join();
  /* start a timer for each step the moment it can run; each one only once */
  useEffect(() => {
    for (const id of runningKey ? runningKey.split(",") : []) {
      if (timers.current.has(id)) continue;
      timers.current.set(id, setTimeout(() => setDone((d) => [...d, id]), 1100 + Math.random() * 1100));
    }
  }, [runningKey]);
  useEffect(() => {
    const t = timers.current;
    return () => {
      t.forEach(clearTimeout);
      t.clear();
    };
  }, []);

  const made = done.filter((id) => BY_ID[id].preview);
  const together = steps.filter((st) => st.wave === 0).length;
  const all = done.length === steps.length;
  return (
    <motion.div
      className={styles.run}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_OUT, delay: 0.15 }}
    >
      <p className={styles.runHead}>
        {all ? (mode === "make" ? `${steps.length} made` : "Done") : `Plan · ${steps.length} step${steps.length > 1 ? "s" : ""}`}
        {!all && together > 1 && steps.length > together && <span> · {together} start together</span>}
        {!all && together === steps.length && steps.length > 1 && <span> · all at once, nothing depends on anything</span>}
      </p>
      <ol className={styles.steps}>
        {steps.map((st, i) => {
          const s = BY_ID[st.id];
          const state = done.includes(st.id) ? "done" : running.includes(st.id) ? "running" : "waiting";
          return (
            <motion.li
              key={st.id}
              className={`${styles.step} ${styles[`step_${state}`]}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT, delay: 0.2 + i * 0.06 }}
            >
              <Glyph s={s} small />
              <span className={styles.stepTitle}>{s.title}</span>
              <span className={styles.stepState}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={state}
                    className={styles.stepStateInner}
                    initial={{ opacity: 0, filter: "blur(2px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, filter: "blur(2px)" }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                  >
                    {state === "done" ? (
                      <>
                        <span className={styles.check} aria-hidden="true">✓</span> {s.result}
                      </>
                    ) : state === "running" ? (
                      <>
                        <span className={styles.spinner} aria-hidden="true" /> {s.doing}…
                      </>
                    ) : (
                      <>After {st.after.map((a) => BY_ID[a].title).join(" and ")}</>
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.li>
          );
        })}
      </ol>
      {/* each thing made shows up small as its step finishes, in the
          order they finish */}
      {made.length > 0 && (
        <div className={styles.outputs}>
          <AnimatePresence initial={false}>
            {made.map((id) => (
              <motion.figure
                key={id}
                className={styles.output}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
              >
                <Thumb p={BY_ID[id].preview!} tint={TINT[BY_ID[id].kind]} label={BY_ID[id].result.split(",")[0]} />
                <figcaption>{BY_ID[id].title}</figcaption>
              </motion.figure>
            ))}
          </AnimatePresence>
        </div>
      )}
      {all && <p className={styles.runFoot}>Nothing was sent. Drafts wait for you to look them over.</p>}
    </motion.div>
  );
}

function Segment<T extends string>({ label, options, value, onChange, id, format = cap }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void; id: string; format?: (v: T) => string }) {
  return (
    <div className={styles.segRow}>
      <span className={styles.segName}>{label}</span>
      <div className={styles.segment} role="radiogroup" aria-label={label}>
        {options.map((v) => (
          <button key={v} role="radio" aria-checked={value === v} className={styles.segItem} onClick={() => onChange(v)}>
            {value === v && <motion.span layoutId={id} className={styles.segThumb} transition={{ type: "spring", visualDuration: 0.3, bounce: 0 }} />}
            <span className={styles.segLabel}>{format(v)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const PLURAL: Record<Kind, [string, string]> = {
  skill: ["skill", "skills"],
  asset: ["asset", "assets"],
  connector: ["connector", "connectors"],
  template: ["template", "templates"],
  make: ["thing to make", "things to make"],
};

/* The left of the bar while finds are waiting for a pause. Each style
   marks what is still waiting (counted, card not up yet) more quietly
   than what is up. */
function Found({ style, found, revealed }: { style: FoundStyle; found: Live[]; revealed: string[] }) {
  const up = (id: string) => revealed.includes(id);
  if (style === "tiles") {
    return (
      <>
        <span className={styles.tiles} aria-hidden="true">
          {found.map((s) => (
            <span key={s.id} className={`${styles.tile} ${up(s.id) ? "" : styles.tileWaiting}`} style={{ "--tint": TINT[s.kind] } as CSSProperties}>
              {s.glyph}
            </span>
          ))}
        </span>
        <span className={styles.tallyCount}>{found.length}</span>
        <span>found</span>
      </>
    );
  }
  if (style === "words") {
    const kinds = (Object.keys(PLURAL) as Kind[])
      .map((k) => {
        const of = found.filter((s) => s.kind === k);
        return { k, n: of.length, waiting: of.some((s) => !up(s.id)) };
      })
      .filter((x) => x.n);
    return (
      <span className={styles.words}>
        {kinds.map(({ k, n, waiting }, i) => (
          <span key={k} className={styles.word} style={{ color: waiting ? undefined : INK[k] }}>
            {i > 0 && <span className={styles.wordSep}>·</span>}
            <span className={styles.tallyCount} style={{ color: "inherit" }}>{n}</span> {PLURAL[k][n > 1 ? 1 : 0]}
          </span>
        ))}
      </span>
    );
  }
  return (
    <>
      <span className={styles.tallyDots} aria-hidden="true">
        {found.map((s) => (
          <span key={s.id} className={`${styles.tallyDot} ${up(s.id) ? "" : styles.tallyWaiting}`} style={{ "--tint": TINT[s.kind] } as CSSProperties} />
        ))}
      </span>
      <span className={styles.tallyCount}>{found.length}</span>
      <span>found</span>
    </>
  );
}

/* The grey rest of the line. Words in it that point at something are
   tinted faintly, so the guess shows what it would bring. */
function Ghost({ text, ghost, mode }: { text: string; ghost: string; mode: Mode }) {
  const whole = text + ghost;
  const hits = findHits(whole, 0, false, mode).filter((h) => h.end > text.length);
  const out: ReactNode[] = [];
  let at = text.length;
  for (const h of hits) {
    const start = Math.max(h.start, text.length);
    if (start < at) continue;
    if (start > at) out.push(whole.slice(at, start));
    out.push(
      <mark key={h.start} data-id={h.id} className={styles.ghostMark} style={{ "--tint": TINT[BY_ID[h.id].kind] } as CSSProperties}>
        {whole.slice(start, h.end)}
      </mark>,
    );
    at = h.end;
  }
  out.push(whole.slice(at));
  return (
    <span className={styles.ghost}>
      {out}
      <kbd className={styles.ghostKey}>→</kbd>
    </span>
  );
}

/* A small picture of what a step made. Drawn, not real: enough to
   recognise a deck from an invoice at a glance. */
function Thumb({ p, tint, label }: { p: Preview; tint: string; label: string }) {
  const style = { "--tint": tint } as CSSProperties;
  if (p === "deck")
    return (
      <span className={`${styles.thumb} ${styles.thDeck}`} style={style} aria-hidden="true">
        <span className={styles.thSlide} />
        <span className={styles.thSlide} />
        <span className={styles.thSlide}>
          <i className={styles.thLine} style={{ width: "55%" }} />
          <span className={styles.thBars}>
            {[40, 65, 90].map((h) => <i key={h} style={{ height: `${h}%` }} />)}
          </span>
        </span>
      </span>
    );
  if (p === "chart")
    return (
      <span className={styles.thumb} style={style} aria-hidden="true">
        <span className={`${styles.thBars} ${styles.thBarsBig}`}>
          {[45, 60, 52, 88].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
        </span>
        <span className={styles.thAxis}>Jul · Aug · Sep</span>
      </span>
    );
  if (p === "quote")
    return (
      <span className={`${styles.thumb} ${styles.thQuote}`} style={style} aria-hidden="true">
        “Made to be used.”
      </span>
    );
  if (p === "email")
    return (
      <span className={`${styles.thumb} ${styles.thText}`} style={style} aria-hidden="true">
        <b>To Dana</b>
        <i className={styles.thLine} style={{ width: "90%" }} />
        <i className={styles.thLine} style={{ width: "75%" }} />
        <i className={styles.thLine} style={{ width: "40%" }} />
      </span>
    );
  if (p === "invoice")
    return (
      <span className={`${styles.thumb} ${styles.thText}`} style={style} aria-hidden="true">
        <b>INV-0142</b>
        <i className={styles.thLine} style={{ width: "70%" }} />
        <i className={styles.thLine} style={{ width: "50%" }} />
        <strong className={styles.thTotal}>$2,400</strong>
      </span>
    );
  if (p === "invite")
    return (
      <span className={`${styles.thumb} ${styles.thCal}`} style={style} aria-hidden="true">
        <i className={styles.thLine} style={{ width: "80%" }} />
        <span className={styles.thEvent}>{label}</span>
        <i className={styles.thLine} style={{ width: "60%" }} />
      </span>
    );
  if (p === "checklist")
    return (
      <span className={`${styles.thumb} ${styles.thText}`} style={style} aria-hidden="true">
        {[80, 65, 72].map((w, i) => (
          <span key={i} className={styles.thCheck}>
            <i className={styles.thBox} data-on={i === 0 || undefined} />
            <i className={styles.thLine} style={{ width: `${w}%` }} />
          </span>
        ))}
      </span>
    );
  return (
    <span className={`${styles.thumb} ${styles.thText}`} style={style} aria-hidden="true">
      <b>Case study</b>
      {[95, 88, 92, 60].map((w, i) => <i key={i} className={styles.thLine} style={{ width: `${w}%` }} />)}
    </span>
  );
}

function Glyph({ s, small }: { s: Suggestion; small?: boolean }) {
  return (
    <span className={`${styles.glyph} ${small ? styles.glyphSmall : ""}`} style={{ "--tint": TINT[s.kind] } as CSSProperties} aria-hidden="true">
      {s.glyph}
    </span>
  );
}

type CardProps = {
  s: Live;
  isActive: boolean;
  onAccept: (id: string) => void;
  onDismiss?: (id: string) => void;
  /* what a press on the card does, if not adding it */
  onPress?: () => void;
};

/* The card is two real buttons side by side, never one inside the
   other: the body adds it, the × hides it. Both are in the tab order. */
function CardBody({ s, isActive, onAccept, onDismiss, onPress }: CardProps) {
  return (
    <>
      <button type="button" className={`${styles.cardMain} ${s.guess ? styles.cardGuess : ""}`} onClick={() => (onPress ? onPress() : onAccept(s.id))} aria-label={`Add ${s.title}, ${KIND_LABEL[s.kind]}${s.why ? `. Suggested: ${s.why}` : ""}`}>
      <Glyph s={s} />
      <span className={styles.cardText}>
        <span className={styles.cardTitle}>{s.title}</span>
        <span className={styles.cardDetail}>{s.why ?? s.detail}</span>
      </span>
      <span className={styles.cardSide}>
        <span className={styles.kind} style={{ color: INK[s.kind] }}>
          {KIND_LABEL[s.kind]}
        </span>
        {s.guess ? (
          isActive ? <kbd className={styles.tab}>Tab</kbd> : <span className={styles.from}>{s.guess === "ahead" ? "Next, likely" : "You may need"}</span>
        ) : s.tentative ? (
          <span className={styles.from}>“{s.word}…”</span>
        ) : isActive ? (
          <kbd className={styles.tab}>Tab</kbd>
        ) : (
          <span className={styles.from}>“{s.word}”</span>
        )}
      </span>
      </button>
      {onDismiss && (
        <button type="button" aria-label={`Hide ${s.title}`} className={styles.cardX} onClick={() => onDismiss(s.id)}>
          ×
        </button>
      )}
    </>
  );
}

type FromWord = (id: string, restX?: number) => Pose;
type Motion = { fromWord: FromWord; enter: (id: string) => Transition; leave: Pose & { transition: Transition } };

/* ------------------------------------------------------------- Stack */
function Stack({
  items,
  active,
  pile,
  fanned,
  setFanned,
  fromWord,
  enter,
  leave,
  onAccept,
  onDismiss,
  reduce,
}: Pick<Motion, "enter" | "leave"> & {
  items: Live[];
  active: string | null;
  pile: number;
  fanned: boolean;
  setFanned: (b: boolean) => void;
  fromWord: FromWord;
  onAccept: (id: string) => void;
  onDismiss: (id: string) => void;
  reduce: boolean;
}) {
  /* in the order the words came: a new card tucks in behind the
     pile instead of shoving everything back to take the front */
  const order = items;
  const open = fanned && order.length > 1;
  return (
    <div
      className={styles.stack}
      onPointerEnter={(e) => e.pointerType === "mouse" && setFanned(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setFanned(false)}
      /* keyboard: tabbing into the pile fans it out so each card can be reached */
      onFocus={() => setFanned(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFanned(false)}
    >
      <AnimatePresence>
        {order.map((s, i) => {
          const depth = Math.min(i, pile);
          const hidden = !open && i >= pile;
          const y = open ? -i * 72 : -depth * 10;
          const scale = open || reduce ? 1 : 1 - depth * 0.05;
          return (
            <motion.div
              key={s.id}
              layoutId={`s-${s.id}`}
              className={styles.card}
              style={{ zIndex: 50 - i, pointerEvents: hidden ? "none" : undefined }}
              /* cards behind the front one show only their edge, so
                 their words never ghost through its glass */
              data-back={(!open && i > 0) || undefined}
              initial={fromWord(s.id)}
              animate={{ opacity: hidden ? 0 : 1, x: 0, y, scale, filter: "blur(0px)" }}
              exit={leave}
              transition={enter(s.id)}
            >
              <CardBody
                s={s}
                isActive={s.id === active}
                onAccept={onAccept}
                onDismiss={onDismiss}
                onPress={!open && order.length > 1 && i > 0 ? () => setFanned(true) : undefined}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.button
            key="less"
            className={styles.more}
            style={{ y: -(order.length - 1) * 72 - 6 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.2, ease: EASE_OUT, delay: 0.1 }}
            onClick={() => setFanned(false)}
          >
            Show less
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------ Tether */
const TETHER_W = 288;
function Tether({
  item,
  others,
  anchors,
  stageW,
  spring,
  fromWord,
  enter,
  leave,
  onAccept,
  onDismiss,
  onPick,
}: Pick<Motion, "enter" | "leave"> & {
  item: Live | null;
  others: Live[];
  anchors: Record<string, Anchor>;
  stageW: number;
  spring: Transition;
  fromWord: FromWord;
  onAccept: (id: string) => void;
  onDismiss: (id: string) => void;
  onPick: (id: string) => void;
}) {
  const a = item ? anchors[item.id] : undefined;
  const w = Math.min(TETHER_W, stageW - 16);
  const left = a ? Math.max(8, Math.min(stageW - w - 8, a.x - w / 2)) : 8;
  /* the stalk drops from the card to the bar right over the word,
     wherever the card had to stop against the edge */
  const stalkX = a ? Math.max(18, Math.min(w - 18, a.x - left)) : w / 2;
  return (
    <div className={styles.tether}>
      <AnimatePresence>
        {item && (
          <motion.div
            key="tether"
            className={styles.tetherBox}
            style={{ width: w }}
            initial={(() => {
              const f = fromWord(item.id, left + w / 2);
              return { ...f, x: left + (f.x ?? 0) };
            })()}
            animate={{ opacity: 1, x: left, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={leave}
            transition={enter(item.id)}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={item.id}
                layoutId={`s-${item.id}`}
                className={`${styles.card} ${styles.cardTether}`}
                initial={{ opacity: 0, filter: "blur(2px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(2px)" }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
              >
                <CardBody s={item} isActive onAccept={onAccept} onDismiss={onDismiss} />
              </motion.div>
            </AnimatePresence>
            {others.length > 1 && (
              <div className={styles.dots}>
                {others.map((o) => (
                  <button
                    key={o.id}
                    aria-label={`Show ${o.title}`}
                    aria-pressed={o.id === item.id}
                    className={styles.dot}
                    style={{ "--c": o.id === item.id ? TINT[o.kind] : undefined } as CSSProperties}
                    onClick={() => onPick(o.id)}
                  />
                ))}
              </div>
            )}
            <motion.span
              className={styles.stalk}
              animate={{ left: stalkX }}
              transition={spring}
              style={{ background: TINT[item.kind] }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------- Shelf */
function Shelf({
  items,
  active,
  spring,
  fromWord,
  enter,
  leave,
  onAccept,
}: Pick<Motion, "enter" | "leave"> & {
  items: Live[];
  active: string | null;
  spring: Transition;
  fromWord: FromWord;
  onAccept: (id: string) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [active, items.length]);
  return (
    <AnimatePresence initial={false}>
      {items.length > 0 && (
        <motion.div
          key="shelf"
          className={styles.shelf}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={spring}
        >
          <div className={styles.shelfInner} ref={row}>
            <AnimatePresence mode="popLayout">
              {items.map((s) => (
                <motion.button
                  key={s.id}
                  data-id={s.id}
                  layout
                  layoutId={`s-${s.id}`}
                  className={`${styles.pill} ${s.id === active ? styles.pillActive : ""} ${s.tentative ? styles.pillTentative : ""} ${s.guess ? styles.pillGuess : ""}`}
                  /* a guess says why on hover, and reads as an offer */
                  title={s.why}
                  style={{ "--tint": TINT[s.kind] } as CSSProperties}
                  initial={{ ...fromWord(s.id), x: 0, y: 4 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={leave}
                  transition={enter(s.id)}
                  onClick={() => onAccept(s.id)}
                  aria-label={`Add ${s.title}, ${KIND_LABEL[s.kind]}${s.why ? `. Suggested: ${s.why}` : ""}`}
                >
                  <Glyph s={s} small />
                  <span className={styles.pillTitle}>{s.title}</span>
                  {s.id === active && !s.tentative && <kbd className={styles.tab}>Tab</kbd>}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
