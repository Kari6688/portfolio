"use client";

import { useMemo, useRef } from "react";
import { AsciiGrid, createToneField, mapTones, resolveCharset } from "@/lib/ascii";
import type { AsciiGridDrawContext, ToneField } from "@/lib/ascii";
import { RING_GAP, RINGS, vignette, WATER_STEP, type MapLayers } from "./mapLayers";

/**
 * The city itself, drawn in Braille.
 *
 * Eight dots to a glyph is fine enough for a street map: the main roads
 * and railways are solid lines of dots, the local streets a light stipple
 * that's dense where the grid is dense, so a neighbourhood reads as a
 * texture rather than a black block. The shore is a line, with a few
 * rings echoing it out into the water, thinning as they go, the way the
 * pen drawing had them. The edges of the sheet break up into scattered
 * dots instead of stopping.
 *
 * It doesn't move, so it draws once per size and holds still; the water
 * moving is WaterRipples, underneath.
 */
export type MapAsciiProps = {
  layers: MapLayers | null;
  /** Glyph cell height in CSS px. Smaller is a finer map. */
  cell?: number;
  /** The roads, railways and shore. */
  ink?: string;
  /** The local streets' stipple, quieter than the lines over it. */
  stipple?: string;
  /** How dense the stipple gets where the streets are densest, 0–1. */
  streets?: number;
  className?: string;
};

type Fields = { key: string; lines: ToneField; streets: ToneField };

export default function MapAscii({
  layers,
  cell = 8,
  ink = "color-mix(in srgb, var(--ink) 80%, transparent)",
  stipple = "color-mix(in srgb, var(--muted) 75%, transparent)",
  streets = 0.32,
  className,
}: MapAsciiProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cacheRef = useRef<Fields | null>(null);

  const [drawLines, drawStreets] = useMemo(() => {
    const cs = resolveCharset("braille");
    const [gx, gy] = cs.grid;

    /* Still, so the tones are worked out once per size and kept; both
       grids are the same size, so the second one finds them made. */
    const fields = ({ columns, rows, metrics }: AsciiGridDrawContext) => {
      if (!layers || !columns || !rows) return null;
      const boxW = boxRef.current?.clientWidth || columns * metrics.width;
      const boxH = boxRef.current?.clientHeight || rows * metrics.height;
      const key = `${columns}x${rows}@${boxW}x${boxH}`;
      if (cacheRef.current?.key === key) return cacheRef.current;

      const lines = createToneField(columns, rows, cs);
      const local = createToneField(columns, rows, cs);
      const { data, w, h } = layers;
      const sw = columns * gx; // samples across the grid
      const sh = rows * gy;
      /* Grid samples to layer pixels. The grid rounds up to whole cells,
         so it can overhang the box: measure against the box. */
      const kx = (columns * metrics.width) / boxW / sw;
      const ky = (rows * metrics.height) / boxH / sh;
      const toCss = boxW / w; // layer px → CSS px
      const ringLayer = RING_GAP / toCss; // ring gap in layer px
      const aspect = boxW / boxH;
      /* Which roads to draw as lines, by rank (see build-ascii-maps.mjs).
         On a small map the secondary roads are dropped, or a dense grid
         like Manhattan's closes up into a solid block. */
      const minRank = boxW < 480 ? 160 : 120;

      for (let j = 0; j < sh; j++) {
        const v0 = j * ky;
        const v1 = (j + 1) * ky;
        for (let i = 0; i < sw; i++) {
          const u0 = i * kx;
          const u1 = (i + 1) * kx;
          let line = 0;
          let stip = 0;
          if (u0 < 1 && v0 < 1) {
            const x0 = Math.floor(u0 * w);
            const x1 = Math.min(w, Math.max(x0 + 1, Math.ceil(u1 * w)));
            const y0 = Math.floor(v0 * h);
            const y1 = Math.min(h, Math.max(y0 + 1, Math.ceil(v1 * h)));

            /* Over the sample's footprint: the strongest main road, how
               much of it is local street, and the water's reach. */
            /* Roads are read from the middle of the footprint only, so a
               road one sample wide doesn't light the samples either side. */
            const mx0 = Math.floor((u0 + (u1 - u0) * 0.2) * w);
            const mx1 = Math.max(mx0 + 1, Math.ceil((u1 - (u1 - u0) * 0.2) * w));
            const my0 = Math.floor((v0 + (v1 - v0) * 0.2) * h);
            const my1 = Math.max(my0 + 1, Math.ceil((v1 - (v1 - v0) * 0.2) * h));
            let major = 0;
            let minor = 0;
            let land = 0;
            let dMin = 255;
            let dMax = 0;
            for (let y = y0; y < y1; y++)
              for (let x = x0; x < x1; x++) {
                const o = (y * w + x) * 4;
                if (data[o] > major && x >= mx0 && x < mx1 && y >= my0 && y < my1) major = data[o];
                minor += data[o + 1];
                const b = data[o + 2];
                if (b === 0) land++;
                else {
                  if (b < dMin) dMin = b;
                  if (b > dMax) dMax = b;
                }
              }
            const n = (x1 - x0) * (y1 - y0);

            if (major >= minRank) line = 1;
            else if (land > 0 && land < n) line = 1; // the shore
            else if (land === 0) {
              /* A ring crosses this sample when its footprint spans a
                 multiple of the ring gap. */
              const near = (dMin * WATER_STEP) / ringLayer;
              const far = (dMax * WATER_STEP) / ringLayer;
              const ring = Math.floor(far);
              if (ring >= 1 && ring <= RINGS && Math.floor(near) < ring) {
                line = 0.6 - (ring - 1) * (0.35 / RINGS);
              }
            }
            stip = Math.min(streets, ((minor / (n * 255)) * streets) / 0.25);

            const fade = vignette((u0 + u1) / 2, (v0 + v1) / 2, aspect);
            line *= fade;
            stip *= fade;
          }
          lines.tones[j * sw + i] = line;
          local.tones[j * sw + i] = stip;
        }
      }
      cacheRef.current = { key, lines, streets: local };
      return cacheRef.current;
    };

    const options = { charset: cs, colorMode: "mono", dither: "blue-noise" } as const;
    return [
      (ctx: AsciiGridDrawContext) => {
        const f = fields(ctx);
        if (f) mapTones(f.lines, ctx.columns, ctx.rows, options, ctx.frame);
      },
      (ctx: AsciiGridDrawContext) => {
        const f = fields(ctx);
        if (f) mapTones(f.streets, ctx.columns, ctx.rows, options, ctx.frame);
      },
    ];
  }, [layers, streets]);

  const grid = { cell, animate: false, style: { position: "absolute", inset: 0 } } as const;
  return (
    <div ref={boxRef} className={className} aria-hidden="true">
      <AsciiGrid {...grid} draw={drawStreets} ink={stipple} />
      <AsciiGrid {...grid} draw={drawLines} ink={ink} />
    </div>
  );
}
