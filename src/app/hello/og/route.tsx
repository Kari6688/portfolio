import { ImageResponse } from "next/og";
import { cleanName, tintOf, tints } from "@/components/hello/facts";

export const runtime = "nodejs";

/** The preview a sent letter shows: hello, and the badge. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const to = cleanName(url.searchParams.get("to")).trim();
  const tint = tints[tintOf(url.searchParams.get("c"))].hex;

  /* The photo is a file on this same site. Without it the badge still
     says whose it is, so a miss is not an error. */
  let face = "";
  try {
    const res = await fetch(new URL("/img/about/portrait.jpg", url.origin));
    if (res.ok && res.headers.get("content-type")?.startsWith("image/"))
      face = `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {}

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#d3dbdc", color: "#111" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 700, paddingLeft: 80 }}>
          <span style={{ fontSize: to.length > 14 ? 72 : 96, lineHeight: 1.05, letterSpacing: -3 }}>
            {to ? `Hello ${to},` : "Hello there,"}
          </span>
          <span style={{ fontSize: 34, marginTop: 26, color: "#4c5455" }}>I already made the badge.</span>
        </div>
        <div style={{ display: "flex", position: "relative", width: 500, justifyContent: "center" }}>
          <div style={{ position: "absolute", top: -20, left: 205, width: 34, height: 110, background: tint, display: "flex" }} />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 76,
              marginRight: 56,
              width: 344,
              height: 500,
              borderRadius: 26,
              overflow: "hidden",
              background: "#fff",
              boxShadow: "0 30px 60px rgba(30,45,50,.3)",
              transform: "rotate(3deg)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 92, background: tint, color: "#fff", fontSize: to.length > 14 ? 26 : 38 }}>
              {to || "Your team"}
            </div>
            <div style={{ display: "flex", height: 290, overflow: "hidden", background: "#c5cfd0" }}>
              {face ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="" src={face} width={344} height={516} style={{ marginTop: -146 }} />
              ) : null}
            </div>
            <span style={{ fontSize: 34, margin: "20px 24px 0" }}>Karima Afghoul</span>
            <span style={{ fontSize: 22, margin: "4px 24px 0", color: "#666" }}>Product designer</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
