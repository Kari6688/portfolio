import { ImageResponse } from "next/og";
import { cleanName } from "@/components/hello/facts";

export const runtime = "nodejs";

/** The preview a sent letter shows: the badge, made out to them. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const to = cleanName(url.searchParams.get("to")).trim() || "Your team";

  /* The photo is a file on this same site. Without it the badge still says
     whose it is, so a miss is not an error. */
  let face = "";
  try {
    const res = await fetch(new URL("/img/about/portrait.jpg", url.origin));
    if (res.ok && res.headers.get("content-type")?.startsWith("image/"))
      face = `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {}

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#dadada", color: "#f4f4f4" }}>
        <div
          style={{
            display: "flex",
            position: "relative",
            marginTop: 118,
            width: 700,
            height: 455,
            borderRadius: 37,
            background: "#1b1b1c",
            boxShadow: "20px 26px 40px rgba(0,0,0,.35)",
          }}
        >
          <div style={{ position: "absolute", left: 22, top: 22, width: 149, height: 180, borderRadius: 18, overflow: "hidden", display: "flex", background: "#777" }}>
            {face ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" src={face} width={149} height={224} style={{ marginTop: -36 }} />
            ) : null}
          </div>
          <span style={{ position: "absolute", left: 190, top: 164, fontSize: 32 }}>Karima Afghoul</span>
          <div style={{ position: "absolute", right: 22, top: 134, width: 190, display: "flex", flexDirection: "column", fontSize: 22 }}>
            <span>Product designer</span>
            <span>Toronto</span>
          </div>
          <div style={{ position: "absolute", left: 22, right: 22, top: 227, height: 2, background: "#bbb", display: "flex" }} />
          <span style={{ position: "absolute", left: 24, bottom: 24, fontSize: 22 }}>karidesign.studio</span>
          <span style={{ position: "absolute", right: 24, bottom: 20, fontSize: Math.min(62, 700 / to.length), letterSpacing: -2 }}>{to}</span>
          <div style={{ position: "absolute", left: 284, top: 46, width: 132, height: 26, borderRadius: 13, background: "#a9a9aa", display: "flex" }} />
        </div>
        <div style={{ position: "absolute", top: 0, left: 551, width: 98, height: 174, background: "#29292a", display: "flex" }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
