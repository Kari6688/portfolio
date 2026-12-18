"use client";

import { borders, perforated } from "@/components/postage/art";
import { christmasInks, christmasMotifs, WORDS_MAX, type XmasStamp } from "@/components/postage/christmas";
import CrossStitch, { type Mirror, type Stitches } from "./CrossStitch";
import type { Lettering } from "./Greeting";
import { allThreads, CHART_CODE, CHARTS, CLOTH, THREADS, type StitchMode, type Thread } from "./kit";
import type { Palette } from "./palette";
import styles from "./postcard.module.css";
import { useId } from "react";

/**
 * The workshop: past the presets, the days the postcard is made of,
 * each in a drop-down of its own. Type is day 16's (the face, its style, sewn
 * or lit, its weight), Stitch is day 17's (a bigger cloth, mirrored two,
 * four or eight ways, in every skein) and Stamp is day 18's (the picture,
 * the ink, the frame and the words). What is made here is what is on the
 * card, and what goes in the link.
 */

export type ShopTab = "type" | "stitch" | "stamp";

const TABS: { id: ShopTab; name: string }[] = [
  { id: "type", name: "Type" },
  { id: "stitch", name: "Stitch" },
  { id: "stamp", name: "Stamp" },
];

const MIRRORS: { id: Mirror; name: string }[] = [
  { id: "off", name: "Off" },
  { id: "mirror", name: "Two" },
  { id: "four", name: "Four" },
  { id: "eight", name: "Eight" },
];

const SHAPES: { id: Lettering["shape"]; name: string }[] = [
  { id: "square", name: "Square" },
  { id: "dot", name: "Dot" },
  { id: "blob", name: "Soft" },
];

export type WorkshopProps = {
  /** The one that is open, if one is. */
  open: ShopTab | null;
  onOpen: (t: ShopTab | null) => void;
  busy: boolean;
  palette: Palette;
  /* type */
  greeting: string;
  onGreeting: (s: string) => void;
  greetOn: boolean;
  onGreetOn: (on: boolean) => void;
  greetThread: Thread;
  onGreetThread: (t: Thread) => void;
  look: Lettering;
  onLook: (l: Lettering) => void;
  greetMax: number;
  /* stitch */
  stitches: Stitches;
  onStitches: (s: Stitches) => void;
  thread: Thread;
  onThread: (t: Thread) => void;
  mirror: Mirror;
  onMirror: (m: Mirror) => void;
  stitchMode: StitchMode;
  onStitchMode: (m: StitchMode) => void;
  borderThread: Thread;
  onBorderThread: (t: Thread) => void;
  onChart: (rows: string[]) => void;
  /* stamp */
  stamp: XmasStamp;
  onStamp: (patch: Partial<XmasStamp>) => void;
};

/** Type, Stitch and Stamp, each a drop-down that opens its day's tools right there. */
export default function Workshop(p: WorkshopProps) {
  return (
    <div className={styles.makes} role="group" aria-label="Make your own">
      {TABS.map((t) => (
        <Make key={t.id} name={t.name} summary={summary(t.id, p)} open={p.open === t.id} onToggle={() => p.onOpen(p.open === t.id ? null : t.id)} busy={p.busy}>
          {t.id === "type" ? <TypeTab {...p} /> : t.id === "stitch" ? <StitchTab {...p} /> : <StampTab {...p} />}
        </Make>
      ))}
    </div>
  );
}

function summary(t: ShopTab, p: WorkshopProps): string {
  if (t === "type") {
    const l = p.look;
    return [l.face === "serif" ? "Serif" : "Sampler", l.pixel ? "Pixel" : "Stitch", l.bold && "Bold", l.italic && "Italic"].filter(Boolean).join(" · ");
  }
  if (t === "stitch") {
    const mode = p.stitchMode === "patch" ? "Patch" : p.stitchMode === "border" ? "Border" : "Both";
    const m = MIRRORS.find((o) => o.id === p.mirror);
    return p.stitchMode !== "border" && m && m.id !== "off" ? `${mode} · Mirror ${m.name.toLowerCase()}` : mode;
  }
  const motif = christmasMotifs[p.stamp.m] ?? christmasMotifs[0];
  const ink = christmasInks[p.stamp.k];
  return ink ? `${motif.name} · ${ink.name}` : motif.name;
}

