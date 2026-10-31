"use client";

import { useRef, useState } from "react";
import HomeSurface from "@/components/home/HomeSurface";
import BrandSurface from "@/components/brand/BrandSurface";
import PageCurl, { type PageCurlHandle } from "./PageCurl";

/**
 * Both folds, on the same two pages.
 *
 * The site's own fold is a route transition — it ends in a router.push and
 * hands the destination a flag to resolve its blur on arrival — so it
 * cannot be stood next to anything without navigating away. What is shown
 * here instead is the supplied PageCurl driving the same two surfaces as a
 * stack, which is what it is built for.
 *
 * The comparison that matters is the crease, and you make it with a
 * pointer rather than with your eyes: pull the corner straight down and
 * then straight across. Here the fold angle follows the pull. On the
 * homepage it does not — the crease is pinned at 45° and only slides.
 */
export default function CurlLab() {
  const curl = useRef<PageCurlHandle>(null);
  const [page, setPage] = useState(0);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#fff" }}>
      <PageCurl
        ref={curl}
        corner="top-right"
        pages={[
          <div key="home" style={pageStyle}>
            <HomeSurface />
          </div>,
          <div key="brand" style={pageStyle}>
            <BrandSurface />
          </div>,
        ]}
        onChange={setPage}
        style={{ position: "absolute", inset: 0 }}
      />

      {/*
        Sits above the fold's own hot corner, bottom-left, so it never gets
        between a pointer and the thing being tested.
      */}
      <div
        style={{
          position: "fixed",
          left: 20,
          bottom: 20,
          zIndex: 50,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 10px",
          borderRadius: 999,
          background: "rgba(255,255,255,0.92)",
          border: "1px solid #e8e8e8",
          backdropFilter: "blur(6px)",
          font: "400 12px/1 var(--font-text)",
          letterSpacing: "0.03em",
          textTransform: "uppercase",
          color: "#555",
        }}
      >
        <button type="button" onClick={() => curl.current?.prev()} style={btn}>
          Prev
        </button>
        <span>{page === 0 ? "Home" : "Brand"}</span>
        <button type="button" onClick={() => curl.current?.next()} style={btn}>
          Next
        </button>
      </div>
    </div>
  );
}

/*
  isolation, and it is load-bearing.

  PageCurl stacks its layers by DOM order alone — none of them carries a
  z-index. These surfaces do: the bar at the foot of the page is sticky at
  z-index 20 and the sign-off sits at 21, both of which are higher than
  anything the fold uses. Without a stacking context of its own, the page
  *underneath* put its rail and its footer through the opaque page on top,
  and the identity printed twice, offset, before anything had been folded.

  One stacking context per page keeps each page's own z-indexes inside it,
  and the layers then stack in the order the component draws them. The
  site's own PeelStage never hit this because it gives .under, .sheet and
  .flapWrap explicit z-indexes, and blurs .under besides — a filter makes
  a stacking context too.
*/
const pageStyle: React.CSSProperties = { background: "#fff", isolation: "isolate" };

const btn: React.CSSProperties = {
  padding: "5px 9px",
  borderRadius: 999,
  border: "1px solid #e8e8e8",
  background: "#fff",
  font: "inherit",
  letterSpacing: "inherit",
  textTransform: "inherit",
  color: "inherit",
  cursor: "pointer",
};
