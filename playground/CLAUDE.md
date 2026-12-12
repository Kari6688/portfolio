# Prototype Playground: rules for every agent session

Read this whole file before you change anything in `playground/`. These rules are not optional. Also read `AGENTS.md` (Next.js writes it): this is Next.js 16, which differs from your training data. Check `node_modules/next/dist/docs/` before using a Next.js API you are unsure of.

@AGENTS.md

## What this is

A private web app that holds many small, self-contained prototypes (apps, games, simulations, tools). It lives in `playground/` inside the portfolio repo and is a separate Next.js app with its own `package.json`. **Never touch anything outside `playground/`** while working on a prototype: the rest of the repo is the portfolio site and the December advent wall.

Run every command from `playground/`. Install dependencies there (`npm install <pkg>` in `playground/`), never in the portfolio root.

Stack: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4, shadcn/ui (new-york style, Radix, every component already in `components/ui/`), `next-themes` (dark by default, system respected), Playwright for thumbnails. Hosted on Vercel with a preview deployment per pull request.

```
playground/
├── app/
│   ├── prototypes/
│   │   ├── [slug]/            404 for anything that is not a real folder
│   │   ├── layout.tsx         back link + theme toggle around every prototype
│   │   └── <prototype-slug>/  one folder per prototype
│   │       ├── page.tsx
│   │       ├── metadata.json
│   │       └── HOW_IT_WORKS.md
│   ├── p/[slug]/              public route, only "public": true prototypes
│   ├── api/                   API routes (auth/ is the gate; add per-prototype routes under api/<slug>/)
│   ├── login/                 password page
│   ├── page.tsx               gallery
│   └── layout.tsx             root layout + ThemeProvider
├── components/ui/             shadcn/ui, vendored. Do not edit; see below
├── components/playground/     gallery, theme toggle, controls library
├── lib/prototypes.ts          reads the registry (server only)
├── lib/prototypes.generated.ts  GENERATED, gitignored, never edit
├── proxy.ts                   password gate (Next 16 name for middleware)
├── public/thumbnails/         <slug>-light.png, <slug>-dark.png
├── public/og/                 <slug>.png, <slug>.mp4 (public prototypes only)
└── scripts/                   generate-registry.mjs, capture-thumbnails.mjs
```

`scripts/generate-registry.mjs` scans `app/prototypes/*/`, validates every `metadata.json`, and writes `lib/prototypes.generated.ts`. It runs automatically before `dev`, `build`, `lint` and `typecheck`. A prototype with a missing file or bad metadata fails the build with a clear message. If you add a prototype while `npm run dev` is running, restart dev (or run `npm run registry`) to see it in the gallery.

## How to create a new prototype (start to pull request)

New prototypes are only ever created by an agent following these steps. Never build a "new prototype" button, form or API inside the app.

1. Branch off `main`.
2. Pick a kebab-case slug, e.g. `bouncing-type`. Create `app/prototypes/<slug>/`.
3. Add `metadata.json` (format below). `createdAt` is today, `updatedAt` is now, `"public": false`.
4. Add a thin `page.tsx` that takes **no props** (it is also rendered by `/p/<slug>`) and renders one component from the folder:
   ```tsx
   import type { Metadata } from "next";
   import { BouncingType } from "./bouncing-type";
   import metadata from "./metadata.json";

   export const generateMetadata = (): Metadata => ({ title: metadata.title, description: metadata.description });

   export default function Page() {
     return <BouncingType />;
   }
   ```
5. Build it, split into files as described under "Self-contained and decomposed". Copy the shape of `app/prototypes/ripple-field/`, the reference prototype.
6. Write `HOW_IT_WORKS.md` (sections below).
7. Run `npm run check` (lint, type-check, production build). Fix everything.
8. Check it at 375px wide and at desktop width, in dark and light (see "Verify").
9. Run `npm run thumbnails -- <slug>` and look at both images.
10. Commit, push, open a pull request. Post the Vercel preview link: `<preview-url>/prototypes/<slug>`.

## Rules for every prototype

### Metadata
Every prototype has `metadata.json`:
```json
{
  "title": "My Prototype",
  "description": "What it does",
  "tags": ["tag1"],
  "createdAt": "YYYY-MM-DD",
  "updatedAt": "ISO timestamp",
  "hidden": false,
  "public": false
}
```
- Bump `updatedAt` (full ISO timestamp, e.g. `date -u +%Y-%m-%dT%H:%M:%SZ`) on **every** edit to the prototype, so the gallery stays sorted.
- `hidden: true` keeps it out of the gallery unless the owner flips the Hidden switch.
- `public` stays `false` unless the owner explicitly asks for **that specific prototype** to be public. Never make one public on your own.

