"use client";

import { GeistMono } from "geist/font/mono";
import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { ELEMENTS } from "./constants";
import { BRIGHT, DIM, ELEMENT_LABELS, WALL_PARAMS } from "./defaults";
import { runField } from "./field";
import RippleCode from "./RippleCode";
import RippleDials from "./RippleDials";
import type { FieldParams } from "./types";
import { useReducedMotion } from "./use-reduced-motion";
import styles from "./ripple.module.css";

/**
 * Day 11: a field that ripples. Tap anywhere and a ring travels out,
 * pushing everything it passes. Pick what it is made of along the
 * bottom, tune it with the dials, then take the code. Fills the window,
 * on the wall (`embedded`) and at /ripple.
 */
export default function RippleField({ embedded = false }: { embedded?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [params, setParams] = useState<FieldParams>(WALL_PARAMS);
  const [dials, setDials] = useState(false);
  const [code, setCode] = useState(false);
  const [tapped, setTapped] = useState(false);
  const paramsRef = useRef(params);
  const reduced = useReducedMotion();
  const codeButton = useRef<HTMLButtonElement>(null);

  // Wide enough to keep the dials beside the field: open them from the start.
  useEffect(() => {
    if (window.matchMedia("(min-width: 900px) and (min-height: 560px)").matches) setDials(true);
  }, []);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // Still (reduced motion) has no loop to pick up new settings: redraw.
  const restartKey = reduced ? JSON.stringify(params) : "moving";
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return runField(canvas, { params: () => paramsRef.current, dim: DIM, bright: BRIGHT, reduced });
  }, [reduced, restartKey]);

  return (
    <div className={`${styles.stage} ${GeistMono.variable}`} data-embedded={embedded || undefined}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        onPointerDown={() => setTapped(true)}
        aria-label="A field of dots. Tap anywhere to make a ripple."
      />
      {!embedded && <BackLink className={styles.back} />}

      <p className={styles.hint} data-done={tapped || undefined} aria-hidden="true">
        Tap anywhere
      </p>

      <div className={styles.ui}>
        {dials && <RippleDials id="ripple-dials" params={params} onChange={setParams} />}
        <div className={styles.dock}>
          <div className={styles.seg} role="radiogroup" aria-label="Made of">
            {ELEMENTS.map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={e === params.element}
                className={styles.segItem}
                onClick={() => setParams({ ...params, element: e })}
              >
                {ELEMENT_LABELS[e]}
              </button>
            ))}
          </div>
          <div className={styles.buttons}>
            <button
              type="button"
              className={styles.pill}
              aria-expanded={dials}
              aria-controls="ripple-dials"
              onClick={() => setDials(!dials)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
                <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />
              </svg>
              Dials
            </button>
            <button ref={codeButton} type="button" className={styles.pill} onClick={() => setCode(true)}>
              <span className={styles.mono} aria-hidden="true">
                {"</>"}
              </span>
              Code
            </button>
          </div>
        </div>
      </div>

      {code && (
        <RippleCode
          params={params}
          onClose={() => {
            setCode(false);
            codeButton.current?.focus();
          }}
        />
      )}
    </div>
  );
}
