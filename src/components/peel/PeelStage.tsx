"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { animate, useMotionValue, type AnimationPlaybackControls } from "motion/react";
import { useDialKit, type TransitionConfig } from "dialkit";
import Pill from "@/components/ui/Pill";
import CursorFollow from "@/components/ui/CursorFollow";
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
};

const COMMIT_RATIO = 0.42;
/*
  Past this, the gesture was a drag and the click it ends with is not a
  click. A press on the corner commits the turn outright — that is the
  affordance for a pointer that does not want to drag, and for the keyboard
  — but pointer capture means the browser fires that same click at the
  handle after any press-drag-release, wherever the pointer actually went.
  Without this, pulling the corner a little and letting go turned the page
  anyway, against the decision endDrag had just made.
*/
const CLICK_SLOP = 8;

/*
  Leans in, carries through the middle and sets down. Softer on the way out
  than the --ease-in-out token it started from: at [0.65, 0, 0.35, 1] the
  turn peaked at 2.9x its average speed and then spent 178ms of a 620ms
  turn covering the last tenth of the travel, which read as a rush followed
  by a crawl. This holds the same shape at 2.3x and 158ms.
*/
const EASE_IN_OUT: [number, number, number, number] = [0.58, 0, 0.45, 1];
const TURN_MS = 620;

/* How long the preview stays hidden on arrival before it is brought back,
   if the browser has not offered an idle moment by then. Nothing is
   waiting on it — the sheet covers it — so this is only a ceiling. */
const ARRIVE_MS = 540;

/*
  Focus is the other half of the turn. The sheet you are leaving softens as
  it lifts and the page underneath sharpens as it is uncovered, so depth
  reads as depth of field and not only as geometry. Both are driven off the
  same fold progress, so a slow drag dissolves as slowly as you pull it.
*/
const SHEET_BLUR_MAX = 5;
const UNDER_BLUR_MAX = 9;
/* Below this the corner is only being hovered or nudged — the page has no
   business going soft for that. */
const FOCUS_START = 0.08;
const FOCUS_SPAN = 0.55;

const focusT = (progress: number, start: number, span: number) =>
  Math.max(0, Math.min(1, (progress - start) / span));

/*
  DialKit and motion describe a transition slightly differently: DialKit
  names the tween type "easing" where motion calls it "tween", and a spring
  given a visualDuration must not also be handed the stiffness it was
  configured with — motion takes whichever it sees, and passing both makes
  the dial look broken. This maps one shape onto the other rather than
  casting between them.
*/
function toTransition(t: TransitionConfig) {
  if (t.type === "spring") {
    return t.visualDuration !== undefined
      ? {
          type: "spring" as const,
          visualDuration: t.visualDuration,
          bounce: t.bounce ?? 0,
        }
      : {
          type: "spring" as const,
          stiffness: t.stiffness ?? 220,
          damping: t.damping ?? 26,
          mass: t.mass ?? 0.9,
        };
  }
  return { type: "tween" as const, duration: t.duration, ease: t.ease };
}

