import { postcardOg } from "@/components/postcard/og";
import { STAMPS_NEW_YEAR } from "@/components/postcard/kit";

export const runtime = "nodejs";

export function GET() {
  const { m, k } = STAMPS_NEW_YEAR[0].stamp;
  return postcardOg({
    motif: m,
    ink: k,
    desk: ["#27336a", "#10162f"],
    paper: "#2f3e7c",
    stripes: ["#d9b562", "#8fa9dc"],
    text: "#f4ecdc",
    label: "#a9b1d0",
    rule: "rgba(222,230,255,.3)",
  });
}
