"use client";

import { useEffect, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { decodeXmas, encodeXmas, type XmasStamp } from "./christmas";
import ChristmasStampMaker from "./ChristmasStampMaker";
import styles from "./postage.module.css";

/* The Christmas maker on a page of its own. The stamp rides in the
   address (?s=…), so a link to the page is a link to the stamp. */
export default function ChristmasStage() {
  const [initial, setInitial] = useState<XmasStamp | null | undefined>(undefined);
  useEffect(() => {
    setInitial(decodeXmas(new URLSearchParams(window.location.search).get("s")));
  }, []);
  const keep = (s: XmasStamp) => {
    const url = new URL(window.location.href);
    url.searchParams.set("s", encodeXmas(s));
    window.history.replaceState(window.history.state, "", url);
  };
  return (
    <>
      <BackLink className={styles.back} />
      {initial !== undefined && <ChristmasStampMaker initial={initial ?? undefined} onChange={keep} />}
    </>
  );
}
