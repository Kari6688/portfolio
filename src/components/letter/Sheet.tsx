"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import PostageStamp from "@/components/postage/PostageStamp";
import { borders, inks, motifs } from "@/components/postage/art";
import { FACES, INKS, THREADS, type Face, type InkId, type Piece, type StitchId, type Thread as ThreadId, LIMITS } from "./code";
import { stitchAlong, Thread } from "./Stitch";
import { StickerArt, STICKER_NAME } from "./stickers";
import styles from "./letter.module.css";

/* The sheet is laid out in units of a thirtieth of its own width, so a
   letter wraps the same and everything on it lands in the same place on
   a phone and on a desktop. */
const UNITS = 30;
/* Default widths, as a share of the sheet. */
const STAMP_W = 0.18;
const STICKER_W = 0.11;

type Drag =
  | { mode: "move"; i: number; sx: number; sy: number; x0: number; y0: number }
  | { mode: "turn"; i: number; cx: number; cy: number; a0: number; d0: number; r0: number; s0: number };

/**
 * One sheet of letter paper, and everything put on it.
 *
 * With `onPieces` it is a desk: a stamp or sticker is picked up and
 * dragged anywhere, the round handle on its corner turns and sizes it,
 * the cross takes it off. With the stitch tool, drawing on the paper
 * sews a line of stitches where the finger went. Without `onPieces` it
 * is the letter as it arrived, drawn the same and left alone.
 */
