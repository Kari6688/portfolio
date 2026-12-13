# Prototype Playground: rules for every agent session

Read this whole file before you change anything in the playground. These rules are not optional.

## What this is

An unlisted set of small, self-contained prototypes (apps, games, simulations, tools) that lives at **`/playground` on the portfolio site** (karidesign.studio). It shares the site's Next.js app and Vercel deploy, and nothing else:

- It has no password: anyone who finds the hidden link can open it. Treat everything in it as visible to the public, and never put secrets, private work or personal data in a prototype.
- It is `noindex`, so search engines leave it out.
- It is not in the site nav. The one way in is a hidden link: the full stop at the end of the advent page title (`src/components/advent/AdventSurface.tsx`, `.secret`). Never add a visible link anywhere on the site.
- Tailwind, shadcn/ui and the playground tokens are scoped to playground pages (see `playground.css`). **Nothing you do here may change how the rest of the site looks.** The rest of the site is plain CSS modules with no Tailwind.
- Never touch the portfolio pages or the advent wall while working on a prototype.

Stack: Next.js 15 (App Router), TypeScript, Tailwind CSS v4 (playground only), shadcn/ui (new-york style, Radix, every component already installed), `next-themes` (dark by default, system respected), Playwright for thumbnails. Every pull request gets a Vercel preview of the whole site.

```
src/app/playground/
├── CLAUDE.md                 this file
├── layout.tsx                ThemeProvider + the `.pg` wrapper + fonts
├── playground.css            Tailwind + tokens, scoped (see the comment at its top)
├── base.css                  the slice of preflight the playground needs, scoped
├── page.tsx                  gallery
├── p/[slug]/                 public route, only "public": true prototypes
└── prototypes/
    ├── [slug]/               404 for anything that is not a real folder
    ├── layout.tsx            back link + theme toggle around every prototype
    └── <prototype-slug>/     one folder per prototype
        ├── page.tsx
        ├── metadata.json
        └── HOW_IT_WORKS.md
src/app/api/playground/       API routes, one folder per prototype: api/playground/<slug>/
src/components/playground/ui/ shadcn/ui, vendored. Do not edit; see below
src/components/playground/    gallery, theme toggle, controls library
src/lib/playground/           prototypes.ts (registry reader), utils.ts
src/lib/playground/prototypes.generated.ts   GENERATED, gitignored, never edit
public/playground/thumbnails/ <slug>-light.png, <slug>-dark.png
public/playground/og/         <slug>.png, <slug>.mp4 (public prototypes only)
scripts/playground-registry.mjs, scripts/playground-thumbnails.mjs
```

`scripts/playground-registry.mjs` scans `src/app/playground/prototypes/*/`, validates every `metadata.json`, and writes `src/lib/playground/prototypes.generated.ts`. It runs automatically before `dev`, `build`, `lint` and `typecheck`. A prototype with a missing file or bad metadata fails the build with a clear message. If you add a prototype while `npm run dev` is running, restart dev (or run `node scripts/playground-registry.mjs`) to see it in the gallery.

## How to create a new prototype (start to pull request)

New prototypes are only ever created by an agent following these steps. Never build a "new prototype" button, form or API inside the app.

1. Branch off `main`.
2. Pick a kebab-case slug, e.g. `bouncing-type`. Create `src/app/playground/prototypes/<slug>/`.
3. Add `metadata.json` (format below). `createdAt` is today, `updatedAt` is now, `"public": false`.
4. Add a thin `page.tsx` that takes **no props** (it is also rendered by `/playground/p/<slug>`) and renders one component from the folder:
   ```tsx
   import type { Metadata } from "next";
   import { BouncingType } from "./bouncing-type";
   import metadata from "./metadata.json";

   export const generateMetadata = (): Metadata => ({ title: metadata.title, description: metadata.description });

   export default function Page() {
     return <BouncingType />;
   }
   ```