### Documentation
Every prototype has `HOW_IT_WORKS.md`, updated in the same commit as every change:
- **What It Does**: 1–2 sentences
- **Architecture**: ASCII data-flow diagram
- **Frontend / API**: bullets on state, shortcuts, responsive behaviour, request/response
- **AI Usage** (only if a model is called): model ID, why that model, how it is called, key parameters, system prompt summary, user prompt shape
- **Key Dependencies**, **Component Tree**, **Error Handling**, **File Structure**

### Self-contained and decomposed
- A prototype lives entirely in its own folder and never imports from another prototype. Shared code belongs in `components/playground/` or `lib/`, and only when two prototypes genuinely need it.
- Never write one giant file. Keep `page.tsx` thin (about 60 lines at most) and split out:
  - `types.ts`: shared types
  - `data.ts`: mock data, constants, config, the control schema
  - pure logic files (`simulation.ts`, `search.ts`, `utils.ts`): no React, testable alone
  - one file per meaningful UI component, named descriptively (`ripple-canvas.tsx`, not `component2.tsx`)

### Design system
- Use the shared components in `components/ui/` and the design tokens: `bg-background`, `text-foreground`, `bg-card`, `bg-muted`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `ring-ring`, `bg-destructive`, `chart-1…5`.
- Never hardcode colours: no `bg-black`, `text-white`, `bg-zinc-*`, hex values, or inline colour styles. The only exception is a colour the user picks for the prototype's own subject through a `color` control.
- **Read the component's source in `components/ui/` before using a prop.** Do not trust memory or docs; these files are what is installed.
- `components/ui/` is vendored shadcn/ui. Do not edit those files; wrap or compose them instead. To add or update one, run `npx shadcn@latest add <name>` from `playground/` (needs network access to ui.shadcn.com).

### Clean and minimal by default
- Start with a single centred column: `mx-auto w-full max-w-2xl px-4`. No sidebars, split panels or tab-heavy layouts unless asked. (The control panel is the one standard exception, see below.)
- Build only what was asked for. No extra dashboards, charts, stats or views.
- Fewer elements is better; every element must justify itself. Plain `Badge variant="outline"` over colourful ones. No decorative icons.
- Minimal copy. Cut captions that restate a label and hints nobody needed.

### Control panels
- Anything with tunable parameters (speed, colour, size, count) gets a control panel, never scattered inputs.
- Use the shared library in `components/playground/controls`:
  ```tsx
  // data.ts
  export const controls = defineControls({
    speed: { type: "slider", label: "Speed", min: 0, max: 10, step: 0.5, default: 3 },
    trails: { type: "toggle", label: "Trails", default: true },
    shape: { type: "select", label: "Shape", options: ["circle", "square"], default: "circle" },
    tint: { type: "color", label: "Tint", default: "#7c3aed" },
  });

  // my-prototype.tsx ("use client")
  const api = useControls(SLUG, controls);
  return <PrototypeStage api={api}><Subject params={api.values} /></PrototypeStage>;
  ```
  You get the panel, `localStorage` persistence, Reset and Randomize for free.
- Every control panel has Randomize next to Reset. If you build a custom panel, it must have both.
- `PrototypeStage` puts the panel beside the subject from `lg` up, and in a bottom sheet behind a floating button below `lg`. The panel must never cover the subject on desktop.

### Mobile first
- Everything works at 375px wide. Check it.
- Tap targets at least 44×44px (`h-11`, `size-11`, `min-w-11`).
- Icon-only buttons on mobile, labels from `sm:` up (`<span className="hidden sm:inline">Label</span>`, plus `aria-label`).
- No hover-only interactions. Every hover state has a visible touch equivalent (`active:`, a tap, or always visible).
- Code blocks wrap; nothing scrolls horizontally. `pre`/`code` already wrap globally; do not undo it.
- Modals have visible prev/next buttons or swipe on mobile, not only keyboard shortcuts.
- Text inputs use `text-base` on mobile so iOS does not zoom in.

### Light and dark mode
- Design dark first; light must also work, through tokens.
- Never hardcode a `dark` class on a page or element. The theme is global (`next-themes`, class on `<html>`).
- Use `useTheme()` / `resolvedTheme` only when behaviour must change by theme, such as canvas or WebGL colours. For canvas, resolve tokens to colours like `ripple-field/use-token-color.ts` does.

### Motion
- Rows or sections the user adds or removes animate their height open and closed (e.g. `grid-rows-[0fr]` → `grid-rows-[1fr]` with `transition-[grid-template-rows]`, or the `Collapsible`/`Accordion` components). Nothing pops in and makes the page jump.
- Smooth deceleration curves only: `ease-out` or `ease-out-quart` (defined in `globals.css`). No bouncy overshoot, no spring with overshoot.
- Respect `prefers-reduced-motion`. `globals.css` already shortens CSS transitions; JS and canvas animation must check it themselves (see `ripple-field/use-reduced-motion.ts`).
- Verify animations actually run: check the computed style (`getComputedStyle(el).animationName` / `transitionDuration`) in the browser. Utility classes like `animate-in` silently do nothing if their CSS is not imported (`tw-animate-css` is imported in `globals.css`; keep it).

