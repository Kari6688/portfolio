import { useId, type ReactNode } from "react";
import { MotifArt } from "./Seal";

/**
 * Little things to put on a letter. Each is drawn in one colour in a
 * 52 × 52 box centred on the origin, so it can be inked in any thread.
 */
export const STICKERS = ["holly", "star", "snowflake", "heart", "bow", "bauble", "moon", "postmark", "xo", "cross-bow", "cross-rose", "cross-posy"] as const;
export type StickerId = (typeof STICKERS)[number];

export const STICKER_NAME: Record<StickerId, string> = {
  holly: "Holly",
  star: "Star",
  snowflake: "Snowflake",
  heart: "Heart",
  bow: "Bow",
  bauble: "Bauble",
  moon: "Moon",
  postmark: "Postmark",
  xo: "XO",
  "cross-bow": "Cross-stitch bow",
  "cross-rose": "Cross-stitch rose",
  "cross-posy": "Cross-stitch posy",
};

/* The cross-stitch ones are pictures: dotted patterns, one dot to a
   stitch, in /postage/stitch. Each is [file, width, height]. */
const STITCHED: Partial<Record<StickerId, [string, number, number]>> = {
  "cross-bow": ["bow", 470, 314],
  "cross-rose": ["rose", 612, 262],
  "cross-posy": ["posy", 355, 371],
};

function Stitched({ file, w, h }: { file: string; w: number; h: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const k = Math.min(50 / w, 50 / h);
  const iw = w * k;
  const ih = h * k;
  return (
    <g stroke="none">
      <mask id={`c${id}`} maskUnits="userSpaceOnUse" x="-26" y="-26" width="52" height="52" style={{ maskType: "luminance" }}>
        <rect x="-26" y="-26" width="52" height="52" fill="#000" />
        <image href={`/postage/stitch/${file}.png`} x={-iw / 2} y={-ih / 2} width={iw} height={ih} />
      </mask>
      <rect x="-26" y="-26" width="52" height="52" fill="currentColor" mask={`url(#c${id})`} />
    </g>
  );
}

const HEART = "M0,18 C-6,12 -22,3 -22,-8 C-22,-16 -16,-21 -10,-21 C-5,-21 -1.5,-18 0,-14 C1.5,-18 5,-21 10,-21 C16,-21 22,-16 22,-8 C22,3 6,12 0,18Z";

export function StickerArt({ id }: { id: StickerId }): ReactNode {
  const st = STITCHED[id];
  if (st) return <Stitched file={st[0]} w={st[1]} h={st[2]} />;
  switch (id) {
    case "holly":
    case "star":
    case "snowflake":
      return (
        <g transform="scale(1.15)">
          <MotifArt motif={id} initial="" />
        </g>
      );
    case "heart":
      return <path d={HEART} />;
    case "bow":
      return (
        <g>
          <path d="M-3,-2 C-14,-16 -24,-12 -22,-2 C-20,8 -10,6 -3,2Z" />
          <path d="M3,-2 C14,-16 24,-12 22,-2 C20,8 10,6 3,2Z" />
          <path d="M-3,2 L-12,20 -7,19 -4,23 1,4Z" />
          <path d="M3,2 L12,20 7,19 4,23 -1,4Z" />
          <circle r="4.5" />
        </g>
      );
    case "bauble":
      return (
        <g>
          <rect x="-4" y="-20" width="8" height="5" rx="1" />
          <path d="M-2,-22 a2.5,2.5 0 1 1 4,0" fill="none" strokeWidth="1.6" />
          <circle cy="2" r="16" />
          <path d="M-15,-3 Q0,5 15,-3" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" />
          <path d="M-15,7 Q0,15 15,7" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" />
          <circle cx="-6" cy="-5" r="3" fill="rgba(255,255,255,.45)" stroke="none" />
        </g>
      );
    case "moon":
      return (
        <g>
          <path d="M6,-20 A20,20 0 1 0 18,10 A16,16 0 1 1 6,-20Z" />
          <path d="M14,-14 l1.4,3 3,1.4 -3,1.4 -1.4,3 -1.4,-3 -3,-1.4 3,-1.4Z" />
        </g>
      );
    case "postmark":
      return (
        <g fill="none" strokeWidth="1.6">
          <circle r="21" />
          <circle r="17.5" strokeWidth="0.9" />
          <text y="-5" textAnchor="middle" fontSize="7" stroke="none" fill="currentColor" fontFamily="var(--font-bit)">
            WITH
          </text>
          <text y="8" textAnchor="middle" fontSize="11" stroke="none" fill="currentColor" fontFamily="var(--font-bit)">
            LOVE
          </text>
          <path d="M24,-6 h22 M24,0 h24 M24,6 h22" strokeWidth="1.4" />
        </g>
      );
    case "xo":
      return (
        <text y="2" textAnchor="middle" dominantBaseline="central" fontSize="26" stroke="none" fill="currentColor" fontFamily="var(--font-display)" fontStyle="italic">
          xo
        </text>
      );
  }
}
