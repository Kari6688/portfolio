/**
 * How a print comes out, at Karima's settings. The page at /postage puts
 * every one of these on the dials panel (?dials on a deployed build); the
 * advent door uses them as they are.
 */
export type Press = {
  /** How far the ink's edge wanders off the line, in sheet units. */
  rough: number;
  /** Pinholes where the paper's tooth refused the ink, 0–1. */
  speckle: number;
  /** Uneven inking: some of the plate lays down less than the rest, 0–1. */
  blot: number;
  /** The paper's own grain over everything, 0–1. */
  grain: number;
  /** How far the plate sits off square on each press, 0–1. */
  slip: number;
  /** How deep a blind press goes. */
  depth: number;
  /** Size of the perforation holes, and the gap between them. */
  hole: number;
  pitch: number;
  /** How much the sheet's edges have browned, 0–1. */
  age: number;
  /** A fine dot screen over the plate, 0–1, the way a printed stamp
   *  is screened rather than flat. */
  halftone: number;
  /** The paper's relief: how much its tooth catches the light, 0–1. */
  tooth: number;
};

export const PRESS: Press = {
  rough: 1.6,
  speckle: 0.45,
  blot: 0.4,
  grain: 0.5,
  slip: 0.5,
  depth: 2.6,
  hole: 8.5,
  pitch: 27,
  age: 0.3,
  halftone: 0.22,
  tooth: 0.55,
};

/**
 * A stamp as settings, not a picture: which border, picture and ink (by
 * their place in art.ts) and which press. The same four numbers draw the
 * same print anywhere, so another page — the letter — can carry a stamp
 * in a link and print it again on the other end.
 */
export type StampSettings = { b: number; m: number; k: number; seed: number };
