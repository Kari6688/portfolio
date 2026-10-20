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
| `/work/rebates/prototype` | `426:2656` | Interactive prototype of the Rebates 2.0 post-onboarding flow |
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

Set in three Pangram Pangram faces, self-hosted from `public/fonts/` and
declared in `src/styles/fonts.css`:

| Face | File | Used for |
| --- | --- | --- |
| **PP NeueBit** Bold | `PPNeueBit-Bold.woff2` | every uppercase micro label |
| **PP Cirka** variable (300–700) | `PPCirka-Variable.woff2` | the display serif |
| **PP Neue Montreal** Book / Medium / Bold / Italic | four `.woff2` | case study body copy |

Converted from the supplied `.otf`/`.ttf` to `.woff2` — 312 KB for the set.
The foundry ships Neue Montreal's weights as separate families ("PP Neue
Montreal Book", "PP Neue Montreal Medium", …); `fonts.css` redeclares them
under one family so `font-weight` selects between them normally. Cirka is
the variable file, so one 28 KB face covers Light through Bold.

NeueBit carries very tight vertical metrics — three lines of the role set
solid come to 24px at 12px, which is the rhythm the artboard uses. `.bit`
therefore leaves `line-height` at `normal`; setting it explicitly loosens
every label on the site.

> **These are licensed fonts in a public repository.** A typical foundry web
> licence covers self-hosting on your own domain but not redistribution, and
> a public repo redistributes them. Either make the repo private, or
> `.gitignore` `public/fonts/` and supply the files at deploy time.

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
