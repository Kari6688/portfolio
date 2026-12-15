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
  constrainCorner,
  cornerAt,
  peelFrame,
  COMMIT_AREA,
  HOVER_FOLD,
  RESTING_FOLD,
  type Pt,
} from "./geometry";
import {
  createCurl,
  supportsCurl,
  DEFAULT_LOOK,
  type CurlLook,
  type CurlRenderer,
} from "./curl";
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

/*
  Past this, the gesture was a drag and the click it ends with is not a
  click. A press on the corner commits the turn outright — that is the
  affordance for a pointer that does not want to drag, and for the keyboard
  — but pointer capture means the browser fires that same click at the
  handle after any press-drag-release, wherever the pointer actually went.
  Without this, pulling the corner a little and letting go turned the page
  anyway, against the decision endDrag had just made.

  A finger is not a mouse about this. A mouse that means to click moves a
  pixel or two; a thumb on glass rolls as it presses and lands anywhere
  inside about a centimetre, which at this density is fifteen pixels or
  so. Judged by the mouse's eight, a perfectly ordinary tap read as a
  drag of nothing, sprang the corner back, and left the page where it
  was — which is what "it does not work that well" was.
*/
const CLICK_SLOP = 8;
const TOUCH_SLOP = 16;
const slopFor = (type: string) => (type === "mouse" ? CLICK_SLOP : TOUCH_SLOP);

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

