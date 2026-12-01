"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AsciiGrid,
  createToneField,
  fillToneField,
  mapTones,
  resolveCharset,
} from "@/lib/ascii";
import type { AsciiGridDrawContext, CharsetName, ToneField } from "@/lib/ascii";
import type { CityKey } from "@/data/coffee";

/**
 * The water around a city, moving.
 *
 * The map image already draws a few pen rings hugging the shore. This
 * carries them on: a slow swell of halftone dots rolling out from the land
 * into the river, lake or harbour, fading with distance and at the edges
 * of the sheet the same way the map does. It sits under the map image,
 * which is opaque over land, so only the water shows it.
 *
 * Where the water is comes from public/maps/<city>-water.png, baked by
 * scripts/build-water-fields.mjs: how far each point is from land.
 */

/* Must match build-water-fields.mjs. */
const FIELD_STEP = 4; // map pixels per grey level
/* Must match build-city-maps.mjs: the vignette the map fades out with. */
const VIGNETTE = 0.14;
/* …and how far out its pen rings reach, in map pixels (RING × RINGS). */
const RINGS_REACH = 54;

type Water = { data: Uint8ClampedArray; w: number; h: number };

export type WaterRipplesProps = {
  city: CityKey;
  /** The map image's own size, to turn its pixels into the page's. */
  mapWidth: number;
  mapHeight: number;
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
  city,
  mapWidth,
  mapHeight,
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
  const [water, setWater] = useState<Water | null>(null);
  const fieldRef = useRef<ToneField | null>(null);
  const sizeRef = useRef("");
  const boxRef = useRef<HTMLDivElement>(null);

  /* Read the water field once per city. */
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!live) return;
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const data = new Uint8ClampedArray(canvas.width * canvas.height);
      for (let k = 0; k < data.length; k++) data[k] = rgba[k * 4];
      setWater({ data, w: canvas.width, h: canvas.height });
    };
    img.src = `/maps/${city}-water.png`;
    return () => {
      live = false;
    };
  }, [city]);

  const draw = useMemo(() => {
    const cs = resolveCharset(charset);
    const vigX = (VIGNETTE * Math.min(mapWidth, mapHeight)) / mapWidth;
    const vigY = (VIGNETTE * Math.min(mapWidth, mapHeight)) / mapHeight;
    const smooth = (e0: number, e1: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    return ({ frame, columns, rows, time, metrics }: AsciiGridDrawContext) => {
      if (!water || !columns || !rows) return;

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
      const toCss = boxW / mapWidth;
      const perGrey = FIELD_STEP * toCss;
      const ringsCss = RINGS_REACH * toCss;
      const { data, w, h } = water;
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
        const k = y0 * w + x0;
        const g =
          (data[k] * (1 - tx) + data[k + 1] * tx) * (1 - ty) +
          (data[k + w] * (1 - tx) + data[k + w + 1] * tx) * ty;
        if (g <= 0.5) return 0;
        const d = g * perGrey; // CSS px from the shore

        /* The pen rings in the image own the first stretch of water; the
           swell takes over as they thin out, and dies away further out. */
        const start = smooth(ringsCss * 0.45, ringsCss * 1.05, d);
        const fall = Math.exp(-d / reach);
        const edge = smooth(0, 1, Math.min(u / vigX, v / vigY, (1 - u) / vigX, (1 - v) / vigY));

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
  }, [water, charset, mapWidth, mapHeight, wavelength, speed, reach, strength]);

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