function Make({
  name,
  summary,
  open,
  onToggle,
  busy,
  children,
}: {
  name: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  busy: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={`${styles.drop} ${styles.make}`} data-open={open || undefined}>
      <button type="button" className={styles.dropHead} aria-expanded={open} aria-controls={id} onClick={onToggle} disabled={busy}>
        <span className={styles.makeName}>{name}</span>
        <span className={styles.dropValue}>{summary}</span>
        <span className={styles.dropChevron} aria-hidden="true" />
      </button>
      <div id={id} className={styles.dropBody} inert={!open}>
        <div className={styles.dropInner}>
          <div className={styles.shopBody}>{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- type */

function TypeTab(p: WorkshopProps) {
  const l = p.look;
  const set = (patch: Partial<Lettering>) => p.onLook({ ...l, ...patch });
  return (
    <>
      <Row label="Words">
        <input
          className={styles.greetInput}
          value={p.greeting}
          onChange={(e) => {
            p.onGreeting(e.target.value);
            if (!p.greetOn) p.onGreetOn(true);
          }}
          maxLength={p.greetMax}
          placeholder="A few words"
          aria-label="Greeting on the front"
          disabled={p.busy}
        />
      </Row>
      <Row label="Material">
        <Chip on={!l.pixel} onClick={() => set({ pixel: false })} disabled={p.busy}>
          Stitch
        </Chip>
        <Chip on={l.pixel} onClick={() => set({ pixel: true })} disabled={p.busy}>
          Pixel
        </Chip>
      </Row>
      <Row label="Face">
        <Chip on={l.face === "sampler"} onClick={() => set({ face: "sampler" })} disabled={p.busy}>
          Sampler
        </Chip>
        <Chip on={l.face === "serif"} onClick={() => set({ face: "serif" })} disabled={p.busy}>
          <span style={{ fontFamily: "Georgia, serif" }}>Serif</span>
        </Chip>
      </Row>
      <Row label="Style">
        <Chip on={l.italic} onClick={() => set({ italic: !l.italic })} disabled={p.busy}>
          <i>Italic</i>
        </Chip>
        <Chip on={l.bold} onClick={() => set({ bold: !l.bold })} disabled={p.busy}>
          <b>Bold</b>
        </Chip>
      </Row>
      {l.pixel && (
        <Row label="Pixel">
          {SHAPES.map((s) => (
            <Chip key={s.id} on={l.shape === s.id} onClick={() => set({ shape: s.id })} disabled={p.busy}>
              {s.name}
            </Chip>
          ))}
        </Row>
      )}
      <Row label={l.pixel ? "Size" : "Strands"}>
        <input
          type="range"
          className={styles.range}
          min={0.2}
          max={1}
          step={0.05}
          value={l.weight}
          onChange={(e) => set({ weight: Number(e.target.value) })}
          aria-label={l.pixel ? "How much of its square each pixel takes" : "How many strands are in the needle"}
          disabled={p.busy}
        />
      </Row>
      <Row label="Thread">
        <Threads value={p.greetThread} onPick={p.onGreetThread} palette={p.palette} busy={p.busy} what="the greeting" />
      </Row>
    </>
  );
}

/* -------------------------------------------------------------- stitch */

function StitchTab(p: WorkshopProps) {
  const patch = p.stitchMode !== "border";
  const border = p.stitchMode !== "patch";
  return (
    <>
      <Row label="Stitch">
        {(["patch", "border", "both"] as const).map((m) => (
          <Chip key={m} on={p.stitchMode === m} onClick={() => p.onStitchMode(m)} disabled={p.busy}>
            {m === "patch" ? "Patch" : m === "border" ? "Border" : "Both"}
          </Chip>
        ))}
      </Row>
      {patch && (
        <>
          <div className={styles.bigClothWrap}>
            <CrossStitch
              stitches={p.stitches}
              thread={p.thread}
              onChange={p.onStitches}
              disabled={p.busy}
              mirror={p.mirror}
              className={styles.bigCloth}
              label="The patch, close up"
            />
          </div>
          <Row label="Mirror">
            {MIRRORS.map((m) => (
              <Chip key={m.id} on={p.mirror === m.id} onClick={() => p.onMirror(m.id)} disabled={p.busy}>
                {m.name}
              </Chip>
            ))}
          </Row>
          <Row label="Thread">
            <Threads value={p.thread} onPick={p.onThread} palette={p.palette} busy={p.busy} what="the patch" />
          </Row>
          <Row label="Pattern">
            <ChartTiles
              thread={p.thread}
              palette={p.palette}
              busy={p.busy}
              onChart={p.onChart}
              canClear={p.stitches.size > 0}
              onClear={() => p.onStitches(new Map())}
            />
          </Row>
        </>
      )}
      {border && (
        <Row label="Border">
          <Threads value={p.borderThread} onPick={p.onBorderThread} palette={p.palette} busy={p.busy} what="the border" />
        </Row>
      )}
    </>
  );
}

/* --------------------------------------------------------------- stamp */

const CHIP = "#f1eee6";

function StampTab(p: WorkshopProps) {
  const s = p.stamp;
  const motif = christmasMotifs[s.m] ?? christmasMotifs[0];
  return (
    <>
      <Row label="Picture">
        <div className={styles.iconGrid}>
          {christmasMotifs.map((o, i) => (
            <button
              key={o.id}
              type="button"
              className={styles.iconChip}
              aria-pressed={s.m === i}
              aria-label={o.name}
              title={o.name}
              onClick={() => p.onStamp({ m: i })}
              disabled={p.busy}
            >
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <g dangerouslySetInnerHTML={{ __html: o.draw("currentColor", CHIP) }} />
              </svg>
            </button>
          ))}
        </div>
      </Row>
      <Row label="Ink">
        {christmasInks.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className={`${styles.swatch} ${styles.swatchSmall} ${styles.inkSwatch}`}
            aria-pressed={s.k === i}
            aria-label={`${o.name} ink`}
            title={o.name}
            style={{ ["--paper" as string]: o.paper, ["--ink" as string]: o.ink }}
            onClick={() => p.onStamp({ k: i })}
            disabled={p.busy}
          />
        ))}
      </Row>
      <Row label="Frame">
        {borders.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className={styles.iconChip}
            aria-pressed={s.b === i}
            aria-label={`${o.name} frame`}
            title={o.name}
            onClick={() => p.onStamp({ b: i })}
            disabled={p.busy}
          >
            <svg viewBox="0 0 300 380" aria-hidden="true">
              <path d={perforated(20, 64)} fill="currentColor" opacity="0.14" />
              <g
                dangerouslySetInnerHTML={{
                  __html: o.frame("currentColor", "transparent").replace(/stroke-width="[\d.]+"/g, 'stroke-width="16"'),
                }}
              />
            </svg>
          </button>
        ))}
      </Row>
      <Row label="Words">
        <input
          className={styles.greetInput}
          value={s.words ?? ""}
          maxLength={WORDS_MAX}
          spellCheck={false}
          placeholder={motif.caption}
          onChange={(e) => p.onStamp({ words: e.target.value })}
          onBlur={() => {
            /* an empty line goes back to the picture's own words */
            if (s.words !== null && s.words.trim() === "") p.onStamp({ words: null });
          }}
          aria-label="Words on the stamp"
          disabled={p.busy}
        />
      </Row>
    </>
  );
}

