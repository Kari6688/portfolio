"use client";

import { useEffect, useState } from "react";

/** Her local time, ticking every 30s. Empty on the server so it never
 *  hydrates to the wrong minute. */
export default function HeroClock({ timeZone }: { timeZone: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
    const tick = () => setTime(fmt.format(new Date()).replace(/\s/g, ""));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [timeZone]);

  return <p>{time ?? "—"}</p>;
}