/* Server-rendered too, so fall back to useEffect where there is no layout. */
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function PeelStage({
  children,
  under,
  href,
  pillLabel,
  handleLabel,
}: Props) {
  const router = useRouter();

  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const flapWrapRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);
  const underRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const fold = useMotionValue(RESTING_FOLD);
  /* Springs on the same config as the fold, so reaching for the corner is
     one gesture rather than two things happening at once. */
  const scaleMV = useMotionValue(1);
  const scaleRunRef = useRef<AnimationPlaybackControls | null>(null);
  const runRef = useRef<AnimationPlaybackControls | null>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const draggingRef = useRef(false);
  /* The pointer position waiting to be read, and the frame that will read
     it. See onPointerMove. */
  const pendingMoveRef = useRef<{ x: number; y: number } | null>(null);
  const moveRafRef = useRef(0);
  /* Where the press started, and how far it has been from there since. */
  const pressRef = useRef({ x: 0, y: 0, moved: 0 });
  const committedRef = useRef(false);
  const lastPaintedRef = useRef(-1);
  /*
    The crease anchors the three gradients are measured from, as last
    written. Every one of them is a soft falloff over hundreds of pixels,
    so a sub-pixel move in the anchor is invisible — but writing the
    background re-parses the gradient and repaints the flap, which is not.
    Rounding to 2px and skipping the write when nothing changed takes those
    three repaints out of roughly half the frames of a turn, and out of
    almost every frame of a slow drag, which is where a finger is actually
    waiting on them.
  */
  const lastGradRef = useRef({ a: NaN, span: NaN });
  const lastShadowOpacityRef = useRef(-1);
  const lastSheetBlurRef = useRef(-1);
  const lastUnderBlurRef = useRef(-1);

  const [reduced, setReduced] = useState(false);
  const [committing, setCommitting] = useState(false);
  /* paint() runs per frame and cannot read state, so the preference is
     mirrored into a ref and read from there. */
  const reducedRef = useRef(false);

  /*
    The numbers behind the turn, exposed as live controls. Every default
    here is the constant it replaces, so the turn is unchanged until a dial
    is actually moved.
  */
  const dials = useDialKit("Page turn", {
    /*
      The committed turn — the part that runs once you let go. A transition
      control rather than a duration slider, so the curve is tunable
      alongside the length: the flip's feel is mostly in the curve, and the
      length only says how long you watch it. Switching this control to
      spring works too; toTransition maps either shape onto motion.
    */
    turn: { type: "easing", duration: TURN_MS / 1000, ease: EASE_IN_OUT },
    /*
      One spring for the corner, expressed the way the turn is actually
      thought about. It replaces four stiffness/damping pairs that only
      differed by a little; these numbers are the closest equivalent of the
      old default — stiffness 220, damping 26, mass 0.9 works out to a
      damping ratio of 0.92, so a bounce of 1 - 0.92, settling in ~0.3s.
    */
    spring: { type: "spring", visualDuration: 0.3, bounce: 0.08 },
    /* The page swells a little as you reach for the corner. 1 is off. */
    hoverScale: [1, 1, 1.08, 0.002],
    /* The flap's cast shadow, in pixels. Held constant through a turn —
       see the note in paint() — so this is the radius itself, not a base
       that the lift multiplies. */
    shadowBlur: [34, 0, 80],
    /*
      The step is spelled out because DialKit infers one from the range —
      10 over a span this wide — and re-registering a panel snaps its value
      to that grid. Left implicit, 92 and 138 became 90 and 140 the first
      time the turn re-registered the panel. A pixel is the granularity you
      want here regardless.
    */
    corner: {
      resting: [RESTING_FOLD, 40, 200, 1],
      hover: [HOVER_FOLD, 60, 280, 1],
    },
    focus: {
      sheetBlur: [SHEET_BLUR_MAX, 0, 16],
      underBlur: [UNDER_BLUR_MAX, 0, 24],
      start: [FOCUS_START, 0, 0.4],
      span: [FOCUS_SPAN, 0.1, 1],
    },
  }, {
    /*
      Both routes mount a PeelStage and a committed turn unmounts the one
      you started from, so the panel has to outlive the component. Left to
      itself DialKit names the panel after React's useId, marks it
      throwaway (retainOnUnmount follows whether an id was given) and drops
      its values on unregister — which meant testing a dial was the one
      thing guaranteed to reset it. A fixed id keeps a single panel across
      home and brand; persist carries the numbers across a reload.
    */
    id: "page-turn",
    persist: true,
  });

  /* Same trick as the motion preference: paint() and commit() both run
     outside React's render, so the current values are mirrored into a ref
     they can read without being rebuilt on every dial change. */
  const tuning = useRef(dials);
  tuning.current = dials;

  /* ------------------------------------------------------------- paint */
  const paint = useCallback((t: number) => {
    const { w, h } = sizeRef.current;
    if (!w || !h) return;
    if (Math.abs(t - lastPaintedRef.current) < 0.25) return;
    lastPaintedRef.current = t;

    const f = peelFrame(w, h, t);

    if (sheetRef.current) sheetRef.current.style.clipPath = f.staticClip;
    if (flapRef.current) flapRef.current.style.clipPath = f.flapClip;
    /*
      The scale has to be applied BEFORE the reflection, and about the same
      origin as the sheet's. Scaling about a point commutes with reflecting
      in a line — S(R(p)) is the reflection of the scaled sheet in the
      scaled crease — so composing it this way keeps the flap welded to the
      crease. Applying it after the reflection would shear the fold open.
    */
    const scale = scaleMV.get();
    if (sheetRef.current) {
      sheetRef.current.style.transform = scale === 1 ? "" : `scale(${scale})`;
    }
    if (flapWrapRef.current) {
      flapWrapRef.current.style.transform =
        scale === 1 ? f.flapTransform : `scale(${scale}) ${f.flapTransform}`;
      /*
        The lifted sheet throws a longer, darker shadow the further it goes
        — through offset and alpha only. The blur radius is deliberately
        constant: Chromium caches a filter's blurred output and throws that
        cache away whenever the radius changes, so a radius that moved every
        frame meant re-blurring a full-viewport layer every frame. Measured
        over five turns each, holding it still took the median frame from
        83ms to 50ms. Rounding the radius instead of pinning it does not
        work — any change is a full invalidation, so fewer changes is not
        fewer misses (q8 and q12 both came back at the baseline 83ms).
      */
      const lift = Math.min(1, f.progress * 3);
      flapWrapRef.current.style.filter =
        `drop-shadow(${-10 - lift * 26}px ${10 + lift * 20}px ${tuning.current.shadowBlur}px rgba(30,28,38,${0.16 + lift * 0.12}))` +
        ` drop-shadow(-2px 2px 3px rgba(30,28,38,0.12))`;
    }
    /*
      Every gradient on the fold is measured along the same 45° axis the
      crease lies on, so lighting stays welded to the fold instead of to the
      viewport. `a` is where the crease falls on that axis and `b` is the
      sheet's free corner, so `span` is the width of the flap itself.
    */
    const k = creaseK(w, t);
    const aRaw = creaseGradientOffset(h, k);
    const bEdge = creaseGradientOffset(h, w);
    /* Snapped, so the comparison below has something stable to compare. */
    const a = Math.round(aRaw / 2) * 2;
    const span = Math.max(1, Math.round((bEdge - aRaw) / 2) * 2);
    const gradMoved =
      a !== lastGradRef.current.a || span !== lastGradRef.current.span;
    if (gradMoved) lastGradRef.current = { a, span };

    if (shadowRef.current) {
      shadowRef.current.style.clipPath = f.flapClip;
      /* Saturates a fifth of the way in and then never changes again. */
      const shadowOpacity = Math.min(1, f.progress * 5);
      if (shadowOpacity !== lastShadowOpacityRef.current) {
        lastShadowOpacityRef.current = shadowOpacity;
        shadowRef.current.style.opacity = String(shadowOpacity);
      }
    }

    if (gradMoved && shadowRef.current) {
      shadowRef.current.style.background = `linear-gradient(45deg,
        rgba(22,20,30,0) ${a - 3}px,
        rgba(22,20,30,0.34) ${a + 1}px,
        rgba(22,20,30,0.17) ${a + 10}px,
        rgba(22,20,30,0.07) ${a + 26}px,
        rgba(22,20,30,0) ${a + 62}px)`;
    }

    if (gradMoved && shadeRef.current) {
      // Light rakes off the crease and falls away towards the free tip.
      shadeRef.current.style.background = `linear-gradient(45deg,
        rgba(255,255,255,0.92) ${a}px,
        rgba(247,246,243,0.52) ${a + span * 0.14}px,
        rgba(214,211,205,0.42) ${a + span * 0.48}px,
        rgba(179,175,169,0.5) ${a + span * 0.82}px,
        rgba(151,147,142,0.6) ${bEdge}px)`;
    }

    /*
      Depth of field, tied to the same progress as the geometry: the sheet
      that is lifting away loses focus, the page being uncovered gains it.
      Written straight to style rather than through a transition, so the
      blur tracks the fold frame for frame instead of chasing it.
    */
    if (!reducedRef.current) {
      const { focus: fx } = tuning.current;
      const focus = focusT(f.progress, fx.start, fx.span);
      /*
        Snapped to a third of a pixel, and skipped when that has not moved.
        A blur is the most expensive thing on this page to change: the
        radius is what a browser caches its blurred output against, so any
        new value throws the cache away and re-blurs a layer the size of
        the window — and during a slow drag the radius was creeping by
        hundredths of a pixel a frame, every one of them paying that in
        full for a difference nobody can see.
      */
      const sheetBlur = Math.round(focus * fx.sheetBlur * 3) / 3;
      const underBlur = Math.round((1 - focus) * fx.underBlur * 3) / 3;
      if (sheetRef.current && sheetBlur !== lastSheetBlurRef.current) {
        lastSheetBlurRef.current = sheetBlur;
        sheetRef.current.style.filter =
          sheetBlur > 0 ? `blur(${sheetBlur.toFixed(2)}px)` : "";
      }
      if (underRef.current && underBlur !== lastUnderBlurRef.current) {
        lastUnderBlurRef.current = underBlur;
        underRef.current.style.filter = `blur(${underBlur.toFixed(2)}px)`;
      }
    }

    if (gradMoved && sheenRef.current) {
      const w1 = Math.min(7, span * 0.07);
      const w2 = Math.min(26, span * 0.2);
      const w3 = Math.min(64, span * 0.38);
      sheenRef.current.style.background = `linear-gradient(45deg,
        rgba(255,255,255,0) ${a - 2}px,
        rgba(255,255,255,0.8) ${a + w1}px,
        rgba(255,255,255,0.1) ${a + w2}px,
        rgba(255,255,255,0) ${a + w3}px)`;
    }
    // scaleMV is a stable motion value; named so the dependency rule holds.
  }, [scaleMV]);

  /* Set before anything paints: paint() consults this on the first frame. */
  useIsoLayoutEffect(() => {
    reducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
  }, []);

  /* --------------------------------------------------- size + listeners */
  /* Layout effect, not effect: the first paint has to already carry the
     real fold geometry, or the frame renders whatever the CSS defaults
     happen to be before any of this runs. */
  useIsoLayoutEffect(() => {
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

  /* paint() dedupes on the fold value, so a frame where only the scale
     moved would be dropped — clear the guard before asking for it. */
  useEffect(() => {
    const unsub = scaleMV.on("change", () => {
      lastPaintedRef.current = -1;
      paint(fold.get());
    });
    return () => unsub();
  }, [scaleMV, fold, paint]);

  /*
    Arriving from a turn: the sheet starts as soft as the preview that was
    showing under the fold a moment ago, then comes into focus.

    Applied in a layout effect, straight onto the nodes, for two reasons.
    Setting state would paint one sharp frame before the class landed —
    a visible pop — and putting it in the rendered className would make the
    client's first render disagree with the prerendered HTML. Writing to the
    DOM before the browser paints avoids both.

    The page underneath is hidden for the duration. On the destination it is
    the page we just left, so anything that lets it through — the blur
    feathering the sheet's edges, or the sheet being briefly translucent —
    reads as the old page flashing back.
  */
  useIsoLayoutEffect(() => {
    let flagged = false;
    try {
      flagged = sessionStorage.getItem("peel:arrived") === "1";
      if (flagged) sessionStorage.removeItem("peel:arrived");
    } catch {
      return;
    }
    if (!flagged) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const under = underRef.current;
    /*
      Set for the life of this mount. It switches the page's own staggered
      reveal off rather than rushing it — rushing was the flash: the timing
      came back mid-flight and every element replayed its tail. Nothing
      removes this, and a page reached any other way mounts a fresh stage
      without it, so an ordinary load still reveals normally.
    */
    stageRef.current?.setAttribute("data-arrived", "");
    under?.classList.add(styles.underHidden);

    /*
      Bringing the preview back is a full-page blur being rastered for the
      first time, so it waits for a moment when nothing else is happening
      rather than landing on the frame the turn finished on — which is
      exactly where a hitch gets read as part of the animation. Nothing is
      visible either way: the sheet is opaque and covers it completely.
    */
    const show = () => under?.classList.remove(styles.underHidden);
    const idle = window.requestIdleCallback;
    if (idle) {
      const h = idle(show, { timeout: ARRIVE_MS });
      return () => window.cancelIdleCallback(h);
    }
    const t = window.setTimeout(show, ARRIVE_MS);
    return () => window.clearTimeout(t);
  }, []);

  /*
    Warm the destination as soon as the stage exists, rather than waiting
    for the corner to be hovered.

    The page under the fold is already painted — it is rendered on every
    mount — but the route is not: the turn ends in router.push, and until
    this session has the destination's payload and chunk, that push has to
    fetch them before React can hand over. A hover gave it the length of
    one turn at best, and a touch gave it nothing at all, because there is
    no pointerenter before a tap. Either way the stall landed at the very
    end of the turn, with the sheet already off-screen — the point at which
    a page turn most obviously reads as having snagged.
  */
  useEffect(() => {
    router.prefetch(href);
  }, [router, href]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedRef.current = mq.matches;
      setReduced(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* Both layers scale about the page's top-left so the flap's reflection
     and the sheet stay in the same coordinate space. */
  useIsoLayoutEffect(() => {
    if (sheetRef.current) sheetRef.current.style.transformOrigin = "0 0";
  }, []);

  /* The resting fold is what the corner looks like when nobody is touching
     it, so that dial has to show its work straight away rather than waiting
     for the next hover to read it. */
  useEffect(() => {
    if (draggingRef.current || committedRef.current || reduced) return;
    fold.set(dials.corner.resting);
  }, [dials.corner.resting, fold, reduced]);

  const stop = () => {
    runRef.current?.stop();
    runRef.current = null;
  };

  /* One spring for the corner, straight off the dial. */
  const springTo = (target: number) => {
    stop();
    runRef.current = animate(fold, target, toTransition(tuning.current.spring));
  };

  const scaleTo = (target: number) => {
    scaleRunRef.current?.stop();
    scaleRunRef.current = animate(scaleMV, target, toTransition(tuning.current.spring));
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
    /*
      One continuous turn, then hand over. Navigating mid-turn used to swap
      a half-folded sheet for a freshly-mounted one at rest, which read as
      the page folding back on itself. Waiting for the fold to finish means
      the sheet is entirely off-screen and the destination — already painted
      underneath this whole time — is what you are looking at when the route
      actually changes, so the swap has nothing left to show.
    */
    const run = animate(fold, w + h, toTransition(tuning.current.turn));
    runRef.current = run;
    void run.then(() => {
      // The page under the fold has been soft this whole time; tell the
      // destination to pick that up and resolve into focus on arrival.
      try {
        sessionStorage.setItem("peel:arrived", "1");
      } catch {
        /* private mode — the page just arrives sharp */
      }
      router.push(href);
    });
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
    pressRef.current = { x: e.clientX, y: e.clientY, moved: 0 };
    stop();
    fold.set(foldFromEvent(e.clientX, e.clientY));
  };

  /*
    One fold write per frame, not one per event.

    A pointermove fires at the pointer's rate, which on a high-polling
    mouse or a trackpad delivering coalesced moves is several times the
    display's. Every one of them used to run the whole paint — two clip
    paths, three gradients and two blurs — synchronously inside the event
    handler, so most of that work was for frames that were never shown,
    and it was the handler that the next move had to queue behind. The
    latest position is kept and read back once, on the frame that is
    actually about to paint.
  */
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    /* Measured here rather than on the frame, so the distance is the one
       the pointer actually travelled and not the one it was sampled at. */
    const press = pressRef.current;
    press.moved = Math.max(
      press.moved,
      Math.hypot(e.clientX - press.x, e.clientY - press.y),
    );
    pendingMoveRef.current = { x: e.clientX, y: e.clientY };
    if (moveRafRef.current) return;
    moveRafRef.current = requestAnimationFrame(() => {
      moveRafRef.current = 0;
      const p = pendingMoveRef.current;
      if (p && draggingRef.current) fold.set(foldFromEvent(p.x, p.y));
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    /*
      Flush whatever the last frame had not picked up yet. Letting go is
      judged on where the fold actually is, and a position still sitting in
      the queue would have the decision made a frame behind the finger.
    */
    if (moveRafRef.current) {
      cancelAnimationFrame(moveRafRef.current);
      moveRafRef.current = 0;
      const p = pendingMoveRef.current;
      if (p) fold.set(foldFromEvent(p.x, p.y));
    }
    pendingMoveRef.current = null;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const { w, h } = sizeRef.current;
    if (fold.get() > (w + h) * COMMIT_RATIO) commit();
    else springTo(dials.corner.resting);
  };

  const onEnter = () => {
    if (committedRef.current) return;
    // warm the destination while the corner is being considered
    router.prefetch(href);
    if (draggingRef.current || reduced) return;
    springTo(dials.corner.hover);
    scaleTo(dials.hoverScale);
  };

  const onLeave = () => {
    if (draggingRef.current || committedRef.current || reduced) return;
    springTo(dials.corner.resting);
    scaleTo(1);
  };

  return (
    <div className={styles.stage} ref={stageRef}>
      {/*
        The page underneath is painted so the fold reveals something real,
        but it must not exist for a keyboard or a screen reader until it is
        the page you are on — `inert` takes it out of the tab order and the
        accessibility tree, which `aria-hidden` alone does not do.
      */}
      <div className={`${styles.under} ${styles.underInert}`} ref={underRef} inert>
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

      {/*
        Corner group. The drag handle fills the zone and owns both the click
        and the keyboard path; the pill is a label that rides the pointer,
        so it never gets between you and the target it is describing.
      */}
      <div
        className={styles.corner}
        ref={cornerRef}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
      >
        <button
          type="button"
          className={styles.grab}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onFocus={onEnter}
          onBlur={onLeave}
          onClick={() => {
            /* A press that went nowhere: commit. A drag has already been
               judged on where it ended, by endDrag. */
            if (pressRef.current.moved > CLICK_SLOP) return;
            commit();
          }}
          aria-label={handleLabel}
        />

        {!committing ? (
          <CursorFollow containerRef={cornerRef} className={styles.pillFollow}>
            <Pill>{pillLabel}</Pill>
          </CursorFollow>
        ) : null}
      </div>
    </div>
  );
}
