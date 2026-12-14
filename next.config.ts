import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /* The calendar runs to the end of December now, so it lives at /31.
     Links already posted to /25 and /25/<day> still land on it. */
  async redirects() {
    return [
      { source: "/25", destination: "/31", permanent: true },
      { source: "/25/:day", destination: "/31/:day", permanent: true },
      /* day 14 moved from /gifts; the images stay under /gifts/ */
      { source: "/gifts", destination: "/objects", permanent: false },
    ];
  },
};

export default nextConfig;
