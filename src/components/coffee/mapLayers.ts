"use client";

import { useEffect, useState } from "react";
import type { CityKey } from "@/data/coffee";

/**
 * The layers an ASCII city map is drawn from, baked by
 * scripts/build-ascii-maps.mjs into public/maps/<city>-ascii.png:
 *
 *   R  main roads and railways
 *   G  local streets
 *   B  water: distance from land, one level per WATER_STEP layer pixels
 */
export type MapLayers = {
  /** RGBA, row by row, as the canvas reads it back. */
  data: Uint8ClampedArray;
  w: number;
  h: number;
};

/* Must match build-ascii-maps.mjs. */
export const WATER_STEP = 2;

/* The edge of the sheet fades out over this share of its shorter side. */
export const VIGNETTE = 0.14;

/* The pen rings echoing the shore, in CSS px: how far apart, and how many.
   The swell in WaterRipples takes over where they stop. */
export const RING_GAP = 8;
export const RINGS = 2;

export const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** 1 inside the sheet, easing to 0 at its edges. u, v in 0–1. */
export const vignette = (u: number, v: number, aspect: number) => {
  const vx = VIGNETTE * Math.min(1, 1 / aspect);
  const vy = VIGNETTE * Math.min(1, aspect);
  return smooth(0, 1, Math.min(u / vx, v / vy, (1 - u) / vx, (1 - v) / vy));
};

/* One load per city, shared by every layer that draws it. */
const cache = new Map<CityKey, Promise<MapLayers | null>>();

function load(city: CityKey) {
  let p = cache.get(city);
  if (!p) {
    p = new Promise<MapLayers | null>((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        resolve({
          data: ctx.getImageData(0, 0, canvas.width, canvas.height).data,
          w: canvas.width,
          h: canvas.height,
        });
      };
      img.onerror = () => {
        cache.delete(city);
        resolve(null);
      };
      img.src = `/maps/${city}-ascii.png`;
    });
    cache.set(city, p);
  }
  return p;
}

export function useMapLayers(city: CityKey) {
  const [layers, setLayers] = useState<{ city: CityKey; layers: MapLayers } | null>(null);
  useEffect(() => {
    let live = true;
    load(city).then((l) => {
      if (live && l) setLayers({ city, layers: l });
    });
    return () => {
      live = false;
    };
  }, [city]);
  return layers?.city === city ? layers.layers : null;
}
