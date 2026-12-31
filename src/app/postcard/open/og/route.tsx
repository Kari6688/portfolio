import { postcardOg } from "@/components/postcard/og";

export const runtime = "nodejs";

export function GET() {
  return postcardOg({
    motif: 0,
    ink: 0,
    desk: ["#f6f2ea", "#e4ded2"],
    paper: "#f4ecdc",
    stripes: ["#a3222c", "#2f6b45"],
    text: "#2b2520",
    label: "#8a8276",
    rule: "rgba(80,60,35,.3)",
  });
}