5. Build it, split into files as described under "Self-contained and decomposed". Copy the shape of `src/app/playground/prototypes/ripple-field/`, the reference prototype.
6. Write `HOW_IT_WORKS.md` (sections below).
7. Run `npm run lint`, `npm run typecheck` and `npm run build`. Fix everything you caused.
8. Check it at 375px wide and at desktop width, in dark and light (see "Verify").
9. Run `npm run playground:thumbnails -- <slug>` and look at both images.
10. Commit, push, open a pull request. Post the Vercel preview link: `<preview-url>/playground/prototypes/<slug>`.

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
- A prototype lives entirely in its own folder and never imports from another prototype. Shared code belongs in `src/components/playground/` or `src/lib/playground/`, and only when two prototypes genuinely need it.
- Exception: a prototype that graduates to the advent wall moves its engine (maths, drawing, loop) to `src/components/<name>/`, with no Tailwind or playground imports, and both import it from there. Ripple Field did this for day 11 (`src/components/ripple/`).
- Never write one giant file. Keep `page.tsx` thin (about 60 lines at most) and split out:
  - `types.ts`: shared types
  - `data.ts`: mock data, constants, config, the control schema
  - pure logic files (`simulation.ts`, `search.ts`, `utils.ts`): no React, testable alone
  - one file per meaningful UI component, named descriptively (`ripple-canvas.tsx`, not `component2.tsx`)

### Design system
- Use the shared components in `src/components/playground/ui/` and the design tokens: `bg-background`, `text-foreground`, `bg-card`, `bg-muted`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `ring-ring`, `bg-destructive`, `chart-1…5`.
- Never hardcode colours: no `bg-black`, `text-white`, `bg-zinc-*`, hex values, or inline colour styles. The only exception is a colour the user picks for the prototype's own subject through a `color` control.
- **Read the component's source in `src/components/playground/ui/` before using a prop.** Do not trust memory or docs; these files are what is installed.
- `src/components/playground/ui/` is vendored shadcn/ui. Do not edit those files; wrap or compose them instead. To add or update one, run `npx shadcn@latest add <name>` at the repo root (`components.json` points it at the playground folders; needs network access to ui.shadcn.com).
- Never import Tailwind or shadcn into the rest of the site, and never use playground components outside `/playground`.

### Clean and minimal by default
- Start with a single centred column: `mx-auto w-full max-w-2xl px-4`. No sidebars, split panels or tab-heavy layouts unless asked. (The control panel is the one standard exception, see below.)
- Build only what was asked for. No extra dashboards, charts, stats or views.
- Fewer elements is better; every element must justify itself. Plain `Badge variant="outline"` over colourful ones. No decorative icons.
- Minimal copy. Cut captions that restate a label and hints nobody needed.

