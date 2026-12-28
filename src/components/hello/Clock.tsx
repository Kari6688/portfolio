"use client";

import { useEffect, useState } from "react";

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Toronto",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** The time where she is. Empty until it is on a screen: the server's
    second is never the reader's. */
export default function Clock({ className }: { className?: string }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(time.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={className} aria-hidden="true">
      {now}
    </span>
  );
}
