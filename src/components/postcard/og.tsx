import { ImageResponse } from "next/og";
import { borders, card, H, perforated, W } from "@/components/postage/art";
import { stampInks, stampMotifs } from "@/components/postage/christmas";

/** What the preview is drawn with; Christmas and the New Year differ only here. */
export type OgLook = {
  /** Places in the stamp lists. */
  motif: number;
  ink: number;
  desk: [string, string];
  paper: string;
  stripes: [string, string];
  text: string;
  label: string;
  rule: string;
};

/* The link preview: an airmail envelope on the desk with a postcard's
   corner showing, the same for every card, since the card itself never
   reaches the server. */
/* The stamp, drawn flat: a preview is small, and the press's
   grain is a browser's job. */
function stampSvg(look: OgLook) {
  const border = borders[0];
  const motif = stampMotifs[look.motif];
  const ink = stampInks[look.ink];
  const [f, c] = border.solid ? [ink.paper, ink.ink] : [ink.ink, ink.paper];
  const { x, y, s } = border.art;
  const outline = border.perforated ? perforated(4.6, 16) : card(7);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <path d="${outline}" fill="${ink.paper}"/>
    ${border.frame(ink.ink, ink.paper)}
    <g transform="translate(${x} ${y}) scale(${s})">${motif.draw(f, c)}</g>
  </svg>`;
}

/* The airmail edge, as a tile of bars in two colours. */
const stripes = (look: OgLook) => `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="470">
  <defs><pattern id="s" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
    <rect width="40" height="40" fill="${look.paper}"/><rect width="13" height="40" fill="${look.stripes[0]}"/><rect x="20" width="13" height="40" fill="${look.stripes[1]}"/>
  </pattern></defs>
  <rect width="700" height="470" rx="8" fill="url(#s)"/>
</svg>`;

const data = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

export function postcardOg(look: OgLook) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `radial-gradient(ellipse at 50% 45%, ${look.desk[0]}, ${look.desk[1]} 75%)`,
        }}
      >
        <div
          style={{
            position: "relative",
            width: 700,
            height: 470,
            display: "flex",
            padding: 16,
            borderRadius: 8,
            backgroundImage: `url(${data(stripes(look))})`,
            boxShadow: "0 30px 60px rgba(60,45,25,.28)",
            transform: "rotate(-2deg)",
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              padding: "0 70px 70px",
              borderRadius: 4,
              background: look.paper,
            }}
          >
            <div style={{ fontSize: 24, letterSpacing: 6, color: look.label, marginBottom: 14 }}>TO</div>
            <div style={{ fontSize: 64, color: look.text, borderBottom: `2px solid ${look.rule}`, paddingBottom: 12 }}>
              you

            </div>
            <div style={{ height: 2, background: look.rule, marginTop: 40 }} />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data(stampSvg(look))}
            width={126}
            height={160}
            alt=""
            style={{ position: "absolute", top: 50, right: 64, transform: "rotate(4deg)" }}
          />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
