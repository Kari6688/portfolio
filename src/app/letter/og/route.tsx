import { ImageResponse } from "next/og";
import { borders, card, H, inks, motifs, perforated, W } from "@/components/postage/art";

export const runtime = "nodejs";

/* The stamp drawn flat, without the printed grain: a link preview is
   small, and the press's filters are a browser's job. */
function stampSvg(b: number, m: number, k: number) {
  const border = borders[b] ?? borders[0];
  const motif = motifs[m] ?? motifs[0];
  const ink = inks[k] ?? inks[0];
  const inkC = ink.blind ? "#4e3f32" : ink.ink;
  const paper = ink.paper;
  const [f, c] = border.solid ? [paper, inkC] : [inkC, paper];
  const { x, y, s } = border.art;
  const outline = border.perforated ? perforated(4.6, 16) : card(7);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <path d="${outline}" fill="${paper}"/>
    ${border.frame(inkC, paper)}
    <g transform="translate(${x} ${y}) scale(${s})">${motif.draw(f, c)}</g>
  </svg>`;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const s = /^\d{3}$/.test(q.get("s") ?? "") ? q.get("s")! : "010";
  const o = /^\d{4}-\d{2}-\d{2}$/.test(q.get("o") ?? "") ? q.get("o")! : "";
  const day = o
    ? new Date(`${o}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toUpperCase()
    : "";
  const stamp = `data:image/svg+xml;base64,${Buffer.from(stampSvg(+s[0], +s[1], +s[2])).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(ellipse at 50% 45%, #2a2622, #121110 75%)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 760,
            height: 490,
            display: "flex",
            borderRadius: 6,
            background: "linear-gradient(to bottom, #f4ecdc, #e9dcc3)",
            boxShadow: "0 30px 60px rgba(0,0,0,.6)",
            transform: "rotate(-2deg)",
          }}
        >
          {/* the stitched edge */}
          <div
            style={{
              position: "absolute",
              left: 16,
              top: 16,
              right: 16,
              bottom: 16,
              border: "3px dashed #b3262f",
              borderRadius: 2,
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={stamp} width={150} height={190} style={{ position: "absolute", right: 48, top: 44, transform: "rotate(3deg)" }} />
          <div
            style={{
              position: "absolute",
              right: 150,
              top: 52,
              width: 160,
              height: 160,
              borderRadius: 80,
              border: "4px solid rgba(40,34,60,.55)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "rgba(40,34,60,.75)",
              transform: "rotate(-12deg)",
              fontSize: 20,
              letterSpacing: 2,
            }}
          >
            <span>{day ? "OPEN ON" : "BY HAND"}</span>
            <span style={{ fontSize: 32, fontWeight: 700 }}>{day || "★"}</span>
            <span>{day ? o.slice(0, 4) : "WITH LOVE"}</span>
          </div>
          <div style={{ position: "absolute", left: 70, bottom: 90, display: "flex", flexDirection: "column", color: "#2b2520" }}>
            <span style={{ fontSize: 30, opacity: 0.6 }}>For</span>
            <span style={{ fontSize: 76, lineHeight: 1.05, fontStyle: "italic" }}>you</span>
          </div>
          {/* the wax seal, peeking from the flap side */}
          <div
            style={{
              position: "absolute",
              left: 330,
              bottom: -36,
              width: 96,
              height: 96,
              borderRadius: 48,
              background: "radial-gradient(circle at 38% 35%, #c94a4f, #9a1d2b 55%, #5c0d17)",
              boxShadow: "0 6px 14px rgba(0,0,0,.45)",
            }}
          />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
