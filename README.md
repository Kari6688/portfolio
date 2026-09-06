# Karima Afghoul — 2026 portfolio

A rebuild of the portfolio from the 2026 Figma file. Next.js App Router,
TypeScript, plain CSS with custom properties (no utility framework), and
`motion` for the interaction work.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## What is here

| Route            | Figma node | Notes                                        |
| ---------------- | ---------- | -------------------------------------------- |
| `/`              | `410:608`  | Homepage — case studies front and centre     |
| `/brand`         | `410:468`  | Brand project layout, horizontal gallery     |
| `/work/rebates`  | `412:1534` | Case study layout                            |
| ⌘K anywhere      | `406:213`  | Command menu                                 |
| `/about`, `/kitchen` | —      | Chrome-only stubs so every nav target resolves |

## The corner peel

The top-right corner of the homepage folds back to reveal the brand page,
and the corner on `/brand` folds it back again. It is a real fold rather
than an image effect:

- A 45° crease sweeps down-left from the corner. Everything on the corner
  side of it is **reflected across the crease** — an exact 2D transform, so
  the flap is just the sheet re-drawn under a `transform` plus a
  `clip-path`. No canvas, no WebGL, correct at any viewport size.
- Both clips are produced by clipping the page rectangle against the crease
  half-plane (Sutherland–Hodgman), so the geometry stays right even once
  the crease has run off the left or bottom edge.
- The crease **bows** slightly, peaking mid-turn, because paper under
  tension does not fold on a straight line.
- Every gradient — the paper shading, the specular line on the crease, the
  contact shadow cast on the page underneath — is measured along the same
  45° axis the crease lies on, so the lighting stays welded to the fold
  instead of sliding around as it grows.

Interaction: it rests as a dog-ear, lifts on hover, follows the pointer on
drag, and springs back or completes depending on how far you pull. Clicking
the corner or the pill turns the whole sheet. The destination page is
already rendered underneath, and the router hands over inside the motion,
so there is no flash at the swap. `prefers-reduced-motion` skips straight to
a normal navigation.

The geometry is in `src/components/peel/geometry.ts`, the component in
`PeelStage.tsx`.

## Fonts

The design is set in three licensed Pangram Pangram faces — **PP NeueBit**
(all the uppercase micro type), **PP Cirka** (the display serif), and **PP
Neue Montreal** (case study body copy). They are not redistributable, so
they are not committed here.

`src/styles/tokens.css` lists them first in each stack, followed by
metric-sympathetic Google fallbacks (Barlow Condensed, Instrument Serif,
Inter Tight) that load over the network. To use the real faces, drop the
`.woff2` files into `public/fonts/` and add the `@font-face` rules — the
family names in the token stacks already point at them, so nothing else
needs to change.

## Content

- Case study copy is transcribed from the *Rebates — Website Version* Notion
  page into `src/data/case-studies/rebates.ts`, grouped into the six
  sections the Figma rail names (Overview, The Problem, Approach, Solution,
  Visuals, Learnings). Timeline and Tools keep the Figma's placeholder
  values, since the Notion page does not state them.
- **Every grey box is an image slot.** They carry the label of the artwork
  that belongs there and are styled by the `.ph` class in `globals.css`;
  swap each one for an `<img>` when the art is ready.
- Homepage and brand gallery entries live in `src/data/work.ts` and
  `src/data/brand.ts`.
