# Ripple Field

## What It Does
A field of elements (dots, squares, lines, particles or ASCII glyphs) fills the screen. Tapping or clicking starts a ring that travels outward and pushes them as it passes.

## Architecture
```
pointerdown ──► ripples[] (ref) ──┐
auto timer  ──► ripples[] (ref) ──┤
                                  ▼
controls (useControls) ──► params ──► requestAnimationFrame loop
                                          │  makeGrid() → scatter() (particles) → wander() (drift)
                                          │  displacement()  prune()  drawElement()
                                          ▼
                                       <canvas>
```

## Frontend
- **State**: control values live in `useControls` (persisted to `localStorage` under `playground:ripple-field:controls`). Ripples live in a ref, not React state, so the animation never re-renders React.
- **Drawing**: one `requestAnimationFrame` loop. Each frame rebuilds the grid for the current size and offsets every element by the sum of all live ripples (`simulation.ts`), then `draw-element.ts` draws it.
- **Elements**: `dots` and `squares` grow with the wave; `lines` are dashes pointing the way the wave pushes; `particles` scatter one point inside each cell with mixed sizes; `ascii` picks a heavier glyph where the wave is stronger, from the chosen set (classic, blocks, binary, symbols) in Geist Mono.
- **Drift**: every element wanders slowly around its rest position, from still (0) to about half a cell (1). Seeds come from a hash of the grid cell, so they stay put across resizes.
- **Colours**: dots use `--muted-foreground` and `--foreground`, resolved to rgb by `useTokenColor` and re-read when `resolvedTheme` changes.
- **Responsive**: the canvas fills the space beside the control panel. The panel is a side column from `lg`, a bottom sheet (floating button, bottom right) below it. Canvas resolution follows `devicePixelRatio`, capped at 2.
- **Touch**: `pointerdown` works for mouse, pen and touch. No hover interactions.
- **Reduced motion**: time is frozen; each tap draws one still ring, no auto ripples, no loop.

## API
None.

## Key Dependencies
- `components/playground/controls`: schema-driven control panel, Reset, Randomize, persistence.
- `next-themes`: `resolvedTheme` to know when to re-read colours.

## Component Tree
```
page.tsx
└── RippleField (ripple-field.tsx)
    └── PrototypeStage
        ├── RippleCanvas (ripple-canvas.tsx)
        ├── ControlPanelAside   (lg and up)
        └── ControlPanelSheet   (below lg)
```

## Error Handling
- No 2D context: the canvas stays blank, nothing throws.
- Stored control values are sanitised against the schema; bad or stale values fall back to defaults.
- `localStorage` failures are swallowed; values still work for the visit.

## File Structure
```
ripple-field/
├── page.tsx              thin route entry
├── metadata.json
├── HOW_IT_WORKS.md
├── types.ts              Ripple, Dot, FieldParams
├── data.ts               control schema and constants
├── simulation.ts         pure grid, scatter, drift, wave and glyph maths
├── draw-element.ts       draws one element per type
├── ripple-field.tsx      wires controls to the canvas
├── ripple-canvas.tsx     animation loop and input
├── use-token-color.ts    design token → canvas colour
└── use-reduced-motion.ts
```
