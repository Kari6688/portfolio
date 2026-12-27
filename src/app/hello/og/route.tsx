import { ImageResponse } from "next/og";
import { cleanName, isHolder, tintOf, tints, type Holder } from "@/components/hello/facts";

export const runtime = "nodejs";

const looks: Record<Holder, { page: string; ink: string; shell: string; card: string; print: string; strap: string }> = {
  black: { page: "#c9c9c9", ink: "#151516", shell: "#202021", card: "#d0d0d0", print: "#1c1c1d", strap: "#232325" },
  clear: { page: "#0b0b0c", ink: "#f3f3f4", shell: "#d5d7d7", card: "#eceef2", print: "#17171a", strap: "#c4c7c7" },
  acrylic: { page: "#1b1d24", ink: "#f3f3f4", shell: "#5b5f69", card: "", print: "#ffffff", strap: "#0e0f11" },
};

const STAR =
  "M6.63542 14C6.50174 13.2101 6.14931 12.3594 5.57812 11.4479C5.00694 10.5243 4.19271 9.66753 3.13542 8.8776C2.09028 8.08767 1.04514 7.58333 0 7.36458V6.59896C1.03299 6.3559 2.02344 5.90625 2.97135 5.25C3.93142 4.5816 4.73351 3.77951 5.3776 2.84375C6.03385 1.88368 6.45312 0.935763 6.63542 0H7.40104C7.51042 0.607638 7.72917 1.23351 8.05729 1.8776C8.38542 2.50955 8.80469 3.11719 9.3151 3.70052C9.83767 4.2717 10.421 4.78819 11.0651 5.25C12.0252 5.93055 13.0035 6.38021 14 6.59896V7.36458C13.3316 7.49826 12.6389 7.7717 11.9219 8.1849C11.217 8.59809 10.5608 9.09028 9.95312 9.66146C9.34549 10.2205 8.84722 10.8099 8.45833 11.4297C7.88715 12.3411 7.53472 13.1979 7.40104 14H6.63542Z";

/** The preview a sent letter shows: hello, and the badge in its holder. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const to = cleanName(q.get("to")).trim();
  const tint = tints[tintOf(q.get("c"))].hex;
  const h = q.get("in");
  const holder: Holder = isHolder(h) ? h : "black";
  const k = looks[holder];
  const star = holder === "acrylic" ? 60 : 190;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: k.page, color: k.ink }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 700, paddingLeft: 80 }}>
          <span style={{ fontSize: to.length > 14 ? 72 : 96, lineHeight: 1.05, letterSpacing: -3 }}>
            {to ? `Hello ${to},` : "Hello there,"}
          </span>
          <span style={{ fontSize: 34, marginTop: 26, opacity: 0.7 }}>I already made the badge.</span>
        </div>
        <div style={{ display: "flex", position: "relative", width: 440, justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              marginTop: 84,
              width: 336,
              height: 512,
              borderRadius: 26,
              padding: "58px 34px 34px",
              background: k.shell,
              boxShadow: "0 30px 60px rgba(0,0,0,.45)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                flexGrow: 1,
                borderRadius: 10,
                padding: 20,
                background: k.card || tint,
                color: k.print,
              }}
            >
              {holder === "clear" ? (
                <span style={{ fontSize: to.length > 10 ? 34 : 52, letterSpacing: -2, color: tint }}>{to || "Your team"}</span>
              ) : (
                <span style={{ fontSize: 22 }}>{to || "Your team"}</span>
              )}
              {holder === "clear" ? null : (
                <svg width={star} height={star} viewBox="0 0 14 14" style={{ alignSelf: holder === "black" ? "center" : "flex-start" }}>
                  <path d={STAR} fill={k.print} />
                </svg>
              )}
              <div style={{ display: "flex", flexDirection: "column", fontSize: 24 }}>
                <span>Karima Afghoul</span>
                <span style={{ opacity: 0.7 }}>Product designer</span>
              </div>
            </div>
          </div>
          <div style={{ position: "absolute", top: 0, left: 193, width: 54, height: 104, borderRadius: 4, background: k.strap, display: "flex" }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
