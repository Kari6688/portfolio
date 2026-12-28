import { ImageResponse } from "next/og";
import { cleanName } from "@/components/hello/facts";

export const runtime = "nodejs";

/** The preview a sent letter shows: the pass, made out to them. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const to = cleanName(url.searchParams.get("to")).trim() || "Your team";

  /* The lettering is a file on this same site. Without it the pass still
     says who it is from and for, so a miss is not an error. */
  let letters = "";
  try {
    const res = await fetch(new URL("/img/hello/kar.svg", url.origin));
    if (res.ok && res.headers.get("content-type")?.startsWith("image/svg"))
      letters = `data:image/svg+xml;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {}

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#e8e8e8", color: "#c9c3ff" }}>
        <div style={{ display: "flex", position: "relative", marginTop: 48, width: 560, height: 788, borderRadius: 30, overflow: "hidden", background: "#151517" }}>
          {letters ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" src={letters} width={560} height={788} style={{ position: "absolute", left: 0, top: 0 }} />
          ) : null}
          <div style={{ position: "absolute", left: 240, top: 24, width: 80, height: 19, borderRadius: 10, background: "#e8e8e8", display: "flex" }} />
          <div style={{ position: "absolute", left: 30, top: 76, width: 260, display: "flex", flexDirection: "column", fontSize: 25 }}>
            <span>Made for</span>
            <span>{to}</span>
          </div>
          <div style={{ position: "absolute", right: 30, top: 76, display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 25 }}>
            <span>Karima Afghoul</span>
            <span>Product designer</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
