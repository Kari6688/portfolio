import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { ECHOES_URL } from "./src/lib/echoes";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /* Notes and writing are .mdx files under src/content. */
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  /* The calendar runs to the end of December now, so it lives at /31.
     Links already posted to /25 and /25/<day> still land on it. */
  async redirects() {
    return [
      { source: "/25", destination: "/31", permanent: true },
      { source: "/25/:day", destination: "/31/:day", permanent: true },
      /* day 14 moved from /gifts; the images stay under /gifts/ */
      { source: "/gifts", destination: "/objects", permanent: false },
      /* The list of notes is part of Learnings; each note keeps its own address. */
      { source: "/notes", destination: "/learnings#notes", permanent: false },
      /* Echoes (was /knowledge) moved to its own app; a save link's ?text=… rides along. */
      { source: "/knowledge", destination: `${ECHOES_URL}/`, permanent: false },
    ];
  },
};

export default createMDX({})(nextConfig);
