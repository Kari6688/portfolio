"use client";

import { useEffect, useRef } from "react";
import { runField } from "@/components/ripple/field";
import type { FieldParams } from "@/components/ripple/types";
import { useReducedMotion } from "@/components/ripple/use-reduced-motion";
import { useTokenColor } from "./use-token-color";

/** Full-size canvas. Tap or click anywhere to start a ripple. */
export function RippleCanvas({ params }: { params: FieldParams }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paramsRef = useRef(params);
  const dim = useTokenColor("--muted-foreground");
  const bright = useTokenColor("--foreground");
  const reduced = useReducedMotion();

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return runField(canvas, { params: () => paramsRef.current, dim, bright, reduced });
  }, [dim, bright, reduced]);

  return <canvas ref={canvasRef} className="absolute inset-0 size-full touch-manipulation font-mono" aria-label="Ripple field. Tap to make a ripple." />;
}