export default function Sheet({
  face,
  scale,
  ink,
  border,
  pieces,
  onPieces,
  tool = "move",
  draw,
  className = "",
  children,
  as = "div",
  onSubmit,
  folding,
}: {
  face: Face;
  scale: number;
  ink: InkId;
  border: { p: StitchId; c: ThreadId };
  pieces: Piece[];
  onPieces?: (next: Piece[]) => void;
  tool?: "move" | "stitch";
  draw?: { p: StitchId; c: ThreadId };
  className?: string;
  children: ReactNode;
  as?: "div" | "form" | "article";
  onSubmit?: () => void;
  folding?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [sel, setSel] = useState(-1);
  const [line, setLine] = useState<[number, number][] | null>(null);
  const drag = useRef<Drag | null>(null);
  const editable = !!onPieces;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* A piece that has gone is no longer selected. */
  useEffect(() => {
    if (sel >= pieces.length) setSel(-1);
  }, [pieces.length, sel]);

  const [w, h] = size;
  const u = w ? w / UNITS : 16;

  const update = (i: number, patch: Partial<Piece>) => {
    if (!onPieces) return;
    onPieces(pieces.map((p, j) => (j === i ? ({ ...p, ...patch } as Piece) : p)));
  };
  const remove = (i: number) => {
    if (!onPieces) return;
    onPieces(pieces.filter((_, j) => j !== i));
    setSel(-1);
  };

  /* ------------------------------------------------- moving pieces */

  const grab = (e: React.PointerEvent, i: number) => {
    if (!editable || tool !== "move") return;
    e.stopPropagation();
    e.preventDefault();
    const p = pieces[i];
    if (p.t === "stitch") return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSel(i);
    drag.current = { mode: "move", i, sx: e.clientX, sy: e.clientY, x0: p.x, y0: p.y };
  };

  const turn = (e: React.PointerEvent, i: number) => {
    e.stopPropagation();
    e.preventDefault();
    const p = pieces[i];
    if (p.t === "stitch") return;
    const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = {
      mode: "turn",
      i,
      cx,
      cy,
      a0: Math.atan2(e.clientY - cy, e.clientX - cx),
      d0: Math.hypot(e.clientX - cx, e.clientY - cy),
      r0: p.r,
      s0: p.s,
    };
  };

  const follow = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !w) return;
    if (d.mode === "move") {
      update(d.i, {
        x: Math.min(1.02, Math.max(-0.02, d.x0 + (e.clientX - d.sx) / w)),
        y: Math.min(1.02, Math.max(-0.02, d.y0 + (e.clientY - d.sy) / h)),
      });
    } else {
      const a = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
      const dist = Math.hypot(e.clientX - d.cx, e.clientY - d.cy);
      update(d.i, {
        r: Math.round(d.r0 + ((a - d.a0) * 180) / Math.PI),
        s: Math.min(3, Math.max(0.35, d.s0 * (dist / Math.max(8, d.d0)))),
      });
    }
  };

  const drop = () => {
    drag.current = null;
  };

  /* ------------------------------------------------------ stitching */

  const at = (e: React.PointerEvent): [number, number] => {
    const box = ref.current!.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
  };

  const startLine = (e: React.PointerEvent) => {
    if (pieces.length >= LIMITS.pieces) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSel(-1);
    setLine([at(e)]);
  };

  const extendLine = (e: React.PointerEvent) => {
    if (!line) return;
    const p = at(e);
    const last = line[line.length - 1];
    /* a point every two-thirds of a unit, so a link stays a link */
    if (Math.hypot((p[0] - last[0]) * w, (p[1] - last[1]) * h) < u * 0.66) return;
    if (line.length >= LIMITS.points) return;
    setLine([...line, p]);
  };

  const endLine = () => {
    if (line && line.length > 1 && onPieces && draw) {
      onPieces([...pieces, { t: "stitch", p: draw.p === "none" ? "running" : draw.p, c: draw.c, pts: line }]);
    }
    setLine(null);
  };

  /* ----------------------------------------------------------- view */

  const px = (pts: [number, number][]) => pts.map(([x, y]) => [x * w, y * h] as [number, number]);
  const pitch = u * 0.7;
  const Tag = as;

  return (
    <Tag
      ref={ref as never}
      className={`${styles.sheet} ${className}`}
      data-folding={folding ? "" : undefined}
      data-tool={editable ? tool : undefined}
      style={
        {
          fontSize: `${u}px`,
          ["--face" as string]: FACES[face].css,
          ["--face-scale" as string]: FACES[face].scale * scale,
          ["--letter-ink" as string]: INKS[ink].color,
        } as React.CSSProperties
      }
      onSubmit={
        onSubmit
          ? (e: React.FormEvent) => {
              e.preventDefault();
              onSubmit();
            }
          : undefined
      }
      onPointerDown={editable ? () => setSel(-1) : undefined}
    >
      {/* the border, sewn round the edge */}
      <svg className={styles.threads} aria-hidden="true">
        {w > 0 && (
          <Thread
            d={stitchAlong(
              [
                [u * 0.8, u * 0.8],
                [w - u * 0.8, u * 0.8],
                [w - u * 0.8, h - u * 0.8],
                [u * 0.8, h - u * 0.8],
              ],
              border.p,
              pitch,
              true,
            )}
            thread={border.c}
          />
        )}
      </svg>

      <div className={styles.words}>{children}</div>

      {/* stitches drawn on the paper sit under the stamps and stickers */}
      <svg className={styles.threads} aria-hidden="true">
        {w > 0 &&
          pieces.map((p, i) =>
            p.t === "stitch" ? <Thread key={i} d={stitchAlong(px(p.pts), p.p, pitch)} thread={p.c} /> : null,
          )}
        {w > 0 && line && line.length > 1 && draw && (
          <Thread d={stitchAlong(px(line), draw.p === "none" ? "running" : draw.p, pitch)} thread={draw.c} />
        )}
      </svg>

      <div className={styles.placed} onPointerMove={follow} onPointerUp={drop} onPointerCancel={drop}>
        {pieces.map((p, i) => {
          if (p.t === "stitch") return null;
          const width = (p.t === "stamp" ? STAMP_W : STICKER_W) * p.s * 100;
          const name =
            p.t === "stamp" ? `A ${motifs[p.stamp.m].name.toLowerCase()} stamp` : `A ${STICKER_NAME[p.id].toLowerCase()} sticker`;
          return (
            <div
              key={i}
              className={styles.piece}
              data-selected={editable && sel === i ? "" : undefined}
              data-kind={p.t}
              style={{
                left: `${p.x * 100}%`,
                top: `${p.y * 100}%`,
                width: `${width}%`,
                transform: `translate(-50%, -50%) rotate(${p.r}deg)`,
                color: p.t === "sticker" ? THREADS[p.c].color : undefined,
              }}
              role={editable ? "button" : "img"}
              aria-label={name}
              tabIndex={editable ? 0 : undefined}
              onPointerDown={(e) => grab(e, i)}
              onKeyDown={(e) => {
                if (!editable) return;
                if (e.key === "Delete" || e.key === "Backspace") remove(i);
                const step = e.shiftKey ? 0.05 : 0.01;
                const k: Record<string, [number, number]> = {
                  ArrowLeft: [-step, 0],
                  ArrowRight: [step, 0],
                  ArrowUp: [0, -step],
                  ArrowDown: [0, step],
                };
                if (k[e.key]) {
                  e.preventDefault();
                  update(i, { x: p.x + k[e.key][0], y: p.y + k[e.key][1] });
                }
              }}
              onFocus={() => editable && setSel(i)}
            >
              {p.t === "stamp" ? (
                <PostageStamp
                  border={borders[p.stamp.b]}
                  motif={motifs[p.stamp.m]}
                  ink={inks[p.stamp.k]}
                  seed={p.stamp.seed}
                  className={styles.pieceArt}
                />
              ) : (
                <svg viewBox="-26 -26 52 52" className={styles.pieceArt} aria-hidden="true">
                  <g fill="currentColor" stroke="currentColor">
                    <StickerArt id={p.id} />
                  </g>
                </svg>
              )}
              {editable && sel === i && (
                <>
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label="Take it off"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => remove(i)}
                  >
                    ×
                  </button>
                  <span className={styles.turn} aria-hidden="true" onPointerDown={(e) => turn(e, i)} />
                </>
              )}
            </div>
          );
        })}
      </div>

      {editable && tool === "stitch" && (
        <div className={styles.needle} onPointerDown={startLine} onPointerMove={extendLine} onPointerUp={endLine} onPointerCancel={endLine} />
      )}
    </Tag>
  );
}