### Control panels
- Anything with tunable parameters (speed, colour, size, count) gets a control panel, never scattered inputs.
- Use the shared library in `src/components/playground/controls`:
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
  You get the panel, `localStorage` persistence, Reset and Randomize for free. Pass `extra={...}` to `PrototypeStage` to add something under them in both the side panel and the sheet (Ripple Field's "Generate code" does this).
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
- Never hardcode a `dark` class or `data-pg-theme` on a page or element. The theme is global to the playground (`next-themes` sets `data-pg-theme` on `<html>`; the `dark:` variant reads it).
- Use `useTheme()` / `resolvedTheme` only when behaviour must change by theme, such as canvas or WebGL colours. For canvas, resolve tokens to colours like `ripple-field/use-token-color.ts` does.

### Motion
- Rows or sections the user adds or removes animate their height open and closed (e.g. `grid-rows-[0fr]` → `grid-rows-[1fr]` with `transition-[grid-template-rows]`, or the `Collapsible`/`Accordion` components). Nothing pops in and makes the page jump.
- Smooth deceleration curves only: `ease-out` or `ease-out-quart` (defined in `playground.css`). No bouncy overshoot, no spring with overshoot.
- Respect `prefers-reduced-motion`. `playground.css` already shortens CSS transitions; JS and canvas animation must check it themselves (see `src/components/ripple/use-reduced-motion.ts`).
- Verify animations actually run: check the computed style (`getComputedStyle(el).animationName` / `transitionDuration`) in the browser. Utility classes like `animate-in` silently do nothing if their CSS is not imported (`tw-animate-css` is imported in `playground.css`; keep it).

### AI-backed prototypes
- Call models server-side only, through a route in `src/app/api/playground/<slug>/route.ts`. Never expose a key to the client. Keys go in Vercel environment variables, never in the repo.
- Default to the latest, most capable Claude model and check its current model ID before writing it.
- If a model generates UI or layout, put explicit layout constraints in the system prompt (max columns, no wide tables, mobile width). Defensive CSS is a backup, not the fix.
- Parse JSON from model output defensively: extract the first `{...}` block, `JSON.parse` in try/catch, validate the shape.
- Wrap every API route body in try/catch and return proper status codes (400 bad input, 401, 500, 502 upstream failure) with a JSON `{ error }`.
- There is no gate, so any API route is callable by anyone. A route that spends money (a model call) must rate-limit or check something before calling out; say so in the PR.

### Storage
- Wrap every `localStorage` access in try/catch. Use `readJSON` / `writeJSON` / `storageKey` from `src/components/playground/controls`.
- Load on mount (`useEffect`), never during server render.
- Namespace every key per prototype: `playground:<slug>:<name>` (`storageKey(slug, name)`).

### Thumbnails
- New prototype, or any visual change → regenerate that prototype's thumbnails in the same commit: `npm run playground:thumbnails -- <slug>`.
- Global style change (tokens, `playground.css`, `base.css`, shared components) → regenerate all: `npm run playground:thumbnails`.
- Other forms: `npm run playground:thumbnails -- a b c` (several), `-- --missing` (only those without both images), `-- --no-build` (reuse the last build).
- **Open and look at both images before committing.** A stale or broken thumbnail is worse than none. Elements marked `data-thumbnail-hide` (header, control panel) are hidden in captures; mark any other chrome the same way.
- The script needs Chromium: `npx playwright install chromium` once, or set `CHROMIUM_PATH`.

### Shared ("public") prototypes
- `"public": true` gives a prototype a share page at `/playground/p/<slug>`: no link back to the gallery, and og:image + og:video so the link looks good when posted. Every other slug 404s there.
- Only flip it when the owner explicitly asks to share that prototype.
- When a prototype is public, **always** create its share assets: `npm run playground:thumbnails -- --og <slug>` writes `public/playground/og/<slug>.png` (1200×630) and `.mp4` (needs `ffmpeg`). Look at both.

## Workflow

- Work on a branch, push, and open a pull request when done. The PR gets a build check and a Vercel preview.
- Before finishing, run `npm run lint`, `npm run typecheck` and `npm run build`. All must pass (the lint errors under `.claude/skills/` predate the playground).
- Check the result at 375px and desktop width, in dark and light, with Playwright or a browser. Do not hand over something you have not looked at.
- End every task by posting the preview link so the owner can open the prototype straight from their phone: `<preview-url>/playground/prototypes/<slug>`.
- When something goes wrong and gets fixed, add the lesson to "Lessons" below in the same PR. This file should grow over time.

## Suggested libraries

Add when a prototype needs one, installed at the repo root.

| Need | Use |
|---|---|
| 3D / WebGL | three.js, React Three Fiber |
| Physics | Rapier, Matter.js |
| Charts | Recharts (already installed, used by `src/components/playground/ui/chart.tsx`), or plain SVG for sparklines |
| Maps | MapLibre GL |
| Text layout / typography effects | `@chenglou/pretext` |
| Audio / synths | Web Audio API, Tone.js |
| AI | Anthropic SDK, server-side only |
| Generated UI from JSON | json-render or similar |
| Browser automation | Playwright (thumbnails, visual checks, demo videos) |
| Native app wrapper | Capacitor, if a prototype graduates to the App Store |

## Environment


## Lessons

- The playground used to be a separate Next 16 app; it moved into the site, which runs Next 15. Check APIs against Next 15.
- The password gate was removed on purpose (Karima, Dec 12): the hidden link is the only "lock". Do not add one back unless she asks.
- Tailwind's preflight and layered utilities break a site whose own CSS is unlayered. Keep utilities unlayered, no preflight, and every token and base rule under `:root:has(.pg)`.
- Portalled UI (sheets, dialogs, menus) renders outside `.pg`, so anything it needs (tokens, fonts, border colour) must live on `:root:has(.pg)`, not on `.pg`.
- The site's globals.css leaves headings at browser sizes; `base.css` resets them for the playground.
- `next/font/google` downloads at build time and fails on networks that block Google Fonts; fonts come from the `geist` package instead.
- A thumbnail run that starts `next start` must stop the whole process group, or the script never exits.
- Next's metadata resolves `og:image` against `metadataBase` but not `og:video`; `/playground/p/[slug]` builds the video URL itself. Keep it absolute.
- Playwright's own video recording needs a separate ffmpeg download; the og video is made from screenshot frames and the system `ffmpeg` instead.