/* "#16141e" → "22,20,30", for an rgba() in a CSS filter. */
const rgbOf = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16) || 0;
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
};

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
  const lastFoldRef = useRef(-1);
  const shadowStripRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  /* The page itself, and the canvas it moves into where it can be curled. */
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const curlRef = useRef<CurlRenderer | null>(null);
  const [curl, setCurl] = useState(false);
  /* True once the canvas has drawn its first frame. Until then the flat
     sheet stays up, so the switch never shows an empty page. */
  const [curlReady, setCurlReady] = useState(false);
  const curlReadyRef = useRef(false);

  /*
    The lifted corner, as a point.

    This used to be a single scalar — the fold distance down the diagonal —
    which held the crease at 45° however you dragged. Two values let the
    corner go where the pointer actually is, and the crease angle falls out
    of where that is. Rest, hover and the committed turn still travel the
    diagonal, so everything that is not a drag is unchanged; `cornerAt` is
    the mapping from the old scalar to a point on it.
  */
  const start = cornerAt(0, RESTING_FOLD);
  const foldX = useMotionValue(start.x);
  const foldY = useMotionValue(start.y);
  /* Springs on the same config as the fold, so reaching for the corner is
     one gesture rather than two things happening at once. */
  const scaleMV = useMotionValue(1);
  const scaleRunRef = useRef<AnimationPlaybackControls | null>(null);
  const runRef = useRef<AnimationPlaybackControls | null>(null);
  const runYRef = useRef<AnimationPlaybackControls | null>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const draggingRef = useRef(false);
  /* The pointer position waiting to be read, and the frame that will read
     it. See onPointerMove. */
  const pendingMoveRef = useRef<{ x: number; y: number } | null>(null);
  const moveRafRef = useRef(0);
  /* Where the press started, and how far it has been from there since. */
  const pressRef = useRef({ x: 0, y: 0, moved: 0, type: "mouse" });
  const committedRef = useRef(false);
  const lastPaintedRef = useRef({ x: NaN, y: NaN });
  /*
    The three gradients used to be painted onto full-page boxes as
    `linear-gradient(45deg, …)` with the stops in px, recomputed and
    rewritten whenever the crease moved — and writing a background
    re-parses the gradient and repaints the layer. There was a whole
    rounding dance here to skip those writes on frames where the anchor had
    barely moved.

    None of it is needed now. Each one is a strip: a long thin box pinned
    to the crease midpoint and rotated to the crease, carrying a gradient
    that runs across its width. The gradient itself is written once, in
    CSS, and never changes — a frame only moves and rotates the box, which
    is the cheap kind of change. It also had to become a strip: a gradient
    fixed at 45° cannot follow a crease that is free to turn.
  */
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
    /*
      How much the sheet behaves like paper while it is being dragged.

      At 1 the lifted corner cannot get further from the hinge than the
      page reaches, so pulling it somewhere paper cannot go slides it back
      onto what the sheet allows. At 0 it goes wherever the pointer does,
      which is what this component did before the crease could turn — and
      is worth a moment with the dial, because stretching is most of what
      the old fold was doing whenever you dragged away from the diagonal.
    */
    paperHinge: [1, 0, 1, 0.01],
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
    /*
      The paper. The curl draws with all of these; the flat fold (Safari,
      Firefox) uses the back colour and the shadow colour and strength.
    */
    colours: {
      back: { type: "color", default: DEFAULT_LOOK.back },
      backShade: [DEFAULT_LOOK.backShade, 0, 0.5, 0.01],
      backFade: [DEFAULT_LOOK.backFade, 0, 0.4, 0.01],
      frontShade: [DEFAULT_LOOK.frontShade, 0, 0.6, 0.01],
      sheen: [DEFAULT_LOOK.sheen, 0, 0.5, 0.01],
      pageDarken: [DEFAULT_LOOK.pageDarken, 0, 0.15, 0.005],
      corner: [DEFAULT_LOOK.corner, 0, 40, 1],
    },
    shadows: {
      colour: { type: "color", default: DEFAULT_LOOK.shadowColour },
      strength: [DEFAULT_LOOK.shadowStrength, 0, 2.5, 0.01],
      reach: [DEFAULT_LOOK.shadowReach, 4, 120, 1],
      tail: [DEFAULT_LOOK.shadowFar, 20, 400, 1],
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

  const lookFrom = (d: typeof dials): CurlLook => ({
    back: d.colours.back,
    backShade: d.colours.backShade,
    backFade: d.colours.backFade,
    frontShade: d.colours.frontShade,
    sheen: d.colours.sheen,
    pageDarken: d.colours.pageDarken,
    corner: d.colours.corner,
    shadowColour: d.shadows.colour,
    shadowStrength: d.shadows.strength,
    shadowReach: d.shadows.reach,
    shadowFar: d.shadows.tail,
  });

  /* ------------------------------------------------------------- paint */
  /*
    Pins a lighting strip to the crease: a long box whose top-left sits on
    the crease midpoint, turned to the crease, so the gradient across its
    width runs out from the fold. The length is the page's own diagonal
    doubled, which is more than enough to overrun both ends of any crease
    the sheet can hold, and it is centred on the midpoint so it does.
  */
  const placeStrip = (
    node: HTMLDivElement | null,
    M: Pt,
    angle: number,
    width: number,
    len: number,
  ) => {
    if (!node) return;
    node.style.left = `${M.x}px`;
    node.style.top = `${M.y}px`;
    node.style.width = `${Math.max(1, width)}px`;
    node.style.height = `${len}px`;
    node.style.transform = `rotate(${angle}rad) translateY(${-len / 2}px)`;
  };

  const paint = useCallback((p: Pt) => {
    const { w, h } = sizeRef.current;
    if (!w || !h) return;
    const last = lastPaintedRef.current;
    if (Math.abs(p.x - last.x) < 0.25 && Math.abs(p.y - last.y) < 0.25) return;
    lastPaintedRef.current = { x: p.x, y: p.y };

    const f = peelFrame(w, h, p);
    const curled = curlReadyRef.current ? curlRef.current : null;

    curlRef.current?.draw(f.lifted ? p : null);

    if (curled) {
      const scale = scaleMV.get();
      if (canvasRef.current) {
        canvasRef.current.style.transform = scale === 1 ? "" : `scale(${scale})`;
      }
    } else {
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
        flapWrapRef.current.style.visibility = f.lifted ? "" : "hidden";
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
        const { colour, strength } = tuning.current.shadows;
        const ink = rgbOf(colour);
        const alpha = (a: number) => Math.min(1, a * strength).toFixed(3);
        flapWrapRef.current.style.filter =
          `drop-shadow(${-10 - lift * 26}px ${10 + lift * 20}px ${tuning.current.shadowBlur}px rgba(${ink},${alpha(0.16 + lift * 0.12)}))` +
          ` drop-shadow(-2px 2px 3px rgba(${ink},${alpha(0.12)}))`;
      }

      /* Long enough to overrun the crease at any angle the sheet allows. */
      const stripLen = (w + h) * 2;

      if (shadowRef.current) {
        shadowRef.current.style.clipPath = f.flapClip;
        shadowRef.current.style.visibility = f.lifted ? "" : "hidden";
        /* Saturates a fifth of the way in and then never changes again. */
        const shadowOpacity = Math.min(1, f.progress * 5);
        if (shadowOpacity !== lastShadowOpacityRef.current) {
          lastShadowOpacityRef.current = shadowOpacity;
          shadowRef.current.style.opacity = String(shadowOpacity);
        }
        /* Falls away from the crease over a fixed distance, as before: this
           is a contact shadow, so it does not grow with the flap. */
        placeStrip(shadowStripRef.current, f.creaseMid, f.normalAngle, 64, stripLen);
      }

      /*
        Light rakes off the crease and falls away towards the free tip, so
        the shade spans exactly as far as the paper does. Inside the flap,
        which is mirrored by its parent — the crease is the mirror line, so
        a strip pinned to it lands on the crease either way, and the width
        runs out across the paper.
      */
      placeStrip(shadeRef.current, f.creaseMid, f.normalAngle, f.flapSpan, stripLen);

      /* The specular band sits on the crease itself and is capped, so it
         stays a band rather than widening into the shade behind it. */
      placeStrip(
        sheenRef.current,
        f.creaseMid,
        f.normalAngle,
        Math.min(64, f.flapSpan * 0.38),
        stripLen,
      );
    }

    /*
      Depth of field, tied to the same progress as the geometry: the sheet
      that is lifting away loses focus, the page being uncovered gains it.
      Written straight to style rather than through a transition, so the
      blur tracks the fold frame for frame instead of chasing it.
    */
    /*
      The fold's progress, for anything that wants to follow it in CSS.
      Snapped to a fiftieth: every write is a style recalculation, and
      nothing reading this can show a finer step than that.
    */
    if (stageRef.current) {
      const step = Math.round(f.progress * 50) / 50;
      if (step !== lastFoldRef.current) {
        lastFoldRef.current = step;
        stageRef.current.style.setProperty("--fold", String(step));
      }
    }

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
      const sheetEl = curled ? canvasRef.current : sheetRef.current;
      if (sheetEl && sheetBlur !== lastSheetBlurRef.current) {
        lastSheetBlurRef.current = sheetBlur;
        sheetEl.style.filter =
          sheetBlur > 0 ? `blur(${sheetBlur.toFixed(2)}px)` : "";
      }
      if (underRef.current && underBlur !== lastUnderBlurRef.current) {
        lastUnderBlurRef.current = underBlur;
        underRef.current.style.filter = `blur(${underBlur.toFixed(2)}px)`;
      }
    }
    // scaleMV is a stable motion value; named so the dependency rule holds.
  }, [scaleMV]);

  /* Set before anything paints: paint() consults this on the first frame. */
  useIsoLayoutEffect(() => {
    reducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
  }, []);

  /*
    Curl where the browser can draw the page's own HTML into a canvas.
    Decided after hydration, so the server and WebKit both get the flat
    fold. The switch waits for the images already on the page to decode:
    the canvas snapshots the page as it is, and an image still decoding
    would show as a gap for a few frames — most visibly on arrival from a
    turn, where the same images were on screen a moment ago.
  */
  useEffect(() => {
    if (!supportsCurl()) return;
    let live = true;
    const loaded = [...(pageRef.current?.querySelectorAll("img") ?? [])].filter(
      (img) => img.complete && img.naturalWidth > 0,
    );
    void Promise.race([
      Promise.all(loaded.map((img) => img.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 1000)),
    ]).then(() => {
      if (live) setCurl(true);
    });
    return () => {
      live = false;
    };
  }, []);

  useIsoLayoutEffect(() => {
    const canvas = canvasRef.current;
    const page = pageRef.current;
    const sheet = sheetRef.current;
    if (!curl || !canvas || !page || !sheet) return;

    /*
      The page node moves rather than re-rendering inside the canvas, so
      nothing on it remounts. moveBefore keeps its running animations and
      videos going through the move. React still owns it from the sheet;
      it never removes this node on its own, only the whole stage.
    */
    type Movable = { moveBefore(n: Node, ref: Node | null): void };
    const move = (into: Element) => (into as unknown as Movable).moveBefore(page, null);

    /*
      A canvas can only draw an element once that element has painted, so
      the first frame after the move would be empty. A static copy holds
      the sheet for that frame and goes as soon as the canvas has drawn.
    */
    const standIn = page.cloneNode(true) as HTMLElement;
    standIn.inert = true;
    standIn.setAttribute("aria-hidden", "true");
    standIn.querySelectorAll("video").forEach((v) => {
      v.autoplay = false;
      v.preload = "none";
    });
    standIn.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));

    page.setAttribute("drawable", "");
    move(canvas);
    sheet.appendChild(standIn);

    const ready = () => {
      standIn.remove();
      curlReadyRef.current = true;
      setCurlReady(true);
      lastSheetBlurRef.current = -1;
      lastPaintedRef.current = { x: NaN, y: NaN };
      paint({ x: foldX.get(), y: foldY.get() });
    };

    let renderer: CurlRenderer;
    try {
      renderer = createCurl(canvas, page, () => setCurl(false), ready);
    } catch {
      standIn.remove();
      move(sheet);
      page.removeAttribute("drawable");
      setCurl(false);
      return;
    }
    curlRef.current = renderer;
    renderer.setLook(lookFrom(tuning.current));

    const fit = () => {
      const h = page.offsetHeight;
      canvas.style.height = `${h}px`;
      renderer.resize(canvas.clientWidth, h);
      lastPaintedRef.current = { x: NaN, y: NaN };
      paint({ x: foldX.get(), y: foldY.get() });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(page);
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      renderer.destroy();
      standIn.remove();
      curlRef.current = null;
      curlReadyRef.current = false;
      setCurlReady(false);
      if (page.parentNode === canvas) move(sheet);
      page.removeAttribute("drawable");
    };
  }, [curl, foldX, foldY, paint]);

  /* --------------------------------------------------- size + listeners */
  /* Layout effect, not effect: the first paint has to already carry the
     real fold geometry, or the frame renders whatever the CSS defaults
     happen to be before any of this runs. */
  useIsoLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const prev = sizeRef.current.w;
      sizeRef.current = { w: el.clientWidth, h: el.clientHeight };
      /*
        The corner is a point in page coordinates, so a resize moves it:
        at rest it hangs off the right edge, and that edge has just moved.
        Carrying it across keeps the dog-ear in the corner instead of
        leaving it stranded where the corner used to be.
      */
      if (prev && !draggingRef.current && !committedRef.current) {
        foldX.set(foldX.get() + (sizeRef.current.w - prev));
      }
      lastPaintedRef.current = { x: NaN, y: NaN };
      paint({ x: foldX.get(), y: foldY.get() });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [foldX, foldY, paint]);

  useEffect(() => {
    const repaint = () => paint({ x: foldX.get(), y: foldY.get() });
    const a = foldX.on("change", repaint);
    const b = foldY.on("change", repaint);
    return () => {
      a();
      b();
    };
  }, [foldX, foldY, paint]);

  /* paint() dedupes on the corner position, so a frame where only the
     scale moved would be dropped — clear the guard before asking for it. */
  useEffect(() => {
    const unsub = scaleMV.on("change", () => {
      lastPaintedRef.current = { x: NaN, y: NaN };
      paint({ x: foldX.get(), y: foldY.get() });
    });
    return () => unsub();
  }, [scaleMV, foldX, foldY, paint]);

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
  /* A dial moved: hand the curl its new look and repaint either path. */
  const lookKey = JSON.stringify([dials.colours, dials.shadows]);
  useEffect(() => {
    stageRef.current?.style.setProperty("--paper-back", tuning.current.colours.back);
    stageRef.current?.style.setProperty("--corner-round", `${tuning.current.colours.corner}px`);
    curlRef.current?.setLook(lookFrom(tuning.current));
    lastPaintedRef.current = { x: NaN, y: NaN };
    paint({ x: foldX.get(), y: foldY.get() });
    // lookKey stands for the two dial folders; lookFrom reads them off the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey, paint, foldX, foldY]);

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
    const p = cornerAt(sizeRef.current.w, dials.corner.resting);
    foldX.set(p.x);
    foldY.set(p.y);
  }, [dials.corner.resting, foldX, foldY, reduced]);

  const stop = () => {
    runRef.current?.stop();
    runYRef.current?.stop();
    runRef.current = null;
    runYRef.current = null;
  };

  /*
    One spring for the corner, straight off the dial — run on both axes
    with the same config, so they are one movement rather than two that
    happen to overlap.
  */
  const springTo = (target: Pt) => {
    stop();
    const t = toTransition(tuning.current.spring);
    runRef.current = animate(foldX, target.x, t);
    runYRef.current = animate(foldY, target.y, t);
  };

  /* Where the corner rests and where it lifts to, both still on the
     diagonal the old scalar described. */
  const restPoint = () => cornerAt(sizeRef.current.w, tuning.current.corner.resting);
  const hoverPoint = () => cornerAt(sizeRef.current.w, tuning.current.corner.hover);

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

      The turn still runs down the diagonal to the same place it always
      did, and it is the one path the hinge is not allowed to shorten. A
      drag is held to what paper can do because a hand is doing it; this
      is the page leaving, and by the time it would strain the crease has
      already left the sheet.
    */
    /* A roll stands proud of its axis, so it has further to go before the
       last of it is off the page. */
    const target = cornerAt(w, w + h + (curlRef.current ? 240 : 0));
    const t = toTransition(tuning.current.turn);
    const run = animate(foldX, target.x, t);
    runRef.current = run;
    runYRef.current = animate(foldY, target.y, t);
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
  }, [foldX, foldY, href, reduced, router]);

  /* -------------------------------------------------------- pointer UX */
  /*
    The corner goes where the pointer is, and that is the whole change.
    It used to be projected onto the page diagonal and collapsed to one
    number, which is why the crease could only ever be 45°.

    Constrained on the way out: the sheet is still attached down its left
    edge, so there are places the pointer can reach that the corner of a
    piece of paper cannot.
  */
  const cornerFromEvent = (clientX: number, clientY: number): Pt => {
    const el = stageRef.current;
    const { w, h } = sizeRef.current;
    if (!el) return cornerAt(w, RESTING_FOLD);
    const r = el.getBoundingClientRect();
    return constrainCorner(
      w,
      h,
      { x: clientX - r.left, y: clientY - r.top },
      tuning.current.paperHinge,
    );
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduced || committedRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    pressRef.current = { x: e.clientX, y: e.clientY, moved: 0, type: e.pointerType };
    stop();
    const p = cornerFromEvent(e.clientX, e.clientY);
    foldX.set(p.x);
    foldY.set(p.y);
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
      const m = pendingMoveRef.current;
      if (!m || !draggingRef.current) return;
      const p = cornerFromEvent(m.x, m.y);
      foldX.set(p.x);
      foldY.set(p.y);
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
      const m = pendingMoveRef.current;
      if (m) {
        const p = cornerFromEvent(m.x, m.y);
        foldX.set(p.x);
        foldY.set(p.y);
      }
    }
    pendingMoveRef.current = null;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    /*
      A press that went nowhere is a tap, and a tap turns the page.

      This used to be left to the click that follows, which is the right
      place for a mouse and the wrong one for a finger: a touch that the
      browser decides was a scroll, or a gesture it cancels, fires
      pointercancel and no click at all, so the tap did nothing. Deciding
      it here means the same press commits whatever the browser does
      afterwards — and commit() only runs once, so the click that may
      still arrive is free.
    */
    const press = pressRef.current;
    if (press.moved <= slopFor(press.type)) {
      commit();
      return;
    }

    const { w, h } = sizeRef.current;
    /*
      Judged on how much paper has gone over, not on how far the corner
      travelled or in which direction. One peelFrame on release is nothing
      next to the sixty a second a drag has just been asking for.
    */
    const over = peelFrame(w, h, { x: foldX.get(), y: foldY.get() }).folded;
    if (over > COMMIT_AREA) commit();
    else springTo(restPoint());
  };

  const onEnter = () => {
    if (committedRef.current) return;
    // warm the destination while the corner is being considered
    router.prefetch(href);
    if (draggingRef.current || reduced) return;
    springTo(hoverPoint());
    scaleTo(dials.hoverScale);
  };

  const onLeave = () => {
    if (draggingRef.current || committedRef.current || reduced) return;
    springTo(restPoint());
    scaleTo(1);
  };

  return (
    <div className={styles.stage} ref={stageRef} data-curl={curl && curlReady ? "" : undefined}>
      {/*
        The page underneath is painted so the fold reveals something real,
        but it must not exist for a keyboard or a screen reader until it is
        the page you are on — `inert` takes it out of the tab order and the
        accessibility tree, which `aria-hidden` alone does not do.
      */}
      <div className={`${styles.under} ${styles.underInert}`} ref={underRef} inert>
        <div className={styles.underPage}>{under}</div>
      </div>

      {/*
        What the corner is lifted off. The fold used to uncover the next
        page's own white, a white triangle on a white sheet. The ground is
        over the preview and fades off as the fold opens, so the turn still
        ends on the page it is taking you to.

        Outside the preview, not inside it: the preview is blurred and
        clipped to the page, and a blur inside a clip fades to nothing at
        the clip's edge, which left a pale fringe of the ground along the
        top and right of the corner.
      */}
      <div className={styles.foldGround} aria-hidden="true" />

      <div className={styles.castShadow} ref={shadowRef}>
        <div className={styles.strip} ref={shadowStripRef} />
      </div>

      <div className={styles.sheet} ref={sheetRef}>
        <div className={styles.page} ref={pageRef}>
          {children}
        </div>
      </div>

      {curl ? (
        <canvas
          className={styles.curl}
          ref={canvasRef}
          content="drawable"
        />
      ) : null}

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
            /* The keyboard's path, and a mouse's belt and braces: a tap
               has already been judged by endDrag, and a drag was judged
               there on where it ended. */
            if (pressRef.current.moved > slopFor(pressRef.current.type)) return;
            commit();
          }}
          aria-label={handleLabel}
        />

        {!committing ? (
          <CursorFollow containerRef={cornerRef} className={styles.pillFollow}>
            <Pill>{pillLabel}</Pill>
          </CursorFollow>
        ) : null}

        {/* Shown with the keyboard only, where there is no pointer for
            the pill to ride. */}
        <span className={styles.focusPill} aria-hidden="true">
          <Pill>Enter to turn</Pill>
        </span>
      </div>

    </div>
  );
}
