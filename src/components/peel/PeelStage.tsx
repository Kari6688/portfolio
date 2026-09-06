"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { animate, useMotionValue, type AnimationPlaybackControls } from "motion/react";
import {
  creaseGradientOffset,
  creaseK,
  peelFrame,
  HOVER_FOLD,
  RESTING_FOLD,
} from "./geometry";
import styles from "./peel.module.css";

type Props = {
  /** The page you are currently on — the sheet that peels away. */
  children: ReactNode;
  /** The page underneath, revealed by the fold. Inert until committed. */
  under: ReactNode;
  /** Where to go once the sheet has been turned. */
  href: string;
  /** Copy for the corner pill. */
  pillLabel: string;
  /** Screen-reader label for the drag handle. */
  handleLabel: string;
  hint?: string;
  /**
   * Play the fold in reverse on mount — used when arriving from the other
   * side so the sheet appears to settle back down rather than cutting in.
   */
  settleOnMount?: boolean;
};

const COMMIT_RATIO = 0.42;

export default function PeelStage({
  children,
  under,
  href,
  pillLabel,
  handleLabel,
  hint,
  settleOnMount = false,
}: Props) {
  const router = useRouter();

  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const flapWrapRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);

  const fold = useMotionValue(settleOnMount ? 0 : RESTING_FOLD);
  const runRef = useRef<AnimationPlaybackControls | null>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const draggingRef = useRef(false);
  const committedRef = useRef(false);
  const lastPaintedRef = useRef(-1);

  const [reduced, setReduced] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [committing, setCommitting] = useState(false);

  /* ------------------------------------------------------------- paint */
  const paint = useCallback((t: number) => {
    const { w, h } = sizeRef.current;
    if (!w || !h) return;
    if (Math.abs(t - lastPaintedRef.current) < 0.25) return;
    lastPaintedRef.current = t;

    const f = peelFrame(w, h, t);

    if (sheetRef.current) sheetRef.current.style.clipPath = f.staticClip;
    if (flapRef.current) flapRef.current.style.clipPath = f.flapClip;
    if (flapWrapRef.current) {
      flapWrapRef.current.style.transform = f.flapTransform;
      // The lifted sheet throws a longer, softer shadow the further it goes.
      const lift = Math.min(1, f.progress * 3);
      flapWrapRef.current.style.filter =
        `drop-shadow(${-10 - lift * 26}px ${10 + lift * 20}px ${18 + lift * 34}px rgba(30,28,38,${0.16 + lift * 0.12}))` +
        ` drop-shadow(-2px 2px 3px rgba(30,28,38,0.12))`;
    }
    /*
      Every gradient on the fold is measured along the same 45° axis the
      crease lies on, so lighting stays welded to the fold instead of to the
      viewport. `a` is where the crease falls on that axis and `b` is the
      sheet's free corner, so `span` is the width of the flap itself.
    */
    const k = creaseK(w, t);
    const a = creaseGradientOffset(h, k);
    const bEdge = creaseGradientOffset(h, w);
    const span = Math.max(1, bEdge - a);

    if (shadowRef.current) {
      shadowRef.current.style.clipPath = f.flapClip;
      shadowRef.current.style.background = `linear-gradient(45deg,
        rgba(22,20,30,0) ${a - 3}px,
        rgba(22,20,30,0.34) ${a + 1}px,
        rgba(22,20,30,0.17) ${a + 10}px,
        rgba(22,20,30,0.07) ${a + 26}px,
        rgba(22,20,30,0) ${a + 62}px)`;
      shadowRef.current.style.opacity = String(Math.min(1, f.progress * 5));
    }

    if (shadeRef.current) {
      // Light rakes off the crease and falls away towards the free tip.
      shadeRef.current.style.background = `linear-gradient(45deg,
        rgba(255,255,255,0.92) ${a}px,
        rgba(247,246,243,0.52) ${a + span * 0.14}px,
        rgba(214,211,205,0.42) ${a + span * 0.48}px,
        rgba(179,175,169,0.5) ${a + span * 0.82}px,
        rgba(151,147,142,0.6) ${bEdge}px)`;
    }

    if (sheenRef.current) {
      const w1 = Math.min(7, span * 0.07);
      const w2 = Math.min(26, span * 0.2);
      const w3 = Math.min(64, span * 0.38);
      sheenRef.current.style.background = `linear-gradient(45deg,
        rgba(255,255,255,0) ${a - 2}px,
        rgba(255,255,255,0.8) ${a + w1}px,
        rgba(255,255,255,0.1) ${a + w2}px,
        rgba(255,255,255,0) ${a + w3}px)`;
    }

    if (chromeRef.current) {
      // The pill is printed on the sheet, so it leaves with the fold.
      const fade = 1 - Math.min(1, Math.max(0, (t - 150) / 80));
      chromeRef.current.style.opacity = String(fade);
      chromeRef.current.style.pointerEvents = fade < 0.35 ? "none" : "";
    }
  }, []);

  /* --------------------------------------------------- size + listeners */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      sizeRef.current = { w: el.clientWidth, h: el.clientHeight };
      lastPaintedRef.current = -1;
      paint(fold.get());
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fold, paint]);

  useEffect(() => {
    const unsub = fold.on("change", paint);
    return () => unsub();
  }, [fold, paint]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* ------------------------------------------- settle in when arriving */
  useEffect(() => {
    if (!settleOnMount) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fold.set(RESTING_FOLD);
      return;
    }
    const { w, h } = sizeRef.current;
    fold.set(w + h);
    runRef.current = animate(fold, RESTING_FOLD, {
      duration: 0.86,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => runRef.current?.stop();
  }, [settleOnMount, fold]);

  const stop = () => {
    runRef.current?.stop();
    runRef.current = null;
  };

  const springTo = (target: number, opts?: { stiffness?: number; damping?: number }) => {
    stop();
    runRef.current = animate(fold, target, {
      type: "spring",
      stiffness: opts?.stiffness ?? 220,
      damping: opts?.damping ?? 26,
      mass: 0.9,
    });
  };

  /* ------------------------------------------------------------ commit */
  const commit = useCallback(() => {
    if (committedRef.current) return;
    committedRef.current = true;
    setCommitting(true);

    if (reduced) {
      router.push(href);
      return;
    }

    stop();
    const { w, h } = sizeRef.current;
    // Turning the sheet the rest of the way: quick to lift, easing out as
    // the page lies flat on the other side.
    runRef.current = animate(fold, w + h, {
      duration: 0.72,
      ease: [0.32, 0.86, 0.28, 1],
    });
    // Hand over slightly before the fold finishes: the destination is
    // already painted underneath, so the swap lands inside the motion.
    window.setTimeout(() => router.push(href), 520);
  }, [fold, href, reduced, router]);

  /* -------------------------------------------------------- pointer UX */
  const foldFromEvent = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return RESTING_FOLD;
    const r = el.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    // Distance the corner has been pulled along the page diagonal.
    return Math.max(RESTING_FOLD * 0.35, r.width - x + y);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduced || committedRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    stop();
    fold.set(foldFromEvent(e.clientX, e.clientY));
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    fold.set(foldFromEvent(e.clientX, e.clientY));
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const { w, h } = sizeRef.current;
    if (fold.get() > (w + h) * COMMIT_RATIO) commit();
    else springTo(RESTING_FOLD, { stiffness: 190, damping: 22 });
  };

  const onEnter = () => {
    if (draggingRef.current || committedRef.current || reduced) return;
    setShowHint(true);
    springTo(HOVER_FOLD, { stiffness: 260, damping: 30 });
  };

  const onLeave = () => {
    setShowHint(false);
    if (draggingRef.current || committedRef.current || reduced) return;
    springTo(RESTING_FOLD, { stiffness: 200, damping: 26 });
  };

  return (
    <div className={styles.stage} ref={stageRef}>
      {/*
        The page underneath is painted so the fold reveals something real,
        but it must not exist for a keyboard or a screen reader until it is
        the page you are on — `inert` takes it out of the tab order and the
        accessibility tree, which `aria-hidden` alone does not do.
      */}
      <div className={`${styles.under} ${styles.underInert}`} inert>
        {under}
      </div>

      <div className={styles.castShadow} ref={shadowRef} />

      <div className={styles.sheet} ref={sheetRef}>
        {children}
      </div>

      <div className={styles.flapWrap} ref={flapWrapRef} aria-hidden="true">
        <div className={styles.flap} ref={flapRef}>
          <div className={styles.flapPaper} />
          <div className={styles.flapBleed} />
          <div className={styles.flapFibre} />
          <div className={styles.flapShade} ref={shadeRef} />
          <div className={styles.flapSheen} ref={sheenRef} />
        </div>
      </div>

      <button
        type="button"
        className={styles.grab}
        style={{ width: 220, height: 220 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onFocus={onEnter}
        onBlur={onLeave}
        onClick={commit}
        aria-label={handleLabel}
      />

      <div className={styles.chrome} ref={chromeRef}>
        <a
          href={href}
          className={`${styles.pill} bit ${committing ? styles.pillHidden : ""}`}
          onClick={(e) => {
            if (reduced) return;
            e.preventDefault();
            commit();
          }}
        >
          {pillLabel}
          <span className={styles.pillArrow} aria-hidden="true">
            ↗
          </span>
        </a>

        {hint ? (
          <p
            className={`${styles.hint} bit ${showHint && !committing ? styles.hintOn : ""}`}
            aria-hidden="true"
          >
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
