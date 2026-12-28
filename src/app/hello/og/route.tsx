import { ImageResponse } from "next/og";
import { cleanName } from "@/components/hello/facts";

export const runtime = "nodejs";

/** The preview a sent letter shows: the front of the card, who it is
    for on one side of it and who it is from on the other. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const to = cleanName(url.searchParams.get("to")).trim() || "Your team";

  /* The lettering is a file on this same site. Without it the picture still
     says who it is from and for, so a miss is not an error. */
  let letters = "";
  try {
    const res = await fetch(new URL("/img/hello/ka.svg", url.origin));
    if (res.ok && res.headers.get("content-type")?.startsWith("image/svg"))
      letters = `data:image/svg+xml;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {}

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", alignItems: "center", background: "#e8e8e8", color: "#151517", fontSize: 28 }}>
        <div style={{ position: "absolute", left: 48, top: 45, width: 300, display: "flex", flexDirection: "column" }}>
          <span style={{ color: "#6b6b6b" }}>Made for</span>
          <span>{to}</span>
        </div>
        <div style={{ display: "flex", width: 412, height: 540, borderRadius: 22, overflow: "hidden", background: "#000" }}>
          {letters ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" src={letters} width={412} height={540} />
          ) : null}
        </div>
        <div style={{ position: "absolute", right: 48, top: 45, width: 300, display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <span>Karima Afghoul</span>
          <span style={{ color: "#6b6b6b" }}>Product designer</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
