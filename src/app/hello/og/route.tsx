import { ImageResponse } from "next/og";
import { cleanName } from "@/components/hello/facts";

export const runtime = "nodejs";

/** The preview a sent letter shows: the card, made out to them. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const to = cleanName(url.searchParams.get("to")).trim() || "Your team";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#dadada", color: "#fff" }}>
        <div
          style={{
            display: "flex",
            position: "relative",
            width: 700,
            height: 455,
            borderRadius: 37,
            background: "#2600ff",
            boxShadow: "20px 26px 40px rgba(0,0,0,.35)",
          }}
        >
          <span style={{ position: "absolute", left: 30, top: 28, width: 230, fontSize: 20 }}>{`FOR ${to.toUpperCase()}`}</span>
          <span style={{ position: "absolute", right: 30, top: 28, fontSize: 20 }}>KARIDESIGN.STUDIO</span>
          <span style={{ position: "absolute", left: 27, bottom: 24, fontSize: 75, letterSpacing: -2 }}>KARIMA AFGHOUL</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
