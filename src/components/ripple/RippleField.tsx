"use client";

import { GeistMono } from "geist/font/mono";
import { useEffect, useMemo, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { ELEMENTS } from "./constants";
import { BRIGHT, DIM, ELEMENT_LABELS, WALL_PARAMS } from "./defaults";
import { runField } from "./field";
import RippleCode from "./RippleCode";
import type { Element, FieldParams } from "./types";
import { useReducedMotion } from "./use-reduced-motion";
import styles from "./ripple.module.css";

/**
 * Day 11: a field that ripples. Tap anywhere and a ring travels out,
 * pushing everything it passes. Pick what the field is made of, then
 * take the code. In the wall's 4:5 card (`embedded`) or a whole window.
 */
export default function RippleField({ embedded = false }: { embedded?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [element, setElement] = useState<Element>("dots");
  const [code, setCode] = useState(false);
  const [tapped, setTapped] = useState(false);
  const params = useMemo<FieldParams>(() => ({ ...WALL_PARAMS, element }), [element]);
  const paramsRef = useRef(params);
  const reduced = useReducedMotion();
  const codeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // Still (reduced motion) has no loop to pick up a new element: restart.
  const restartKey = reduced ? element : "moving";
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return runField(canvas, { params: () => paramsRef.current, dim: DIM, bright: BRIGHT, reduced });
  }, [reduced, restartKey]);

  return (
    <div className={`${styles.stage} ${GeistMono.variable}`} data-embedded={embedded || undefined}>
      <canvas ref={canvasRef} className={styles.canvas} onPointerDown={() => setTapped(true)} aria-label="A field of dots. Tap anywhere to make a ripple." />
      {!embedded && <BackLink className={styles.back} />}

      <p className={styles.hint} data-done={tapped || undefined} aria-hidden="true">
        Tap anywhere
      </p>

      <div className={styles.bottom}>
        <div className={styles.seg} role="radiogroup" aria-label="Made of">
          {ELEMENTS.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={e === element}
              className={styles.segItem}
              onClick={() => setElement(e)}
            >
              {ELEMENT_LABELS[e]}
            </button>
          ))}
        </div>
        <button ref={codeButton} type="button" className={styles.codeButton} onClick={() => setCode(true)}>
          <span aria-hidden="true">{"</>"}</span> Get the code
        </button>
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