### AI-backed prototypes
- Call models server-side only, through a route in `app/api/<slug>/route.ts`. Never expose a key to the client. Keys go in Vercel environment variables, never in the repo.
- Default to the latest, most capable Claude model and check its current model ID before writing it.
- If a model generates UI or layout, put explicit layout constraints in the system prompt (max columns, no wide tables, mobile width). Defensive CSS is a backup, not the fix.
- Parse JSON from model output defensively: extract the first `{...}` block, `JSON.parse` in try/catch, validate the shape.
- Wrap every API route body in try/catch and return proper status codes (400 bad input, 401, 500, 502 upstream failure) with a JSON `{ error }`.
- API routes are behind the password gate. A public prototype that calls an API needs its route added to `OPEN` in `proxy.ts`. Only do that when the owner asked for that prototype to be public.

### Storage
- Wrap every `localStorage` access in try/catch. Use `readJSON` / `writeJSON` / `storageKey` from `components/playground/controls`.
- Load on mount (`useEffect`), never during server render.
- Namespace every key per prototype: `playground:<slug>:<name>` (`storageKey(slug, name)`).

### Thumbnails
- New prototype, or any visual change → regenerate that prototype's thumbnails in the same commit: `npm run thumbnails -- <slug>`.
- Global style change (tokens, `globals.css`, shared components) → regenerate all: `npm run thumbnails`.
- Other forms: `npm run thumbnails -- a b c` (several), `-- --missing` (only those without both images), `-- --no-build` (reuse the last build).
- **Open and look at both images before committing.** A stale or broken thumbnail is worse than none. Elements marked `data-thumbnail-hide` (header, control panel) are hidden in captures; mark any other chrome the same way.
- The script needs Chromium: `npx playwright install chromium` once, or set `CHROMIUM_PATH`.

### Public prototypes
- Private by default. Only flip `"public": true` when the owner explicitly asks for that prototype.
- When a prototype is public, **always** create its share assets: `npm run thumbnails -- --og <slug>` writes `public/og/<slug>.png` (1200×630) and `public/og/<slug>.mp4` (needs `ffmpeg`). Look at both. `/p/<slug>` sets og:image and og:video from them.
- Public URL: `/p/<slug>`. Unknown and private slugs 404 there; never redirect them to login.

## Workflow

- Work on a branch, push, and open a pull request when done. The PR gets a build check and a Vercel preview.
- Before finishing, run `npm run check` (lint + type-check + production build) from `playground/`. All must pass.
- Check the result at 375px and desktop width, in dark and light, with Playwright or a browser. Do not hand over something you have not looked at.
- End every task by posting the preview link so the owner can open the prototype straight from their phone: `<preview-url>/prototypes/<slug>`. Previews are behind the same password as production.
- When something goes wrong and gets fixed, add the lesson to "Lessons" below in the same PR. This file should grow over time.

## Suggested libraries

Add when a prototype needs one, installed in `playground/`.

| Need | Use |
|---|---|
| 3D / WebGL | three.js, React Three Fiber |
| Physics | Rapier, Matter.js |
| Charts | Recharts (already installed, used by `components/ui/chart.tsx`), or plain SVG for sparklines |
| Maps | MapLibre GL |
| Text layout / typography effects | `@chenglou/pretext` |
| Audio / synths | Web Audio API, Tone.js |
| AI | Anthropic SDK, server-side only |
| Generated UI from JSON | json-render or similar |
| Browser automation | Playwright (thumbnails, visual checks, demo videos) |
| Native app wrapper | Capacitor, if a prototype graduates to the App Store |

## Environment

- `PLAYGROUND_PASSWORD`: the gate password. Required on every Vercel environment (Production and Preview). Without it, nobody can sign in.
- `NEXT_PUBLIC_SITE_URL` (optional): absolute base for og URLs. Falls back to the Vercel production URL.
- The gate only runs in production builds (`next build` + `next start`, and every Vercel deployment). `npm run dev` is open.

## Lessons

- Next.js 16 renamed `middleware.ts` to `proxy.ts` (export `proxy`). The gate lives there.
- `cacheComponents` is off on purpose: with it, `dynamicParams = false` is unavailable and `generateStaticParams` must return at least one entry, which breaks `/p/[slug]` while nothing is public.
- `next/font/google` downloads at build time and fails on networks that block Google Fonts; fonts come from the `geist` package instead.
- A thumbnail run that starts `next start` must stop the whole process group, or the script never exits.
- Next's metadata resolves `og:image` against `metadataBase` but not `og:video`; `/p/[slug]` builds the video URL itself. Keep it absolute.
- Playwright's own video recording needs a separate ffmpeg download; the og video is made from screenshot frames and the system `ffmpeg` instead.
