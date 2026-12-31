"use client";

import Seal from "@/components/letter/Seal";
import Postmark from "@/components/postage/Postmark";
import {
  backDoodle,
  type Deco,
  DOODLES,
  EH,
  EW,
  frontDoodle,
  type Look,
  LOOK_DEFAULT,
  PAPERS,
  SEAL_MOTIFS,
  SEAL_YEAR,
  SEALS,
  strokesSvg,
  TIP,
} from "./envelope";
import { useEdition } from "./edition";
import type { Thread } from "./kit";
import { mixHex, usePalette } from "./palette";
import { WAXES } from "@/components/letter/code";
import styles from "./postcard.module.css";

/** Pen strokes over a piece of the envelope, stretched to fit it. */
export function Doodle({ svg, h = EH, className }: { svg: string; h?: number; className?: string }) {
  if (!svg) return null;
  return (
    <svg
      className={`${styles.doodle} ${className ?? ""}`}
      viewBox={`0 0 ${EW} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export const paperOf = (d: Deco) => PAPERS[d.paper] ?? PAPERS[0];
/** The envelope's paper and ink, for its CSS to draw with. */
export const envVars = (d: Deco, L: Look = LOOK_DEFAULT) => {
  const p = paperOf(d);
  const paper = L.papers[d.paper] ?? p.paper;
  return {
    ["--envPaper" as string]: paper,
    /* the body, a shade under the flap */
    ["--envShade" as string]: `color-mix(in srgb, ${paper} 93%, #000)`,
    ["--envText" as string]: p.dark ? L.textDark : L.textLight,
  } as React.CSSProperties;
};
export const isAirmail = (d: Deco) => DOODLES[d.doodle]?.id === "airmail";

/** The wax, in its colour and with its motif pressed in. */
export function WaxSeal({
  deco,
  broken,
  className,
  look = LOOK_DEFAULT,
}: {
  deco: Deco;
  broken?: boolean;
  className?: string;
  look?: Look;
}) {
  const wax = (SEALS[deco.seal] ?? SEALS[0]).wax;
  const base = look.wax[deco.seal];
  /* the wax's own shades, unless its colour has been changed */
  const colors =
    base && base.toLowerCase() !== WAXES[wax].base.toLowerCase()
      ? { base, light: mixHex(base, "#ffffff", 0.3), dark: mixHex(base, "#000000", 0.42) }
      : undefined;
  return (
    <Seal
      wax={wax}
      colors={colors}
      motif={SEAL_MOTIFS[deco.motif] ?? "holly"}
      initial={SEAL_YEAR}
      pour={0.85}
      seed={7}
      pressed
      broken={broken}
      className={className}
    />
  );
}

/** The address side: the doodle round it, a postmark, and the name. */
export function EnvelopeFront({ deco, name, look = LOOK_DEFAULT }: { deco: Deco; name: string; look?: Look }) {
  const { postmark } = useEdition();
  return (
    <>
      <Doodle svg={strokesSvg(frontDoodle(deco, look), look)} />
      <Postmark className={styles.postmark} town={postmark.town} line={postmark.line} ink={paperOf(deco).dark ? look.postmarkDark : look.postmarkLight} />
      <div className={styles.envTo}>
        <span className={styles.envToWord}>To</span>
        <span className={styles.envName}>{name || "someone dear"}</span>
        <span className={styles.rule} />
        <span className={styles.rule} />
      </div>
    </>
  );
}

/**
 * The envelope at rest, for decorating: its back, sealed, or turned over
 * to its front. One SVG for the paper, so it reads as one sheet.
 */
export function EnvelopePreview({
  deco,
  name,
  front,
  broken,
  look = LOOK_DEFAULT,
}: {
  deco: Deco;
  name: string;
  front: boolean;
  broken?: boolean;
  look?: Look;
}) {
  const back = backDoodle(deco, look);
  return (
    <div className={styles.previewTurn} data-front={front ? "" : undefined} style={envVars(deco, look)}>
      <div className={`${styles.previewFace} ${styles.previewBack}`}>
        <svg className={styles.previewPaper} viewBox={`0 0 ${EW} ${EH}`} preserveAspectRatio="none" aria-hidden="true">
          <rect width={EW} height={EH} fill="var(--envShade)" />
          <path d={`M0 ${EH} L92 82 M${EW} ${EH} L124 82`} stroke="rgba(40,25,10,.16)" strokeWidth=".8" fill="none" />
          <g dangerouslySetInnerHTML={{ __html: strokesSvg(back.body, look) }} />
          <path
            d={`M0 0 H${EW} L${EW / 2 + 7} ${TIP - 2} Q${EW / 2} ${TIP + 3} ${EW / 2 - 7} ${TIP - 2} Z`}
            fill="var(--envPaper)"
            style={{ filter: "drop-shadow(0 1.5px 1.2px rgba(40,25,10,.22))" }}
          />
          <g dangerouslySetInnerHTML={{ __html: strokesSvg(back.flap, look) }} />
        </svg>
        <WaxSeal deco={deco} broken={broken} className={styles.previewSeal} look={look} />
      </div>
      <div className={`${styles.previewFace} ${styles.previewFront} ${isAirmail(deco) ? styles.airmail : ""}`}>
        <EnvelopeFront deco={deco} name={name} look={look} />
      </div>
    </div>
  );
}

/**
 * Cross stitches sewn all the way round the back of the card, just in
 * from the edge, one after another the first time they appear.
 */
export function StitchBorder({ thread, sew = true, delay = 0 }: { thread: Thread; sew?: boolean; delay?: number }) {
  const W = 100;
  const H = 140;
  const i = 3.2;
  const pitch = 2.8;
  const pts: [number, number][] = [];
  const nx = Math.floor((W - 2 * i) / pitch);
  const ny = Math.floor((H - 2 * i) / pitch);
  const ox = (W - nx * pitch) / 2;
  const oy = (H - ny * pitch) / 2;
  for (let k = 0; k < nx; k++) pts.push([ox + k * pitch, oy]);
  for (let k = 0; k < ny; k++) pts.push([ox + nx * pitch - pitch, oy + k * pitch]);
  for (let k = nx - 1; k >= 0; k--) pts.push([ox + k * pitch, oy + ny * pitch - pitch]);
  for (let k = ny - 1; k >= 0; k--) pts.push([ox, oy + k * pitch]);
  const col = usePalette().threads[thread];
  const r = pitch * 0.36;
  const step = sew ? 1100 / pts.length : 0;
  return (
    <svg className={styles.stitchBorder} data-border viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {pts.map(([x, y], k) => {
        const cx = x + pitch / 2;
        const cy = y + pitch / 2;
        const under = `M${cx - r} ${cy + r}L${cx + r} ${cy - r}`;
        const over = `M${cx - r} ${cy - r}L${cx + r} ${cy + r}`;
        return (
          <g key={k} className={styles.cross} style={{ ["--d" as string]: `${delay + Math.round(k * step)}ms` }}>
            {[under, over].map((d, leg) => (
              <g key={leg} className={styles.leg} style={{ ["--leg" as string]: `${leg * 70}ms` }}>
                <path d={d} pathLength={1} stroke="rgba(40,25,10,.28)" strokeWidth="0.75" transform="translate(.12 .18)" />
                <path d={d} pathLength={1} stroke={col} strokeWidth="0.62" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