/* -------------------------------------------------------------- pieces */

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <div className={styles.chips}>{children}</div>
    </div>
  );
}

function Chip({ on, onClick, disabled, children }: { on: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" className={styles.chip} aria-pressed={on} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function Threads({
  value,
  onPick,
  palette,
  busy,
  what,
}: {
  value: Thread;
  onPick: (t: Thread) => void;
  palette: Palette;
  busy: boolean;
  what: string;
}) {
  return (
    <div className={styles.skeins}>
      {allThreads.map((t) => (
        <button
          key={t}
          type="button"
          className={`${styles.swatch} ${styles.swatchSmall}`}
          aria-pressed={value === t}
          aria-label={`${THREADS[t].name} thread for ${what}`}
          title={THREADS[t].name}
          style={{ ["--thread" as string]: palette.threads[t] }}
          onClick={() => onPick(t)}
          disabled={busy}
        />
      ))}
    </div>
  );
}

/** The patterns, each drawn as its own little chart in the thread it would be sewn in. */
export function ChartTiles({
  thread,
  palette,
  busy,
  onChart,
  canClear,
  onClear,
}: {
  thread: Thread;
  palette: Palette;
  busy: boolean;
  onChart: (rows: string[]) => void;
  canClear: boolean;
  onClear: () => void;
}) {
  return (
    <div className={styles.charts}>
      {CHARTS.map((c) => (
        <button
          key={c.id}
          type="button"
          className={styles.chartTile}
          onClick={() => onChart(c.rows)}
          disabled={busy}
          aria-label={`Sew a ${c.name.toLowerCase()}`}
          title={c.name}
        >
          <svg viewBox={`0 0 ${CLOTH} ${CLOTH}`} aria-hidden="true">
            {c.rows.flatMap((row, y) =>
              [...row].map((ch, x) =>
                ch === "." ? null : (
                  <rect
                    key={`${x}-${y}`}
                    x={x + 0.08}
                    y={y + 0.08}
                    width={0.84}
                    height={0.84}
                    rx={0.18}
                    fill={palette.threads[ch === "x" ? thread : CHART_CODE[ch]]}
                  />
                ),
              ),
            )}
          </svg>
          <span>{c.name}</span>
        </button>
      ))}
      <button
        type="button"
        className={`${styles.chartTile} ${styles.chartClear}`}
        onClick={onClear}
        disabled={busy || !canClear}
        aria-label="Unpick every stitch"
      >
        <svg viewBox={`0 0 ${CLOTH} ${CLOTH}`} aria-hidden="true">
          <path d="M3 3 L8 8 M8 3 L3 8" />
        </svg>
        <span>Clear</span>
      </button>
    </div>
  );
}
