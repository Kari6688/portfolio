"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/**
 * A postmark: a ring with the town round it and the date across it, and
 * a run of wavy lines out to the left that cancel the stamp. Inked by
 * hand, so the ring is a little heavier on one side and the lines break
 * up where the pad was dry.
 *
 * It is drawn in a box of its own, 260 × 130, with the ring on the
 * right, so a page puts it over the corner of a stamp with the lines
 * running back across it. The date is the reader's own today, set after
 * the page has loaded so the server and the browser agree; pass `date`
 * to fix it, as a postcard sent on a day would.
 */
export default function Postmark({
  town = "North Pole",
  line = "Christmas post",
  date,
  seed = 1,
  ink = "#2a2522",
  className,
  style,
}: {
  style?: CSSProperties;
  town?: string;
  line?: string;
  date?: Date;
  seed?: number;
  ink?: string;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (k: string) => `${k}${uid}`;
  const [today, setToday] = useState<Date | null>(date ?? null);
  useEffect(() => {
    if (!date) setToday(new Date());
  }, [date]);
  const d = date ?? today;

  const cx = 192;
  const cy = 65;
  const r = 54;
  /* the five cancelling lines: one wave, drawn five times down */
  const wave = (y: number) => {
    let p = `M4 ${y}`;
    for (let x = 4; x < 116; x += 22) p += ` q5.5 -7 11 0 t11 0`;
    return p;
  };

  return (
    <svg className={className} style={style} viewBox="0 0 260 130" aria-hidden="true">
      <defs>
        <path id={id("top")} d={`M${cx - r + 9} ${cy} A${r - 9} ${r - 9} 0 0 1 ${cx + r - 9} ${cy}`} />
        <path id={id("bot")} d={`M${cx - r + 8} ${cy} A${r - 8} ${r - 8} 0 0 0 ${cx + r - 8} ${cy}`} />
        <filter id={id("hand")} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed={seed * 7 + 3} result="fray" />
          <feDisplacementMap in="SourceGraphic" in2="fray" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="edge" />
          {/* dry patches: a broad noise that takes ink away */}
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed * 7 + 4} result="pad" />
          <feColorMatrix in="pad" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -0.6" result="dry" />
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed={seed * 7 + 5} result="pin" />
          <feColorMatrix in="pin" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 6.4" result="pins" />
          <feComposite in="edge" in2="dry" operator="in" result="d1" />
          <feComposite in="d1" in2="pins" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id("hand")})`} fill="none" stroke={ink} opacity="0.92">
        {[24, 44, 64, 84, 104].map((y) => (
          <path key={y} d={wave(y)} strokeWidth="3.4" strokeLinecap="round" />
        ))}
        <circle cx={cx} cy={cy} r={r} strokeWidth="3.2" />
        {/* a bar above the date and one below it, the ring's own width */}
        <path d={`M${cx - 38} ${cy - 20} H${cx + 38} M${cx - 38} ${cy + 22} H${cx + 38}`} strokeWidth="2" />
        <g fill={ink} stroke={ink} strokeWidth="0.5" style={{ fontFamily: "var(--font-display)", textTransform: "uppercase" }}>
          <text fontSize="13" letterSpacing="0.18em" textAnchor="middle">
            <textPath href={`#${id("top")}`} startOffset="50%">
              {town}
            </textPath>
          </text>
          <text fontSize="10.5" letterSpacing="0.16em" textAnchor="middle" dominantBaseline="hanging">
            <textPath href={`#${id("bot")}`} startOffset="50%">
              {line}
            </textPath>
          </text>
          {d && (
            <>
              <text x={cx} y={cy + 1} fontSize="16" textAnchor="middle" letterSpacing="0.06em">
                {`${d.getDate()} ${MONTHS[d.getMonth()]}`}
              </text>
              <text x={cx} y={cy + 16} fontSize="11" textAnchor="middle" letterSpacing="0.12em">
                {d.getFullYear()}
              </text>
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
