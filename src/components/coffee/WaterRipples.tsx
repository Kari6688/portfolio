"use client";

import { useMemo, useRef } from "react";
import {
  AsciiGrid,
  createToneField,
  fillToneField,
  mapTones,
  resolveCharset,
} from "@/lib/ascii";
import type { AsciiGridDrawContext, CharsetName, ToneField } from "@/lib/ascii";
import { RING_GAP, RINGS, smooth, vignette, WATER_STEP, type MapLayers } from "./mapLayers";

/**
 * The water around a city, moving.
 *
 * MapAscii draws the shore and a few rings echoing it. This carries them
 * on: a slow swell of halftone dots rolling out from the land into the
 * river, lake or harbour, fading with distance and at the edges of the
 * sheet. It only draws where there is water, so it can sit right under
 * the map.
 *
 * How far each point is from land comes from the map's layers (the B
 * channel of public/maps/<city>-ascii.png).
 */
export type WaterRipplesProps = {
  layers: MapLayers | null;
  /** Glyph cell height in CSS px. Cells are square, so the dots sit on an even lattice. */
  cell?: number;
  charset?: CharsetName;
  ink?: string;
  /** Crest to crest, in CSS px. */
  wavelength?: number;
  /** Crests per second leaving the shore. */
  speed?: number;
  /** How far out the swell carries before it is gone, in CSS px. */
  reach?: number;
  /** Peak tone, 0–1: how big the largest dot gets. */
  strength?: number;
  className?: string;
};

export default function WaterRipples({
  layers,
  cell = 7,
  charset = "dots",
  /* The site blue, let down so the pins stay the strongest thing on the map. */
  ink = "color-mix(in srgb, var(--blue) 55%, transparent)",
  wavelength = 22,
  speed = 0.22,
  reach = 170,
  strength = 0.6,
  className,
}: WaterRipplesProps) {
  const fieldRef = useRef<ToneField | null>(null);
  const sizeRef = useRef("");
  const boxRef = useRef<HTMLDivElement>(null);

  const draw = useMemo(() => {
    const cs = resolveCharset(charset);

    return ({ frame, columns, rows, time, metrics }: AsciiGridDrawContext) => {
      if (!layers || !columns || !rows) return;

      const key = `${columns}x${rows}`;
      if (!fieldRef.current || sizeRef.current !== key) {
        fieldRef.current = createToneField(columns, rows, cs);
        sizeRef.current = key;
      }

      /* The grid rounds up to whole cells, so it can overhang the map by
         part of one: measure against the map's own box, not the grid. */
      const gridW = columns * metrics.width;
      const gridH = rows * metrics.height;
      const boxW = boxRef.current?.clientWidth || gridW;
      const boxH = boxRef.current?.clientHeight || gridH;
      const sx = gridW / boxW;
      const sy = gridH / boxH;
      const { data, w, h } = layers;
      const perLevel = WATER_STEP * (boxW / w); // CSS px per level of B
      const ringsCss = RING_GAP * RINGS;
      const aspect = boxW / boxH;
      const t = time * speed;

      fillToneField(fieldRef.current, (gu, gv) => {
        const u = gu * sx;
        const v = gv * sy;
        if (u > 1 || v > 1) return 0;
        /* How far from land, bilinear between field pixels. */
        const fx = Math.min(w - 1.001, Math.max(0, u * w - 0.5));
        const fy = Math.min(h - 1.001, Math.max(0, v * h - 0.5));
        const x0 = fx | 0;
        const y0 = fy | 0;
        const tx = fx - x0;
        const ty = fy - y0;
        const k = (y0 * w + x0) * 4 + 2;
        const row = w * 4;
        const g =
          (data[k] * (1 - tx) + data[k + 4] * tx) * (1 - ty) +
          (data[k + row] * (1 - tx) + data[k + row + 4] * tx) * ty;
        if (g <= 0.5) return 0;
        const d = g * perLevel; // CSS px from the shore

        /* The rings MapAscii draws own the first stretch of water; the
           swell takes over as they thin out, and dies away further out. */
        const start = smooth(ringsCss * 0.6, ringsCss * 1.2, d);
        const fall = Math.exp(-d / reach);
        const edge = vignette(u, v, aspect);

        /* Crests leaving the shore, bent a little by a slow drift so they
           don't read as a ruler. */
        const drift =
          0.5 * Math.sin(u * 6.1 + t * 0.9) * Math.sin(v * 4.7 - t * 0.7) +
          0.2 * Math.sin((u + v) * 11.0 - t * 1.3);
        const phase = d / wavelength - t + drift;
        const crest = Math.pow(0.5 + 0.5 * Math.cos(phase * Math.PI * 2), 2.2);
        /* Stronger in places and weaker in others along each crest, the
           way a swell breaks up, drifting slowly. */
        const swell =
          0.7 + 0.3 * Math.sin(u * 9.0 + v * 4.0 + t * 0.5) * Math.sin(v * 7.0 - u * 3.0 - t * 0.35);

        return Math.min(strength, crest * swell * start * fall * edge * strength * 1.7);
      });

      mapTones(fieldRef.current, columns, rows, { charset: cs, colorMode: "mono" }, frame);
    };
  }, [layers, charset, wavelength, speed, reach, strength]);

  return (
    <div ref={boxRef} className={className} aria-hidden="true">
      <AsciiGrid
        draw={draw}
        cell={cell}
        square
        ink={ink}
        fps={24}
        /* Under reduced motion, a moment where the crests are well spread. */
        stillTime={1.7}
        style={{ position: "absolute", inset: 0 }}
      />
    </div>
  );
}
